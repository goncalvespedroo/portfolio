// Painel admin. A tela só facilita o uso: quem impede escrita indevida é o RLS.
import { iniciarIdioma, idiomaAtual, registrar, traduzir, t } from '../script.js';
import { textosAdmin } from './textos-admin.js';
import { CONFIG } from './config.js';
import { criarCliente } from './supabase.js';
import { el } from './dom.js';
import { gerarSlug, tecnologiasDe, validarProjeto, validarArquivo, idYouTube, periodo, TIPOS_VIDEO } from './formato.js';
import { buscarProjetos, cartao, detalhe, arquivo as urlPublica } from './projetos.js';
import { comprimirImagem, posterDoVideo, enviarArquivo, novoCaminho } from './midia.js';
import { expirou } from './sessao.js';

registrar(textosAdmin);

const $ = (id) => document.getElementById(id);
const ATIVIDADE = 'admin.atividade';
const MIDIA_TEXTOS = ['alt_pt', 'alt_en', 'legenda_pt', 'legenda_en'];

// sessionStorage: a sessão some quando a aba é fechada.
const sb = criarCliente({ auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true } });

let projetos = [];
let editando = null; // projeto aberto no editor ({} se for novo)
let sujo = false; // há mudanças não salvas no formulário
let logado = false;

// ---------- Mensagens e diálogos ----------
let sumico;
function avisar(chave, valores, erro = false) {
  const aviso = $('aviso');
  aviso.textContent = `${erro ? '✕' : '✓'} ${t(chave, valores)}`;
  aviso.className = `aviso${erro ? ' erro' : ''}`;
  aviso.setAttribute('role', erro ? 'alert' : 'status');
  aviso.hidden = false;
  clearTimeout(sumico);
  sumico = setTimeout(() => { aviso.hidden = true; }, erro ? 9000 : 4000);
}

function avisarErro(erro) {
  console.warn(erro);
  if (erro?.code === '23505') avisar('adm.erro.slugUsado', {}, true);
  else if (String(erro?.message).startsWith('adm.')) avisar(erro.message, {}, true);
  else avisar('adm.erro.geral', { m: erro?.message ?? String(erro) }, true);
}

// Diálogo próprio no lugar do confirm() do navegador.
let pendente = null; // resposta que o diálogo aberto está esperando
function responder(valor) {
  const resolver = pendente;
  pendente = null;
  if ($('confirmar').open) $('confirmar').close();
  resolver?.(valor);
}

function confirmar(titulo, texto) {
  responder(false);
  $('confirmar-titulo').textContent = titulo;
  $('confirmar-texto').textContent = texto;
  $('confirmar').showModal();
  return new Promise((resolver) => { pendente = resolver; });
}

function iniciarDialogo() {
  const dialogo = $('confirmar');
  dialogo.addEventListener('click', (e) => {
    const botao = e.target.closest('button[value]');
    if (botao) responder(botao.value === 'sim');
  });
  dialogo.addEventListener('cancel', () => responder(false)); // Esc
  // O evento "close" pode chegar atrasado, com o diálogo seguinte já aberto:
  // por isso ele só conta se o diálogo estiver mesmo fechado.
  dialogo.addEventListener('close', () => { if (!dialogo.open) responder(false); });
}

// ---------- Sessão ----------
function marcarAtividade() {
  sessionStorage.setItem(ATIVIDADE, String(Date.now()));
}

// Guarda a chave junto: trocar o idioma também traduz a mensagem.
function mensagemLogin(chave = '', valores) {
  const alvo = $('login-erro');
  if (chave && !valores) alvo.dataset.i18n = chave;
  else delete alvo.dataset.i18n;
  alvo.textContent = chave ? t(chave, valores) : '';
}

function mostrarLogin(chave) {
  logado = false;
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  $('painel').hidden = true;
  $('sair').hidden = true;
  $('login').hidden = false;
  mensagemLogin(chave);
  $('login').elements.senha.value = '';
}

