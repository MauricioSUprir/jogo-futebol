// Pintura do mapa: chão, muros, móveis e pontos fixos num quadro só, feito uma vez; o que se mexe é desenhado por cima (vista.js).
const PISOS = {
  grama: ['#5fa052', '#589849'], jardim: ['#66ab55', '#5ba04b'], madeira: ['#b98552', '#ad7a49'], ladrilho: ['#d9d2c5', '#ccc4b5'], borracha: ['#4d5462', '#474e5b'], carpete: ['#7d8aa3', '#77849d'], deque: ['#caa273', '#bf9767'], quadra: ['#c2623c', '#bb5c37'], asfalto: ['#565b66', '#525761'], caminho: ['#cfc7b8', '#c4bbaa'],
  metal: ['#46505f', '#404957'], grade: ['#353d4a', '#303743'], branco: ['#5d6b7a', '#566372'], verde: ['#456662', '#3f5e5a'], vidro: ['#22304f', '#1e2a46'], azul: ['#364a6b', '#314362'], ferro: ['#4d4a50', '#464349'], carpeteAzul: ['#3b476b', '#364263'], lobby: ['#262932', '#22252d'],
};
const MUROS = { dia: ['#3a3340', '#7d5550', '#4a3034'], espaco: ['#1d2331', '#364053', '#171c28'] };
const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };

