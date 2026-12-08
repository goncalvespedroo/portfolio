// Pixel art original, desenhada como texto: cada letra é um quadradinho.
// k preto · y amarelo · c creme · t terracota · g petróleo · . transparente
const SVG = 'http://www.w3.org/2000/svg';

export function desenho(linhas) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${linhas[0].length} ${linhas.length}`);
  svg.setAttribute('class', 'pixel');
  svg.setAttribute('aria-hidden', 'true');
  linhas.forEach((linha, y) => {
    [...linha].forEach((cor, x) => {
      if (cor === '.') return;
      const r = document.createElementNS(SVG, 'rect');
      for (const [nome, valor] of Object.entries({ x, y, width: 1.03, height: 1.03, class: cor })) r.setAttribute(nome, valor);
      svg.append(r);
    });
  });
  return svg;
}

export const BAU = {
  fechado: [
    '................',
    '...kkkkkkkkkk...',
    '..kttttttttttk..',
    '.kttttttttttttk.',
    '.kyyyyyyyyyyyyk.',
    '.kttttkkkkttttk.',
    '.kyyyykyykyyyyk.',
    '.kttttkykkttttk.',
    '.kttttkkkkttttk.',
    '.kttttttttttttk.',
    '.kyyyyyyyyyyyyk.',
    '.kkkkkkkkkkkkkk.',
  ],
  item: [
    '..kkkkkkkkkkkk..',
    '.kttttttttttttk.',
    '.kyyyyyyyyyyyyk.',
    '.kkkkkkkkkkkkkk.',
    '.kyycyyycyyycyk.',
    '.kcyyyycyyycyyk.',
    '.kkkkkkkkkkkkkk.',
    '.kttttkyykttttk.',
    '.kttttkkkkttttk.',
    '.kttttttttttttk.',
    '.kyyyyyyyyyyyyk.',
    '.kkkkkkkkkkkkkk.',
  ],
  mimico: [
    '..kkkkkkkkkkkk..',
    '.kttttttttttttk.',
    '.ktykttttttyktk.',
    '.kyyyyyyyyyyyyk.',
    '.kckckckckckcck.',
    '.kkckkkckkkckkk.',
    '.kkkkkttttkkkkk.',
    '.kkckkttttkckkk.',
    '.kckckckckckcck.',
    '.kttttttttttttk.',
    '.kyyyyyyyyyyyyk.',
    '.kkkkkkkkkkkkkk.',
  ],
};

export const ESPADA = {
  presa: [
    '............',
    '............',
    '.....kk.....',
    '....kyyk....',
    '..kkkkkkkk..',
    '..kyyyyyyk..',
    '..kkkkkkkk..',
    '....kcck....',
    '...kkcckk...',
    '..kggkkggk..',
    '.kggggggggk.',
    '.kggkgggggk.',
    'kggggggkgggk',
    'kkkkkkkkkkkk',
  ],
  solta: [
    '.....kk.....',
    '....kyyk....',
    '..kkkkkkkk..',
    '..kyyyyyyk..',
    '..kkkkkkkk..',
    '....kcck....',
    '....kcck....',
    '.....kk.....',
    '............',
    '..kkkkkkkk..',
    '.kggkkkkggk.',
    '.kggggggggk.',
    'kggggggkgggk',
    'kkkkkkkkkkkk',
  ],
};

export const FOGUEIRA = {
  apagada: [
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
    '.....kk.....',
    '....kttk....',
    '.kkkkkkkkkk.',
    '.kttkkkkttk.',
    'kkkk....kkkk',
  ],
  acesa: [
    '.....k......',
    '....ktk.....',
    '....kttk....',
    '...kttytk...',
    '..kttyyttk..',
    '..ktyyyyttk.',
    '.kttyyyyytk.',
    '.kttyccyytk.',
    '..ktycccyk..',
    '.kkkkkkkkkk.',
    '.kttkkkkttk.',
    'kkkk....kkkk',
  ],
};