async function mostrarPainel() {
  logado = true;
  marcarAtividade();
  $('login').hidden = true;
  $('login').reset();
  $('painel').hidden = false;
  $('sair').hidden = false;
  if (!editando) await carregarLista();
}

async function sair(chave) {
  mostrarLogin(chave);
  sessionStorage.removeItem(ATIVIDADE);
  try { await sb.auth.signOut(); } catch (erro) { console.warn(erro); }
  // Sem rede o signOut pode falhar: apaga o token local de qualquer jeito.
  Object.keys(sessionStorage).filter((c) => c.startsWith('sb-')).forEach((c) => sessionStorage.removeItem(c));
}

function conferirInatividade() {
  if (logado && expirou(sessionStorage.getItem(ATIVIDADE))) sair('adm.expirou');
}

function vigiarSessao() {
  const usar = () => {
    if (!logado) return;
    // primeiro confere: voltar depois de 40 min não pode renovar a sessão
    if (expirou(sessionStorage.getItem(ATIVIDADE))) conferirInatividade();
    else marcarAtividade();
  };
  for (const tipo of ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart']) {
    document.addEventListener(tipo, usar, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', conferirInatividade);
  setInterval(conferirInatividade, 15000);
  sb.auth.onAuthStateChange((evento) => {
    if (evento === 'SIGNED_OUT' && logado) mostrarLogin();
  });
}

async function ehAdmin() {
  const { data, error } = await sb.rpc('is_admin');
  if (error) throw error;
  return data === true;
}

async function entrar(evento) {
  evento.preventDefault();
  const form = evento.target;
  const botao = form.querySelector('[type="submit"]');
  botao.disabled = true;
  mensagemLogin();
  try {
    const { error } = await sb.auth.signInWithPassword({
      email: form.elements.email.value.trim(),
      password: form.elements.senha.value,
    });
    // mensagem genérica: não revela se o e-mail existe
    if (error) mensagemLogin('adm.erro.login');
    else if (!(await ehAdmin())) await sair('adm.erro.naoAdmin');
    else await mostrarPainel();
  } catch (erro) {
    mensagemLogin('adm.erro.geral', { m: erro.message });
  } finally {
    botao.disabled = false;
  }
}

// ---------- Arrastar para ordenar (os botões ↑ ↓ servem teclado e toque) ----------
function arrastavel(lista, aoSoltar) {
  let arrastado = null;
  lista.addEventListener('pointerdown', (e) => {
    const item = e.target.closest('li[data-id]');
    if (item) item.draggable = Boolean(e.target.closest('.admin__alca'));
  });
  lista.addEventListener('dragstart', (e) => {
    arrastado = e.target.closest('li[data-id]');
    arrastado?.classList.add('arrastando');
    e.dataTransfer.setData('text/plain', arrastado?.dataset.id ?? '');
  });
  lista.addEventListener('dragover', (e) => {
    const alvo = e.target.closest('li[data-id]');
    if (!arrastado || !alvo) return;
    e.preventDefault();
    if (alvo === arrastado) return;
    const { top, height } = alvo.getBoundingClientRect();
    alvo[e.clientY < top + height / 2 ? 'before' : 'after'](arrastado);
  });
  lista.addEventListener('drop', (e) => e.preventDefault());
  lista.addEventListener('dragend', () => {
    if (!arrastado) return;
    arrastado.classList.remove('arrastando');
    arrastado = null;
    aoSoltar([...lista.querySelectorAll(':scope > li[data-id]')].map((li) => li.dataset.id));
  });
}

const mover = (ids, id, passo) => {
  const de = ids.indexOf(id);
  const para = de + passo;
  if (para < 0 || para >= ids.length) return null;
  const nova = [...ids];
  [nova[de], nova[para]] = [nova[para], nova[de]];
  return nova;
};

const alca = () => el('span', { class: 'admin__alca', 'aria-hidden': 'true', title: t('adm.arrastar'), text: '⠿' });

function botoesDeOrdem(id, posicao, total, aoMover, nome) {
  const botao = (passo, seta, chave, desligado) => el('button', {
    type: 'button', class: 'botao', disabled: desligado, 'aria-label': `${t(chave)}: ${nome}`,
    'data-mover': `${id}:${passo}`, onclick: () => aoMover(id, passo), text: seta,
  });
  return [botao(-1, '↑', 'adm.subir', posicao === 0), botao(1, '↓', 'adm.descer', posicao === total - 1)];
}

const focarMovido = (raiz, id, passo) => {
  const botao = raiz.querySelector(`[data-mover="${id}:${passo}"]:not(:disabled)`)
    ?? raiz.querySelector(`[data-mover="${id}:${-passo}"]`);
  botao?.focus();
};

// ---------- Lista de projetos ----------
async function carregarLista() {
  try {
    projetos = await buscarProjetos(sb, { incluirRascunhos: true });
    desenharLista();
  } catch (erro) {
    avisarErro(erro);
  }
}

function desenharLista() {
  const lista = $('lista');
  if (projetos.length === 0) {
    lista.replaceChildren(el('li', { class: 'cartao', text: t('adm.vazio') }));
    return;
  }
  lista.replaceChildren(...projetos.map((p, i) => {
    const nome = p[`titulo_${idiomaAtual()}`];
    const quando = periodo(p.data_inicio, p.data_fim, idiomaAtual());
    return el('li', { class: 'cartao admin__item', 'data-id': p.id },
      el('div', { class: 'admin__item-topo' },
        alca(), el('strong', { text: nome }),
        el('span', { class: 'etiqueta', text: t(p.publicado ? 'adm.publicado' : 'adm.rascunho') }),
        p.destaque && el('span', { class: 'etiqueta etiqueta--destaque', text: t('adm.destaqueMarca') }),
        quando && el('span', { text: quando })),
      el('div', { class: 'admin__acoes' },
        botoesDeOrdem(p.id, i, projetos.length, moverProjeto, nome),
        el('button', { type: 'button', class: 'botao', onclick: () => abrirEditor(p), 'aria-label': `${t('adm.editar')}: ${nome}`, text: t('adm.editar') }),
        el('button', { type: 'button', class: 'botao', onclick: () => excluirProjeto(p), 'aria-label': `${t('adm.excluir')}: ${nome}`, text: t('adm.excluir') })));
  }));
}

async function salvarOrdemProjetos(ids) {
  projetos = ids.map((id) => projetos.find((p) => p.id === id));
  desenharLista();
  const { error } = await sb.rpc('reordenar_projetos', { ids });
  if (error) { avisarErro(error); await carregarLista(); } else avisar('adm.ok.ordem');
}

async function moverProjeto(id, passo) {
  const ids = mover(projetos.map((p) => p.id), id, passo);
  if (!ids) return;
  const salvando = salvarOrdemProjetos(ids);
  focarMovido($('lista'), id, passo);
  await salvando;
}

// Apaga a linha primeiro e os arquivos depois: se algo falhar no meio, sobra um
// arquivo órfão, nunca um projeto no ar com imagem quebrada.
async function apagarArquivos(caminhos) {
  const lista = caminhos.filter(Boolean);
  if (lista.length === 0) return true;
  const { error } = await sb.storage.from('projetos').remove(lista);
  return !error;
}

async function excluirProjeto(projeto) {
  const nome = projeto[`titulo_${idiomaAtual()}`];
  if (!(await confirmar(t('adm.excluirTitulo'), t('adm.excluirProjeto', { nome })))) return;
  const { data, error } = await sb.from('projetos').delete().eq('id', projeto.id).select('id');
  if (error || data.length !== 1) return avisarErro(error ?? new Error('adm.erro.naoAdmin'));
  const limpou = await apagarArquivos(projeto.projeto_midias.flatMap((m) => [m.caminho, m.poster]));
  avisar(limpou ? 'adm.ok.excluido' : 'adm.aviso.arquivos', {}, !limpou);
  await carregarLista();
  $('novo').focus();
}

// ---------- Editor ----------
const CAMPOS_PAR = [
  { nome: 'titulo', obrigatorio: true },
  { nome: 'resumo', obrigatorio: true, area: true },
  { nome: 'status' },
  { nome: 'problema', area: true },
  { nome: 'construi', area: true, dica: 'adm.f.listaDica' },
  { nome: 'decisoes', area: true, dica: 'adm.f.listaDica' },
];

const rotulado = (chave, controle, { sufixo = '', dica } = {}) =>
  el('label', {},
    el('span', {}, el('span', { 'data-i18n': chave }), sufixo),
    controle,
    dica && el('span', { class: 'admin__dica', 'data-i18n': dica }));

function montarFormulario(p) {
  const entrada = (nome, extra = {}) => el('input', { name: nome, value: p[nome] ?? '', ...extra });
  const marcar = (nome, chave) =>
    el('label', { class: 'admin__marcar' }, el('input', { type: 'checkbox', name: nome, checked: Boolean(p[nome]) }), el('span', { 'data-i18n': chave }));
  const par = ({ nome, obrigatorio, area, dica }) =>
    el('div', { class: 'admin__par' }, ['pt', 'en'].map((lang) => {
      const id = `${nome}_${lang}`;
      const controle = area
        ? el('textarea', { name: id, lang: lang === 'pt' ? 'pt-BR' : 'en', required: obrigatorio })
        : entrada(id, { lang: lang === 'pt' ? 'pt-BR' : 'en', required: obrigatorio });
      if (area) controle.value = p[id] ?? '';
      return rotulado(`adm.f.${nome}`, controle, { sufixo: ` (${lang.toUpperCase()})`, dica });
    }));

  const form = el('form', { class: 'admin__form', novalidate: true },
    el('fieldset', { class: 'cartao' },
      CAMPOS_PAR.slice(0, 1).map(par),
      rotulado('adm.f.slug', entrada('slug', { required: true, maxlength: '80', autocapitalize: 'none' }), { dica: 'adm.f.slugDica' }),
      CAMPOS_PAR.slice(1).map(par)),
    el('fieldset', { class: 'cartao' },
      rotulado('adm.f.tecnologias', el('input', { name: 'tecnologias', value: (p.tecnologias ?? []).join(', ') })),
      el('div', { class: 'admin__par' },
        rotulado('adm.f.repo', entrada('repo_url', { type: 'url' })),
        rotulado('adm.f.demo', entrada('demo_url', { type: 'url' }))),
      el('div', { class: 'admin__par' },
        rotulado('adm.f.inicio', entrada('data_inicio', { type: 'date' })),
        rotulado('adm.f.fim', entrada('data_fim', { type: 'date' }))),
      marcar('destaque', 'adm.f.destaque'),
      marcar('publicado', 'adm.f.publicado')),
    el('div', { class: 'admin__barra' },
      el('ul', { class: 'admin__erros', role: 'alert' }),
      el('div', { class: 'admin__acoes' },
        el('button', { type: 'submit', class: 'botao botao--preto', 'data-i18n': 'adm.salvar' }),
        el('button', { type: 'button', class: 'botao', 'data-i18n': 'adm.previa', onclick: () => abrirPrevia() }),
        el('button', { type: 'button', class: 'botao', 'data-i18n': 'adm.voltar', onclick: fecharEditor }))));

  // Em projeto novo, o endereço acompanha o título até você mexer nele.
  let slugManual = Boolean(p.id);
  form.elements.slug.addEventListener('input', () => { slugManual = true; });
  form.elements.titulo_pt.addEventListener('input', (e) => {
    if (!slugManual) form.elements.slug.value = gerarSlug(e.target.value);
  });
  form.addEventListener('input', () => { sujo = true; });
  form.addEventListener('submit', salvarProjeto);
  return form;
}

function lerFormulario(form) {
  const valor = (nome) => form.elements[nome].value.trim() || null;
  const dados = {
    slug: form.elements.slug.value.trim(),
    tecnologias: tecnologiasDe(form.elements.tecnologias.value),
    repo_url: valor('repo_url'),
    demo_url: valor('demo_url'),
    data_inicio: valor('data_inicio'),
    data_fim: valor('data_fim'),
    destaque: form.elements.destaque.checked,
    publicado: form.elements.publicado.checked,
  };
  for (const { nome, obrigatorio } of CAMPOS_PAR) {
    for (const lang of ['pt', 'en']) {
      const id = `${nome}_${lang}`;
      dados[id] = obrigatorio ? form.elements[id].value.trim() : valor(id);
    }
  }
  return dados;
}

const formulario = () => $('tela-editor').querySelector('.admin__form');

function abrirEditor(projeto) {
  editando = projeto;
  sujo = false;
  $('tela-lista').hidden = true;
  const tela = $('tela-editor');
  tela.hidden = false;
  tela.replaceChildren(
    el('h1', { tabindex: '-1', text: projeto.id ? projeto[`titulo_${idiomaAtual()}`] : t('adm.novo') }),
    montarFormulario(projeto),
    el('section', { class: 'admin__midias', id: 'midias' }));
  traduzir(tela);
  desenharMidias();
  window.scrollTo({ top: 0, behavior: 'instant' });
  tela.querySelector('h1').focus();
}

async function fecharEditor() {
  if (sujo && !(await confirmar(t('adm.descartarTitulo'), t('adm.descartar')))) return;
  editando = null;
  sujo = false;
  $('tela-editor').hidden = true;
  $('tela-editor').replaceChildren();
  $('tela-lista').hidden = false;
  await carregarLista();
  $('novo').focus();
}

async function salvarProjeto(evento) {
  evento.preventDefault();
  const form = evento.target;
  const dados = lerFormulario(form);
  const erros = validarProjeto(dados);
  form.querySelector('.admin__erros').replaceChildren(...erros.map((c) => el('li', { 'data-i18n': c, text: t(c) })));
  if (erros.length > 0) return;
  const botao = form.querySelector('[type="submit"]');
  botao.disabled = true;
  const novo = !editando.id;
  if (novo) dados.ordem = Math.max(0, ...projetos.map((p) => p.ordem)) + 1;
  const consulta = novo ? sb.from('projetos').insert(dados) : sb.from('projetos').update(dados).eq('id', editando.id);
  const { data, error } = await consulta.select().single();
  botao.disabled = false;
  if (error) return avisarErro(error);
  editando = { ...data, projeto_midias: editando.projeto_midias ?? [] };
  sujo = false;
  const indice = projetos.findIndex((p) => p.id === data.id);
  if (indice >= 0) projetos[indice] = editando;
  else projetos.push(editando);
  $('tela-editor').querySelector('h1').textContent = editando[`titulo_${idiomaAtual()}`];
  if (novo) desenharMidias();
  avisar('adm.ok.salvo');
}

// ---------- Prévia ----------
function desenharPrevia() {
  const form = formulario();
  if (!form) return;
  const projeto = { ...lerFormulario(form), projeto_midias: editando.projeto_midias ?? [] };
  $('previa-corpo').replaceChildren(
    el('div', { class: 'projetos petroleo' }, cartao(projeto)),
    el('div', { class: 'secao' }, detalhe(projeto)));
}

function abrirPrevia() {
  desenharPrevia();
  $('previa').showModal();
}

// ---------- Mídia ----------
async function recarregarMidias() {
  const { data, error } = await sb.from('projeto_midias').select('*').eq('projeto_id', editando.id).order('ordem').order('criado_em');
  if (error) return avisarErro(error);
  editando.projeto_midias = data;
  desenharMidias();
}

const proximaOrdem = () => Math.max(0, ...editando.projeto_midias.map((m) => m.ordem)) + 1;

const camposDeTexto = (valores = {}, comAlt = true) =>
  el('div', { class: 'admin__par' }, MIDIA_TEXTOS.filter((n) => comAlt || n.startsWith('legenda')).map((nome) =>
    rotulado(`adm.${nome}`, el('input', { name: nome, value: valores[nome] ?? '' }))));

const lerTextos = (form) =>
  Object.fromEntries(MIDIA_TEXTOS.filter((n) => form.elements[n]).map((n) => [n, form.elements[n].value.trim() || null]));

function miniatura(m) {
  if (m.tipo === 'youtube') {
    return el('img', { class: 'admin__miniatura', alt: 'YouTube', src: `https://i.ytimg.com/vi/${m.youtube_id}/mqdefault.jpg`, loading: 'lazy' });
  }
  if (m.tipo === 'video') {
    return el('video', { class: 'admin__miniatura', src: urlPublica(m.caminho), poster: m.poster ? urlPublica(m.poster) : null, preload: 'none', controls: true });
  }
  return el('img', { class: 'admin__miniatura', alt: m.alt_pt ?? '', src: urlPublica(m.caminho), loading: 'lazy' });
}

function itemDeMidia(m, i, total) {
  const nome = m[`alt_${idiomaAtual()}`] || m[`legenda_${idiomaAtual()}`] || `${m.tipo} ${i + 1}`;
  const form = el('form', { class: 'admin__item', novalidate: true },
    el('div', { class: 'admin__item-topo' }, alca(), miniatura(m),
      m.capa && el('span', { class: 'etiqueta etiqueta--destaque', 'data-i18n': 'adm.capaAtual' })),
    camposDeTexto(m),
    el('div', { class: 'admin__acoes' },
      botoesDeOrdem(m.id, i, total, moverMidia, nome),
      el('button', { type: 'submit', class: 'botao', 'data-i18n': 'adm.salvarTextos' }),
      m.tipo === 'imagem' && !m.capa && el('button', { type: 'button', class: 'botao', 'data-i18n': 'adm.usarCapa', onclick: () => usarComoCapa(m) }),
      el('button', { type: 'button', class: 'botao', 'data-i18n': 'adm.excluir', onclick: () => excluirMidia(m) })));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const textos = lerTextos(form);
    if (m.tipo === 'imagem' && !(textos.alt_pt && textos.alt_en)) return avisar('adm.erro.alt', {}, true);
    const { error } = await sb.from('projeto_midias').update(textos).eq('id', m.id).select().single();
    if (error) return avisarErro(error);
    Object.assign(m, textos);
    avisar('adm.ok.textos');
  });
  return el('li', { class: 'cartao', 'data-id': m.id }, form);
}

