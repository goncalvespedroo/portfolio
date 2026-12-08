// Os segredos da página. Nada aqui é obrigatório para ver o portfólio.
import { t, idiomaAtual } from '../script.js';
import { el, icone, semMovimento } from './dom.js';
import { achar, placar } from './segredos.js';
import { desenho, BAU, ESPADA, FOGUEIRA } from './pixel.js';
import * as jogo from './jogo.js';

const ITENS = {
  pt: ['Teclado +3 de Produtividade', 'Caneca do Café Infinito', 'Pato de Borracha Oracular',
    'Anel do Ponto e Vírgula Perdido', 'Botas do Git Revert', 'Pergaminho da Documentação Atualizada',
    'Elmo do Foco Absoluto', 'Manto do Deploy de Sexta (amaldiçoado)', 'Dado Viciado (ele jura que não)'],
  en: ['Keyboard of +3 Productivity', 'Mug of Infinite Coffee', 'Oracle Rubber Duck',
    'Ring of the Lost Semicolon', 'Boots of Git Revert', 'Scroll of Up-to-date Docs',
    'Helm of Absolute Focus', 'Cloak of the Friday Deploy (cursed)', 'Loaded Die (swears it isn’t)'],
};

const redesenhos = [];
const aoTrocarIdioma = (fn) => { redesenhos.push(fn); fn(); };

let sumico;
export function avisar(texto, classe = '') {
  const aviso = document.getElementById('aviso');
  aviso.textContent = texto;
  aviso.className = `aviso ${classe}`;
  aviso.hidden = false;
  clearTimeout(sumico);
  sumico = setTimeout(() => { aviso.hidden = true; }, 4500);
}
const juntar = (...frases) => frases.filter(Boolean).join(' ');

function faiscas() {
  if (semMovimento()) return;
  const caixa = el('div', { class: 'faiscas', 'aria-hidden': 'true' });
  for (let i = 0; i < 16; i += 1) {
    const estrela = icone('estrela', '');
    estrela.style.left = `${Math.random() * 94}%`;
    estrela.style.top = `${25 + Math.random() * 65}%`;
    estrela.style.animationDelay = `${Math.random() * 0.3}s`;
    caixa.append(estrela);
  }
  document.body.append(caixa);
  setTimeout(() => caixa.remove(), 1700);
}

// ---------- 1. d20 no topo (o terminal usa esta mesma função) ----------
let rolando = null;
export function rolarDadoDoTopo() {
  if (rolando) return rolando;
  const botao = document.getElementById('dado');
  const visor = document.getElementById('dado-numero');
  const n = jogo.rolarD20();
  rolando = new Promise((resolver) => {
    const parado = semMovimento();
    let giro;
    if (!parado) {
      botao.classList.add('rolando');
      giro = setInterval(() => { visor.textContent = jogo.rolarD20(); }, 70);
    }
    setTimeout(() => {
      clearInterval(giro);
      botao.classList.remove('rolando');
      visor.textContent = n;
      const tipo = jogo.resultadoD20(n);
      avisar(juntar(t(`d20.${tipo}`, { n }), achar('d20')), tipo);
      if (tipo === 'critico') faiscas();
      rolando = null;
      resolver(n);
    }, parado ? 0 : 700);
  });
  return rolando;
}

// ---------- 2. Estrelas em binário ----------
function montarEstrelas() {
  const raiz = document.getElementById('estrelas');
  const bytes = [Array(8).fill(false), Array(8).fill(false)];
  let vencido = false;

  const dica = el('p', { class: 'estrelas__dica' });
  const leitura = el('p', { class: 'estrelas__leitura', role: 'status' });
  const grupos = bytes.map((bits, letra) => {
    const botoes = bits.map((_, i) => {
      const digito = el('span', { 'aria-hidden': 'true', text: '0' });
      const botao = el('button', { type: 'button', class: 'bit', 'aria-pressed': 'false' }, icone('estrela', ''), digito);
      botao.addEventListener('click', () => {
        bits[i] = !bits[i];
        botao.setAttribute('aria-pressed', String(bits[i]));
        digito.textContent = bits[i] ? '1' : '0';
        conferir();
      });
      return botao;
    });
    return { letra, botoes, no: el('div', { class: 'byte', role: 'group' }, botoes) };
  });

  function escrever(extra = '') {
    const venceu = jogo.palavraDe(bytes) === jogo.PALAVRA_SECRETA;
    leitura.textContent = venceu
      ? juntar(t('estrelas.venceu'), extra)
      : t('estrelas.leitura', { p: jogo.palavraDe(bytes) });
  }
  function conferir() {
    const venceu = jogo.palavraDe(bytes) === jogo.PALAVRA_SECRETA;
    raiz.classList.toggle('venceu', venceu);
    escrever(venceu ? achar('estrelas') : '');
    if (venceu && !vencido) faiscas();
    vencido = venceu;
  }

  raiz.append(dica, ...grupos.map((g) => g.no), leitura);
  aoTrocarIdioma(() => {
    dica.textContent = t('estrelas.dica');
    for (const g of grupos) {
      g.no.setAttribute('aria-label', t('estrelas.grupo', { n: g.letra + 1 }));
      g.botoes.forEach((b, i) => b.setAttribute('aria-label', t('estrelas.bit', { v: 128 >> i })));
    }
    escrever();
  });
}

