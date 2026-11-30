// O ROSTO VIVO (Etapa 5.3; dono, 29/11: "aumente em 100% a taxa de realismo dos jogadores, também, colocando física nos
// elementos do rosto, de uma forma equilibrada e realista"). PURO: sem three.js nem DOM — o mesmo código roda no navegador
// (render/humano3d.js e render/cabelos3d.js, sob demanda com o corpo humano) e em Node (tools/teste-rosto-vivo.mjs). SÓ
// DESENHO: nada daqui entra na simulação nem no hash; a variação de cada jogador vem do id (nada de Math.random).
// Pesquisa e números: PESQUISA-ETAPA5.md, "Etapa 5.3 — o rosto vivo"; contrato: CONTRATOS.md, "O rosto vivo — Etapa 5.3".
//
// O que faz, por jogador (o id):
//  - TECIDO MOLE: as bochechas, as papadas e o queixo mole (uma mola de 3 eixos) e os lábios (outra, mais rígida), guiadas
//    pela aceleração DESENHADA de um ponto do rosto (a matriz de pele do osso da cabeça). A cabeça desenhada anda em retas com
//    quinas (a pose do jogo: degraus de ±100–230 m/s² a cada passada, contra os 1–3 g da cabeça de verdade): a trajetória
//    passa por um passa-baixa de 2ª ordem (6 Hz: fica o ritmo da passada, saem as quinas de um passo) e o ganho leva a
//    aceleração à faixa real; a gravidade entra inteira (deitado, a bochecha cai para o lado).
//  - CABELO COM MOLA: a ponta dos penteados que descem (médio, longo, dreads, black power) é um pêndulo amortecido (Keller
//    2010: ~1,4 Hz para 25 cm), os curtos quase não mexem; o deslocamento vai no shader do cabelo pelo peso de cada vértice.
//  - OLHOS: o PISCAR (a pálpebra de cima gira em volta do globo; a taxa, a duração e a forma das piscadas reais; cada um no
//    seu ritmo) e o OLHAR que segue a bola (perseguição lenta até 30°/s, sacadas pela "sequência principal", o reflexo
//    vestíbulo-ocular pela direção guardada no MUNDO, os limites do globo na cabeça).
//  - BOCA: a mandíbula gira em volta da articulação (ATM): fechada parado e andando, abre na respiração ofegante (a
//    frequência respiratória sobe com o esforço) e no grito da comemoração.
// Corte e teletransporte: a mola "assenta" (zera) e só volta a ser guiada depois de 2 quadros com o histórico novo — nada
// explode. Passo fixo: subpassos de no máximo 1/240 s (o mesmo resultado a 30, 60, 120 e 144 qps).

// ------------------------------------------------------------------------------------------------------------ constantes
export const VIVO = {
  // o impulso: o ponto do rosto (repouso), o passa-baixa da trajetória (Hz), o ganho da aceleração desenhada → a real e o teto
  impulso: { ponto: [0.105, 1.590, 0], fc: 6, ganho: 0.32, aMax: 45 },
  // tecido mole do rosto: f (Hz), ζ e o deslocamento máximo (m; o teto suave: tanh). Tecido mole relaxado ~15 Hz e
  // sub-amortecido (Wakeling e Nigg 2001; Boyer e Nigg 2005) — o do rosto, mais leve e menos preso, abaixo
  tecido: { f: 11, zeta: 0.30, max: 0.006 },
  labio: { f: 14, zeta: 0.35, max: 0.003, recuo: 0.0008 }, // recuo: o lábio encosta nos dentes (≤ 0,8 mm para trás)
  // o cabelo por penteado (o índice de render/cabelos-dados.js ESTILOS_CABELO): f (Hz), ζ, máximo (m) e quanto da gravidade
  // (o penteado tem forma: o cabelo penteado segura parte do peso)
  cabelo: {
    curto: { f: 6, zeta: 0.45, max: 0.0015, g: 0.08 },
    medio: { f: 2.4, zeta: 0.22, max: 0.014, g: 0.08, fy: 3 },
    longo: { f: 1.4, zeta: 0.18, max: 0.024, g: 0.06, fy: 3 },
    preso: { f: 3.0, zeta: 0.28, max: 0.008, g: 0.08, fy: 2 },
    dreads: { f: 1.3, zeta: 0.16, max: 0.024, g: 0.06, fy: 3 },
    black: { f: 5.0, zeta: 0.30, max: 0.006, g: 0.10 },
  },
  // teletransporte: um salto de mais de `salto` m + `vSalto` m/s × dt, ou um quadro de mais de dtMax s, assenta
  salto: 0.3, vSalto: 14, dtMax: 0.25, hMax: 1 / 240,
  // o liga-desliga pela altura do boneco na tela (px): some de longe (LOD2–3), sem estalo na fronteira
  fade: [108, 140],
  // PISCAR (VanderWerf et al. 2003: espontâneas 92 ± 17 ms de descida, 334 ± 67 ms no total; Kwon et al. 2013; Trutoiu et al.
  // 2011: desce rápido, sobe devagar e assintótico; Ruhland et al. 2015: 8–21 por minuto olhando à frente, 10,5–32,5
  // conversando; Paśko et al. 2022: sobe com a fadiga)
  piscar: {
    taxa: [12, 20],            // por minuto, de cada um (pelo id)
    fadiga: 0.35,              // +35% com o esforço acumulado
    atencao: 0.40,             // −40% com a bola perto (a piscada inibida na tarefa visual)
    desce: [0.075, 0.105],     // s
    fechado: [0.010, 0.040],   // s
    sobe: [2.2, 2.8],          // × a descida
    parcial: 0.18,             // fração das piscadas incompletas
    amplParcial: [0.55, 0.85],
    minIntervalo: 0.6,         // s
    sacada: { min: 0.44, p: 0.35 }, // a sacada grande (> 25°) puxa uma piscada (Evinger et al. 1994)
    fecha: 0.97,               // a soma das duas pálpebras no fechamento total (um fio de cílio entre elas)
    deCima: 0.88,              // quanto do fechamento é da pálpebra de cima (a de baixo sobe ~10–15%)
  },
  // OLHAR (Ruhland et al. 2015: sacadas de 5–10° em 30–40 ms, 30° a ~500°/s; latência ~200 ms; intervalo mínimo 150 ms;
  // a perseguição lenta quebra acima de 30°/s; olho-cabeça acima de 15–20°)
  olhar: {
    yaw: 0.49, cima: 0.31, baixo: 0.44,   // rad: os limites do olho na cabeça (28°, 18°, 25°)
    alvo: 1.25,                           // rad: a bola além disso (atrás da cabeça) → o olhar ocioso
    persegue: 0.47, ganho: 0.9,           // rad/s (27°/s) e o ganho da perseguição
    limiar: 0.044, latencia: [0.12, 0.22], intervalo: 0.15,
    sacadaA: 0.021, sacadaB: 0.0022 * 180 / Math.PI, // a duração = 21 ms + 2,2 ms/° (Bahill et al. 1975, a sequência principal)
    ocioso: { media: 1.1, min: 0.3, yaw: 0.16, cima: 0.06, baixo: 0.12 },
    segueLid: 0.8, segueLidBaixo: 0.3,    // a pálpebra acompanha o olhar vertical (Becker e Fuchs 1988)
  },
  // BOCA (Nicolò et al. 2017: a frequência respiratória responde rápido ao esforço; no pico, ~49 por minuto em sedentários e ~63
  // em ciclistas de elite; Niinimaa et al. 1980: a boca abre acima de ~35%
  // do esforço máximo; Gallagher et al. 2004: abertura máxima de 53 mm nos homens). Nesta cabeça: 4–6° abrem 6–10 mm entre os
  // incisivos (ofegante) e o grito de 19–23°, 27–32 mm (~55–60% da máxima)
  boca: {
    // o eixo da abertura (x, y no repouso): o centro instantâneo de rotação da mandíbula fica ABAIXO do côndilo, no ramo, perto
    // do forame mandibular (Grant 1973) — girando no côndilo (a ATM, ~1 cm à frente do trago), o ângulo da mandíbula ia
    // 3 cm para trás no grito e virava a pele atrás dele; e o côndilo desliza para a frente ao abrir
    atm: [0.040, 1.600],
    translada: 0.015,                      // m/rad
    resp: [0.22, 0.28], respMax: [0.75, 0.85], // Hz: em repouso e no esforço máximo (13–17 → 45–51 por minuto)
    esforco: { sobe: 2.5, desce: 8, lento: 60, v: [2.0, 7.0] },
    ofega: [0.30, 0.85],                   // o esforço em que a boca começa a abrir e abre toda
    abre: [0.07, 0.11],                    // rad: a abertura ofegante (4–6°: 7–11 mm entre os incisivos)
    parado: 0.4,                           // parado e andando, a fração dela (logo depois de uma arrancada)
    grito: [0.33, 0.40], gritoAtaque: 0.10, gritoSegura: [0.5, 1.1], gritoSolta: 0.25, gritoPausa: [0.3, 0.8],
    mola: 25,                              // rad/s: a mandíbula segue o alvo (crítica)
  },
};

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** Gerador por jogador (mulberry32) com a semente do id: [0, 1). */
export function semente(id, canal = 0) {
  let h = Math.imul((id | 0) ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(canal + 1, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return (h ^ (h >>> 13)) >>> 0;
}
function rnd(st, i) {
  let a = (st[i] = (st[i] + 0x6d2b79f5) | 0);
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
/** Um número fixo do id em [a, b] (o "jeito" de cada um). */
export function doId(id, canal, a, b) { return a + (b - a) * (semente(id, canal + 101) / 4294967296); }

// ------------------------------------------------------------------------------------------------------------ anatomia
/** Componentes pela topologia (sem soldar): rótulo por vértice e o tamanho de cada uma. */
function componentes(p) {
  const par = new Int32Array(p.nv);
  for (let i = 0; i < p.nv; i++) par[i] = i;
  const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < p.ntri; t++) {
    const a = f(p.idx[t * 3]), b = f(p.idx[t * 3 + 1]), c = f(p.idx[t * 3 + 2]);
    par[a] = b; par[f(b)] = c;
  }
  const rot = new Int32Array(p.nv), tam = new Map();
  for (let v = 0; v < p.nv; v++) { rot[v] = f(v); tam.set(rot[v], (tam.get(rot[v]) ?? 0) + 1); }
  let pele = -1, maior = 0;
  for (const [r, n] of tam) if (n > maior) { maior = n; pele = r; }
  return { rot, tam, pele };
}
/** Esfera pelos mínimos quadrados (|p|² = 2c·p + k). */
export function ajustarEsfera(pts) {
  const M = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], V = [0, 0, 0, 0];
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], z = pts[i + 2], r = [2 * x, 2 * y, 2 * z, 1], b = x * x + y * y + z * z;
    for (let a = 0; a < 4; a++) { V[a] += r[a] * b; for (let q = 0; q < 4; q++) M[a][q] += r[a] * r[q]; }
  }
  for (let i = 0; i < 4; i++) {
    let p = i;
    for (let j = i + 1; j < 4; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
    [M[i], M[p]] = [M[p], M[i]]; [V[i], V[p]] = [V[p], V[i]];
    for (let j = i + 1; j < 4; j++) { const k = M[j][i] / M[i][i]; for (let q = i; q < 4; q++) M[j][q] -= k * M[i][q]; V[j] -= k * V[i]; }
  }
  const X = [0, 0, 0, 0];
  for (let i = 3; i >= 0; i--) { let s = V[i]; for (let q = i + 1; q < 4; q++) s -= M[i][q] * X[q]; X[i] = s / M[i][i]; }
  return { c: [X[0], X[1], X[2]], r: Math.sqrt(Math.max(0, X[3] + X[0] * X[0] + X[1] * X[1] + X[2] * X[2])) };
}

