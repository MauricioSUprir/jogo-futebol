// A PELE DOS CLOSES (Etapa 5.4; contrato "A pele dos closes — Etapa 5.4", PESQUISA-ETAPA5.md "Etapa 5.4 — a pele dos closes"):
// as contas PURAS de js/render/pele.js (as texturas da página e o gêmeo do shader) e de js/render/contato-cabeca.js. Node, sem
// navegador. Na base (sem os módulos) reprova tudo. A tela (a luz, o pescoço, a cintilação, o custo): teste-corpo-tela C28–C33;
// as folgas do item 49 nas poses do jogo: teste-ossos O10–O12.
//   P1 a LUT pré-integrada: a linha de curvatura zero é o Lambert (≤ 0,01); a leitura bilinear (lerLut, a conta do shader) bate
//      com a integral (≤ 0,006); a energia de cada canal (a integral em N·L) fica a ±3% da do Lambert em toda curvatura; no
//      terminador (N·L de −0,2 a 0,1) com κ ≥ 0,1/mm o vermelho ≥ o verde ≥ o azul e, na sombra (N·L ≤ 0), o vermelho
//      passa do Lambert (a luz que entra do lado aceso sai do lado escuro);
//   P2 a textura dos poros: periódica (o salto na borda da textura não passa do p99 dos saltos de dentro), a normal média
//      (0, 0, 1) (|xy| ≤ 0,01), o declive RMS de 0,03 a 0,12 e, no mip (a média de 2ᵏ × 2ᵏ), o comprimento da normal cai
//      (o Toksvig: |n| < 1) e o declive some (≤ 0,02 a 16 × 16 texels: de longe o relevo não cintila);
//   P3 o mapa do rosto: a ordem de Weyrich et al. 2006 (ρs: nariz > testa > bochecha > barba; m: nariz < bochecha < queixo);
//      os poros: nariz ≥ 0,85, lábios e pálpebras ≤ 0,12; as linhas: fundo ≥ 0,3 no sulco nasolabial e ≥ 0,2 na testa, ~0 no meio da
//      bochecha e da ponta do nariz; as regiões simétricas (u ↔ 1 − u) ≤ 2/255;
//   P4 o retângulo do mapa = o do forma-molde.json (rosto.ret) e o mPorUv a ±6% da UV da malha (a cabeça da LOD0 no rosto);
//   P5 o suor: sobe com o minuto e com o esforço; 0' parado ≤ 0,1; os lóbulos: o largo é a pele seca (o especular de sempre:
//      a rugosidade e o F0 do material do humano3d.js) e o fino (a oleosidade) tem peso 0 sem suor; na metade do 1º tempo com
//      esforço médio o especular sobe +30 a +80% (Seo et al. 2012: +34% depois de 5 min de corrida); o fino mais liso que o
//      largo, α do fino de 0,08 a 0,3;
//   P6 os geradores rendem (≥ 4 fatias cada: o tempo ocioso da página) e dão o mesmo resultado que a conta inteira;
//   P7 o contato da cabeça (render/contato-cabeca.js): com a bola no toque a pele encosta (|folga| ≤ 3 mm, pela tabela da
//      forma); longe (> toque + zona), segura com as duas mãos ou abaixo do queixo: nada; o deslocamento ≤ 6 cm;
//   P8 a pureza: pele.js e contato-cabeca.js sem three.js, DOM nem Math.random.
//   node tools/teste-pele.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tabelaTexto } from './lib/medidas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([nome, medido, meta, ok ? 'PASSOU' : 'REPROVOU']); if (!ok) falhas++; };
const f = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : String(v));
let P, CC;
try { P = await import(pathToFileURL(path.join(RAIZ, 'js/render/pele.js')).href); CC = await import(pathToFileURL(path.join(RAIZ, 'js/render/contato-cabeca.js')).href); }
catch (e) { reg('js/render/pele.js e js/render/contato-cabeca.js', 'não existem', 'existem', false); console.log(tabelaTexto(linhas)); process.exit(1); }

