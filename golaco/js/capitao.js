// O CAPITÃO de um time (item 97 da FILA: o "C" nas fichas do campinho da pausa, como o FIFA 19–23): a regra que a fila do
// pré-jogo (cortejo.js ordemDaColuna: o capitão na frente da coluna) já usava, numa função PURA e sem import, para a fila e para
// o cartão da pausa (main.js dadosPausaTime) darem SEMPRE o mesmo jogador. O jogo não tem um capitão escolhido (o pedido do TM
// não manda capitão): é o de linha de maior nível; empate, o de menor número. Na pausa ela vale para o time que VAI valer (o
// rascunho com a edição na fila, sem os expulsos e, no Livre, só quem está em campo): sai o capitão, a braçadeira passa ao
// próximo pela mesma regra, como no futebol. Fora do fecho do hash (só lê as fichas; tools/fecho-hash.mjs).

/**
 * O capitão entre `ids` (a ordem das vagas da formação): o de maior `nivel` (empate: o menor `num`) que não seja `excluir` (o
 * goleiro). ficha(id) → {nivel, num} (ou null: conta como nível 0 e número 99). Devolve o id ou null (nenhum de linha).
 */
export function capitaoDe(ids, ficha, excluir = null) {
  let cap = null, fc = null;
  for (const id of ids) {
    if (id == null || id === excluir) continue;
    const f = ficha(id) ?? { nivel: 0, num: 99 };
    if (!fc || f.nivel > fc.nivel || (f.nivel === fc.nivel && f.num < fc.num)) { cap = id; fc = f; }
  }
  return cap;
}
