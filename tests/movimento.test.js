// Quem pede "reduzir movimento" no sistema não pode receber parallax.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// devolve o CSS sem os blocos que começam com `abertura` (contando as chaves)
function semBlocos(texto, abertura) {
  let resto = texto;
  for (let i = resto.indexOf(abertura); i !== -1; i = resto.indexOf(abertura)) {
    let fim = resto.indexOf('{', i);
    for (let nivel = 0; fim < resto.length; fim++) {
      if (resto[fim] === '{') nivel++;
      if (resto[fim] === '}' && --nivel === 0) break;
    }
    resto = resto.slice(0, i) + resto.slice(fim + 1);
  }
  return resto;
}

test('o parallax só existe para quem não pediu menos movimento', () => {
  assert.match(css, /animation-timeline:/);
  assert.doesNotMatch(semBlocos(css, '@media (prefers-reduced-motion: no-preference)'), /animation-timeline:/);
});

test('com menos movimento, o menu pula direto para a seção', () => {
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*html \{ scroll-behavior: auto; \}/);
});
