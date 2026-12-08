// Monta os dados da prévia de link (WhatsApp, LinkedIn) de um projeto.
// Usado pelo Worker do Cloudflare (src/worker.js).
import { slugValido } from './formato.js';

export const urlDoArquivo = (base, caminho) =>
  `${base}/storage/v1/object/public/projetos/${caminho.split('/').map(encodeURIComponent).join('/')}`;

export const consultaDoProjeto = (base, slug) => {
  if (!slugValido(slug)) return null;
  const select = 'slug,titulo_pt,titulo_en,resumo_pt,resumo_en,projeto_midias(caminho,capa,alt_pt,alt_en)';
  return `${base}/rest/v1/projetos?slug=eq.${slug}&publicado=is.true&select=${select}&limit=1`;
};

const curto = (texto, max = 200) => {
  const limpo = String(texto ?? '').replaceAll('`', '').replace(/\s+/g, ' ').trim();
  return limpo.length <= max ? limpo : `${limpo.slice(0, max - 1).trimEnd()}…`;
};

export function montarMeta(projeto, { origem, base, lang = 'pt' }) {
  const l = lang === 'en' ? 'en' : 'pt';
  const capa = projeto.projeto_midias?.find((m) => m.capa && m.caminho);
  return {
    titulo: `${projeto[`titulo_${l}`]} · Pedro Gonçalves`,
    descricao: curto(projeto[`resumo_${l}`]),
    imagem: capa ? urlDoArquivo(base, capa.caminho) : `${origem}/assets/previa-padrao.png`,
    imagemAlt: capa ? capa[`alt_${l}`] : l === 'en'
      ? 'Pedro Gonçalves, portfolio: a twenty-sided die wired to circuit traces. @sutracomp'
      : 'Pedro Gonçalves, portfólio: um dado de 20 lados ligado a trilhas de circuito. @sutracomp',
    url: `${origem}/projetos/${projeto.slug}${l === 'en' ? '?lang=en' : ''}`,
    locale: l === 'en' ? 'en_US' : 'pt_BR',
  };
}
