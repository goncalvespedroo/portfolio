// Busca os projetos no Supabase e monta o cartão e a página de detalhe.
// O painel admin usa as mesmas funções na prévia: o que se vê é o que sai.
import { CONFIG } from './config.js';
import { el, icone, comCodigo } from './dom.js';
import { linhas, periodo, urlSegura } from './formato.js';
import { urlDoArquivo } from './meta.js';
import { t, idiomaAtual } from '../script.js';

export const porOrdem = (a, b) => a.ordem - b.ordem || String(a.criado_em).localeCompare(String(b.criado_em));

export async function buscarProjetos(sb, { incluirRascunhos = false } = {}) {
  let consulta = sb.from('projetos').select('*, projeto_midias(*)');
  if (!incluirRascunhos) consulta = consulta.eq('publicado', true);
  const { data, error } = await consulta.order('ordem').order('criado_em').abortSignal(AbortSignal.timeout(12000));
  if (error) throw error;
  for (const p of data) p.projeto_midias = (p.projeto_midias ?? []).sort(porOrdem);
  return data;
}

const campo = (objeto, nome) => objeto[`${nome}_${idiomaAtual()}`] || objeto[`${nome}_pt`] || '';
export const arquivo = (caminho) => urlDoArquivo(CONFIG.SUPABASE_URL, caminho);
const capaDe = (projeto) => projeto.projeto_midias?.find((m) => m.capa && m.caminho);

function etiquetas(projeto) {
  const status = campo(projeto, 'status');
  const quando = periodo(projeto.data_inicio, projeto.data_fim, idiomaAtual());
  const item = (rotulo, texto, simbolo, classe = '') =>
    el('li', { class: `etiqueta ${classe}` },
      simbolo, rotulo && el('span', { class: 'so-leitor', text: `${rotulo}: ` }), texto);
  return el('ul', { class: 'etiquetas' },
    projeto.destaque && item('', t('proj.destaque'), icone('estrela', ''), 'etiqueta--destaque'),
    status && item(t('proj.status'), status, el('span', { 'aria-hidden': 'true', text: '●' })),
    quando && item(t('proj.periodo'), quando, el('span', { 'aria-hidden': 'true', text: '◷' })));
}

function linksExternos(projeto) {
  const link = (url, rotulo) => url && el('a', { href: url, rel: 'noopener' }, rotulo, icone('externo', ''));
  return [link(urlSegura(projeto.repo_url), t('rot.repo')), link(urlSegura(projeto.demo_url), t('rot.demo'))];
}

const tecnologias = (projeto) =>
  el('ul', { class: 'tags', 'aria-label': t('rot.tecnologias') },
    (projeto.tecnologias ?? []).map((nome) => el('li', { text: nome })));

const imagem = (midia, classe) =>
  el('img', { class: classe, src: arquivo(midia.caminho), alt: campo(midia, 'alt'), loading: 'lazy', decoding: 'async' });

export function cartao(projeto) {
  const titulo = campo(projeto, 'titulo');
  const capa = capaDe(projeto);
  return el('article', { class: `cartao projeto${projeto.destaque ? ' destaque' : ''}` },
    capa && imagem(capa, 'capa'),
    etiquetas(projeto),
    el('h3', { text: titulo }),
    el('p', {}, comCodigo(campo(projeto, 'resumo'))),
    tecnologias(projeto),
    el('div', { class: 'links' },
      el('a', { class: 'botao botao--preto', href: `/projetos/${projeto.slug}`, 'data-slug': projeto.slug },
        t('proj.detalhes'), el('span', { class: 'so-leitor', text: `: ${titulo}` })),
      linksExternos(projeto)));
}

function figura(midia) {
  const legenda = campo(midia, 'legenda');
  let conteudo;
  if (midia.tipo === 'youtube') {
    conteudo = el('iframe', {
      src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(midia.youtube_id)}`,
      title: legenda || t('proj.video'), loading: 'lazy',
      allow: 'encrypted-media; picture-in-picture; fullscreen', referrerpolicy: 'strict-origin-when-cross-origin',
    });
  } else if (midia.tipo === 'video') {
    // preload="none": o vídeo só gasta a cota quando alguém dá play.
    conteudo = el('video', {
      src: arquivo(midia.caminho), poster: midia.poster ? arquivo(midia.poster) : null,
      controls: true, preload: 'none', playsinline: true, 'aria-label': campo(midia, 'alt') || legenda || t('proj.video'),
    });
  } else {
    conteudo = imagem(midia);
  }
  return el('figure', { class: 'cartao' }, conteudo, legenda && el('figcaption', { text: legenda }));
}

export function detalhe(projeto) {
  const capa = capaDe(projeto);
  const galeria = (projeto.projeto_midias ?? []).filter((m) => m !== capa);
  const bloco = (rotulo, ...conteudo) => el('section', {}, el('h2', { text: rotulo }), conteudo);
  const lista = (nome, rotulo) => {
    const itens = linhas(campo(projeto, nome));
    return itens.length > 0 && bloco(rotulo, el('ul', {}, itens.map((i) => el('li', {}, comCodigo(i)))));
  };
  const problema = linhas(campo(projeto, 'problema'));
  return el('article', { class: 'detalhe' },
    el('p', {}, el('a', { class: 'botao', href: '/#projetos' }, '← ', t('proj.voltar'))),
    el('header', {},
      el('h1', { tabindex: '-1', text: campo(projeto, 'titulo') }),
      etiquetas(projeto),
      el('p', { class: 'resumo' }, comCodigo(campo(projeto, 'resumo')))),
    capa && el('div', { class: 'galeria' }, figura(capa)),
    problema.length > 0 && bloco(t('rot.problema'), problema.map((p) => el('p', {}, comCodigo(p)))),
    lista('construi', t('rot.construi')),
    lista('decisoes', t('rot.decisoes')),
    projeto.tecnologias?.length > 0 && bloco(t('rot.tecnologias'), tecnologias(projeto)),
    el('div', { class: 'links' }, linksExternos(projeto)),
    galeria.length > 0 && bloco(t('proj.galeria'), el('div', { class: 'galeria' }, galeria.map(figura))));
}

export const esqueleto = () =>
  el('div', { class: 'cartao papel', role: 'status' },
    el('p', { text: t('proj.carregando') }), el('span'), el('span'), el('span'));

export const falha = (tentarDeNovo) =>
  el('div', { class: 'cartao' },
    el('p', { text: t('proj.erro') }),
    el('div', { class: 'links' },
      el('button', { type: 'button', class: 'botao botao--preto', onclick: tentarDeNovo, text: t('proj.tentar') }),
      el('a', { href: 'https://github.com/goncalvespedroo' }, t('proj.erroLink'))));
