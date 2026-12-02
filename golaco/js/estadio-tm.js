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
 * As medidas das peças só do TM (m): a faixa dos camarotes (`faixa`: da base da face dos camarotes, `alto` de altura,
 * `frente` à frente dela), a faixa do anel do teto (`anel`: pendurada `alto` m debaixo da borda de dentro, `frente` para o
 * campo), as marcas no teto (`teto`: no meio dos lados compridos, `larg` × a profundidade da chapa com `folga` nas bordas), a
 * praça (`praca`: o círculo da marca no piso, `dz` m à frente da fachada de cá, `raio`) e o totem (`totem`: o monólito preto
 * com a marca acesa, em x e `dz` à frente da fachada, larg × prof × alto, virado para quem chega).
 */
export const PECAS_TM = Object.freeze({
  faixa: Object.freeze({ base: 0.12, alto: 1.25, frente: 0.05 }),
  anel: Object.freeze({ alto: 3.6, frente: 0.3, folga: 0.4 }),
  teto: Object.freeze({ larg: 34, folga: 3.5, acima: 0.25 }),
  praca: Object.freeze({ dz: 27, raio: 13 }),
  totem: Object.freeze({ x: 34, dz: 34, larg: 7.5, prof: 2.2, alto: 15, rumo: -0.42 }),
});

/**
 * A planta do Estádio Total Match: a planta genérica da FORMA_TM (a mesma interface de estadio-planta.js criarPlanta — os
 * lugares, os sólidos, os trilhos, a festa) + `tm` = {faixa (a face dos camarotes: s0, s1 da planta), anel (a tabela da faixa
 * do anel do teto: {th, r, y0, y1} por ângulo), teto ([{x, z, rumo, larg, dentro, fora}] das marcas no teto), praca ({x, z,
 * raio}), totem ({x, z, larg, prof, alto, rumo, cx, cz: o canto mais perto e o mais longe}), teloes (as marcas 'telao' de
 * canto)}. opc = {dividida} (o clássico: a torcida dividida). O sólido ganha a faixa do anel (dentro e fora) e o totem (só
 * `fora`: o pré-jogo); as peças da rua da praça saem de perto do totem.
 */
export function criarPlantaTM(opc = {}) {
  const P = criarPlantaGenerica(FORMA_TM, opc);
  if (!P) return null;
  const PT = PECAS_TM;
  // a face dos camarotes: o nó de tipo 1 (a face) do perfil do lado de lá (os 4 lados têm os mesmos anéis: o mesmo s)
  const nos = P.nos[0];
  const iF = nos.findIndex(n => n[2] === 1);
  const faixa = { s0: nos[iF - 1][0], s1: nos[iF][0] };
  // a faixa do anel do teto: debaixo da borda de dentro da cobertura, por ângulo (720 amostras, a volta inteira)
  const NA = 720, anel = [];
  for (let i = 0; i < NA; i++) {
    const th = -Math.PI + (2 * Math.PI * i) / NA, c = P.cobEm(th);
    if (!c) { anel.push(null); continue; }
    const r = c.dentro - PT.anel.frente, y1 = c.yDentro - PT.anel.folga;
    anel.push({ th, r, y0: y1 - PT.anel.alto, y1 });
  }
  const yAnel0 = Math.min(...anel.filter(Boolean).map(a => a.y0)), yAnel1 = Math.max(...anel.filter(Boolean).map(a => a.y1));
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

  /** O ponto está na faixa do anel do teto (com a folga f)? */
  function naFaixaAnel(x, y, z, f) {
    if (y < yAnel0 - f || y > yAnel1 + f) return false;
    const th = Math.atan2(z, x);
    const a = anel[Math.min(NA - 1, Math.max(0, Math.round(((th + Math.PI) / (2 * Math.PI)) * NA) % NA))];
    if (!a) return false;
    return Math.abs(Math.hypot(x, z) - a.r) <= 0.15 + f && y >= a.y0 - f && y <= a.y1 + f;
  }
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
    if (naFaixaAnel(x, y, z, f)) return 'faixa do anel';
    if (fora && noTotem(x, y, z, f)) return 'totem';
    return null;
  };
  // as bancas, as barracas e os mastros da praça longe do totem e do círculo da marca (os torcedores podem pisar nele)
  const pecasBase = P.pecasRua;
  let _pecas = null;
  P.pecasRua = () => _pecas ?? (_pecas = pecasBase().filter(o => o.tipo === 'poste' || Math.hypot(o.x - totem.x, o.z - totem.z) > Math.max(totem.larg, totem.prof) / 2 + 5));
  P.tm = { forma: FORMA_TM, faixa, anel, teto, praca, totem, teloes, naFaixaAnel, noTotem };
  P.estadioTM = true;
  return P;
}
