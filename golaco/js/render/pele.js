// A PELE DOS CLOSES (Etapa 5.4; contrato "A pele dos closes — Etapa 5.4", PESQUISA-ETAPA5.md "Etapa 5.4 — a pele dos
// closes"). PURO (sem three.js nem DOM): o mesmo código monta as texturas na página e confere as contas em Node
// (tools/teste-pele.mjs). Só desenho, só no corpo humano (render/humano3d.js): nada daqui entra na simulação.
//   - LUT da pele pré-integrada (Penner e Borshukov, GPU Pro 2, 2011): a luz difusa de cada canal pela curvatura da
//     superfície e pelo N·L, integrada com o perfil de difusão da pele em soma de 6 gaussianas (d'Eon e Luebke, GPU Gems 3
//     cap. 14, 2007; d'Eon, Luebke e Enderton, EGSR 2007): o vermelho espalha mais, o terminador fica macio e quente;
//   - TEXTURA DE POROS (feita aqui, CC0): um pedaço de 16 mm × 16 mm de pele que se repete pela UV da cabeça — poros
//     (covinhas), a rede de sulcos finos (as células de Voronoi) e a ondulação larga; a normal em RGB SEM normalizar depois
//     do mip (o comprimento dá a variância: Toksvig 2005, "Mipmapping normal maps") e a cavidade em A;
//   - MAPA DO ROSTO (o retângulo do rosto da UV da cabeça, o mesmo `ret` do forma-molde.json): por região a refletância
//     especular e a rugosidade medidas por Weyrich et al. 2006 (149 rostos: a testa e o nariz mais oleosos, o nariz o mais
//     liso), o peso dos poros e a ALTURA das linhas finas (a testa, a glabela, os pés de galinha, a pálpebra de baixo, o
//     sulco nasolabial e o mentolabial), pelos marcos do MediaPipe na UV da cabeça (tools/rostos-reais/molde.py);
//   - O SUOR: o brilho sobe com o tempo de jogo e com o esforço (o esforço lento do rosto vivo): Seo et al. 2012 (SIGGRAPH,
//     pôster) mediram a refletância especular do rosto de 0,18 → 0,24 (+34%) depois de 5 min de corrida;
//   - as contas do shader em JS (os lóbulos, o Toksvig, a curvatura, a leitura da LUT) para os testes.

