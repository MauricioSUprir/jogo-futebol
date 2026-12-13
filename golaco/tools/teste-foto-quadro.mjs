// teste-foto-quadro: a foto do autor do gol e das fichas da tela antes do jogo ENQUADRADA FOTO A FOTO pela caixa do rosto (item
// 112; revisão V2 do item 31; contrato "Comemoração do gol", parte "Cartão do autor"). O índice (assets/tm/fotos-quadro/<liga>.json,
// gerado fora do jogo por tools/rostos-reais/quadro_fotos.py com o YuNet) e as contas puras do js/tm-fotos.js (chaveDaFoto,
// quadroDaFoto, enquadrar, estiloQuadro), em Node, contra as fotos de verdade do TM (legacy-total-match/assets/jogadores).
//
//  Q1 o índice: uma liga por arquivo, o formato ("xxqqww"), o `n` de cada um, ≥ 98% das fotos do TM com o quadro, ≤ 16 KB cru por
//     liga (a partida baixa só as ligas das fotos dela) — e os quadros sem a foto (a foto tirada do TM: inofensivo), informativo.
//  Q2 o endereço → o quadro: o absoluto da edição pro (com ?v=), o caminho do TM, data:, outra pasta, fora do índice, o texto torto
//     e o rosto pequeno demais (null nos 5 últimos).
//  Q3 a foto sempre COBRE o quadro (nada vazio) e o aproximar ≤ QUADRO.zoomMax, em todas as fotos, no quadro do cartão (1:1) e no
//     da ficha (a moldura round(r × 0,9) × r: 0,87–0,89) e nos extremos 0,75 e 1,33.
//  Q4 no cartão e na ficha (o "cabeça e pescoço" das cartas da EA: o rosto ~50% da largura na régua do Haar, ~1,24× a do YuNet, e o
//     queixo a ~70% da altura; QUADRO.largura 0,40 e QUADRO.queixo 0,72), em ≥ 99% das fotos: (a) o QUEIXO a 0,69–0,75 da altura — ou
//     mais baixo com a foto presa pela borda de baixo (o rosto baixo na foto, o close: não há camisa abaixo dele); (b) a altura abaixo
//     do queixo (a gola e a camisa) ≤ 0,29; (c) o rosto (a caixa do YuNet) a 0,38–QUADRO.larguraMax (0,52: o rosto alto na foto
//     cresce para o queixo descer) da largura — ou maior com a foto no menor
//     tamanho que cobre o quadro (o close), ou menor com o aproximar no teto; (d) o rosto no meio (± 0,02) ou a foto presa pela borda
//     do lado. Informativo: quantas no alvo exato (o queixo 0,69–0,75 e o rosto 0,38–0,42).
//  Q5 antes → depois pela MESMA régua (o CSS de antes: o cartão object-position 50% 38% + scale(1,12) na origem 50% 40%; a ficha
//     50% 36% + scale(1,1) em 50% 38%): o queixo a 0,72 ± 0,05, quantas com ≥ 0,40 da altura abaixo do queixo (muita camisa) e a
//     largura do rosto, informativo.
//  Q6 o estilo da <img> (left/top/width/height em %, nada além) e null sem o quadro.
//  Q7 os índices pedidos pela página (criarQuadros, com um fetch de mentira): um pedido por liga (3 fotos da mesma liga), o 404 e o
//     JSON torto = null, o índice que não responde = null no prazo, a foto sem chave = null sem pedido nenhum.
// Na versão de antes (sem o índice nem as contas) REPROVA: Q1–Q4 e Q6.
//   node tools/teste-foto-quadro.mjs [--js <pasta>] [--fotos <pasta das fotos do TM>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const PASTA_Q = path.resolve(JS, '../assets/tm/fotos-quadro');
const PASTA_F = path.resolve(arg('--fotos', path.join(AQUI, '../../legacy-total-match/assets/jogadores')));
const res = [];
const reg = (nome, medido, alvo, ok, info = false) => res.push({ nome, medido, alvo, ok: !!ok, info });
const f3 = v => (Number.isFinite(v) ? v.toFixed(3) : String(v));
const pct = (a, n) => `${(100 * a / Math.max(1, n)).toFixed(1)}%`;
const quantil = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : NaN; };
const faixa = a => `p5 ${f3(quantil(a, 0.05))}, p50 ${f3(quantil(a, 0.5))}, p95 ${f3(quantil(a, 0.95))}`;