// ------------------------------------------------------------------------------------------------ P1 a LUT
{
  const L = P.lutPele();
  let e0 = 0, eL = 0, eE = 0, ordem = 0, nOrd = 0, vermelho = 0;
  for (let i = 0; i < L.w; i++) { const c = -1 + (2 * (i + 0.5)) / L.w; for (let q = 0; q < 3; q++) e0 = Math.max(e0, Math.abs((L.dados[i * 4 + q] / 255) ** 2 - Math.max(0, c))); }
  for (const k of [0.005, 0.02, 0.08, 0.2, 0.45]) for (const c of [-0.6, -0.25, -0.05, 0, 0.1, 0.3, 0.6, 0.95]) for (let q = 0; q < 3; q++)
    eL = Math.max(eL, Math.abs(P.lerLut(L, c, k, q) - P.difusaPreIntegrada(c, k, q)));
  // a energia: ∫ D(θ) sen θ dθ (a integral no hemisfério de N·L) contra a do Lambert
  for (const k of [0, 0.02, 0.1, 0.3, 0.5]) for (let q = 0; q < 3; q++) {
    let a = 0, b = 0;
    for (let i = 0; i < 400; i++) { const t = ((i + 0.5) / 400) * Math.PI, s = Math.sin(t); a += P.difusaPreIntegrada(Math.cos(t), k, q, 512) * s; b += Math.max(0, Math.cos(t)) * s; }
    eE = Math.max(eE, Math.abs(a / b - 1));
  }
  for (const k of [0.1, 0.2, 0.4]) for (const c of [-0.2, -0.1, 0, 0.05, 0.1]) {
    const r = P.difusaPreIntegrada(c, k, 0), g = P.difusaPreIntegrada(c, k, 1), b = P.difusaPreIntegrada(c, k, 2);
    nOrd++; if (r >= g - 1e-6 && g >= b - 1e-6) ordem++;
    if (c > 0 || r > 1e-4) vermelho++;
  }
  reg('P1 a LUT pré-integrada: κ = 0 é o Lambert; a leitura (o shader) × a integral; a energia por canal; o vermelho no terminador',
    `κ0 ${f(e0)}; leitura ${f(eL, 4)}; energia ±${f(eE * 100, 1)}%; R ≥ G ≥ B em ${ordem}/${nOrd}, o vermelho acima do Lambert em ${vermelho}/${nOrd}`,
    '≤ 0,01; ≤ 0,006; ≤ 3%; todos; todos', e0 <= 0.01 && eL <= 0.006 && eE <= 0.03 && ordem === nOrd && vermelho === nOrd);
}

// ------------------------------------------------------------------------------------------------ P2 os poros
{
  const N = 256, T = P.texturaPoros(N), nx = i => T[i * 4] / 127.5 - 1, ny = i => T[i * 4 + 1] / 127.5 - 1, nz = i => T[i * 4 + 2] / 127.5 - 1;
  let mx = 0, my = 0, rms = 0;
  for (let i = 0; i < N * N; i++) { mx += nx(i); my += ny(i); rms += nx(i) ** 2 + ny(i) ** 2; }
  mx /= N * N; my /= N * N; rms = Math.sqrt(rms / (N * N));
  // a periodicidade: o salto da normal entre colunas vizinhas — o da borda (N−1 → 0) contra os de dentro
  const saltos = [];
  let borda = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = y * N + x, b = y * N + ((x + 1) % N), d = Math.hypot(nx(a) - nx(b), ny(a) - ny(b));
    if (x === N - 1) borda = Math.max(borda, d); else saltos.push(d);
  }
  saltos.sort((a, b) => a - b);
  const p99 = saltos[Math.floor(0.99 * (saltos.length - 1))];
  // o mip: a média dos vetores em blocos de 2ᵏ (o que a GPU faz no generateMipmaps)
  const mip = k => {
    const s = 1 << k, out = [];
    for (let by = 0; by < N; by += s) for (let bx = 0; bx < N; bx += s) {
      let ax = 0, ay = 0, az = 0;
      for (let y = by; y < by + s; y++) for (let x = bx; x < bx + s; x++) { const i = y * N + x; ax += nx(i); ay += ny(i); az += nz(i); }
      out.push([ax / (s * s), ay / (s * s), az / (s * s)]);
    }
    const len = out.reduce((a, v) => a + Math.hypot(...v), 0) / out.length, dec = Math.sqrt(out.reduce((a, v) => a + v[0] ** 2 + v[1] ** 2, 0) / out.length);
    return { len, dec };
  };
  const m0 = mip(0), m2 = mip(2), m4 = mip(4);
  reg('P2 os poros: periódicos; a normal média; o declive RMS; no mip o |n| cai (Toksvig) e o relevo some de longe',
    `borda ${f(borda)} × p99 de dentro ${f(p99)}; média (${f(mx, 4)}, ${f(my, 4)}); RMS ${f(rms)}; |n| ${f(m0.len)} → ${f(m2.len)} → ${f(m4.len)}; declive a 16 texels ${f(m4.dec, 4)}`,
    '≤ p99; ≤ 0,01; 0,03–0,12; cai; ≤ 0,02',
    borda <= p99 + 1e-9 && Math.abs(mx) <= 0.01 && Math.abs(my) <= 0.01 && rms >= 0.03 && rms <= 0.12 && m2.len < m0.len && m4.len < m2.len && m4.dec <= 0.02);
}

