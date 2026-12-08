// Configuração do site. TUDO aqui é público (vai para o navegador de quem visita).
// A chave "publishable" (ou "anon") pode ficar aqui: quem protege os dados é o RLS do banco.
// NUNCA coloque a chave "secret"/"service_role", senha ou e-mail do admin.
export const CONFIG = {
  SUPABASE_URL: 'https://ipjzsmjibghslgrhycdo.supabase.co', // ex.: 'https://abcdefgh.supabase.co'
  SUPABASE_CHAVE_PUBLICA: 'sb_publishable_OWVqSiolfhHsnVtlKllqUA_Mwk8FJTg', // ex.: 'sb_publishable_...'

  // Fotos do topo. Deixe vazio até ter o arquivo.
  FOTO_RECORTE: '', // ex.: '/assets/pedro-recorte.png' (fundo transparente)
  FOTO_FUNDO: '', // ex.: '/assets/fundo-topo.jpg' (aparece desfocada e escurecida)
};