const TF = await import(pathToFileURL(path.join(JS, 'tm-fotos.js')).href).catch(() => null);
const temContas = !!TF && typeof TF.enquadrar === 'function' && typeof TF.quadroDaFoto === 'function';

// ---- Q1 o índice
const ligas = fs.existsSync(PASTA_Q) ? fs.readdirSync(PASTA_Q).filter(f => /^[a-z0-9]+\.json$/.test(f)).sort() : [];
const indices = {};
let torto = [], maior = 0, total = 0;
for (const f of ligas) {
  const txt = fs.readFileSync(path.join(PASTA_Q, f), 'utf8');
  maior = Math.max(maior, Buffer.byteLength(txt));
  let j = null;
  try { j = JSON.parse(txt); } catch (_) { torto.push(f); continue; }
  let n = 0;
  for (const [cl, js] of Object.entries(j?.clubes ?? {})) for (const [jg, v] of Object.entries(js)) {
    n++;
    if (!/^[a-z0-9-]+$/.test(cl) || !/^[a-z0-9-]+$/.test(jg) || typeof v !== 'string' || !/^[0-9a-f]{6}$/.test(v)) torto.push(`${f}:${cl}/${jg}`);
  }
  if (j?.v !== 1 || j?.n !== n) torto.push(`${f}: v ${j?.v}, n ${j?.n} × ${n}`);
  indices[f.slice(0, -5)] = j;
  total += n;
}
const fotos = fs.existsSync(PASTA_F) ? fs.readdirSync(PASTA_F).filter(f => /^[a-z0-9]+-[a-z0-9-]+__[a-z0-9-]+\.jpg$/.test(f)).sort() : [];
const ORIGEM = 'https://golaco.exemplo';
const urlDe = f => `${ORIGEM}/legacy-total-match/assets/jogadores/${f}?v=3`;
const comQuadro = [];
for (const f of fotos) {
  const u = urlDe(f);
  const q = temContas ? TF.quadroDaFoto(u, indices[TF.ligaDaChave(TF.chaveDaFoto(u))]) : null;
  if (q) comQuadro.push({ f, q });
}
const chavesFotos = new Set(fotos.map(f => f.slice(0, -4)));
let semFoto = 0;
for (const [l, j] of Object.entries(indices)) for (const [cl, js] of Object.entries(j.clubes ?? {})) for (const jg of Object.keys(js)) if (!chavesFotos.has(`${l}-${cl}__${jg}`)) semFoto++;
reg('Q1 o índice: uma liga por arquivo, o formato "xxqqww" e o n de cada um; ≥ 98% das fotos do TM com o quadro; ≤ 16 KB cru por liga',
  `${ligas.length} ligas, ${total} quadros${torto.length ? `; TORTOS ${torto.slice(0, 3).join(', ')}` : ''}; ${comQuadro.length} de ${fotos.length} fotos (${pct(comQuadro.length, fotos.length)}); o maior ${(maior / 1024).toFixed(1)} KB`,
  '≥ 1 liga, 0 tortos; ≥ 98%; ≤ 16 KB', ligas.length > 0 && !torto.length && fotos.length > 0 && comQuadro.length >= 0.98 * fotos.length && maior <= 16 * 1024);
reg('Q1b quadros sem a foto (a foto tirada do TM depois do índice: o endereço nunca é pedido)', `${semFoto}`, 'informativo', true, true);

