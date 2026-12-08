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

test('estrelas: aceitam XP e 42', () => {
  const resposta = (a, b) => j.respostaDasEstrelas([a, b].map((s) => [...s].map((c) => c === '1')));
  assert.equal(resposta('01011000', '01010000'), 'XP');
  assert.equal(resposta('00110100', '00110010'), '42'); // os caracteres '4' e '2'
  assert.equal(resposta('00101010', '00000000'), '42'); // o número 42 em cima
  assert.equal(resposta('00000000', '00101010'), '42'); // ou embaixo
  assert.equal(resposta('00101010', '00101010'), null);
  assert.equal(resposta('00101010', '00000001'), null);
  assert.equal(resposta('00000000', '00000000'), null);
  assert.equal(j.letraDe(Array(8).fill(false)), '·');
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

test('desenhos do baú, da espada e da fogueira existem e não há contador de segredos', () => {
  const ler = (arquivo) => readFileSync(new URL(`../public/${arquivo}`, import.meta.url));
  for (const nome of ['bau-fechado', 'bau-mimico', 'bau-tesouro', 'espada-presa', 'espada-solta', 'fogueira-apagada', 'fogueira-acesa', 'balao-conversa']) {
    assert.equal(ler(`assets/${nome}.png`).subarray(1, 4).toString(), 'PNG');
  }
  const tela = ['index.html', 'script.js', 'js/easter-eggs.js'].map((a) => ler(a).toString()).join();
  assert.doesNotMatch(tela, /segredos\.|contador-segredos|\{total\}/);
});
