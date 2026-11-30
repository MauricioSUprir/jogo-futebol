// O FÍSICO DE CADA JOGADOR NO DESENHO (dono, 30/11: "a altura. e o físico dos jogadores tem que ser mais real, e baseado na real
// e parecido"). SÓ DESENHO: a simulação (o anim.js, o sim.js, o hash) não muda; os pés, a bola e o ritmo são os do jogo. PURO:
// sem three.js nem DOM, sem alocar por quadro. Sob demanda (main.js SOB.fisico; ?fisico=0 desliga): até chegar, o corpo de sempre.
//
// A ALTURA (Burton et al. 2013, Ann Hum Biol 40: a perna varia em proporção à altura sentada MENOS uma quantidade da ordem da
// altura da cabeça — a cabeça é quase constante e o resto escala junto): do tornozelo apoiado (0,08 m) à junta do pescoço tudo
// escala por `s`; a cabeça (do pescoço para cima) fica do tamanho de hoje — o rosto, a forma da cabeça do F1 e o cabelo 3D
// (a folga de 3 mm) não mudam. s = (altura − 0,08 − (1,775 − 1,5258)) ÷ (1,5258 − 0,08): o corpo de hoje mede 1,775 m (o alto
// da cabeça do corpo.bin no repouso; o manequim 1,78 m).
//
// A POSE (o que jogos fazem para desenhar a MESMA animação em corpos de alturas diferentes: o "IK Rig" da Ubisoft, Bereznyak, GDC
// 2016 — a pose como alvos de IK, os pés presos no mundo; o IK Retargeter do Unreal — a pelve "AnimationScaled" pela razão das
// alturas e os pés por IK até os alvos de origem, as mãos também quando há contato): o tronco, os braços e os quadris escalam em
// volta da coluna da pelve a partir do tornozelo mais baixo (a pelve sobe (s − 1) × a altura dela acima do pé), a cabeça vai
// junto do pescoço sem escalar, os TORNOZELOS e as PONTAS dos pés ficam EXATAMENTE onde o jogo os pôs e os joelhos saem da IK de
// dois ossos com as pernas de comprimento novo (s × o da pose), do lado da dobra do jogo e nunca abaixo do chão. A perna que não
// alcança o pé no chão desce a pelve (o "pelvis adjustment" do foot IK) — com a pelve baixa (deitado, carrinho) estica em vez
// de afundar no chão.
//
// OS CONTATOS (a simulação confere a bola no corpo do JOGO: a cabeça no cabeceio, sim.js cabecaNaBola; as mãos do goleiro,
// maoAlcanca; o pé na condução): pela bola — a posição e a velocidade do desenho, com a gravidade no ar —, a aproximação mais
// perto de cada ponto em ±0,36 s (passado e futuro: a mesma rampa antes e depois do toque). A CABEÇA e o PEITO puxam o tronco
// inteiro (a pelve sobe ou desce) até o ponto do contato ficar no do jogo (o "Blend to Source" do Unreal); a MÃO vai à do jogo
// e o cotovelo sai da IK; o PÉ perto da bola conta como apoiado (a perna que não alcança desce a pelve). Com as DUAS mãos na
// bola (o goleiro com ela, o lateral) o tronco não é puxado (só as mãos seguram). Tudo contínuo no tempo (a rampa pela
// aproximação, não pela distância de agora): sem tranco quando a bola chega.
//
// O FÍSICO (a largura): a girth relativa w = √((IMC ÷ 23,3) × (altura ÷ 1,775)) — a massa é IMC × altura², o volume ∝ largura²
// × altura, logo a largura ∝ √(IMC × altura) (o corpo de hoje é o jogador médio: IMC 23,3 ± 1,3 da Série A, Petri et al. 2024,
// Sports 12:69) —, repartida por região (o tronco mais, o antebraço e a canela menos; a cabeça, o pescoço, as mãos e os pés
// nada) e limitada a [0,86; 1,16].
//
// SEM O look do pedido (os fictícios, a demo, os árbitros, os treinadores): a altura e o IMC sorteados FIXOS pelo id dentro da
// distribuição real da função (a média e o desvio; ±2 desvios): goleiros 1,89 m, zagueiros 1,865, laterais 1,775, volantes 1,80,
// meias 1,775, pontas 1,76, atacantes 1,815 (Petri et al. 2024, Série A; Silva Júnior et al. 2021, Brasileirão; CIES MR79 2022:
// 12.281 jogadores de 31 ligas, média 182 cm, goleiros 189,95, meias ofensivos 177,75).
//   fisicoDe(o) → F; seguirBola(est, bola, dt, corte) → est; ajustarPose(P, F, B, out, info) → out.

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const sq = Math.sqrt;

