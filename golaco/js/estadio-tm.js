// O ESTÁDIO TOTAL MATCH (pura: sem three.js nem DOM; sob demanda, só com ?tm e o Estádio Total Match — a edição pública, o
// jogo neutro e o estádio fora da base). Pedido do dono (02/12): "o estádio do total match podia ser bem mais legal né" — a
// "Arena icônica TM": forma própria, como o Maracanã; arena fechada de 2 anéis com camarotes, fachada preta com faixas de LED
// verde que acendem à noite e pulsam no gol, o anel do teto com a marca TM, 4 telões nos cantos e a praça da entrada com a
// marca, vista no pré-jogo. Antes ele era o Estádio Golaço com o nome e o mosaico trocados.
//
// Fictício e ORIGINAL (PESQUISA-ESTADIO.md §21): a cara é a do TM — preto #050807 e verde #22c55e, a marca do próprio TM —,
// sem a assinatura de um estádio real (nada da pele de almofadas da Allianz Arena nem do "halo" do Mercedes-Benz). O que é
// só dele: as LÂMINAS DIAGONAIS de LED da fachada, na inclinação das letras da marca (o "TM" inclinado), as duas faixas de LED
// nos anéis e a cornija; a faixa de LED (ribbon) na face dos camarotes, entre os anéis, por toda a volta; a faixa do anel do
// teto com a marca; os 4 telões de canto (a marca e os escudos e as cores dos dois times, sem texto de lance); a praça com a
// marca no piso e o totem.
//
// A FORMA é uma forma GENÉRICA (estadio-generico.js, família 'arena': a mesma planta dos 105 estádios de forma da base, com os
// lugares da torcida, os sólidos da câmera, os trilhos do pré-jogo, a sombra do estádio e os fotógrafos já conferidos) com o
// que é só do TM por cima (`P.tm`): a faixa dos camarotes, a faixa do anel do teto, as marcas no teto, a praça e o totem; o
// sólido da planta ganha a faixa do anel (dentro) e o totem (fora). Os telões de canto são a marca 'telao' de lado 'cantos'
// da planta genérica (o sólido, a sombra e as cadeiras perto deles vêm de lá).
//
// O LED: `ledBrilho` (JS) = `LED_GLSL` (o vertex shader do desenho, render/estadio-tm.js): o brilho de cada ponto pela hora,
// pela corrida lenta da fachada à noite e pelo PULSO do gol e da chance — a amplitude pelo ânimo da torcida (render/emocao.js:
// a excitação e a tensão de agora) e a ONDA do lance (a mesma de render/onda-reacao.js: a origem e a idade do lance mais novo)
// andando pelo estádio a `LED_TM.vel` m/s a partir da bola, piscando a `freq` Hz e apagando em `tau` s. Os uniforms do ânimo e
// da onda são os MESMOS objetos da torcida (render/torcida.js uniforms): nada por quadro aqui. Só desenho: a simulação não muda.
import { criarPlantaGenerica } from './estadio-generico.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const suave = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

/** As cores do TM (css/tm.css: o preto e o verde da marca). */
export const CORES_TM = Object.freeze({ preto: '#050807', painel: '#0b0f0d', grafite: '#161d19', verde: '#22c55e', verdeClaro: '#4ade80', branco: '#eef5f0' });

/**
 * A forma do Estádio Total Match (o formato do `forma` do estadios.json; contrato "Estádios de forma genérica"): a arena de
 * cantos fechados, 2 anéis com os camarotes entre eles nos 4 lados (as principais um pouco mais fundas), o anel da cobertura
 * escura sobre o anel de compressão, a fachada preta, as cadeiras do anel de baixo verdes e as de cima grafite e os 4 telões de
 * canto.
 * ~52 mil lugares (o porte das arenas de Copa: Arena do Grêmio 55,7 mil, Allianz Parque 43,7 mil).
 */
