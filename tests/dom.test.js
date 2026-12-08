import { test } from 'node:test';
import assert from 'node:assert/strict';
import { el } from '../public/js/dom.js';

// Documento mínimo: só o que el() usa.
globalThis.document = {
  createElement: (tag) => ({
    tag, filhos: [], atributos: {},
    append(...f) { this.filhos.push(...f); },
    setAttribute(n, v) { this.atributos[n] = v; },
    addEventListener() {},
  }),
};

// Regressão: uma lista dentro de outra virava o texto "[object HTMLParagraphElement]".
test('el() achata listas aninhadas e ignora vazios', () => {
  const p = el('p');
  const secao = el('section', {}, el('h2'), [[p, false]], null, 'texto');
  assert.deepEqual(secao.filhos.map((f) => f.tag ?? f), ['h2', 'p', 'texto']);
});