/** Todas as constantes da pele (o shader recebe por uniform as que mudam por qualidade). */
export const PELE = {
  // o perfil de difusão da pele (d'Eon e Luebke 2007, a pele de 3 camadas): [variância (mm²), peso R, G, B]; cada canal soma 1
  perfil: [
    [0.0064, 0.233, 0.455, 0.649], [0.0484, 0.100, 0.336, 0.344], [0.187, 0.118, 0.198, 0.0],
    [0.567, 0.113, 0.007, 0.007], [1.99, 0.358, 0.004, 0.0], [7.41, 0.078, 0.0, 0.0],
  ],
  // a LUT: x = N·L de −1 a 1; y = √(κ / kMax), κ = 1/r em 1/mm (o raio de curvatura da superfície; 0 = plana)
  lut: { nl: 64, nk: 32, kMax: 0.5, passos: 256 },
  // a normal do DIFUSO por canal: quanto de cada canal está nas gaussianas mais largas que um poro (σ ≥ 0,2 mm: da 2ª em
  // diante) — essa parte da luz "não vê" o poro (a luz que sai do poro entrou ao lado dele); o especular vê tudo
  borra: [0.767, 0.545, 0.351],
  // o especular em DOIS lóbulos (o "dual specular" do Unreal, o perfil de subsuperfície: um largo e um fino):
  //  - o LARGO é a pele SECA: o especular de sempre do material (`seca`: a rugosidade 0,78 e F0 0,04 do humano3d.js; 0,78 é o
  //    × 1,30 do Unreal numa pele com m ≈ 0,36) — a luz com que os rostos do #658 foram calibrados contra as fotos;
  //  - o FINO é a oleosidade e o suor: a rugosidade √m × `lobo.fino` (0,75) pela região de Weyrich et al. 2006 (fig. 15: m
  //    0,24–0,32), F0 0,028 (n ≈ 1,4: d'Eon e Luebke 2007), × ρs ÷ `rhoRef` da região (ρs 0,20–0,34), com o peso do suor.
  //  Medido (PESQUISA-ETAPA5.md, Etapa 5.4, §4): todo brilho a mais no rosto ao sol com a pele seca baixava a semelhança com as
  //  fotos (os dois lóbulos de Weyrich desde o apito: SFace −0,012, SSIM −0,010) — o começo do jogo fica com a pele de antes e
  //  o suor traz o brilho das fotos de jogadores em jogo.
  f0: 0.028,
  seca: { rug: 0.78, f0: 0.04 },
  lobo: { fino: 0.75 },
  // ρs de referência (o do modelo de microfacetas de sempre: ρs 0,25 ≡ a escala 1 do BRDF do three.js com o mesmo F0)
  rhoRef: 0.25,
  // o olho (a córnea: n 1,376 → F0 0,025; lisa e molhada)
  olho: { f0: 0.025, rug: 0.12 },
  // o suor s (0–1) = base + jogo × suave(0 → `minutos`) + esforco × o esforço lento do rosto vivo (base 0: no apito, parado, a
  // pele seca — com 0,06 o lóbulo fino já no apito baixava a semelhança dos 127: SFace −0,003, Etapa 5.4 §4); o peso do lóbulo
  // fino = `fino` × s (na metade do 1º tempo com esforço médio, s ≈ 0,31: o especular +32%, como os +34% de Seo et al. 2012
  // depois de 5 min de corrida; no fim do jogo, ~+100%), o fino mais liso × (1 − liso·s); o corpo com `corpo` do suor do rosto
  suor: { fino: 1.5, liso: 0.25, corpo: 0.6, base: 0, jogo: 0.66, minutos: 75, esforco: 0.34 },
  // o tamanho do pedaço de pele da textura de poros (m) e a UV da cabeça no rosto (m por unidade da UV, medida na malha:
  // tools/teste-pele.mjs a confere)
  ladoPoros: 0.016, mPorUv: 0.587,
  // o retângulo do rosto na UV da cabeça (v para cima): o mesmo do forma-molde.json rosto.ret
  ret: [0.29, 0.465, 0.42, 0.40],
  // a profundidade das linhas (mm) e o "liga" do relevo por qualidade (o shader lê uPeleDet)
  rugaMm: 0.45,
  // a normal de detalhe: a força dos poros e das rugas (multiplica o gradiente métrico)
  forca: { poros: 0.55, rugas: 0.85 },
  // o anti-serrilhado do especular (Tokuyoshi e Kaplanyan 2019; o "specular anti-aliasing" do Filament): a variância da
  // normal na tela (σ² 0,25) e o teto do α² somado
  aaVar: 0.25, aaTeto: 0.18,
};

// ------------------------------------------------------------------------------------------------ difusão (a LUT)
/** O perfil R(d) de um canal (0 R, 1 G, 2 B) a d mm (a soma de gaussianas 2D normalizadas). */
export function perfil(d, canal) {
  let s = 0;
  for (const g of PELE.perfil) { const v = g[0], w = g[1 + canal]; if (w) s += (w * Math.exp((-d * d) / (2 * v))) / (2 * Math.PI * v); }
  return s;
}
/**
 * A luz difusa pré-integrada (Penner 2011): a média de max(0, cos(θ + x)) num anel de raio r = 1/κ mm, pesada pelo perfil
 * na distância da corda 2r·sen(x/2), x de −π a π. cosT = N·L; kappa em 1/mm. κ = 0 devolve max(0, N·L) (a pele plana).
 */
