// Os CORTES da transmissão no gol (pedido do dono de 12/10: "quando sai gol, pode ter cenas de torcida e treinador
// comemorando"; contrato "Comemoração do gol", parte "Os cortes da torcida e do treinador"). A cena (js/comemoracao.js) é do
// FECHO do hash e não importa nada do pré-jogo: esta folha monta, para o plano dela, os ENQUADRAMENTOS da torcida do time que
// marcou — as amostras da câmera dos trilhos de torcida do pré-jogo (prejogo-roteiro.js cameraDoPlano, com a planta do estádio
// de forma própria: o mesmo trilho do pré-jogo, da cena do cartão e do pós-jogo daquele estádio) — e a página (main.js) e os
// testes (teste-comemoracao, teste-cenas D) passam o MESMO resultado. Puro (sem DOM nem three.js), fora do fecho, no download
// inicial (o prejogo-roteiro.js já está nele).
import { cameraDoPlano, PLANOS_PREJOGO } from './prejogo-roteiro.js';

export const CORTES = {
  // as torcidas de cada time (render/torcida-dados.js): o mandante (0) — a organizada atrás do gol de +x e a arquibancada de
  // lá, quase toda dele —; o visitante (1) — o setor dele atrás do gol de −x (no clássico dividido, a metade −x)
  torcidas: [['organizada', 'ladoDeLa'], ['visitantes']],
  // a câmera a cada `dt` s do corte, `amostras` amostras (0 a 1,5 s: COMEMORACAO.torcida.max); o trilho anda na velocidade
  // do pré-jogo (o plano dele dura PLANOS_PREJOGO[id].dur s)
  amostras: 7, dt: 0.25,
};

/**
 * Os enquadramentos da torcida do `time` que marcou, na ordem de preferência (o do gol anterior, `ultima`, por último; no
 * clássico dividido, `dividida`, a arquibancada de lá fica de fora: ela é das duas): [{nome, n, dt, de, para, fov}] — de e
 * para com 3·n números, fov com n. ajuste = a planta do estádio de forma própria (ajustarPlano) ou null.
 */
export function candidatosTorcida(time, { ultima = null, ajuste = null, dividida = false } = {}) {
  let nomes = CORTES.torcidas[time === 1 ? 1 : 0].filter(n => !(dividida && n === 'ladoDeLa'));
  if (ultima && nomes.length > 1 && nomes.includes(ultima)) nomes = [...nomes.filter(n => n !== ultima), ultima];
  return nomes.map(n => amostrasTorcida(n, ajuste));
}

const _q = {};
/** As amostras da câmera do trilho `nome` (o do estádio pela planta, `ajuste`) nos primeiros (amostras − 1)·dt s. */
export function amostrasTorcida(nome, ajuste = null) {
  const n = CORTES.amostras, dt = CORTES.dt, dur = PLANOS_PREJOGO[nome].dur;
  const de = new Array(3 * n), para = new Array(3 * n), fov = new Array(n);
  for (let k = 0; k < n; k++) {
    const q = cameraDoPlano(nome, (k * dt) / dur, _q, ajuste);
    de[3 * k] = q.px; de[3 * k + 1] = q.py; de[3 * k + 2] = q.pz;
    para[3 * k] = q.lx; para[3 * k + 1] = q.ly; para[3 * k + 2] = q.lz;
    fov[k] = q.fov;
  }
  return { nome, n, dt, de, para, fov };
}
