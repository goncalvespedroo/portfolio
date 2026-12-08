import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as j from '../public/js/jogo.js';

test('d20 vai de 1 a 20 e marca crítico e falha', () => {
  assert.equal(j.rolarD20(() => 0), 1);
  assert.equal(j.rolarD20(() => 0.999999), 20);
  assert.equal(j.resultadoD20(20), 'critico');
  assert.equal(j.resultadoD20(1), 'falha');
  assert.equal(j.resultadoD20(11), 'normal');
});

test('masmorra: DT 11', () => {
  assert.equal(j.passouNoTeste(10), false);
  assert.equal(j.passouNoTeste(11), true);
});

test('baú: metade item, metade mímico', () => {
  assert.equal(j.abrirBau(() => 0.49), 'item');
  assert.equal(j.abrirBau(() => 0.5), 'mimico');
});

test('estrelas: XP em binário', () => {
  const bits = (s) => [...s].map((c) => c === '1');
  assert.equal(j.palavraDe([bits('01011000'), bits('01010000')]), j.PALAVRA_SECRETA);
  assert.equal(j.letraDe(bits('00000000')), '·');
});

test('terminal abre com sudo ou Konami', () => {
  const d = j.detectorDeSequencia();
  assert.deepEqual([...'asud'].map(d), [false, false, false, false]);
  assert.equal(d('o'), true);
  const k = j.detectorDeSequencia();
  const r = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'].map(k);
  assert.equal(r.at(-1), true);
  assert.equal(r.filter(Boolean).length, 1);
});

test('desafio do console', () => {
  assert.ok(j.respostaDoDesafio(' 7 '));
  assert.ok(!j.respostaDoDesafio('42'));
});

test('desenhos do baú, da espada e da fogueira existem e nada na página anuncia os segredos', () => {
  const ler = (arquivo) => readFileSync(new URL(`../public/${arquivo}`, import.meta.url));
  for (const nome of ['bau-fechado', 'bau-mimico', 'bau-tesouro', 'espada-presa', 'espada-solta', 'fogueira-apagada', 'fogueira-acesa']) {
    assert.equal(ler(`assets/${nome}.png`).subarray(1, 4).toString(), 'PNG');
  }
  const tela = ['index.html', 'script.js', 'js/easter-eggs.js'].map((a) => ler(a).toString()).join();
  assert.doesNotMatch(tela, /segredos\.|contador-segredos|estrelas\.dica|\{total\}/);
});