async function salvarOrdemMidias(ids) {
  editando.projeto_midias = ids.map((id, i) => ({ ...editando.projeto_midias.find((m) => m.id === id), ordem: i + 1 }));
  desenharMidias();
  const { error } = await sb.rpc('reordenar_midias', { ids });
  if (error) { avisarErro(error); await recarregarMidias(); } else avisar('adm.ok.ordem');
}

async function moverMidia(id, passo) {
  const ids = mover(editando.projeto_midias.map((m) => m.id), id, passo);
  if (!ids) return;
  const salvando = salvarOrdemMidias(ids);
  focarMovido($('midias'), id, passo);
  await salvando;
}

async function usarComoCapa(m) {
  const { error } = await sb.rpc('definir_capa', { midia: m.id });
  if (error) return avisarErro(error);
  await recarregarMidias();
  avisar('adm.ok.capa');
}

async function excluirMidia(m) {
  if (!(await confirmar(t('adm.excluirTitulo'), t('adm.excluirMidia')))) return;
  const { data, error } = await sb.from('projeto_midias').delete().eq('id', m.id).select('id');
  if (error || data.length !== 1) return avisarErro(error ?? new Error('adm.erro.naoAdmin'));
  const limpou = await apagarArquivos([m.caminho, m.poster]);
  await recarregarMidias();
  avisar(limpou ? 'adm.ok.excluido' : 'adm.aviso.arquivos', {}, !limpou);
}

