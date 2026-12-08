// Atalhos para montar a tela pelo DOM. Texto sempre entra como texto, nunca como HTML.
import { trechos } from './formato.js';

export function el(tag, atributos = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (valor === null || valor === undefined || valor === false) continue;
    if (nome.startsWith('on')) no.addEventListener(nome.slice(2), valor);
    else if (nome === 'class') no.className = valor;
    else if (nome === 'text') no.textContent = valor;
    else no.setAttribute(nome, valor === true ? '' : valor);
  }
  no.append(...filhos.flat(Infinity).filter((f) => f !== null && f !== undefined && f !== false));
  return no;
}

const SVG = 'http://www.w3.org/2000/svg';
export function icone(nome, classe = 'icone') {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', classe);
  svg.setAttribute('aria-hidden', 'true');
  const uso = document.createElementNS(SVG, 'use');
  uso.setAttribute('href', `/assets/icones.svg#${nome}`);
  svg.append(uso);
  return svg;
}

export const comCodigo = (texto) =>
  trechos(texto).map((p) => (p.codigo ? el('code', { text: p.valor }) : p.valor));

export const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