export const FORMA_TM = Object.freeze({
  familia: 'arena', planta: 'retangular_cantos_curvos', cantos: 'fechados', pista: false, recuo: [8.5, 10],
  lados: { la: [38, 29, 2, 1, 1], ca: [38, 29, 2, 1, 1], fa: [32, 25, 2, 1, 1], fb: [32, 25, 2, 1, 1] },
  cob: { tipo: 'anel', mat: 'metal', cor: '#1d2521', sust: 'anel_compressao', alto: 42, estr: '#101614' },
  fach: { estilo: 'paineis', cor: CORES_TM.painel, cor2: CORES_TM.grafite, led: CORES_TM.verde, casca: false },
  cad: ['#1e8048', '#2a312d'], padrao: 'faixas',
  marcas: [{ tipo: 'telao', lado: 'cantos' }],
  entorno: { tipo: 'urbano_denso', relevo: 'morros', agua: 'nenhuma' },
  capacidade: 52000, orientacao: 14, letreiro: 'Estádio Total Match', regiao: 'br',
});

/**
 * O LED do estádio. Os tipos (o 2º argumento de ledBrilho): 0 a faixa dos camarotes (ribbon, dentro), 1 a faixa do anel do
 * teto e as marcas no teto, 2 os telões, 3 a fachada e o totem (fora). `dia`/`noite`: o brilho de base de cada tipo (o
 * multiplicador da cor da textura emissiva); de dia a fachada fica quase apagada (as faixas de vidro verde-escuro aparecem
 * pela cor), os telões e a faixa dos camarotes acesos (telas). `limiar`/`tensao`: a amplitude do pulso pelo ânimo — a
 * excitação maior dos dois grupos (o gol: 1) e um pouco da tensão (a chance: 0,9 × 0,4). `vel` (m/s): a onda do pulso
 * andando pelo estádio a partir da origem do lance (a bola); `freq` (Hz) as piscadas; `tau` (s) o fim; `ganho` o topo.
 * `corrida`: à noite, uma faixa mais clara dando a volta na fachada (`voltas` por volta, `vel` rad/s, `forca`, `pot` a
 * largura).
 */
export const LED_TM = Object.freeze({
  dia: Object.freeze([0.55, 0.5, 0.92, 0.04]),
  noite: Object.freeze([0.9, 0.95, 1.0, 0.85]),
  limiar: Object.freeze([0.3, 0.95]), tensao: Object.freeze([0.5, 1.0, 0.4]),
  vel: 80, freq: 2.2, tau: 2.4, ganho: 1.35,
  corrida: Object.freeze({ voltas: 3, vel: 0.9, forca: 0.32, pot: 6 }),
});

/**
 * O brilho do LED no ponto (x, z) do tipo `tipo` (0–3: LED_TM). U = {noite (0–1), tempo (s: o relógio da torcida, uTempo),
 * excita: [casa, fora], tensao: [casa, fora], onda: Float32Array(4 · vagas) — por vaga (x, z, idade, w), a mais nova primeiro
 * (render/emocao.js uniformsOnda)}. A MESMA conta de LED_GLSL (float; GPU = JS no teste-estadio).
 */
export function ledBrilho(x, z, tipo, U) {
  const L = LED_TM, k = tipo | 0;
  const base = lerp(L.dia[k], L.noite[k], U.noite);
  let corrida = 0;
  if (k === 3) {
    const C = L.corrida, c = 0.5 + 0.5 * Math.cos(Math.atan2(z, x) * C.voltas - U.tempo * C.vel);
    corrida = U.noite * C.forca * Math.pow(c, C.pot);
  }
  const ex = Math.max(U.excita[0], U.excita[1]), te = Math.max(U.tensao[0], U.tensao[1]);
  const amp = Math.max(suave(L.limiar[0], L.limiar[1], ex), L.tensao[2] * suave(L.tensao[0], L.tensao[1], te));
  let pulso = 0;
  const O = U.onda;
  if (O && O[3] > 0.5) {
    const local = O[2] - Math.hypot(x - O[0], z - O[1]) / L.vel;
    if (local >= 0) pulso = amp * L.ganho * Math.exp(-local / L.tau) * (0.5 + 0.5 * Math.cos(2 * Math.PI * L.freq * local));
  }
  return base + corrida + pulso;
}