function formularioDeArquivo() {
  const seletor = el('input', { type: 'file', name: 'arquivo', accept: 'image/jpeg,image/png,image/webp,video/mp4,video/webm' });
  const seletorPoster = el('input', { type: 'file', name: 'poster', accept: 'image/jpeg,image/png,image/webp' });
  const campoPoster = rotulado('adm.poster', seletorPoster);
  const previa = el('div');
  const barra = el('progress', { max: '100', value: '0', hidden: true });
  const situacao = el('p', { class: 'admin__dica', role: 'status' });
  const botao = el('button', { type: 'submit', class: 'botao botao--preto', 'data-i18n': 'adm.enviar', disabled: true });
  const textos = camposDeTexto();
  campoPoster.hidden = true;
  let urlLocal = null;

  const form = el('form', { class: 'cartao admin__item', novalidate: true },
    rotulado('adm.arquivo', seletor), previa, campoPoster, textos,
    el('p', { class: 'admin__dica', 'data-i18n': 'adm.altDica' }),
    barra, situacao, el('div', {}, botao));

  seletor.addEventListener('change', () => {
    if (urlLocal) URL.revokeObjectURL(urlLocal);
    previa.replaceChildren();
    const escolhido = seletor.files[0];
    const erro = escolhido && validarArquivo(escolhido);
    botao.disabled = !escolhido || Boolean(erro);
    campoPoster.hidden = !escolhido || !TIPOS_VIDEO.includes(escolhido.type);
    if (!escolhido) return;
    if (erro) return avisar(erro, {}, true);
    urlLocal = URL.createObjectURL(escolhido);
    previa.append(TIPOS_VIDEO.includes(escolhido.type)
      ? el('video', { class: 'admin__miniatura', src: urlLocal, controls: true, muted: true })
      : el('img', { class: 'admin__miniatura', src: urlLocal, alt: '' }));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const escolhido = seletor.files[0];
    if (!escolhido || validarArquivo(escolhido)) return;
    const ehVideo = TIPOS_VIDEO.includes(escolhido.type);
    const dados = lerTextos(form);
    if (!ehVideo && !(dados.alt_pt && dados.alt_en)) return avisar('adm.erro.alt', {}, true);

    botao.disabled = true;
    const enviados = [];
    const projetoId = editando.id;
    try {
      situacao.textContent = t('adm.preparando');
      const principal = ehVideo ? escolhido : await comprimirImagem(escolhido);
      let poster = null;
      if (ehVideo) {
        const manual = seletorPoster.files[0];
        poster = manual && !validarArquivo(manual) ? await comprimirImagem(manual) : await posterDoVideo(escolhido);
      }
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return sair('adm.expirou');
      const enviar = async (blob, aoProgredir) => {
        const caminho = novoCaminho(projetoId, blob.type);
        await enviarArquivo({ base: CONFIG.SUPABASE_URL, chave: CONFIG.SUPABASE_CHAVE_PUBLICA, token: session.access_token, caminho, blob, aoProgredir });
        enviados.push(caminho);
        return caminho;
      };
      barra.hidden = false;
      const caminho = await enviar(principal, (p) => {
        barra.value = p;
        situacao.textContent = t('adm.enviando', { p });
        marcarAtividade(); // upload longo conta como uso
      });
      const caminhoPoster = poster ? await enviar(poster) : null;
      const { error } = await sb.from('projeto_midias').insert({
        ...dados,
        projeto_id: projetoId,
        tipo: ehVideo ? 'video' : 'imagem',
        caminho,
        poster: caminhoPoster,
        capa: !ehVideo && !editando.projeto_midias.some((m) => m.capa),
        ordem: proximaOrdem(),
      }).select().single();
      if (error) throw error;
      await recarregarMidias();
      avisar('adm.ok.enviado');
    } catch (erro) {
      await apagarArquivos(enviados); // não deixa arquivo sem dono
      botao.disabled = false;
      barra.hidden = true;
      situacao.textContent = '';
      avisarErro(erro);
    }
  });
  return form;
}