export function difusaPreIntegrada(cosT, kappa, canal, passos = PELE.lut.passos) {
  const t = Math.acos(Math.max(-1, Math.min(1, cosT)));
  if (kappa <= 1e-6) return Math.max(0, cosT);
  const r = 1 / kappa;
  let num = 0, den = 0;
  for (let i = 0; i < passos; i++) {
    const x = -Math.PI + ((i + 0.5) / passos) * 2 * Math.PI;
    const w = perfil(2 * r * Math.abs(Math.sin(x / 2)), canal);
    num += Math.max(0, Math.cos(t + x)) * w; den += w;
  }
  return den > 0 ? num / den : Math.max(0, cosT);
}
/** A curvatura (1/mm) de uma linha da LUT e a linha de uma curvatura (y = √(κ/kMax)). */
export const kDaLinha = y => PELE.lut.kMax * y * y;
export const linhaDoK = k => Math.sqrt(Math.max(0, Math.min(1, k / PELE.lut.kMax)));
/**
 * A LUT (nl × nk texels RGBA8, linha 0 = κ 0): RGB = √(difusa) de cada canal (a raiz dá precisão no escuro do 8 bits; o
 * shader eleva ao quadrado), A = 255. Os centros dos texels: x = −1 + 2(i + 0,5)/nl.
 */
export function lutPele(nl = PELE.lut.nl, nk = PELE.lut.nk, passos = PELE.lut.passos) { return terminar(gerarLutPele(nl, nk, passos)); }
export function* gerarLutPele(nl = PELE.lut.nl, nk = PELE.lut.nk, passos = PELE.lut.passos) {
  const d = new Uint8Array(nl * nk * 4), cx = new Float64Array(passos), sx = new Float64Array(passos), w = new Float64Array(passos * 3);
  for (let i = 0; i < passos; i++) { const x = -Math.PI + ((i + 0.5) / passos) * 2 * Math.PI; cx[i] = Math.cos(x); sx[i] = Math.sin(x); }
  for (let j = 0; j < nk; j++) {
    const k = kDaLinha((j + 0.5) / nk), r = 1 / k, den = [0, 0, 0];
    // os pesos do anel (a corda 2r·sen(x/2)) só dependem da curvatura: uma vez por linha
    for (let i = 0; i < passos; i++) {
      const x = -Math.PI + ((i + 0.5) / passos) * 2 * Math.PI, dd = 2 * r * Math.abs(Math.sin(x / 2));
      for (let q = 0; q < 3; q++) { const v = perfil(dd, q); w[i * 3 + q] = v; den[q] += v; }
    }
    for (let i = 0; i < nl; i++) {
      const c = -1 + (2 * (i + 0.5)) / nl, sn = Math.sqrt(Math.max(0, 1 - c * c)), o = (j * nl + i) * 4;
      const num = [0, 0, 0];
      // cos(t + x) = cos t cos x − sen t sen x
      for (let p = 0; p < passos; p++) { const v = c * cx[p] - sn * sx[p]; if (v > 0) { num[0] += v * w[p * 3]; num[1] += v * w[p * 3 + 1]; num[2] += v * w[p * 3 + 2]; } }
      for (let q = 0; q < 3; q++) d[o + q] = Math.round(255 * Math.sqrt(Math.max(0, Math.min(1, den[q] > 0 ? num[q] / den[q] : Math.max(0, c)))));
      d[o + 3] = 255;
    }
    yield;
  }
  return { w: nl, h: nk, dados: d };
}
/** A leitura da LUT como a GPU (bilinear com o texel na borda, o quadrado da raiz): o gêmeo do shader (testes). */
export function lerLut(lut, cosT, kappa, canal) {
  const x = Math.max(0, Math.min(lut.w - 1, (cosT * 0.5 + 0.5) * lut.w - 0.5)), y = Math.max(0, Math.min(lut.h - 1, linhaDoK(kappa) * lut.h - 0.5));
  const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(lut.w - 1, x0 + 1), y1 = Math.min(lut.h - 1, y0 + 1), fx = x - x0, fy = y - y0;
  const L = (i, j) => lut.dados[(j * lut.w + i) * 4 + canal] / 255;
  const v = (L(x0, y0) * (1 - fx) + L(x1, y0) * fx) * (1 - fy) + (L(x0, y1) * (1 - fx) + L(x1, y1) * fx) * fy;
  return v * v;
}

