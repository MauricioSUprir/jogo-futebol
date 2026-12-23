// O que a página do 1º quadro (a pausa) lê das telas que só chegam depois (item 152): os modos do pré-jogo (prejogo-roteiro.js) e a
// cor do time na escalação (escalacao-tela.js). PURO, sem import: os dois lados leem daqui e nenhum puxa o outro para a carga.

/** Os modos do pré-jogo, na ordem do ciclo da pausa ("Modo de jogo" → "Pré-jogo da partida"); o prejogo-roteiro.js PREJOGO.modos é este. */
export const MODOS_PREJOGO = ['completo', 'curto', 'escalacao', 'desligado'];

/**
 * A cor da faixa do time pelo uniforme de linha (fictícios: o Golaço FC preto e verde, o Ventania FC branco): a escalação do pré-jogo
 * e o cartão do time na pausa (js/pausa-tela.js, pelo main.js).
 */
export const COR_UNIFORME = { linha0: '#19e07a', linha1: '#e9ecee' };
