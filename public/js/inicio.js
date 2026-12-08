// Ponto de entrada da página principal.
import { iniciarIdioma, t, idiomaAtual } from '../script.js';
import { CONFIG } from './config.js';
import { criarCliente } from './supabase.js';
import { el } from './dom.js';
import { buscarProjetos, cartao, detalhe, esqueleto, falha } from './projetos.js';
import { criarRotas } from './rotas.js';
import { iniciarEasterEggs } from './easter-eggs.js';

const lista = document.getElementById('lista-projetos');
const vistaInicio = document.getElementById('vista-inicio');
const vistaProjeto = document.getElementById('vista-projeto');
const tituloPadrao = document.title;

const estado = { projetos: null, erro: false };

function desenhar(slug) {
  vistaInicio.hidden = slug !== null;
  vistaProjeto.hidden = slug === null;

  if (estado.erro) lista.replaceChildren(falha(carregar));
  else if (!estado.projetos) lista.replaceChildren(esqueleto());
  else if (estado.projetos.length === 0) lista.replaceChildren(el('p', { class: 'cartao', text: t('proj.vazio') }));
  else lista.replaceChildren(...estado.projetos.map(cartao));
  lista.setAttribute('aria-busy', String(!estado.projetos && !estado.erro));

  if (slug === null) {
    vistaProjeto.replaceChildren();
    document.title = tituloPadrao;
    return;
  }
  const projeto = estado.projetos?.find((p) => p.slug === slug);
  const voltar = el('p', {}, el('a', { class: 'botao', href: '/#projetos' }, '← ', t('proj.voltar')));
  if (projeto) {
    vistaProjeto.replaceChildren(detalhe(projeto));
    document.title = `${projeto[`titulo_${idiomaAtual()}`]} · Pedro Gonçalves`;
  } else {
    const aviso = estado.erro ? falha(carregar)
      : estado.projetos ? el('h1', { tabindex: '-1', text: t('proj.naoAchado') })
        : esqueleto();
    vistaProjeto.replaceChildren(el('div', { class: 'detalhe' }, voltar, aviso));
  }
}

const rotas = criarRotas({ desenhar });

async function carregar() {
  estado.erro = false;
  estado.projetos = null;
  desenhar(rotas.slug());
  const sb = criarCliente({ auth: { persistSession: false, autoRefreshToken: false } });
  try {
    if (!sb) throw new Error('Supabase não configurado ou biblioteca indisponível');
    estado.projetos = await buscarProjetos(sb);
  } catch (erro) {
    console.warn('Projetos:', erro.message);
    estado.erro = true;
  }
  desenhar(rotas.slug());
}

function iniciarMenu() {
  const botao = document.getElementById('menu-botao');
  const menu = document.getElementById('menu');
  const alternar = (aberto) => {
    menu.classList.toggle('aberto', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
  };
  botao.addEventListener('click', () => alternar(!menu.classList.contains('aberto')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) alternar(false); });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { alternar(false); botao.focus(); }
  });
}

function aplicarFotos() {
  if (CONFIG.FOTO_RECORTE) {
    const retrato = document.getElementById('retrato');
    const foto = retrato.querySelector('img');
    foto.removeAttribute('width');
    foto.removeAttribute('height');
    foto.src = CONFIG.FOTO_RECORTE;
    retrato.classList.add('recorte');
  }
  if (CONFIG.FOTO_FUNDO) {
    document.getElementById('hero-fundo').style.backgroundImage = `url("${encodeURI(CONFIG.FOTO_FUNDO)}")`;
  }
}

document.addEventListener('idioma', () => desenhar(rotas.slug()));
iniciarIdioma();
iniciarMenu();
aplicarFotos();
iniciarEasterEggs({ projetos: () => estado.projetos });
// Link com âncora (/#contato): rola já e de novo quando os cartões chegam,
// porque eles empurram o resto da página. Se a pessoa já mexeu, não puxa de volta.
const irParaAncora = () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
let mexeu = false;
for (const tipo of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
  addEventListener(tipo, () => { mexeu = true; }, { once: true, passive: true });
}
if (location.hash && rotas.slug() === null) irParaAncora();
carregar().then(() => {
  if (rotas.slug() !== null) document.querySelector('#vista-projeto h1')?.focus({ preventScroll: true });
  else if (location.hash && !mexeu) irParaAncora();
});