/**
 * A anatomia do rosto pela malha da cabeça da LOD0 (corpo-dados.js lerCorpo → lods[0].partes.cabeca), no espaço de repouso:
 * {olhos: [{c, r, lado, vert (os índices do globo na LOD0), az, el (a margem: o ângulo de cima e de baixo por azimute)}] (z < 0
 * primeiro), fechar (rad: a maior abertura), boca: {y, cantos (|z|), xFrente}, atm: [x, y]}. Ou null se a malha não bate.
 */
export function anatomiaRosto(cab) {
  const C = componentes(cab);
  const olhos = [];
  for (const [r, n] of C.tam) {
    if (r === C.pele || n < 12) continue;
    const pts = [];
    for (let v = 0; v < cab.nv; v++) if (C.rot[v] === r) pts.push(cab.pos[v * 3], cab.pos[v * 3 + 1], cab.pos[v * 3 + 2]);
    const e = ajustarEsfera(pts);
    let erro = 0;
    for (let i = 0; i < pts.length; i += 3) erro = Math.max(erro, Math.abs(Math.hypot(pts[i] - e.c[0], pts[i + 1] - e.c[1], pts[i + 2] - e.c[2]) - e.r));
    if (e.r > 0.012 && e.r < 0.026 && erro < 0.0015 && Math.abs(e.c[2]) > 0.015 && Math.abs(e.c[2]) < 0.06 && e.c[1] > 1.6 && e.c[1] < 1.72) {
      const vert = [];
      for (let v = 0; v < cab.nv; v++) if (C.rot[v] === r) vert.push(v);
      olhos.push({ c: e.c, r: e.r, lado: e.c[2] > 0 ? 1 : 0, vert, raiz: r });
    }
  }
  if (olhos.length !== 2) return null;
  olhos.sort((a, b) => a.lado - b.lado);
  // a margem de cada olho: os vértices da pele a ±1,5 mm da esfera, na frente; por faixa de azimute, o mais baixo da pálpebra
  // de cima e o mais alto da de baixo
  const NB = 31, AZ0 = -1.05, DAZ = 0.07;
  let fechar = 0;
  for (const o of olhos) {
    const cima = new Float64Array(NB).fill(NaN), baixo = new Float64Array(NB).fill(NaN);
    const s = o.lado ? 1 : -1;    // o azimute medido para FORA do rosto (o canto de fora com az > 0 nos dois olhos)
    for (let v = 0; v < cab.nv; v++) {
      if (C.rot[v] !== C.pele) continue;
      const qx = cab.pos[v * 3] - o.c[0], qy = cab.pos[v * 3 + 1] - o.c[1], qz = (cab.pos[v * 3 + 2] - o.c[2]) * s;
      const r = Math.hypot(qx, qy, qz);
      if (Math.abs(r - o.r) > 0.0015 || qx < 0.3 * o.r) continue;
      const az = Math.atan2(qz, qx), el = Math.atan2(qy, Math.hypot(qx, qz));
      const b = Math.round((az - AZ0) / DAZ);
      if (b < 0 || b >= NB) continue;
      if (el > -0.07) cima[b] = Number.isNaN(cima[b]) ? el : Math.min(cima[b], el);
      else baixo[b] = Number.isNaN(baixo[b]) ? el : Math.max(baixo[b], el);
    }
    // completa as faixas sem amostra (interpolação; fora das pontas, a abertura fecha)
    const preencher = a => {
      const ok = [];
      for (let b = 0; b < NB; b++) if (!Number.isNaN(a[b])) ok.push(b);
      for (let b = 0; b < NB; b++) {
        if (!Number.isNaN(a[b])) continue;
        const e = ok.filter(k => k < b).pop(), d = ok.find(k => k > b);
        a[b] = e == null || d == null ? NaN : a[e] + (a[d] - a[e]) * (b - e) / (d - e);
      }
    };
    preencher(cima); preencher(baixo);
    const h = new Float64Array(NB);
    for (let b = 0; b < NB; b++) {
      h[b] = Number.isNaN(cima[b]) || Number.isNaN(baixo[b]) ? 0 : Math.max(0, cima[b] - baixo[b]);
      fechar = Math.max(fechar, h[b]);
    }
    o.az0 = AZ0; o.daz = DAZ; o.cima = cima; o.baixo = baixo; o.h = h; o.sinal = s;
  }
  // a fenda da boca: a borda da pele (arestas de um triângulo só) entre o nariz e o queixo, na frente
  const cont = new Map();
  for (let t = 0; t < cab.ntri; t++) {
    const I = [cab.idx[t * 3], cab.idx[t * 3 + 1], cab.idx[t * 3 + 2]];
    if (C.rot[I[0]] !== C.pele) continue;
    for (const [u, w] of [[I[0], I[1]], [I[0], I[2]], [I[1], I[2]]]) { const k = Math.min(u, w) * 65536 + Math.max(u, w); cont.set(k, (cont.get(k) ?? 0) + 1); }
  }
  const fenda = new Set(), costura = [];
  for (const [k, n] of cont) {
    if (n !== 1) continue;
    const u = Math.floor(k / 65536), w = k % 65536;
    for (const v of [u, w]) {
      const x = cab.pos[v * 3], y = cab.pos[v * 3 + 1];
      if (x > 0.09 && y > 1.55 && y < 1.62) fenda.add(v);
    }
    // a costura do pescoço (a borda de baixo da cabeça, onde o corpo encosta; as arestas): nada do rosto vivo a ≤ 12 mm dela
    // (o mesmo limite do crânio-base da forma)
    if (cab.pos[u * 3 + 1] < 1.53 && cab.pos[w * 3 + 1] < 1.53) costura.push(cab.pos[u * 3], cab.pos[u * 3 + 1], cab.pos[u * 3 + 2], cab.pos[w * 3], cab.pos[w * 3 + 1], cab.pos[w * 3 + 2]);
  }
  if (fenda.size < 6) return null;
  let ys = 0, zc = 0, xf = 0;
  const de = [], dc = [];
  for (const v of fenda) {
    ys += cab.pos[v * 3 + 1]; zc = Math.max(zc, Math.abs(cab.pos[v * 3 + 2])); xf = Math.max(xf, cab.pos[v * 3]);
    (cab.nor[v * 3 + 1] > 0 ? de : dc).push(v);   // a borda do lábio de baixo olha para cima
  }
  const boca = { y: ys / fenda.size, cantos: zc, xFrente: xf, deBaixo: de, deCima: dc };
  // o canto da boca (o ponto mais de lado da fenda) e a ATM fazem a linha da mandíbula
  return { olhos, fechar, boca, atm: VIVO.boca.atm.slice(), costura, comp: C };
}

/** O fechamento local (0–1) da abertura do olho o no azimute az (rad, para fora). */
function aberturaEm(o, az, fechar) {
  const x = (az - o.az0) / o.daz;
  if (x <= 0 || x >= o.h.length - 1) return 0;
  const b = Math.floor(x), f = x - b;
  return (o.h[b] * (1 - f) + o.h[b + 1] * f) / fechar;
}
function margemEm(a, o, az) {
  const x = clamp((az - o.az0) / o.daz, 0, a.length - 1.001), b = Math.floor(x), f = x - b;
  const u = a[b], w = a[b + 1];
  if (Number.isNaN(u)) return w; if (Number.isNaN(w)) return u;
  return u * (1 - f) + w * f;
}

/**
 * Distâncias geodésicas (Dijkstra pelas arestas) de um conjunto de vértices da pele até `raio` m, com a malha SOLDADA pela
 * posição (0,05 mm: a costura da UV duplica o vértice; sem soldar, a distância não atravessa a costura e os dois lados dela
 * ganhavam pesos diferentes — uma fresta no canto da boca aberta). Os lábios (a 0,2–0,3 mm um do outro na fenda) ficam
 * separados.
 */
function soldar(cab) {
  const canon = new Int32Array(cab.nv), mapa = new Map();
  for (let v = 0; v < cab.nv; v++) {
    const k = Math.round(cab.pos[v * 3] * 2e4) + ',' + Math.round(cab.pos[v * 3 + 1] * 2e4) + ',' + Math.round(cab.pos[v * 3 + 2] * 2e4);
    if (!mapa.has(k)) mapa.set(k, v);
    canon[v] = mapa.get(k);
  }
  return canon;
}
function geodesica(cab, vale, fontes, raio, canon = soldar(cab)) {
  const d = new Float64Array(cab.nv).fill(Infinity);
  const viz = new Map();
  for (let t = 0; t < cab.ntri; t++) {
    const I = [canon[cab.idx[t * 3]], canon[cab.idx[t * 3 + 1]], canon[cab.idx[t * 3 + 2]]];
    if (!vale(cab.idx[t * 3])) continue;
    for (const [u, w] of [[I[0], I[1]], [I[1], I[2]], [I[0], I[2]]]) {
      (viz.get(u) ?? viz.set(u, []).get(u)).push(w);
      (viz.get(w) ?? viz.set(w, []).get(w)).push(u);
    }
  }
  const fila = [];
  for (const v0 of fontes) { const v = canon[v0]; d[v] = 0; fila.push([0, v]); }
  while (fila.length) {
    let k = 0;
    for (let i = 1; i < fila.length; i++) if (fila[i][0] < fila[k][0]) k = i;
    const [dv, v] = fila[k]; fila[k] = fila[fila.length - 1]; fila.pop();
    if (dv > d[v] || dv > raio) continue;
    for (const w of viz.get(v) ?? []) {
      const l = Math.hypot(cab.pos[v * 3] - cab.pos[w * 3], cab.pos[v * 3 + 1] - cab.pos[w * 3 + 1], cab.pos[v * 3 + 2] - cab.pos[w * 3 + 2]);
      if (dv + l < d[w]) { d[w] = dv + l; fila.push([d[w], w]); }
    }
  }
  for (let v = 0; v < cab.nv; v++) d[v] = d[canon[v]];
  return d;
}

