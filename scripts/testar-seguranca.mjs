// Confere, no SEU Supabase, que quem não fez login não consegue escrever.
// Uso: node scripts/testar-seguranca.mjs   (usa os valores de public/js/config.js)
// Os testes de alterar/apagar miram um slug que não existe: não estragam nada.
import { CONFIG } from '../public/js/config.js';

const { SUPABASE_URL: url, SUPABASE_CHAVE_PUBLICA: chave } = CONFIG;
if (!url || !chave) {
  console.error('Preencha public/js/config.js antes.');
  process.exit(1);
}

let falhas = 0;
async function conferir(nome, caminho, opcoes, esperado) {
  const resposta = await fetch(url + caminho, {
    ...opcoes,
    headers: { apikey: chave, 'Content-Type': 'application/json', ...opcoes?.headers },
  });
  const corpo = await resposta.text();
  const ok = esperado(resposta.status, corpo);
  if (!ok) falhas += 1;
  console.log(`${ok ? 'OK    ' : 'FALHOU'} ${nome} (HTTP ${resposta.status})`);
}
const negado = (status) => status >= 400 && status < 500;
const alvo = '/rest/v1/projetos?slug=eq.nao-existe-teste';

await conferir('visitante lê os projetos publicados', '/rest/v1/projetos?select=slug&publicado=is.true', {}, (s) => s === 200);
await conferir('visitante não vê rascunhos', '/rest/v1/projetos?select=slug&publicado=is.false', {}, (s, c) => s === 200 && c === '[]');
await conferir('não cria projeto', '/rest/v1/projetos', {
  method: 'POST',
  body: JSON.stringify({ slug: 'teste-invasao', titulo_pt: 'x', titulo_en: 'x', resumo_pt: 'x', resumo_en: 'x' }),
}, negado);
await conferir('não altera projeto', alvo, { method: 'PATCH', body: JSON.stringify({ titulo_pt: 'x' }) }, negado);
await conferir('não apaga projeto', alvo, { method: 'DELETE' }, negado);
await conferir('não lê a lista de admins', '/rest/v1/admins?select=user_id', {}, negado);
await conferir('não envia arquivo', '/storage/v1/object/projetos/teste/invasao.png', {
  method: 'POST', headers: { 'Content-Type': 'image/png' }, body: 'x',
}, negado);
await conferir('cadastro público está desligado', '/auth/v1/settings', {}, (s, c) => s === 200 && JSON.parse(c).disable_signup === true);

console.log(falhas ? `\n${falhas} verificação(ões) falharam. Não publique antes de corrigir.` : '\nTudo certo.');
process.exit(falhas ? 1 : 0);
