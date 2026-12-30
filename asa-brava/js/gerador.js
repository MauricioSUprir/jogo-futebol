// Um bloco do mundo (1,2 km): a malha do relevo no detalhe pedido e onde ficam os modelos em cima dele. Puro.
import { MUNDO } from './config.js';
import { bruta, saida, altura, biomaEm, fbm, sorteioDe, arcosPerto } from './terreno.js';
import { urbano } from './cidade.js';

const B = MUNDO.bloco;
const malha = () => ({ pos: [], nor: [], bio: [], idx: [] });
const vert = (m, x, y, z, nx, ny, nz, b) => { m.pos.push(x, y, z); m.nor.push(nx, ny, nz); for (let k = 0; k < 4; k++) m.bio.push(k === b ? 1 : 0); return m.pos.length / 3 - 1; };
/** det = quadrados por lado (40, 20 ou 10). null = só mar. */
export function relevo(bi, bj, det) {
  const n = det + 3, H = new Float32Array(n * n), G = new Uint8Array(n * n), C = B / det, x0 = bi * B, z0 = bj * B; let max = -99;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, h = H[k] = bruta(x0 + (i - 1) * C, z0 + (j - 1) * C); G[k] = saida.bioma; if (h > max) max = h; }   // uma volta a mais: a normal bate com a do vizinho
  if (max < -6) return null;
  const m = malha(), L = det + 1;
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const k = (j + 1) * n + i + 1, nx = H[k - 1] - H[k + 1], nz = H[k - n] - H[k + n], t = Math.hypot(nx, 2 * C, nz); vert(m, i * C, H[k], j * C, nx / t, 2 * C / t, nz / t, G[k]); }
  for (let j = 0; j < det; j++) for (let i = 0; i < det; i++) { const a = j * L + i, y = k => m.pos[k * 3 + 1]; if (Math.max(y(a), y(a + 1), y(a + L), y(a + L + 1)) < -8) continue; m.idx.push(a, a + L, a + 1, a + 1, a + L, a + L + 1); }
  // saia nas bordas: tapa a fresta entre blocos de detalhes diferentes
  const desce = k => { const q = k * 3; return vert(m, m.pos[q], m.pos[q + 1] - C * .9, m.pos[q + 2], m.nor[q], m.nor[q + 1], m.nor[q + 2], m.bio.indexOf(1, k * 4) - k * 4); };
  const borda = f => { let ant = null; for (let i = 0; i < L; i++) { const k = f(i), d = desce(k); if (ant && Math.max(m.pos[k * 3 + 1], m.pos[ant[0] * 3 + 1]) > 0) { const [a, c] = ant; m.idx.push(a, k, c, a, c, k, k, d, c, k, c, d); } ant = [k, d]; } };
  borda(i => i); borda(i => det * L + i); borda(i => i * L); borda(i => i * L + det);
  return m;
}
/** Arcos de pedra no mar: dá para passar por baixo. */
export function arcosDoBloco(bi, bj) {
  const x0 = bi * B, z0 = bj * B, m = malha();
  for (const a of arcosPerto(x0 + B / 2, z0 + B / 2)) {
    if (a.x < x0 || a.x >= x0 + B || a.z < z0 || a.z >= z0 + B) continue;
    const n = 40, L = 18, c = Math.cos(a.h), s = Math.sin(a.h), P = [];
    for (let i = 0; i <= n; i++) { const t = -.32 + i / n * (Math.PI + .64), an = []; for (let k = 0; k < L; k++) { const f = k / L * 6.2832, e = a.r * (.55 + .5 * fbm(i * .2 + a.n, 9 + Math.sin(f) * 1.3 + a.n, 3) + .5 * fbm(i * .22 + a.n + 30, Math.cos(f) * 1.3 + a.n, 3)) * (1 + .5 * Math.abs(Math.cos(t))), R = a.R + Math.cos(f) * e, w = Math.sin(f) * e; an.push([a.x - x0 + Math.cos(t) * R * c - w * s, Math.sin(t) * R * 1.15, a.z - z0 + Math.cos(t) * R * s + w * c]); } P.push(an); }
    const b0 = m.pos.length / 3;
    for (let i = 0; i <= n; i++) for (let k = 0; k < L; k++) { const p = P[i][k], u = P[Math.min(n, i + 1)][k], d = P[Math.max(0, i - 1)][k], q = P[i][(k + 1) % L], o = P[i][(k + L - 1) % L], A = [u[0] - d[0], u[1] - d[1], u[2] - d[2]], D = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], N = [D[1] * A[2] - D[2] * A[1], D[2] * A[0] - D[0] * A[2], D[0] * A[1] - D[1] * A[0]], t = Math.hypot(...N) || 1; vert(m, ...p, N[0] / t, N[1] / t, N[2] / t, a.bioma); }
    for (let i = 0; i < n; i++) for (let k = 0; k < L; k++) { const a0 = b0 + i * L + k, a1 = b0 + i * L + (k + 1) % L; m.idx.push(a0, a1, a1 + L, a0, a1 + L, a0 + L); }
  }
  return m.idx.length ? m : null;
}
/** Onde nasce cada modelo: { tipo: [x, y, z, rumo, altura em m, tom, ...] } */
export function objetos(bi, bj) {
  const r = sorteioDe(bi, bj, 77), o = {}, x0 = bi * B, z0 = bj * B, poe = (t, x, y, z, h) => (o[t] ??= []).push(x, y, z, r() * 6.2832, h, r()), casas = []; let farol = 0, barco = r() < .3 ? 0 : 1, n = 0;
  for (let k = 0; k < 1300 && n < 560; k++) {
    const x = r() * B, z = r() * B, X = x0 + x, Z = z0 + z, h = altura(X, Z);
    if (urbano(X, Z)) continue;
    if (h < 4) { if (!barco && h < -18) { poe('veleiro', x, -.9, z, 20 + r() * 6); barco = 1; } continue; }
    const g = biomaEm(X, Z), dx = altura(X + 7, Z) - h, dz = altura(X, Z + 7) - h, inc = Math.max(Math.abs(dx), Math.abs(dz)) / 7;
    if (!farol && h < 24 && inc < .6 && r() < .02) { poe('farol', x, h - 1.5, z, 30 + r() * 8); farol = 1; casas.push([x, z]); continue; }
    if (inc > .7) { if (r() < .12) { poe('pedra', x, h - 2, z, 4 + r() ** 3 * 16); n++; } continue; }
    if (g !== 3 && h > 8 && h < 65 && inc < .32 && fbm(X / 300 + 90, Z / 300, 2) > .6) {
      if (casas.every(([a, b]) => Math.hypot(a - x, b - z) > 21) && r() < .6) { casas.push([x, z]); poe((g === 1) === (r() < .8) ? 'casa2' : 'casa1', x, h - Math.max(Math.abs(dx), Math.abs(dz)) - .3, z, 9 + r() * 2.5); n++; } else if (r() < .75) continue;
    }
    if (casas.some(([a, b]) => Math.hypot(a - x, b - z) < 12)) continue;
    const mata = fbm(X / 170, Z / 170 + 30, 2); if (mata < .4 || (g === 1 && r() < .8) || (g === 3 && r() < .6)) continue;    // clareiras
    n++;
    if (r() < .03 || (g === 1 && r() < .45) || (g === 3 && r() < .5)) poe('pedra', x, h - 1, z, 2 + r() ** 2 * 7);
    else if (g === 1) poe('cacto', x, h - .3, z, 5 + r() * 5);
    else if (g === 2) poe(h > 65 + r() * 40 ? 'nevada' : 'abeto', x, h - .5, z, 13 + r() * 12);
    else if (g === 3) poe('abeto', x, h - .5, z, 9 + r() * 7);
    else if (h < 14 + r() * 12) poe('palmeira', x, h - .4, z, 11 + r() * 8);
    else poe(r() < .6 ? 'jacaranda' : 'copa', x, h - .5, z, 11 + r() * 9);
  }
  return o;
}
