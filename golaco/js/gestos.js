// GESTOS de braço e de corpo por cima da pose da locomoção, da comemoração do gol, dos treinadores, da disputa de pênaltis, da
// substituição e das cenas das paradas. PURO: sem three.js nem DOM. Saíram da comemoracao.js SEM mudar uma conta (item 152): os
// treinadores e a disputa precisam deles e a cena do gol inteira não é do 1º quadro (main.js SOB.gol). A comemoracao.js reexporta
// tudo o que exportava antes.
import { COMEMORACAO } from './config.js';
import { J, ik, ikBraco } from './anim.js';

function lerp(a, b, t) { return a + (b - a) * t; }

// Gestos: alvo da mão em relação ao OMBRO, no referencial do rumo (f = frente, r = para fora do lado, y = para cima) e o
// polo do cotovelo no mesmo referencial (pf, pr, py). r < 0 = para dentro (mão no peito, na cabeça). Exportados (com
// maoEm, gesto, cabeca e poseAgachado) para os treinadores (tecnicos.js) e a cena de substituição.
//                       f      r      y      pf    pr    py
export const G_AVIAO = [-0.05, 0.53, 0.02, -0.3, 0.2, -1];
export const G_V = [0.0, 0.3, 0.42, -0.2, 1, 0];
export const G_CEU = [0.15, 0.1, 0.5, 0, 1, 0];
export const G_SOCO = [0.1, 0.1, 0.52, 0, 1, 0];
export const G_FORA = [0.15, 0.3, -0.15, -0.3, 1, -0.5];
export const G_PEITO = [0.15, -0.24, -0.05, -0.2, 1, -0.6];
export const G_CINTURA = [-0.02, 0.12, -0.47, -0.6, 1, 0];
export const G_CABECA = [0.02, -0.1, 0.27, 0, 1, 0.4];
export const G_PUNHO = [0.12, 0.12, 0.36, 0, 1, 0];   // o punho cerrado sobe e desce (y + 0,14·sen) na corrida

export const SUP = [J.pelve, J.lombar, J.peito, J.pescoco, J.cabeca, J.ombroE, J.cotoveloE, J.maoE, J.ombroD, J.cotoveloD, J.maoD, J.quadrilE, J.quadrilD];
export const TRONCO = [J.lombar, J.peito, J.pescoco, J.cabeca, J.ombroE, J.cotoveloE, J.maoE, J.ombroD, J.cotoveloD, J.maoD];

export function moverJuntas(o, lista, dx, dy, dz) {
  for (let k = 0; k < lista.length; k++) { const i = lista[k] * 3; o[i] += dx; o[i + 1] += dy; o[i + 2] += dz; }
}

/** Gira o tronco (lombar para cima, com os braços) em volta da pelve, no eixo da direita: ang > 0 = para a frente. */
export function inclinarTronco(o, fx, fz, ang) {
  if (ang === 0) return;
  const px = o[J.pelve * 3], py = o[J.pelve * 3 + 1], pz = o[J.pelve * 3 + 2];
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let k = 0; k < TRONCO.length; k++) {
    const i = TRONCO[k] * 3;
    const vx = o[i] - px, vy = o[i + 1] - py, vz = o[i + 2] - pz;
    const f = vx * fx + vz * fz;
    const nf = f * ca + vy * sa, ny = -f * sa + vy * ca;
    o[i] = px + vx + (nf - f) * fx; o[i + 1] = py + ny; o[i + 2] = pz + vz + (nf - f) * fz;
  }
}

const _alvo = { x: 0, y: 0, z: 0 };
/** Alvo do gesto g (lado −1 esquerda / +1 direita) em _alvo, no referencial do rumo h; dy = ajuste em y (o punho). */
function alvoGesto(o, h, lado, g, dy) {
  const iO = lado < 0 ? J.ombroE : J.ombroD;
  const fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx;
  _alvo.x = o[iO * 3] + fx * g[0] + rx * lado * g[1];
  _alvo.y = o[iO * 3 + 1] + g[2] + dy;
  _alvo.z = o[iO * 3 + 2] + fz * g[0] + rz * lado * g[1];
  return _alvo;
}

/**
 * Mão do lado `lado` no ponto (tx, ty, tz), com peso w desde a mão da pose (0 = a pose da locomoção), e o cotovelo pelo
 * polo g (referencial do rumo h). IK do braço (anim.js): os ossos ficam com o comprimento certo.
 */