// ---- Q2 o endereço → o quadro
if (!temContas) reg('Q2 o endereço → o quadro (js/tm-fotos.js quadroDaFoto)', 'sem as contas (versão de antes)', 'existe', false);
else {
  const ix = { v: 1, n: 3, clubes: { flamengo: { pedro: '80b26b', 'de-arrascaeta': 'zz0000', pequeno: '808010' } } };
  const casos = [
    ['absoluto da pro com ?v=', 'https://x.y/legacy-total-match/assets/jogadores/br-flamengo__pedro.jpg?v=2', true],
    ['o caminho do TM', 'assets/jogadores/br-flamengo__pedro.jpg', false],
    ['/assets/jogadores/ do TM', '/legacy-total-match/assets/jogadores/br-flamengo__pedro.jpg', true],
    ['data:', 'data:image/jpeg;base64,AAAA', false],
    ['outra pasta', 'https://x.y/legacy-total-match/assets/clubes/br-flamengo__pedro.jpg', false],
    ['fora do índice', 'https://x.y/legacy-total-match/assets/jogadores/br-flamengo__gabigol.jpg', false],
    ['o texto torto', 'https://x.y/legacy-total-match/assets/jogadores/br-flamengo__de-arrascaeta.jpg', false],
    ['o rosto < 0,10', 'https://x.y/legacy-total-match/assets/jogadores/br-flamengo__pequeno.jpg', false],
  ];
  const errados = casos.filter(([, u, tem]) => !!TF.quadroDaFoto(u, ix) !== tem).map(c => c[0]);
  const q = TF.quadroDaFoto(casos[0][1], ix);
  const okQ = q && Math.abs(q.x - 0x80 / 255) < 1e-9 && Math.abs(q.q - 0xb2 / 255) < 1e-9 && Math.abs(q.w - 0x6b / 255) < 1e-9;
  reg('Q2 o endereço → o quadro: o absoluto e o do TM com o quadro; o relativo, data:, outra pasta, fora do índice, torto e o rosto pequeno sem',
    `${casos.length - errados.length}/${casos.length}${errados.length ? ` (errados: ${errados.join(', ')})` : ''}; "80b26b" → x ${f3(q?.x)}, queixo ${f3(q?.q)}, largura ${f3(q?.w)}`,
    `${casos.length}/${casos.length}; 0,502 / 0,698 / 0,420`, !errados.length && okQ);
}

