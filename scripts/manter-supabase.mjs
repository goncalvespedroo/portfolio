// Faz uma leitura no Supabase para o plano gratuito não pausar por inatividade.
import { CONFIG } from '../public/js/config.js';

const { SUPABASE_URL: url, SUPABASE_CHAVE_PUBLICA: chave } = CONFIG;
if (!url || !chave) {
  console.log('public/js/config.js ainda sem URL/chave: nada a fazer.');
  process.exit(0);
}
const resposta = await fetch(`${url}/rest/v1/projetos?select=slug&limit=1`, { headers: { apikey: chave } });
console.log(`Supabase respondeu HTTP ${resposta.status}`);
if (!resposta.ok) process.exit(1); // o GitHub avisa por e-mail quando o job falha
