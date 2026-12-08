// Os segredos da página. Nada aqui é obrigatório para ver o portfólio.
// Nada na tela anuncia que eles existem: só aparece texto depois que a pessoa mexe.
import { t, idiomaAtual } from '../script.js';
import { el, icone, semMovimento } from './dom.js';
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
      avisar(t(`d20.${tipo}`, { n }), tipo);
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
  let mexeu = false;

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
        mexeu = true;
        conferir();
      });
      return botao;
    });
    return { letra, botoes, no: el('div', { class: 'byte', role: 'group' }, botoes) };
  });

  function escrever() {
    if (!mexeu) return;
    const resposta = jogo.respostaDasEstrelas(bytes);
    leitura.textContent = resposta ? t('estrelas.venceu', { p: resposta }) : t('estrelas.leitura', { p: jogo.palavraDe(bytes) });
  }
  function conferir() {
    const venceu = jogo.respostaDasEstrelas(bytes) !== null;
    raiz.classList.toggle('venceu', venceu);
    escrever();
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

// ---------- 3. Baú ou mímico ----------
const QUADROS = { fechado: 'bau-fechado', item: 'bau-tesouro', mimico: 'bau-mimico' };
const quadro = (estado) => `/assets/${QUADROS[estado]}.png`;

function montarBau() {
  const raiz = document.getElementById('bau');
  const frase = el('p', { role: 'status' });
  const imagem = el('img', { src: quadro('fechado'), alt: '', width: '842', height: '778', loading: 'lazy' });
  const botao = el('button', { type: 'button', class: 'gatilho' }, imagem);
  raiz.append(frase, botao);
  let estado = 'fechado';
  let item = 0;
  const escrever = () => {
    botao.setAttribute('aria-label', t('bau.rotulo'));
    frase.textContent = estado === 'fechado' ? ''
      : t(`bau.${estado}`, { item: ITENS[idiomaAtual()][item] });
  };
  // baixa os outros desenhos antes do clique, para a troca não piscar
  const adiantar = () => { for (const e of ['item', 'mimico']) new Image().src = quadro(e); };
  botao.addEventListener('pointerenter', adiantar, { once: true });
  botao.addEventListener('focus', adiantar, { once: true });
  botao.addEventListener('click', () => {
    if (estado !== 'fechado') {
      estado = 'fechado';
    } else {
      estado = jogo.abrirBau();
      item = Math.floor(Math.random() * ITENS.pt.length);
      if (estado === 'mimico' && !semMovimento()) {
        const pagina = document.getElementById('conteudo');
        botao.classList.add('mordida');
        pagina.classList.add('tremendo');
        setTimeout(() => { botao.classList.remove('mordida'); pagina.classList.remove('tremendo'); }, 900);
      }
    }
    imagem.src = quadro(estado);
    escrever();
  });
  aoTrocarIdioma(escrever);
}

// ---------- 7. Espada na pedra ----------
function montarEspada() {
  const raiz = document.getElementById('espada');
  const frase = el('p', { role: 'status' });
  const imagem = el('img', { src: '/assets/espada-presa.png', alt: '', width: '921', height: '1828', loading: 'lazy' });
  const botao = el('button', { type: 'button', class: 'gatilho' }, imagem);
  raiz.append(botao, frase);
  let precisa = jogo.forcaNecessaria();
  let puxoes = 0;
  let falando = false;
  let calar;
  const solta = () => puxoes >= precisa;
  const escrever = () => {
    botao.setAttribute('aria-label', t('espada.rotulo'));
    frase.textContent = falando ? t(solta() ? 'espada.solta' : 'espada.presa', { n: puxoes }) : '';
  };
  const adiantar = () => { new Image().src = '/assets/espada-solta.png'; };
  botao.addEventListener('pointerenter', adiantar, { once: true });
  botao.addEventListener('focus', adiantar, { once: true });
  botao.addEventListener('click', () => {
    if (solta()) {
      puxoes = 0;
      precisa = jogo.forcaNecessaria();
      falando = false;
    } else {
      puxoes += 1;
      falando = true;
      if (solta()) faiscas();
    }
    imagem.src = `/assets/espada-${solta() ? 'solta' : 'presa'}.png`;
    botao.classList.add('puxando');
    setTimeout(() => botao.classList.remove('puxando'), 350);
    // depois de uns segundos volta a ser só a imagem
    clearTimeout(calar);
    calar = setTimeout(() => { falando = false; escrever(); }, 4000);
    escrever();
  });
  aoTrocarIdioma(escrever);
}

// ---------- 8. Fogueira ----------
function montarFogueira() {
  const raiz = document.getElementById('fogueira');
  const acesa = '/assets/fogueira-acesa.png';
  const imagem = el('img', { src: '/assets/fogueira-apagada.png', alt: '', width: '63', height: '72', loading: 'lazy' });
  const botao = el('button', { type: 'button', class: 'gatilho' }, imagem);
  raiz.append(botao);
  const adiantar = () => { new Image().src = acesa; };
  botao.addEventListener('pointerenter', adiantar, { once: true });
  botao.addEventListener('focus', adiantar, { once: true });
  botao.addEventListener('click', () => {
    imagem.src = acesa;
    raiz.classList.add('acesa');
    avisar(t('fogueira.salvo'));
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
    else if (comando === 'resposta' || comando === 'answer') {
      escrever(t(jogo.respostaDoDesafio(alvo) ? 'term.certo' : 'term.errado'));
    } else if (comando === 'clear') saida.replaceChildren();
    else if (comando === 'exit' || comando === 'quit') dialogo.close();
    else escrever(t('term.naoAchado', { c: linha.trim() }));
  }

  function abrir() {
    if (document.querySelector('dialog[open]')) return;
    dialogo.showModal();
    if (!saida.firstChild) escrever(t('term.oi'));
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

  document.addEventListener('idioma', () => redesenhos.forEach((fn) => fn()));

  console.log(`%c⚔ ${t('console.desafio')}`, 'font-size:14px;font-weight:bold');
}