// as manchas do tecido mole (centro, raios e o peso no pico; espelhadas em z): a bochecha (o coxim de gordura abaixo do
// zigoma), a papada lateral (ao longo da mandíbula) e a de baixo do queixo
const MANCHAS = [
  { c: [0.110, 1.598, 0.045], r: [0.020, 0.018, 0.019], p: 0.7 },
  { c: [0.100, 1.562, 0.041], r: [0.022, 0.015, 0.019], p: 0.75 },
  { c: [0.088, 1.534, 0.000], r: [0.030, 0.013, 0.036], p: 1.0 },
];

/**
 * Os pesos do rosto vivo de uma LOD da cabeça (a mesma malha da anatomia ou a LOD1 — a anatomia é a da LOD0): {vivo:
 * Uint8Array(nv·4) [tecido, lábio, mandíbula, 0], olho: Uint8Array(nv·4) [pálpebra de cima, de baixo, globo, lado]} — 0–255
 * (normalizados no shader).
 */
export function pesosRostoVivo(cab, anat) {
  const nv = cab.nv, vivo = new Uint8Array(nv * 4), olho = new Uint8Array(nv * 4), jaw = new Float64Array(nv), manchaLab = new Float64Array(nv);
  const C = componentes(cab);
  // os globos desta LOD: as componentes cujos vértices ficam na esfera de um dos olhos da anatomia
  const globo = new Int8Array(nv).fill(-1);
  for (const [r, n] of C.tam) {
    if (r === C.pele) continue;
    for (const o of anat.olhos) {
      let dentro = 0;
      for (let v = 0; v < nv; v++) if (C.rot[v] === r && Math.abs(Math.hypot(cab.pos[v * 3] - o.c[0], cab.pos[v * 3 + 1] - o.c[1], cab.pos[v * 3 + 2] - o.c[2]) - o.r) < 0.0025) dentro++;
      if (dentro >= 0.9 * n) for (let v = 0; v < nv; v++) if (C.rot[v] === r) globo[v] = o.lado;
    }
  }
  // a normal média de cada componente de dentro da boca (os dentes de cima olham para baixo; os de baixo, a língua e o chão,
  // para cima)
  const ny = new Map();
  for (let v = 0; v < nv; v++) if (C.rot[v] !== C.pele && globo[v] < 0) ny.set(C.rot[v], (ny.get(C.rot[v]) ?? 0) + cab.nor[v * 3 + 1] / C.tam.get(C.rot[v]));
  // a fenda desta LOD (a borda da pele perto da boca da anatomia) e as distâncias pela superfície a cada lábio
  const B = anat.boca;
  const cont = new Map();
  for (let t = 0; t < cab.ntri; t++) {
    const I = [cab.idx[t * 3], cab.idx[t * 3 + 1], cab.idx[t * 3 + 2]];
    if (C.rot[I[0]] !== C.pele) continue;
    for (const [u, w] of [[I[0], I[1]], [I[0], I[2]], [I[1], I[2]]]) { const k = Math.min(u, w) * 65536 + Math.max(u, w); cont.set(k, (cont.get(k) ?? 0) + 1); }
  }
  const lb = [], lc = [], costura = [];
  for (const [k, n] of cont) {
    if (n !== 1) continue;
    const u0 = Math.floor(k / 65536), w0 = k % 65536;
    if (cab.pos[u0 * 3 + 1] < 1.53 && cab.pos[w0 * 3 + 1] < 1.53) costura.push(cab.pos[u0 * 3], cab.pos[u0 * 3 + 1], cab.pos[u0 * 3 + 2], cab.pos[w0 * 3], cab.pos[w0 * 3 + 1], cab.pos[w0 * 3 + 2]);
    for (const v of [u0, w0]) {
      const x = cab.pos[v * 3], y = cab.pos[v * 3 + 1];
      if (x > 0.09 && Math.abs(y - B.y) < 0.006) (cab.nor[v * 3 + 1] > 0 ? lb : lc).push(v);
    }
  }
  const canon = soldar(cab);
  // a superfície que liga os lábios por dentro: a pele e o "saco" da boca (soldado pela posição na borda da fenda); fora os
  // dentes (as componentes de dentro com a normal média para cima ou para baixo) e os globos
  const dente = v => !(C.rot[v] === C.pele) && Math.abs(ny.get(C.rot[v]) ?? 0) > 0.15;
  const vale = v => globo[v] < 0 && !dente(v);
  const dB = geodesica(cab, vale, lb, 0.04, canon), dC = geodesica(cab, vale, lc, 0.04, canon);
  // (na pele, a distância só pela pele: pelo saco da boca os dois lábios ficam a poucos mm um do outro por dentro, e o meio do
  // lábio de baixo saía com 0,8 da mandíbula)
  const soPele = v => C.rot[v] === C.pele;
  const dBp = geodesica(cab, soPele, lb, 0.04, canon), dCp = geodesica(cab, soPele, lc, 0.04, canon);
  const [ax, ay] = anat.atm;
  // a linha da mandíbula no perfil: da ATM ao canto da boca; a normal para CIMA (−d.y, d.x)
  const cx = B.xFrente - 0.012, cy = B.y, dx0 = cx - ax, dy0 = cy - ay, lt = Math.hypot(dx0, dy0), nxl = -dy0 / lt, nyl = dx0 / lt;
  // a borda de baixo da mandíbula no perfil: do mento (embaixo da frente da boca) ao ângulo (gônio); a normal para cima
  const mx0 = B.xFrente - 0.008, my0 = B.y - 0.052, gx = 0.045, gy = B.y - 0.022, lb0 = Math.hypot(mx0 - gx, my0 - gy);
  const nxb = -(my0 - gy) / lb0 * Math.sign(mx0 - gx), nyb = Math.abs(mx0 - gx) / lb0;
  const longeCostura = (x, y, z) => {
    let d = Infinity;
    const c = costura;   // (a desta LOD: a borda de baixo de cada malha)
    for (let i = 0; i < c.length; i += 6) {
      const ex = c[i + 3] - c[i], ey = c[i + 4] - c[i + 1], ez = c[i + 5] - c[i + 2], l2 = ex * ex + ey * ey + ez * ez || 1e-12;
      const t = clamp(((x - c[i]) * ex + (y - c[i + 1]) * ey + (z - c[i + 2]) * ez) / l2, 0, 1);
      d = Math.min(d, Math.hypot(x - c[i] - t * ex, y - c[i + 1] - t * ey, z - c[i + 2] - t * ez));
    }
    return sm(0.0125, 0.020, d);
  };
  for (let v = 0; v < nv; v++) {
    const x = cab.pos[v * 3], y = cab.pos[v * 3 + 1], z = cab.pos[v * 3 + 2], az = Math.abs(z);
    const pele = C.rot[v] === C.pele;
    // --- os olhos
    if (globo[v] >= 0) { olho[v * 4 + 2] = 255; olho[v * 4 + 3] = globo[v] ? 255 : 0; continue; }
    if (pele) for (const o of anat.olhos) {
      const qx = x - o.c[0], qy = y - o.c[1], qz = (z - o.c[2]) * o.sinal, r = Math.hypot(qx, qy, qz);
      if (r > o.r + 0.012 || qx < -0.4 * o.r) continue;
      const azi = Math.atan2(qz, qx), el = Math.atan2(qy, Math.hypot(qx, qz));
      const ab = aberturaEm(o, azi, anat.fechar);
      if (!(ab > 0)) continue;
      const eu = margemEm(o.cima, o, azi), el0 = margemEm(o.baixo, o, azi), meio = (eu + el0) / 2;
      const radial = 1 - sm(o.r + 0.003, o.r + 0.011, r);
      if (el >= meio) {
        const w = ab * (1 - sm(0, 0.45, el - eu)) * radial;
        olho[v * 4] = Math.max(olho[v * 4], Math.round(255 * clamp(w, 0, 1)));
      } else {
        const w = ab * (1 - sm(0, 0.30, el0 - el)) * radial;
        olho[v * 4 + 1] = Math.max(olho[v * 4 + 1], Math.round(255 * clamp(w, 0, 1)));
      }
      olho[v * 4 + 3] = o.lado ? 255 : 0;
    }
    // --- a mandíbula: abaixo da linha canto da boca → ATM (perfil), nada atrás de x 0,035 (o crânio-base) nem na costura do
    // pescoço; perto da fenda, pelo lábio mais perto PELA SUPERFÍCIE (os dois lábios encostam: a posição não separa)
    let wm, labRazao = 0;
    if (pele) {
      // (na frente do canto da boca a linha vira a própria fenda: a altura em relação a ela)
      const sd = x > cx ? y - cy : (x - cx) * nxl + (y - cy) * nyl;   // > 0 acima da linha
      // abaixo da borda de baixo da mandíbula (do mento ao ângulo) é o pescoço: a pele de baixo do queixo acompanha e o peso
      // some em ~4 cm (o pescoço estica; sem isso, o pescoço inteiro girava com a boca e virava triângulos perto da costura;
      // com o degradê curto, o queixo passava por cima da pele de baixo dele no grito)
      const sb = (x - mx0) * nxb + (y - my0) * nyb;  // > 0 acima da borda
      wm = sm(0.006, -0.012, sd) * sm(0.040, 0.066, x) * sm(-0.045, -0.004, sb);
      const db = dBp[v], dc = dCp[v], mn = Math.min(db, dc);
      labRazao = Number.isFinite(db + dc) ? sm(0.3, 0.7, dc / (db + dc + 1e-9)) : (y < B.y ? 1 : 0);
      if (mn < 0.016 && az < B.cantos + 0.006) {
        const lab = labRazao;
        const k = 1 - sm(0.008, 0.016, mn);
        wm = wm * (1 - k) + lab * k;
      }
    } else {
      // dentro da boca: os dentes de baixo, a língua e o chão (a normal para cima) com a mandíbula; os de cima (para baixo)
      // parados; o saco da boca pelo lábio mais perto por dentro (a mesma conta da fenda)
      const n = ny.get(C.rot[v]) ?? 0, db = dB[v], dc = dC[v];
      wm = n > 0.15 ? 1 : n < -0.15 ? 0 : Number.isFinite(db + dc) ? sm(0.3, 0.7, dc / (db + dc + 1e-9)) : sm(B.y + 0.003, B.y - 0.003, y);
    }
    const lc = pele ? longeCostura(x, y, z) : 1;
    jaw[v] = wm * lc;
    // --- o tecido mole (a pele e o saco da boca juntos: a bochecha é uma massa só; nada nos dentes, na língua, nos globos)
    let wt = 0;
    const dente = !pele && Math.abs(ny.get(C.rot[v]) ?? 0) > 0.15;
    if (!dente) {
      for (const m of MANCHAS) {
        const dx = (x - m.c[0]) / m.r[0], dy = (y - m.c[1]) / m.r[1], dz = (az - m.c[2]) / m.r[2];
        wt = Math.max(wt, m.p * Math.exp(-(dx * dx + dy * dy + dz * dz)));
      }
      wt *= sm(0.040, 0.062, x) * lc;
      for (const o of anat.olhos) wt *= sm(o.r + 0.004, o.r + 0.014, Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]));
      if (y > B.y + 0.008) wt *= sm(0.012, 0.024, az);    // o nariz fica
    }
    vivo[v * 4] = Math.round(255 * clamp(wt, 0, 1));
    // --- os lábios (só a pele; o peso sai depois da suavização dos cantos: o de baixo inteiro, o de cima a 55%)
    if (pele && x > 0.105) {
      const dx = (x - (B.xFrente - 0.004)) / 0.014, dy = (y - B.y) / 0.009, dz = az / (B.cantos + 0.002);
      manchaLab[v] = Math.exp(-(dx * dx + dy * dy + dz * dz * dz * dz));
    }
  }
  // os CANTOS da boca: a fenda acaba e os dois lábios se encontram a menos de 1 mm — o peso da mandíbula ia de 0 a 1 ali e a
  // boca aberta virava os triângulos do canto. Perto de cada canto (≤ 9 mm), o peso é relaxado pela média dos vizinhos (a malha
  // soldada, Jacobi), com a borda da fenda presa só longe do canto (> 3 mm): os cantos abrem menos que o meio, como a boca de
  // verdade
  {
    const viz = new Map();
    for (let t = 0; t < cab.ntri; t++) {
      const I = [canon[cab.idx[t * 3]], canon[cab.idx[t * 3 + 1]], canon[cab.idx[t * 3 + 2]]];
      if (!vale(cab.idx[t * 3])) continue;
      for (const [u, w] of [[I[0], I[1]], [I[1], I[2]], [I[0], I[2]]]) { (viz.get(u) ?? viz.set(u, new Set()).get(u)).add(w); (viz.get(w) ?? viz.set(w, new Set()).get(w)).add(u); }
    }
    const cantos = [[B.xFrente - 0.012, B.y, B.cantos], [B.xFrente - 0.012, B.y, -B.cantos]];
    const dCanto = v => Math.min(...cantos.map(c => Math.hypot(cab.pos[v * 3] - c[0], cab.pos[v * 3 + 1] - c[1], cab.pos[v * 3 + 2] - c[2])));
    const borda = new Set([...lb, ...lc].map(v => canon[v]));
    const livres = [];
    for (const v of viz.keys()) { const d = dCanto(v); if (d <= 0.009 && !(borda.has(v) && d > 0.003)) livres.push(v); }
    for (let it = 0; it < 40; it++) {
      for (const v of livres) {
        let s0 = 0, n0 = 0;
        for (const u of viz.get(v)) { s0 += jaw[u]; n0++; }
        if (n0) { const k = sm(0.009, 0.004, dCanto(v)); jaw[v] = jaw[v] * (1 - k) + (s0 / n0) * k; }
      }
    }
    // (os dentes ficam rígidos: o soldado a eles não leva a média)
    for (let v = 0; v < nv; v++) if (canon[v] !== v && vale(v) && vale(canon[v])) jaw[v] = jaw[canon[v]];
    for (let v = 0; v < nv; v++) if (dente(v)) jaw[v] = (ny.get(C.rot[v]) ?? 0) > 0 ? 1 : 0;
  }
  for (let v = 0; v < nv; v++) {
    vivo[v * 4 + 2] = Math.round(255 * clamp(jaw[v], 0, 1));
    // (o de cima a 55% pela mandíbula já suavizada: no canto os dois lábios se encontram sem degrau)
    vivo[v * 4 + 1] = Math.round(255 * clamp(manchaLab[v] * (0.55 + 0.45 * jaw[v]), 0, 1));
  }
  // os vértices de dentro soldados à pele (a borda do saco da boca na fenda dos lábios) levam os pesos da pele: sem isso a boca
  // aberta descolava o saco dos lábios (uma fresta com o fundo atrás)
  // (o mesmo para o saco soldado aos dentes e à língua: o grupo de vértices na mesma posição leva os pesos de um só — a pele
  // primeiro, depois os dentes e a língua, que são rígidos)
  const prio = v => (C.rot[v] === C.pele ? 0 : dente(v) ? ((ny.get(C.rot[v]) ?? 0) < 0 ? 1 : 2) : 3);
  const dono = new Map();
  for (let v = 0; v < nv; v++) {
    const u = dono.get(canon[v]);
    if (u == null || prio(v) < prio(u)) dono.set(canon[v], v);
  }
  for (let v = 0; v < nv; v++) {
    const u = dono.get(canon[v]);
    if (u === v) continue;
    for (let q = 0; q < 4; q++) { vivo[v * 4 + q] = vivo[u * 4 + q]; olho[v * 4 + q] = olho[u * 4 + q]; }
  }
  return { vivo, olho };
}

