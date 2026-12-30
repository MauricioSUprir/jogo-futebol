// Geometria procedural: cada forma escreve triângulos numa malha {pos, cor}. Nada vem de arquivo. Puro.
const linear = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
export const cor = h => { const n = parseInt(h.slice(1), 16); return [linear(n >> 16), linear((n >> 8) & 255), linear(n & 255)]; };
export const mescla = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const novaMalha = () => ({ pos: [], cor: [] });
export function tri(m, a, b, c, k, l = 1) { m.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) m.cor.push(k[0] * l, k[1] * l, k[2] * l); }
const quad = (m, a, b, c, d, k, l) => { tri(m, a, b, c, k, l); tri(m, a, c, d, k, l); };
/** Tubo por anéis [[centro, raio], ...] de n lados; corDe(i) pinta cada gomo. */
function tubo(m, aneis, n, corDe, giro = 0) {
  const P = aneis.map(([c, r]) => Array.from({ length: n }, (_, k) => { const a = giro - k / n * 6.2832; return [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r]; }));
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n; if (aneis[i + 1][1] < .01) tri(m, P[i][k], P[i][q], P[i + 1][k], corDe(i)); else quad(m, P[i][k], P[i][q], P[i + 1][q], P[i + 1][k], corDe(i)); }
}
const g = (1 + Math.sqrt(5)) / 2, IV = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(p => p.map(x => x / 1.902));
const IF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
/** Pedra ou copa: icosaedro amassado. */
export function bolha(m, [x, y, z], rx, ry, k, r, amassa = .35) { const V = IV.map(p => { const e = 1 - amassa / 2 + r() * amassa; return [x + p[0] * rx * e, y + p[1] * ry * e, z + p[2] * rx * e]; }); for (const f of IF) tri(m, V[f[0]], V[f[1]], V[f[2]], k, .88 + r() * .24); }

