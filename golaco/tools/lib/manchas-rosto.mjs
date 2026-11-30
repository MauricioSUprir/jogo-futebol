// O detector de MANCHAS ESCURAS na pele lisa do rosto (v4 dos rostos reais, 29/11: o "V" escuro no meio da testa do Gustavo
// Gómez era um cacho de cabelo molhado da foto copiado na pele). Conta pura (sem DOM), a mesma do
// tools/rostos-reais/manchas.py: na textura da cabeça (RGBA, lado N, a linha 0 em cima), nas regiões de pele lisa do molde
// (assets/rostos-reais/forma-molde.json rosto.testa e rosto.macas, na UV), o L* de cada pixel contra a média LOCAL da região
// (a média dos pixels dela num quadrado de lado 2·RAIO·N, só os de dentro): os pixels ≥ LIMIAR L* mais escuros, juntos
// (vizinhança 8), formam uma mancha quando a área fica entre AREA e AREA_MAX da região e a profundidade média passa de PROF.
// O sombreado da foto (v4 guarda o simétrico) é suave: a média local o acompanha; o cacho, a franja e um borrão de
// processamento não.
export const MANCHAS = { RAIO: 0.06, LIMIAR: 18, AREA: 0.006, AREA_MAX: 0.06, PROF: 20 };

const lin = x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255));
const fY = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

/** O fecho convexo (cadeia monótona) de pontos [[x, y]]. */
function fecho(P) {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cruz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && cruz(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (hi.length >= 2 && cruz(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
/** A máscara (Uint8Array N²) do polígono (UV, v para cima) na imagem de lado N com a linha 0 em cima. */
function mascara(poli, N) {
  const P = poli.map(([u, v]) => [u * N, (1 - v) * N]), m = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [x1, y1] = P[i], [x2, y2] = P[j];
      if ((y1 > yc) !== (y2 > yc)) xs.push(x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(N - 1, Math.floor(xs[k + 1] - 0.5)); x++) m[y * N + x] = 1;
  }
  return m;
}
/** A soma num quadrado de lado 2r + 1 (a tabela de somas). */
function caixa(v, N, r) {
  const S = new Float64Array((N + 1) * (N + 1));
  for (let y = 0; y < N; y++) for (let x = 0, l = 0; x < N; x++) { l += v[y * N + x]; S[(y + 1) * (N + 1) + x + 1] = S[y * (N + 1) + x + 1] + l; }
  const o = new Float64Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(N, y + r + 1), x0 = Math.max(0, x - r), x1 = Math.min(N, x + r + 1);
    o[y * N + x] = S[y1 * (N + 1) + x1] - S[y0 * (N + 1) + x1] - S[y1 * (N + 1) + x0] + S[y0 * (N + 1) + x0];
  }
  return o;
}

/**
 * As manchas escuras de uma textura. rgba: Uint8(Clamped)Array N·N·4 (a linha 0 em cima), regioes: {testa, macas} do molde.
 * Devolve {regioes: [{nome, area, manchas: [{area, frac, prof}]}], pior: a maior fração de mancha (0 = nenhuma)}.
 */
export function manchasRosto(rgba, N, regioes, opc = MANCHAS) {
  const L = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const r = LIN[rgba[i * 4]], g = LIN[rgba[i * 4 + 1]], b = LIN[rgba[i * 4 + 2]];
    L[i] = 116 * fY(0.2126 * r + 0.7152 * g + 0.0722 * b) - 16;
  }
  const lista = [['testa', regioes.testa], ['maçã E', fecho(regioes.macas[0])], ['maçã D', fecho(regioes.macas[1])]];
  const r = Math.max(1, Math.round(opc.RAIO * N));
  const out = []; let pior = 0;
  const marca = opc.marca ? new Uint8Array(N * N) : null; // (só para olhar: os pixels das manchas)
  for (const [nome, poli] of lista) {
    const m = mascara(poli, N), area = m.reduce((a, x) => a + x, 0);
    const Lm = L.map((x, i) => x * m[i]);
    const soma = caixa(Lm, N, r), cont = caixa(m, N, r);
    const esc = new Uint8Array(N * N), prof = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) if (m[i]) { const ref = soma[i] / cont[i]; prof[i] = ref - L[i]; if (prof[i] >= opc.LIMIAR) esc[i] = 1; }
    const visto = new Uint8Array(N * N), manchas = [];
    for (let i = 0; i < N * N; i++) {
      if (!esc[i] || visto[i]) continue;
      const pilha = [i]; visto[i] = 1; let n = 0, p = 0;
      while (pilha.length) {
        const q = pilha.pop(); n++; p += prof[q];
        const x = q % N, y = (q - x) / N;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
          const k = yy * N + xx;
          if (esc[k] && !visto[k]) { visto[k] = 1; pilha.push(k); }
        }
      }
      const frac = n / Math.max(1, area);
      // LOCAL: entre AREA e AREA_MAX da região e, na média, ≥ PROF L* abaixo da pele em volta (a sombra larga de uma maçã
      // funda e a linha da barba que sobe na bochecha são da pessoa; o cacho na testa e o borrão de processamento são locais)
      if (frac >= opc.AREA && frac <= opc.AREA_MAX && p / n >= opc.PROF) {
        manchas.push({ area: n, frac: +frac.toFixed(4), prof: +(p / n).toFixed(1) });
        pior = Math.max(pior, frac);
        if (marca) for (let k = 0; k < N * N; k++) if (visto[k] === 1 && esc[k]) marca[k] = 1;
      }
      for (let k = 0; k < N * N; k++) if (visto[k] === 1) visto[k] = 2; // (a próxima mancha marca só os dela)
    }
    out.push({ nome, area, manchas });
  }
  return { regioes: out, pior, marca };
}

