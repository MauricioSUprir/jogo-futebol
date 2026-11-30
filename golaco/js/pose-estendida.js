// A POSE ESTENDIDA do desenho (Etapa 5.3d, item 53 da FILA): as 19 juntas da pose do jogo (anim.js J/NJ, os índices não
// mudam) + 4 PONTOS DE ORIENTAÇÃO no fim, só no que é DESENHADO (a cópia da pose no main.js, o anel do replay, as cenas):
//   19 cabecaFrente = a cabeça + a frente dela × 0,10 m   (o olhar: a guinada e a arfagem da cabeça sobre o pescoço)
//   20 cabecaCima   = a cabeça + o "cima" dela × 0,10 m
//   21 palmaE, 22 palmaD = a mão + a normal da palma × (0,05 m × o peso da torção capturada: 0 = a mão do desenho de sempre)
// Os pontos são lidos como DIREÇÕES (o ponto − a junta) e se interpolam como as juntas (lerp: anim.js interpolarPose e o
// anel). Sem eles (NaN: a cena sem a camada, o guardador de lances, o mocap desligado) o desenho é o de antes, bit a bit
// (render/esqueleto.js, render/jogador3d.js, render/replay-olhos.js conferem com `temCabeca`/`pesoPalma`).
// Os "dedos" (o plano de 22/10 tinha 6 pontos: + dedoE, dedoD) ficaram de fora: o corpo humano não tem osso dos dedos do pé
// (tools/humano/rocketbox_glb.py soma o Toe0 no pé) e a rolagem calcanhar–ponta se escreve com as juntas de sempre (o
// tornozelo e a ponta: o pé gira em volta da ponta). PURO e pequeno (no download inicial: o main.js aloca as poses com NJX).
// SÓ DESENHO: fora do fecho do hash (a simulação nunca importa daqui).
export const NJ0 = 19;
export const EXTRAS = ['cabecaFrente', 'cabecaCima', 'palmaE', 'palmaD'];
export const NJX = NJ0 + EXTRAS.length;
export const JX = Object.fromEntries(EXTRAS.map((n, i) => [n, NJ0 + i]));
/** O comprimento dos pontos da cabeça (m) e o da palma com o peso 1. */
export const L_CABECA = 0.1, L_PALMA = 0.05;

/** Os pontos de orientação de P (a partir da junta 19) viram NaN: o desenho de sempre. */
export function semExtras(P) {
  for (let i = NJ0 * 3; i < P.length; i++) P[i] = NaN;
  return P;
}
/** P traz a orientação da cabeça? */
export function temCabeca(P) { return P.length >= NJX * 3 && P[JX.cabecaFrente * 3] === P[JX.cabecaFrente * 3] && P[JX.cabecaCima * 3] === P[JX.cabecaCima * 3]; }
/**
 * O peso da palma `l` (0 = E, 1 = D) em P (0–1; 0 sem o ponto) e a normal em n[0..2] (unitária): a distância do ponto à mão
 * ÷ L_PALMA é o peso (a camada que entra e sai devagar).
 */