// ------------------------------------------------------------------------------------------------ P3 o mapa do rosto
{
  const M = P.MARCOS, R = (u, v) => P.regiaoPele(u, v);
  const nariz = R(0.5, 0.675), testa = R(0.5, 0.795), boch = R(0.405, 0.655), barba = R(0.43, 0.555), queixo = R(0.5, 0.527);
  const labios = R(0.5, 0.594), palp = R(0.433, 0.721);
  const ordemRho = nariz.rho > testa.rho && testa.rho > boch.rho && boch.rho > barba.rho;
  const ordemM = nariz.m < boch.m && boch.m < queixo.m;
  // o sulco nasolabial: o meio da curva (a asa → o lado da boca); a testa: a linha do meio; o meio da bochecha e a ponta do nariz
  const nas = Math.max(...[0.43, 0.44, 0.445, 0.45].map(u => P.rugaEm(u, 0.615)));
  const tes = Math.max(...[0.785, 0.79, 0.795, 0.80].map(v => P.rugaEm(0.5, v)));
  const lisa = Math.max(P.rugaEm(M.maca[0], M.maca[1]), P.rugaEm(M.ponta[0], M.ponta[1]));
  // a simetria das regiões e dos poros (as linhas da testa ondulam: de propósito não são simétricas)
  const D = P.mapaRosto(128), [u0, , du] = P.PELE.ret;
  let assim = 0;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
    const a = (y * 128 + x) * 4, b = (y * 128 + (127 - x)) * 4;
    for (let q = 0; q < 3; q++) assim = Math.max(assim, Math.abs(D[a + q] - D[b + q]));
  }
  const simOk = Math.abs(u0 + du / 2 - 0.5) < 1e-9;
  reg('P3 o mapa: ρs e m na ordem de Weyrich 2006; os poros; as linhas finas; a simetria das regiões',
    `ρs nariz ${f(nariz.rho)} > testa ${f(testa.rho)} > bochecha ${f(boch.rho)} > barba ${f(barba.rho)}; m nariz ${f(nariz.m)} < bochecha ${f(boch.m)} < queixo ${f(queixo.m)}; poros nariz ${f(nariz.poros, 2)}, lábios ${f(labios.poros, 2)}, pálpebra ${f(palp.poros, 2)}; fundo nasolabial ${f(nas, 2)}, testa ${f(tes, 2)}, bochecha/nariz ${f(lisa, 2)}; assimetria ${assim}/255`,
    'em ordem; ≥ 0,85, ≤ 0,12, ≤ 0,12; ≥ 0,3, ≥ 0,2, ≤ 0,02; ≤ 2',
    ordemRho && ordemM && nariz.poros >= 0.85 && labios.poros <= 0.12 && palp.poros <= 0.12 && nas >= 0.3 && tes >= 0.2 && lisa <= 0.02 && assim <= 2 && simOk);
}

