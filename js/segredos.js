// Guarda no navegador quais segredos a pessoa já achou.
import { SEGREDOS, lerSegredos } from './jogo.js';
import { t } from '../script.js';

let achados = [];
try { achados = lerSegredos(localStorage.getItem('segredos')); } catch { /* sem armazenamento */ }

export const placar = () => ({ x: achados.length, total: SEGREDOS.length, lista: achados.join(', ') || '—' });

// Marca um segredo. Devolve a frase de comemoração só na primeira vez.
export function achar(id) {
  if (!SEGREDOS.includes(id) || achados.includes(id)) return '';
  achados = SEGREDOS.filter((s) => s === id || achados.includes(s));
  try { localStorage.setItem('segredos', JSON.stringify(achados)); } catch { /* segue sem lembrar */ }
  document.dispatchEvent(new CustomEvent('segredo'));
  return achados.length === SEGREDOS.length ? t('segredos.todos') : t('segredos.novo', placar());
}