// ------------------------------------------------------------------------------------------------------- as MANCHAS v2
// v5 dos rostos reais (30/11; dono: "nas faces dos jogadores, tem algumas manchas ... as cores e rostos tem que ser iguais"): o
// detector de cima só via o escuro, na testa e nas maçãs, em pedaço de 0,6–6%; as manchas que sobraram eram outras — a órbita
// escura que passava do olho ("de panda"), o reflexo branco nas maçãs e no nariz, a grama VERDE e a bochecha VERMELHA da foto,
// o salpicado do ruído. A medida v2 (a MESMA conta de tools/rostos-reais/manchas2.py, o gêmeo em Python): na PELE do rosto (o
// oval do molde encolhido 6% da distância entre os cantos de fora dos olhos, sem os olhos com as pálpebras, as sobrancelhas, a
// boca e as narinas), o L*a*b* suavizado (σ 1,2% dessa distância: o poro e o grão saem), a referência LOCAL robusta (a média
// gaussiana de σ 12%, repesada 3 vezes contra o que fica longe dela) e o desvio ΔE*ab. A pele LISA: fora também o nariz inteiro
// (as laterais e a ponte) e a borda dos olhos até 9% (a dobra da pálpebra e a olheira) — o sombreado deles é a forma da cabeça
// que a foto traz (e o jogo também desenha), não mancha. Mancha = pixel da pele com ΔE > 8 — a pele
// de verdade varia 1–4 entre a testa e a bochecha (Xiao et al. 2017, 4 etnias, colorímetro) — em pedaço ligado de ≥ π(3%)²
// (≈ 4 mm); embaixo da base do nariz (a barba e a sombra dela) só conta o desvio CLARO ou de COR — e longe também do tom da pele
// de cima (ao lado da barba, a pele é "clara" contra a referência local, que é a barba). O salpicado = o desvio-padrão
// do L* na faixa fina (σ 0,5% → 2,5%) na pele de cima.
export const MANCHAS2 = { LIM: 8, AREA: 0.03, SIG_S: 0.012, SIG_R: 0.12, ITER: 3 };
export const REGIOES2 = {
  oval: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109],
  olhos: [[33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398]],
  sobrancelhas: [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]],
  labios: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185],
  narinas: [64, 98, 97, 2, 326, 327, 294, 240, 460, 79, 309, 166, 392, 75, 305],
  // o NARIZ inteiro (a ponte, as laterais e as asas: o sombreado dele é a forma, não mancha)
  nariz: [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 98, 327, 64, 294, 129, 358, 49, 279, 48, 278, 115, 344, 220, 440, 45, 275, 131, 360, 102, 331, 240, 460, 75, 305, 193, 417, 122, 351, 245, 465, 188, 412, 174, 399, 217, 437, 198, 420],
};

/** A transformada de distância euclidiana EXATA (Felzenszwalb e Huttenlocher 2012) de uma máscara: a distância de cada pixel ao
 * pixel com m = 1 mais perto (0 nele). */
