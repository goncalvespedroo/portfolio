import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as f from '../public/js/formato.js';
import { expirou, LIMITE_INATIVIDADE } from '../public/js/sessao.js';
import { montarMeta, consultaDoProjeto, urlDoArquivo } from '../public/js/meta.js';

test('listas: uma linha por item, sem vazias', () => {
  assert.deepEqual(f.linhas(' a \n\n b\r\n'), ['a', 'b']);
  assert.deepEqual(f.linhas(null), []);
});

test('crase vira código e HTML continua sendo só texto', () => {
  assert.deepEqual(f.trechos('use `x` já'), [
    { codigo: false, valor: 'use ' }, { codigo: true, valor: 'x' }, { codigo: false, valor: ' já' },
  ]);
  assert.deepEqual(f.trechos('<img onerror=alert(1)>'), [{ codigo: false, valor: '<img onerror=alert(1)>' }]);
  assert.deepEqual(f.trechos('crase ` solta'), [{ codigo: false, valor: 'crase ` solta' }]);
});

test('link só passa se for https', () => {
  assert.equal(f.urlSegura('https://github.com/x'), 'https://github.com/x');
  for (const ruim of ['javascript:alert(1)', 'http://x.com', 'data:text/html,x', '', null]) {
    assert.equal(f.urlSegura(ruim), null);
  }
});

test('slug', () => {
  assert.equal(f.gerarSlug('  Vigília: o App! '), 'vigilia-o-app');
  assert.ok(f.slugValido('sokra-2'));
  for (const ruim of ['', '-a', 'a--b', 'A', 'a/b', 'a'.repeat(81)]) assert.equal(f.slugValido(ruim), false);
});

test('ID do YouTube em vários formatos; recusa outros sites', () => {
  const id = 'dQw4w9WgXcQ';
  for (const url of [
    `https://youtu.be/${id}?t=3`, `https://www.youtube.com/watch?v=${id}`, `https://m.youtube.com/shorts/${id}`,
    `https://youtube.com/embed/${id}`,
  ]) assert.equal(f.idYouTube(url), id);
  for (const ruim of [`https://evil.com/watch?v=${id}`, `https://youtube.com.evil.com/watch?v=${id}`, 'abc', 'https://youtu.be/curto']) {
    assert.equal(f.idYouTube(ruim), null);
  }
});

test('período do projeto', () => {
  assert.equal(f.periodo(null, null), '');
  assert.equal(f.periodo('2026-03-01', null), 'mar/2026 – em andamento');
  assert.equal(f.periodo('2026-03-01', '2026-06-30'), 'mar/2026 – jun/2026');
  assert.equal(f.periodo('2026-03-01', null, 'en'), 'Mar 2026 – ongoing');
  assert.equal(f.periodo('2026-03-01', '2026-03-20'), 'mar/2026');
});

test('arquivos aceitos e limites', () => {
  assert.equal(f.validarArquivo({ type: 'image/png', size: 20e6 }), null);
  assert.equal(f.validarArquivo({ type: 'video/mp4', size: f.LIMITE_ARQUIVO }), null);
  assert.equal(f.validarArquivo({ type: 'video/mp4', size: f.LIMITE_ARQUIVO + 1 }), 'adm.erro.videoGrande');
  assert.equal(f.validarArquivo({ type: 'image/svg+xml', size: 10 }), 'adm.erro.tipo');
});

test('prévia de link', () => {
  const projeto = {
    slug: 'sokra', titulo_pt: 'Sokra', titulo_en: 'Sokra EN', resumo_pt: 'Um `tutor`\nsocrático', resumo_en: 'x'.repeat(300),
    projeto_midias: [{ capa: true, caminho: 'id/foto 1.webp', alt_pt: 'tela', alt_en: 'screen' }],
  };
  const ctx = { origem: 'https://site.dev', base: 'https://a.supabase.co' };
  const pt = montarMeta(projeto, ctx);
  assert.equal(pt.descricao, 'Um tutor socrático');
  assert.equal(pt.imagem, 'https://a.supabase.co/storage/v1/object/public/projetos/id/foto%201.webp');
  const en = montarMeta({ ...projeto, projeto_midias: [] }, { ...ctx, lang: 'en' });
  assert.equal(en.titulo, 'Sokra EN · Pedro Gonçalves');
  assert.equal(en.descricao.length, 200);
  assert.equal(en.imagem, 'https://site.dev/assets/previa-padrao.png');
  assert.equal(en.url, 'https://site.dev/projetos/sokra?lang=en');
  assert.equal(urlDoArquivo('b', 'a/b'), 'b/storage/v1/object/public/projetos/a/b');
});

test('consulta da prévia não aceita slug com injeção', () => {
  assert.equal(consultaDoProjeto('https://a', 'x&publicado=is.false'), null);
  assert.match(consultaDoProjeto('https://a', 'sokra'), /slug=eq\.sokra&publicado=is\.true/);
});

test('validação do formulário do admin', () => {
  const ok = { slug: 'a', titulo_pt: 't', titulo_en: 't', resumo_pt: 'r', resumo_en: 'r' };
  assert.deepEqual(f.validarProjeto(ok), []);
  assert.deepEqual(f.validarProjeto({ ...ok, slug: 'A b', resumo_en: '  ' }), ['adm.erro.slug', 'adm.erro.obrigatorios']);
  assert.deepEqual(f.validarProjeto({ ...ok, demo_url: 'javascript:x' }), ['adm.erro.url']);
  assert.deepEqual(f.validarProjeto({ ...ok, data_fim: '2026-01-01' }), ['adm.erro.fimSemInicio']);
  assert.deepEqual(f.validarProjeto({ ...ok, data_inicio: '2026-02-01', data_fim: '2026-01-01' }), ['adm.erro.datas']);
});

test('sessão do admin expira em 30 minutos sem uso', () => {
  const agora = 1_000_000_000;
  assert.equal(expirou(agora - LIMITE_INATIVIDADE + 1000, agora), false);
  assert.equal(expirou(agora - LIMITE_INATIVIDADE, agora), true);
  assert.equal(expirou(null, agora), true);
});
