// A foto do topo tem de vir no HTML: se dependesse de script, outra apareceria antes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const publico = new URL('../public/', import.meta.url);
const html = readFileSync(new URL('index.html', publico), 'utf8');

test('o topo já vem com a foto recortada', () => {
  const [, src] = html.match(/<figure class="retrato recorte">\s*<img src="([^"]+)"/) ?? [];
  assert.equal(src, '/assets/pedro-recorte.png');
  assert.ok(existsSync(new URL(`.${src}`, publico)), `falta o arquivo ${src}`);
  assert.doesNotMatch(html, /pedro\.jpg/);
});

test('o currículo abre em outra aba, sem tirar a pessoa do portfólio', () => {
  const link = html.match(/<a [^>]*href="\/curriculo\.pdf"[^>]*>/)?.[0] ?? '';
  assert.match(link, /target="_blank"/);
  assert.match(link, /rel="noopener"/);
});

test('o nome da página é só o nome', () => {
  assert.match(html, /<title>Pedro Gonçalves<\/title>/);
  assert.match(html, /<meta property="og:title" content="Pedro Gonçalves">/);
});

test('a prévia do link usa endereços completos', () => {
  for (const nome of ['og:image', 'og:url']) {
    assert.match(html, new RegExp(`<meta property="${nome}" content="https://[^"]+">`), nome);
  }
  const imagem = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
  assert.ok(existsSync(new URL(`.${imagem.pathname}`, publico)), `falta o arquivo ${imagem.pathname}`);
});