const g = v => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/**
 * `float ledBrilho(vec3 p, float tipo)` e os uniforms dela: uLedNoite (float), uTempo (float), uExcita e uTensao (vec2),
 * uOndaO (vec4[vagas]) — os quatro últimos os MESMOS objetos da torcida (render/torcida.js uniforms). `vagas` = o tamanho do
 * uOndaO (render/emocao.js EMOCAO.onda.vagas).
 */
export function ledGLSL(vagas = 3) {
  const L = LED_TM, C = L.corrida;
  return `
uniform float uLedNoite;
uniform float uTempo;
uniform vec2 uExcita;
uniform vec2 uTensao;
uniform vec4 uOndaO[${vagas}];
float ledBrilho(vec3 p, float tipo) {
  float b0 = tipo < 0.5 ? ${g(L.dia[0])} : tipo < 1.5 ? ${g(L.dia[1])} : tipo < 2.5 ? ${g(L.dia[2])} : ${g(L.dia[3])};
  float b1 = tipo < 0.5 ? ${g(L.noite[0])} : tipo < 1.5 ? ${g(L.noite[1])} : tipo < 2.5 ? ${g(L.noite[2])} : ${g(L.noite[3])};
  float base = mix(b0, b1, uLedNoite);
  float corrida = 0.0;
  if (tipo > 2.5) {
    float c = 0.5 + 0.5 * cos(atan(p.z, p.x) * ${g(C.voltas)} - uTempo * ${g(C.vel)});
    corrida = uLedNoite * ${g(C.forca)} * pow(c, ${g(C.pot)});
  }
  float ex = max(uExcita.x, uExcita.y), te = max(uTensao.x, uTensao.y);
  float amp = max(smoothstep(${g(L.limiar[0])}, ${g(L.limiar[1])}, ex), ${g(L.tensao[2])} * smoothstep(${g(L.tensao[0])}, ${g(L.tensao[1])}, te));
  float pulso = 0.0;
  vec4 o = uOndaO[0];
  if (o.w > 0.5) {
    float local = o.z - length(p.xz - o.xy) / ${g(L.vel)};
    if (local >= 0.0) pulso = amp * ${g(L.ganho)} * exp(-local / ${g(L.tau)}) * (0.5 + 0.5 * cos(${g(2 * Math.PI * L.freq)} * local));
  }
  return base + corrida + pulso;
}
`;
}

/**
 * As medidas das peças só do TM (m): a faixa dos camarotes (`faixa`: no alto da face dos camarotes, `topo` abaixo do piso do
 * corredor do anel de cima, `alto` de altura, `frente` à frente dela — acima das cabeças da última fileira do anel de baixo,
 * como o "ribbon" na testeira do anel de cima das arenas de hoje; os camarotes de vidro embaixo dela), a faixa do anel do teto (`anel`: na frente da testeira da borda de dentro da cobertura — a da arena
 * genérica, de 1,6 m, com a fileira de lâmpadas embaixo —, de `acima` abaixo da borda até `alto`; ela fica dentro do sólido
 * da cobertura, que pendura 2,2 m debaixo da borda de dentro: o sólido e a sombra não mudam), as marcas no teto (`teto`: no
 * meio dos lados compridos, `larg` × a profundidade da chapa com `folga` nas bordas, `acima` da chapa), a praça (`praca`: o
 * círculo da marca no piso, `dz` m à frente da fachada de cá, `raio`) e o totem (`totem`: o monólito preto com a marca acesa,
 * em x e `dz` à frente da fachada, larg × prof × alto, virado para quem chega).
 */
export const PECAS_TM = Object.freeze({
  faixa: Object.freeze({ topo: 0.1, alto: 1.1, frente: 0.06 }),
  anel: Object.freeze({ acima: 0.02, alto: 1.98, frente: 0.06 }),
  teto: Object.freeze({ larg: 34, folga: 3.5, acima: 0.25 }),
  praca: Object.freeze({ dz: 27, raio: 13 }),
  totem: Object.freeze({ x: 34, dz: 34, larg: 7.5, prof: 2.2, alto: 15, rumo: -0.42 }),
});

/**
 * As colunas do desenho (θ) da volta inteira: as mesmas da arena genérica (render/estadio-generico.js criarTigela: os trechos
 * da planta com NCOL colunas pela qualidade) — as faixas do TM seguem as MESMAS cordas da face dos camarotes e da testeira
 * (numa curva, a corda passa até 0,7 m para dentro da curva de verdade nos cantos: a faixa pela curva ficava atrás da face).
 */