const TRONCO = cor('#6d4c33'), PINHO = cor('#235a3a'), PALMA = cor('#4f9a3c'), COPA = [cor('#2f7a35'), cor('#4c8f33'), cor('#c9772e')], CACTO = cor('#4c7d46'), NEVE = cor('#f3f7fa');
export function pinheiro(m, [x, y, z], s, r, neve) {
  tubo(m, [[[x, y - 2, z], .8 * s], [[x, y + 4 * s, z], .6 * s]], 4, () => TRONCO); const n = 2 + (r() * 3 | 0), k = mescla(PINHO, NEVE, neve ? .25 + r() * .5 : 0);
  for (let i = 0; i < n; i++) { const b = y + (2.5 + i * 3.6) * s; tubo(m, [[[x, b, z], (4.8 - i * .95) * s], [[x + r() - .5, b + 6.6 * s, z + r() - .5], 0]], 6, () => k.map(q => q * (.85 + .12 * i)), r() * 6); }
}
export function palmeira(m, [x, y, z], s, r) {
  const a = r() * 6.28, t = (2 + r() * 4) * s, H = (9 + r() * 5) * s, ca = Math.cos(a), sa = Math.sin(a), an = [];
  for (let i = 0; i < 4; i++) { const u = i / 3; an.push([[x + ca * t * u * u, y - 1 + H * u, z + sa * t * u * u], (.75 - .35 * u) * s]); } tubo(m, an, 4, () => TRONCO);
  const T = an[3][0], n = 6 + (r() * 3 | 0);
  for (let i = 0; i < n; i++) { const b = i / n * 6.28 + r() * .4, L = (4.5 + r() * 2) * s, c = Math.cos(b), q = Math.sin(b), w = .95 * s, meio = [T[0] + c * L * .55, T[1] + 1.3 * s, T[2] + q * L * .55], p = [T[0] + c * L, T[1] - 1.9 * s, T[2] + q * L], e = [meio[0] - q * w, meio[1] - .5 * s, meio[2] + c * w], d = [meio[0] + q * w, meio[1] - .5 * s, meio[2] - c * w];
    for (const [A, B, C, l] of [[T, e, meio, 1], [T, meio, d, .8], [e, p, meio, 1.05], [meio, p, d, .85]]) { tri(m, A, B, C, PALMA, l); tri(m, A, C, B, PALMA, l * .7); } }
}
export function arvore(m, [x, y, z], s, r) { tubo(m, [[[x, y - 2, z], .9 * s], [[x, y + 6 * s, z], .5 * s]], 4, () => TRONCO); const k = COPA[r() < .06 ? 2 : r() * 2 | 0], n = 1 + (r() * 2.4 | 0); for (let i = 0; i < n; i++) bolha(m, [x + (r() - .5) * 5 * s, y + (8 + r() * 3) * s, z + (r() - .5) * 5 * s], (4 + r() * 1.8) * s, (3.4 + r()) * s, k, r); }
export function cacto(m, [x, y, z], s, r) { const t = (a, b, H, e) => tubo(m, [[[a, H, b], e], [[a, H + 7 * s * (.6 + r() * .6), b], e * .9], [[a, H + 9 * s, b], 0]], 5, () => CACTO); t(x, z, y - 1, 1.1 * s); if (r() < .7) t(x + 2.6 * s, z, y + 2.5 * s, .7 * s); if (r() < .5) t(x - 2.4 * s, z, y + 3.5 * s, .7 * s); }
const PAREDE = ['#fff4e2', '#f7d9a8', '#e9a08a', '#a9d2d8', '#f3ead9', '#e6c15f'].map(cor), TELHA = ['#c4522f', '#a63d2b', '#3e6f86'].map(cor), VIDRO = cor('#2c4150');
export function casa(m, [x, y, z], r) {
  const a = r() * 6.28, c = Math.cos(a), s = Math.sin(a), L = 5 + r() * 4, W = 4 + r() * 2, A = r() < .3 ? 2 : 1, H = 5 * A + 1, k = PAREDE[r() * 6 | 0], t = TELHA[r() * 3 | 0], P = (u, h, w) => [x + u * c - w * s, y + h, z + u * s + w * c];
  const Q = [[-L, W], [L, W], [L, -W], [-L, -W]];
  for (let i = 0; i < 4; i++) { const [u, w] = Q[i], [e, f] = Q[(i + 1) % 4]; quad(m, P(u, -5, w), P(e, -5, f), P(e, H, f), P(u, H, w), k, .9 + i * .05);
    for (let h = 0; h < A; h++) for (const q of [.28, .72]) { const o = .1, X = v => u + (e - u) * v + Math.sign(w + f) * 0 + (i === 1 ? o : i === 3 ? -o : 0), Z = v => w + (f - w) * v + (i === 0 ? o : i === 2 ? -o : 0); quad(m, P(X(q - .09), 1.8 + h * 5, Z(q - .09)), P(X(q + .09), 1.8 + h * 5, Z(q + .09)), P(X(q + .09), 3.8 + h * 5, Z(q + .09)), P(X(q - .09), 3.8 + h * 5, Z(q - .09)), VIDRO); } }
  const b = 1, T = H + 3.4; quad(m, P(-L - b, H - .5, W + b), P(L + b, H - .5, W + b), P(L + b, T, 0), P(-L - b, T, 0), t); quad(m, P(L + b, H - .5, -W - b), P(-L - b, H - .5, -W - b), P(-L - b, T, 0), P(L + b, T, 0), t, .85);
  tri(m, P(L, H, W), P(L, H, -W), P(L, T, 0), k); tri(m, P(-L, H, -W), P(-L, H, W), P(-L, T, 0), k);
}
export function farol(m, [x, y, z], r) { const n = 6 + (r() * 3 | 0), H = 6, an = [], b = cor('#f7f5ef'), v = cor('#d8402c'), p = [x, y - 8, z]; an.push([p, 6]); for (let i = 0; i <= n; i++) an.push([[x, y + i * H, z], 5.4 - i * .3]); const T = y + n * H; tubo(m, an, 12, i => (i % 2 ? v : b)); tubo(m, [[[x, T, z], 4.6], [[x, T + 1, z], 4.6], [[x, T + 1, z], 2.2], [[x, T + 5, z], 2.2], [[x, T + 5, z], 3.2], [[x, T + 8.5, z], 0]], 12, i => (i === 2 ? [6, 4, 1.6] : i > 2 ? v : b)); }
const ROCHA = [cor('#8a7a70'), cor('#b5643c'), cor('#8d969e'), cor('#6b6164')];
export const corRocha = b => ROCHA[b];
/** Arco de pedra no mar: dá para passar por baixo. */
export function arco(m, a, x0, z0, ru) {
  const n = 18, L = 9, c = Math.cos(a.h), s = Math.sin(a.h), P = [];
  for (let i = 0; i <= n; i++) { const t = -.32 + i / n * (Math.PI + .64), an = []; for (let k = 0; k < L; k++) { const f = k / L * 6.2832, e = a.r * (.72 + .6 * ru(i * .45 + a.n, k * .7 + a.n)) * (1 + .5 * Math.abs(Math.cos(t))), R = a.R + Math.cos(f) * e, w = Math.sin(f) * e; an.push([a.x - x0 + Math.cos(t) * R * c - w * s, Math.sin(t) * R * 1.15, a.z - z0 + Math.cos(t) * R * s + w * c]); } P.push(an); }
  for (let i = 0; i < n; i++) for (let k = 0; k < L; k++) { const q = (k + 1) % L; quad(m, P[i][k], P[i][q], P[i + 1][q], P[i + 1][k], ROCHA[a.bioma], .85 + ((i * 7 + k * 5) % 9) * .035); }
}
