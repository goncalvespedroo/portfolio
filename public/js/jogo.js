// Regras dos easter eggs, separadas da tela para poder testar.
// "sorte" é uma função como Math.random (0 ≤ n < 1), trocável nos testes.

export const rolarD20 = (sorte = Math.random) => Math.floor(sorte() * 20) + 1;
export const resultadoD20 = (n) => (n === 20 ? 'critico' : n === 1 ? 'falha' : 'normal');

export const DT_MASMORRA = 11;
export const passouNoTeste = (n, dt = DT_MASMORRA) => n >= dt;

export const abrirBau = (sorte = Math.random) => (sorte() < 0.5 ? 'item' : 'mimico');

// Estrelinhas: 8 bits por letra, o primeiro vale 128.
export const byteDe = (bits) => bits.reduce((n, b) => n * 2 + (b ? 1 : 0), 0);
export const letraDe = (bits) => {
  const n = byteDe(bits);
  return n > 32 && n < 127 ? String.fromCharCode(n) : '·';
};
export const palavraDe = (bytes) => bytes.map(letraDe).join('');

// Devolve a resposta formada pelas estrelas ('XP' ou '42'), ou null.
// 42 vale escrito em texto ('4' e '2') ou como número num grupo, com o outro apagado.
export function respostaDasEstrelas(bytes) {
  const palavra = palavraDe(bytes);
  if (palavra === 'XP' || palavra === '42') return palavra;
  const [menor, maior] = bytes.map(byteDe).sort((a, b) => a - b);
  return menor === 0 && maior === 42 ? '42' : null;
}

export const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];

// Recebe uma tecla por vez e devolve true quando "sudo" ou o código Konami fecham.
export function detectorDeSequencia() {
  let teclas = [];
  return (tecla) => {
    teclas = [...teclas, String(tecla).toLowerCase()].slice(-KONAMI.length);
    const achou = teclas.slice(-4).join(',') === 's,u,d,o' || teclas.join(',') === KONAMI.join(',');
    if (achou) teclas = [];
    return achou;
  };
}

// 0x2A de vida, 0b110 de dano por golpe: 42 / 6.
export const respostaDoDesafio = (texto) => String(texto ?? '').trim() === String(0x2a / 0b110);

// Espada na pedra: precisa de 3 a 6 puxões.
export const forcaNecessaria = (sorte = Math.random) => 3 + Math.floor(sorte() * 4);
