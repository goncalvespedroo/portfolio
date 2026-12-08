// Contraste WCAG dos pares usados no site, na visão comum e em simulação de
// daltonismo (matrizes de Machado, Oliveira e Fernandes, 2009, severidade total).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const COR = Object.fromEntries([...css.matchAll(/--(amarelo|preto|creme|terracota|petroleo): (#[0-9A-Fa-f]{6});/g)].map((m) => [m[1], m[2]]));

const VISOES = {
  comum: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};

const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const ver = (hex, m) => m.map((linha) => Math.min(1, Math.max(0, linha.reduce((s, c, i) => s + c * linear(hex)[i], 0))));
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
export const contraste = (a, b, visao) => {
  const [x, y] = [lum(ver(COR[a], VISOES[visao])), lum(ver(COR[b], VISOES[visao]))].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

// Texto de qualquer tamanho: mínimo 4,5:1.
const NORMAIS = [['preto', 'creme'], ['preto', 'amarelo'], ['creme', 'preto'], ['amarelo', 'preto']];
// Só texto grande em negrito (e contornos/foco): mínimo 3:1.
const GRANDES = [['creme', 'petroleo'], ['creme', 'terracota']];

test('as cinco cores estão no CSS', () => assert.equal(Object.keys(COR).length, 5));

for (const visao of Object.keys(VISOES)) {
  test(`contraste suficiente na visão: ${visao}`, () => {
    for (const [pares, minimo] of [[NORMAIS, 4.5], [GRANDES, 3]]) {
      for (const [a, b] of pares) {
        const r = contraste(a, b, visao);
        assert.ok(r >= minimo, `${a} sobre ${b}: ${r.toFixed(2)} < ${minimo}`);
      }
    }
  });
}

test('o CSS só usa as cores da paleta', () => {
  const outras = [...(css + readFileSync(new URL('../public/admin.css', import.meta.url), 'utf8')).matchAll(/#[0-9A-Fa-f]{6}\b/g)]
    .map((m) => m[0].toUpperCase()).filter((c) => !Object.values(COR).map((v) => v.toUpperCase()).includes(c));
  assert.deepEqual(outras, []);
});
