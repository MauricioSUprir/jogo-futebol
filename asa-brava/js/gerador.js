// Um bloco do mundo (1,2 km): o relevo no nível de detalhe pedido e, de perto, tudo que nasce em cima dele. Puro.
import { MUNDO } from './config.js';
import { bruta, saida, altura, fbm, sorteioDe, arcosPerto } from './terreno.js';
import { cor, mescla, novaMalha, tri, corRocha, pinheiro, palmeira, arvore, cacto, casa, farol, arco, bolha } from './formas.js';

const B = MUNDO.bloco, AREIA = [cor('#ecd3a0'), cor('#e2a76a'), cor('#cfd6d8'), cor('#57504f')], BAIXO = [cor('#4c8f3d'), cor('#cf8248'), cor('#5f8a5a'), cor('#5b6a3a')], ALTO = [cor('#24572f'), cor('#a9502f'), cor('#f3f7fa'), cor('#5e5557')], LAVA = [2.6, .55, .08];
/** det = quadrados por lado (40, 20 ou 10). null = só mar. */
export function relevo(bi, bj, det) {
  const n = det + 1, H = new Float32Array(n * n), G = new Uint8Array(n * n), C = B / det, x0 = bi * B, z0 = bj * B; let max = -99;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = H[j * n + i] = bruta(x0 + i * C, z0 + j * C); G[j * n + i] = saida.bioma; if (h > max) max = h; }
  if (max < -6) return null;
  const m = novaMalha(), r = sorteioDe(bi, bj, 9), P = (i, j) => [i * C, H[j * n + i], j * C];
  const face = (a, b, c, g) => { const hi = Math.max(a[1], b[1], c[1]), y = (a[1] + b[1] + c[1]) / 3, inc = (hi - Math.min(a[1], b[1], c[1])) / C;
    let k = y < 9 ? AREIA[g] : inc > (g === 2 ? 1.25 : 1.05) ? corRocha(g) : mescla(BAIXO[g], ALTO[g], Math.min(1, Math.max(0, g === 2 ? (y - 70) / 60 + r() * .3 : y / 260 + r() * .3)));
    if (g === 3 && y > 60 && fbm((a[0] + x0) / 70, (a[2] + z0) / 70, 3) > .74) k = LAVA;
    tri(m, a, b, c, k, .9 + r() * .2); };
  for (let j = 0; j < det; j++) for (let i = 0; i < det; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1); if (Math.max(a[1], b[1], c[1], d[1]) < -8) continue; const g = G[j * n + i]; face(a, c, b, g); face(b, c, d, g); }
  // saia nas bordas: tapa a fresta entre blocos de detalhes diferentes
  const saia = (a, b) => { if (Math.max(a[1], b[1]) < 0) return; const f = C * .9, c = [a[0], a[1] - f, a[2]], d = [b[0], b[1] - f, b[2]], k = corRocha(G[0]); tri(m, a, b, c, k); tri(m, a, c, b, k); tri(m, b, d, c, k); tri(m, b, c, d, k); };
  for (let i = 0; i < det; i++) { saia(P(i, 0), P(i + 1, 0)); saia(P(i, det), P(i + 1, det)); saia(P(0, i), P(0, i + 1)); saia(P(det, i), P(det, i + 1)); }
  return m;
}
export function arcosDoBloco(bi, bj) { const x0 = bi * B, z0 = bj * B, m = novaMalha(); for (const a of arcosPerto(x0 + B / 2, z0 + B / 2)) if (a.x >= x0 && a.x < x0 + B && a.z >= z0 && a.z < z0 + B) arco(m, a, x0, z0, (x, y) => fbm(x, y, 2)); return m.pos.length ? m : null; }
export function objetos(bi, bj) {
  const r = sorteioDe(bi, bj, 77), m = novaMalha(), x0 = bi * B, z0 = bj * B; let farois = 0, n = 0;
  for (let k = 0; k < 420 && n < 170; k++) {
    const x = r() * B, z = r() * B, X = x0 + x, Z = z0 + z, h = altura(X, Z); if (h < 5) continue;
    bruta(X, Z); const g = saida.bioma, inc = Math.max(Math.abs(altura(X + 9, Z) - h), Math.abs(altura(X, Z + 9) - h)) / 9, p = [x, h, z], s = .75 + r() * .8;
    if (!farois && h < 22 && r() < .02) { farol(m, p, r); farois++; continue; }
    if (inc > .7) { if (r() < .25) { bolha(m, p, 3 + r() * 8, 3 + r() * 6, corRocha(g), r); n++; } continue; }
    const vila = g !== 3 && h > 9 && h < 60 && inc < .3 && fbm(X / 300 + 90, Z / 300, 2) > .6;
    if (vila) { casa(m, p, r); n++; continue; }
    if (fbm(X / 170, Z / 170 + 30, 2) < .4) continue;                             // clareiras
    n++;
    if (g === 1) r() < .55 ? cacto(m, p, s, r) : bolha(m, p, 2 + r() * 4, 2 + r() * 3, corRocha(1), r);
    else if (g === 2) pinheiro(m, p, s * 1.15, r, h > 60);
    else if (g === 3) r() < .4 ? pinheiro(m, p, s, r) : bolha(m, p, 2 + r() * 5, 2 + r() * 4, corRocha(3), r);
    else h < 20 ? palmeira(m, p, s, r) : arvore(m, p, s, r);
  }
  return m.pos.length ? m : null;
}