/**
 * O peso da mola de cada vértice de um penteado (Float32Array(nv), 0–1) e o ponto de ancoragem (o centro dos pesos, no
 * repouso): sobe da altura da orelha (1,665 m) até a ponta mais baixa do penteado; nada na frente das orelhas (a franja e as
 * costeletas ficam) nem em volta delas; no black power, o volume de fora (a distância ao centro do crânio). classe: a de
 * classeCabelo(). Com a cabeça (a malha da LOD0), também a PELE perto de cada vértice que a mola mexe (pelePerto): {w, ancora,
 * pele (Int8Array(nv · 4) ou null)}.
 */
export function pesosMolaCabelo(g, classe, centro, cabeca = null) {
  const nv = g.nv, w = new Float32Array(nv);
  let ymin = Infinity, rmax = 0;
  for (let v = 0; v < nv; v++) {
    ymin = Math.min(ymin, g.pos[v * 3 + 1]);
    rmax = Math.max(rmax, Math.hypot(g.pos[v * 3] - centro[0], g.pos[v * 3 + 1] - centro[1], g.pos[v * 3 + 2] - centro[2]));
  }
  const topo = 1.665, fundo = Math.min(ymin, topo - 0.04);
  let sx = 0, sy = 0, sz = 0, sw = 0;
  for (let v = 0; v < nv; v++) {
    const x = g.pos[v * 3], y = g.pos[v * 3 + 1], z = g.pos[v * 3 + 2];
    let p;
    if (classe === 'black') {
      const r = Math.hypot(x - centro[0], y - centro[1], z - centro[2]);
      p = sm(rmax - 0.07, rmax - 0.01, r) * (1 - sm(0.07, 0.13, x));
    } else p = sm(topo, fundo, y) * (1 - sm(-0.01, 0.03, x));
    // em volta das orelhas (e embaixo delas, até o ângulo da mandíbula) o cabelo fica: a orelha sai do crânio para o lado e a
    // mola levava a mecha para dentro dela
    p *= sm(0.026, 0.046, Math.hypot(x - 0.015, (y - 1.640) * 0.6, Math.abs(z) - 0.075));
    w[v] = p;
    sx += p * x; sy += p * y; sz += p * z; sw += p;
  }
  const ancora = sw > 1e-6 ? [sx / sw, sy / sw, sz / sw] : [centro[0], centro[1], centro[2]];
  // a pele de cada vértice que a mola mexe (com a cabeça da LOD0): o plano da pele no ponto mais perto dela (a normal de lá até
  // o vértice e a folga, Int8 normalizado: x, y, z e a folga / PELE_MAX) — o shader não deixa a mola passar de FOLGA_MOLA dele
  const pele = cabeca ? pelePerto(g.pos, cabeca, w) : null;
  return { w, ancora, pele };
}
/**
 * Os limites da mola do cabelo (no repouso da cabeça; o centro do crânio vem do cabelos.json): o crânio como um elipsoide
 * (semieixos), o pescoço como um cilindro vertical (x, z do eixo e abaixo de que altura) e a base do pescoço (nada desce dela).
 */
export const MOLA_LIMITES = { eixos: [0.11, 0.095, 0.09], pescoco: [0.005, 0.0, 1.64], baseY: 1.505 };
/**
 * A mola do cabelo num vértice (a MESMA conta do vertex shader de render/cabelos3d.js, para os testes): p (repouso), w (o
 * peso), d (o deslocamento da instância), c (o centro do crânio). Devolve o ponto novo.
 */
export function molaCabelo(p, w, d, c, L = MOLA_LIMITES, pele = null) {
  const q = [p[0] + w * d[0], p[1] + w * d[1], p[2] + w * d[2]];
  if (pele) {
    // o plano da pele (a normal n do ponto mais perto da pele até o vértice, a folga f): o deslocamento para dentro dele para em
    // FOLGA_MOLA da pele (e nunca empurra para fora o que já estava mais perto)
    const n0 = pele[0], n1 = pele[1], n2 = pele[2], lim = Math.min(0, FOLGA_MOLA - pele[3]);
    const s = (q[0] - p[0]) * n0 + (q[1] - p[1]) * n1 + (q[2] - p[2]) * n2;
    if (s < lim) { q[0] += n0 * (lim - s); q[1] += n1 * (lim - s); q[2] += n2 * (lim - s); }
  }
  if (p[1] < L.pescoco[2]) {
    const h0x = p[0] - L.pescoco[0], h0z = p[2] - L.pescoco[1], h1x = q[0] - L.pescoco[0], h1z = q[2] - L.pescoco[1];
    const a0 = Math.hypot(h0x, h0z), a1 = Math.hypot(h1x, h1z);
    if (a1 < a0) { const k = a0 / Math.max(a1, 1e-5); q[0] = L.pescoco[0] + h1x * k; q[2] = L.pescoco[1] + h1z * k; }
  }
  const E = L.eixos;
  const r0 = [(p[0] - c[0]) / E[0], (p[1] - c[1]) / E[1], (p[2] - c[2]) / E[2]], r1 = [(q[0] - c[0]) / E[0], (q[1] - c[1]) / E[1], (q[2] - c[2]) / E[2]];
  const l0 = Math.hypot(...r0), l1 = Math.hypot(...r1);
  if (l1 < l0) { const k = l0 / Math.max(l1, 1e-5); for (let i = 0; i < 3; i++) q[i] = c[i] + E[i] * r1[i] * k; }
  q[1] = Math.max(q[1], Math.min(p[1], L.baseY));
  return q;
}
/** A folga mínima do cabelo com a mola até a pele da cabeça (m; a folga parada é 3 mm: tools/humano/cabelos.py). */
export const FOLGA_MOLA = 0.0026;
/** A folga até onde o plano da pele vale (m; além dela, sem plano: a mola é livre). */
export const PELE_MAX = 0.030;
/**
 * A pele perto de cada ponto (pos: Float32Array x, y, z) na malha da cabeça (a pele e o resto: {nv, ntri, pos, idx}): a direção
 * do ponto mais perto da pele até ele e a distância (Ericson §5.1.5), numa grade de 1,5 cm. Int8Array(nv · 4) normalizado:
 * x, y, z da direção × 127 e a folga / PELE_MAX × 127, ARREDONDADA PARA BAIXO (a folga lida nunca é maior que a de verdade);
 * longe da pele (≥ PELE_MAX), tudo 0 (sem plano). `peleDe(a, v)` devolve [nx, ny, nz, folga].
 */
