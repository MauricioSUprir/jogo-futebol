// Desenho da partida: câmera, personagens, campo de visão e previsão do próprio passo.
import { Nav } from '/shared/nav.js'; import { mapa } from '/shared/maps/index.js'; import { BASE, CORES } from '/shared/config.js';
import { t } from '/shared/i18n.js'; import { personagem, marcador } from './arte.js'; import { pintarMapa, pintarAlto, ALTOS } from './mapaarte.js'; import { icCanvas } from './icones.js'; import { prefs } from './loja.js'; import { tela } from './ui.js'; import { som } from './som.js';
const ATRASO = 0.16;
export class Vista {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d', { alpha: false }); this.esc = document.createElement('canvas'); this.ec = this.esc.getContext('2d'); this.ents = new Map(); this.eu = null; this.cam = { x: 0, y: 0 }; this.tempo = 0; this.rel = 0; this.visAtual = 7; this.fps = 60; this.lento = 0; this.clique = null; this.marcas = []; this.efeitos = []; this.fantasmaP = []; }
  usaMapa(id) {
    if (this.mapaId === id) return; this.mapaId = id; this.mapa = mapa(id); this.nav = new Nav(this.mapa); this.fundo = null; this.ents.clear(); this.eu = null; this.altos = this.mapa.moveis.filter((m) => ALTOS.has(m.t)); this.cantos = this.calculaCantos();
  }
  limpa() { this.mapaId = null; this.ents.clear(); this.eu = null; this.est = null; this.corpos = []; this.marcas = []; this.efeitos = []; }
  leve() { return prefs.qualidade === 'baixa' || (prefs.qualidade === 'auto' && this.lento > 3); }
  dpr() { return Math.min(this.leve() ? 1 : 2, devicePixelRatio || 1); }
  medida() { const d = this.dpr(), w = Math.round(tela.w * d), h = Math.round(tela.h * d); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } this.cv.style.width = tela.w + 'px'; this.cv.style.height = tela.h + 'px'; const v = this.mapaId === 'lobby' ? 11.5 : 13.2; this.ppu = Math.max(h / v, w / 27); this.k = this.ppu / d; }
  // ---------- mensagens ----------
  estado(e) {
    this.est = e; this.usaMapa(e.mapa); const f = new Set(); if (e.sab?.portas) f.add(e.sab.portas.sala); this.nav.fechadas = f; this.js = new Map(e.js.map((j) => [j.i, j]));
    if (e.eu && this.eu) { this.eu.vivo = e.eu.vivo !== false; }
  }
  quadro(q) {
    if (!this.est) return; const ag = this.tempo; const d = q.r - ag; this.dif = this.dif === undefined || Math.abs(d - this.dif) > 1 ? d : this.dif + (d - this.dif) * 0.08; this.visAlvo = q.v;
    const vistos = new Set();
    const poe = ([eid, look, x, y, f]) => { vistos.add(eid); let n = this.ents.get(eid); if (!n) this.ents.set(eid, (n = { eid, b: [], fase: Math.random() * 6, x, y, a: 0 })); n.look = look; n.f = f; n.sai = false; const u = n.b.at(-1); if (u && Math.hypot(u[1] - x, u[2] - y) > 2.2) n.b = []; n.b.push([q.r, x, y]); if (n.b.length > 12) n.b.shift(); };
    q.j.forEach(poe); for (const [id, n] of this.ents) if (!vistos.has(id)) n.sai = true;
    this.corpos = q.c || []; this.vis = q.vis || []; this.ras = q.ras; this.ultQ = q;
    if (q.eu) {
      const [, look, x, y, f, s1, s2] = q.eu; if (!this.eu) { this.eu = { x, y, cam: [], dir: 1, fase: 0, hist: [], vivo: this.est.eu?.vivo !== false }; this.cam.x = x; this.cam.y = y; }
      const e = this.eu; e.look = look; e.f = f; const sal = s1 + '/' + s2;
      if (e.sal !== undefined && e.sal !== sal || this.preso()) { e.x = x; e.y = y; e.cam = []; e.hist = []; if (this.preso() === false) { this.cam.x = x; this.cam.y = y; } } else {
        // o servidor está atrasado em relação a mim: comparo com onde eu estive há pouco
        let m = Math.hypot(e.x - x, e.y - y), dx = x - e.x, dy = y - e.y; for (const p of e.hist) { const dd = Math.hypot(p[1] - x, p[2] - y); if (dd < m) { m = dd; dx = x - p[1]; dy = y - p[2]; } }
        if (m > 2.5) { e.x = x; e.y = y; e.cam = []; e.hist = []; } else if (m > 0.35 && !e.cam.length && !(f & 1)) { e.x += (x - e.x) * 0.35; e.y += (y - e.y) * 0.35; } else if (m > 0.8) { e.x += dx * 0.3; e.y += dy * 0.3; if (e.cam.length) e.cam = this.caminho(e.cam.at(-1)[0], e.cam.at(-1)[1]); }
      } e.sal = sal;
    }
  }
  preso() { const e = this.est?.eu; return !!(e?.duto || e?.painel) || this.est?.fase === 'reuniao' || this.est?.fase === 'revelacao' || this.est?.fase === 'fim'; }
  caminho(x, y) { const e = this.eu; return e.vivo ? this.nav.caminho(e.x, e.y, x, y) : [[Math.min(this.mapa.w - 0.5, Math.max(0.5, x)), Math.min(this.mapa.h - 0.5, Math.max(0.5, y))]]; }
  andaPara(x, y) { if (!this.eu || (this.preso() && !this.est.eu?.painel)) return false; this.eu.cam = this.caminho(x, y); const f = this.eu.cam.at(-1) || [x, y]; this.clique = { x: f[0], y: f[1], t: this.tempo }; return true; }
  mundo(px, py) { return { x: (px - tela.w / 2) / this.k + this.cam.x, y: (py - tela.h / 2) / this.k + this.cam.y }; }
  naTela(x, y) { return { x: (x - this.cam.x) * this.k + tela.w / 2, y: (y - this.cam.y) * this.k + tela.h / 2 }; }
  // ---------- quadro a quadro ----------
  desenha(dt, alvo) { // alvo: câmera fixa {x, y, r, ents, corpos} do monitoramento
    if (!this.est || !this.mapa) return; this.tempo += dt; this.medida(); const { c, cv } = this, T = this.tempo;
    const med = 1 / Math.max(dt, 0.001); this.fps += (med - this.fps) * 0.05; if (T > 4 && this.fps < 38) this.lento += dt;
    if (!this.fundo || this.fundoLeve !== this.leve()) { this.fundoLeve = this.leve(); this.fundo = pintarMapa(this.mapa, Math.min(Math.ceil(this.ppu), this.leve() ? 26 : 44)); }
    const eu = this.eu, est = this.est, rs = T + (this.dif || 0) - ATRASO; this.rel = T + (this.dif || 0);
    if (eu) {
      eu.hist.push([T, eu.x, eu.y]); while (eu.hist.length && eu.hist[0][0] < T - 0.6) eu.hist.shift(); const ox = eu.x, oy = eu.y;
      if (!this.preso()) this.nav.anda(eu, (est.eu?.vel || BASE.vel) * dt, !eu.vivo); const an = Math.hypot(eu.x - ox, eu.y - oy) > 0.002; eu.andando = an; const fa = eu.fase; eu.fase += dt * (an ? 11 : 6); if (an && eu.vivo && Math.floor(fa / Math.PI) !== Math.floor(eu.fase / Math.PI)) som.toque('passo');
    }
    for (const [id, n] of this.ents) {
      while (n.b.length > 2 && n.b[1][0] <= rs) n.b.shift(); const [a, b] = n.b; const ox = n.x;
      if (a && b) { const k = Math.min(1, Math.max(0, (rs - a[0]) / Math.max(0.01, b[0] - a[0]))); n.x = a[1] + (b[1] - a[1]) * k; n.y = a[2] + (b[2] - a[2]) * k; } else if (a) { n.x = a[1]; n.y = a[2]; }
      n.dir = n.f & 2 ? 1 : -1; n.andando = !!(n.f & 1); n.fase += dt * (n.andando ? 11 : 6); n.a = Math.min(1, Math.max(0, n.a + (n.sai ? -dt * 9 : dt * 9))); if (n.sai && n.a <= 0) this.ents.delete(id); void ox;
    }
    const foco = alvo || eu || { x: this.mapa.inicio[0], y: this.mapa.inicio[1] };
    if (alvo || !eu) { if (alvo) { this.cam.x = alvo.x; this.cam.y = alvo.y; } else if (!this.livre) { this.cam.x = foco.x; this.cam.y = foco.y; } } else { const k = prefs.menosMov ? 1 : 1 - Math.exp(-dt * 9); this.cam.x += (foco.x - this.cam.x) * k; this.cam.y += (foco.y - 0.5 - this.cam.y) * k; }
    if (this.mapaId === 'lobby') { this.cam.x = 13; this.cam.y = 7.2; }
    const P = this.ppu, W = cv.width, H = cv.height; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = this.mapa.tema === 'espaco' ? '#07080f' : '#1b2a22'; c.fillRect(0, 0, W, H);
    c.setTransform(P, 0, 0, P, W / 2 - this.cam.x * P, H / 2 - this.cam.y * P); c.imageSmoothingEnabled = true; c.drawImage(this.fundo, 0, 0, this.mapa.w, this.mapa.h);
    this.animados(c, T); this.pontos(c, T);
    if (this.clique && T - this.clique.t < 0.45 && !alvo) { const k = (T - this.clique.t) / 0.45; c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; c.lineWidth = 0.06; c.beginPath(); c.ellipse(this.clique.x, this.clique.y, 0.15 + k * 0.4, 0.09 + k * 0.24, 0, 0, 7); c.stroke(); }
    for (const [n, i, x, y, s] of alvo ? alvo.corpos || [] : this.corpos || []) { void n; c.save(); c.translate(x, y); marcador(c, this.js.get(i)?.v, s, T); c.restore(); }
    // ordem de profundidade: quem está mais embaixo cobre
    const L = []; for (const a of this.altos) { a.cv ||= pintarAlto(this.mapa, a, 40); L.push([a.y + 0.8, () => c.drawImage(a.cv, a.x - 2, a.y - 3.4, 5, 5)]); }
    if (alvo) for (const [eid, look, x, y, f] of alvo.ents) L.push([y, () => this.boneco({ eid, look, x, y, f, dir: f & 2 ? 1 : -1, andando: f & 1, fase: T * 11, a: 1 })]);
    else { for (const n of this.ents.values()) L.push([n.y, () => this.boneco(n)]); if (eu && !est.eu?.duto) L.push([eu.y, () => this.boneco({ ...eu, a: 1, eu: true })]); }
    L.sort((a, b) => a[0] - b[0]); for (const l of L) l[1]();
    this.efeitosVis(c, T);
    if (!alvo) this.escuro(eu); else { c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createRadialGradient(W / 2, H / 2, alvo.r * P * 0.8, W / 2, H / 2, alvo.r * P * 1.5); g.addColorStop(0, 'rgba(0,10,5,0)'); g.addColorStop(1, 'rgba(0,10,5,.92)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.5); }
    c.setTransform(P, 0, 0, P, W / 2 - this.cam.x * P, H / 2 - this.cam.y * P); if (!alvo) { for (const n of this.ents.values()) this.nome(c, n); if (eu && !est.eu?.duto) this.nome(c, { ...eu, a: 1, eu: true }); this.sobre(c, T); }
    c.setTransform(1, 0, 0, 1, 0, 0); this.distorce(W, H, T);
  }
  boneco(n) {
    const c = this.c, j = n.look >= 0 ? this.js.get(n.look) : null, f = n.f || 0; c.save(); c.globalAlpha = n.a * (f & 8 ? 0.35 : 1) * (f & 16 ? 0.5 : 1); const g = this.est.r && this.flutua ? Math.sin(this.tempo * 2 + (n.fase || 0)) * 0.05 + 0.08 : 0; c.translate(n.x, n.y - g);
    const s = 1.06; c.scale(s, s); personagem(c, j?.v, { fase: n.fase, andando: n.andando && !prefs.menosMov, dir: n.dir, fantasma: !!(f & 4), neutro: n.look < 0, gesto: n.eu && this.trabalhando ? 'trabalha' : null }); c.restore();
  }
  nome(c, n) {
    if (n.look < 0 || (this.est.sab?.interferencia && !n.eu && this.est.eu?.vivo)) return; const j = this.js.get(n.look); if (!j) return; const inf = this.est.eu?.cum?.includes(n.look) || this.est.infs?.includes(n.look) || (n.eu && this.est.eu?.eq === 'inf'); const s = 0.34 * prefs.texto;
    c.globalAlpha = n.a * (n.f & 8 ? 0.4 : 1); c.font = `600 ${s}px Inter, sans-serif`; c.textAlign = 'center'; const y = n.y - 2.02, tx = (inf ? '◆ ' : '') + j.n + (j.b ? ' · BOT' : ''); c.lineWidth = 0.1; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(tx, n.x, y); c.fillStyle = inf ? '#ff5a66' : '#fff'; c.fillText(tx, n.x, y);
    if (prefs.daltonico) { const w = c.measureText(tx).width / 2 + 0.3; c.fillStyle = CORES[j.v.cor]; c.strokeStyle = '#000'; c.lineWidth = 0.05; c.beginPath(); c.arc(n.x - w, y - s * 0.32, 0.23, 0, 7); c.fill(); c.stroke(); c.font = '700 .26px Inter'; c.lineWidth = 0.07; c.strokeText(j.v.cor + 1, n.x - w, y - s * 0.32 + 0.09); c.fillStyle = '#fff'; c.fillText(j.v.cor + 1, n.x - w, y - s * 0.32 + 0.09); } c.globalAlpha = 1;
  }
  animados(c, T) {
    for (const e of this.mapa.esteiras || []) { c.strokeStyle = 'rgba(242,194,48,.55)'; c.lineWidth = 0.08; const d = prefs.menosMov ? 0 : (T * 1.4 * e.dx) % 1; for (let i = 0; i < e.w; i++) { const x = e.x + (((i + d) % e.w) + e.w) % e.w, y = e.y + 0.5; if (x > e.x + e.w - 0.2) continue; c.beginPath(); c.moveTo(x, y - 0.18); c.lineTo(x + 0.18 * e.dx, y); c.lineTo(x, y + 0.18); c.stroke(); } }
    for (const m of this.mapa.moveis) {
      if (m.t === 'piscina') { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.05; for (let i = 0; i < 9; i++) { const x = m.x + 0.6 + ((i * 1.37) % (m.w - 1.6)), y = m.y + 0.6 + ((i * 0.83) % (m.h - 1.1)) + Math.sin(T + i) * 0.08; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 0.25, y - 0.12 * Math.sin(T * 1.5 + i), x + 0.5, y); c.stroke(); } }
      if (m.t === 'fonte') { c.fillStyle = 'rgba(220,245,255,.8)'; for (let i = 0; i < 8; i++) { const k = (T * 0.8 + i / 8) % 1, a = (i / 8) * 6.28; c.beginPath(); c.arc(m.x + 1.5 + Math.cos(a) * k * 0.8, m.y + 1.3 + Math.sin(a) * k * 0.6 - Math.sin(k * 3.14) * 0.5, 0.06, 0, 7); c.fill(); } }
      if (m.t === 'reator') { const p = 0.5 + 0.5 * Math.sin(T * 2.2); c.fillStyle = `rgba(255,60,80,${0.15 + p * 0.25})`; c.beginPath(); c.arc(m.x + 2, m.y + 2, 1.2 + p * 0.15, 0, 7); c.fill(); }
    }
    for (const [x, y] of this.mapa.teleportes) { const p = (T * 0.7) % 1; c.strokeStyle = `rgba(150,160,255,${0.7 * (1 - p)})`; c.lineWidth = 0.05; c.beginPath(); c.arc(x, y, 0.3 + p * 0.35, 0, 7); c.stroke(); }
    const fe = this.nav.fechadas; if (fe.size) for (const k of fe) for (const [x, y, w, h] of this.mapa.salas[k].portas) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { c.fillStyle = '#a3112a'; c.fillRect(x + i, y + j + 0.15, 1, 0.85); c.fillStyle = '#d90429'; c.fillRect(x + i + 0.06, y + j + 0.22, 0.88, 0.3); c.fillStyle = '#ffd84d'; c.fillRect(x + i + 0.42, y + j + 0.6, 0.16, 0.2); }
  }
  pontos(c, T) { const p = prefs.menosMov ? 0.5 : 0.5 + 0.5 * Math.sin(T * 3.5); for (const m of this.marcas) { c.strokeStyle = m.cor; c.globalAlpha = 0.55 + p * 0.45; c.lineWidth = 0.08; c.beginPath(); c.ellipse(m.x, m.y, 0.42 + p * 0.06, 0.28 + p * 0.04, 0, 0, 7); c.stroke(); c.globalAlpha = 1; const y = m.y - 0.75 - p * 0.08; c.fillStyle = m.cor; c.beginPath(); c.arc(m.x, y, 0.3, 0, 7); c.fill(); c.beginPath(); c.moveTo(m.x - 0.13, y + 0.25); c.lineTo(m.x, y + 0.48); c.lineTo(m.x + 0.13, y + 0.25); c.fill(); icCanvas(c, m.ic, m.x, y, 0.4, '#111', 2.6); } }
  efeitosVis(c, T) {
    for (const v of this.vis || []) {
      if (v === 'piscina') { const m = this.mapa.moveis.find((z) => z.t === 'piscina'), x = m.x + 1 + ((T * 1.8) % (m.w - 2)); c.strokeStyle = '#e8e8e8'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(x, m.y + m.h + 0.4); c.lineTo(x + 0.4, m.y + 1.6 + Math.sin(T * 3)); c.stroke(); c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(x + Math.sin(i * 5 + T * 3) * 0.8, m.y + 1.6 + Math.sin(T * 3) + Math.cos(i * 3 + T * 4) * 0.4, 0.09, 0, 7); c.fill(); } }
      if (v === 'regar') { c.fillStyle = '#9fe2ff'; for (let i = 0; i < 16; i++) { const k = (T * 1.6 + i / 16) % 1; c.beginPath(); c.arc(8.2 + i * 0.17, 33.4 + k * 0.9, 0.05, 0, 7); c.fill(); } const p = (T * 0.6) % 1; c.globalAlpha = 1 - p; for (const x of [8.4, 9.5, 10.5]) { c.fillStyle = '#ff8fc4'; c.beginPath(); c.arc(x, 34.2 - p * 0.7, 0.22, 0, 7); c.fill(); } c.globalAlpha = 1; }
      if (v === 'antena') { for (let i = 0; i < 3; i++) { const p = (T * 0.8 + i / 3) % 1; c.strokeStyle = `rgba(120,220,255,${1 - p})`; c.lineWidth = 0.09; c.beginPath(); c.arc(30, 38, 0.5 + p * 2.4, -2.4, -0.7); c.stroke(); } }
      if (v === 'scan') { const x = 27.9, y = 11.5, k = (Math.sin(T * 2.4) + 1) / 2; c.fillStyle = 'rgba(90,240,170,.22)'; c.fillRect(x - 0.65, y - 1.9, 1.3, 2); c.fillStyle = 'rgba(120,255,190,.9)'; c.fillRect(x - 0.7, y - 1.9 + k * 1.9, 1.4, 0.07); c.strokeStyle = 'rgba(120,255,190,.8)'; c.lineWidth = 0.06; c.beginPath(); c.ellipse(x, y, 0.8, 0.3, 0, 0, 7); c.stroke(); }
    }
  }
  sobre(c, T) {
    for (const e of this.efeitos) { const k = (T - e.t) / e.dur; if (k > 1) continue; if (e.k === 'alerta') { const p = (T * 1.4) % 1; c.strokeStyle = `rgba(255,216,77,${1 - p})`; c.lineWidth = 0.12; c.beginPath(); c.arc(e.x, e.y, 0.3 + p * 1.6, 0, 7); c.stroke(); this.seta(c, e.x, e.y, '#ffd84d'); } } this.efeitos = this.efeitos.filter((e) => T - e.t < e.dur);
    if (this.ras) this.seta(c, this.ras[1], this.ras[2], CORES[this.js.get(this.ras[0])?.v.cor] || '#fff', true); for (const m of this.marcas) if (m.guia) this.seta(c, m.x, m.y, m.cor);
  }
  seta(c, x, y, cor, sempre) { const e = this.eu || this.cam, d = Math.hypot(x - e.x, y - e.y), a = Math.atan2(y - e.y, x - e.x); if (d < 4 && !sempre) return; const r = Math.min(2.6, d * 0.7); c.save(); c.translate(e.x + Math.cos(a) * r, e.y - 0.6 + Math.sin(a) * r); c.rotate(a); c.fillStyle = cor; c.strokeStyle = '#111'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(0.35, 0); c.lineTo(-0.2, 0.25); c.lineTo(-0.07, 0); c.lineTo(-0.2, -0.25); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  // ---------- campo de visão ----------
  calculaCantos() { const m = this.mapa, L = []; const o = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? 1 : m.opaco[y * m.w + x] || (m.porta[y * m.w + x] >= 0 ? 2 : 0)); for (let y = 1; y < m.h; y++) for (let x = 1; x < m.w; x++) { const q = [o(x - 1, y - 1), o(x, y - 1), o(x - 1, y), o(x, y)]; if (new Set(q).size > 1 && !(q[0] === q[1] && q[2] === q[3]) && !(q[0] === q[2] && q[1] === q[3])) L.push([x, y]); } return L; }
  poligono(x, y, R) {
    const A = []; for (let i = 0; i < 90; i++) A.push((i / 90) * Math.PI * 2 - Math.PI); for (const [cx, cy] of this.cantos) { if (Math.abs(cx - x) > R || Math.abs(cy - y) > R) continue; const a = Math.atan2(cy - y, cx - x); A.push(a - 0.0008, a, a + 0.0008); }
    A.sort((a, b) => a - b); const tapa = (i, j) => this.nav.tapa(i, j); return A.map((a) => { const dx = Math.cos(a) * R, dy = Math.sin(a) * R; const k = this.nav.raio(x, y, x + dx, y + dy, tapa), d = Math.min(R, k * R + (k < 1 ? 0.75 : 0)); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
  }
  escuro(eu) {
    const { c, cv, est } = this, W = cv.width, H = cv.height, P = this.ppu; const noite = this.mapaId === 'condominio' && this.rel % 135 > 90;
    this.noite = (this.noite || 0) + ((noite ? 1 : 0) - (this.noite || 0)) * 0.02; if (this.noite > 0.02) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(16,20,66,${0.42 * this.noite})`; c.fillRect(0, 0, W, H); }
    if (!eu || !est.eu || est.fase === 'lobby' || !eu.vivo || est.fase === 'fim') return; this.visAtual += ((this.visAlvo || 7) - this.visAtual) * 0.12; const R = Math.min(this.visAtual, 26);
    const e = this.esc, ec = this.ec, q = 0.4, w = Math.ceil(W * q), h = Math.ceil(H * q); if (e.width !== w || e.height !== h) { e.width = w; e.height = h; } ec.setTransform(1, 0, 0, 1, 0, 0); ec.globalCompositeOperation = 'source-over'; ec.clearRect(0, 0, w, h); ec.fillStyle = 'rgba(6,7,14,.86)'; ec.fillRect(0, 0, w, h);
    ec.globalCompositeOperation = 'destination-out'; ec.setTransform(P * q, 0, 0, P * q, w / 2 - this.cam.x * P * q, h / 2 - this.cam.y * P * q); const ex = eu.x, ey = eu.y - 0.05; const pg = this.poligono(ex, ey, R); ec.beginPath(); pg.forEach(([x, y], i) => (i ? ec.lineTo(x, y) : ec.moveTo(x, y))); ec.closePath(); const g = ec.createRadialGradient(ex, ey, R * 0.72, ex, ey, R); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ec.fillStyle = g; ec.fill();
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(e, 0, 0, W, H);
  }
  distorce(W, H, T) { // Distorcedor: falha digital na tela; com "reduzir flashes" vira só um véu parado
    const e = this.est.eu; if (!e?.distor || e.distor < this.rel) return; const c = this.c; if (prefs.menosFlash) { c.fillStyle = 'rgba(70,40,120,.35)'; c.fillRect(0, 0, W, H); return; }
    for (let i = 0; i < 9; i++) { const s = Math.sin(Math.floor(T * 7) * 13.7 + i * 5.1) * 0.5 + 0.5, y = s * H, a = H * (0.02 + 0.05 * ((i * 7) % 5) / 5), d = (Math.sin(Math.floor(T * 7) + i * 3) * W) / 22; c.drawImage(this.cv, 0, y, W, a, d, y, W, a); c.fillStyle = i % 2 ? 'rgba(217,4,41,.16)' : 'rgba(0,220,255,.13)'; c.fillRect(0, y, W, a); }
  }
}
void t;
