import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../src/worker.js';

const SITE = 'https://site.teste';
const env = {
  SUPABASE_URL: 'https://banco.teste',
  SUPABASE_CHAVE_PUBLICA: 'chave-publica-de-teste',
  ASSETS: {
    async fetch(alvo) {
      const { pathname } = new URL(alvo.url ?? alvo);
      return new Response(`pagina ${pathname}`, { headers: { 'content-security-policy': 'x', etag: '"1"' } });
    },
  },
};
const pedir = (caminho, opcoes, ambiente = env) => worker.fetch(new Request(SITE + caminho, opcoes), ambiente);

// HTMLRewriter só existe no Cloudflare: este dublê anota o que seria escrito.
let escrito;
const fetchReal = globalThis.fetch;
beforeEach(() => {
  escrito = {};
  globalThis.HTMLRewriter = class {
    on(seletor, { element }) {
      element({ setAttribute: (_, v) => { escrito[seletor] = v; }, setInnerContent: (v) => { escrito[seletor] = v; } });
      return this;
    }
    transform(resposta) { return resposta; }
  };
});
afterEach(() => { globalThis.fetch = fetchReal; delete globalThis.HTMLRewriter; });

const banco = (linhas, status = 200) => {
  globalThis.fetch = async () => new Response(JSON.stringify(linhas), { status });
};

test('projeto publicado recebe as próprias meta tags e mantém os cabeçalhos', async () => {
  banco([{ slug: 'sokra', titulo_pt: 'Sokra', titulo_en: 'Sokra', resumo_pt: 'Tutor', resumo_en: 'Tutor', projeto_midias: [] }]);
  const r = await pedir('/projetos/sokra');
  assert.equal(r.status, 200);
  assert.equal(escrito.title, 'Sokra · Pedro Gonçalves');
  assert.equal(escrito['meta[property="og:url"]'], `${SITE}/projetos/sokra`);
  assert.equal(r.headers.get('content-security-policy'), 'x');
  assert.equal(r.headers.get('etag'), null);
});

test('projeto inexistente ou endereço inválido responde 404', async () => {
  banco([]);
  for (const caminho of ['/projetos/nao-existe', '/projetos/A%20B', '/projetos/a/b']) {
    const r = await pedir(caminho);
    assert.equal(r.status, 404, caminho);
    assert.equal(await r.text(), 'pagina /404');
  }
});

test('banco fora do ar ou sem configuração entrega o site normal', async () => {
  banco({ message: 'fora' }, 503);
  assert.equal(await (await pedir('/projetos/sokra')).text(), 'pagina /');
  globalThis.fetch = async () => { throw new Error('rede'); };
  assert.equal(await (await pedir('/projetos/sokra')).text(), 'pagina /');
});

test('/projetos/ volta para a lista e outros métodos vão direto aos arquivos', async () => {
  const r = await pedir('/projetos/');
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), `${SITE}/#projetos`);
  assert.equal(await (await pedir('/projetos/sokra', { method: 'POST' })).text(), 'pagina /projetos/sokra');
});

test('só public/ é publicado, no Worker chamado portfolio', () => {
  const texto = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  const config = JSON.parse(texto.replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(config.name, 'portfolio');
  assert.equal(config.assets.directory, './public');

  const doSite = new Set(['.html', '.css', '.js', '.svg', '.jpg', '.png', '.webp', '.pdf']);
  const publicos = readdirSync(fileURLToPath(new URL('../public', import.meta.url)), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile());
  for (const { name } of publicos) {
    assert.ok(['_headers', '_redirects'].includes(name) || doSite.has(extname(name)), `não parece do site: ${name}`);
  }
});
