// A cidade à beira-mar: enseada em curva, calçadão, paredão de arranha-céus e morros nas pontas (inspirada em Balneário
// Camboriú; prédios fictícios). Coordenadas da orla: s = metros para dentro a partir da água, t = ângulo ao longo da praia. Puro.
import { suave, lim } from './mat.js';
export const CID = { x: 0, z: 2700, R: 1500, borda: .74, quadra: 92, rua: 100, coluna: .0533, fundo: 676, piso: 8 };
export function orla(x, z) { const dx = x - CID.x, dz = CID.z - z; return { s: Math.hypot(dx, dz) - CID.R, t: Math.atan2(dx, dz) }; }
export const naOrla = (s, t) => ({ x: CID.x + (CID.R + s) * Math.sin(t), z: CID.z - (CID.R + s) * Math.cos(t) });
/** Altura do terreno da cidade (null = longe dela). */
export function alturaCidade(x, z, fbm) {
  const { s, t } = orla(x, z), a = Math.abs(t); if (s < -420 || s > 2600 || a > 1.36) return null;
  const crista = 1 - Math.abs(2 * fbm(x / 340 + 9, z / 340 + 77, 5) - 1), larga = .55 + .8 * crista * crista;
  let h = s < 0 ? -45 * suave(0, -260, s) : s < 66 ? s * .068 : 4.5 + (CID.piso - 4.5) * suave(66, 96, s);
  h += 330 * larga * suave(720, 1250, s) * (1 - suave(1500, 2350, s));                                   // a serra atrás
  const ponta = suave(CID.borda + .01, .93, a) * (1 - suave(1.08, 1.3, a));
  if (ponta > 0) h = Math.max(h, -45 + (45 + 210 * larga) * ponta * suave(-360, 60, s) * (1 - suave(1000, 2000, s) * .5));     // os costões das pontas
  const m = (1 - suave(1.12, 1.34, a)) * (1 - suave(1950, 2550, s)); return -45 + (h + 45) * m;
}
/** Chão plano com ruas e prédios (nada nasce ali sozinho). */
export function urbano(x, z) { const { s, t } = orla(x, z); return s > -30 && s < CID.fundo + 14 && Math.abs(t) < CID.borda + .02; }
/** Prédios: { x, z, y, h, r (rumo), tipo (0–5 plantas procedurais, 6–8 modelos glTF), l (escala da planta), vidro 0–1, cor 0–1, n (semente) } */
export function predios(r) {
  const L = [], poe = (s, t, h, tipo, l, vidro, y = CID.piso, giro = 0) => { const p = naOrla(s, t), o = { ...p, y, h, r: -t + giro, tipo, l, vidro, cor: r(), n: r() * 100 }; L.push(o); return o; };
  const n = Math.floor(CID.borda / CID.coluna) - 1;
  for (let k = 0; k < 6; k++) for (let i = -n; i < n; i++) {
    const t = (i + .5) * CID.coluna, s = CID.rua + 46 + k * CID.quadra, m = 1 / (CID.R + s), meio = 1 - Math.abs(t) / CID.borda * .35;
    if (k === 3 && (i === 2 || i === -6)) continue;                                                     // praças
    if (k === 0 && (i === n - 1 || i === n - 2)) { poe(s, t, 281, 1, 1, 1); poe(s, t, 11, 5, 1, .6); continue; }      // as torres gêmeas
    const alto = k === 0 ? 105 + r() ** 1.4 * 150 : k === 1 ? 70 + r() ** 1.5 * 150 : Math.max(16, (120 - k * 15) * (.25 + r() ** 1.6)), q = k < 1 ? (r() < .55 ? 1 : 2) : k < 3 ? 2 : 3;
    poe(s, t, 7 + r() * 7, 5, 1, r() * .5);
    for (let c = 0; c < q; c++) { const u = q === 1 ? 0 : (c / (q - 1) - .5) * 46, tipo = r() * 5 | 0, l = (q === 3 ? .62 : q === 2 ? .74 : 1) * (.88 + r() * .2), H = alto * meio * (.75 + r() * .4); if (k > 1 && H < 46 && r() < .6) { poe(s + (r() - .5) * 18, t + u * m, 20 + r() * 9, 6 + (r() * 3 | 0), 1, 0, CID.piso, r() < .5 ? 0 : Math.PI); continue; } const o = poe(s + (r() - .5) * 18, t + u * m, H, tipo, l, r() < .3 ? .8 + r() * .2 : r() * .4, CID.piso, r() < .5 ? 0 : Math.PI / 2);
      if (H > 80) L.push({ ...o, y: CID.piso + H, h: 5 + r() * 9, l: l * .62, topo: true }); }
  }
  return L;
}
