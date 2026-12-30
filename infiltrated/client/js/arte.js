// Personagens da identidade oficial: cabeça grande, capuz, óculos de proteção, fones, jaqueta e tênis robusto. (0,0) = pés; ~1,65 de altura.
import { CORES, PELES } from '/shared/config.js';
export const CABELOS = ['#16161c', '#3b2418', '#7a4524', '#d9a441', '#d9541e', '#7d808b', '#e9e6df', '#5b2f8f'];
const tom = (h, f) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)); return `rgb(${c})`; };
const memo = new Map(); export const mix = (h, f) => { const k = h + f; let v = memo.get(k); if (!v) memo.set(k, (v = tom(h, f))); return v; };
const NEUTRO = { cor: null, pele: 0, corCabelo: 0, cabelo: 0, chapeu: 0, rosto: 0, roupa: 0, mochila: 0, calcado: 1 };
const TR = '#0b0b10', PRETO = '#1d1f27';
const ps = new Map(); const P = (d) => { let p = ps.get(d); if (!p) ps.set(d, (p = new Path2D(d))); return p; };
// forma: caminho em texto, preenchimento, contorno
const F = (c, d, f, s = TR, l = 0.05) => { const p = P(d); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = l; c.stroke(p); } };
const E = (c, x, y, a, b, f, s = TR, l = 0.045, g = 0) => { c.beginPath(); c.ellipse(x, y, a, b, g, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = l; c.stroke(); } };
function ln(c, a, b, x, y) { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); }
export const SETA = 'M0-1L.95.95L.05.42L-.95.95Z', SETA_V = 'M0-.12L.3.42L.03.24L-.3.42Z';
export function emblema(c, x, y, s, f = '#fff', v = null) { c.save(); c.translate(x, y); c.scale(s, s); F(c, SETA, f, null); if (v) F(c, SETA_V, v, null); c.restore(); }
const TRONCO = 'M-.24-.86Q-.31-.6-.28-.34Q0-.26.27-.34Q.31-.6.24-.86Q0-.96-.24-.86Z';