function distancia(m, N) {
  const INF = 1e20, f = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) f[i] = m[i] ? 0 : INF;
  const d1 = (g, n, out) => {
    const v = new Int32Array(n), z = new Float64Array(n + 1);
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; out[q] = (q - v[k]) * (q - v[k]) + g[v[k]]; }
  };
  const g = new Float64Array(N), o = new Float64Array(N);
  for (let x = 0; x < N; x++) { for (let y = 0; y < N; y++) g[y] = f[y * N + x]; d1(g, N, o); for (let y = 0; y < N; y++) f[y * N + x] = o[y]; }
  for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) g[x] = f[y * N + x]; d1(g, N, o); for (let x = 0; x < N; x++) f[y * N + x] = Math.sqrt(o[x]); }
  return f;
}
const dilatar = (m, N, r) => { const d = distancia(m, N), o = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) o[i] = d[i] <= r ? 1 : 0; return o; };
const erodir = (m, N, r) => { const inv = m.map(x => 1 - x), d = distancia(inv, N), o = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) o[i] = d[i] > r ? 1 : 0; return o; };
/** O borrão gaussiano (σ em px) por 3 caixas seguidas (Wells 1986; as larguras de Kovesi 2010): o custo não depende do σ (o
 * gaussiano de verdade, com o σ de 27 px da referência, levava ~4 s por textura no navegador). A borda espelhada. */
function gauss(v, N, s) {
  const n = 3, wIdeal = Math.sqrt((12 * s * s) / n + 1);
  let wl = Math.floor(wIdeal); if (wl % 2 === 0) wl--;
  const wu = wl + 2, mIdeal = (12 * s * s - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4), m = Math.round(mIdeal);
  const raios = [0, 1, 2].map(i => ((i < m ? wl : wu) - 1) / 2);
  let a = Float64Array.from(v), b = new Float64Array(N * N);
  const ref = i => (i < 0 ? -i : i >= N ? 2 * N - 2 - i : i);
  const caixaH = (src, dst, r) => {
    const k = 1 / (2 * r + 1);
    for (let y = 0; y < N; y++) {
      const o = y * N; let acc = 0;
      for (let j = -r; j <= r; j++) acc += src[o + ref(j)];
      for (let x = 0; x < N; x++) { dst[o + x] = acc * k; acc += src[o + ref(x + r + 1)] - src[o + ref(x - r)]; }
    }
  };
  const caixaV = (src, dst, r) => {
    const k = 1 / (2 * r + 1);
    for (let x = 0; x < N; x++) {
      let acc = 0;
      for (let j = -r; j <= r; j++) acc += src[ref(j) * N + x];
      for (let y = 0; y < N; y++) { dst[y * N + x] = acc * k; acc += src[ref(y + r + 1) * N + x] - src[ref(y - r) * N + x]; }
    }
  };
  for (const r of raios) { if (r < 1) continue; caixaH(a, b, r); caixaV(b, a, r); }
  return a;
}
/** sRGB 8 bits → L*a*b* (D65), 3 canais em Float64Array. */
function paraLab(rgba, N) {
  const L = new Float64Array(N * N), A = new Float64Array(N * N), B = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const r = LIN[rgba[i * 4]], g = LIN[rgba[i * 4 + 1]], b = LIN[rgba[i * 4 + 2]];
    const X = (0.412453 * r + 0.35758 * g + 0.180423 * b) / 0.950456, Y = 0.212671 * r + 0.71516 * g + 0.072169 * b, Z = (0.019334 * r + 0.119193 * g + 0.950227 * b) / 1.088754;
    const fx = fY(X), fy = fY(Y), fz = fY(Z);
    L[i] = Y > 0.008856 ? 116 * fy - 16 : 903.3 * Y; A[i] = 500 * (fx - fy); B[i] = 200 * (fy - fz);
  }
  return [L, A, B];
}

/** A textura pela metade (a média de 2 × 2, como o INTER_AREA) até 256², e os marcos junto (o mesmo objeto para o mesmo de
 * entrada: o cache das máscaras). */