function formularioDeYoutube() {
  const link = el('input', { type: 'url', name: 'link' });
  const form = el('form', { class: 'cartao admin__item', novalidate: true },
    rotulado('adm.youtube', link),
    camposDeTexto({}, false),
    el('div', {}, el('button', { type: 'submit', class: 'botao', 'data-i18n': 'adm.addYoutube' })));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = idYouTube(link.value);
    if (!id) return avisar('adm.erro.youtube', {}, true);
    const { error } = await sb.from('projeto_midias')
      .insert({ ...lerTextos(form), projeto_id: editando.id, tipo: 'youtube', youtube_id: id, ordem: proximaOrdem() })
      .select().single();
    if (error) return avisarErro(error);
    await recarregarMidias();
    avisar('adm.ok.enviado');
  });
  return form;
}

function desenharMidias() {
  const secao = $('midias');
  if (!secao || !editando) return;
  const titulo = el('h2', { 'data-i18n': 'adm.midia' });
  if (!editando.id) {
    secao.replaceChildren(titulo, el('p', { 'data-i18n': 'adm.midiaDepois' }));
  } else {
    const midias = editando.projeto_midias ?? [];
    const lista = el('ul', { class: 'admin__lista' }, midias.map((m, i) => itemDeMidia(m, i, midias.length)));
    arrastavel(lista, salvarOrdemMidias);
    secao.replaceChildren(titulo, lista, formularioDeArquivo(), formularioDeYoutube());
  }
  traduzir(secao);
}