// ------------------------------------------------------------------------------------------------ os poros (a textura)
/** sfc32 curto (a semente fixa: a textura é a mesma em todo aparelho). */
function rng(s) {
  let a = 0x9e3779b9 ^ s, b = 0x243f6a88, c = 0xb7e15162, d = s | 1;
  return () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; };
}
/**
 * A ALTURA da pele (mm) num pedaço de PELE.ladoPoros, periódica, em lado × lado texels (Float32Array, linha 0 = v 0):
 * os poros (covinhas de raio 0,05–0,11 mm e 0,02–0,06 mm de fundo, ~75 por cm²: entre os visíveis, ~10–90 por cm², e todos,
 * 200–300 por cm², de Flament et al. 2015), a rede de sulcos (a distância à borda das células de Voronoi de ~0,45 mm, 0,012 mm de fundo; a microrrede da
 * pele, Cula et al. 2005) e a ondulação larga (ruído de valor em 3 oitavas, ±0,008 mm).
 */
export function alturaPoros(lado = 256, semente = 7) { return terminar(gerarAlturaPoros(lado, semente)); }
/** O gerador da altura (rende a cada bloco de 16 linhas: as fatias do tempo ocioso). */
export function* gerarAlturaPoros(lado = 256, semente = 7) {
  const r = rng(semente), mm = (PELE.ladoPoros * 1000) / lado; // mm por texel
  const h = new Float32Array(lado * lado);
  // a ondulação: ruído de valor periódico (3 oitavas: 2, 4 e 8 células por pedaço), somado direto em h
  for (const n of [2, 4, 8]) {
    const g = new Float32Array(n * n), amp = 0.008 / Math.sqrt(n / 2);
    for (let i = 0; i < n * n; i++) g[i] = r() * 2 - 1;
    for (let y = 0; y < lado; y++) {
      const sy = (y / lado) * n, j0 = Math.floor(sy), fy0 = sy - j0, fy = fy0 * fy0 * (3 - 2 * fy0), ja = j0 % n, jb = (j0 + 1) % n;
      for (let x = 0; x < lado; x++) {
        const sx = (x / lado) * n, i0 = Math.floor(sx), fx0 = sx - i0, fx = fx0 * fx0 * (3 - 2 * fx0), ia = i0 % n, ib = (i0 + 1) % n;
        h[y * lado + x] += ((g[ja * n + ia] * (1 - fx) + g[ja * n + ib] * fx) * (1 - fy) + (g[jb * n + ia] * (1 - fx) + g[jb * n + ib] * fx) * fy) * amp;
      }
      if ((y & 31) === 31) yield;
    }
  }
  // os sulcos: F2 − F1 das células de Voronoi (uma semente por célula de uma grade NC × NC)
  const NC = Math.round((PELE.ladoPoros * 1000) / 0.45), cel = lado / NC;
  const cx = new Float32Array(NC * NC), cy = new Float32Array(NC * NC);
  for (let i = 0; i < NC * NC; i++) { cx[i] = r(); cy[i] = r(); }
  const kb = (0.5 * mm) / 0.035;
  for (let y = 0; y < lado; y++) {
    const gy = y / cel, iy = Math.floor(gy);
    for (let x = 0; x < lado; x++) {
      const gx = x / cel, ix = Math.floor(gx);
      let f1 = 1e9, f2 = 1e9;
      for (let b = -1; b <= 1; b++) {
        const qy = iy + b, ry = ((qy % NC) + NC) % NC;
        for (let a = -1; a <= 1; a++) {
          const qx = ix + a, k = ry * NC + ((qx % NC) + NC) % NC;
          const dx = qx + cx[k] - gx, dy = qy + cy[k] - gy, d = dx * dx + dy * dy;
          if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
        }
      }
      const borda = (Math.sqrt(f2) - Math.sqrt(f1)) * cel * kb;
      h[y * lado + x] -= 0.012 * Math.exp(-borda * borda);
    }
    if ((y & 7) === 7) yield;
  }
  // os poros: uma grade NP × NP com sorteio (12% vazios: a densidade varia), cada um "carimbado" nos texels em volta
  const NP = Math.round(PELE.ladoPoros * 1000 * Math.sqrt(0.75)), cp = lado / NP;
  for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) {
    if (i === 0 && (j & 1) === 1) yield;
    const px = (i + 0.15 + 0.7 * r()) * cp, py = (j + 0.15 + 0.7 * r()) * cp, raio = 0.05 + 0.06 * r(), fundo = r() < 0.12 ? 0 : 0.02 + 0.04 * r();
    if (!fundo) continue;
    const R = Math.ceil((3 * raio) / mm), k = 1.6 / (raio * raio);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = Math.floor(px) + dx, Y = Math.floor(py) + dy, ex = (X - px) * mm, ey = (Y - py) * mm, d2 = ex * ex + ey * ey;
      if (d2 * k > 14.4) continue;
      h[(((Y % lado) + lado) % lado) * lado + (((X % lado) + lado) % lado)] -= fundo * Math.exp(-d2 * k);
    }
  }
  return h;
}
/** Roda um gerador até o fim (Node, testes) e devolve o valor dele. */
export function terminar(g) { let r = g.next(); while (!r.done) r = g.next(); return r.value; }
/**
 * A textura dos poros (lado² RGBA8): RGB = a normal (x pela UV u, y pela v) × 0,5 + 0,5 pelo gradiente da altura (diferença
 * central, periódica) × PELE.forca.poros, A = a cavidade (1 − o fundo do poro, 0,6 no mais fundo). A normal NÃO é unitária
 * depois do mip (Toksvig): o shader lê o comprimento.
 */