// ---------- Brinquedos com pixel art ----------
function brinquedo(id, titulo) {
  const raiz = document.getElementById(id);
  const h3 = el('h3');
  const botao = el('button', { type: 'button', class: 'gatilho' });
  const frase = el('p', { role: 'status' });
  raiz.append(h3, botao, frase);
  return { raiz, h3, botao, frase, titulo };
}

// ---------- 3. Baú ou mímico ----------
function montarBau() {
  const { h3, botao, frase } = brinquedo('bau');
  let estado = 'fechado';
  let item = 0;
  let extra = '';
  const escrever = () => {
    h3.textContent = t('bau.titulo');
    botao.setAttribute('aria-label', t('bau.rotulo'));
    frase.textContent = juntar(
      estado === 'item' ? t('bau.item', { item: ITENS[idiomaAtual()][item] }) : t(`bau.${estado}`),
      extra,
    );
  };
  const desenhar = () => botao.replaceChildren(desenho(BAU[estado]));
  botao.addEventListener('click', () => {
    if (estado !== 'fechado') {
      estado = 'fechado';
      extra = '';
    } else {
      estado = jogo.abrirBau();
      item = Math.floor(Math.random() * ITENS.pt.length);
      extra = achar('bau');
      if (estado === 'mimico' && !semMovimento()) {
        const pagina = document.getElementById('conteudo');
        botao.classList.add('mordida');
        pagina.classList.add('tremendo');
        setTimeout(() => { botao.classList.remove('mordida'); pagina.classList.remove('tremendo'); }, 900);
      }
    }
    desenhar();
    escrever();
  });
  desenhar();
  aoTrocarIdioma(escrever);
}

// ---------- 7. Espada na pedra ----------
function montarEspada() {
  const { h3, botao, frase } = brinquedo('espada');
  let precisa = jogo.forcaNecessaria();
  let puxoes = 0;
  let extra = '';
  const solta = () => puxoes >= precisa;
  const desenhar = () => botao.replaceChildren(desenho(solta() ? ESPADA.solta : ESPADA.presa));
  const escrever = () => {
    h3.textContent = t('espada.titulo');
    botao.setAttribute('aria-label', t('espada.rotulo'));
    const chave = solta() ? 'espada.solta' : puxoes ? 'espada.presa' : 'espada.parada';
    frase.textContent = juntar(t(chave, { n: puxoes }), extra);
  };
  botao.addEventListener('click', () => {
    if (solta()) {
      puxoes = 0;
      precisa = jogo.forcaNecessaria();
      extra = '';
    } else {
      puxoes += 1;
      if (solta()) { extra = achar('espada'); faiscas(); }
    }
    desenhar();
    botao.classList.add('puxando');
    setTimeout(() => botao.classList.remove('puxando'), 350);
    escrever();
  });
  desenhar();
  aoTrocarIdioma(escrever);
}

// ---------- 8. Fogueira ----------
function montarFogueira() {
  const raiz = document.getElementById('fogueira');
  const botao = el('button', { type: 'button', class: 'gatilho' }, desenho(FOGUEIRA.apagada));
  raiz.append(botao);
  botao.addEventListener('click', () => {
    botao.replaceChildren(desenho(FOGUEIRA.acesa));
    raiz.classList.add('acesa');
    const novo = achar('fogueira');
    avisar(juntar(t('fogueira.salvo', placar()), novo));
    setTimeout(() => raiz.classList.remove('acesa'), 3100);
  });
  aoTrocarIdioma(() => botao.setAttribute('aria-label', t('fogueira.rotulo')));
}

