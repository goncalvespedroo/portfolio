import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { criarBanco, rodarDeNovo, como, ADMIN, INTRUSO } from './banco.js';

const novo = (slug, publicado = false) => [
  `insert into public.projetos (slug, titulo_pt, titulo_en, resumo_pt, resumo_en, publicado)
   values ($1, 't', 't', 'r', 'r', $2) returning id`,
  [slug, publicado],
];
const contar = async (tx, sql = 'select count(*)::int as n from public.projetos') =>
  (await tx.query(sql)).rows[0].n;

for (const grantsAutomaticos of [false, true]) {
  describe(`RLS (grants automáticos: ${grantsAutomaticos})`, () => {
    let db, rascunho;
    before(async () => {
      db = await criarBanco({ grantsAutomaticos });
      rascunho = (await db.query(...novo('rascunho'))).rows[0].id;
    });

    test('os SQLs rodam de novo sem erro e sem duplicar o seed', async () => {
      await rodarDeNovo(db);
      assert.equal(await contar(db, `select count(*)::int as n from public.projetos where slug in ('sokra','vigilia')`), 2);
    });

    test('seed entra publicado, sem datas inventadas', async () => {
      const { rows } = await db.query(`select data_inicio, data_fim, publicado from public.projetos where slug in ('sokra','vigilia')`);
      for (const r of rows) assert.deepEqual(r, { data_inicio: null, data_fim: null, publicado: true });
    });

    for (const [quem, usuario] of [['visitante sem login', null], ['usuário logado que não é admin', INTRUSO]]) {
      test(`${quem}: só enxerga publicados`, async () => {
        assert.equal(await como(db, usuario, (tx) => contar(tx)), 2);
      });

      test(`${quem}: não insere projeto`, async () => {
        await assert.rejects(como(db, usuario, (tx) => tx.query(...novo('invasao'))), /row-level security|permission denied/);
      });

      test(`${quem}: não altera nem apaga`, async () => {
        for (const sql of [
          `update public.projetos set titulo_pt = 'hackeado'`,
          `delete from public.projetos`,
        ]) {
          // Sem GRANT o banco recusa; com GRANT o RLS faz o comando afetar zero linhas.
          await como(db, usuario, (tx) => tx.query(sql)).then(
            (r) => assert.equal(r.affectedRows, 0),
            (e) => assert.match(e.message, /permission denied/),
          );
        }
        assert.equal(await contar(db), 3);
        assert.equal(await contar(db, `select count(*)::int as n from public.projetos where titulo_pt = 'hackeado'`), 0);
      });

      test(`${quem}: não insere mídia, não envia arquivo, não vira admin`, async () => {
        await assert.rejects(como(db, usuario, (tx) => tx.query(
          `insert into public.projeto_midias (projeto_id, tipo, youtube_id) values ($1, 'youtube', 'abcdefghijk')`, [rascunho],
        )), /row-level security|permission denied/);
        await assert.rejects(como(db, usuario, (tx) => tx.query(
          `insert into storage.objects (bucket_id, name) values ('projetos', 'x.webp')`,
        )), /row-level security|permission denied/);
        await assert.rejects(como(db, usuario, (tx) => tx.query(
          `insert into public.admins (user_id) values ($1)`, [INTRUSO],
        )), /row-level security|permission denied/);
      });
    }

    test('admin cria, edita, publica, reordena, envia arquivo e exclui', async () => {
      await como(db, ADMIN, async (tx) => {
        const id = (await tx.query(...novo('novo'))).rows[0].id;
        await tx.query(`update public.projetos set publicado = true where id = $1`, [id]);
        const r = (await tx.query(`select publicado_em from public.projetos where id = $1`, [id])).rows[0];
        assert.ok(r.publicado_em);
        await tx.query(`select public.reordenar_projetos($1::uuid[])`, [[id, rascunho]]);
        assert.equal((await tx.query(`select ordem from public.projetos where id = $1`, [rascunho])).rows[0].ordem, 2);
        await tx.query(`insert into storage.objects (bucket_id, name) values ('projetos', 'a.webp')`);
        assert.equal((await tx.query(`delete from public.projetos where id = $1`, [id])).affectedRows, 1);
        assert.equal(await contar(tx), 3);
      });
    });

    test('banco recusa dados inválidos', async () => {
      const img = (alt, extra = '') => db.query(
        `insert into public.projeto_midias (projeto_id, tipo, caminho, alt_pt, alt_en ${extra ? ', capa' : ''})
         values ($1::uuid, 'imagem', $1::uuid::text || '/a.webp', $2, $2 ${extra})`, [rascunho, alt]);
      await assert.rejects(img(null), /imagem_tem_alt/);
      await assert.rejects(img('   '), /imagem_tem_alt/);
      await img('foto', ', true');
      await assert.rejects(img('foto 2', ', true'), /uma_capa_por_projeto/);
      await assert.rejects(db.query(...novo('Com Espaço')), /check/);
      await assert.rejects(db.query(`update public.projetos set repo_url = 'javascript:alert(1)'`), /check/);
      await assert.rejects(db.query(`update public.projetos set data_fim = '2026-01-01'`), /periodo_valido/);
      await assert.rejects(db.query(`update public.projetos set data_inicio = '2026-02-01', data_fim = '2026-01-01'`), /periodo_valido/);
    });

    test('mídia de rascunho não aparece para visitante', async () => {
      assert.equal(await como(db, null, (tx) => contar(tx, 'select count(*)::int as n from public.projeto_midias')), 0);
    });

    test('definir_capa troca a capa sem violar o índice único', async () => {
      const id = (await db.query(
        `insert into public.projeto_midias (projeto_id, tipo, caminho, alt_pt, alt_en)
         values ($1::uuid, 'imagem', $1::uuid::text || '/b.webp', 'b', 'b') returning id`, [rascunho])).rows[0].id;
      await como(db, ADMIN, (tx) => tx.query('select public.definir_capa($1)', [id]));
      const { rows } = await db.query('select id from public.projeto_midias where capa and projeto_id = $1', [rascunho]);
      assert.deepEqual(rows, [{ id }]);
      await assert.rejects(como(db, null, (tx) => tx.query('select public.definir_capa($1)', [id])), /permission denied/);
    });
  });
}