const CACHE_RED = new WeakMap();
function reduzir(rgba, N, marcos) {
  while (N > 256) {
    const M = N >> 1, o = new Uint8ClampedArray(M * M * 4);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) for (let c = 0; c < 4; c++) {
      const i = (2 * y * N + 2 * x) * 4 + c;
      o[(y * M + x) * 4 + c] = (rgba[i] + rgba[i + 4] + rgba[i + N * 4] + rgba[i + N * 4 + 4] + 2) >> 2;
    }
    let mk = CACHE_RED.get(marcos);
    if (!mk) { mk = {}; for (const [k, [x, y]] of Object.entries(marcos)) mk[k] = [x / 2, y / 2]; CACHE_RED.set(marcos, mk); }
    rgba = o; N = M; marcos = mk;
  }
  return { rgba, N, marcos };
}
/** As máscaras da pele (iguais para todos os rostos: os marcos do molde), uma vez por (N, marcos). */
const CACHE_MASC = new WeakMap();
function mascarasPele(N, marcos) {
  const c = CACHE_MASC.get(marcos)?.[N];
  if (c) return c;
  const P = i => marcos[i];
  const io = Math.hypot(P(33)[0] - P(263)[0], P(33)[1] - P(263)[1]);
  const poli = (idx, conv = true) => {
    const pts = idx.map(i => [P(i)[0] / N, 1 - P(i)[1] / N]);
    return mascara(conv ? fecho(pts) : pts, N);
  };
  const ou = (...ms) => { const o = new Uint8Array(N * N); for (const m of ms) for (let i = 0; i < N * N; i++) o[i] |= m[i]; return o; };
  const oval = erodir(poli(REGIOES2.oval, false), N, 0.06 * io);
  const olhosSobr = ou(dilatar(ou(poli(REGIOES2.olhos[0]), poli(REGIOES2.olhos[1])), N, 0.09 * io), dilatar(ou(poli(REGIOES2.sobrancelhas[0]), poli(REGIOES2.sobrancelhas[1])), N, 0.06 * io));
  const nar = dilatar(poli(REGIOES2.nariz), N, 0.05 * io);
  const fora = ou(olhosSobr, dilatar(poli(REGIOES2.labios), N, 0.05 * io), nar);
  const pele = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) pele[i] = oval[i] && !fora[i] ? 1 : 0;
  // a base do nariz (o 2) pela reta dos cantos de fora dos olhos: em cima, a pele sem barba
  let nx = -(P(263)[1] - P(33)[1]), ny = P(263)[0] - P(33)[0]; const nn = Math.hypot(nx, ny) || 1; nx /= nn; ny /= nn; if (ny < 0) { nx = -nx; ny = -ny; }
  const alta = new Uint8Array(N * N), cima = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, em = (x - P(2)[0]) * nx + (y - P(2)[1]) * ny < 0;
    alta[i] = pele[i] && em ? 1 : 0;
    cima[i] = oval[i] && !olhosSobr[i] && !nar[i] && em ? 1 : 0;   // (a cor da pele: corDaPele)
  }
  const r = { io, pele, alta, cima, altaEr: erodir(alta, N, 2) };
  CACHE_MASC.set(marcos, { ...(CACHE_MASC.get(marcos) ?? {}), [N]: r });
  return r;
}

/**
 * As manchas v2 de uma textura do retângulo do rosto (rgba N·N·4, a linha 0 em cima) com os marcos do molde em PIXELS dela
 * (marcos: {índice: [x, y]}). Devolve {frac (a fração da pele com mancha), n (os pedaços), salpicado (L*), p99 (ΔE), marca?}.
 */