/** As constantes (m, s). */
export const FISICO = {
  ligado: true,
  // o corpo de hoje (assets/jogador/corpo.json repouso; o alto da cabeça do corpo.bin): a altura, a junta do pescoço, o tornozelo
  alturaRef: 1.775, pescocoRef: 1.5258, tornRef: 0.08,
  imcRef: 23.3,
  // a altura e o IMC aceitos (o look do TM; fora: o mais perto)
  altura: [1.58, 2.06], imc: [19, 28],
  // a altura (m, desvio) e o IMC (média, desvio) de cada função — as fontes no topo; o árbitro (Casajús e Castagna 2007, os
  // árbitros espanhóis de elite: 1,79 m, 74 kg) e o treinador (a população masculina adulta, Petri et al. 2024: 1,774 ± 0,065 m,
  // IMC 24,0 ± 2,1; os treinadores mais velhos: o IMC um pouco maior)
  dist: {
    GOL: [1.890, 0.045, 24.3, 1.2], ZAG: [1.865, 0.045, 23.6, 1.1], LAT: [1.775, 0.050, 23.2, 1.1], VOL: [1.800, 0.050, 23.5, 1.1],
    MEI: [1.775, 0.055, 23.0, 1.1], PON: [1.760, 0.055, 23.0, 1.1], ATA: [1.815, 0.060, 23.6, 1.2],
    arbitro: [1.790, 0.050, 23.4, 1.2], tecnico: [1.780, 0.060, 25.0, 1.8], outro: [1.810, 0.060, 23.3, 1.3],
  },
  // o quanto da largura relativa cada região leva (1 = toda) e os limites
  ganho: { tronco: 1.15, peito: 1.0, ombro: 0.85, braco: 1.0, antebraco: 0.6, coxa: 1.0, canela: 0.65, quadril: 0.8 },
  larg: [0.86, 1.16],
  // os contatos: a janela da aproximação (s), as rampas pela distância do centro da bola à junta (m) — a cabeça, o peito, a mão,
  // o pé — e pelo tempo até a aproximação (s)
  contato: { T: 0.42, tempo: [0.10, 0.42], cabeca: [0.35, 0.70], peito: [0.35, 0.65], mao: [0.30, 0.60], pe: [0.35, 0.60],
    // a gravidade na previsão pela altura da bola (no chão, 0; no ar, toda: a rampa contínua) e a velocidade da bola por um filtro
    // de 1ª ordem de `tau` s (a velocidade de um quadro para o outro salta no chute e no quique: a previsão saltaria junto)
    ar: [0.12, 0.25], g: 9.81, tau: 0.08,
    // segurando a bola (o goleiro com ela, o lateral): as duas mãos perto dela E juntas (até maos[0] m uma da outra; separadas a
    // partir de maos[1]: os braços abertos do pulo do cabeceio não seguram nada)
    maos: [0.30, 0.45],
    // com o estado de cada um (o desenho: um por jogador), o peso de cada contato muda no máximo 1 em `sobe` s e 1 em `desce` s — a
    // bola que a simulação leva de um lugar para outro num passo (o domínio encosta a bola no pé: 0,7 m num passo; a mão do
    // goleiro) soltava o tronco de uma vez
    sobe: 0.15, desce: 0.25,
    // ... menos a mão que JÁ está na bola com a bola andando junto do corpo (a velocidade relativa à pelve até junta[0] m/s; solta a
    // partir de junta[1]): a simulação põe a bola na mão do goleiro num passo — a mão vai junto no mesmo passo, sem a rampa
    junta: [4.5, 7.0],
    // a bola na canela (o carrinho deitado): o joelho vai ao do jogo até canela[0] m da canela; nada a partir de canela[1]
    canela: [0.35, 0.6] },
  // a perna que não alcança: o pé apoiado (a rampa pela altura do tornozelo) desce a pelve até `folga` da reta; a descida
  // cabe na pelve acima de `pelveBaixa` (deitado ou de joelhos a perna estica em vez de afundar a pelve no chão)
  // (apoiado: o tornozelo até apoio[0] — de pé ele fica a 0,08; o pulo do cabeceio sai do chão — ou a ponta no chão até ponta[0]:
  // o calcanhar que sobe no impulso)
  apoio: [0.10, 0.16], ponta: [0.035, 0.08], pelveBaixa: [0.35, 0.75], desceMax: 0.14,
  // a IK MACIA das pernas (Soft IK, Andy Nicholas 2011): de `macia` × o alcance para cima o joelho não trava reto de uma vez — a
  // distância vira a de uma exponencial que nunca chega ao alcance e a perna estica o resto (o pé fica onde o jogo pôs); a pelve
  // só desce o que passaria de `estica` de estiramento (a perna curta do baixo na saída do apoio, a passada do jogo é a mesma)
  macia: 0.96, estica: 0.03,
  // com o estado, a descida da pelve aumenta no máximo `desceV` m/s e volta no máximo `voltaV` m/s (o que falta a perna estica):
  // correndo, a do passo seguinte chega antes de a de agora voltar — fica quase parada, sem o quique de um passo a outro
  desceV: 0.5, voltaV: 0.2,
  // o joelho nunca abaixo disto (nem abaixo do do jogo)
  pisoJoelho: 0.06,
  // DEITADO (o carrinho, o mergulho do goleiro, a queda, a comemoração no chão): a altura deixa de valer — o corpo volta ao de hoje
  // (s → 1) com o tronco (pelve → pescoço) deitado de `incl` graus da vertical ou a pelve abaixo de `pelve` m. Deitado, a altura
  // não se lê e a perna do carrinho e as mãos do mergulho são as do jogo (a perna esticada do alto no chão dobrava 20 cm)
  deitado: { incl: [42, 68], pelve: [0.32, 0.5], tempo: 0.3 },
};

// as juntas (anim.js J; a ordem não muda) e os pontos da pose estendida (js/pose-estendida.js)
const PELVE = 0, LOMBAR = 1, PEITO = 2, PESCOCO = 3, CABECA = 4, OMBRO_E = 5, COTOVELO_E = 6, MAO_E = 7, OMBRO_D = 8, COTOVELO_D = 9,
  MAO_D = 10, QUADRIL_E = 11, JOELHO_E = 12, TORN_E = 13, PONTA_E = 14, QUADRIL_D = 15, JOELHO_D = 16, TORN_D = 17, PONTA_D = 18;