// o: {fase, andando, dir, fantasma, caido, neutro, gesto, triste, borda (luz de contorno)}
export function personagem(c, v, o = {}) {
  const neutro = o.neutro || !v; if (neutro) v = NEUTRO; const cor = neutro ? '#5d626e' : CORES[v.cor], pele = neutro ? '#6f7480' : PELES[v.pele], cab = CABELOS[v.corCabelo % 8];
  const f = o.fase || 0, an = o.andando, bal = an ? Math.abs(Math.sin(f)) * 0.045 : Math.sin(f * 0.35) * 0.01, p1 = an ? Math.sin(f) : 0, cap = v.chapeu;
  c.save(); c.scale(o.dir < 0 ? -1 : 1, 1); c.lineJoin = c.lineCap = 'round';
  if (!o.fantasma && !o.semSombra) E(c, 0, 0.01, 0.4, 0.12, 'rgba(0,0,0,.42)', null);
  if (o.fantasma) { c.globalAlpha *= 0.5; c.translate(0, -0.18 + Math.sin(f * 0.4) * 0.06); }
  c.save(); c.translate(0, -bal); if (v.mochila) costas(c, v.mochila, cor, f); c.restore();
  if (!o.fantasma) for (const l of [-1, 1]) { // pernas curtas e tênis robusto
    const g = p1 * l, x = 0.125 * l + g * 0.13, y = Math.max(0, -Math.cos(f + (l > 0 ? 0 : Math.PI))) * (an ? 0.09 : 0); c.strokeStyle = TR; c.lineWidth = 0.25; ln(c, 0.12 * l, -0.4 - bal, x, -0.16 - y); c.strokeStyle = l < 0 ? '#14151b' : '#23252e'; c.lineWidth = 0.17; ln(c, 0.12 * l, -0.4 - bal, x, -0.16 - y);
    c.save(); c.translate(x, -y); tenis(c, v.calcado, cor, l < 0); c.restore();
  }
  c.translate(0, -bal);
  const claro = [2].includes(v.roupa), manga = neutro ? cor : { 1: PRETO, 2: '#e8e8ec', 5: '#1b1c24' }[v.roupa] || cor;
  const braco = (l, frente) => { let a = an ? -p1 * l * 0.75 : 0.16 * l; if (o.gesto === 'trabalha' && frente) a = -1.5 + Math.sin(f * 1.5) * 0.25; if (o.gesto === 'comemora') a = (l > 0 ? -2.5 : 2.5) + Math.sin(f) * 0.22; const x = 0.255 * l, y = -0.75, ex = x + Math.sin(-a) * 0.3, ey = y + Math.cos(a) * 0.3; c.strokeStyle = TR; c.lineWidth = 0.23; ln(c, x, y, ex, ey); c.strokeStyle = frente ? manga : mix(manga.startsWith('#') ? manga : '#888888', -0.3); c.lineWidth = 0.15; ln(c, x, y, ex, ey); E(c, ex + (ex - x) * 0.16, ey + (ey - y) * 0.16, 0.08, 0.08, frente ? pele : mix(pele, -0.2), TR, 0.04); };
  braco(-1, false);
  if (o.fantasma) F(c, 'M-.26-.86Q-.36-.3-.22-.08Q-.1-.24 0-.06Q.1-.24.22-.08Q.36-.3.26-.86Q0-.96-.26-.86Z', cor); else F(c, TRONCO, cor);
  if (!neutro) { c.save(); c.clip(P(TRONCO)); roupa(c, v.roupa, cor); c.fillStyle = 'rgba(0,0,0,.24)'; c.fill(P('M-.4-1H-.12Q-.2-.6-.1-.2H-.4Z')); c.restore(); F(c, TRONCO, null); if (v.mochila === 1 || v.mochila === 2) { c.strokeStyle = PRETO; c.lineWidth = 0.055; ln(c, -0.15, -0.88, -0.17, -0.5); ln(c, 0.17, -0.88, 0.18, -0.52); } }
  if (cap !== 1 && !neutro) F(c, 'M-.25-.84Q-.2-.98 0-.96Q.22-.97.26-.84Q.1-.74.02-.74Q-.14-.74-.25-.84Z', mix(claro ? '#e8e8ec' : cor, -0.18), TR, 0.04); // gola
  braco(1, true);
  // cabeça
  c.save(); c.translate(0.02, -1.2); c.rotate(an ? Math.sin(f) * 0.025 : 0); const tapa = [1, 2, 3, 7, 8].includes(cap);
  if (!neutro && !tapa) atras(c, v.cabelo, cab); else if (!neutro && cap !== 1 && [3, 7].includes(v.cabelo)) atras(c, v.cabelo, cab);
  if (cap === 1) F(c, 'M-.47.2Q-.6-.5-.04-.6Q.52-.6.47.12Q.44.36.24.4Q-.1.46-.3.4Q-.46.34-.47.2Z', cor);
  E(c, 0.03, 0.04, 0.37, 0.345, pele); c.save(); c.beginPath(); c.ellipse(0.03, 0.04, 0.35, 0.325, 0, 0, 7); c.clip(); c.fillStyle = 'rgba(10,8,20,.26)'; c.fill(P('M-.5-.5H.6V-.06Q.2-.02-.1-.03Q-.16.2-.08.5H-.5Z')); c.restore();
  if (cap !== 1 && cap !== 5) E(c, -0.2, 0.08, 0.06, 0.075, mix(pele, -0.1), TR, 0.035);
  // olhos: recorte escuro e decidido, com um brilho
  const pisca = Math.sin(f * 0.21 + (v.cor || 0)) > 0.985; if (o.caido) { c.strokeStyle = TR; c.lineWidth = 0.05; for (const x of [0.06, 0.27]) { ln(c, x - 0.05, 0.03, x + 0.05, 0.12); ln(c, x + 0.05, 0.03, x - 0.05, 0.12); } }
  else if (pisca) { c.strokeStyle = TR; c.lineWidth = 0.045; ln(c, 0.0, 0.08, 0.12, 0.08); ln(c, 0.22, 0.08, 0.34, 0.08); }
  else { F(c, o.triste ? 'M-.02.03Q.05-.04.13.0L.12.12Q.05.19-.01.12Z' : 'M-.03-.03L.14.01L.13.12Q.06.19 0 .12Z', TR, null); F(c, o.triste ? 'M.22 0Q.29-.04.36.03L.35.12Q.29.19.23.12Z' : 'M.21.01L.37-.03L.35.12Q.29.19.22.12Z', TR, null); E(c, 0.055, 0.055, 0.018, 0.024, '#fff', null); E(c, 0.275, 0.055, 0.018, 0.024, '#fff', null); }
  c.strokeStyle = TR; c.lineWidth = 0.028; c.beginPath(); if (o.gesto === 'comemora') { c.fillStyle = '#6d1420'; c.arc(0.17, 0.215, 0.05, 0, Math.PI); c.closePath(); c.fill(); } else if (o.caido || o.triste) c.arc(0.17, 0.29, 0.045, Math.PI * 1.2, Math.PI * 1.8); else { c.moveTo(0.12, 0.245); c.quadraticCurveTo(0.18, 0.262, 0.22, 0.24); } c.stroke();
  if (!neutro) {
    rosto(c, v.rosto, cab, cor); if (cap === 1) { F(c, 'M-.26-.02Q-.24-.33.06-.34Q.38-.32.4-.04L.31-.12L.26-.02L.16-.15L.07-.01L-.02-.15L-.1.02L-.15-.08L-.22.08Z', cab, TR, 0.04); F(c, 'M-.47.2Q-.6-.5-.04-.6Q.52-.6.47.12Q.45.3.34.36Q.45.0.38-.16Q.26-.37.04-.37Q-.2-.36-.26-.1Q-.3.18-.12.36Q-.1.42 0 .43Q-.18.46-.3.4Q-.46.34-.47.2Z', cor); F(c, 'M-.47.2Q-.57-.3-.22-.52Q-.42-.2-.3.4Q-.46.34-.47.2Z', 'rgba(0,0,0,.22)', null); emblema(c, -0.36, -0.12, 0.095, '#fff'); }
    else { c.save(); if (tapa) { c.beginPath(); c.rect(-1, -0.22, 2, 2); c.clip(); } cabelo(c, v.cabelo, cab); c.restore(); chapeu(c, cap, cor); }
  }
  c.restore(); c.restore();
}
function tenis(c, n, cor, longe) {
  const [corpo, det, sola] = [['#e9e9ee', '#d90429', '#f7f7f7'], ['#1f2129', '#d90429', '#c9ccd6'], ['#c81330', '#f5f5f5', '#f5f5f5'], ['#7a4b28', '#d99a3a', '#2a1c12']][n] || ['#1f2129', '#d90429', '#c9ccd6'];
  F(c, 'M-.13-.2Q-.02-.24.07-.2L.1-.12Q.22-.1.23-.02V.01H-.13Z', longe ? mix(corpo, -0.25) : corpo); F(c, 'M-.13-.045H.23V.015Q.05.03-.13.015Z', sola, TR, 0.03); F(c, 'M-.07-.13L.05-.15L.08-.1L-.06-.075Z', det, null);
}
function costas(c, n, cor, f) {
  if (n === 1) { F(c, 'M-.5-.82Q-.52-.92-.38-.93H-.16V-.34H-.4Q-.52-.36-.51-.48Z', PRETO); F(c, 'M-.48-.62H-.26V-.42H-.47Z', '#31343f', TR, 0.035); emblema(c, -0.37, -0.75, 0.07, '#d90429'); }
  if (n === 2) { F(c, 'M-.47-.9H-.18V-.32H-.47Z', '#454a58'); F(c, 'M-.44-.82H-.32V-.5H-.44Z', '#4cc9f0', TR, 0.03); F(c, 'M-.42-.32H-.26L-.29-.24H-.4Z', '#20222b', TR, 0.03); }
  if (n === 3) for (const x of [-0.44, -0.28]) { c.beginPath(); c.roundRect(x - 0.08, -0.92, 0.16, 0.56, 0.08); c.fillStyle = '#e2a21d'; c.fill(); c.strokeStyle = TR; c.lineWidth = 0.045; c.stroke(); }
  if (n === 4) { const b = Math.sin(f * 0.5) * 0.05; c.save(); c.rotate(b); F(c, 'M-.16-.72Q-.42-1.12-.86-1.1Q-.72-.98-.78-.86L-.62-.86L-.68-.68L-.52-.7L-.52-.54Q-.3-.5-.16-.56Z', '#f5f5f5'); c.restore(); c.save(); c.rotate(-b); F(c, 'M.16-.72Q.42-1.12.8-1.1Q.68-.98.74-.86L.58-.86L.62-.68L.48-.7L.48-.54Q.3-.5.16-.56Z', '#d3d6df'); c.restore(); }
  if (n === 5) F(c, `M-.2-.86Q-.56-.4${(-0.5 + Math.sin(f * 0.5) * 0.05).toFixed(2)}-.08L.12-.12L.2-.86Z`, '#a30a22');
}
function roupa(c, n, cor) {
  const e = mix(cor, -0.35); c.lineWidth = 0.03; const ziper = (x = 0.05) => { c.strokeStyle = TR; c.lineWidth = 0.035; ln(c, x, -0.95, x, -0.25); c.strokeStyle = '#e8e8ec'; c.lineWidth = 0.014; ln(c, x, -0.95, x, -0.25); };
  if (n === 0) { c.fillStyle = e; c.fillRect(-0.4, -0.4, 0.8, 0.2); ziper(); emblema(c, -0.11, -0.62, 0.075, '#fff'); c.strokeStyle = '#fff'; c.lineWidth = 0.022; ln(c, 0.0, -0.84, -0.01, -0.68); ln(c, 0.11, -0.84, 0.12, -0.7); }
  if (n === 1) { c.fillStyle = PRETO; c.fillRect(-0.4, -1, 0.33, 0.8); c.fillRect(0.15, -1, 0.3, 0.8); c.fillStyle = mix(cor, 0.25); c.fillRect(-0.3, -0.72, 0.13, 0.035); c.fillRect(0.18, -0.72, 0.1, 0.035); c.fillStyle = '#3b82f6'; c.fillRect(-0.24, -0.62, 0.08, 0.06); }
  if (n === 2) { c.fillStyle = '#e8e8ec'; c.fillRect(-0.4, -0.98, 0.8, 0.3); c.fillStyle = PRETO; c.fillRect(-0.4, -0.7, 0.8, 0.045); ziper(); emblema(c, -0.12, -0.52, 0.07, '#fff'); }
  if (n === 3) { c.fillStyle = mix(cor, 0.6); for (let i = 0; i < 3; i++) c.fillRect(-0.4, -0.83 + i * 0.16, 0.8, 0.06); }
  if (n === 4) { c.fillStyle = PRETO; c.fillRect(-0.22, -1, 0.46, 0.8); c.fillStyle = '#3a3e4a'; c.fillRect(-0.18, -0.6, 0.16, 0.17); c.fillRect(0.06, -0.6, 0.15, 0.17); c.fillStyle = '#d90429'; c.fillRect(-0.18, -0.6, 0.16, 0.04); c.fillRect(0.06, -0.6, 0.15, 0.04); ziper(0.02); }
  if (n === 5) { c.fillStyle = '#1b1c24'; c.fillRect(-0.4, -1, 0.8, 0.8); c.fillStyle = '#f5f5f5'; c.fill(P('M-.07-.95L.05-.6L.18-.95Z')); c.fillStyle = cor; c.fill(P('M.02-.88H.09L.11-.62L.05-.54L0-.62Z')); }
}
function rosto(c, n, cab, cor) {
  if (n === 1) for (const x of [0.055, 0.285]) E(c, x, 0.07, 0.105, 0.105, 'rgba(190,230,255,.28)', TR, 0.035);
  if (n === 2) { F(c, 'M-.06-.02H.41L.39.13Q.3.2.22.12L.17.05L.12.12Q.04.2-.04.13Z', '#0b0b10'); c.strokeStyle = '#ff5a6e'; c.lineWidth = 0.022; ln(c, 0.0, 0.02, 0.06, 0.08); ln(c, 0.25, 0.02, 0.31, 0.08); }
  if (n === 3) { F(c, 'M-.07.14Q.17.08.4.13Q.4.3.24.375Q.1.4-.02.33Z', PRETO); emblema(c, 0.19, 0.245, 0.055, '#d90429'); }
  if (n === 4) F(c, 'M-.2.1Q-.18.42.1.44Q.36.42.4.14Q.32.2.17.19Q0 .18-.08.26Z', cab, TR, 0.04);
  if (n === 5) for (const [x, y] of [[-0.02, 0.19], [0.03, 0.215], [0.31, 0.2], [0.35, 0.18], [0.02, 0.17]]) E(c, x, y, 0.013, 0.013, 'rgba(120,50,25,.8)', null);
  if (n === 6) { F(c, 'M-.12-.04Q.15-.1.42-.03Q.44.1.38.15Q.15.2-.09.15Q-.14.05-.12-.04Z', '#0e2a3a'); c.strokeStyle = '#4cc9f0'; c.lineWidth = 0.04; ln(c, -0.03, 0.06, 0.33, 0.06); }
  if (n === 7) { F(c, 'M-.3.2Q0 .32.36.18Q.44.34.3.42Q0 .52-.28.42Q-.38.32-.3.2Z', '#e8e8ec'); F(c, 'M-.24.38L-.36.68L-.2.66L-.1.44Z', '#d5d7de'); }
}
function atras(c, n, cor) { const e = mix(cor, -0.25); if (n === 3) F(c, 'M-.42-.1Q-.52.4-.34.56L-.2.48L-.1.56L.02.4L.1-.1Z', e); if (n === 7) F(c, 'M-.3-.3Q-.74-.36-.7.12Q-.72.34-.56.5Q-.56.2-.4.06Z', e); if (n === 4) E(c, -0.16, -0.46, 0.16, 0.15, cor); }
function cabelo(c, n, cor) {
  if (!n) return; const H = {
    1: 'M-.36.12Q-.52-.1-.42-.3Q-.3-.56.06-.52Q.46-.5.45-.08L.36-.18L.32-.0L.2-.16L.12.0L.01-.16L-.08.02L-.14-.08L-.2.06L-.24.18Z',
    2: 'M-.35.1L-.5.0L-.42-.14L-.56-.3L-.38-.33L-.42-.56L-.2-.46L-.1-.7L.06-.5L.26-.66L.28-.44L.5-.42L.4-.24L.46-.06L.32-.12L.2-.2L.06-.1L-.06-.16L-.16.02L-.22.12Z',
    3: 'M-.38.3Q-.52-.5.04-.5Q.5-.48.44-.02L.33-.14L.24-.03L.12-.17L0-.02L-.1-.1L-.17.1L-.2.34Z',
    4: 'M-.36.1Q-.46-.44.04-.46Q.46-.44.42-.08Q.2-.26 0-.2Q-.14-.12-.22.12Z',
    5: 'M-.34.14A.14.14 0 0 1-.46-.06A.16.16 0 0 1-.4-.32A.17.17 0 0 1-.18-.5A.18.18 0 0 1 .12-.55A.17.17 0 0 1 .38-.42A.15.15 0 0 1 .46-.16A.1.1 0 0 1 .3-.12A.1.1 0 0 1 .12-.15A.1.1 0 0 1-.06-.1A.1.1 0 0 1-.18.06Z',
    6: 'M-.32-.02L-.44-.3L-.3-.36L-.3-.6L-.1-.52L0-.74L.14-.54L.32-.58L.28-.36L.2-.28Q-.1-.3-.22.0Z',
    7: 'M-.36.1Q-.48-.46.04-.48Q.48-.46.44-.04L.34-.15L.24-.04L.14-.18L-.02-.04Q-.16-.06-.22.12Z' };
  F(c, H[n], cor); c.fillStyle = mix(cor, 0.22); c.globalAlpha *= 0.55; c.fill(P('M-.24-.34Q-.02-.46.2-.38Q0-.38-.2-.24Z')); c.globalAlpha /= 0.55;
}
function chapeu(c, n, cor) {
  if (n === 2) { F(c, 'M-.42-.1Q-.44-.56.04-.56Q.42-.54.42-.16Q.0-.24-.42-.1Z', cor); F(c, 'M.02-.24Q.3-.32.62-.2Q.64-.12.52-.12Q.24-.16.02-.12Z', mix(cor, -0.3)); emblema(c, 0.18, -0.38, 0.09, '#fff'); }
  if (n === 3) { F(c, 'M-.42-.12Q-.46-.62.03-.62Q.46-.6.44-.14Z', PRETO); F(c, 'M-.45-.25Q0-.36.46-.25V-.08Q0-.2-.45-.08Z', '#2c2f3a'); }
  if (n === 4) { c.strokeStyle = TR; c.lineWidth = 0.1; ln(c, -0.4, -0.22, 0.4, -0.26); c.strokeStyle = '#3a3e4a'; c.lineWidth = 0.055; ln(c, -0.4, -0.22, 0.4, -0.26); F(c, 'M-.1-.44Q.18-.5.44-.4Q.5-.24.42-.18Q.3-.14.2-.2Q.1-.12-.04-.18Q-.16-.3-.1-.44Z', '#2a2d38'); F(c, 'M-.04-.39Q.18-.44.38-.36Q.42-.27.37-.23Q.28-.2.19-.26Q.1-.19 0-.23Q-.08-.3-.04-.39Z', '#39b8e8', null); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.025; ln(c, 0.02, -0.3, 0.08, -0.37); }
  if (n === 5) { c.strokeStyle = TR; c.lineWidth = 0.12; c.beginPath(); c.arc(-0.02, 0, 0.5, Math.PI * 1.08, Math.PI * 1.72); c.stroke(); c.strokeStyle = cor; c.lineWidth = 0.065; c.stroke(); E(c, -0.24, 0.05, 0.13, 0.17, cor); E(c, -0.22, 0.05, 0.07, 0.1, PRETO, null); }
  if (n === 6) { F(c, 'M-.3-.36L-.4-.74L-.18-.56L.02-.82L.22-.56L.44-.74L.36-.36Q0-.46-.3-.36Z', '#f2c230'); E(c, 0.03, -0.5, 0.05, 0.06, '#d90429', TR, 0.03); }
  if (n === 7) { F(c, 'M-.28-.34L-.32-.92Q0-1 .34-.92L.32-.34Z', '#17181f'); F(c, 'M-.29-.36L-.3-.52Q0-.6.33-.52L.32-.36Z', '#d90429', null); F(c, 'M-.5-.28Q0-.46.54-.28Q.5-.18 0-.24Q-.46-.18-.5-.28Z', '#17181f'); }
  if (n === 8) { F(c, 'M-.44-.1Q-.46-.62.04-.62Q.5-.6.48-.12Q0-.26-.44-.1Z', '#e2a21d'); F(c, 'M-.5-.12Q0-.3.56-.14L.54-.06Q0-.2-.48-.04Z', '#b57c10'); E(c, 0.24, -0.38, 0.09, 0.09, '#fff6d0', TR, 0.035); }
  if (n === 9) { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; E(c, -0.24 + Math.cos(a) * 0.1, -0.36 + Math.sin(a) * 0.1, 0.08, 0.08, '#ff5a78', TR, 0.025); } E(c, -0.24, -0.36, 0.06, 0.06, '#ffd84d', null); }
  if (n === 10) { c.strokeStyle = TR; c.lineWidth = 0.06; ln(c, -0.05, -0.46, -0.1, -0.78); E(c, -0.1, -0.84, 0.09, 0.09, '#d90429'); }
}
// Marcador de eliminação: boneco caído e apagado, com um sinal luminoso (nada de sangue).
export function marcador(c, v, some, t) {
  c.save(); c.globalAlpha *= 0.25 + 0.75 * some; E(c, 0.1, 0.02, 0.8, 0.22, 'rgba(0,0,0,.42)', null); c.save(); c.translate(-0.62, -0.14); c.rotate(Math.PI / 2 - 0.08); c.scale(0.9, 0.9); personagem(c, v, { caido: true, semSombra: true }); c.restore();
  const p = 0.5 + 0.5 * Math.sin(t * 4); E(c, 0.1, 0.02, 0.88 + p * 0.1, 0.27 + p * 0.03, null, `rgba(255,40,70,${0.4 + 0.5 * p})`, 0.05); c.restore();
}
// Retrato num canvas de interface.
export function retrato(cv, v, o = {}) {
  const d = Math.min(2, devicePixelRatio || 1), w = o.w || cv.clientWidth || 48, h = o.h || cv.clientHeight || w; if (cv.width !== Math.round(w * d)) { cv.width = w * d; cv.height = h * d; } cv.style.width = w + 'px'; cv.style.height = h + 'px'; const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
  const s = o.inteiro ? h / 2.12 : w / 1.24; c.translate(w / 2, o.inteiro ? h * 0.93 : h / 2 + 1.22 * s); c.scale(s, s); personagem(c, v, { dir: 1, semSombra: !o.inteiro, ...o });
}
