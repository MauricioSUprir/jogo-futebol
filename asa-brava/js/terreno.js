// O arquipélago: altura do chão por uma grade fixa (a mesma na física e no desenho). Puro.
import { MUNDO } from './config.js';
import { sorteio, suave, lim } from './mat.js';

const T = 256, tab = new Float32Array(T * T);
{ const r = sorteio(77); for (let i = 0; i < tab.length; i++) tab[i] = r(); }
function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy), g = (a, b) => tab[((b & 255) << 8) | (a & 255)];
  return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - w) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * w;
}
export function fbm(x, y, n = 4) { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * ruido(x, y); t += a; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; a *= 0.5; } return s / t; }

// [x, z, raio, altura, tipo] — m = montanha, a = agulha de granito, b = ilha baixa, v = vulcão
export const ILHAS = [
  [-300, -600, 1500, 620, 'v'], [2300, 500, 1000, 380, 'm'], [-2700, 900, 1150, 430, 'm'], [1500, -2800, 1050, 480, 'm'],
  [-2200, -2500, 900, 330, 'm'], [3700, -1400, 700, 210, 'm'], [-4300, -900, 650, 240, 'm'], [600, 2100, 520, 60, 'b'],
  [-1100, 2700, 480, 50, 'b'], [3300, 2700, 620, 90, 'b'], [-3600, 3000, 560, 70, 'b'], [0, -4300, 700, 160, 'm'],
  [1250, 1150, 170, 330, 'a'], [1010, 1390, 130, 240, 'a'], [1460, 1500, 145, 285, 'a'], [-1500, 1500, 165, 340, 'a'],
  [-1230, 1290, 120, 220, 'a'], [2600, -1000, 150, 300, 'a'], [2850, -1240, 125, 230, 'a'], [-1500, -2000 - 700, 150, 310, 'a'],
  [-3300, -1500, 140, 270, 'a'], [300, -3100, 150, 290, 'a'], [-250, 1650, 135, 250, 'a'],
];
function bruta(x, z) {
  let h = -45;
  for (const [ix, iz, R, H, tipo] of ILHAS) {
    const dx = x - ix, dz = z - iz, d0 = Math.hypot(dx, dz);
    if (d0 > R * 1.7) continue;
    let e;
    if (tipo === 'a') {
      const d = d0 / (R * (0.85 + 0.35 * fbm(x / 90, z / 90, 2)));
      e = -45 + (H + 45) * (1 - suave(0.42, 1.12, d)) * (0.93 + 0.14 * fbm(x / 45, z / 45, 2));
    } else {
      const d = d0 / (R * (0.62 + 0.75 * fbm(x / 520 + ix, z / 520, 4)));
      const base = 1 - suave(0.72, 1.18, d);                       // a praia e o fundo
      const crista = 1 - Math.abs(2 * fbm(x / 330 + 40, z / 330 + iz, 5) - 1);
      const alto = Math.pow(1 - lim(d, 0, 1), tipo === 'b' ? 0.9 : 1.15);
      e = -45 + 53 * base + H * alto * (tipo === 'b' ? 0.8 : 0.5 + 0.95 * crista * crista);
      if (tipo === 'v') { const c = suave(260, 120, d0); e -= c * 170; }   // a cratera
    }
    if (e > h) h = e;
  }
  return h;
}
const N = MUNDO.n, L = MUNDO.tam, C = L / N;
export const grade = new Float32Array((N + 1) * (N + 1));
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) grade[j * (N + 1) + i] = bruta(i * C - L / 2, j * C - L / 2);

/** Altura do chão (fundo do mar é negativo), no mesmo par de triângulos do desenho. */
export function altura(x, z) {
  const u = (x + L / 2) / C, w = (z + L / 2) / C, i = Math.floor(u), j = Math.floor(w);
  if (i < 0 || j < 0 || i >= N || j >= N) return -45;
  const fx = u - i, fz = w - j, k = j * (N + 1) + i, a = grade[k], b = grade[k + 1], c = grade[k + N + 1], d = grade[k + N + 2];
  return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
