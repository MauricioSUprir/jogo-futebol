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