const NJ0 = 19;
// o que escala em volta da pelve (o tronco, os braços e os quadris)
const ESCALA = [LOMBAR, PEITO, PESCOCO, OMBRO_E, COTOVELO_E, MAO_E, OMBRO_D, COTOVELO_D, MAO_D, QUADRIL_E, QUADRIL_D];

// ---------------------------------------------------------------------------------------------------- quem é
/** As regiões (a ordem das larguras por osso e por segmento). */
export const REGIOES = ['tronco', 'peito', 'ombro', 'braco', 'antebraco', 'coxa', 'canela', 'quadril'];
// os 25 ossos do corpo humano (render/esqueleto.js NOMES_OSSOS) → a região (−1 = nada: o pescoço, a cabeça, as mãos, os pés); os
// ajudantes de meio giro (19–24) pela média das duas regiões
const OSSO_REG = [0, 0, 1, -1, -1, 2, 3, 4, -1, 2, 3, 4, -1, 5, 6, -1, 5, 6, -1];
const AJ_REG = [[5, 6], [5, 6], [3, 4], [3, 4], [0, 5], [0, 5]];
// os 16 segmentos do manequim (anim.js SEGMENTOS): pelve–lombar, lombar–peito, peito–pescoço (meio), pescoço–cabeça, a barra dos
// ombros, braço, antebraço, braço, antebraço, a barra dos quadris, coxa, canela, pé, coxa, canela, pé
const SEG_REG = [0, 1, 1, -1, 2, 3, 4, 3, 4, 7, 5, 6, -1, 5, 6, -1];
const SEG_MEIO = [0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
/** A função (o grupo da distribuição) de um código de posição do elenco (GOL, ZAG, LD, ... ATA) ou da função do jogo. */
export function grupoDaPosicao(pos) {
  switch (pos) {
    case 'GOL': return 'GOL';
    case 'ZAG': return 'ZAG';
    case 'LD': case 'LE': case 'ADD': case 'ADE': case 'LAT': return 'LAT';
    case 'VOL': return 'VOL';
    case 'MC': case 'MEI': return 'MEI';
    case 'MD': case 'ME': case 'PD': case 'PE': case 'PON': return 'PON';
    case 'SA': case 'ATA': return 'ATA';
    default: return null;
  }
}
/** Mistura inteira (a mesma em todo motor JS) → [0, 1). */
function u01(id, sal) {
  let h = Math.imul((id | 0) ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(sal | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); h ^= h >>> 16;
  return ((h >>> 0) + 0.5) / 4294967296;
}
/** Normal padrão fixa pelo id (Box–Muller), cortada em ±2. */
function normal(id, sal) {
  const z = sq(-2 * Math.log(u01(id, sal))) * Math.cos(2 * Math.PI * u01(id, sal + 1));
  return cl(z, -2, 2);
}
/** A altura (m) e o IMC desenhados sem o look: o sorteio fixo do id na distribuição da função. */
export function sorteioFisico(id, grupo) {
  const d = FISICO.dist[grupo] ?? FISICO.dist.outro;
  return { altura: d[0] + d[1] * normal(id, 11), imc: d[2] + d[3] * normal(id, 23) };
}
/** O fator do comprimento (do tornozelo ao pescoço) para a altura h (m). */
export function fatorAltura(h) {
  const F = FISICO, cab = F.alturaRef - F.pescocoRef;
  return (h - F.tornRef - cab) / (F.pescocoRef - F.tornRef);
}
/**
 * O físico de um jogador: o = {id, goleiro, tecnico, arbitro, pos (o código do elenco), look ({height (m), build (0–1: o IMC (20 +
 * 6 × build), a conta do TM tm3d.js aparencia)} ou null), forcado ({altura, imc} dos testes)}. Devolve {altura, imc, s, w,
 * ossos (Float32Array 25: a largura de cada osso do corpo humano), segs (Float32Array 16: a do manequim), origem}.
 */
export function fisicoDe(o = {}) {
  const F = FISICO;
  let altura = NaN, imc = NaN, origem = 'sorteio';
  const lk = o.look;
  if (o.forcado) { altura = +o.forcado.altura; imc = +o.forcado.imc; origem = 'forcado'; }
  if (!Number.isFinite(altura) && lk && Number.isFinite(+lk.height) && +lk.height > 1.3 && +lk.height < 2.4) { altura = +lk.height; origem = 'look'; }
  if (!Number.isFinite(imc) && lk && Number.isFinite(+lk.build)) imc = 20 + 6 * cl(+lk.build, 0, 1);
  if (!Number.isFinite(altura) || !Number.isFinite(imc)) {
    const g = o.tecnico ? 'tecnico' : o.arbitro ? 'arbitro' : grupoDaPosicao(o.pos) ?? (o.goleiro ? 'GOL' : 'outro');
    const sr = sorteioFisico(o.id ?? 0, g);
    if (!Number.isFinite(altura)) altura = sr.altura;
    if (!Number.isFinite(imc)) imc = sr.imc;
  }
  altura = cl(altura, F.altura[0], F.altura[1]);
  imc = cl(imc, F.imc[0], F.imc[1]);
  return corpoDe(altura, imc, origem);
}
/** O físico pela altura (m) e pelo IMC. */
export function corpoDe(altura, imc, origem = 'forcado') {
  const F = FISICO;
  const s = fatorAltura(altura);
  const w = sq((imc / F.imcRef) * (altura / F.alturaRef));
  const reg = REGIOES.map(r => cl(1 + F.ganho[r] * (w - 1), F.larg[0], F.larg[1]));
  const ossos = new Float32Array(25).fill(1), segs = new Float32Array(16).fill(1);
  for (let b = 0; b < 19; b++) if (OSSO_REG[b] >= 0) ossos[b] = reg[OSSO_REG[b]];
  for (let h = 0; h < 6; h++) ossos[19 + h] = (reg[AJ_REG[h][0]] + reg[AJ_REG[h][1]]) / 2;
  for (let i = 0; i < 16; i++) if (SEG_REG[i] >= 0) segs[i] = 1 + (reg[SEG_REG[i]] - 1) * (SEG_MEIO[i] || 1);
  return { altura, imc, s, w, ossos, segs, origem };
}
/** O corpo de hoje (s 1, larguras 1): sem o módulo, com ?fisico=0. */
export const NEUTRO = Object.freeze({ altura: FISICO.alturaRef, imc: FISICO.imcRef, s: 1, w: 1, ossos: new Float32Array(25).fill(1), segs: new Float32Array(16).fill(1), origem: 'neutro' });

// ---------------------------------------------------------------------------------------------------- a bola do desenho
/**
 * A bola desenhada com a velocidade (a diferença entre quadros pelo dt do DESENHO — o do jogo; no replay × a velocidade dele):
 * est = {x, y, z, vx, vy, vz, ok}. bola null: est.ok false. dt 0 (a pausa) ou o corte: a velocidade fica a de antes (no corte, 0).
 */
export function seguirBola(est, bola, dt, corte) {
  if (!bola) { est.ok = false; return est; }
  if (est.ok && !corte && dt > 1e-4) {
    const vx = (bola.x - est.x) / dt, vy = (bola.y - est.y) / dt, vz = (bola.z - est.z) / dt;
    // (um salto de mais de 60 m/s é um corte que não veio marcado: recomeça)
    if (vx * vx + vy * vy + vz * vz < 3600) {
      est.rvx = vx; est.rvy = vy; est.rvz = vz;
      const k = 1 - Math.exp(-dt / FISICO.contato.tau);
      est.vx += (vx - est.vx) * k; est.vy += (vy - est.vy) * k; est.vz += (vz - est.vz) * k;
    } else est.vx = est.vy = est.vz = est.rvx = est.rvy = est.rvz = 0;
  } else if (!est.ok || corte) est.vx = est.vy = est.vz = est.rvx = est.rvy = est.rvz = 0;
  est.x = bola.x; est.y = bola.y; est.z = bola.z; est.ok = true;
  return est;
}

// a aproximação da bola B a um ponto X em [−T, T]: a distância agora (d0), a menor (dm), o |tempo| dela (tm) e a altura da bola
// nela (ym). A trajetória: B + V t (+ ½ g t² no ar); o mínimo pela reta e 3 passos de Newton na cúbica (contínuo em B, V e X)
const AP = { d0: 0, dm: 0, tm: 0, ym: 0, agora: 0 };
// (VP: a velocidade do ponto do jogo — com o estado, a diferença desde o passo anterior; a previsão é a do movimento RELATIVO: a
// cabeça que sobe no pulo do cabeceio vai ao encontro da bola)
const VP = new Float64Array(3);
function aproximacao(X, ix, B) {
  const T = FISICO.contato.T;
  const dx = B.x - X[ix], dy = B.y - X[ix + 1], dz = B.z - X[ix + 2];
  AP.d0 = sq(dx * dx + dy * dy + dz * dz);
  const vx = (B.vx || 0) - VP[0], vy = (B.vy || 0) - VP[1], vz = (B.vz || 0) - VP[2];
  const g = -FISICO.contato.g * sm(FISICO.contato.ar[0], FISICO.contato.ar[1], B.y);
  const vv = vx * vx + vy * vy + vz * vz;
  let t = vv > 1e-6 ? cl(-(dx * vx + dy * vy + dz * vz) / vv, -T, T) : 0;
  if (g !== 0) for (let k = 0; k < 3; k++) {
    // f'(t)/2 = (D + V t + ½ g t² ŷ)·(V + g t ŷ); f''/2 = |V + g t ŷ|² + (D + V t + ½ g t² ŷ)·(g ŷ)
    const px = dx + vx * t, py = dy + vy * t + 0.5 * g * t * t, pz = dz + vz * t, wy = vy + g * t;
    const d1 = px * vx + py * wy + pz * vz, d2 = vx * vx + wy * wy + vz * vz + py * g;
    if (!(d2 > 1e-6)) break;
    t = cl(t - d1 / d2, -T, T);
  }
  const px = dx + vx * t, py = dy + vy * t + 0.5 * g * t * t, pz = dz + vz * t;
  AP.dm = sq(px * px + py * py + pz * pz); AP.tm = Math.abs(t); AP.ym = B.y + vy * t + 0.5 * g * t * t;
  return AP;
}
/** O peso do contato do ponto ix de X com a bola: [perto, longe] as distâncias (m). Também em AP (e AP.agora: só pela distância
 * de agora). */
function pesoContato(X, ix, B, faixa, est = null, dt = 0) {
  const q = PONTO[ix / 3];
  if (est && est.pts && dt > 0 && q >= 0) { const o = q * 3; VP[0] = (X[ix] - est.pts[o]) / dt; VP[1] = (X[ix + 1] - est.pts[o + 1]) / dt; VP[2] = (X[ix + 2] - est.pts[o + 2]) / dt; }
  else VP[0] = VP[1] = VP[2] = 0;
  const C = FISICO.contato, a = aproximacao(X, ix, B);
  const agora = 1 - sm(faixa[0], faixa[1], a.d0);
  AP.agora = agora;
  const vem = (1 - sm(faixa[0], faixa[1], a.dm)) * (1 - sm(C.tempo[0], C.tempo[1], a.tm));
  return agora > vem ? agora : vem;
}

// ---------------------------------------------------------------------------------------------------- a pose
const W = { cab: 0, pei: 0, maoE: 0, maoD: 0, peE: 0, peD: 0, segura: 0, u: 1, deitado: 0 };
const CHAVES = ['cab', 'pei', 'maoE', 'maoD', 'peE', 'peD', 'u'];
// os pontos dos contatos (a velocidade de cada um sai do estado)
const PONTOS = [CABECA, PEITO, MAO_E, MAO_D, TORN_E, TORN_D];
const PONTO = new Int8Array(23).fill(-1);
PONTOS.forEach((j, k) => { PONTO[j] = k; });
const AGORA = { maoE: 0, maoD: 0 };
/** Os pesos de W com o teto de mudança do estado `e` (dt s desde o anterior); guarda os novos em e. */
function limitarPesos(e, dt) {
  const C = FISICO.contato;
  if (e.ok && dt > 0) {
    const up = dt / C.sobe, dn = dt / C.desce;
    for (const k of CHAVES) { const a = e[k]; W[k] = W[k] > a + up ? a + up : W[k] < a - dn ? a - dn : W[k]; }
  } else if (e.ok) for (const k of CHAVES) W[k] = e[k];
  for (const k of CHAVES) e[k] = W[k];
  e.ok = true;
}
const DL = new Float64Array(3);
/**
 * A pose P (as 19 juntas do jogo, ou as 23 da pose estendida) no corpo do físico F, em out (pode ser outro array do mesmo
 * tamanho; nunca o próprio P). B: a bola do desenho ({x, y, z, vx, vy, vz}; seguirBola) ou null (as cenas: sem contato). info
 * (opcional, os testes): {s, dy, desce, cab, pei, maoE, maoD, peE, peD, segura}. est (opcional; um por jogador, {} no começo e
 * no corte): os pesos dos contatos com teto de mudança (dt: os s do desenho desde a chamada anterior; 0 = a pausa, os mesmos). Com
 * F.s = 1 e larguras 1: a cópia de P.
 */
export function ajustarPose(P, F, B, out, info = null, est = null, dt = 0) {
  const n = Math.min(P.length, out.length);
  for (let i = 0; i < n; i++) out[i] = P[i];
  let s = F && FISICO.ligado ? F.s : 1;
  if (info) { info.s = s; info.dy = 0; info.desce = 0; info.deitado = 0; info.cab = info.pei = info.maoE = info.maoD = info.peE = info.peD = info.segura = 0; }
  if (!(Math.abs(s - 1) > 1e-6) || n < NJ0 * 3) return out;
  // deitado: o fator vai a 1 (contínuo pela inclinação do tronco e pela altura da pelve)
  {
    const D = FISICO.deitado, tx = P[PESCOCO * 3] - P[0], ty = P[PESCOCO * 3 + 1] - P[1], tz = P[PESCOCO * 3 + 2] - P[2];
    const incl = Math.acos(cl(ty / (sq(tx * tx + ty * ty + tz * tz) || 1), -1, 1)) * 57.29578;
    let wd = Math.max(sm(D.incl[0], D.incl[1], incl), 1 - sm(D.pelve[0], D.pelve[1], P[1]));
    W.deitado = wd;
    // (com o estado, o peso de deitado muda no máximo 1 em D.tempo s: o tronco que deita num passo — a queda, o salto do mergulho
    // — encolhia o corpo de uma vez)
    if (est) {
      if (est.okW && dt > 0) wd = cl(wd, est.wd - dt / D.tempo, est.wd + dt / D.tempo);
      else if (est.okW) wd = est.wd;
      est.wd = wd; est.okW = true;
    }
    s = 1 + (s - 1) * (1 - wd);
    if (info) { info.s = s; info.deitado = wd; }
    if (!(Math.abs(s - 1) > 1e-6)) return out;
  }
  const C = FISICO.contato;
  const px = P[0], py = P[1], pz = P[2];
  // a âncora de baixo: o tornozelo mais baixo (de pé, o apoio: a perna inteira escala por s)
  const ay = Math.min(P[TORN_E * 3 + 1], P[TORN_D * 3 + 1]);
  // 1) os contatos pela bola
  W.cab = W.pei = W.maoE = W.maoD = W.peE = W.peD = W.segura = 0; W.u = 1;
  if (B && B.ok !== false) {
    W.maoE = pesoContato(P, MAO_E * 3, B, C.mao, est, dt); AGORA.maoE = AP.agora;
    W.maoD = pesoContato(P, MAO_D * 3, B, C.mao, est, dt); AGORA.maoD = AP.agora;
    // as duas mãos juntas na bola (segurando: o goleiro, o lateral): o tronco não é puxado (só as mãos seguram)
    const mm = Math.hypot(P[MAO_E * 3] - P[MAO_D * 3], P[MAO_E * 3 + 1] - P[MAO_D * 3 + 1], P[MAO_E * 3 + 2] - P[MAO_D * 3 + 2]);
    W.segura = Math.min(W.maoE, W.maoD) * (1 - sm(C.maos[0], C.maos[1], mm));
    W.cab = pesoContato(P, CABECA * 3, B, C.cabeca, est, dt) * (1 - W.segura);
    const ymc = AP.ym;
    W.pei = pesoContato(P, PEITO * 3, B, C.peito, est, dt) * (1 - W.segura);
    // o ponto do tronco que segura: do peito (u 0) ao pescoço (u 1, a cabeça junto) pela altura da bola na aproximação da cabeça
    const yp = P[PEITO * 3 + 1], yn = P[PESCOCO * 3 + 1];
    W.u = W.cab + W.pei > 1e-9 ? (yn - yp > 0.02 ? cl((ymc - yp) / (yn - yp), 0, 1) : 1) : 1;
    W.peE = pesoContato(P, TORN_E * 3, B, C.pe, est, dt);
    W.peD = pesoContato(P, TORN_D * 3, B, C.pe, est, dt);
  }
  // (os pontos do jogo deste passo: a velocidade deles no próximo)
  if (est && (dt > 0 || !est.pts)) { const pt = est.pts ?? (est.pts = new Float64Array(PONTOS.length * 3)); for (let k = 0; k < PONTOS.length; k++) { const i = PONTOS[k] * 3; pt[k * 3] = P[i]; pt[k * 3 + 1] = P[i + 1]; pt[k * 3 + 2] = P[i + 2]; } }
  if (est) {
    limitarPesos(est, dt);
    // a mão que JÁ está na bola (o goleiro que pega a bola do chão, a bola que a simulação põe na mão) não espera a rampa: a
    // distância de agora anda com a mão e a bola (contínua), e a rampa só segura o que vem pela previsão
    if (B && B.ok !== false && est.pelve && dt > 0) {
      // (a bola que anda junto do corpo — segurada: a velocidade crua da bola contra a da pelve do jogo desde o passo anterior; a
      // bola que passa voando perto da mão, não)
      const rv = Math.hypot((B.rvx ?? B.vx) - (P[0] - est.pelve[0]) / dt, (B.rvy ?? B.vy) - (P[1] - est.pelve[1]) / dt, (B.rvz ?? B.vz) - (P[2] - est.pelve[2]) / dt);
      const k = 1 - sm(FISICO.contato.junta[0], FISICO.contato.junta[1], rv);
      if (AGORA.maoE * k > W.maoE) est.maoE = W.maoE = AGORA.maoE * k;
      if (AGORA.maoD * k > W.maoD) est.maoD = W.maoD = AGORA.maoD * k;
    }
    if (dt > 0 || !est.pelve) { const pe = est.pelve ?? (est.pelve = new Float64Array(3)); pe[0] = P[0]; pe[1] = P[1]; pe[2] = P[2]; }
  }
  // 2) o deslocamento do tronco: δ = (0, (s − 1)(py − ay), 0) — escalar em volta de (px, ay, pz) —, puxado até o ponto do contato
  // ficar no do jogo: δc = (1 − s)(Q − pelve), Q = o peito → o pescoço pela altura da bola
  let dx = 0, dy = (s - 1) * (py - ay), dz = 0;
  const Wt = W.cab > W.pei ? W.cab : W.pei;
  if (Wt > 0) {
    const u = W.u, qi = PEITO * 3, ni = PESCOCO * 3;
    const qx = P[qi] + (P[ni] - P[qi]) * u - px, qy = P[qi + 1] + (P[ni + 1] - P[qi + 1]) * u - py, qz = P[qi + 2] + (P[ni + 2] - P[qi + 2]) * u - pz;
    dx += ((1 - s) * qx - dx) * Wt; dy += ((1 - s) * qy - dy) * Wt; dz += ((1 - s) * qz - dz) * Wt;
  }
  // 3) a perna que não alcança o pé apoiado (ou o pé na bola) desce a pelve
  const L = DL;
  let desce = 0;
  const wBaixa = sm(FISICO.pelveBaixa[0], FISICO.pelveBaixa[1], py + dy);
  if (wBaixa > 0) for (let l = 0; l < 2; l++) {
    const ih = (l ? QUADRIL_D : QUADRIL_E) * 3, ik = (l ? JOELHO_D : JOELHO_E) * 3, it = (l ? TORN_D : TORN_E) * 3;
    const apoio = Math.max(1 - sm(FISICO.apoio[0], FISICO.apoio[1], P[it + 1]), 1 - sm(FISICO.ponta[0], FISICO.ponta[1], P[it + 4]), l ? W.peD : W.peE);
    if (!(apoio > 0)) continue;
    const R = (dist(P, ih, ik) + dist(P, ik, it)) * s * (1 + FISICO.estica);
    const hx = px + dx + s * (P[ih] - px) - P[it], hy = py + dy + s * (P[ih + 1] - py) - P[it + 1], hz = pz + dz + s * (P[ih + 2] - pz) - P[it + 2];
    const h2 = hx * hx + hz * hz;
    if (hx * hx + hy * hy + hz * hz <= R * R) continue;
    const pede = h2 < R * R ? hy - sq(R * R - h2) : hy; // (a reta horizontal já passa do alcance: desce até o pé)
    if (pede * apoio > desce) desce = pede * apoio;
  }
  desce = Math.min(desce * wBaixa, FISICO.desceMax);
  if (est) {
    if (est.okD && dt > 0) desce = cl(desce, est.desce - FISICO.voltaV * dt, est.desce + FISICO.desceV * dt);
    else if (est.okD) desce = est.desce;
    est.desce = desce; est.okD = true;
  }
  dy -= desce;
  // 4) o tronco, os braços e os quadris
  out[0] = px + dx; out[1] = py + dy; out[2] = pz + dz;
  for (const j of ESCALA) {
    const i = j * 3;
    out[i] = px + dx + s * (P[i] - px); out[i + 1] = py + dy + s * (P[i + 1] - py); out[i + 2] = pz + dz + s * (P[i + 2] - pz);
  }
  // a cabeça vai com o pescoço, sem escalar
  {
    const ci = CABECA * 3, ni = PESCOCO * 3;
    out[ci] = out[ni] + (P[ci] - P[ni]); out[ci + 1] = out[ni + 1] + (P[ci + 1] - P[ni + 1]); out[ci + 2] = out[ni + 2] + (P[ci + 2] - P[ni + 2]);
  }
  // 5) as mãos no contato (a do jogo) e o cotovelo pela IK
  if (W.maoE > 0) maoNoContato(P, out, OMBRO_E, COTOVELO_E, MAO_E, s, W.maoE);
  if (W.maoD > 0) maoNoContato(P, out, OMBRO_D, COTOVELO_D, MAO_D, s, W.maoD);
  // 6) as pernas: os pés do jogo, o joelho pela IK
  // (deitado com a bola na perna — o carrinho: a canela é a do jogo, o joelho vai ao do jogo pela distância da bola à canela)
  perna(P, out, QUADRIL_E, JOELHO_E, TORN_E, s, B && B.ok !== false ? naCanela(P, JOELHO_E, TORN_E, B) * W.deitado : 0);
  perna(P, out, QUADRIL_D, JOELHO_D, TORN_D, s, B && B.ok !== false ? naCanela(P, JOELHO_D, TORN_D, B) * W.deitado : 0);
  // 7) os pontos da pose estendida vão com a cabeça e com as mãos (direções: sem escalar)
  if (n >= 23 * 3) {
    for (const [k, j] of [[19, CABECA], [20, CABECA], [21, MAO_E], [22, MAO_D]]) {
      const i = k * 3, a = j * 3;
      out[i] = out[a] + (P[i] - P[a]); out[i + 1] = out[a + 1] + (P[i + 1] - P[a + 1]); out[i + 2] = out[a + 2] + (P[i + 2] - P[a + 2]);
    }
  }
  if (info) {
    info.dy = dy; info.desce = desce; info.cab = W.cab; info.pei = W.pei; info.maoE = W.maoE; info.maoD = W.maoD;
    info.peE = W.peE; info.peD = W.peD; info.segura = W.segura; info.u = W.u;
  }
  return out;
}
/** O peso da bola na canela do jogo (joelho → tornozelo): pela distância de agora, contato.canela. */
function naCanela(P, ik, it, B) {
  const a = ik * 3, t = it * 3, dx = P[t] - P[a], dy = P[t + 1] - P[a + 1], dz = P[t + 2] - P[a + 2];
  const u = cl(((B.x - P[a]) * dx + (B.y - P[a + 1]) * dy + (B.z - P[a + 2]) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1);
  const d = Math.hypot(B.x - P[a] - dx * u, B.y - P[a + 1] - dy * u, B.z - P[a + 2] - dz * u);
  return 1 - sm(FISICO.contato.canela[0], FISICO.contato.canela[1], d);
}
function dist(P, a, b) { const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2]; return sq(x * x + y * y + z * z); }

/** A mão j no contato: vai (peso w) do lugar escalado até a do jogo; o cotovelo pela IK (braço e antebraço × s; o lado da dobra
 * o do cotovelo escalado). */
function maoNoContato(P, o, io, ic, im, s, w) {
  const m = im * 3, a = io * 3, c = ic * 3;
  o[m] += (P[m] - o[m]) * w; o[m + 1] += (P[m + 1] - o[m + 1]) * w; o[m + 2] += (P[m + 2] - o[m + 2]) * w;
  ik2(o, a, c, m, dist(P, io * 3, ic * 3) * s, dist(P, ic * 3, im * 3) * s, o[c] - o[a], o[c + 1] - o[a + 1], o[c + 2] - o[a + 2], -1e9);
}
/** A perna: o pé (o tornozelo e a ponta) do jogo, o joelho pela IK com a coxa e a canela × s, do lado da dobra do jogo, no piso. */
function perna(P, o, ih, ij, it, s, wJoelho = 0) {
  const h = ih * 3, k = ij * 3, t = it * 3;
  // o lado da dobra: o joelho do jogo fora da reta quadril → tornozelo do jogo; quase reta, a ponta do pé (o joelho aponta para
  // onde o pé aponta)
  let ex = P[t] - P[h], ey = P[t + 1] - P[h + 1], ez = P[t + 2] - P[h + 2];
  const le = sq(ex * ex + ey * ey + ez * ez) || 1e-9; ex /= le; ey /= le; ez /= le;
  let kx = P[k] - P[h], ky = P[k + 1] - P[h + 1], kz = P[k + 2] - P[h + 2];
  let d = kx * ex + ky * ey + kz * ez; kx -= d * ex; ky -= d * ey; kz -= d * ez;
  const lk = sq(kx * kx + ky * ky + kz * kz);
  const pt = (it + 1) * 3; // a ponta do pé
  let fx = P[pt] - P[t], fy = P[pt + 1] - P[t + 1], fz = P[pt + 2] - P[t + 2];
  d = fx * ex + fy * ey + fz * ez; fx -= d * ex; fy -= d * ey; fz -= d * ez;
  const lf = sq(fx * fx + fy * fy + fz * fz) || 1e-9;
  const wk = sm(0.01, 0.04, lk);
  const ux = (lk > 1e-9 ? kx / lk : 0) * wk + (fx / lf) * (1 - wk), uy = (lk > 1e-9 ? ky / lk : 0) * wk + (fy / lf) * (1 - wk), uz = (lk > 1e-9 ? kz / lk : 0) * wk + (fz / lf) * (1 - wk);
  ik2(o, h, k, t, dist(P, h, k) * s, dist(P, k, t) * s, ux, uy, uz, Math.min(P[k + 1], FISICO.pisoJoelho), FISICO.macia);
  if (wJoelho > 0) { o[k] += (P[k] - o[k]) * wJoelho; o[k + 1] += (P[k + 1] - o[k + 1]) * wJoelho; o[k + 2] += (P[k + 2] - o[k + 2]) * wJoelho; }
}
/**
 * IK de dois ossos em o: da junta a à junta m (as duas já no lugar), o meio c com os comprimentos L1 e L2, do lado (px, py, pz)
 * (sem a parte ao longo de a → m). Esticado: na reta (o segmento de baixo estica até m). piso: c nunca abaixo (gira em volta da
 * reta a → m o mínimo que precisa).
 */
function ik2(o, a, c, m, L1, L2, px, py, pz, piso, macia = 1) {
  let ex = o[m] - o[a], ey = o[m + 1] - o[a + 1], ez = o[m + 2] - o[a + 2];
  const L = sq(ex * ex + ey * ey + ez * ez);
  if (L < 1e-6) return;
  ex /= L; ey /= L; ez /= L;
  // a IK macia: acima de macia × o alcance, a distância "vista" pela IK é a da exponencial e os dois segmentos esticam até o fim
  if (macia < 1) {
    const Lmx = L1 + L2, Ls = Lmx * macia;
    if (L > Ls) {
      const dv = Ls + (Lmx - Ls) * (1 - Math.exp(-(L - Ls) / (Lmx - Ls))), k = L / dv;
      L1 *= k; L2 *= k;
    }
  }
  if (L >= L1 + L2 - 1e-7) {
    const f = L * L1 / (L1 + L2);
    o[c] = o[a] + ex * f; o[c + 1] = o[a + 1] + ey * f; o[c + 2] = o[a + 2] + ez * f;
    return;
  }
  const Lm = Math.max(L, Math.abs(L1 - L2) + 1e-6);
  const x = (L1 * L1 - L2 * L2 + Lm * Lm) / (2 * Lm), y = sq(Math.max(L1 * L1 - x * x, 0));
  let d = px * ex + py * ey + pz * ez; px -= d * ex; py -= d * ey; pz -= d * ez;
  let lp = sq(px * px + py * py + pz * pz);
  if (lp < 1e-9) { // sem lado: o "cima" sem a parte do eixo (ou o x do mundo)
    px = -ey * ex; py = 1 - ey * ey; pz = -ey * ez; lp = sq(px * px + py * py + pz * pz);
    if (lp < 1e-9) { px = 1 - ex * ex; py = -ex * ey; pz = -ex * ez; lp = sq(px * px + py * py + pz * pz) || 1; }
  }
  px /= lp; py /= lp; pz /= lp;
  const cx = o[a] + ex * x, cy = o[a + 1] + ey * x, cz = o[a + 2] + ez * x;
  let ux = px, uy = py, uz = pz;
  if (cy + y * uy < piso && y > 1e-6) {
    // o círculo do meio: C + y (u cos θ + v sen θ), v = e × u; o menor |θ| com a altura ≥ piso (sem solução: o mais alto)
    const vx = ey * pz - ez * py, vy = ez * px - ex * pz, vz = ex * py - ey * px;
    const A = py, Bv = vy, R = sq(A * A + Bv * Bv), alvo = (piso - cy) / y;
    let th;
    if (R < 1e-9) th = 0;
    else if (alvo >= R) th = Math.atan2(Bv, A);
    else {
      const fi = Math.atan2(Bv, A), da = Math.acos(cl(alvo / R, -1, 1));
      const t1 = norm(fi - da), t2 = norm(fi + da);
      th = Math.abs(t1) < Math.abs(t2) ? t1 : t2;
    }
    const co = Math.cos(th), si = Math.sin(th);
    ux = px * co + vx * si; uy = py * co + vy * si; uz = pz * co + vz * si;
  }
  o[c] = cx + ux * y; o[c + 1] = cy + uy * y; o[c + 2] = cz + uz * y;
}
const norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/** A altura do alto da cabeça desenhada de uma pose de pé (os testes): a junta da cabeça + o que fica acima dela no corpo de hoje. */
export function altoDaCabeca(P) { return P[CABECA * 3 + 1] + (FISICO.alturaRef - 1.653); }