const GRADES = new WeakMap();
function gradeDaCabeca(cab, L) {
  let G = GRADES.get(cab);
  if (G) return G;
  const grade = new Map(), nt = cab.ntri, caixa = new Float32Array(nt * 6);
  for (let t = 0; t < nt; t++) {
    const o = t * 6;
    caixa[o] = caixa[o + 1] = caixa[o + 2] = Infinity; caixa[o + 3] = caixa[o + 4] = caixa[o + 5] = -Infinity;
    for (let q = 0; q < 3; q++) { const v = cab.idx[t * 3 + q]; for (let c = 0; c < 3; c++) { caixa[o + c] = Math.min(caixa[o + c], cab.pos[v * 3 + c]); caixa[o + 3 + c] = Math.max(caixa[o + 3 + c], cab.pos[v * 3 + c]); } }
    for (let i = Math.floor(caixa[o] / L); i <= Math.floor(caixa[o + 3] / L); i++) for (let j = Math.floor(caixa[o + 1] / L); j <= Math.floor(caixa[o + 4] / L); j++)
      for (let k = Math.floor(caixa[o + 2] / L); k <= Math.floor(caixa[o + 5] / L); k++) { const c = chaveGrade(i, j, k); (grade.get(c) ?? grade.set(c, []).get(c)).push(t); }
  }
  G = { grade, caixa, marca: new Int32Array(nt) };
  GRADES.set(cab, G);
  return G;
}
const chaveGrade = (i, j, k) => (i + 512) * 1048576 + (j + 512) * 1024 + (k + 512);
export function pelePerto(pos, cab, so = null) {
  const L = 0.015, G = gradeDaCabeca(cab, L), { grade, caixa } = G, chave = chaveGrade;
  G.marca.fill(-1);
  const nv = pos.length / 3, out = new Int8Array(nv * 4), q = [0, 0, 0], qb = [0, 0, 0], marca = G.marca;
  for (let v = 0; v < nv; v++) {
    if (so && !(so[v] > 0)) continue;     // (só quem a mola mexe)
    const px = pos[v * 3], py = pos[v * 3 + 1], pz = pos[v * 3 + 2];
    const i0 = Math.floor(px / L), j0 = Math.floor(py / L), k0 = Math.floor(pz / L);
    let best = Infinity;
    // o bloco 3 × 3 × 3 em volta cobre tudo a < L do ponto; sem nada a < L, o 5 × 5 × 5 cobre os 2L = PELE_MAX
    for (let raio = 1; raio <= 2 && !(best < (raio - 1 ? Infinity : L)); raio++) {
      for (let i = i0 - raio; i <= i0 + raio; i++) for (let j = j0 - raio; j <= j0 + raio; j++) for (let k = k0 - raio; k <= k0 + raio; k++) {
        const lst = grade.get(chave(i, j, k));
        if (!lst) continue;
        for (const t of lst) {
          if (marca[t] === v) continue;
          marca[t] = v;
          const o = t * 6;
          const dx = Math.max(caixa[o] - px, 0, px - caixa[o + 3]), dy = Math.max(caixa[o + 1] - py, 0, py - caixa[o + 4]), dz = Math.max(caixa[o + 2] - pz, 0, pz - caixa[o + 5]);
          if (dx * dx + dy * dy + dz * dz >= best * best) continue;
          const d = distTri(px, py, pz, cab.pos, cab.idx[t * 3] * 3, cab.idx[t * 3 + 1] * 3, cab.idx[t * 3 + 2] * 3, q);
          if (d < best) { best = d; qb[0] = q[0]; qb[1] = q[1]; qb[2] = q[2]; }
        }
      }
    }
    if (!(best < PELE_MAX) || best < 1e-6) continue;
    out[v * 4] = Math.round((px - qb[0]) / best * 127); out[v * 4 + 1] = Math.round((py - qb[1]) / best * 127);
    out[v * 4 + 2] = Math.round((pz - qb[2]) / best * 127); out[v * 4 + 3] = Math.floor(best / PELE_MAX * 127);
  }
  return out;
}
/** A pele de um vértice como o shader lê (Int8 normalizado: max(c / 127, −1)): [nx, ny, nz, folga em m] ou null (sem plano). */
export function peleDe(a, v) {
  if (!a || !(a[v * 4 + 3] || a[v * 4] || a[v * 4 + 1] || a[v * 4 + 2])) return null;
  const f = c => Math.max(c / 127, -1);
  return [f(a[v * 4]), f(a[v * 4 + 1]), f(a[v * 4 + 2]), f(a[v * 4 + 3]) * PELE_MAX];
}
function distTri(px, py, pz, P, a, b, c, out) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  let qx, qy, qz;
  if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; } else {
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; } else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); qx = ax + t * abx; qy = ay + t * aby; qz = az + t * abz; } else {
        const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
        if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; } else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); qx = ax + t * acx; qy = ay + t * acy; qz = az + t * acz; } else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = bx + t * (cx - bx); qy = by + t * (cy - by); qz = bz + t * (cz - bz); } else {
              const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
              qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w;
            }
          }
        }
      }
    }
  }
  out[0] = qx; out[1] = qy; out[2] = qz;
  return Math.hypot(px - qx, py - qy, pz - qz);
}
/** A classe da mola pelo nome do penteado (render/cabelos-dados.js ESTILOS_CABELO). */
export function classeCabelo(estilo) {
  if (estilo === 'medio' || estilo === 'cacheado') return 'medio';
  if (estilo === 'longo') return 'longo';
  if (estilo === 'longo_preso') return 'preso';
  if (estilo === 'dreads') return 'dreads';
  if (estilo === 'black_power') return 'black';
  return 'curto';
}

// ------------------------------------------------------------------------------------------------------------ dinâmica
// o estado de cada jogador em arrays (SoA), pelo índice do id
const NS = 72; // floats por jogador (ver o mapa em criarRostoVivo)

/**
 * O gerente do rosto vivo. anat: a de anatomiaRosto (ou null: só o cabelo e a boca andam). Devolve {quadro(...), saida,
 * cabelo, definirCabelos(tabela), forcar(mapa), estado, zerar()}.
 *  - quadro(dt, n, itens, S, esc, alturas, bola, corte): itens[p] = {chave (o id), v?, grito?, estiloCabelo? (o índice ou −1)};
 *    S: as matrizes de pele (NOSSOS × 12 por boneco; a do osso da cabeça em p·NOSSOS·12 + 48); esc[p]: a LOD; alturas[p]: a
 *    altura na tela (px); bola: {x, y, z} ou null; corte: assenta todos. Escreve saida (16 floats por boneco: T0 tecido xyz +
 *    a mandíbula, T1 lábio xyz + o piscar, T2 yaw do olho z<0, yaw do olho z>0, pitch, 0; T3 cabelo xyz + o liga-desliga).
 */
