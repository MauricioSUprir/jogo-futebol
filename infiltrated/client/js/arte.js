// Personagens: humanoides de cabeça grande desenhados por traço. (0,0) = pés; altura ~1,6 unidade.
import { CORES, PELES } from '/shared/config.js';
export const CABELOS = ['#2a1b14', '#5a3420', '#a5642c', '#e0b04a', '#c4452a', '#8d8f98', '#ece7dc', '#3f6bd6'];
const tom = (h, f) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)); return `rgb(${c})`; };
const memo = new Map(); export const mix = (h, f) => { const k = h + f; let v = memo.get(k); if (!v) memo.set(k, (v = tom(h, f))); return v; };
const NEUTRO = { cor: null, pele: 0, corCabelo: 0, cabelo: 0, chapeu: 0, rosto: 0, roupa: 0, mochila: 0, calcado: 0 };
const TR = '#15161c';

// o: {fase, andando, dir, fantasma, caido, neutro, gesto, some (0..1), triste}
export function personagem(c, v, o = {}) {
  const neutro = o.neutro || !v; if (neutro) v = NEUTRO;
  const cor = neutro ? '#5d626e' : CORES[v.cor], pele = neutro ? '#7b808c' : PELES[v.pele], cab = CABELOS[v.corCabelo % 8];
  const f = o.fase || 0, an = o.andando, bal = an ? Math.sin(f * 2) * 0.035 : Math.sin(f * 0.35) * 0.012, p1 = an ? Math.sin(f) : 0;
  c.save(); c.scale(o.dir < 0 ? -1 : 1, 1); c.lineWidth = 0.05; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = TR;
  if (!o.fantasma && !o.semSombra) { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 0, 0.34, 0.11, 0, 0, 7); c.fill(); }
  if (o.fantasma) { c.globalAlpha *= 0.55; c.translate(0, -0.18 + Math.sin(f * 0.4) * 0.06); }
  c.translate(0, -bal);
  const calca = mix(cor, -0.45);
  // mochila, atrás do corpo
  if (v.mochila) { c.fillStyle = [null, mix(cor, -0.25), '#6b4a2e', '#2f3a55', '#d6a21f'][v.mochila]; cx(c, -0.42, -0.92, 0.26, 0.5, 0.09); if (v.mochila === 3) { c.fillStyle = '#7fd4ff'; c.fillRect(-0.38, -0.78, 0.09, 0.06); } if (v.mochila === 4) { c.beginPath(); c.arc(-0.3, -1.0, 0.07, 0, 7); c.fill(); c.stroke(); } }
  if (!o.fantasma) for (const l of [-1, 1]) { // pernas
    const g = p1 * l, x = 0.11 * l + g * 0.13, y = Math.max(0, -Math.cos(f + (l > 0 ? 0 : Math.PI))) * (an ? 0.09 : 0);
    c.strokeStyle = TR; c.lineWidth = 0.21; ln(c, 0.1 * l, -0.42, x, -0.1 - y); c.strokeStyle = l < 0 ? mix(cor, -0.55) : calca; c.lineWidth = 0.14; ln(c, 0.1 * l, -0.42, x, -0.1 - y);
    c.lineWidth = 0.05; c.strokeStyle = TR; c.fillStyle = ['#23252e', '#f1f1f1', '#c23b3b', '#7a4f2b'][v.calcado]; c.beginPath(); c.ellipse(x + 0.045, -0.055 - y, 0.13, 0.075, 0, 0, 7); c.fill(); c.stroke();
  }
  const braco = (l, frente) => { let a = an ? -p1 * l * 0.7 : 0.12 * l; if (o.gesto === 'trabalha' && frente) a = -1.5 + Math.sin(f * 1.5) * 0.25; if (o.gesto === 'comemora') a = (l > 0 ? -2.6 : 2.6) + Math.sin(f) * 0.25; const x = 0.25 * l, y = -0.8, ex = x + Math.sin(-a) * 0.33, ey = y + Math.cos(a) * 0.33; c.strokeStyle = TR; c.lineWidth = 0.19; ln(c, x, y, ex, ey); c.strokeStyle = frente ? cor : mix(cor, -0.25); c.lineWidth = 0.12; ln(c, x, y, ex, ey); c.lineWidth = 0.04; c.strokeStyle = TR; c.fillStyle = pele; c.beginPath(); c.arc(ex, ey, 0.075, 0, 7); c.fill(); c.stroke(); };
  braco(-1, false);
  // tronco
  c.lineWidth = 0.05; c.strokeStyle = TR; c.fillStyle = cor; c.beginPath(); if (o.fantasma) { c.moveTo(-0.26, -0.9); c.quadraticCurveTo(-0.34, -0.3, -0.2, -0.12); c.quadraticCurveTo(-0.08, -0.26, 0, -0.1); c.quadraticCurveTo(0.1, -0.26, 0.22, -0.12); c.quadraticCurveTo(0.34, -0.3, 0.26, -0.9); } else rr(c, -0.27, -0.93, 0.54, 0.56, 0.15); c.closePath(); c.fill(); c.stroke();
  if (!neutro) { c.save(); c.clip(); roupa(c, v.roupa, cor); c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(-0.3, -1, 0.14, 0.7); c.restore(); }
  braco(1, true);
  // cabeça
  c.save(); c.translate(0.03, -1.22); c.rotate(an ? Math.sin(f) * 0.03 : 0); c.lineWidth = 0.05; c.strokeStyle = TR;
  if (v.cabelo === 3 || v.cabelo === 7) { c.fillStyle = mix(cab, -0.2); if (v.cabelo === 3) { c.beginPath(); rr(c, -0.39, -0.2, 0.62, 0.62, 0.2); c.fill(); c.stroke(); } else { c.beginPath(); c.ellipse(-0.42, 0.1, 0.13, 0.27, 0.35, 0, 7); c.fill(); c.stroke(); } }
  c.fillStyle = pele; c.beginPath(); c.ellipse(0, 0, 0.36, 0.34, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.arc(-0.17, 0.05, 0.065, 0, 7); c.fill(); c.lineWidth = 0.03; c.stroke();
  // olhos e boca
  const pisca = Math.sin(f * 0.21 + (v.cor || 0)) > 0.985; c.fillStyle = TR;
  if (o.caido) { c.lineWidth = 0.045; for (const x of [0.06, 0.25]) { ln(c, x - 0.045, -0.045, x + 0.045, 0.045); ln(c, x + 0.045, -0.045, x - 0.045, 0.045); } } else for (const x of [0.07, 0.25]) { c.beginPath(); c.ellipse(x, 0, 0.042, pisca ? 0.01 : 0.066, 0, 0, 7); c.fill(); if (!pisca) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 0.013, -0.025, 0.015, 0, 7); c.fill(); c.fillStyle = TR; } }
  c.lineWidth = 0.032; c.beginPath(); if (o.gesto === 'comemora') { c.arc(0.16, 0.12, 0.07, 0, Math.PI); c.fillStyle = '#7a1c28'; c.fill(); } else c.arc(0.16, o.caido || o.triste ? 0.2 : 0.1, 0.055, o.caido || o.triste ? Math.PI * 1.15 : 0.35, o.caido || o.triste ? Math.PI * 1.85 : 2.6); c.stroke();
  if (!neutro) { rosto(c, v.rosto, cab); cabelo(c, v.cabelo, cab); chapeu(c, v.chapeu, cor, cab); }
  c.restore(); c.restore();
}
function ln(c, a, b, x, y) { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); }
function rr(c, x, y, w, h, r) { c.roundRect(x, y, w, h, r); }
function cx(c, x, y, w, h, r) { c.beginPath(); rr(c, x, y, w, h, r); c.fill(); c.stroke(); }
function roupa(c, n, cor) {
  const e = mix(cor, -0.3), cl = mix(cor, 0.55);
  if (n === 1) { c.fillStyle = '#35507d'; c.fillRect(-0.3, -0.68, 0.6, 0.4); c.fillRect(-0.17, -0.95, 0.07, 0.3); c.fillRect(0.1, -0.95, 0.07, 0.3); c.fillStyle = '#f3c54b'; c.fillRect(-0.16, -0.7, 0.05, 0.05); c.fillRect(0.11, -0.7, 0.05, 0.05); }
  if (n === 2) { c.fillStyle = cl; for (let i = 0; i < 3; i++) c.fillRect(-0.3, -0.84 + i * 0.15, 0.6, 0.065); }
  if (n === 3) { c.fillStyle = '#f4f1ea'; c.fillRect(-0.02, -0.95, 0.14, 0.6); c.strokeStyle = e; c.lineWidth = 0.035; ln(c, -0.02, -0.93, -0.02, -0.36); ln(c, 0.12, -0.93, 0.12, -0.36); }
  if (n === 4) { c.fillStyle = e; c.beginPath(); c.arc(0.05, -0.95, 0.17, 0, Math.PI); c.fill(); rr2(c, -0.1, -0.6, 0.32, 0.17, 0.05, e); c.strokeStyle = '#fff'; c.lineWidth = 0.025; ln(c, 0, -0.85, 0, -0.68); ln(c, 0.1, -0.85, 0.1, -0.7); }
  if (n === 5) { c.fillStyle = '#f7f7f7'; c.beginPath(); c.moveTo(-0.08, -0.95); c.lineTo(0.05, -0.7); c.lineTo(0.18, -0.95); c.fill(); c.fillStyle = '#d90429'; c.beginPath(); c.moveTo(0.02, -0.88); c.lineTo(0.09, -0.88); c.lineTo(0.12, -0.56); c.lineTo(0.05, -0.48); c.lineTo(0, -0.56); c.fill(); }
}
function rr2(c, x, y, w, h, r, f) { c.fillStyle = f; c.beginPath(); rr(c, x, y, w, h, r); c.fill(); }
function rosto(c, n, cab) {
  c.strokeStyle = TR; c.lineWidth = 0.035;
  if (n === 1) for (const x of [0.06, 0.26]) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x, 0, 0.095, 0, 7); c.fill(); c.stroke(); }
  if (n === 2) { c.fillStyle = '#111'; c.beginPath(); rr(c, -0.04, -0.07, 0.17, 0.13, 0.04); rr(c, 0.17, -0.07, 0.17, 0.13, 0.04); c.fill(); ln(c, -0.3, -0.03, 0.3, -0.03); c.strokeStyle = '#6fd3ff'; c.lineWidth = 0.02; ln(c, 0, -0.04, 0.05, -0.01); ln(c, 0.21, -0.04, 0.26, -0.01); }
  if (n === 3) { c.fillStyle = '#e9eef2'; c.beginPath(); c.moveTo(-0.02, 0.07); c.quadraticCurveTo(0.17, 0.02, 0.35, 0.07); c.quadraticCurveTo(0.33, 0.27, 0.17, 0.29); c.quadraticCurveTo(0, 0.27, -0.02, 0.07); c.fill(); c.stroke(); ln(c, -0.02, 0.1, -0.17, 0.05); }
  if (n === 4) { c.fillStyle = cab; c.beginPath(); c.moveTo(-0.16, 0.1); c.quadraticCurveTo(-0.1, 0.42, 0.14, 0.42); c.quadraticCurveTo(0.35, 0.36, 0.34, 0.08); c.quadraticCurveTo(0.24, 0.12, 0.2, 0.09); c.quadraticCurveTo(0.05, 0.05, -0.02, 0.16); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#7a2b33'; c.beginPath(); c.ellipse(0.17, 0.2, 0.05, 0.022, 0, 0, 7); c.fill(); }
  if (n === 5) { c.fillStyle = 'rgba(150,70,40,.6)'; for (const [x, y] of [[0, 0.1], [0.05, 0.13], [0.27, 0.11], [0.31, 0.09], [0.04, 0.08]]) { c.beginPath(); c.arc(x, y, 0.013, 0, 7); c.fill(); } }
  if (n === 6) { c.fillStyle = '#7ff0ff'; c.globalAlpha *= 0.8; c.beginPath(); rr(c, -0.08, -0.1, 0.45, 0.17, 0.08); c.fill(); c.globalAlpha /= 0.8; c.stroke(); }
}
function cabelo(c, n, cor) {
  if (!n) return; c.fillStyle = cor; c.strokeStyle = TR; c.lineWidth = 0.045; c.beginPath();
  if (n === 1 || n === 7) { c.moveTo(-0.36, 0.05); c.quadraticCurveTo(-0.44, -0.38, 0.02, -0.39); c.quadraticCurveTo(0.4, -0.38, 0.35, -0.1); c.quadraticCurveTo(0.14, -0.2, -0.05, -0.14); c.quadraticCurveTo(-0.16, -0.08, -0.22, 0.05); }
  if (n === 2) { c.moveTo(-0.37, 0.05); for (const [x, y] of [[-0.5, -0.12], [-0.34, -0.2], [-0.4, -0.44], [-0.17, -0.34], [-0.08, -0.55], [0.06, -0.36], [0.24, -0.5], [0.26, -0.29], [0.42, -0.26], [0.32, -0.1], [0.1, -0.17], [-0.08, -0.12], [-0.22, 0.02]]) c.lineTo(x, y); }
  if (n === 3) { c.moveTo(-0.38, 0.25); c.quadraticCurveTo(-0.46, -0.4, 0.02, -0.4); c.quadraticCurveTo(0.42, -0.38, 0.36, -0.04); c.quadraticCurveTo(0.2, -0.12, 0.08, -0.24); c.quadraticCurveTo(-0.05, -0.08, -0.2, 0); c.lineTo(-0.2, 0.25); }
  if (n === 4) { c.arc(-0.12, -0.44, 0.15, 0, 7); c.moveTo(-0.36, 0.04); c.quadraticCurveTo(-0.42, -0.37, 0.02, -0.38); c.quadraticCurveTo(0.38, -0.36, 0.34, -0.12); c.quadraticCurveTo(0.05, -0.24, -0.22, 0.04); }
  if (n === 5) { for (const [x, y, r] of [[-0.33, -0.02, 0.13], [-0.36, -0.2, 0.14], [-0.22, -0.34, 0.15], [-0.02, -0.4, 0.15], [0.18, -0.35, 0.14], [0.31, -0.21, 0.11]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); c.stroke(); c.beginPath(); c.ellipse(-0.05, -0.24, 0.27, 0.12, 0, 0, 7); c.fill(); return; }
  if (n === 6) { c.moveTo(-0.38, -0.02); c.quadraticCurveTo(-0.5, -0.35, -0.28, -0.52); c.quadraticCurveTo(0, -0.72, 0.24, -0.42); c.quadraticCurveTo(0.24, -0.3, 0.2, -0.28); c.quadraticCurveTo(-0.1, -0.42, -0.28, -0.1); }
  c.closePath(); c.fill(); c.stroke();
}
function chapeu(c, n, cor) {
  if (!n) return; const e = mix(cor, -0.35); c.strokeStyle = TR; c.lineWidth = 0.045;
  if (n === 1) { c.fillStyle = e; c.beginPath(); c.moveTo(-0.38, -0.12); c.quadraticCurveTo(-0.36, -0.5, 0.02, -0.48); c.quadraticCurveTo(0.35, -0.46, 0.35, -0.16); c.closePath(); c.fill(); c.stroke(); c.beginPath(); rr(c, 0.12, -0.2, 0.42, 0.075, 0.04); c.fill(); c.stroke(); }
  if (n === 2) { c.fillStyle = e; c.beginPath(); c.moveTo(-0.38, -0.12); c.quadraticCurveTo(-0.36, -0.56, 0, -0.55); c.quadraticCurveTo(0.36, -0.54, 0.36, -0.12); c.closePath(); c.fill(); c.stroke(); c.fillStyle = mix(cor, 0.4); cx(c, -0.4, -0.22, 0.78, 0.13, 0.06); c.beginPath(); c.arc(0, -0.58, 0.09, 0, 7); c.fill(); c.stroke(); }
  if (n === 3) { c.lineWidth = 0.08; c.strokeStyle = '#20232c'; c.beginPath(); c.arc(-0.02, 0, 0.4, Math.PI, 0); c.stroke(); c.lineWidth = 0.045; c.strokeStyle = TR; c.fillStyle = '#d90429'; cx(c, -0.28, -0.1, 0.17, 0.25, 0.07); }
  if (n === 4) { c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(-0.3, -0.24); for (const [x, y] of [[-0.36, -0.58], [-0.16, -0.42], [0.01, -0.66], [0.17, -0.42], [0.37, -0.58], [0.31, -0.24]]) c.lineTo(x, y); c.closePath(); c.fill(); c.stroke(); }
  if (n === 5) { c.fillStyle = '#1b1c24'; cx(c, -0.26, -0.8, 0.52, 0.52, 0.05); cx(c, -0.44, -0.32, 0.88, 0.09, 0.04); c.fillStyle = '#d90429'; c.fillRect(-0.24, -0.43, 0.48, 0.09); }
  if (n === 6) { c.fillStyle = '#f2b41f'; c.beginPath(); c.moveTo(-0.4, -0.15); c.quadraticCurveTo(-0.38, -0.56, 0, -0.56); c.quadraticCurveTo(0.38, -0.56, 0.4, -0.15); c.closePath(); c.fill(); c.stroke(); cx(c, -0.44, -0.2, 0.96, 0.08, 0.04); ln(c, 0, -0.55, 0, -0.22); }
  if (n === 7) { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; c.fillStyle = '#ff8fc4'; c.beginPath(); c.arc(-0.2 + Math.cos(a) * 0.1, -0.38 + Math.sin(a) * 0.1, 0.08, 0, 7); c.fill(); c.lineWidth = 0.025; c.stroke(); } c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(-0.2, -0.38, 0.065, 0, 7); c.fill(); }
  if (n === 8) { ln(c, -0.05, -0.36, -0.1, -0.7); c.fillStyle = '#4be3a1'; c.beginPath(); c.arc(-0.1, -0.74, 0.085, 0, 7); c.fill(); c.stroke(); }
}
// Marcador de eliminação: boneco caído e apagado, com um sinal luminoso (nada de sangue).
export function marcador(c, v, some, t) {
  c.save(); c.globalAlpha *= 0.25 + 0.75 * some; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0.1, 0.02, 0.75, 0.2, 0, 0, 7); c.fill();
  c.save(); c.translate(-0.62, -0.12); c.rotate(Math.PI / 2 - 0.08); c.scale(0.92, 0.92); personagem(c, v, { caido: true, semSombra: true }); c.restore();
  const p = 0.5 + 0.5 * Math.sin(t * 4); c.strokeStyle = `rgba(217,4,41,${0.35 + 0.5 * p})`; c.lineWidth = 0.05; c.beginPath(); c.ellipse(0.1, 0.02, 0.85 + p * 0.1, 0.26 + p * 0.03, 0, 0, 7); c.stroke(); c.restore();
}
// Retrato num canvas de interface.
export function retrato(cv, v, o = {}) {
  const d = Math.min(2, devicePixelRatio || 1), w = o.w || cv.clientWidth || 48, h = o.h || cv.clientHeight || w; if (cv.width !== Math.round(w * d)) { cv.width = w * d; cv.height = h * d; } if (cv.style) { cv.style.width = w + 'px'; cv.style.height = h + 'px'; } const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
  const s = o.inteiro ? h / 2.15 : w / 1.02; c.translate(w / 2, o.inteiro ? h * 0.94 : h / 2 + 1.26 * s); c.scale(s, s); personagem(c, v, { dir: 1, semSombra: !o.inteiro, ...o });
}