// ------------------------------------------------------------------------------------------------ P4 o retângulo e a UV
{
  let ret = null, mUv = NaN, medido = '';
  try {
    ret = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/rostos-reais/forma-molde.json'), 'utf8')).rosto?.ret ?? null;
    const CD = await import(pathToFileURL(path.join(RAIZ, 'js/render/corpo-dados.js')).href);
    const ind = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/jogador/corpo.json'), 'utf8'));
    const b = fs.readFileSync(path.join(RAIZ, 'assets/jogador/corpo.bin'));
    const h = CD.lerCorpo(ind, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).lods[0].partes.cabeca;
    let a3 = 0, a2 = 0;
    for (let t = 0; t < h.idx.length / 3; t++) {
      const [i0, i1, i2] = [h.idx[t * 3], h.idx[t * 3 + 1], h.idx[t * 3 + 2]];
      const u = [h.uv[i0 * 2], h.uv[i1 * 2], h.uv[i2 * 2]], v = [h.uv[i0 * 2 + 1], h.uv[i1 * 2 + 1], h.uv[i2 * 2 + 1]];
      const um = (u[0] + u[1] + u[2]) / 3, vm = (v[0] + v[1] + v[2]) / 3;
      if (!(um > 0.29 && um < 0.71 && vm > 0.465 && vm < 0.865)) continue;
      const p = k => [h.pos[k * 3], h.pos[k * 3 + 1], h.pos[k * 3 + 2]], A = p(i0), B = p(i1), C = p(i2);
      const e1 = B.map((x, q) => x - A[q]), e2 = C.map((x, q) => x - A[q]);
      a3 += Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) / 2;
      a2 += Math.abs((u[1] - u[0]) * (v[2] - v[0]) - (u[2] - u[0]) * (v[1] - v[0])) / 2;
    }
    mUv = Math.sqrt(a3 / a2);
    medido = `ret ${JSON.stringify(P.PELE.ret)} × molde ${JSON.stringify(ret)}; m por UV ${f(P.PELE.mPorUv)} × malha ${f(mUv)}`;
  } catch (e) { medido = e.message; }
  reg('P4 o retângulo do mapa = o do forma-molde.json; o mPorUv a ±6% da UV da cabeça no rosto', medido, 'igual; ±6%',
    !!ret && ret.every((x, i) => Math.abs(x - P.PELE.ret[i]) < 1e-6) && Math.abs(mUv / P.PELE.mPorUv - 1) <= 0.06);
}