// ---- Q3, Q4, Q5: as contas em todas as fotos
const ASPECTOS = [['cartão', 1], ['ficha', (Math.round(40 * 0.9) - 3) / (40 - 3)]];
const EXTREMOS = [0.75, 4 / 3];
/** o CSS de antes (item 31): object-fit cover + object-position (px, py) + scale(s) na origem (ox, oy) — em frações do quadro */
function antes(asp, { px, py, s, ox, oy }) {
  const W = asp, H = 1, S0 = Math.max(W, H);
  const l0 = (W - S0) * px, t0 = (H - S0) * py;
  const l = ox * W + (l0 - ox * W) * s, t = oy * H + (t0 - oy * H) * s;
  return { l: 100 * l / W, t: 100 * t / H, lw: 100 * S0 * s / W, lh: 100 * S0 * s / H };
}
const CSS_ANTES = { 'cartão': { px: 0.5, py: 0.38, s: 1.12, ox: 0.5, oy: 0.40 }, ficha: { px: 0.5, py: 0.36, s: 1.1, ox: 0.5, oy: 0.38 } };
/** o rosto no quadro: a largura dele / a do quadro e o queixo / a altura */
const noQuadro = (e, q) => ({ larg: q.w * e.lw / 100, queixo: e.t / 100 + q.q * e.lh / 100 });
if (temContas && comQuadro.length) {
  // Q3
  let falhas = 0, maxZoom = 0, n = 0;
  for (const { q } of comQuadro) for (const asp of [...ASPECTOS.map(a => a[1]), ...EXTREMOS]) {
    const e = TF.enquadrar(q, asp);
    n++;
    const eps = 1e-6;
    const cobre = e && e.l <= eps && e.t <= eps && e.l + e.lw >= 100 - eps && e.t + e.lh >= 100 - eps && Math.abs(e.lw * asp - e.lh) < 1e-6;
    const zoom = e ? Math.max(e.lw / 100 * asp, e.lh / 100) / Math.max(asp, 1) : Infinity;
    maxZoom = Math.max(maxZoom, zoom);
    if (!cobre || zoom > TF.QUADRO.zoomMax + 1e-9) falhas++;
  }
  reg(`Q3 a foto cobre o quadro (nada vazio, quadrada) e o aproximar ≤ ${TF.QUADRO.zoomMax}: ${comQuadro.length} fotos × 4 quadros (cartão, ficha, 0,75, 1,33)`,
    `${n - falhas}/${n}; o maior aproximar ${f3(maxZoom)}×`, `${n}/${n}`, falhas === 0);
  // Q4 e Q5
  for (const [nome, asp] of ASPECTOS) {
    const larg = [], queixo = [], larg0 = [], queixo0 = [];
    for (const { q } of comQuadro) {
      const d = noQuadro(TF.enquadrar(q, asp), q), a = noQuadro(antes(asp, CSS_ANTES[nome]), q);
      larg.push(d.larg); queixo.push(d.queixo); larg0.push(a.larg); queixo0.push(a.queixo);
    }
    const na = (a, lo, hi) => a.filter(v => v >= lo && v <= hi).length;
    let a = 0, b = 0, c = 0, d = 0, exato = 0;
    const LMAX = TF.QUADRO.larguraMax;
    const eps = 1e-6;
    comQuadro.forEach(({ q }, i) => {
      const e = TF.enquadrar(q, asp), S = e.lh / 100, Sw = e.lw / 100;
      const presaBaixo = Math.abs(e.t + e.lh - 100) < 1e-6, cobreMin = Math.abs(S - Math.max(asp, 1)) < eps, teto = Math.abs(S - TF.QUADRO.zoomMax * Math.max(asp, 1)) < eps;
      const presaLado = Math.abs(e.l) < 1e-6 || Math.abs(e.l + e.lw - 100) < 1e-6;
      const cx = (e.l / 100 + q.x * Sw);
      if ((queixo[i] >= 0.69 && queixo[i] <= 0.75) || (queixo[i] > 0.75 && presaBaixo)) a++;
      if (1 - queixo[i] <= 0.29) b++;
      if ((larg[i] >= 0.38 - eps && larg[i] <= LMAX + eps) || (larg[i] > LMAX && cobreMin) || (larg[i] < 0.38 && teto)) c++;
      if (Math.abs(cx - 0.5) <= 0.02 || presaLado) d++;
      if (queixo[i] >= 0.69 && queixo[i] <= 0.75 && larg[i] >= 0.38 && larg[i] <= 0.42) exato++;
    });
    const N = comQuadro.length;
    reg(`Q4 ${nome} (${f3(asp)}): (a) o queixo a 0,69–0,75 ou a foto presa embaixo; (b) abaixo do queixo ≤ 0,29; (c) o rosto a 0,38–${f3(TF.QUADRO.larguraMax)} (o close maior, o teto menor); (d) no meio — cada um em ≥ 99% das fotos`,
      `(a) ${pct(a, N)} (b) ${pct(b, N)} (c) ${pct(c, N)} (d) ${pct(d, N)}; queixo ${faixa(queixo)}; rosto ${faixa(larg)}`, '≥ 99% em cada',
      [a, b, c, d].every(v => v >= 0.99 * N));
    reg(`Q4 ${nome}: no alvo exato (o queixo 0,69–0,75 e o rosto 0,38–0,42)`, pct(exato, N), 'informativo', true, true);
    const q5 = na(queixo, 0.67, 0.77), q50 = na(queixo0, 0.67, 0.77), muita = na(queixo, 0, 0.6), muita0 = na(queixo0, 0, 0.6);
    const abaixo = queixo.map(v => 1 - v), abaixo0 = queixo0.map(v => 1 - v);
    reg(`Q5 ${nome}: antes → depois pela mesma régua — o queixo a 0,72 ± 0,05; a altura abaixo do queixo (a gola e a camisa); a largura do rosto`,
      `queixo ${pct(q50, queixo0.length)} → ${pct(q5, queixo.length)}; ≥ 0,40 da altura abaixo do queixo (muita camisa) ${pct(muita0, queixo0.length)} → ${pct(muita, queixo.length)}; abaixo do queixo p50 ${f3(quantil(abaixo0, 0.5))} → ${f3(quantil(abaixo, 0.5))} (p95 ${f3(quantil(abaixo0, 0.95))} → ${f3(quantil(abaixo, 0.95))}); largura p50 ${f3(quantil(larg0, 0.5))} → ${f3(quantil(larg, 0.5))} (p5–p95 ${f3(quantil(larg0, 0.05))}–${f3(quantil(larg0, 0.95))} → ${f3(quantil(larg, 0.05))}–${f3(quantil(larg, 0.95))})`,
      'informativo', true, true);
  }
} else reg('Q3/Q4 as contas em todas as fotos', temContas ? `nenhuma foto com quadro (${fotos.length} fotos)` : 'sem as contas (versão de antes)', 'existem', false);