// ---------- Início ----------
async function iniciar() {
  iniciarIdioma();
  iniciarDialogo();
  $('fechar-previa').addEventListener('click', () => $('previa').close());
  // links dentro da prévia não saem do painel
  $('previa-corpo').addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); });
  document.addEventListener('idioma', () => {
    if (!logado) return;
    if (!editando) desenharLista();
    else if ($('previa').open) desenharPrevia();
    // o editor é traduzido por data-i18n, sem apagar o que foi digitado
  });

  if (!sb) {
    mostrarLogin('adm.erro.config');
    $('login').querySelector('[type="submit"]').disabled = true;
    return;
  }

  $('login').addEventListener('submit', entrar);
  $('sair').addEventListener('click', async () => {
    if (sujo && !(await confirmar(t('adm.descartarTitulo'), t('adm.descartar')))) return;
    editando = null;
    sujo = false;
    $('tela-editor').replaceChildren();
    $('tela-editor').hidden = true;
    $('tela-lista').hidden = false;
    await sair('adm.saiu');
  });
  $('novo').addEventListener('click', () => abrirEditor({}));
  arrastavel($('lista'), salvarOrdemProjetos);
  window.addEventListener('beforeunload', (e) => { if (sujo) e.preventDefault(); });
  vigiarSessao();

  const { data: { session } } = await sb.auth.getSession();
  if (!session) return mostrarLogin();
  if (expirou(sessionStorage.getItem(ATIVIDADE))) return sair('adm.expirou');
  try {
    if (await ehAdmin()) await mostrarPainel();
    else await sair('adm.erro.naoAdmin');
  } catch (erro) {
    mostrarLogin();
    mensagemLogin('adm.erro.geral', { m: erro.message });
  }
}

iniciar();