// ---------- 4 e 5. Terminal e desafio do console ----------
function montarTerminal({ projetos }) {
  const saida = el('div', { class: 'terminal__saida', role: 'log', tabindex: '0' });
  const entrada = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '80' });
  const titulo = el('strong', { id: 'terminal-titulo' });
  const fechar = el('button', { type: 'button', class: 'botao' });
  const rotulo = el('label', { class: 'so-leitor', for: 'terminal-entrada' });
  entrada.id = 'terminal-entrada';
  const form = el('form', {}, el('span', { 'aria-hidden': 'true', text: '$' }), rotulo, entrada);
  const dialogo = el('dialog', { class: 'terminal', 'aria-labelledby': 'terminal-titulo' },
    el('div', { class: 'terminal__topo' }, titulo, fechar), saida, form);
  document.body.append(dialogo);

  const escrever = (...textos) => {
    saida.append(...textos.map((texto) => el('p', { text: texto })));
    saida.scrollTop = saida.scrollHeight;
  };

  async function executar(linha) {
    const [comando = '', ...resto] = linha.trim().toLowerCase().split(/\s+/);
    const alvo = resto.join(' ');
    if (!comando) return;
    escrever(`$ ${linha.trim()}`);
    if (comando === 'help') escrever(t('term.help'));
    else if (comando === 'ls') {
      const lista = projetos();
      if (!lista) escrever(t('term.semProjetos'));
      else escrever(...lista.map((p) => `${p.slug.padEnd(16)} ${p[`titulo_${idiomaAtual()}`]}`), 'curriculo');
    } else if (comando === 'cat' && ['curriculo', 'currículo', 'resume', 'curriculo.pdf'].includes(alvo)) {
      escrever('João Pedro Gonçalves', t('hero.titulo'), '', `${t('fatos.curso')}: ${t('fatos.cursoV')}`, '',
        `${t('exp.t')}:`, `- Siqueira Tecnologia · ${t('exp.siq.p')} (${t('exp.siq.q')})`,
        `- ProEduka · ${t('exp.pro.p')}`, `- BeWear · ${t('exp.bew.p')}`,
        `- Knex Consultoria Jr · ${t('exp.knex.p')}`, `- ${t('exp.ext.t')} · ${t('exp.ext.p')}`, '',
        `${t('fatos.idiomas')}: ${t('fatos.idiomasV')}`, t('term.cv.pdf'));
    } else if (comando === 'roll' && ['', 'd20'].includes(alvo)) {
      escrever(t('term.roll', { n: await rolarDadoDoTopo() }));
    } else if (comando === 'whoami' || comando === 'sudo') escrever(t('term.whoami'));
    else if (comando === 'segredos' || comando === 'secrets') escrever(t('term.segredos', placar()));
    else if (comando === 'resposta' || comando === 'answer') {
      if (jogo.respostaDoDesafio(alvo)) escrever(juntar(t('term.certo'), achar('console')));
      else escrever(t('term.errado'));
    } else if (comando === 'clear') saida.replaceChildren();
    else if (comando === 'exit' || comando === 'quit') dialogo.close();
    else escrever(t('term.naoAchado', { c: linha.trim() }));
  }

  function abrir() {
    if (document.querySelector('dialog[open]')) return;
    const novo = achar('terminal');
    dialogo.showModal();
    if (!saida.firstChild) escrever(t('term.oi'));
    if (novo) escrever(novo);
    entrada.focus();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const linha = entrada.value;
    entrada.value = '';
    executar(linha);
  });
  fechar.addEventListener('click', () => dialogo.close());
  document.getElementById('abrir-terminal').addEventListener('click', abrir);

  const detectar = jogo.detectorDeSequencia();
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (detectar(e.key)) { e.preventDefault(); abrir(); }
  });

  aoTrocarIdioma(() => {
    titulo.textContent = t('term.titulo');
    fechar.textContent = t('term.fechar');
    rotulo.textContent = t('term.comando');
  });
}

export function iniciarEasterEggs({ projetos }) {
  montarEstrelas();
  montarBau();
  montarEspada();
  montarFogueira();
  montarTerminal({ projetos });
  document.getElementById('dado').addEventListener('click', rolarDadoDoTopo);

  const contador = document.getElementById('contador-segredos');
  const contar = () => { contador.textContent = t('segredos.contador', placar()); };
  contar();
  document.addEventListener('segredo', contar);
  document.addEventListener('idioma', () => { contar(); redesenhos.forEach((fn) => fn()); });

  console.log(`%c⚔ ${t('console.desafio')}`, 'font-size:14px;font-weight:bold');
}