export function colunasDaVolta(P, qualidade = 'media') {
  const NCOL = qualidade === 'alta' ? 176 : qualidade === 'baixa' ? 96 : 128;
  const ths = [];
  for (const tr of P.trechos(NCOL)) for (const th of tr.cols(0)) ths.push(th);
  ths.sort((a, b) => a - b);
  return ths.filter((t, i) => i === 0 || t - ths[i - 1] > 1e-9);
}

export function criarPlantaTM(opc = {}) {
  const P = criarPlantaGenerica(FORMA_TM, opc);
  if (!P) return null;
  const PT = PECAS_TM;
  // a face dos camarotes: o nó de tipo 1 (a face) do perfil do lado de lá (os 4 lados têm os mesmos anéis: o mesmo s)
  const nos = P.nos[0];
  const iF = nos.findIndex(n => n[2] === 1);
  const faixa = { s0: nos[iF - 1][0], s1: nos[iF][0] };
  // as marcas no teto: no meio dos dois lados compridos, deitadas na chapa (do aéreo)
  const teto = [];
  for (const th of [-Math.PI / 2, Math.PI / 2]) {
    const c = P.cobEm(th);
    if (!c) continue;
    teto.push({ th, dentro: c.dentro + PT.teto.folga, fora: c.fora - PT.teto.folga, yDentro: c.yDentro, yFora: c.yFora, cobDentro: c.dentro, cobFora: c.fora, larg: PT.teto.larg });
  }
  // a praça da entrada (o lado de cá) e o totem
  const zF = P.rFach(Math.PI / 2);
  const praca = { x: 0, z: zF + PT.praca.dz, raio: PT.praca.raio };
  const T = PT.totem;
  const totem = { x: T.x, z: zF + T.dz, larg: T.larg, prof: T.prof, alto: T.alto, rumo: T.rumo };
  const teloes = P.marcas.filter(m => m.tipo === 'telao' && m.canto);

  /** O ponto está no totem (com a folga f)? */
  function noTotem(x, y, z, f) {
    if (y > totem.alto + f) return false;
    const dx = x - totem.x, dz = z - totem.z, c = Math.cos(totem.rumo), s = Math.sin(totem.rumo);
    const u = dx * c + dz * s, v = -dx * s + dz * c;
    return Math.abs(u) <= totem.larg / 2 + f && Math.abs(v) <= totem.prof / 2 + f;
  }
  const solidoBase = P.solido;
  P.solido = (x, y, z, f = 0.3, fora = true, noTunel = false) => {
    const s = solidoBase(x, y, z, f, fora, noTunel);
    if (s) return s;
    if (fora && noTotem(x, y, z, f)) return 'totem';
    return null;
  };
  // as bancas, as barracas e os mastros da praça longe do totem e do círculo da marca (os torcedores podem pisar nele)
  const pecasBase = P.pecasRua;
  let _pecas = null;
  P.pecasRua = () => _pecas ?? (_pecas = pecasBase().filter(o => o.tipo === 'poste' || Math.hypot(o.x - totem.x, o.z - totem.z) > Math.max(totem.larg, totem.prof) / 2 + 5));
  P.tm = { forma: FORMA_TM, faixa, teto, praca, totem, teloes, noTotem };
  P.estadioTM = true;
  return P;
}