export function maoEm(o, h, lado, tx, ty, tz, w, g) {
  if (w <= 0) return;
  const iO = lado < 0 ? J.ombroE : J.ombroD, iC = lado < 0 ? J.cotoveloE : J.cotoveloD, iM = lado < 0 ? J.maoE : J.maoD;
  const fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx;
  const mx = o[iM * 3] + (tx - o[iM * 3]) * w, my = o[iM * 3 + 1] + (ty - o[iM * 3 + 1]) * w, mz = o[iM * 3 + 2] + (tz - o[iM * 3 + 2]) * w;
  ikBraco(o[iO * 3], o[iO * 3 + 1], o[iO * 3 + 2], mx, my, mz,
    fx * g[3] + rx * lado * g[4], g[5], fz * g[3] + rz * lado * g[4], o, iC, iM);
}

/** Gesto g com peso w; ou a mistura de dois gestos (ga → gb por m) com peso w. */
export function gesto(o, h, lado, ga, gb, m, w, dya = 0, dyb = 0) {
  if (w <= 0) return;
  let a = alvoGesto(o, h, lado, ga, dya);
  let x = a.x, y = a.y, z = a.z, g = ga;
  if (gb && m > 0) {
    a = alvoGesto(o, h, lado, gb, dyb);
    x = lerp(x, a.x, m); y = lerp(y, a.y, m); z = lerp(z, a.z, m);
    if (m > 0.5) g = gb;
  }
  maoEm(o, h, lado, x, y, z, w, g);
}

/** Cabeça baixa (lamento: w > 0) ou para trás (olhando o céu: w < 0). */
export function cabeca(o, h, w) {
  if (w === 0) return;
  const fx = Math.cos(h), fz = Math.sin(h), i = J.cabeca * 3, n = J.pescoco * 3;
  const f = w > 0 ? 0.06 * w : 0.05 * w, up = w > 0 ? 0.13 - 0.02 * w : 0.13 + 0.005 * w;
  o[i] = o[n] + fx * f; o[i + 1] = o[n + 1] + up; o[i + 2] = o[n + 2] + fz * f;
}

/** IK da perna com o joelho nunca abaixo de `minY` (o polo sobe até o joelho sair do chão). */
export function pernaIK(o, iQ, iJ, iT, tx, ty, tz, px, py, pz, minY) {
  let qy = py;
  for (let k = 0; k < 4; k++) {
    ik(o[iQ * 3], o[iQ * 3 + 1], o[iQ * 3 + 2], tx, ty, tz, px, qy, pz, o, iJ, iT);
    if (o[iJ * 3 + 1] >= minY) return;
    qy += 0.8;
  }
}

/** Ponta do pé a 0,17 m do tornozelo, na direção (dx, dy, dz) (normalizada aqui), nunca abaixo de 2,5 cm. */
export function ponta(o, iT, iP, dx, dy, dz) {
  const l = Math.hypot(dx, dy, dz) || 1;
  o[iP * 3] = o[iT * 3] + (dx / l) * 0.17;
  o[iP * 3 + 1] = Math.max(0.025, o[iT * 3 + 1] + (dy / l) * 0.17);
  o[iP * 3 + 2] = o[iT * 3 + 2] + (dz / l) * 0.17;
}

/** Agachado (peso w): pelve desce, tronco para a frente, joelhos para a frente; os pés ficam onde estão. */
export function poseAgachado(o, j, w) {
  if (w <= 0) return;
  const h = j.rumo, fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx;
  moverJuntas(o, SUP, 0, -COMEMORACAO.agacha.desce * w, 0);
  inclinarTronco(o, fx, fz, COMEMORACAO.agacha.tronco * w);
  for (let p = 0; p < 2; p++) {
    const lado = p === 0 ? -1 : 1;
    const iQ = p ? J.quadrilD : J.quadrilE, iJ = p ? J.joelhoD : J.joelhoE, iT = p ? J.tornozeloD : J.tornozeloE, iP = p ? J.pontaD : J.pontaE;
    const tx = o[iT * 3], ty = o[iT * 3 + 1], tz = o[iT * 3 + 2];
    const dx = o[iP * 3] - tx, dy = o[iP * 3 + 1] - ty, dz = o[iP * 3 + 2] - tz;
    pernaIK(o, iQ, iJ, iT, tx, ty, tz, fx + rx * lado * 0.25, 0.05, fz + rz * lado * 0.25, 0.1);
    ponta(o, iT, iP, dx, dy, dz);
  }
}