export function pintarMapa(m, ppu) {
  const cv = document.createElement('canvas'); cv.width = m.w * ppu; cv.height = m.h * ppu;
  const c = cv.getContext('2d'); c.scale(ppu, ppu); c.lineJoin = c.lineCap = 'round';
  const at = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? null : y * m.w + x);
  c.fillStyle = m.tema === 'espaco' ? '#07080f' : '#3d6a38'; c.fillRect(0, 0, m.w, m.h);
  if (m.tema === 'espaco') for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + rnd(i, 3) * 0.7})`; const r = 0.02 + rnd(i, 4) * 0.05; c.fillRect(rnd(i, 1) * m.w, rnd(i, 2) * m.h, r, r); }
  const cam = new Set(); for (const [x, y, w, h] of m.caminhos || []) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (m.piso[at(i, j)] === 'grama') cam.add(at(i, j));
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const i = at(x, y); if (m.piso[i]) chao(c, cam.has(i) ? 'caminho' : m.piso[i], x, y); }
  // meio-fio dos caminhos
  c.strokeStyle = 'rgba(90,75,55,.35)'; c.lineWidth = 0.06; for (const i of cam) { const x = i % m.w, y = (i / m.w) | 0; for (const [dx, dy, a, b, d, e] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) if (['grama', 'jardim'].includes(m.piso[at(x + dx, y + dy)]) && !cam.has(at(x + dx, y + dy))) linha(c, x + a, y + b, x + d, y + e); }
  for (const s of m.salas) detalheSala(c, s);
  for (const e of m.esteiras || []) { c.fillStyle = '#2b303c'; c.fillRect(e.x, e.y + 0.06, e.w, e.h - 0.12); c.strokeStyle = '#f2c230'; c.lineWidth = 0.05; linha(c, e.x, e.y + 0.05, e.x + e.w, e.y + 0.05); linha(c, e.x, e.y + e.h - 0.05, e.x + e.w, e.y + e.h - 0.05); }
  // sombra dos muros no chão
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const i = at(x, y); if (!m.muro[i]) continue; const b = at(x, y + 1); if (b !== null && m.piso[b]) { const g = c.createLinearGradient(0, y + 1, 0, y + 1.5); g.addColorStop(0, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x, y + 1, 1, 0.5); } const d = at(x + 1, y); if (d !== null && m.piso[d]) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + 1, y, 0.18, 1); } }
  for (const [x, y, w, h] of m.cercas || []) cerca(c, x, y, w, h);
  for (const g of m.dutos) for (const [x, y] of g) duto(c, x, y);
  for (const [x, y] of m.teleportes) teleporte(c, x, y);
  const [ta, tb, tc] = MUROS[m.tema] || MUROS.espaco;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const i = at(x, y); if (!m.muro[i]) continue; const ab = at(x, y + 1), frente = ab !== null && !m.muro[ab] && m.piso[ab];
    c.fillStyle = ta; c.fillRect(x, y, 1.01, 1.01);
    if (frente) { c.fillStyle = tb; c.fillRect(x, y + 0.36, 1.01, 0.64); c.fillStyle = tc; c.fillRect(x, y + 0.9, 1.01, 0.1); if (m.tema === 'espaco') { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + 0.08, y + 0.46, 0.84, 0.3); if ((x * 7 + y) % 5 === 0) { c.fillStyle = x % 3 ? '#4fd8ff' : '#ff3350'; c.fillRect(x + 0.18, y + 0.54, 0.64, 0.1); } } else { c.strokeStyle = 'rgba(90,50,25,.22)'; c.lineWidth = 0.03; linha(c, x, y + 0.56, x + 1, y + 0.56); linha(c, x, y + 0.74, x + 1, y + 0.74); linha(c, x + 0.5, y + 0.36, x + 0.5, y + 0.56); linha(c, x + 0.25, y + 0.56, x + 0.25, y + 0.74); if (x % 4 === 1) janela(c, x + 0.15, y + 0.43); } }
    c.strokeStyle = 'rgba(20,22,30,.75)'; c.lineWidth = 0.07; for (const [dx, dy, a, b, d, e] of [[0, -1, 0, 0, 1, 0], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1], [0, 1, 0, 1, 1, 1]]) { const k = at(x + dx, y + dy); if (k !== null && !m.muro[k] && (m.piso[k] || !m.opaco[k])) linha(c, x + a, y + b, x + d, y + e); }
    if (frente) { c.strokeStyle = 'rgba(20,22,30,.45)'; c.lineWidth = 0.04; linha(c, x, y + 0.36, x + 1, y + 0.36); }
  }
  for (const p of m.moveis) if (!ALTOS.has(p.t)) movel(c, p);
  clima(c, m); return cv;
}
// Clima da identidade: tudo mais frio e escuro, com as luzes acesas por cima (telas em ciano, palco e reator em vermelho).
function clima(c, m) {
  c.globalCompositeOperation = 'saturation'; c.fillStyle = m.tema === 'espaco' ? 'rgba(128,128,128,.1)' : 'rgba(128,128,128,.34)'; c.fillRect(0, 0, m.w, m.h);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = m.tema === 'espaco' ? '#c3cae0' : '#8286a6'; c.fillRect(0, 0, m.w, m.h); c.globalCompositeOperation = 'lighter';
  const luz = (x, y, r, cor, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const s of m.salas) { const [x, y, w, h] = s.r; luz(x + w / 2, y + h / 2, Math.max(w, h) * 0.6, m.tema === 'espaco' ? '70,95,130' : '120,95,70', 0.22); }
  for (const p of m.moveis) { const x = p.x + p.w / 2, y = p.y + p.h / 2, L = { console: ['60,190,255', 2.4, 0.34], holograma: ['60,190,255', 3.4, 0.5], tanque: ['40,220,170', 2.2, 0.3], reator: ['255,60,60', 5, 0.5], palco: ['255,40,70', 4, 0.32], escrivaninha: ['60,190,255', 1.8, 0.28], balcao: ['60,190,255', 1.8, 0.28], esteira: ['60,255,160', 1.4, 0.2], piscina: ['40,160,255', 5, 0.34], fonte: ['60,190,255', 2.8, 0.34], bancada: ['60,220,200', 2, 0.22] }[p.t]; if (L) luz(x, y, L[1], L[0], L[2]); }
  c.globalCompositeOperation = 'source-over';
}
// Árvore, planta e guarda-sol ficam por cima dos jogadores: pintados à parte, com o mesmo clima.
export function pintarAlto(m, a, ppu) { const cv = document.createElement('canvas'); cv.width = 5 * ppu; cv.height = 5 * ppu; const c = cv.getContext('2d'); c.scale(ppu, ppu); c.lineJoin = c.lineCap = 'round'; c.translate(2, 3.4); movel(c, { ...a, x: 0, y: 0 }); c.globalCompositeOperation = 'source-atop'; c.fillStyle = m.tema === 'espaco' ? 'rgba(20,24,44,.3)' : 'rgba(24,22,48,.46)'; c.fillRect(-2, -3.4, 5, 5); return cv; }
export const ALTOS = new Set(['arvore', 'guardasol', 'planta']);
function linha(c, a, b, x, y) { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); }
function cx(c, x, y, w, h, r, f, s = '#1b1d26') { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = 0.06; c.stroke(); } }
function circ(c, x, y, r, f, s = '#1b1d26', lw = 0.06) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } }
function janela(c, x, y) { c.fillStyle = '#ffd98a'; c.fillRect(x, y, 0.7, 0.3); c.strokeStyle = '#2a2027'; c.lineWidth = 0.06; c.strokeRect(x, y, 0.7, 0.3); linha(c, x + 0.35, y, x + 0.35, y + 0.3); }
function chao(c, t, x, y) {
  const [a, b] = PISOS[t] || PISOS.metal; c.fillStyle = (x + y) % 2 ? a : b; if (['asfalto', 'quadra', 'deque', 'madeira', 'borracha', 'carpete', 'carpeteAzul', 'vidro'].includes(t)) c.fillStyle = a; c.fillRect(x, y, 1.01, 1.01); const r = rnd(x, y);
  if (t === 'grama' || t === 'jardim') { c.strokeStyle = 'rgba(30,80,30,.35)'; c.lineWidth = 0.04; if (r > 0.45) { const px = x + r * 0.7, py = y + rnd(y, x) * 0.7; linha(c, px, py + 0.2, px - 0.06, py); linha(c, px, py + 0.2, px + 0.08, py + 0.02); } if (t === 'jardim' && r > 0.82) circ(c, x + 0.5, y + 0.5, 0.09, ['#ffd84d', '#ff8fc4', '#fff', '#c29bff'][(r * 97) & 3], null); }
  if (t === 'madeira' || t === 'deque') { c.strokeStyle = 'rgba(70,40,15,.28)'; c.lineWidth = 0.035; linha(c, x, y, x + 1, y); linha(c, x, y + 0.5, x + 1, y + 0.5); linha(c, x + (y % 2 ? 0.3 : 0.8), y, x + (y % 2 ? 0.3 : 0.8), y + 0.5); }
  if (['ladrilho', 'branco', 'verde', 'azul', 'metal', 'ferro', 'lobby', 'caminho'].includes(t)) { c.strokeStyle = 'rgba(0,0,0,.1)'; c.lineWidth = 0.035; c.strokeRect(x, y, 1, 1); if ((t === 'metal' || t === 'ferro') && r > 0.75) for (const [i, j] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) circ(c, x + i, y + j, 0.035, 'rgba(0,0,0,.3)', null); }
  if (t === 'grade') { c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.05; for (let i = 0; i < 4; i++) linha(c, x + i * 0.25 + 0.1, y + 0.1, x + i * 0.25 + 0.1, y + 0.9); }
  if (t === 'asfalto' && r > 0.6) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x + r * 0.6, y + rnd(y, x) * 0.7, 0.12, 0.08); }
  if (t === 'borracha' && r > 0.5) circ(c, x + r * 0.9, y + rnd(y, x), 0.03, ['#e88a1f', '#5fc4e8'][(r * 50) & 1], null);
  if (t.startsWith('carpete')) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x + 0.1, y + 0.1, 0.35, 0.35); c.fillRect(x + 0.55, y + 0.55, 0.35, 0.35); }
  if (t === 'vidro' && r > 0.6) { c.fillStyle = 'rgba(255,255,255,.7)'; const s = 0.03 + r * 0.03; c.fillRect(x + r * 0.8, y + rnd(y, x) * 0.8, s, s); }
}
function detalheSala(c, s) {
  const [x, y, w, h] = s.r; c.lineWidth = 0.09;
  if (s.id === 'quadra') { c.strokeStyle = 'rgba(255,255,255,.85)'; c.strokeRect(x + 1.2, y + 1.3, w - 2.2, h - 3); linha(c, x + 1.2, y + 5.8, x + w - 1, y + 5.8); c.beginPath(); c.arc(x + w / 2 + 0.1, y + 5.8, 1.6, 0, 7); c.stroke(); }
  if (s.id === 'estac') { c.strokeStyle = '#e9e5d8'; for (let i = 0; i < 6; i++) { linha(c, x + 1.4 + i * 3.9, y + 1.6, x + 1.4 + i * 3.9, y + 5.2); linha(c, x + 1.4 + i * 3.9, y + 7.8, x + 1.4 + i * 3.9, y + 11.4); } c.strokeStyle = '#f2c230'; c.setLineDash([0.7, 0.5]); linha(c, x + 0.5, y + 6.5, x + w - 0.5, y + 6.5); c.setLineDash([]); }
  if (s.id === 'salao') { cx(c, x + 5.2, y + 1.8, 7, 8, 0.4, '#8c2f3b', '#c9a24a'); cx(c, x + 5.6, y + 2.2, 6.2, 7.2, 0.3, '#9d3946', null); }
  if (s.id === 'nucleo') { c.strokeStyle = '#d90429'; c.lineWidth = 0.12; c.beginPath(); c.arc(32, 20, 3.2, 0, 7); c.stroke(); c.strokeStyle = 'rgba(217,4,41,.3)'; c.beginPath(); c.arc(32, 20, 4.2, 0, 7); c.stroke(); }
  if (s.id === 'saguao') { c.strokeStyle = 'rgba(217,4,41,.55)'; c.lineWidth = 0.1; c.beginPath(); c.ellipse(13, 7.5, 8, 4, 0, 0, 7); c.stroke(); c.save(); c.translate(13, 11.4); c.fillStyle = 'rgba(255,255,255,.09)'; c.font = '700 1.5px Rajdhani'; c.textAlign = 'center'; c.fillText('INFILTRATED', 0, 0); c.restore(); }
  if (s.id === 'engenharia') { c.strokeStyle = '#f2c230'; c.setLineDash([0.4, 0.3]); c.strokeRect(x + 4, y + 4, 6, 6); c.setLineDash([]); }
}
function cerca(c, x, y, w, h) { const hz = w > h; c.strokeStyle = '#f5f2ea'; c.lineWidth = 0.11; if (hz) { linha(c, x, y + 0.45, x + w, y + 0.45); linha(c, x, y + 0.7, x + w, y + 0.7); } else linha(c, x + 0.5, y, x + 0.5, y + h); for (let i = 0; i < Math.max(w, h); i++) { const px = hz ? x + i + 0.5 : x + 0.5, py = hz ? y + 0.55 : y + i + 0.5; cx(c, px - 0.09, py - 0.38, 0.18, 0.62, 0.06, '#fff', 'rgba(40,40,50,.6)'); } }
function duto(c, x, y) { cx(c, x - 0.5, y - 0.36, 1, 0.72, 0.1, '#3a404d'); c.strokeStyle = '#12141a'; c.lineWidth = 0.09; for (let i = 0; i < 3; i++) linha(c, x - 0.34, y - 0.18 + i * 0.18, x + 0.34, y - 0.18 + i * 0.18); }
function teleporte(c, x, y) { circ(c, x, y, 0.55, '#20243a', '#5e6bff', 0.08); circ(c, x, y, 0.32, 'rgba(120,130,255,.35)', '#a7b0ff', 0.05); }
const CARRO = ['#d9434b', '#3f7fd1', '#e8b02e', '#e7e9ee', '#3ea873'];
export function movel(c, p) {
  const { x, y, w, h, t } = p; if (!['piscina', 'palco', 'arvore', 'trave', 'fonte'].includes(t)) { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.roundRect(x + 0.08, y + 0.18, w, h, 0.2); c.fill(); }
  switch (t) {
    case 'piscina': cx(c, x - 0.25, y - 0.25, w + 0.5, h + 0.5, 0.5, '#f3f0e8', 'rgba(0,0,0,.35)'); cx(c, x, y, w, h, 0.35, '#3bb4e6', '#2a86b8'); c.fillStyle = '#4fc3f0'; c.fillRect(x + 0.3, y + 0.3, w - 0.6, h * 0.45); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.07; for (let i = 1; i < 3; i++) { c.setLineDash([0.5, 0.35]); linha(c, x + 0.4, y + (i * h) / 3, x + w - 0.4, y + (i * h) / 3); } c.setLineDash([]); c.strokeStyle = '#e4e7ec'; c.lineWidth = 0.09; linha(c, x + w - 1.2, y - 0.25, x + w - 1.2, y + 0.5); linha(c, x + w - 0.8, y - 0.25, x + w - 0.8, y + 0.5); break;
    case 'espreguica': cx(c, x + 0.05, y + 0.12, w - 0.1, 0.72, 0.15, '#fff'); cx(c, x + 0.1, y + 0.17, 0.55, 0.62, 0.12, '#ff8b5e'); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 0.05; for (let i = 0; i < 4; i++) linha(c, x + 0.8 + i * 0.28, y + 0.18, x + 0.8 + i * 0.28, y + 0.78); break;
    case 'sofa': cx(c, x, y - 0.12, w, 0.55, 0.18, '#8f3141'); cx(c, x + 0.08, y + 0.28, w - 0.16, 0.66, 0.15, '#b4465a'); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.04; for (let i = 1; i < w; i++) linha(c, x + i, y + 0.32, x + i, y + 0.9); break;
    case 'mesa': cx(c, x + 0.05, y - 0.05, w - 0.1, h, 0.16, '#a56c3c'); c.fillStyle = '#7d4e29'; c.fillRect(x + 0.1, y + h - 0.25, w - 0.2, 0.18); circ(c, x + w * 0.3, y + h * 0.4, 0.2, '#f3f3f3'); circ(c, x + w * 0.68, y + h * 0.35, 0.14, '#ef6f5e'); break;
    case 'mesaFesta': cx(c, x, y - 0.1, w, 1, 0.12, '#fff'); for (let i = 0; i < w; i++) circ(c, x + i + 0.5, y + 0.3, 0.17, ['#f2c230', '#ec6fae', '#5fc4e8', '#9ad13b'][i % 4]); break;
    case 'redonda': circ(c, x + w / 2, y + h / 2, w / 2 - 0.05, '#e9e2d3'); circ(c, x + w / 2, y + h / 2 - 0.08, w / 2 - 0.28, '#f6f1e6', 'rgba(0,0,0,.18)'); if (p.x === 34 || p.x === 31) { circ(c, x + w / 2, y + h / 2, 0.42, '#2a2d38'); circ(c, x + w / 2, y + h / 2 - 0.07, 0.29, '#d90429'); } break;
    case 'estante': cx(c, x, y - 0.35, w, 1.2, 0.08, '#6e4a30'); c.fillStyle = '#4d3220'; c.fillRect(x + 0.1, y - 0.22, w - 0.2, 0.4); c.fillRect(x + 0.1, y + 0.3, w - 0.2, 0.42); for (let i = 0; i < w * 5; i++) { c.fillStyle = ['#d9434b', '#3f7fd1', '#e8b02e', '#3ea873', '#e7e9ee'][(i * 3 + x) % 5]; c.fillRect(x + 0.16 + i * 0.185, y - 0.16 + (i % 3) * 0.03, 0.13, 0.32 - (i % 3) * 0.03); c.fillRect(x + 0.16 + i * 0.185, y + 0.36 + (i % 2) * 0.04, 0.13, 0.34 - (i % 2) * 0.04); } break;
    case 'cama': cx(c, x + 0.08, y, w - 0.16, h - 0.1, 0.18, '#f6f4ee'); cx(c, x + 0.25, y + 0.15, w - 0.5, 0.6, 0.18, '#fff', 'rgba(0,0,0,.25)'); cx(c, x + 0.08, y + 1.05, w - 0.16, h - 1.15, 0.15, '#4b77c4'); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 0.12, y + 1.1, w - 0.24, 0.22); break;
    case 'esteira': cx(c, x + 0.08, y + 0.4, 0.84, h - 0.5, 0.12, '#2c313d'); c.strokeStyle = '#4c5464'; c.lineWidth = 0.05; for (let i = 0; i < 5; i++) linha(c, x + 0.2, y + 1 + i * 0.4, x + 0.8, y + 1 + i * 0.4); cx(c, x + 0.05, y - 0.05, 0.9, 0.5, 0.1, '#8b95a8'); c.fillStyle = '#56e0a0'; c.fillRect(x + 0.25, y + 0.08, 0.5, 0.2); break;
    case 'pesos': cx(c, x, y + 0.05, w, 0.8, 0.1, '#394050'); for (let i = 0; i < w * 2; i++) { circ(c, x + 0.27 + i * 0.5, y + 0.35, 0.17, ['#d9434b', '#e8b02e', '#5fc4e8'][i % 3]); } break;
    case 'banco': cx(c, x + 0.15, y, 0.7, h - 0.1, 0.14, '#c13a45'); break;
    case 'palco': cx(c, x, y, w, h, 0.1, '#6b4326'); c.fillStyle = '#865734'; c.fillRect(x + 0.1, y + 0.1, w - 0.2, h - 0.55); cx(c, x + 0.2, y + 0.1, 0.8, 0.95, 0.08, '#23262f'); circ(c, x + 0.6, y + 0.65, 0.24, '#454b5a'); cx(c, x + w - 1, y + 0.1, 0.8, 0.95, 0.08, '#23262f'); circ(c, x + w - 0.6, y + 0.65, 0.24, '#454b5a'); c.strokeStyle = '#cfd4de'; c.lineWidth = 0.06; linha(c, x + w / 2, y + 0.3, x + w / 2, y + 1.2); circ(c, x + w / 2, y + 0.3, 0.12, '#d90429'); break;
    case 'escrivaninha': case 'balcao': cx(c, x, y - 0.1, w, 1, 0.1, t === 'balcao' ? '#7b5637' : '#8f6b49'); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 0.05, y + 0.6, w - 0.1, 0.26); cx(c, x + 0.4, y - 0.35, 0.95, 0.62, 0.06, '#20242e'); c.fillStyle = '#6cc5f0'; c.fillRect(x + 0.48, y - 0.28, 0.79, 0.42); cx(c, x + w - 0.9, y + 0.1, 0.55, 0.35, 0.03, '#fff', 'rgba(0,0,0,.3)'); break;
    case 'caixas': for (let i = 0; i < w; i++) { cx(c, x + i + 0.06, y + 0.02, 0.88, 0.85, 0.06, i % 2 ? '#c99a5f' : '#b98849'); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + i + 0.42, y + 0.05, 0.15, 0.8); } break;
    case 'carro': { const k = CARRO[p.c || 0]; cx(c, x + 0.18, y + 0.02, w - 0.36, h - 0.04, 0.42, k); cx(c, x + 0.34, y + 0.8, w - 0.68, 1.35, 0.25, '#27303f'); cx(c, x + 0.4, y + 1.05, w - 0.8, 0.85, 0.16, k, 'rgba(0,0,0,.2)'); c.fillStyle = '#fff3c4'; c.fillRect(x + 0.3, y + 0.1, 0.3, 0.14); c.fillRect(x + w - 0.6, y + 0.1, 0.3, 0.14); c.fillStyle = '#e8313f'; c.fillRect(x + 0.3, y + h - 0.22, 0.3, 0.1); c.fillRect(x + w - 0.6, y + h - 0.22, 0.3, 0.1); break; }
    case 'trave': c.strokeStyle = '#fff'; c.lineWidth = 0.14; c.strokeRect(x, y - 0.2, w, 0.95); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.03; for (let i = 1; i < w * 4; i++) linha(c, x + i / 4, y - 0.2, x + i / 4, y + 0.75); break;
    case 'fonte': circ(c, x + 1.5, y + 1.5, 1.45, '#d8d3c6'); circ(c, x + 1.5, y + 1.5, 1.15, '#4fb7e3', '#8a8576'); circ(c, x + 1.5, y + 1.4, 0.42, '#e6e1d4'); break;
    case 'canteiro': cx(c, x, y, w, 0.9, 0.18, '#7a5233'); for (let i = 0; i < w * 3; i++) circ(c, x + 0.2 + i * 0.32, y + 0.3 + (i % 2) * 0.3, 0.16, ['#ff6f91', '#ffd84d', '#fff', '#c29bff'][i % 4], 'rgba(0,0,0,.25)', 0.03); break;
    case 'bancada': cx(c, x, y - 0.08, w, h, 0.1, '#e8eef4'); if (w > h) for (let i = 0; i < w; i++) { cx(c, x + i + 0.32, y, 0.3, 0.45, 0.1, ['#64d6a2', '#f07ab0', '#6bb7f2', '#f2c75a'][i % 4]); } else { cx(c, x + 0.4, y + 0.4, 1.1, 0.8, 0.08, '#20242e'); c.fillStyle = '#64d6a2'; c.fillRect(x + 0.5, y + 0.5, 0.9, 0.55); } break;
    case 'tanque': circ(c, x + w / 2, y + h / 2, w / 2 - 0.05, '#7c889e'); circ(c, x + w / 2, y + h / 2 - 0.1, w / 2 - 0.32, '#46d7b0', '#2c6f60'); circ(c, x + w / 2 - 0.2, y + h / 2 - 0.3, 0.12, 'rgba(255,255,255,.6)', null); break;
    case 'maca': cx(c, x + 0.05, y, 0.9, h - 0.1, 0.18, '#dfe9ee'); cx(c, x + 0.17, y + 0.12, 0.66, 0.5, 0.12, '#fff', 'rgba(0,0,0,.25)'); cx(c, x + 0.05, y + 1.1, 0.9, h - 1.2, 0.12, '#59b8a6'); break;
    case 'telescopio': circ(c, x + 1.5, y + 1.7, 1.2, '#39435f'); c.save(); c.translate(x + 1.5, y + 1.4); c.rotate(-0.7); cx(c, -0.4, -1.7, 0.8, 2.5, 0.12, '#e8ecf4'); cx(c, -0.48, -1.9, 0.96, 0.5, 0.1, '#d90429'); c.restore(); break;
    case 'console': cx(c, x, y - 0.15, w, h + 0.05, 0.1, '#3a4256'); if (w >= h) for (let i = 0; i < w; i++) { cx(c, x + i + 0.12, y - 0.08, 0.76, 0.45, 0.05, ['#12344f', '#143b2e', '#4a1623'][(i + x) % 3], '#11141d'); c.strokeStyle = ['#6bd0ff', '#5df0ae', '#ff7a8f'][(i + x) % 3]; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x + i + 0.2, y + 0.18); c.lineTo(x + i + 0.4, y + 0.02); c.lineTo(x + i + 0.58, y + 0.22); c.lineTo(x + i + 0.8, y + 0.05); c.stroke(); for (let k = 0; k < 4; k++) { c.fillStyle = ['#ffd84d', '#ff5964', '#5df0ae', '#fff'][k]; c.fillRect(x + i + 0.18 + k * 0.18, y + 0.52, 0.1, 0.1); } } else for (let i = 0; i < h; i++) { c.fillStyle = '#12344f'; c.fillRect(x + 0.15, y + i + 0.1, 0.45, 0.7); c.fillStyle = '#6bd0ff'; c.fillRect(x + 0.22, y + i + 0.25, 0.3, 0.08); c.fillRect(x + 0.22, y + i + 0.45, 0.2, 0.08); } break;
    case 'holograma': circ(c, x + w / 2, y + h / 2 + 0.2, w / 2 - 0.1, '#2b3246'); circ(c, x + w / 2, y + h / 2 + 0.15, w / 2 - 0.35, 'rgba(90,200,255,.35)', '#6bd0ff', 0.05); c.strokeStyle = 'rgba(120,220,255,.85)'; c.lineWidth = 0.05; c.beginPath(); c.arc(x + w / 2, y + 0.55, 0.55, 0, 7); c.moveTo(x + w / 2 - 0.55, y + 0.55); c.ellipse(x + w / 2, y + 0.55, 0.55, 0.2, 0, Math.PI, 3 * Math.PI); c.stroke(); break;
    case 'reator': circ(c, x + 2, y + 2, 1.95, '#4a4038'); circ(c, x + 2, y + 2, 1.5, '#2a2422'); circ(c, x + 2, y + 2, 1.05, '#c3112f', '#ff6a7e', 0.1); circ(c, x + 2, y + 2, 0.5, '#ffd6db', null); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; circ(c, x + 2 + Math.cos(a) * 1.72, y + 2 + Math.sin(a) * 1.72, 0.12, '#c9bba8'); } break;
    case 'antena': circ(c, x + 1, y + 1.2, 0.85, '#4b556b'); c.save(); c.translate(x + 1, y + 0.8); c.rotate(-0.5); c.beginPath(); c.arc(0, 0, 0.85, 0.1, Math.PI - 0.1); c.closePath(); c.fillStyle = '#e3e8f1'; c.fill(); c.strokeStyle = '#1b1d26'; c.lineWidth = 0.06; c.stroke(); linha(c, 0, 0.3, 0, -0.5); circ(c, 0, -0.55, 0.12, '#d90429'); c.restore(); break;
    case 'planta': cx(c, x + 0.22, y + 0.35, 0.56, 0.5, 0.1, '#b4643c'); for (const [i, j] of [[0.5, -0.25], [0.2, 0], [0.8, 0], [0.35, -0.15], [0.66, -0.12]]) { c.beginPath(); c.ellipse(x + i, y + j + 0.1, 0.17, 0.33, (i - 0.5) * 1.6, 0, 7); c.fillStyle = '#3f9a56'; c.fill(); c.strokeStyle = '#1f4d2c'; c.lineWidth = 0.04; c.stroke(); } break;
    case 'arvore': c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + 0.6, y + 0.8, 1.05, 0.4, 0, 0, 7); c.fill(); cx(c, x + 0.34, y - 0.3, 0.34, 1.1, 0.1, '#7a4f2e'); for (const [i, j, r, k] of [[0.5, -1.1, 1.05, '#3a8745'], [0.0, -0.75, 0.7, '#3a8745'], [1.05, -0.7, 0.68, '#3a8745'], [0.35, -1.35, 0.7, '#4fa354'], [0.8, -1.6, 0.32, '#74c06a']]) circ(c, x + i, y + j, r, k, j === -1.1 || r < 0.7 && r > 0.6 ? null : 'rgba(20,50,25,.35)', 0.05); break;
    case 'guardasol': c.strokeStyle = '#e8e8e8'; c.lineWidth = 0.1; linha(c, x + 0.5, y + 0.8, x + 0.5, y - 0.9); c.fillStyle = '#e8505b'; c.beginPath(); c.moveTo(x - 0.9, y - 0.7); c.quadraticCurveTo(x + 0.5, y - 2.3, x + 1.9, y - 0.7); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - 0.7); c.quadraticCurveTo(x + 0.5, y - 2.2, x + 1, y - 0.7); c.fill(); c.strokeStyle = '#1b1d26'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x - 0.9, y - 0.7); c.quadraticCurveTo(x + 0.5, y - 2.3, x + 1.9, y - 0.7); c.closePath(); c.stroke(); break;
    default: cx(c, x, y, w, h, 0.1, '#888');
  }
}