export function texturaPoros(lado = 256, semente = 7) { return terminar(gerarTexturaPoros(lado, semente)); }
export function* gerarTexturaPoros(lado = 256, semente = 7) {
  const h = yield* gerarAlturaPoros(lado, semente), mm = (PELE.ladoPoros * 1000) / lado, d = new Uint8Array(lado * lado * 4);
  const at = (x, y) => h[((y + lado) % lado) * lado + ((x + lado) % lado)];
  let hmin = 0;
  for (let i = 0; i < h.length; i++) hmin = Math.min(hmin, h[i]);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const gx = (at(x + 1, y) - at(x - 1, y)) / (2 * mm), gy = (at(x, y + 1) - at(x, y - 1)) / (2 * mm);
    let nx = -gx, ny = -gy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const o = (y * lado + x) * 4;
    d[o] = Math.round((nx * 0.5 + 0.5) * 255); d[o + 1] = Math.round((ny * 0.5 + 0.5) * 255); d[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
    d[o + 3] = Math.round(255 * (1 - 0.4 * Math.max(0, Math.min(1, h[y * lado + x] / hmin))));
    if (x === lado - 1 && (y & 15) === 15) yield;
  }
  return d;
}

// ------------------------------------------------------------------------------------------------ o mapa do rosto
// Os marcos (a UV da cabeça, v para cima; os 478 do MediaPipe no molde: tools/rostos-reais/molde.py; os pares simétricos
// em u = 1 − u). Conferidos no teste-pele contra a média do molde dos rostos (a UV dos olhos e da boca na textura).
export const MARCOS = {
  testa: [0.500, 0.790], glabela: [0.500, 0.752], ponte: [0.500, 0.723], ponta: [0.500, 0.649],
  olhoExt: [0.4069, 0.7138], olhoInt: [0.4637, 0.7158], olhoBaixo: [0.4326, 0.7068], olhoCima: [0.4286, 0.7258],
  boca: [0.4526, 0.5933], asa: [0.461, 0.6492], queixo: [0.5005, 0.4991], mento: [0.500, 0.5583],
  maca: [0.4013, 0.6563], sobrancelha: [0.40, 0.750], labioSup: [0.500, 0.6085], labioInf: [0.500, 0.5783],
};
// as regiões (Weyrich et al. 2006, fig. 15: a média dos 149 rostos; ρs e m de Beckmann) e o peso dos poros (o nariz e as
// bochechas mais porosos, a testa e o queixo no meio, os lábios e as pálpebras sem: Kim et al. 2018; Flament et al. 2015)
const REGIOES = [
  // [u, v, σu, σv, ρs, m, poros, espelha]
  [0.500, 0.795, 0.075, 0.030, 0.260, 0.265, 0.55, false], // testa (2)
  [0.500, 0.688, 0.018, 0.028, 0.300, 0.245, 1.00, false], // nariz (6)
  [0.470, 0.645, 0.012, 0.010, 0.300, 0.250, 1.00, true],  // asa do nariz
  [0.405, 0.652, 0.040, 0.030, 0.225, 0.265, 0.80, true],  // bochecha (7)
  [0.433, 0.721, 0.024, 0.008, 0.275, 0.255, 0.00, true],  // pálpebra (4)
  [0.400, 0.749, 0.032, 0.007, 0.335, 0.295, 0.00, true],  // sobrancelha (3)
  [0.500, 0.594, 0.036, 0.013, 0.290, 0.300, 0.00, false], // lábios (8)
  [0.500, 0.527, 0.032, 0.022, 0.215, 0.305, 0.55, false], // queixo (9)
  [0.430, 0.552, 0.038, 0.024, 0.200, 0.295, 0.40, true],  // barba (10)
  [0.500, 0.618, 0.030, 0.008, 0.225, 0.315, 0.15, false], // bigode (1)
];
const BASE_REG = [0.230, 0.280, 0.45]; // fora das regiões (as orelhas, o pescoço, o couro): ρs, m, poros
/** A região da pele num ponto da UV da cabeça: {rho, m, poros} (a mistura das gaussianas das regiões). */
export function regiaoPele(u, v) {
  let sw = 0.08, rho = BASE_REG[0] * 0.08, m = BASE_REG[1] * 0.08, po = BASE_REG[2] * 0.08;
  for (const [cu, cv, su, sv, r, mm, p, esp] of REGIOES) {
    for (const s of esp ? [cu, 1 - cu] : [cu]) {
      const a = (u - s) / su, b = (v - cv) / sv, w = Math.exp(-0.5 * (a * a + b * b));
      sw += w; rho += w * r; m += w * mm; po += w * p;
    }
  }
  return { rho: rho / sw, m: m / sw, poros: po / sw };
}
// as linhas finas (na UV, v para cima): [tipo, ...pontos, meia largura (UV), fundo (0–1)]
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return { d: Math.hypot(px - ax - t * dx, py - ay - t * dy), t };
}
/** A curva quadrática de Bézier a–c–b em n segmentos: a distância e o t ao longo dela. */
function distBezier(px, py, a, c, b, n = 12) {
  let best = { d: 1e9, t: 0 };
  let x0 = a[0], y0 = a[1];
  for (let i = 1; i <= n; i++) {
    const t = i / n, s = 1 - t, x1 = s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], y1 = s * s * a[1] + 2 * s * t * c[1] + t * t * b[1];
    const r = distSeg(px, py, x0, y0, x1, y1);
    if (r.d < best.d) best = { d: r.d, t: (i - 1 + r.t) / n };
    x0 = x1; y0 = y1;
  }
  return best;
}
const LINHAS = (() => {
  const L = [];
  const M = MARCOS, e = (p, s) => (s ? [1 - p[0], p[1]] : p);
  // a testa: 3 linhas que sobem para os lados, mais fracas fora do meio
  // (a linha de verdade não é um traço de régua: o centro ondula e a força varia ao longo dela — `ond`, a fase de cada uma)
  for (const [v0, f, fa] of [[0.781, 0.40, 0.7], [0.797, 0.55, 2.3], [0.812, 0.42, 4.1]]) L.push({ a: [0.428, v0 + 0.009], c: [0.5, v0 - 0.009], b: [0.572, v0 + 0.009], w: 0.0013, f, meio: 0.055, ond: fa });
  for (const s of [false, true]) {
    // a glabela (as linhas verticais entre as sobrancelhas)
    L.push({ a: e([0.492, 0.744], s), c: e([0.491, 0.756], s), b: e([0.493, 0.770], s), w: 0.0010, f: 0.45 });
    // os pés de galinha: 3 raios do canto de fora para fora
    const o = e(M.olhoExt, s), sg = s ? 1 : -1;
    for (const [ang, f] of [[-0.42, 0.45], [0.0, 0.55], [0.40, 0.45]]) {
      const ca = Math.cos(ang), sa = Math.sin(ang), r0 = 0.007, r1 = 0.030;
      L.push({ a: [o[0] + sg * r0 * ca, o[1] + r0 * sa], c: [o[0] + sg * (r0 + r1) * 0.5 * ca, o[1] + (r0 + r1) * 0.5 * sa + 0.001], b: [o[0] + sg * r1 * ca, o[1] + r1 * sa], w: 0.0010, f, ponta: true });
    }
    // a pálpebra de baixo (o sulco sob o olho)
    // (fraca: o sombreado do olho já vem da foto; mais forte, virava "olheira")
    L.push({ a: e([0.462, 0.704], s), c: e([0.433, 0.690], s), b: e([0.407, 0.701], s), w: 0.0014, f: 0.08 });
    // o sulco nasolabial: da asa do nariz até o lado do canto da boca (o mais fundo; mais largo e mais forte em cima)
    L.push({ a: e([0.462, 0.643], s), c: e([0.441, 0.624], s), b: e([0.438, 0.586], s), w: 0.0045, f: 1.0, desce: 0.55 });
  }
  // o mentolabial (o sulco sob o lábio de baixo)
  L.push({ a: [0.482, 0.568], c: [0.5, 0.563], b: [0.518, 0.568], w: 0.0020, f: 0.45 });
  return L;
})();
/** A profundidade de UMA linha num ponto (o perfil gaussiano na largura; as pontas afinam). */
function linhaEm(l, u, v) {
  if (l.ond != null) v += 0.0011 * Math.sin(u * 230 + l.ond) + 0.0005 * Math.sin(u * 590 + 2.1 * l.ond);
  const { d, t } = distBezier(u, v, l.a, l.c, l.b);
  let f = l.f * Math.exp(-0.5 * (d / l.w) ** 2) * Math.max(0, Math.min(1, t / 0.15, (1 - t) / 0.2));
  if (l.ond != null) f *= 0.55 + 0.45 * Math.sin(u * 150 + 3.7 * l.ond) ** 2;
  if (l.desce) f *= 1 - l.desce * t;          // o nasolabial: mais fundo em cima
  if (l.ponta) f *= 1 - 0.6 * t;              // os pés de galinha: mais fortes perto do olho
  if (l.meio) f *= Math.exp(-0.5 * ((u - 0.5) / l.meio) ** 4); // a testa: mais fraca nos lados
  return f;
}
/** A profundidade das linhas finas num ponto da UV (0 = nada, 1 = o fundo de uma linha cheia; soma saturada). */
export function rugaEm(u, v) {
  let s = 0;
  for (const l of LINHAS) {
    if (u < Math.min(l.a[0], l.b[0], l.c[0]) - 4 * l.w || u > Math.max(l.a[0], l.b[0], l.c[0]) + 4 * l.w) continue;
    if (v < Math.min(l.a[1], l.b[1], l.c[1]) - 4 * l.w || v > Math.max(l.a[1], l.b[1], l.c[1]) + 4 * l.w) continue;
    s += linhaEm(l, u, v);
  }
  return Math.min(1, s);
}
/**
 * O mapa do rosto (lado² RGBA8 sobre PELE.ret; linha 0 = v0 do retângulo, embaixo): R = ρs (0,15 + R × 0,25), G = m de
 * Beckmann (0,18 + G × 0,2), B = o peso dos poros, A = 1 − a profundidade das linhas finas (255 = liso). As regiões (suaves)
 * numa grade de 33 × 33 levada ao lado por bilinear; as linhas carimbadas na caixa de cada uma.
 */
