// Servidor do INFILTRATED: arquivos do jogo, API de contas e o WebSocket das partidas, num processo só.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { randomBytes } from 'node:crypto'; import zlib from 'node:zlib';
import { WebSocketServer } from 'ws';
import { abrirBanco } from './banco.js'; import { criarContas, publica, FAIXAS, hash } from './contas.js'; import { Salas } from './salas.js'; import { limpaNome } from './filtro.js'; import { limpaVisual, VERSAO } from '../shared/config.js';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

function limitador(max, janela) { const m = new Map(); return (k) => { const a = Date.now(); if (m.size > 5000) for (const [q, l] of m) if (!l.some((t) => a - t < janela)) m.delete(q); const l = (m.get(k) || []).filter((t) => a - t < janela); l.push(a); m.set(k, l); return l.length <= max; }; }

export async function iniciar({ porta = process.env.PORT || 8080, banco, ritmo = 1, limites = true } = {}) {
  banco ||= await abrirBanco(); const contas = criarContas(banco), salas = new Salas({ banco, ritmo });
  // atrás do proxy da hospedagem, o último endereço do X-Forwarded-For é o que o proxy viu
  const ip = (req) => (process.env.PROXY === '1' ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() : '') || req.socket.remoteAddress;
  const limAuth = limitador(limites ? 12 : 1e9, 600e3), limCon = limitador(limites ? 40 : 1e9, 60e3), limApi = limitador(limites ? 120 : 1e9, 60e3);
  const cache = new Map();
  const corpo = (req) => new Promise((ok, no) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 10000) { no(Object.assign(new Error(), { k: 'e_dados', st: 413 })); req.destroy(); } }); req.on('end', () => { try { const o = JSON.parse(s || '{}'); ok(o && typeof o === 'object' ? o : {}); } catch { no(Object.assign(new Error(), { k: 'e_dados', st: 400 })); } }); req.on('error', no); });
  async function api(req, res, url) {
    const json = (st, o) => { res.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
    try {
      if (!limApi(ip(req))) return json(429, { erro: 'e_limite' });
      const r = url.pathname.slice(5), tk = (req.headers.authorization || '').replace(/^Bearer /, '');
      if (r === 'saude' && req.method === 'GET') return json(200, { ok: true, versao: VERSAO, banco: banco.tipo, ...salas.resumo() });
      if (['cadastrar', 'entrar', 'recuperar', 'apagar'].includes(r) && !limAuth(ip(req))) return json(429, { erro: 'e_limite' });
      if (req.method === 'POST' && ['cadastrar', 'entrar', 'recuperar'].includes(r)) return json(200, await contas[r](await corpo(req)));
      const c = await contas.porToken(tk); if (!c) return json(401, { erro: 'e_login' });
      if (r === 'eu' && req.method === 'GET') return json(200, { conta: publica(c) });
      if (r === 'historico' && req.method === 'GET') return json(200, { partidas: await banco.partidas(c.id) });
      if (req.method !== 'POST') return json(405, { erro: 'e_dados' });
      const d = await corpo(req);
      if (r === 'mudar') return json(200, { conta: await contas.mudar(c.id, d) });
      if (r === 'sair') { await contas.sair(tk); return json(200, {}); }
      if (r === 'apagar') { await contas.apagar(tk, d.senha); return json(200, {}); }
      json(404, { erro: 'e_dados' });
    } catch (e) { if (!e.k) console.error('api', url.pathname, e.message); json(e.st || 500, { erro: e.k || 'e_servidor' }); }
  }
  const srv = http.createServer((req, res) => {
    let url; try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400); return res.end(); }
    if (url.pathname.startsWith('/api/')) return api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    let p; try { p = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }
    if (p.includes('\0')) { res.writeHead(404); return res.end(); } if (p === '/') p = '/index.html';
    const f = path.normalize(p.startsWith('/shared/') ? path.join(RAIZ, p) : path.join(RAIZ, 'client', p));
    if (!f.startsWith(path.join(RAIZ, 'client') + path.sep) && !f.startsWith(path.join(RAIZ, 'shared') + path.sep)) { res.writeHead(404); return res.end(); }
    fs.stat(f, (e, st) => {
      if (e || !st.isFile()) { res.writeHead(404); return res.end('404'); }
      const tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`, ext = path.extname(f);
      const h = { 'content-type': TIPOS[ext] || 'application/octet-stream', etag: tag, 'cache-control': ext === '.woff2' ? 'public, max-age=2592000' : 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': CSP };
      if (req.headers['if-none-match'] === tag) { res.writeHead(304, h); return res.end(); }
      const gz = /gzip/.test(req.headers['accept-encoding'] || '') && /\.(js|css|html|json|svg|webmanifest)$/.test(ext), k = f + tag + gz;
      const fim = (b) => { if (gz) h['content-encoding'] = 'gzip'; h.vary = 'accept-encoding'; h['content-length'] = b.length; res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : b); };
      if (cache.has(k)) return fim(cache.get(k));
      fs.readFile(f, (e2, b) => { if (e2) { res.writeHead(500); return res.end(); } if (gz) b = zlib.gzipSync(b); cache.set(k, b); fim(b); });
    });
  });
  const wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 16384, perMessageDeflate: false });
  const visitantes = new Map(); // token do visitante -> identidade (para a reconexão)
  const doUsuario = new Map(); // id -> sala em que está
  wss.on('connection', (ws, req) => {
    if (!limCon(ip(req))) return ws.close(1013);
    const con = { ws, vivo: true, u: null, manda: (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, quadro: (m) => { if (ws.readyState === 1 && ws.bufferedAmount < 65536) ws.send(JSON.stringify(m)); } };
    let ficha = 60, ult = Date.now(); ws.con = con;
    ws.on('pong', () => { con.vivo = true; }); ws.on('error', () => {});
    ws.on('close', () => { const s = con.u && doUsuario.get(con.u.id); if (s) s.caiu(con.u.id, con); });
    let fila = Promise.resolve();
    ws.on('message', (b) => {
      const a = Date.now(); ficha = Math.min(60, ficha + ((a - ult) / 1000) * 30); ult = a; if (--ficha < 0) { if (ficha < -200) ws.close(1008); return; }
      let d; try { d = JSON.parse(b); } catch { return; } if (!d || typeof d !== 'object' || typeof d.t !== 'string') return;
      fila = fila.then(() => trata(d)).catch((e) => { console.error('ws', d.t, e); con.manda({ t: 'erro', k: 'e_servidor' }); });
    });
    async function trata(d) {
      if (d.t === 'ping') return con.manda({ t: 'pong', c: d.c });
      if (d.t === 'oi') {
        if (d.versao !== VERSAO) return con.manda({ t: 'erro', k: 'e_versao' });
        const c = d.conta ? await contas.porToken(d.conta) : null; let u;
        if (c) u = { id: 'c' + hash(c.id).slice(0, 12), nome: c.nome, visual: limpaVisual(c.visual), conta: c.id, faixa: c.faixa };
        else {
          let tk = typeof d.token === 'string' && visitantes.has(d.token) ? d.token : null; const nome = limpaNome(d.nome) || 'Visitante' + (100 + Math.floor(Math.random() * 900)), faixa = FAIXAS.includes(d.faixa) ? d.faixa : 'menor';
          if (!tk) { tk = randomBytes(24).toString('base64url'); visitantes.set(tk, { id: 'v' + randomBytes(6).toString('hex') }); }
          const v = visitantes.get(tk); Object.assign(v, { nome, visual: limpaVisual(d.visual), faixa, visto: Date.now() }); u = { ...v, conta: null, token: tk };
        }
        const velho = con.u && doUsuario.get(con.u.id); if (velho && con.u.id !== u.id) { velho.sai(con.u.id); doUsuario.delete(con.u.id); }
        con.u = u; u.con = con; con.manda({ t: 'oi', id: u.id, nome: u.nome, token: u.token, conta: c ? publica(c) : null, contaInvalida: !!d.conta && !c, faixa: u.faixa });
        const s = doUsuario.get(u.id); if (s && salas.m.get(s.codigo) === s && s.membros.has(u.id)) s.volta(u); else { doUsuario.delete(u.id); con.manda({ t: 'semSala' }); } return;
      }
      const u = con.u; if (!u) return; let s = doUsuario.get(u.id); if (s && (!s.membros.has(u.id) || salas.m.get(s.codigo) !== s)) { doUsuario.delete(u.id); s = null; }
      if (s && s.membros.get(u.id).con !== con) return con.manda({ t: 'outraAba' });
      const entra = (x, pl) => { if (s && s !== x) { s.sai(u.id); doUsuario.delete(u.id); } const e = x.entra(u, pl); if (e) return con.manda({ t: 'erro', k: e }); doUsuario.set(u.id, x); };
      switch (d.t) {
        case 'lista': return con.manda({ t: 'lista', salas: salas.lista(d.f || {}) });
        case 'criar': { const x = salas.cria(d.config, d.publica); return x ? entra(x) : con.manda({ t: 'erro', k: 'e_lotado' }); }
        case 'entrar': { const x = salas.m.get(String(d.codigo || '').trim().toUpperCase()); return x ? entra(x, !!d.plateia) : con.manda({ t: 'erro', k: 'e_codigoSala' }); }
        case 'rapida': { const l = salas.lista(d.f || {}); const x = l.length ? salas.m.get(l[0].codigo) : salas.cria({ ...(d.f?.mapa && { mapa: d.f.mapa }), ...(d.f?.modo && { modo: d.f.modo }) }, true); return x ? entra(x) : con.manda({ t: 'erro', k: 'e_lotado' }); }
        case 'visual': u.visual = limpaVisual(d.visual);
      }
      if (s) { s.pede(s.membros.get(u.id), d); if (d.t === 'sair') { doUsuario.delete(u.id); con.manda({ t: 'semSala', saiu: true }); } }
    }
  });
  const bat = setInterval(() => {
    for (const ws of wss.clients) { if (!ws.con) continue; if (!ws.con.vivo) { ws.terminate(); continue; } ws.con.vivo = false; ws.ping(); }
    const a = Date.now(); for (const [k, v] of visitantes) if (a - v.visto > 864e5 && !doUsuario.has(v.id)) visitantes.delete(k);
    for (const [id, s] of doUsuario) if (salas.m.get(s.codigo) !== s || !s.membros.has(id)) doUsuario.delete(id);
  }, 15000);
  await new Promise((ok) => srv.listen(porta, ok));
  return { porta: srv.address().port, salas, banco, async fecha() { clearInterval(bat); salas.fecha(); for (const w of wss.clients) w.terminate(); wss.close(); await new Promise((ok) => srv.close(ok)); await banco.fecha(); } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await iniciar(); console.log(`INFILTRATED ${VERSAO} na porta ${s.porta} (banco: ${s.banco.tipo})`);
  // o servidor não guarda partidas em disco: avisa quem está jogando antes de sair
  process.on('SIGTERM', async () => { for (const x of s.salas.m.values()) x.todos({ t: 'manutencao' }); setTimeout(() => process.exit(0), 800); });
}