// ------------------------------------------------------------------ o desenho das peças (os arrays: render/estadio-tm.js monta)
// 1024 × 512: a faixa dos camarotes (x 0–992, y 0–64: ~19 m × 1,25 m), a faixa do anel (x 0–992, y 64–192: ~15 m × 2 m), a
// tela do telão (x 0–576, y 192–512: 16:9), a marca (x 592–1016, y 200–504; fora dela alfa 0: o teto e o piso aparecem), o
// bloco BRANCO (x 1000–1024, y 0–64: a estrutura da cobertura, as lâmpadas, o granito e o totem, pela cor do vértice) e o
// bloco VERDE (x 1000–1024, y 64–192: o anel de LED da praça). O mapa e a textura emissiva são a MESMA textura.
export const ATLAS = { W: 1024, H: 512, faixa: [0, 0, 992, 64], anel: [0, 64, 992, 192], telao: [0, 192, 576, 512], teto: [592, 200, 1016, 504], branco: [1000, 0, 1024, 64], verde: [1000, 64, 1024, 192] };
export const uvDe = (reg, a, b) => [(reg[0] + a * (reg[2] - reg[0])) / ATLAS.W, 1 - (reg[1] + (1 - b) * (reg[3] - reg[1])) / ATLAS.H];
export const UV_BR = uvDe(ATLAS.branco, 0.5, 0.5), UV_VD = uvDe(ATLAS.verde, 0.5, 0.5);

// ------------------------------------------------------------------ a malha (posição, uv, cor, aTm)
function malhaTM() {
  const pos = [], uv = [], cr = [], tm = [], idx = [];
  let n = 0;
  return {
    v(p, u, c, tipo, ca) { pos.push(p[0], p[1], p[2]); uv.push(u[0], u[1]); if (typeof c === 'number') cr.push(c, c, c); else cr.push(c.r, c.g, c.b); tm.push(tipo, ca); return n++; },
    /** Quadrilátero a (baixo-esq.), b (baixo-dir.), c (cima-dir.), d (cima-esq.): a frente para quem o vê assim (anti-horário). */
    q(a, b, c, d, ua, ub, uc, ud, cor, tipo, ca = 0) {
      const i = this.v(a, ua, cor, tipo, ca), j = this.v(b, ub, cor, tipo, ca), k = this.v(c, uc, cor, tipo, ca), l = this.v(d, ud, cor, tipo, ca);
      idx.push(i, j, k, i, k, l);
    },
    tri(a, b, c, u, cor, tipo, ca = 0) { const i = this.v(a, u, cor, tipo, ca), j = this.v(b, u, cor, tipo, ca), k = this.v(c, u, cor, tipo, ca); idx.push(i, j, k); },
    dados() { return { pos, uv, cr, tm, idx }; },
    get n() { return n; },
  };
}

/**
 * Uma faixa vertical ao longo de uma volta fechada de pontos [{x, z, y0, y1, ca}] (a frente virada para o meio do campo), com
 * a região `reg` do atlas repetida a cada `ladrilho` m (o ladrilho é ajustado para caber um número inteiro na volta; o
 * trecho que cruza a divisa de dois ladrilhos é dividido nela).
 */
function faixaVolta(L, pts, reg, ladrilho, cor, tipo) {
  const n = pts.length;
  let total = 0;
  const comp = [0];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; total += Math.hypot(b.x - a.x, b.z - a.z); comp.push(total); }
  const nLad = Math.max(1, Math.round(total / ladrilho)), lad = total / nLad;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const s0 = comp[i], s1 = comp[i + 1];
    // os cortes do trecho nas divisas dos ladrilhos
    const cortes = [s0];
    for (let k = Math.ceil(s0 / lad + 1e-9); k * lad < s1 - 1e-9; k++) cortes.push(k * lad);
    cortes.push(s1);
    for (let j = 0; j + 1 < cortes.length; j++) {
      const ta = (cortes[j] - s0) / Math.max(1e-9, s1 - s0), tb = (cortes[j + 1] - s0) / Math.max(1e-9, s1 - s0);
      const P = t => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y0: a.y0 + (b.y0 - a.y0) * t, y1: a.y1 + (b.y1 - a.y1) * t });
      const p = P(ta), q = P(tb);
      const k0 = Math.floor((cortes[j] + 1e-7) / lad), ua = cortes[j] / lad - k0, ub = Math.min(1, cortes[j + 1] / lad - k0);
      const ca = a.ca && b.ca ? 1 : 0;
      L.q([p.x, p.y0, p.z], [q.x, q.y0, q.z], [q.x, q.y1, q.z], [p.x, p.y1, p.z], uvDe(reg, ua, 0), uvDe(reg, ub, 0), uvDe(reg, ub, 1), uvDe(reg, ua, 1), cor, tipo, ca);
    }
  }
}