// ------------------------------------------------------------------------------------------------ P5 o suor e os lóbulos
{
  const s0 = P.suorDe(0, 0), sm = P.suorDe(22, 0.5), sf = P.suorDe(95, 1), sn = P.suorDe(null, 0);
  let mono = true;
  for (let m = 0; m < 100; m += 5) for (let e = 0; e < 1; e += 0.25) if (P.suorDe(m + 5, e) < P.suorDe(m, e) - 1e-9 || P.suorDe(m, e + 0.25) < P.suorDe(m, e) - 1e-9) mono = false;
  const L0 = P.lobosPele(0.25, 0.265, 0), Lm = P.lobosPele(0.25, 0.265, sm), ganho = Lm.energia / L0.energia - 1;
  const a = [L0.rFino ** 2, Lm.rFino ** 2];
  // o lóbulo largo = o material do corpo (humano3d.js: o MeshStandardMaterial com a rugosidade e o F0 0,04 de sempre)
  const fonte = fs.readFileSync(path.join(RAIZ, 'js/render/humano3d.js'), 'utf8');
  const mr = /new THREE\.MeshStandardMaterial\(\{ roughness: ([0-9.]+), metalness: 0,/.exec(fonte);
  const seca = mr && +mr[1] === P.PELE.seca.rug && P.PELE.seca.f0 === 0.04 && L0.rLargo === P.PELE.seca.rug && L0.wFino === 0;
  reg('P5 o suor (o minuto e o esforço) e os lóbulos: a pele seca = o especular de sempre; na metade do 1º tempo o especular sobe; o fino mais liso',
    `0' ${f(s0, 2)}, sem jogo ${f(sn, 2)}, 22' com esforço 0,5 ${f(sm, 2)}, 95' ${f(sf, 2)}; monótono ${mono}; o largo ${mr ? mr[1] : '?'} × PELE.seca ${P.PELE.seca.rug}, o fino sem suor ${f(L0.wFino, 2)}; especular +${f(ganho * 100, 0)}%; α do fino ${a.map(x => f(x, 3)).join(' / ')}`,
    '≤ 0,1; sobe; iguais, 0; +30 a +80%; 0,08–0,3, cai',
    s0 <= 0.1 && sn <= 0.1 && sf >= 0.95 && mono && seca && ganho >= 0.3 && ganho <= 0.8 && L0.rFino < L0.rLargo && Lm.rFino < L0.rFino && a.every(x => x >= 0.08 && x <= 0.3));
}

// ------------------------------------------------------------------------------------------------ P6 os geradores em fatias
{
  const conta = g => { let n = 0, r = g.next(); while (!r.done) { n++; r = g.next(); } return { n, v: r.value }; };
  const a = conta(P.gerarLutPele()), b = conta(P.gerarTexturaPoros(256)), c = conta(P.gerarMapaRosto(256));
  const igual = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
  const ok = a.n >= 4 && b.n >= 4 && c.n >= 4 && igual(a.v.dados, P.lutPele().dados) && igual(b.v, P.texturaPoros(256)) && igual(c.v, P.mapaRosto(256));
  reg('P6 os geradores rendem (o tempo ocioso da página) e dão o mesmo que a conta inteira', `fatias: LUT ${a.n}, poros ${b.n}, mapa ${c.n}; iguais ${ok}`, '≥ 4 cada; iguais', ok);
}

// ------------------------------------------------------------------------------------------------ P7 o contato da cabeça
{
  // uma cabeça sintética: os vértices de uma esfera de 0,1 m em volta de (0, 1,65, 0) no repouso, S = a identidade
  const nv = 2000, pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    const z = 1 - (2 * (i + 0.5)) / nv, r = Math.sqrt(1 - z * z), t = i * 2.399963;
    pos[i * 3] = 0.1 * r * Math.cos(t); pos[i * 3 + 1] = 1.65 + 0.1 * z; pos[i * 3 + 2] = 0.1 * r * Math.sin(t);
  }
  const C = CC.criarContatoCabeca({ nv, pos }), K = CC.CONTATO;
  const S0 = new Float64Array(25 * 12);
  for (let b = 0; b < 25; b++) { S0[b * 12] = S0[b * 12 + 5] = S0[b * 12 + 10] = 1; }
  const J = { cabeca: 4, maoE: 7, maoD: 10 }, pose = new Float32Array(19 * 3);
  pose[4 * 3 + 1] = 1.65; pose[7 * 3 + 1] = 1.0; pose[10 * 3 + 1] = 1.0; pose[7 * 3 + 2] = -0.3; pose[10 * 3 + 2] = 0.3;
  const folgaDepois = (bola) => {
    const S = Float64Array.from(S0); C.aplicar(S, 0, pose, bola, J);
    const cx = S[4 * 12 + 3], cy = S[4 * 12 + 7] + 0, cz = S[4 * 12 + 11]; // o deslocamento da cabeça (S = identidade + t)
    return Math.hypot(bola.x - cx, bola.y - 1.65 - cy, bola.z - cz) - 0.11 - 0.1;
  };
  let pior = 0;
  // (dentro do toque e com |folga| < 6 cm: a bola a 0,17–0,26 m do centro de uma cabeça de 0,1 m)
  for (const [dx, dy, dz] of [[0, 0.24, 0], [0.18, 0.18, 0], [0.2, 0.06, 0.05], [0, 0.26, 0], [0, 0.17, 0], [0.12, 0.1, -0.1]]) pior = Math.max(pior, Math.abs(folgaDepois({ x: dx, y: 1.65 + dy, z: dz })));
  const t = b => { const S = Float64Array.from(S0); return C.aplicar(S, 0, pose, b, J); };
  const longe = t({ x: 0, y: 1.65 + K.toque + K.zona + 0.01, z: 0 });
  const baixo = t({ x: 0.05, y: 1.65 - 0.28, z: 0 });
  const p2 = Float32Array.from(pose); p2[7 * 3] = 0; p2[7 * 3 + 1] = 1.95; p2[7 * 3 + 2] = -0.12; p2[10 * 3] = 0; p2[10 * 3 + 1] = 1.95; p2[10 * 3 + 2] = 0.12;
  const S2 = Float64Array.from(S0), maos = C.aplicar(S2, 0, p2, { x: 0, y: 1.95, z: 0 }, J);
  const maxDesl = t({ x: 0, y: 1.65 + 0.299, z: 0 });
  reg('P7 o contato da cabeça no desenho: no toque a pele encosta; longe, abaixo do queixo e segurando com as mãos, nada; ≤ 6 cm',
    `|folga| depois ≤ ${f(pior * 1000, 1)} mm; longe ${f(longe, 4)}; abaixo ${f(baixo, 4)}; mãos ${f(maos, 4)}; o maior ${f(maxDesl * 100, 1)} cm`,
    '≤ 3 mm; 0; 0; 0; ≤ 6 cm', pior <= 0.003 && longe === 0 && baixo === 0 && maos === 0 && maxDesl <= K.max + 1e-9);
}

// ------------------------------------------------------------------------------------------------ P8 a pureza
{
  const ruins = [];
  for (const a of ['js/render/pele.js', 'js/render/contato-cabeca.js']) {
    const t = fs.readFileSync(path.join(RAIZ, a), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    if (/from\s+['"]three|document\.|window\.|Math\.random/.test(t)) ruins.push(a);
  }
  reg('P8 a pureza: sem three.js, DOM nem Math.random', ruins.length ? ruins.join(', ') : 'nenhum', 'nenhum', ruins.length === 0);
}

console.log(tabelaTexto(linhas));
process.exit(falhas ? 1 : 0);