export function criarRostoVivo(anat, opc = {}) {
  const nos = opc.nossos ?? 25, oCab = 4 * 12;
  const indice = new Map();          // id → índice do estado
  let cap = 0, E = new Float64Array(0), ST = new Uint32Array(0), vistos = new Uint8Array(0);
  let saida = new Float32Array(0);
  const parCab = new Map();          // estilo → {classe, ancora}
  let forcado = null;                // testes: id → {piscar, boca, olhar: [yaw, pitch], cabelo: [x, y, z], tecido: [x, y, z]}
  const est = { ativos: 0, assentados: 0, ms: 0, quadros: 0 };
  const olhoMeio = anat ? [(anat.olhos[0].c[0] + anat.olhos[1].c[0]) / 2, (anat.olhos[0].c[1] + anat.olhos[1].c[1]) / 2, 0] : [0.097, 1.657, 0];
  // ---- o mapa do estado (offsets dentro de NS)
  const I = {
    prime: 0, ultT: 1, // ultT: já há a posição anterior da cabeça (a velocidade)
    f: 2,          // o passa-baixa da trajetória: 2 âncoras (o rosto, o cabelo) × (pos 3, vel 3) → 2..13
    pAnt: 20,      // a posição de cada âncora no quadro anterior (rosto, cabelo) e o chão da cabeça (x, ·, z) → 20..28
    tec: 29, lab: 35, cab: 41, // as molas: x 3, v 3 cada → 29..46
    vh: 47, efR: 48, efL: 49, resp: 50, maxila: 51, maxilaV: 52,
    pisT: 53, pisF: 54, pisA: 55, pisD: 56, pisH: 57, pisU: 58, ultPis: 59,
    grT: 60, grF: 61, grD: 62, nGr: 63,
    pAnt2: 64,     // a posição de cada âncora dois quadros atrás (a parábola dentro do quadro) → 64..69
    dtA: 70, tem2: 71,
  };
  // o olhar fica à parte (o vetor no mundo, a sacada)
  let G = new Float64Array(0); const NG = 20;
  // G: 0..2 g (mundo), 3..5 g0 da sacada, 6..8 g1, 9 tSac, 10 TSac, 11 ultSac, 12 errT, 13 lat, 14 ocT, 15 ocYaw, 16 ocPitch,
  //    17 ativo
  function garantir(n) {
    if (n <= cap) return;
    const novo = Math.max(n, cap * 2, 32);
    const E2 = new Float64Array(novo * NS); E2.set(E); E = E2;
    const G2 = new Float64Array(novo * NG); G2.set(G); G = G2;
    const S2 = new Uint32Array(novo); S2.set(ST); ST = S2;
    const V2 = new Uint8Array(novo); V2.set(vistos); vistos = V2;
    cap = novo;
  }
  function slot(id) {
    let k = indice.get(id);
    if (k != null) return k;
    k = indice.size;
    garantir(k + 1);
    indice.set(id, k);
    const o = k * NS;
    E.fill(0, o, o + NS);
    G.fill(0, k * NG, k * NG + NG);
    ST[k] = semente(id, 7);
    E[o + I.prime] = 2;
    E[o + I.resp] = doId(id, 3, 0, Math.PI * 2);
    E[o + I.pisT] = doId(id, 4, 0.3, 4);  // a 1ª piscada de cada um num tempo diferente (nada sincronizado)
    E[o + I.grT] = -1;
    return k;
  }
  // a pele do osso da cabeça: p no repouso → o mundo; e a rotação (as 3 colunas)
  const pw = new Float64Array(3);
  function mundo(S, b, x, y, z, out = pw) {
    out[0] = S[b] * x + S[b + 1] * y + S[b + 2] * z + S[b + 3];
    out[1] = S[b + 4] * x + S[b + 5] * y + S[b + 6] * z + S[b + 7];
    out[2] = S[b + 8] * x + S[b + 9] * y + S[b + 10] * z + S[b + 11];
    return out;
  }
  // R^T v (o mundo → o repouso da cabeça)
  function local(S, b, vx, vy, vz, out) {
    out[0] = S[b] * vx + S[b + 4] * vy + S[b + 8] * vz;
    out[1] = S[b + 1] * vx + S[b + 5] * vy + S[b + 9] * vz;
    out[2] = S[b + 2] * vx + S[b + 6] * vy + S[b + 10] * vz;
    return out;
  }
  const al = new Float64Array(3), dl = new Float64Array(3), tmp = new Float64Array(3), tw = new Float64Array(3);
  /** Subpasso da mola de 3 eixos em E[o..o+6) (x, v) com a aceleração do impulso a (local) e a gravidade no repouso. */
  // fy: a frequência do eixo vertical × (o cabelo pendurado não estica: na vertical, a mola é bem mais dura — um pêndulo só
  // balança de lado e para a frente)
  function mola(o, f, zeta, a0, a1, a2, h, fy = 1) {
    for (let q = 0; q < 3; q++) {
      const w = 2 * Math.PI * f * (q === 1 ? fy : 1), k = w * w, c = 2 * zeta * w;
      const ac = (q === 0 ? a0 : q === 1 ? a1 : a2) - k * E[o + q] - c * E[o + 3 + q];
      E[o + 3 + q] += ac * h;           // Euler semi-implícito (estável com ωh < 2; aqui ωh ≤ 0,37)
      E[o + q] += E[o + 3 + q] * h;
    }
  }
  // o teto suave no tamanho do vetor (tanh): até ~0,5 × o máximo, linear
  function teto3(o, m, out, oo, k) {
    const x = E[o], y = E[o + 1], z = E[o + 2], l = Math.hypot(x, y, z);
    const f = l > 1e-9 ? (m * Math.tanh(l / m) / l) * k : 0;
    out[oo] = x * f; out[oo + 1] = y * f; out[oo + 2] = z * f;
  }
  function assentar(o) {
    for (let q = 0; q < 18; q++) E[o + I.tec + q] = 0;
    E[o + I.prime] = 2;
  }

  function olharPara(k, S, b, alvo, dt, ativo) {
    const g = k * NG, O = VIVO.olhar;
    const em = mundo(S, b, olhoMeio[0], olhoMeio[1], olhoMeio[2], tw);
    const ex = em[0], ey = em[1], ez = em[2];
    // a frente da cabeça no mundo (a coluna x da rotação)
    const fx = S[b], fy = S[b + 4], fz = S[b + 8];
    if (!G[g + 17] || !ativo) {
      // (re)começa olhando à frente
      G[g] = fx; G[g + 1] = fy; G[g + 2] = fz; G[g + 9] = -1; G[g + 17] = ativo ? 1 : 0; G[g + 12] = 0;
      if (!ativo) return;
    }
    // o alvo: a bola (no alcance) ou o ocioso (um ponto perto da frente, trocado a intervalos exponenciais)
    let dx, dy, dz, dist = 10, temBola = false;
    if (alvo) {
      dx = alvo.x - ex; dy = alvo.y - ey; dz = alvo.z - ez; dist = Math.hypot(dx, dy, dz);
      if (dist > 0.3) {
        local(S, b, dx / dist, dy / dist, dz / dist, dl);
        const yaw = Math.atan2(dl[2], dl[0]), pitch = Math.atan2(dl[1], Math.hypot(dl[0], dl[2]));
        temBola = Math.abs(yaw) < O.alvo && pitch > -1.0 && pitch < 0.8;
      }
    }
    if (!temBola) {
      G[g + 14] -= dt;
      if (G[g + 14] <= 0) {
        const u = rnd(ST, k);
        G[g + 14] = Math.max(O.ocioso.min, -Math.log(1 - u * 0.999) * O.ocioso.media);
        G[g + 15] = (rnd(ST, k) * 2 - 1) * O.ocioso.yaw;
        G[g + 16] = -O.ocioso.baixo + rnd(ST, k) * (O.ocioso.baixo + O.ocioso.cima);
      }
      const cy = Math.cos(G[g + 16]);
      // a direção local → o mundo (R · v)
      const lx = cy * Math.cos(G[g + 15]), ly = Math.sin(G[g + 16]), lz = cy * Math.sin(G[g + 15]);
      dx = S[b] * lx + S[b + 1] * ly + S[b + 2] * lz; dy = S[b + 4] * lx + S[b + 5] * ly + S[b + 6] * lz; dz = S[b + 8] * lx + S[b + 9] * ly + S[b + 10] * lz;
      dist = 10;
    } else { dx /= dist; dy /= dist; dz /= dist; }
    // o alvo dentro dos limites do olho na cabeça
    local(S, b, dx, dy, dz, dl);
    let yaw = clamp(Math.atan2(dl[2], dl[0]), -O.yaw, O.yaw), pitch = clamp(Math.atan2(dl[1], Math.hypot(dl[0], dl[2])), -O.baixo, O.cima);
    const lx = Math.cos(pitch) * Math.cos(yaw), ly = Math.sin(pitch), lz = Math.cos(pitch) * Math.sin(yaw);
    const tx = S[b] * lx + S[b + 1] * ly + S[b + 2] * lz, ty = S[b + 4] * lx + S[b + 5] * ly + S[b + 6] * lz, tz = S[b + 8] * lx + S[b + 9] * ly + S[b + 10] * lz;
    // a sacada em andamento (o perfil de jerk mínimo), ou a perseguição lenta e o gatilho de uma sacada
    if (G[g + 9] >= 0) {
      G[g + 9] += dt;
      const s = Math.min(1, G[g + 9] / G[g + 10]), m = s * s * s * (10 - 15 * s + 6 * s * s);
      slerp(G, g + 3, g + 6, m, G, g);
      if (s >= 1) { G[g + 9] = -1; G[g + 11] = 0; }
    } else {
      G[g + 11] += dt;
      const erro = Math.acos(clamp(G[g] * tx + G[g + 1] * ty + G[g + 2] * tz, -1, 1));
      if (erro > 1e-6) {
        const passo = Math.min(erro, O.persegue * O.ganho * dt);
        G[g + 3] = G[g]; G[g + 4] = G[g + 1]; G[g + 5] = G[g + 2]; G[g + 6] = tx; G[g + 7] = ty; G[g + 8] = tz;
        slerp(G, g + 3, g + 6, passo / erro, G, g);
      }
      if (erro > O.limiar) G[g + 12] += dt; else G[g + 12] = 0;
      if (G[g + 12] === dt) G[g + 13] = O.latencia[0] + (O.latencia[1] - O.latencia[0]) * rnd(ST, k);
      if (G[g + 12] >= G[g + 13] && G[g + 11] >= O.intervalo) {
        G[g + 3] = G[g]; G[g + 4] = G[g + 1]; G[g + 5] = G[g + 2]; G[g + 6] = tx; G[g + 7] = ty; G[g + 8] = tz;
        G[g + 9] = 0; G[g + 10] = O.sacadaA + O.sacadaB * erro; G[g + 12] = 0;
        // a sacada grande puxa uma piscada
        const o = k * NS;
        if (erro > VIVO.piscar.sacada.min && E[o + I.pisF] === 0 && E[o + I.ultPis] > VIVO.piscar.minIntervalo && rnd(ST, k) < VIVO.piscar.sacada.p) E[o + I.pisT] = 0;
      }
    }
    // o olhar no mundo fica dentro dos limites (a cabeça leva o olho junto)
    local(S, b, G[g], G[g + 1], G[g + 2], dl);
    yaw = Math.atan2(dl[2], dl[0]); pitch = Math.atan2(dl[1], Math.hypot(dl[0], dl[2]));
    const yc = clamp(yaw, -O.yaw, O.yaw), pc = clamp(pitch, -O.baixo, O.cima);
    if (yc !== yaw || pc !== pitch) {
      const qx = Math.cos(pc) * Math.cos(yc), qy = Math.sin(pc), qz = Math.cos(pc) * Math.sin(yc);
      G[g] = S[b] * qx + S[b + 1] * qy + S[b + 2] * qz; G[g + 1] = S[b + 4] * qx + S[b + 5] * qy + S[b + 6] * qz; G[g + 2] = S[b + 8] * qx + S[b + 9] * qy + S[b + 10] * qz;
    }
    G[g + 18] = temBola ? Math.min(dist, 40) : 10;
  }
  function slerp(A, a, b, t, O, o) {
    const ax = A[a], ay = A[a + 1], az = A[a + 2], bx = A[b], by = A[b + 1], bz = A[b + 2];
    const c = clamp(ax * bx + ay * by + az * bz, -1, 1), th = Math.acos(c);
    let x, y, z;
    if (th < 1e-5) { x = ax + (bx - ax) * t; y = ay + (by - ay) * t; z = az + (bz - az) * t; }
    else { const s = Math.sin(th), k0 = Math.sin((1 - t) * th) / s, k1 = Math.sin(t * th) / s; x = ax * k0 + bx * k1; y = ay * k0 + by * k1; z = az * k0 + bz * k1; }
    const l = Math.hypot(x, y, z) || 1;
    O[o] = x / l; O[o + 1] = y / l; O[o + 2] = z / l;
  }
  // o yaw de cada olho e o pitch pela fixação (vergência: cada olho mira o mesmo ponto)
  function olhosSaida(k, S, b, out, o16) {
    const g = k * NG;
    if (!anat || !G[g + 17]) { out[o16 + 8] = out[o16 + 9] = out[o16 + 10] = 0; return; }
    const em = mundo(S, b, olhoMeio[0], olhoMeio[1], olhoMeio[2], tw);
    const d = G[g + 18] || 10, fx = em[0] + G[g] * d, fy = em[1] + G[g + 1] * d, fz = em[2] + G[g + 2] * d;
    const O = VIVO.olhar;
    let pitch = 0;
    for (let e = 0; e < 2; e++) {
      const c = anat.olhos[e].c, w = mundo(S, b, c[0], c[1], c[2], tmp);
      local(S, b, fx - w[0], fy - w[1], fz - w[2], dl);
      out[o16 + 8 + e] = clamp(Math.atan2(dl[2], dl[0]), -O.yaw, O.yaw);
      pitch += Math.atan2(dl[1], Math.hypot(dl[0], dl[2])) / 2;
    }
    out[o16 + 10] = clamp(pitch, -O.baixo, O.cima);
  }

  function piscar(k, o, dt, fadiga, aten) {
    const P = VIVO.piscar;
    E[o + I.ultPis] += dt;
    if (E[o + I.pisF] === 0) {
      E[o + I.pisT] -= dt;
      if (E[o + I.pisT] <= 0) {
        // começa: as durações e a amplitude desta piscada
        E[o + I.pisF] = 1; E[o + I.pisH] = 0;
        E[o + I.pisD] = P.desce[0] + (P.desce[1] - P.desce[0]) * rnd(ST, k);
        E[o + I.pisU] = E[o + I.pisD] * (P.sobe[0] + (P.sobe[1] - P.sobe[0]) * rnd(ST, k));
        E[o + I.pisA] = rnd(ST, k) < P.parcial ? P.amplParcial[0] + (P.amplParcial[1] - P.amplParcial[0]) * rnd(ST, k) : 1;
        E[o + I.pisH] = P.fechado[0] + (P.fechado[1] - P.fechado[0]) * rnd(ST, k);
        E[o + I.pisT] = 0; E[o + I.ultPis] = 0;
      }
      return 0;
    }
    // em andamento: desce (cosseno), fechado, sobe (assintótico: (1 − τ)³)
    E[o + I.pisT] += dt;
    const t = E[o + I.pisT], D = E[o + I.pisD], H = E[o + I.pisH], U = E[o + I.pisU], A = E[o + I.pisA];
    let b;
    if (t < D) b = A * (1 - Math.cos(Math.PI * t / D)) / 2;
    else if (t < D + H) b = A;
    else if (t < D + H + U) { const u = (t - D - H) / U; b = A * (1 - u) * (1 - u) * (1 - u); }
    else {
      b = 0; E[o + I.pisF] = 0;
      // o próximo intervalo: Erlang-2 (CV ~0,7) com a taxa de cada um, mais com a fadiga, menos com a bola perto
      const taxa = taxaDe(k) * (1 + P.fadiga * fadiga) * (1 - P.atencao * aten);
      const media = 60 / taxa;
      const u1 = rnd(ST, k) * 0.999 + 0.0005, u2 = rnd(ST, k) * 0.999 + 0.0005;
      E[o + I.pisT] = Math.max(P.minIntervalo, media * (-Math.log(u1) - Math.log(u2)) / 2);
    }
    return b;
  }
  const taxas = new Map();
  function taxaDe(k) { return taxas.get(k) ?? 16; }

  function boca(k, o, dt, v, grito) {
    const Bc = VIVO.boca, id = idDe[k];
    // o esforço: o rápido (a fase I da ventilação) e o lento (a fadiga), pela velocidade da cabeça
    const inten = sm(Bc.esforco.v[0], Bc.esforco.v[1], v);
    const er = E[o + I.efR];
    E[o + I.efR] = er + (inten - er) * (1 - Math.exp(-dt / (inten > er ? Bc.esforco.sobe : Bc.esforco.desce)));
    E[o + I.efL] += (inten - E[o + I.efL]) * (1 - Math.exp(-dt / Bc.esforco.lento));
    const esf = Math.max(E[o + I.efR], 0.6 * E[o + I.efL]);
    const fr = doId(id, 5, Bc.resp[0], Bc.resp[1]) + (doId(id, 6, Bc.respMax[0], Bc.respMax[1]) - Bc.resp[1]) * esf;
    E[o + I.resp] = (E[o + I.resp] + 2 * Math.PI * fr * dt) % (2 * Math.PI);
    // ofegante: a boca abre acima do limiar (mais na inspiração); parado e andando, só a fração `parado`
    const ofega = sm(Bc.ofega[0], Bc.ofega[1], E[o + I.efR]);
    let alvo = ofega * doId(id, 7, Bc.abre[0], Bc.abre[1]) * (0.65 + 0.35 * (0.5 + 0.5 * Math.sin(E[o + I.resp])))
      * (Bc.parado + (1 - Bc.parado) * sm(1.5, 4.0, v));
    // o grito: gritos de 0,6–1,4 s com pausas de fôlego entre eles, enquanto `grito` > 0
    if (grito > 0) {
      if (E[o + I.grT] < 0) { E[o + I.grT] = 0; E[o + I.grF] = 1; E[o + I.grD] = Bc.gritoSegura[0] + (Bc.gritoSegura[1] - Bc.gritoSegura[0]) * rnd(ST, k); E[o + I.nGr] = 0; }
      E[o + I.grT] += dt;
      const t = E[o + I.grT], D = E[o + I.grD];
      let env = 0;
      if (E[o + I.grF] === 1) {
        env = t < Bc.gritoAtaque ? t / Bc.gritoAtaque : t < Bc.gritoAtaque + D ? 1 : Math.max(0, 1 - (t - Bc.gritoAtaque - D) / Bc.gritoSolta);
        if (t > Bc.gritoAtaque + D + Bc.gritoSolta) { E[o + I.grF] = 2; E[o + I.grT] = 0; E[o + I.grD] = Bc.gritoPausa[0] + (Bc.gritoPausa[1] - Bc.gritoPausa[0]) * rnd(ST, k); }
      } else if (t > D) { E[o + I.grF] = 1; E[o + I.grT] = 0; E[o + I.grD] = Bc.gritoSegura[0] + (Bc.gritoSegura[1] - Bc.gritoSegura[0]) * rnd(ST, k); E[o + I.nGr]++; }
      alvo = Math.max(alvo, env * grito * doId(id, 8, Bc.grito[0], Bc.grito[1]));
      // gritar cansa: o esforço rápido sobe
      E[o + I.efR] = Math.max(E[o + I.efR], 0.5 * grito);
    } else E[o + I.grT] = -1;
    // a mandíbula segue o alvo por uma mola crítica (sem degrau)
    const w = Bc.mola;
    const x = E[o + I.maxila], vv = E[o + I.maxilaV];
    const a = w * w * (alvo - x) - 2 * w * vv;
    E[o + I.maxilaV] = vv + a * dt; E[o + I.maxila] = Math.max(0, x + E[o + I.maxilaV] * dt);
    return esf;
  }
  const idDe = [];

  const vbuf = new Float64Array(3), ancR = new Float64Array(3), ancC = new Float64Array(3), gl = new Float64Array(3);
  return {
    get saida() { return saida; },
    /** Os penteados: estilo (índice) → {classe, ancora [x, y, z]} (render/cabelos3d.js, quando a biblioteca chega). */
    definirCabelos(tab) { parCab.clear(); for (const [i, v] of Object.entries(tab ?? {})) parCab.set(+i, v); },
    /** Testes e folhas: {id: {piscar (0–1), boca (rad), olhar: [yaw, pitch] (rad), cabelo: [x, y, z], tecido: [x, y, z]}}; null tira. */
    forcar(mapa) { forcado = mapa ? new Map(Object.entries(mapa).map(([k, v]) => [+k, v])) : null; },
    /** {ativos (no último quadro), assentados (quantos assentaram), ms (CPU acumulada), quadros}. */
    get estado() { return { ...est, jogadores: indice.size }; },
    /** O estado bruto de um id (testes): {tecido, labio, cabelo, maxila, esforco, olhar}. */
    estadoDe(id) {
      const k = indice.get(id);
      if (k == null) return null;
      const o = k * NS, g = k * NG;
      return { tecido: [E[o + I.tec], E[o + I.tec + 1], E[o + I.tec + 2]], labio: [E[o + I.lab], E[o + I.lab + 1], E[o + I.lab + 2]],
        cabelo: [E[o + I.cab], E[o + I.cab + 1], E[o + I.cab + 2]], maxila: E[o + I.maxila], esforco: E[o + I.efR], fadiga: E[o + I.efL],
        resp: E[o + I.resp], olhar: [G[g], G[g + 1], G[g + 2]], sacada: G[g + 9] >= 0, piscando: E[o + I.pisF] > 0 };
    },
    zerar() { indice.clear(); idDe.length = 0; taxas.clear(); },
    quadro(dt, n, itens, S, esc, alturas, bola, corte) {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      if (saida.length < n * 16) saida = new Float32Array(Math.max(n, 32) * 16);
      dt = Math.max(0, dt || 0);
      let ativos = 0;
      for (let p = 0; p < n; p++) {
        const it = itens[p], id = it.chave ?? p, k = slot(id), o = k * NS, o16 = p * 16;
        idDe[k] = id;
        if (!taxas.has(k)) taxas.set(k, doId(id, 2, VIVO.piscar.taxa[0], VIVO.piscar.taxa[1]));
        const b = p * nos * 12 + oCab;
        saida.fill(0, o16, o16 + 16);
        const fade = (esc ? esc[p] <= 1 : true) ? sm(VIVO.fade[0], VIVO.fade[1], alturas ? alturas[p] : 1e4) : 0;
        // a velocidade da cabeça no chão (o esforço e a respiração de todos, mesmo de longe)
        mundo(S, b, 0, 1.6, 0, vbuf);
        if (E[o + I.ultT] > 0 && dt > 0) {
          const d = Math.hypot(vbuf[0] - E[o + I.pAnt + 6], vbuf[2] - E[o + I.pAnt + 8]);
          if (d < VIVO.salto + VIVO.vSalto * dt) E[o + I.vh] += (d / dt - E[o + I.vh]) * (1 - Math.exp(-dt / 0.3));
        }
        E[o + I.ultT] = 1; E[o + I.pAnt + 6] = vbuf[0]; E[o + I.pAnt + 8] = vbuf[2];
        const vh = E[o + I.vh];
        const v = Number.isFinite(it.v) && it.v >= 0 ? Math.min(it.v, vh + 1.5) : vh;
        // a bola perto: a atenção (menos piscadas)
        const aten = bola ? sm(18, 5, Math.hypot(bola.x - vbuf[0], bola.z - vbuf[2])) : 0;
        if (dt > 0) boca(k, o, dt, v, it.grito || 0);
        const pis = dt > 0 ? piscar(k, o, dt, E[o + I.efL], aten) : piscarAgora(o);
        // ---- as molas e o olhar: só com o rosto à vista (LOD0–1)
        if (fade > 0 && dt > 0) {
          ativos++;
          const pt = VIVO.impulso.ponto, pc = parCab.get(it.estiloCabelo ?? -1);
          const cls = pc ? VIVO.cabelo[pc.classe] : null, anc = pc ? pc.ancora : pt;
          const aR = mundo(S, b, pt[0], pt[1], pt[2], ancR), aC = mundo(S, b, anc[0], anc[1], anc[2], ancC);
          const pul = Math.hypot(aR[0] - E[o + I.pAnt], aR[1] - E[o + I.pAnt + 1], aR[2] - E[o + I.pAnt + 2]);
          if (corte || dt > VIVO.dtMax || (E[o + I.prime] < 2 && pul > VIVO.salto + VIVO.vSalto * dt)) { if (E[o + I.prime] < 2) est.assentados++; assentar(o); }
          if (E[o + I.prime] > 0) {
            // o histórico: 2 quadros (a velocidade de entrada) antes de guiar as molas
            // (o passa-baixa crítico começa no REGIME da rampa: atrás da âncora 2v/ω, na velocidade dela — começando em cima
            // dela, o filtro "assentava" no atraso de regime e dava um tranco de dezenas de m/s² depois de todo corte)
            // (no passo discreto o alvo do subpasso é o do FIM dele: o regime fica + v·h)
            if (E[o + I.prime] === 1) {
              const wf = 2 * Math.PI * VIVO.impulso.fc, hs = dt / Math.max(1, Math.ceil(dt / VIVO.hMax - 1e-9)), k = hs - 2 / wf;
              for (let q = 0; q < 3; q++) {
                const vr = (aR[q] - E[o + I.pAnt + q]) / dt, vc = (aC[q] - E[o + I.pAnt + 3 + q]) / dt;
                E[o + I.f + q] = aR[q] + k * vr; E[o + I.f + 3 + q] = vr;
                E[o + I.f + 6 + q] = aC[q] + k * vc; E[o + I.f + 9 + q] = vc;
              }
            }
            E[o + I.prime]--; E[o + I.tem2] = 0;
          } else {
            // subpassos: a âncora anda em reta dentro do quadro; o passa-baixa crítico (fc) dá a aceleração filtrada
            const ns = Math.max(1, Math.ceil(dt / VIVO.hMax - 1e-9)), h = dt / ns;
            const wf = 2 * Math.PI * VIVO.impulso.fc, G0 = VIVO.impulso.ganho, aMax = VIVO.impulso.aMax;
            const T = VIVO.tecido, L = VIVO.labio;
            // a gravidade no repouso da cabeça agora (R^T g) e a diferença para a de pé (−g do repouso)
            const lg = local(S, b, 0, -9.81, 0, gl);
            // a âncora dentro do quadro pela parábola dos 3 últimos quadros (a aceleração do desenho; em reta, a 30 qps o pico
            // caía ~13% do de 240 qps) — no 1º quadro depois do histórico, em reta
            const t2 = E[o + I.tem2] ? -dt - E[o + I.dtA] : 0, quad = !!E[o + I.tem2];
            for (let s = 1; s <= ns; s++) {
              const u = s / ns, tau = -dt + u * dt;
              const L0 = quad ? ((tau + dt) * (tau - t2)) / (dt * -t2) : u;
              const L1 = quad ? (tau * (tau - t2)) / (-dt * (-dt - t2)) : 1 - u;
              const L2 = quad ? (tau * (tau + dt)) / (t2 * (t2 + dt)) : 0;
              for (let an = 0; an < 2; an++) {
                if (an && !cls) break;
                const fo = o + I.f + an * 6, A = an ? aC : aR, pa = o + I.pAnt + an * 3, p2 = o + I.pAnt2 + an * 3;
                for (let q = 0; q < 3; q++) {
                  const alvo = A[q] * L0 + E[pa + q] * L1 + E[p2 + q] * L2;
                  const ac = wf * wf * (alvo - E[fo + q]) - 2 * wf * E[fo + 3 + q];
                  E[fo + 3 + q] += ac * h; E[fo + q] += E[fo + 3 + q] * h;
                  tmp[q] = ac * G0;
                }
                const am = Math.hypot(tmp[0], tmp[1], tmp[2]);
                if (am > aMax) for (let q = 0; q < 3; q++) tmp[q] *= aMax / am;
                const la = local(S, b, tmp[0], tmp[1], tmp[2], al);
                // a força por massa no repouso da cabeça: −R^T a + gz (R^T g − g de pé); gz: quanto da gravidade (o cabelo
                // penteado segura parte do peso; o rosto, toda)
                const gz = an ? cls.g : 1;
                const ix = -la[0] + gz * lg[0], iy = -la[1] + gz * (lg[1] + 9.81), iz = -la[2] + gz * lg[2];
                if (an === 0) { mola(o + I.tec, T.f, T.zeta, ix, iy, iz, h); mola(o + I.lab, L.f, L.zeta, ix, iy, iz, h); }
                else mola(o + I.cab, cls.f, cls.zeta, ix, iy, iz, h, cls.fy ?? 1);
              }
            }
          }
          for (let q = 0; q < 6; q++) E[o + I.pAnt2 + q] = E[o + I.pAnt + q];
          E[o + I.tem2] = E[o + I.prime] === 0 ? 1 : 0; E[o + I.dtA] = dt;
          for (let q = 0; q < 3; q++) { E[o + I.pAnt + q] = aR[q]; E[o + I.pAnt + 3 + q] = aC[q]; }
          // a saída (o teto suave)
          teto3(o + I.tec, VIVO.tecido.max, saida, o16, fade);
          teto3(o + I.lab, VIVO.labio.max, saida, o16 + 4, fade);
          saida[o16 + 4] = Math.max(saida[o16 + 4], -VIVO.labio.recuo * fade);
          if (cls) teto3(o + I.cab, cls.max, saida, o16 + 12, fade);
          if (anat) { olharPara(k, S, b, bola, dt, true); olhosSaida(k, S, b, saida, o16); }
        } else {
          // de longe (ou na pausa): as molas assentam; o olhar volta à frente quando aparecer
          if (fade <= 0) { if (E[o + I.prime] < 2 || E[o + I.tec] !== 0) assentar(o); G[k * NG + 17] = 0; }
          else if (anat) {
            // pausa (dt 0): as molas e o olhar congelam onde estão
            const pc = parCab.get(it.estiloCabelo ?? -1), cls = pc ? VIVO.cabelo[pc.classe] : null;
            teto3(o + I.tec, VIVO.tecido.max, saida, o16, fade);
            teto3(o + I.lab, VIVO.labio.max, saida, o16 + 4, fade);
            saida[o16 + 4] = Math.max(saida[o16 + 4], -VIVO.labio.recuo * fade);
            if (cls) teto3(o + I.cab, cls.max, saida, o16 + 12, fade);
            olhosSaida(k, S, b, saida, o16);
          }
        }
        saida[o16 + 3] = fade > 0 ? E[o + I.maxila] : 0;
        saida[o16 + 7] = fade > 0 ? pis : 0;
        saida[o16 + 15] = fade;
        // a pele dos closes (Etapa 5.4): o esforço lento (0–1) sai em T2.w para o suor (render/pele.js suorDe, no humano3d.js)
        saida[o16 + 11] = E[o + I.efL];
        // testes e folhas: os valores forçados por cima
        const fz = forcado?.get(id);
        if (fz) {
          if (fz.piscar != null) saida[o16 + 7] = fz.piscar;
          if (fz.boca != null) saida[o16 + 3] = fz.boca;
          if (fz.olhar) { saida[o16 + 8] = saida[o16 + 9] = fz.olhar[0]; saida[o16 + 10] = fz.olhar[1]; }
          if (fz.cabelo) for (let q = 0; q < 3; q++) saida[o16 + 12 + q] = fz.cabelo[q];
          if (fz.tecido) for (let q = 0; q < 3; q++) saida[o16 + q] = fz.tecido[q];
          if (fz.labio) for (let q = 0; q < 3; q++) saida[o16 + 4 + q] = fz.labio[q];
          saida[o16 + 15] = 1;
        }
      }
      est.ativos = ativos; est.quadros++;
      if (t0) est.ms += performance.now() - t0;
      return saida;
    },
  };
  function piscarAgora(o) {
    // (dt 0: a pausa congela a piscada onde ela está)
    if (E[o + I.pisF] === 0) return 0;
    const t = E[o + I.pisT], D = E[o + I.pisD], H = E[o + I.pisH], U = E[o + I.pisU], A = E[o + I.pisA];
    if (t < D) return A * (1 - Math.cos(Math.PI * t / D)) / 2;
    if (t < D + H) return A;
    const u = Math.min(1, (t - D - H) / U);
    return A * (1 - u) * (1 - u) * (1 - u);
  }
}

