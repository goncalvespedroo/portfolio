// Cria o cliente do Supabase. A biblioteca vem do CDN (tag <script> no HTML,
// versão fixa e conferida por hash), por isso é lida de window.supabase.
import { CONFIG } from './config.js';

export const configurado = () => Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_CHAVE_PUBLICA);

export function criarCliente(opcoes) {
  if (!configurado() || !window.supabase) return null;
  return window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_CHAVE_PUBLICA, opcoes);
}
