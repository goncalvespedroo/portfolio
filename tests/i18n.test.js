import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { textos, registrar } from '../public/script.js';
import { textosAdmin } from '../public/js/textos-admin.js';

registrar(textosAdmin);
const ler = (arquivo) => readFileSync(new URL(`../public/${arquivo}`, import.meta.url), 'utf8');
const PAGINAS = ['index.html', '404.html', 'admin.html'];

test('PT e EN têm exatamente as mesmas chaves, sem valor vazio', () => {
  assert.deepEqual(Object.keys(textos.en).sort(), Object.keys(textos.pt).sort());
  for (const lang of ['pt', 'en']) {
    for (const [chave, valor] of Object.entries(textos[lang])) assert.ok(valor.trim(), `${lang}.${chave}`);
  }
});

test('toda chave usada no HTML e no JavaScript existe no dicionário', () => {
  const usadas = new Set();
  for (const pagina of PAGINAS) {
    for (const m of ler(pagina).matchAll(/data-i18n(?:-alt|-aria|-placeholder)?="([^"]+)"/g)) usadas.add(m[1]);
  }
  for (const js of ['inicio', 'projetos', 'rotas', 'easter-eggs', 'admin', 'masmorra', 'midia']) {
    for (const m of ler(`js/${js}.js`).matchAll(/\b(?:t|sair|mostrarLogin|mensagemLogin|avisar)\('([a-z0-9]+\.[A-Za-z0-9_.]+)'/g)) usadas.add(m[1]);
  }
  assert.deepEqual([...usadas].filter((c) => textos.pt[c] === undefined), []);
});

test('o texto em português do HTML é o mesmo do dicionário', () => {
  for (const pagina of PAGINAS) {
    for (const m of ler(pagina).matchAll(/data-i18n="([^"]+)"[^>]*>([^<]*)</g)) {
      assert.equal(m[2].replaceAll('&amp;', '&').replaceAll('&gt;', '>'), textos.pt[m[1]], `${pagina}: ${m[1]}`);
    }
  }
});

test('arquivos locais citados nas páginas existem', () => {
  for (const pagina of PAGINAS) {
    for (const m of ler(pagina).matchAll(/(?:src|href)="\/([^"#?]+)/g)) {
      // curriculo.pdf é um arquivo que o Pedro ainda vai enviar.
      if (m[1] !== 'curriculo.pdf') assert.ok(existsSync(new URL(`../public/${m[1]}`, import.meta.url)), `${pagina}: /${m[1]}`);
    }
  }
});
