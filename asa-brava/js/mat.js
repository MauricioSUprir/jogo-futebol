// Matemática mínima (sem three.js): vetores {x,y,z}, quatérnios {x,y,z,w} e sorteio com semente.
export const v = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const soma = (a, b, k = 1) => v(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k);
export const sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z);
export const vezes = (a, k) => v(a.x * k, a.y * k, a.z * k);
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const tam = a => Math.hypot(a.x, a.y, a.z);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const norm = a => { const t = tam(a) || 1; return v(a.x / t, a.y / t, a.z / t); };
export const mistura = (a, b, k) => v(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);
export const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
export const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const volta = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
export const angulo = (a, b) => Math.acos(lim(dot(a, b) / ((tam(a) * tam(b)) || 1), -1, 1));

// Orientação = guinada h (eixo Y) · arfagem p (eixo X) · rolagem r (eixo Z). A frente do avião é −Z.
export const frente = (h, p) => v(-Math.sin(h) * Math.cos(p), Math.sin(p), -Math.cos(h) * Math.cos(p));
export function quat(h, p, r) {
  const ch = Math.cos(h / 2), sh = Math.sin(h / 2), cp = Math.cos(p / 2), sp = Math.sin(p / 2), cr = Math.cos(r / 2), sr = Math.sin(r / 2);
  return { x: ch * sp * cr + sh * cp * sr, y: sh * cp * cr - ch * sp * sr, z: ch * cp * sr - sh * sp * cr, w: ch * cp * cr + sh * sp * sr };
}
export function girar(q, a) {
  const tx = 2 * (q.y * a.z - q.z * a.y), ty = 2 * (q.z * a.x - q.x * a.z), tz = 2 * (q.x * a.y - q.y * a.x);
  return v(a.x + q.w * tx + q.y * tz - q.z * ty, a.y + q.w * ty + q.z * tx - q.x * tz, a.z + q.w * tz + q.x * ty - q.y * tx);
}
export function sorteio(semente) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// tempo até um projétil de velocidade s, saindo de `de`, encontrar o alvo que anda em linha reta (null = não alcança)
export function interceptar(de, alvo, velAlvo, s) {
  const d = sub(alvo, de), a = dot(velAlvo, velAlvo) - s * s, b = 2 * dot(d, velAlvo), c = dot(d, d);
  const D = b * b - 4 * a * c;
  if (D < 0 || Math.abs(a) < 1e-6) return null;
  const t = (-b - Math.sqrt(D)) / (2 * a);
  return t > 0 ? t : null;
}
// distância do ponto c ao segmento a→b
export function distSegmento(a, b, c) {
  const ab = sub(b, a), t = lim(dot(sub(c, a), ab) / (dot(ab, ab) || 1), 0, 1);
  return dist(soma(a, ab, t), c);
}