export function manchasRosto2(rgba, N, marcos, opc = MANCHAS2) {
  // (a medida em 256²: as escalas são frações da distância entre os olhos — 4× menos conta; o gêmeo em Python faz o mesmo)
  if (N > 256) { const r = reduzir(rgba, N, marcos); rgba = r.rgba; N = r.N; marcos = r.marcos; }
  const { io, pele, alta } = mascarasPele(N, marcos);
  const lab = paraLab(rgba, N);
  const m = Float64Array.from(pele);
  const nb = (canais, w, s) => { const den = gauss(w, N, s); return canais.map(c => { const cw = new Float64Array(N * N); for (let i = 0; i < N * N; i++) cw[i] = c[i] * w[i]; const g = gauss(cw, N, s); for (let i = 0; i < N * N; i++) g[i] /= den[i] + 1e-6; return g; }); };
  const X = nb(lab, m, Math.max(0.6, opc.SIG_S * io));
  let w = m, ref = null;
  for (let it = 0; it < opc.ITER; it++) {
    ref = nb(X, w, opc.SIG_R * io);
    const w2 = new Float64Array(N * N);
    for (let i = 0; i < N * N; i++) { const d = Math.hypot(X[0][i] - ref[0][i], X[1][i] - ref[1][i], X[2][i] - ref[2][i]); w2[i] = m[i] * Math.exp(-((d / opc.LIM) ** 2)); }
    w = w2;
  }
  // embaixo (a barba): a referência local é a barba — o claro e a cor contam só longe também do TOM da pele de cima (a mediana)
  const tom = [0, 1, 2].map(c => { const a = []; for (let i = 0; i < N * N; i++) if (alta[i]) a.push(X[c][i]); a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 0; });
  const cand = new Uint8Array(N * N), dE = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (!pele[i]) continue;
    const dl = X[0][i] - ref[0][i], da = X[1][i] - ref[1][i], db = X[2][i] - ref[2][i];
    dE[i] = Math.hypot(dl, da, db);
    cand[i] = alta[i] ? (dE[i] > opc.LIM ? 1 : 0)
      : ((dl > opc.LIM && X[0][i] - tom[0] > opc.LIM) || (Math.hypot(da, db) > opc.LIM && Math.hypot(X[1][i] - tom[1], X[2][i] - tom[2]) > opc.LIM) ? 1 : 0);
  }
  const amin = Math.PI * (opc.AREA * io) ** 2, visto = new Uint8Array(N * N), marca = new Uint8Array(N * N);
  let n = 0, area = 0;
  for (let i = 0; i < N * N; i++) {
    if (!cand[i] || visto[i]) continue;
    const pilha = [i], comp = []; visto[i] = 1;
    while (pilha.length) {
      const q = pilha.pop(); comp.push(q);
      const x = q % N, y = (q - x) / N;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
        const k = yy * N + xx;
        if (cand[k] && !visto[k]) { visto[k] = 1; pilha.push(k); }
      }
    }
    if (comp.length >= amin) { n++; area += comp.length; for (const q of comp) marca[q] = 1; }
  }
  const npele = pele.reduce((a, x) => a + x, 0);
  // o salpicado: a faixa fina do L* na pele de cima (erodida 2 px)
  const Lf = nb([lab[0]], m, Math.max(0.5, 0.005 * io))[0], Lg = nb([lab[0]], m, 0.025 * io)[0];
  const aEr = mascarasPele(N, marcos).altaEr;
  let s1 = 0, s2 = 0, ns = 0;
  for (let i = 0; i < N * N; i++) if (aEr[i]) { const v = Lf[i] - Lg[i]; s1 += v; s2 += v * v; ns++; }
  const salpicado = ns ? Math.sqrt(Math.max(0, s2 / ns - (s1 / ns) ** 2)) : 0;
  const ds = []; for (let i = 0; i < N * N; i++) if (pele[i]) ds.push(dE[i]);
  ds.sort((a, b) => a - b);
  return { frac: area / Math.max(1, npele), n, salpicado, p99: ds.length ? ds[Math.floor(0.99 * (ds.length - 1))] : 0, marca: opc.marca ? marca : undefined };
}

/** Os marcos do molde (forma-molde.json rosto.marcos: {índice: [u, v]}, v para cima) em pixels do retângulo do rosto N × N. */
export function marcosNoRetangulo(marcosUv, ret, N) {
  const o = {};
  for (const [i, [u, v]] of Object.entries(marcosUv)) o[i] = [((u - ret[0]) / ret[2]) * N, (1 - (v - ret[1]) / ret[3]) * N];
  return o;
}

/** A cor mediana (L*a*b*) da pele de CIMA do rosto (a mesma máscara da v2, sem a barba): a cor do rosto contra o corpo. */
export function corDaPele(rgba, N, marcos) {
  if (N > 256) { const r = reduzir(rgba, N, marcos); rgba = r.rgba; N = r.N; marcos = r.marcos; }
  const { cima } = mascarasPele(N, marcos);
  const lab = paraLab(rgba, N), vs = [[], [], []];
  for (let i = 0; i < N * N; i++) if (cima[i]) for (let c = 0; c < 3; c++) vs[c].push(lab[c][i]);
  const med = a => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 0; };
  return vs.map(med);
}

/** O ΔE00 (CIEDE2000; Sharma, Wu e Dalal 2005) entre duas cores L*a*b*. */
export function deltaE00([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180, C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = a1 * (1 + G), a2p = a2 * (1 + G), C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h1p = (Math.atan2(b1, a1p) / rad + 360) % 360, h2p = (Math.atan2(b2, a2p) / rad + 360) % 360;
  const dL = L2 - L1, dC = C2p - C1p;
  let dh = h2p - h1p; if (C1p * C2p === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh / 2) * rad);
  const Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
  let hm = Math.abs(h1p - h2p) <= 180 ? (h1p + h2p) / 2 : (h1p + h2p + 360) / 2; if (C1p * C2p === 0) hm = h1p + h2p;
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const dth = 30 * Math.exp(-(((hm - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7));
  const SL = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cmp, SH = 1 + 0.015 * Cmp * T, RT = -Math.sin(2 * dth * rad) * Rc;
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
/** '#rrggbb' → L*a*b* (D65). */
export function hexLab(h) {
  const n = parseInt(String(h).replace('#', ''), 16), px = new Uint8Array([(n >> 16) & 255, (n >> 8) & 255, n & 255, 255]);
  const [L, A, B] = paraLab(px, 1);
  return [L[0], A[0], B[0]];
}
