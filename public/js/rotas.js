// "/" mostra o site; "/projetos/<slug>" mostra o detalhe, sem recarregar.
import { semMovimento } from './dom.js';

export const slugDaRota = (caminho) => caminho.match(/^\/projetos\/([^/]+)\/?$/)?.[1] ?? null;

export function criarRotas({ desenhar }) {
  let slug = slugDaRota(location.pathname);
  let rolagemInicio = 0;
  history.scrollRestoration = 'manual';

  const pular = (topo) => window.scrollTo({ top: topo, behavior: 'instant' });

  function irPara(ancora, behavior = 'instant') {
    const alvo = ancora && document.getElementById(ancora.slice(1));
    if (!alvo) return false;
    alvo.setAttribute('tabindex', '-1');
    alvo.focus({ preventScroll: true });
    alvo.scrollIntoView({ behavior });
    return true;
  }

  function trocar(novo, { ancora, voltando }) {
    const anterior = slug;
    if (anterior === null && novo !== null) rolagemInicio = window.scrollY;
    slug = novo;
    const aplicar = () => {
      desenhar(slug);
      if (slug !== null) {
        pular(0);
        document.querySelector('#vista-projeto h1')?.focus({ preventScroll: true });
      } else if (voltando) {
        pular(rolagemInicio);
        // devolve o foco ao botão do projeto de onde a pessoa saiu
        document.querySelector(`[data-slug="${CSS.escape(anterior ?? '')}"]`)?.focus({ preventScroll: true });
      } else if (!irPara(ancora)) {
        pular(0);
      }
    };
    if (document.startViewTransition && !semMovimento()) document.startViewTransition(aplicar);
    else aplicar();
  }

  document.addEventListener('click', (evento) => {
    const link = evento.target.closest('a[href]');
    if (!link || evento.defaultPrevented || evento.button !== 0
      || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey
      || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin) return;
    const novo = slugDaRota(url.pathname);
    if (url.pathname !== '/' && novo === null) return; // currículo, /admin: navegação normal
    if (novo === slug) {
      if (!url.hash) return;
      // Âncora na mesma tela. Mantém a "?lang=" atual: sem isso o navegador recarregaria.
      evento.preventDefault();
      history.pushState(null, '', location.pathname + location.search + url.hash);
      irPara(url.hash, semMovimento() ? 'instant' : 'smooth');
      return;
    }
    evento.preventDefault();
    history.pushState(null, '', url.pathname + url.search + url.hash);
    trocar(novo, { ancora: url.hash });
  });

  window.addEventListener('popstate', () => {
    const novo = slugDaRota(location.pathname);
    if (novo !== slug) trocar(novo, { voltando: true });
  });

  return { slug: () => slug };
}
