// Funções puras (sem DOM nem rede): fáceis de testar.

// "uma linha = um item"; linhas vazias são ignoradas.
export const linhas = (texto) =>
  String(texto ?? '').split('\n').map((l) => l.trim()).filter(Boolean);

// Quebra um texto em pedaços de texto e de código: 'use `x`' → [texto, código].
// Quem monta a tela usa textContent, então nada do banco vira HTML.
export function trechos(texto) {
  const partes = String(texto ?? '').split(/`([^`\n]+)`/);
  return partes
    .map((valor, i) => ({ codigo: i % 2 === 1, valor }))
    .filter((p) => p.valor !== '');
}

// Só aceita https: bloqueia "javascript:" e afins num href.
export const urlSegura = (url) => (/^https:\/\/\S+$/i.test(String(url ?? '').trim()) ? String(url).trim() : null);

export const gerarSlug = (texto) =>
  String(texto ?? '')
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80).replace(/^-+|-+$/g, '');

export const slugValido = (slug) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length <= 80;

// Aceita o link do YouTube em qualquer formato comum e devolve só o ID (11 caracteres).
export function idYouTube(entrada) {
  let url;
  try { url = new URL(String(entrada ?? '').trim()); } catch { return null; }
  const host = url.hostname.replace(/^(www|m)\./, '');
  let id = null;
  if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id ?? '') ? id : null;
}

// 'AAAA-MM-DD' → "mar. de 2026". Usa UTC para o fuso não voltar um mês.
function mesAno(data, lang) {
  const d = new Date(`${data}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  const mes = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'pt-BR', { month: 'short', timeZone: 'UTC' })
    .format(d).replace('.', '');
  return `${mes}/${d.getUTCFullYear()}`.replace('/', lang === 'en' ? ' ' : '/');
}

// Sem data de início não mostra nada (não inventa). Sem data de fim = em andamento.
export function periodo(inicio, fim, lang = 'pt') {
  if (!inicio) return '';
  const ate = fim ? mesAno(fim, lang) : (lang === 'en' ? 'ongoing' : 'em andamento');
  const de = mesAno(inicio, lang);
  return de === ate ? de : `${de} – ${ate}`;
}

export const tecnologiasDe = (texto) =>
  [...new Set(String(texto ?? '').split(',').map((t) => t.trim()).filter(Boolean))];

export const LIMITE_ARQUIVO = 15 * 1024 * 1024;
export const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];
export const TIPOS_VIDEO = ['video/mp4', 'video/webm'];
// A imagem é comprimida antes do envio, então o original pode ser maior que o limite.
export const LIMITE_IMAGEM_ORIGINAL = 40 * 1024 * 1024;

// Devolve a chave da mensagem de erro, ou null se o arquivo serve.
export function validarArquivo({ type, size }) {
  if (TIPOS_IMAGEM.includes(type)) return size > LIMITE_IMAGEM_ORIGINAL ? 'adm.erro.imagemGrande' : null;
  if (TIPOS_VIDEO.includes(type)) return size > LIMITE_ARQUIVO ? 'adm.erro.videoGrande' : null;
  return 'adm.erro.tipo';
}

// Confere o formulário do admin antes de mandar ao banco (que confere de novo).
// Devolve as chaves das mensagens de erro.
export function validarProjeto(p) {
  const erros = [];
  if (!slugValido(p.slug)) erros.push('adm.erro.slug');
  if (!['titulo_pt', 'titulo_en', 'resumo_pt', 'resumo_en'].every((c) => String(p[c] ?? '').trim())) erros.push('adm.erro.obrigatorios');
  if ([p.repo_url, p.demo_url].some((u) => u && !urlSegura(u))) erros.push('adm.erro.url');
  if (p.data_fim && !p.data_inicio) erros.push('adm.erro.fimSemInicio');
  else if (p.data_fim && p.data_fim < p.data_inicio) erros.push('adm.erro.datas');
  return erros;
}