export function mapaRosto(lado = 256) { return terminar(gerarMapaRosto(lado)); }
export function* gerarMapaRosto(lado = 256) {
  const [u0, v0, du, dv] = PELE.ret, G = 33, reg = new Float32Array(G * G * 3), dados = new Uint8Array(lado * lado * 4);
  for (let j = 0; j < G; j++) {
    for (let i = 0; i < G; i++) {
      const g = regiaoPele(u0 + (i / (G - 1)) * du, v0 + (j / (G - 1)) * dv), o = (j * G + i) * 3;
      reg[o] = g.rho; reg[o + 1] = g.m; reg[o + 2] = g.poros;
    }
    if ((j & 7) === 7) yield;
  }
  const ruga = new Float32Array(lado * lado);
  for (const l of LINHAS) {
    const bx0 = Math.min(l.a[0], l.b[0], l.c[0]) - 4 * l.w, bx1 = Math.max(l.a[0], l.b[0], l.c[0]) + 4 * l.w;
    const by0 = Math.min(l.a[1], l.b[1], l.c[1]) - 4 * l.w, by1 = Math.max(l.a[1], l.b[1], l.c[1]) + 4 * l.w;
    const x0 = Math.max(0, Math.floor(((bx0 - u0) / du) * lado)), x1 = Math.min(lado - 1, Math.ceil(((bx1 - u0) / du) * lado));
    const y0 = Math.max(0, Math.floor(((by0 - v0) / dv) * lado)), y1 = Math.min(lado - 1, Math.ceil(((by1 - v0) / dv) * lado));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) ruga[y * lado + x] += linhaEm(l, u0 + ((x + 0.5) / lado) * du, v0 + ((y + 0.5) / lado) * dv);
      if ((y & 7) === 7) yield;
    }
    yield;
  }
  for (let y = 0; y < lado; y++) {
    const gy = ((y + 0.5) / lado) * (G - 1), j0 = Math.min(G - 2, Math.floor(gy)), fy = gy - j0;
    for (let x = 0; x < lado; x++) {
      const gx = ((x + 0.5) / lado) * (G - 1), i0 = Math.min(G - 2, Math.floor(gx)), fx = gx - i0, o = (y * lado + x) * 4;
      for (let q = 0; q < 3; q++) {
        const a = reg[(j0 * G + i0) * 3 + q], b = reg[(j0 * G + i0 + 1) * 3 + q], c = reg[((j0 + 1) * G + i0) * 3 + q], e = reg[((j0 + 1) * G + i0 + 1) * 3 + q];
        const v = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy;
        dados[o + q] = Math.round(255 * Math.max(0, Math.min(1, q === 0 ? (v - 0.15) / 0.25 : q === 1 ? (v - 0.18) / 0.2 : v)));
      }
      dados[o + 3] = Math.round(255 * (1 - Math.min(1, ruga[y * lado + x])));
    }
    if ((y & 15) === 15) yield;
  }
  return dados;
}

