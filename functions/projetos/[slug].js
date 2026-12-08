// Cloudflare Pages Function para /projetos/<slug>.
// WhatsApp e LinkedIn não executam JavaScript: esta função troca as meta tags
// no servidor, para a prévia mostrar o título, o resumo e a capa do projeto.
import { CONFIG } from '../../js/config.js';
import { consultaDoProjeto, montarMeta } from '../../js/meta.js';

async function naoEncontrada(env, url) {
  const pagina = await env.ASSETS.fetch(new URL('/404', url));
  return new Response(pagina.body, { status: 404, headers: pagina.headers });
}

export async function onRequestGet({ request, env, params }) {
  const url = new URL(request.url);
  const base = env.SUPABASE_URL || CONFIG.SUPABASE_URL;
  const chave = env.SUPABASE_CHAVE_PUBLICA || CONFIG.SUPABASE_CHAVE_PUBLICA;

  const consulta = consultaDoProjeto(base, params.slug);
  if (!consulta) return naoEncontrada(env, url);
  const pagina = await env.ASSETS.fetch(new URL('/', url));
  if (!base || !chave) return pagina;

  let projeto;
  try {
    const resposta = await fetch(consulta, { headers: { apikey: chave }, signal: AbortSignal.timeout(4000) });
    // banco fora do ar: entrega o site, que mostra a mensagem amigável
    if (!resposta.ok) return pagina;
    [projeto] = await resposta.json();
  } catch {
    return pagina;
  }
  if (!projeto) return naoEncontrada(env, url);

  const meta = montarMeta(projeto, { origem: url.origin, base, lang: url.searchParams.get('lang') });
  const conteudo = (valor) => ({ element: (e) => { e.setAttribute('content', valor); } });
  const headers = new Headers(pagina.headers);
  headers.delete('etag'); // o corpo mudou
  // HTMLRewriter escapa os valores: texto do banco não vira HTML.
  return new HTMLRewriter()
    .on('title', { element: (e) => { e.setInnerContent(meta.titulo); } })
    .on('meta[name="description"]', conteudo(meta.descricao))
    .on('meta[property="og:title"]', conteudo(meta.titulo))
    .on('meta[property="og:description"]', conteudo(meta.descricao))
    .on('meta[property="og:image"]', conteudo(meta.imagem))
    .on('meta[property="og:image:alt"]', conteudo(meta.imagemAlt))
    .on('meta[property="og:url"]', conteudo(meta.url))
    .on('meta[property="og:locale"]', conteudo(meta.locale))
    .transform(new Response(pagina.body, { status: 200, headers }));
}
