// Mundo infinito: cada célula de 2,7 km sorteia as próprias ilhas pela semente. Mesma semente = mesmo mundo. Puro.
import { MUNDO } from './config.js';
import { sorteio, suave, lim } from './mat.js';
import { alturaCidade } from './cidade.js';

let semente = 1; const tab = new Float32Array(65536), celulas = new Map();
export function semear(s) { semente = s >>> 0; celulas.clear(); memoria.clear(); const r = sorteio(semente ^ 0x5bd1); for (let i = 0; i < tab.length; i++) tab[i] = r(); }
export const sorteioDe = (i, j, sal = 0) => sorteio(Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(semente + sal, 83492791));
function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
  const a = xi & 255, b = (xi + 1) & 255, c = (yi & 255) << 8, d = ((yi + 1) & 255) << 8;
  return (tab[c | a] * (1 - u) + tab[c | b] * u) * (1 - w) + (tab[d | a] * (1 - u) + tab[d | b] * u) * w;
}
export function fbm(x, y, n = 4) { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * ruido(x, y); t += a; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; a *= 0.5; } return s / t; }

// biomas: 0 tropical, 1 deserto vermelho, 2 nevado, 3 vulcânico
function celula(i, j) {
  const k = i + ',' + j; let c = celulas.get(k); if (c) return c;
  if (celulas.size > 4000) celulas.clear();
  const r = sorteioDe(i, j), L = MUNDO.celula, cx = (i + .5) * L, cz = (j + .5) * L, q = fbm(i * .23 + 40, j * .23 + 7, 2), bioma = q < .38 ? 1 : q < .56 ? 0 : q < .66 ? 3 : 2;
  c = { ilhas: [], arcos: [] };
  const livre = (x, z, R) => Math.hypot(x - MUNDO.x0, z - MUNDO.z0) > R * 1.3 + 600 && Math.hypot(x, z - 800) > R * 1.7 + 2700;   // longe da partida e da cidade
  const poe = (x, z, R, H, tipo) => { if (livre(x, z, R)) c.ilhas.push({ x, z, R, H, tipo, bioma, n: r() * 200 }); }, s = f => (r() - .5) * L * f;
  const sorte = r();
  if (sorte < .62) { const R = 550 + r() * 900; poe(cx + s(.35), cz + s(.35), R, R * (.2 + r() * .28) * (bioma === 2 ? 1.5 : 1), bioma === 3 ? 'v' : 'm'); }
  else if (sorte < .8) for (let k = 0; k < 3; k++) poe(cx + s(.8), cz + s(.8), 230 + r() * 260, 30 + r() * 50, 'b');
  if (r() < .5) { const x = cx + s(.8), z = cz + s(.8), n = 2 + r() * 4; for (let k = 0; k < n; k++) poe(x + s(.2), z + s(.2), 110 + r() * 80, 170 + r() * 220, 'a'); }
  if (r() < .3) { const x = cx + s(.9), z = cz + s(.9), R = 75 + r() * 55; if (livre(x, z, 200)) c.arcos.push({ x, z, R, r: R * .24, h: r() * Math.PI, bioma, n: r() * 99 }); }
  celulas.set(k, c); return c;
}
const perto = (x, z, f) => { const i = Math.floor(x / MUNDO.celula), j = Math.floor(z / MUNDO.celula); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) f(celula(i + a, j + b)); };
export function arcosPerto(x, z) { const o = []; perto(x, z, c => o.push(...c.arcos)); return o; }

export const saida = { bioma: 0 };   // o bioma do último ponto calculado
export function bruta(x, z) {
  let h = alturaCidade(x, z, fbm) ?? -45; saida.bioma = 0;
  const L = MUNDO.celula, i = Math.floor(x / L), j = Math.floor(z / L);
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of celula(i + a, j + b).ilhas) {
    const d0 = Math.hypot(x - o.x, z - o.z), R = o.R; if (d0 > R * 1.7) continue;
    let e;
    if (o.tipo === 'a') e = -45 + (o.H + 45) * (1 - suave(.42, 1.12, d0 / (R * (.85 + .35 * fbm(x / 90, z / 90, 2))))) * (.93 + .14 * fbm(x / 45, z / 45, 2));
    else {
      const d = d0 / (R * (.62 + .75 * fbm(x / 520 + o.n, z / 520, 4))), crista = 1 - Math.abs(2 * fbm(x / 330 + 40, z / 330 + o.n, 5) - 1);
      let al = Math.pow(1 - lim(d, 0, 1), o.tipo === 'b' ? .9 : 1.15) * (o.tipo === 'b' ? .8 : .5 + .95 * crista * crista) * o.H;
      if (o.bioma === 1 && o.tipo !== 'b') { const p = al / 55, n = Math.floor(p); al = (n + suave(.55, 1, p - n)) * 55; }   // mesas em degraus
      e = -45 + 53 * (1 - suave(.72, 1.18, d)) + al;
      if (o.tipo === 'v') e -= suave(R * .2, R * .08, d0) * o.H * .35;
    }
    if (e > h) { h = e; saida.bioma = o.bioma; }
  }
  return h;
}
const memoria = new Map(), C = MUNDO.passo;
function ponto(i, j) { const k = i + ',' + j; let o = memoria.get(k); if (!o) { if (memoria.size > 20000) memoria.clear(); const h = bruta(i * C, j * C); memoria.set(k, o = { h, b: saida.bioma }); } return o; }
const no = (i, j) => ponto(i, j).h;
export const biomaEm = (x, z) => ponto(Math.round(x / C), Math.round(z / C)).b;
/** Altura do chão no mesmo par de triângulos do desenho de perto. */
export function altura(x, z) {
  const u = x / C, w = z / C, i = Math.floor(u), j = Math.floor(w), fx = u - i, fz = w - j, b = no(i + 1, j), c = no(i, j + 1);
  if (fx + fz < 1) { const a = no(i, j); return a + (b - a) * fx + (c - a) * fz; }
  const d = no(i + 1, j + 1); return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
semear(1);