export function pesoPalma(P, l, n) {
  // (a mão: a junta 7 — maoE — ou 10 — maoD — do anim.js)
  const ip = (l ? JX.palmaD : JX.palmaE) * 3, im = (l ? 10 : 7) * 3;
  if (P.length < NJX * 3 || P[ip] !== P[ip]) return 0;
  const dx = P[ip] - P[im], dy = P[ip + 1] - P[im + 1], dz = P[ip + 2] - P[im + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (!(d > 1e-5)) return 0;
  if (n) { n[0] = dx / d; n[1] = dy / d; n[2] = dz / d; }
  return d >= L_PALMA ? 1 : d / L_PALMA;
}

/**
 * A frente (F) e o cima (U) da cabeça com a guinada `a` (+ para a direita) e a arfagem `e` (+ para cima) sobre o referencial do
 * pescoço (X a direita, Y cima, F0 a frente): F = cos e·(cos a·F0 + sen a·X) + sen e·Y; U = cos e·Y − sen e·(cos a·F0 + sen a·X).
 * A mesma conta no mocap.js (olharJogo: escreve os pontos) e no desenho (render/esqueleto.js: lê os ângulos de volta).
 */
export function cabecaEm(a, e, xx, xy, xz, yx, yy, yz, fx, fy, fz, F, U) {
  const ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
  const hx = ca * fx + sa * xx, hy = ca * fy + sa * xy, hz = ca * fz + sa * xz;
  F[0] = ce * hx + se * yx; F[1] = ce * hy + se * yy; F[2] = ce * hz + se * yz;
  U[0] = ce * yx - se * hx; U[1] = ce * yy - se * hy; U[2] = ce * yz - se * hz;
}

/**
 * O referencial do PESCOÇO de P em R[0..8] = X (a direita: a linha dos ombros sem a parte de Y), Y (pescoço → cabeça), F (a
 * frente: Y × X) — o de sempre do desenho (render/esqueleto.js tronco). As juntas pelos índices do anim.js (pescoco 3, cabeca 4,
 * ombroE 5, ombroD 8).
 */
export function pescocoDe(P, R) {
  let yx = P[12] - P[9], yy = P[13] - P[10], yz = P[14] - P[11];
  let l = Math.sqrt(yx * yx + yy * yy + yz * yz) || 1e-9; yx /= l; yy /= l; yz /= l;
  let xx = P[24] - P[15], xy = P[25] - P[16], xz = P[26] - P[17];
  const d = xx * yx + xy * yy + xz * yz; xx -= d * yx; xy -= d * yy; xz -= d * yz;
  l = Math.sqrt(xx * xx + xy * xy + xz * xz) || 1e-9; xx /= l; xy /= l; xz /= l;
  R[0] = xx; R[1] = xy; R[2] = xz; R[3] = yx; R[4] = yy; R[5] = yz;
  R[6] = yy * xz - yz * xy; R[7] = yz * xx - yx * xz; R[8] = yx * xy - yy * xx;
  return R;
}
const _R = new Float64Array(9), _F = new Float64Array(3), _U = new Float64Array(3);
/**
 * Os ângulos da cabeça de P sobre o pescoço (o olhar da pose estendida) em o = [guinada, arfagem, rolagem] (rad) ou false sem os
 * pontos. A rolagem: o "cima" dos pontos em volta da frente, a partir do cima da guinada e da arfagem (cabecaEm).
 */
export function angulosCabeca(P, o) {
  if (!temCabeca(P)) return false;
  pescocoDe(P, _R);
  const c = 12, f = JX.cabecaFrente * 3, u = JX.cabecaCima * 3;
  let fx = P[f] - P[c], fy = P[f + 1] - P[c + 1], fz = P[f + 2] - P[c + 2];
  let l = Math.sqrt(fx * fx + fy * fy + fz * fz);
  if (!(l > 1e-6)) return false;
  fx /= l; fy /= l; fz /= l;
  const px = fx * _R[0] + fy * _R[1] + fz * _R[2], py = fx * _R[3] + fy * _R[4] + fz * _R[5], pf = fx * _R[6] + fy * _R[7] + fz * _R[8];
  const a = Math.atan2(px, pf), e = Math.atan2(py, Math.sqrt(px * px + pf * pf));
  cabecaEm(a, e, _R[0], _R[1], _R[2], _R[3], _R[4], _R[5], _R[6], _R[7], _R[8], _F, _U);
  let ux = P[u] - P[c], uy = P[u + 1] - P[c + 1], uz = P[u + 2] - P[c + 2];
  // (o cima dos pontos sem a parte da frente; a rolagem é o ângulo dele em volta de F a partir do U da conta)
  const d = ux * _F[0] + uy * _F[1] + uz * _F[2]; ux -= d * _F[0]; uy -= d * _F[1]; uz -= d * _F[2];
  const cx = _U[1] * uz - _U[2] * uy, cy = _U[2] * ux - _U[0] * uz, cz = _U[0] * uy - _U[1] * ux;
  o[0] = a; o[1] = e; o[2] = Math.atan2(cx * _F[0] + cy * _F[1] + cz * _F[2], _U[0] * ux + _U[1] * uy + _U[2] * uz);
  return true;
}
