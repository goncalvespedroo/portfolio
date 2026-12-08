// Limite de inatividade do painel. A sessão fica em sessionStorage (some ao
// fechar a aba) e também acaba depois de 30 minutos sem uso.
export const LIMITE_INATIVIDADE = 30 * 60 * 1000;
export const expirou = (ultimaAtividade, agora = Date.now()) =>
  !Number(ultimaAtividade) || agora - Number(ultimaAtividade) >= LIMITE_INATIVIDADE;