/**
 * As peças só do TM: a faixa dos camarotes (tipo 0), a faixa do anel do teto e as marcas do teto (1), as telas dos telões
 * (2) e a praça com o totem (3 e a estrutura escura −1; aTm.y = 2: só nos planos de fora). Devolve os arrays da malha.
 */
export function pecasTM(P, q = 'media') {
  const L = malhaTM(), PT = PECAS_TM, T = P.tm;
  // as colunas da arena genérica (as mesmas cordas da face dos camarotes e da testeira) e as faixas `frente` m à frente delas
  const ths = colunasDaVolta(P, q);
  const comFrente = (pts, frente) => pts.map((p, i) => {
    // a normal (para o meio do campo) da média das duas cordas que chegam no ponto: as pontas das cordas vizinhas se encontram
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
    let nx = -(b.z - a.z), nz = b.x - a.x;
    const l = Math.hypot(nx, nz) || 1;
    nx /= l; nz /= l;
    if (nx * p.x + nz * p.z > 0) { nx = -nx; nz = -nz; }
    return { ...p, x: p.x + nx * frente, z: p.z + nz * frente };
  });
  // a faixa dos camarotes: no alto da face entre os anéis (o pé da face em s0, o alto em s1 da planta)
  const pts = ths.map(th => {
    const [x, z] = P.ponto(th, T.faixa.s0), y1 = P.perfil(T.faixa.s1, th) - PT.faixa.topo;
    return { x, z, y0: y1 - PT.faixa.alto, y1, ca: P.setor(x, z) === 3 };
  });
  const [fx0, fy0, fx1, fy1] = ATLAS.faixa;
  faixaVolta(L, comFrente(pts, PT.faixa.frente), ATLAS.faixa, PT.faixa.alto * (fx1 - fx0) / (fy1 - fy0), 0.22, 0);
  // a faixa do anel do teto: na frente da testeira e das lâmpadas da borda de dentro da cobertura
  const ptsA = [];
  for (const th of ths) {
    const c = P.cobEm(th);
    if (!c) continue;
    const x = c.dentro * Math.cos(th), z = c.dentro * Math.sin(th);
    ptsA.push({ x, z, y0: c.yDentro - PT.anel.acima - PT.anel.alto, y1: c.yDentro - PT.anel.acima, ca: P.setor(x, z) === 3 });
  }
  const [ax0, ay0, ax1, ay1] = ATLAS.anel;
  if (ptsA.length === ths.length) faixaVolta(L, comFrente(ptsA, PT.anel.frente), ATLAS.anel, PT.anel.alto * (ax1 - ax0) / (ay1 - ay0), 0.3, 1);
  // as marcas do teto (deitadas na chapa, o alto da marca para o lado de lá: lidas de quem olha do lado de cá)
  for (const m of T.teto) {
    const rm = (m.dentro + m.fora) / 2, h = Math.min(m.fora - m.dentro, m.larg / 1.41), w = h * 1.41;
    const yEm = r => m.yFora + (m.yDentro - m.yFora) * (m.cobFora - r) / (m.cobFora - m.cobDentro) + PT.teto.acima;
    const sz = Math.sin(m.th) < 0 ? -1 : 1;
    const rPerto = sz < 0 ? rm - h / 2 : rm + h / 2, rLonge = sz < 0 ? rm + h / 2 : rm - h / 2;
    L.q([-w / 2, yEm(rPerto), sz * rPerto], [w / 2, yEm(rPerto), sz * rPerto], [w / 2, yEm(rLonge), sz * rLonge], [-w / 2, yEm(rLonge), sz * rLonge],
      uvDe(ATLAS.teto, 0, 0), uvDe(ATLAS.teto, 1, 0), uvDe(ATLAS.teto, 1, 1), uvDe(ATLAS.teto, 0, 1), 1, 1, sz > 0 ? 1 : 0);
  }
  // as telas dos telões de canto (na frente da tela da caixa do telão genérico: render/estadio-generico.js estruturaExtra)
  for (const m of T.teloes) {
    const fx = Math.cos(m.th), fz = Math.sin(m.th), R = [-fz, 0, fx];
    const c = [m.x - fx * 0.68, m.y, m.z - fz * 0.68], w = (m.larg - 0.6) / 2, h = (m.alt - 0.6) / 2;
    const p = (a, b) => [c[0] + R[0] * a * w, c[1] + b * h, c[2] + R[2] * a * w];
    L.q(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), uvDe(ATLAS.telao, 0, 0), uvDe(ATLAS.telao, 1, 0), uvDe(ATLAS.telao, 1, 1), uvDe(ATLAS.telao, 0, 1), 0.22, 2, 0);
  }
  // a praça (só fora): o círculo de granito, o anel de LED, a marca no piso e o totem
  {
    const pr = T.praca, to = T.totem, NC = 48, granito = 0.11;
    const anel = (r0, r1, y, cor, tipo, uvA) => {
      for (let i = 0; i < NC; i++) {
        const a0 = (2 * Math.PI * i) / NC, a1 = (2 * Math.PI * (i + 1)) / NC;
        const P0 = (r, a) => [pr.x + r * Math.cos(a), y, pr.z + r * Math.sin(a)];
        // (a frente para cima: anti-horário visto de cima, com z para baixo na tela de quem olha de cima)
        L.q(P0(r0, a1), P0(r1, a1), P0(r1, a0), P0(r0, a0), uvA, uvA, uvA, uvA, cor, tipo, 2);
      }
    };
    anel(0, pr.raio + 1.2, 0.03, granito, -1, UV_BR);
    anel(pr.raio + 0.15, pr.raio + 0.6, 0.045, 1, 3, UV_VD);
    // a marca no piso: o alto para longe da fachada (lida de quem chega pela praça e do aéreo)
    const R = pr.raio * 0.86, H = R / 1.41, y = 0.05;
    L.q([pr.x - R, y, pr.z + H], [pr.x + R, y, pr.z + H], [pr.x + R, y, pr.z - H], [pr.x - R, y, pr.z - H], uvDe(ATLAS.teto, 0, 0), uvDe(ATLAS.teto, 1, 0), uvDe(ATLAS.teto, 1, 1), uvDe(ATLAS.teto, 0, 1), 1, 3, 2);
    // o totem: a caixa preta e a marca acesa na face larga virada para quem chega (+v)
    const c = Math.cos(to.rumo), s = Math.sin(to.rumo), U = [c, s], V = [-s, c];
    const P3 = (u, v, yy) => [to.x + U[0] * u + V[0] * v, yy, to.z + U[1] * u + V[1] * v];
    const w = to.larg / 2, d = to.prof / 2, h = to.alto, preto = 0.06;
    L.q(P3(w, -d, 0), P3(-w, -d, 0), P3(-w, -d, h), P3(w, -d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    L.q(P3(-w, -d, 0), P3(-w, d, 0), P3(-w, d, h), P3(-w, -d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    L.q(P3(w, d, 0), P3(w, -d, 0), P3(w, -d, h), P3(w, d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    L.q(P3(-w, d, h), P3(w, d, h), P3(w, -d, h), P3(-w, -d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    L.q(P3(-w, d, 0), P3(w, d, 0), P3(w, d, h), P3(-w, d, h), UV_BR, UV_BR, UV_BR, UV_BR, preto, -1, 2);
    // a faixa de LED de cima a baixo na quina e a marca na face
    L.q(P3(w - 0.35, d + 0.02, 0.4), P3(w - 0.1, d + 0.02, 0.4), P3(w - 0.1, d + 0.02, h - 0.4), P3(w - 0.35, d + 0.02, h - 0.4), UV_VD, UV_VD, UV_VD, UV_VD, 1, 3, 2);
    const ym = h * 0.6, hm = Math.min(h * 0.42, to.larg * 0.62), wm = hm * 1.41 / 2;
    L.q(P3(-wm, d + 0.03, ym - hm / 2), P3(wm, d + 0.03, ym - hm / 2), P3(wm, d + 0.03, ym + hm / 2), P3(-wm, d + 0.03, ym + hm / 2),
      uvDe(ATLAS.teto, 0, 0), uvDe(ATLAS.teto, 1, 0), uvDe(ATLAS.teto, 1, 1), uvDe(ATLAS.teto, 0, 1), 1, 3, 2);
  }
  return L.dados();
}