// ------------------------------------------------------------------------------------------------ o especular e o suor
/**
 * O suor (0–1) pelo minuto do jogo e pelo esforço lento (0–1, o do rosto vivo): base + jogo × suave(0 → minutos) + esforço.
 * Sem minuto (o pré-jogo e os treinos: sem partida), só a base e o esforço.
 */
export function suorDe(minuto, esforco = 0) {
  const S = PELE.suor, t = minuto == null || !Number.isFinite(minuto) ? 0 : Math.max(0, Math.min(1, minuto / S.minutos));
  return Math.max(0, Math.min(1, S.base + S.jogo * t * t * (3 - 2 * t) + S.esforco * Math.max(0, Math.min(1, esforco))));
}
/**
 * Os dois lóbulos da pele (o gêmeo do shader): de ρs e m (Weyrich) e do suor → {rLargo, f0Largo (a pele seca: o material),
 * rFino (a rugosidade do three: α = r²), wFino (o peso do fino, × o GGX com F0 da pele), energia (o especular total ÷ o da pele
 * seca, pela refletância de incidência normal de cada lóbulo)}.
 */
export function lobosPele(rho, m, suor = 0, corpo = false) {
  const S = PELE.suor, s = suor * (corpo ? S.corpo : 1);
  const wFino = S.fino * s * (rho / PELE.rhoRef);
  return {
    rLargo: PELE.seca.rug, f0Largo: PELE.seca.f0,
    rFino: PELE.lobo.fino * Math.sqrt(m) * (1 - S.liso * s), wFino,
    energia: (PELE.seca.f0 + wFino * PELE.f0) / PELE.seca.f0,
  };
}
/** Toksvig (2005) para o GGX: o α² somado pela variância da normal filtrada de comprimento len (< 1 no mip). */
export function alfa2Toksvig(len) { const l = Math.max(1e-3, Math.min(1, len)); return (2 * (1 - l)) / l; }