// ------------------------------------------------------------------------------------------------------------ o shader em JS
/**
 * A deformação do rosto de um vértice no repouso (a MESMA conta do vertex shader de render/humano3d.js, para os testes):
 * p, n: [x, y, z] (já com a forma); vivo, olho: os 4 pesos (0–1); T: os 16 floats da saída do boneco; anat; dpc: o
 * deslocamento do centro de cada olho pela forma ([[x, y, z], [x, y, z]] ou null). Devolve {p, n} novos.
 */
export function deformarRosto(p, n, vivo, olho, T, anat, dpc = null) {
  let [x, y, z] = p, [nx, ny, nz] = n;
  if (!(T[15] > 0)) return { p: [x, y, z], n: [nx, ny, nz] };
  const rotZ = (vx, vy, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * vx - s * vy, s * vx + c * vy]; };
  const rotY = (vx, vz, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * vx - s * vz, s * vx + c * vz]; };
  if (olho[0] + olho[1] + olho[2] > 0) {
    const b = olho[3] > 0.5 ? 1 : 0, o = anat.olhos[b];
    const cx = o.c[0] + (dpc ? dpc[b][0] : 0), cy = o.c[1] + (dpc ? dpc[b][1] : 0), cz = o.c[2] + (dpc ? dpc[b][2] : 0);
    let qx = x - cx, qy = y - cy, qz = z - cz;
    if (olho[2] > 0.5) {
      const yaw = b ? T[9] : T[8], pitch = T[10];
      [qx, qy] = rotZ(qx, qy, pitch); [qx, qz] = rotY(qx, qz, yaw);
      [nx, ny] = rotZ(nx, ny, pitch); [nx, nz] = rotY(nx, nz, yaw);
    } else {
      const a = anguloPalpebra(olho[0], olho[1], T[7], T[10], anat.fechar);
      [qx, qy] = rotZ(qx, qy, a); [nx, ny] = rotZ(nx, ny, a);
    }
    x = cx + qx; y = cy + qy; z = cz + qz;
  }
  if (vivo[2] > 0) {
    const [ax, ay] = anat.atm, a = -T[3] * vivo[2];
    const [qx, qy] = rotZ(x - ax, y - ay, a);
    x = ax + qx + VIVO.boca.translada * T[3] * vivo[2]; y = ay + qy;
    [nx, ny] = rotZ(nx, ny, a);
  }
  x += vivo[0] * T[0] + vivo[1] * T[4]; y += vivo[0] * T[1] + vivo[1] * T[5]; z += vivo[0] * T[2] + vivo[1] * T[6];
  return { p: [x, y, z], n: [nx, ny, nz] };
}
/** O giro da pálpebra (rad; < 0 desce) pelos pesos de cima (wc) e de baixo (wb), o piscar B e o pitch do olhar. */
export function anguloPalpebra(wc, wb, B, pitch, fechar) {
  const P = VIVO.piscar, O = VIVO.olhar, pc = clamp(pitch, -O.baixo, O.cima);
  return wc * (-B * P.fecha * P.deCima * fechar + O.segueLid * pc * (1 - B))
    + wb * (B * P.fecha * (1 - P.deCima) * fechar + O.segueLidBaixo * pc * (1 - B));
}