// ---- Q6 o estilo
if (temContas) {
  const s = TF.estiloQuadro({ x: 0.55, q: 0.66, w: 0.30 }, 1), s0 = TF.estiloQuadro(null, 1);
  const ok = typeof s === 'string' && /^left:-?[\d.]+%;top:-?[\d.]+%;width:[\d.]+%;height:[\d.]+%$/.test(s) && s0 === null;
  reg('Q6 o estilo da <img>: left/top/width/height em % e nada além; null sem o quadro', `"${s}"; sem: ${s0}`, 'só os 4; null', ok);
} else reg('Q6 o estilo da <img> (estiloQuadro)', 'sem as contas (versão de antes)', 'existe', false);

// ---- Q7 os índices pedidos pela página
if (temContas && typeof TF.criarQuadros === 'function') {
  const pedidos = [];
  const buscar = u => {
    pedidos.push(String(u));
    const l = String(u).match(/\/([a-z0-9]+)\.json$/)?.[1];
    if (l === 'br') return Promise.resolve({ ok: true, json: async () => ({ v: 1, n: 1, clubes: { flamengo: { pedro: '80b26b' } } }) });
    if (l === 'it') return Promise.resolve({ ok: true, json: async () => { throw new SyntaxError('torto'); } });
    if (l === 'en') return Promise.resolve({ ok: false, json: async () => null });
    return new Promise(() => {});
  };
  const Q = TF.criarQuadros('https://x.y/golaco/assets/tm/fotos-quadro/', 60, buscar);
  const u = (l, c, j) => `https://x.y/legacy-total-match/assets/jogadores/${l}-${c}__${j}.jpg`;
  const t0 = Date.now();
  const r = await Promise.all([Q.quadro(u('br', 'flamengo', 'pedro')), Q.quadro(u('br', 'flamengo', 'pedro')), Q.quadro(u('br', 'flamengo', 'outro')),
    Q.quadro(u('en', 'arsenal', 'saka')), Q.quadro(u('it', 'milan', 'leao')), Q.quadro(u('xx', 'mudo', 'ninguem')), Q.quadro('data:image/jpeg;base64,AAAA')]);
  const dt = Date.now() - t0;
  const porLiga = l => pedidos.filter(p => p.endsWith(`/${l}.json`)).length;
  const ok = !!r[0] && !!r[1] && r[2] === null && r.slice(3).every(v => v === null) && ['br', 'en', 'it', 'xx'].every(l => porLiga(l) === 1)
    && pedidos.length === 4 && pedidos[0].startsWith('https://x.y/golaco/assets/tm/fotos-quadro/') && dt >= 55 && Q.ligas().sort().join() === 'br,en,it,xx';
  reg('Q7 os índices da página (criarQuadros): 1 pedido por liga, o 404, o torto e o mudo (prazo) = null, a foto sem chave sem pedido',
    `${r.map(v => (v ? 'quadro' : 'null')).join(', ')}; pedidos ${pedidos.length} (${['br', 'en', 'it', 'xx'].map(l => `${l} ${porLiga(l)}`).join(', ')}); ${dt} ms; ligas ${Q.ligas().join(',')}`,
    'quadro, quadro, null × 5; 4 (1 cada); ≥ 55 ms', ok);
} else reg('Q7 os índices da página (criarQuadros)', 'sem as contas (versão de antes)', 'existe', false);

const larg = Math.max(...res.map(r => r.nome.length));
for (const r of res) console.log(`${r.info ? 'INFO    ' : r.ok ? 'PASSOU  ' : 'REPROVOU'}  ${r.nome.padEnd(larg)}  ${r.medido}   (alvo: ${r.alvo})`);
const ok = res.length > 0 && res.every(r => r.ok);
console.log(ok ? '\nteste-foto-quadro: PASSOU' : '\nteste-foto-quadro: REPROVOU');
process.exit(ok ? 0 : 1);
