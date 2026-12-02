// Os FOTÓGRAFOS atrás do gol (item 48 da FILA, categoria I; a fila antiga do dono: "fotógrafos atrás do gol (hoje péssimos)").
// PURO: sem three.js nem DOM, testado em Node (tools/teste-fotografos.mjs). Só desenho: nada aqui lê ou escreve o mundo da
// simulação (o hash não muda) — a página passa a bola desenhada e o relógio do desenho. Pesquisa: PESQUISA-ESTADIO.md §21;
// contrato "Fotógrafos atrás do gol (item 48)" no CONTRATOS.md.
//
// Onde ficam (a pesquisa): "photographers may work behind the advertising boards along the goal lines" (UEFA, regulamento da
// Champions League 2025/26, art. 87) e "may never work in front of the advertising boards" (as regras da UEFA para os fotógrafos
// de campo, a versão da federação de Liechtenstein, 2018: só nas zonas reservadas atrás das linhas de fundo, nunca nas das câmeras
// de TV, sentados no lugar deles durante o jogo e SEM flash durante o jogo); a CBF (Diretriz Técnica Operacional 2022): "no
// gramado (atrás das placas)", cota de 24 fotógrafos, e "as posições mais próximas da bandeira de escanteio serão reservadas aos
// profissionais de fotografia dos clubes e das agências". A UEFA (E.2.4) põe as câmeras baixas da TV atrás de cada gol, "uma do
// lado da câmera principal e uma do lado de lá": aqui a câmera do gol do jogo (render/enquadramento.js CAMERA_GOL, 13 m para o
// lado da TV) olha a boca do gol na diagonal e vê, pela boca, o fundo do lado de LÁ — essa é a zona da TV e fica vazia (o cone
// pela boca do gol na câmera do gol, no plano "atrás do gol" do replay e na câmera "Atrás" do Livre: teste-fotografos C).
//   - Por ponta, a maioria do lado de CÁ (z +: entre a pequena área e a bandeira, em dois grupos — um perto do gol e o dos clubes
//     perto da bandeira) e um grupo pequeno do lado de lá, só perto da bandeira; o meio atrás do gol livre (as câmeras da TV).
//   - Sentados num banquinho baixo (~40 cm) ou de joelhos, a teleobjetiva de 400 mm (≈ 37 cm × 16 cm, 2,8–2,9 kg: Canon EF
//     400 f/2.8L IS III, Sony FE 400 f/2.8 GM) num monopé, o colete de alta visibilidade (fictício: sem marca, sem número).
//   - Reagem ao lance: a cabeça e a lente seguem a bola (molas críticas com o atraso de cada um), a câmera SOBE ao olho com a bola
//     perto do gol deles (e na comemoração) e desce depois; de noite, quem tem o flash dispara em rajadas curtas nos lances perto
//     do gol — o brilho aditivo e uma luz FALSA (um uniform, como a dos sinalizadores em render/luz-falsa.js; nunca PointLight).
//     A regra de verdade proíbe o flash durante o jogo: é uma escolha do dono (FILA "Depende do dono" 53; `flash.ligado`).
//
// O desenho (render/fotografos.js): UMA malha dinâmica montada aqui (os vértices no mundo, a cada quadro, só dos fotógrafos no
// quadro): o modelo de perto (~200 triângulos) e o de longe (a LOD baixa, ~30), escolhidos pela distância à câmera com folga; e
// o brilho do flash numa 2ª malha só enquanto algum dispara.
//
// Coordenadas locais de um fotógrafo: a origem no chão debaixo da pelve, +X para a frente (para o campo), +Y para cima, +Z a
// direita dele (X × Y). Rumo r no mundo: a frente é (cos r, 0, sin r) e a direita (−sin r, 0, cos r) (o rumo do jogo).
import { CAMPO } from '../config.js';
import { solidoEm } from '../estadio-forma.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const PI = Math.PI;

export const FOTOGRAFOS = Object.freeze({
  // quantos no estádio (as duas pontas): a Média = a cota da CBF (24 → 20 + a folga do orçamento do pré-jogo no celular)
  quantos: Object.freeze({ baixa: 12, media: 20, alta: 28 }),
  ladoCa: 0.7,                // fração de cada ponta no lado de cá (z +); o resto no lado de lá, perto da bandeira
  // z (m) das zonas: o lado de cá do gol até a bandeira e, do lado de lá, só fora do cone da câmera do gol pela boca do gol
  // (teste-fotografos C1: o cone pela boca vai até z −22,9 nas placas do fundo; a zona começa a −24,6)
  zonas: Object.freeze({ ca: Object.freeze([7.6, 30.2]), la: Object.freeze([-30.4, -24.6]) }),
  grupoBandeira: 0.4,         // fração do lado de cá no grupo perto da bandeira (os clubes e as agências, CBF)
  passo: Object.freeze([1.2, 1.55]), // m entre dois vizinhos (o banquinho e a lente)
  // m do fundo das placas à pelve (UEFA: ≥ 2 m livres atrás das placas): a ponta da lente fica atrás das placas; sem lugar (a
  // arquibancada de uma planta encostada), chega até `recuoMin` (a lente passa por cima da placa, como no jogo de verdade)
  recuo: 1.0, recuoMin: 0.5,
  folga: 0.05,                // m: nada do corpo a menos disto de um sólido (estadio-forma.js solidoEm, sem o lado de fora)
  joelho: 0.3,                // fração de joelhos (o resto no banquinho)
  // as cores (sRGB) — tudo fictício: coletes de alta visibilidade sem marca nem número
  cores: Object.freeze({
    colete: Object.freeze(['#f26a1d', '#c8e021']),       // imprensa (laranja), clubes e agências (amarelo-limão)
    pele: Object.freeze(['#e8b998', '#d29a72', '#b57a52', '#8a5a3c', '#5e3b27']),
    cabelo: Object.freeze(['#1d1712', '#3a2a1c', '#6b4a2b', '#a68a68', '#c9c2b8']),
    manga: Object.freeze(['#1b1f24', '#262c35', '#3b4250', '#14161a']),
    calca: Object.freeze(['#181a1e', '#272a30', '#2f3b52']),
    sapato: '#121314', camera: '#17181a', lenteBranca: '#e7e4da', lentePreta: '#1d1e20', parasol: '#2a2b2d',
    flash: '#202124', banco: '#3a3d42', monope: '#222326',
  }),
  lenteBranca: 0.55,          // fração das lentes brancas
  temFlash: 0.55,             // fração com flash no alto da câmera
  // a reação (s, m, rad)
  reacao: Object.freeze({
    w: Object.freeze([7, 10]),         // rad/s da mola crítica da mira (cada um o seu: ~0,1–0,14 s de atraso)
    yawMax: 1.45, pitch: Object.freeze([-0.3, 0.62]),
    raio: Object.freeze([30, 42]),     // m da bola ao meio do gol deles: a câmera sobe (cada um o seu)
    folgaRaio: 6,                       // m: histerese para descer
    quente: Object.freeze([15, 24]),    // m: a rajada (o lance perto do gol)
    sobe: 0.3, desce: 0.85,             // s para subir e para descer a câmera
    torcao: 0.45, torcaoMax: 0.55,      // o tronco gira esta fração da mira (até este rad)
  }),
  flash: Object.freeze({
    ligado: true,                       // só de noite; a regra de verdade proíbe (Depende do dono 53)
    dur: 0.075,                         // s de cada disparo (o brilho)
    intervalo: Object.freeze([0.28, 0.75]), // s entre disparos de uma rajada (o recarregar do flash portátil)
    chance: 0.7,                        // chance de disparar em cada vaga da rajada
    luz: 0.6,                           // força da luz falsa do flash (só no material dos fotógrafos)
    raioLuz: 1.0,                       // m: a luz cai à metade a esta distância do ponto
    brilho: Object.freeze([0.2, 0.14]), // m: meia largura do brilho (a mais, com a força do disparo)
    alcance: 0.7,                       // m: o ponto da luz à frente da lente (o flash aponta para o campo)
    vagasLuz: 4,                        // no máximo tantos flashes na luz falsa ao mesmo tempo
    max: 8,                             // brilhos desenhados ao mesmo tempo
  }),
  // a escolha do modelo pela distância à câmera (m), com folga; longe demais, nada
  lod: Object.freeze({ perto: 38, folga: 4, longe: 76 }),
});

// ------------------------------------------------------------------------------------------------- sorteio fixo
/** 0–1 fixo por (a, b): o mesmo em toda carga, sem o rng do mundo. */
export function sorteio(a, b = 0) {
  let t = Math.imul((a | 0) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul((b | 0) + 0x632be5ab, 0x85ebca6b);
  t ^= t >>> 15; t = Math.imul(t, 0x2c1b3c6d); t ^= t >>> 12; t = Math.imul(t, 0x297a2d39); t ^= t >>> 15;
  return (t >>> 0) / 4294967296;
}

// ------------------------------------------------------------------------------------------------- a forma do corpo
// As poses (local): 0 = sentado no banquinho, 1 = de joelho (o direito no chão). Medidas de um adulto de ~1,78 m (ANSUR II: a
// altura do olho sentado ~0,79 m acima do assento; de joelho a pelve a ~0,58 m).
export const POSES = Object.freeze([
  Object.freeze({
    pelve: [0, 0.47, 0], lean: 0.14,
    pernas: [ // [quadril, joelho, tornozelo, ponta] × (direita, esquerda)
      [[0.02, 0.45, 0.1], [0.4, 0.5, 0.17], [0.42, 0.09, 0.18], [0.58, 0.035, 0.19]],
      [[0.02, 0.45, -0.1], [0.4, 0.5, -0.17], [0.42, 0.09, -0.18], [0.58, 0.035, -0.19]],
    ],
    monope: [0.31, 0, 0.03], banco: true,
  }),
  Object.freeze({
    pelve: [-0.02, 0.6, 0], lean: 0.06,
    pernas: [
      [[0, 0.58, 0.1], [0.02, 0.07, 0.12], [-0.38, 0.1, 0.13], [-0.52, 0.03, 0.13]],
      [[0, 0.58, -0.1], [0.44, 0.52, -0.14], [0.46, 0.09, -0.15], [0.62, 0.035, -0.15]],
    ],
    monope: [0.36, 0, 0.05], banco: false,
  }),
]);
// o tronco (no quadro do tronco: origem na pelve): os anéis (y, meia profundidade, meia largura)
const TRONCO = [[0.03, 0.11, 0.16], [0.12, 0.118, 0.168], [0.49, 0.122, 0.205]];
const PESCOCO = [0, 0.5, 0];                 // a base do pescoço (quadro do tronco)
const OMBRO = [-0.01, 0.455, 0.19];          // (o z com o sinal do lado)
const CABECA = { c: [0.03, 0.13, 0], r: [0.1, 0.118, 0.08] }; // no quadro da cabeça (origem no pescoço)
const OLHO = [0.105, 0.135, 0.032];          // o olho direito (quadro da cabeça): o visor encosta nele
// a câmera (no quadro da câmera: origem no olho, +X o eixo da lente)
const CAMERA = {
  corpo: { c: [0.045, -0.035, -0.022], h: [0.04, 0.056, 0.074] },
  lente: { x: [0.085, 0.44], r: [0.05, 0.068], y: -0.045, z: -0.025 },
  parasol: { x: [0.43, 0.54], r: 0.082 },
  flash: { c: [0.035, 0.05, -0.024], h: [0.034, 0.026, 0.037] },
  emissor: [0.072, 0.052, -0.024],
  maoD: [0.04, -0.06, 0.06], maoE: [0.3, -0.105, -0.025], colar: [0.26, -0.115, -0.025],
};
// a câmera em descanso (no quadro do tronco): na frente do peito, a lente um pouco para cima, sobre o monopé (a ponta atrás das placas)
const DESCANSO = { o: [0.16, 0.32, 0.05], pitch: 0.25 };
const BRACO = [0.29, 0.27];                  // braço e antebraço (m)
const RAIOS = { braco: [0.052, 0.045], antebraco: [0.045, 0.036], mao: 0.04, monope: 0.014 };
// as juntas dinâmicas (o índice no vetor `j` dos quadros): ombro, cotovelo e mão de cada lado, o pé e o topo do monopé
export const JF = Object.freeze({ OMBRO_D: 0, COTOVELO_D: 1, MAO_D: 2, OMBRO_E: 3, COTOVELO_E: 4, MAO_E: 5, MONO_PE: 6, MONO_TOPO: 7, EMISSOR: 8 });
const NJF = 9;
const OLHO_ALT = [1.12, 1.25];               // altura do olho por pose (para a mira)

// ------------------------------------------------------------------------------------------------- onde ficam
/**
 * Os fotógrafos do estádio para a qualidade: [{i, lado (+1 | −1: a ponta x), x, z, rumo, pose (0 banquinho | 1 joelho), colete
 * (0 imprensa | 1 clubes), pele, cabelo, manga, calca (índices nas cores), lenteBranca, temFlash, w (rad/s da mira), raio, quente
 * (m), fase (s)}]. O lugar atrás das placas do fundo, de frente para a área; quem não cabe (um sólido da planta a menos de
 * `folga` do corpo em qualquer mira) chega mais perto das placas até `recuoMin` ou fica de fora. opc.solido(x, y, z, folga):
 * o teste de sólido (padrão: estadio-forma.js solidoEm sem o lado de fora — a planta do estádio ligada, se houver).
 */
export function posicoesFotografos(qualidade = 'media', opc = {}) {
  const F = FOTOGRAFOS, R = F.reacao;
  const solido = opc.solido ?? solidoSemChao;
  const n = opc.n ?? F.quantos[qualidade] ?? F.quantos.media;
  const PX = CAMPO.meioX + CAMPO.entorno + 0.12;   // o fundo da caixa das placas (render/campo.js criarPlacas: E 0,12)
  const porPonta = Math.round(n / 2);
  const lista = [];
  let i = 0;
  for (const lado of [1, -1]) {
    const nCa = Math.round(porPonta * F.ladoCa), nLa = porPonta - nCa;
    const nBand = Math.round(nCa * F.grupoBandeira), nGol = nCa - nBand;
    const zs = [];
    // lado de cá: do gol para fora; o grupo da bandeira de fora para dentro
    let z = F.zonas.ca[0] + sorteio(lado, 1) * 0.4;
    for (let k = 0; k < nGol; k++) { zs.push([z, 0]); z += F.passo[0] + (F.passo[1] - F.passo[0]) * sorteio(lado * 7 + k, 2); }
    z = F.zonas.ca[1] - sorteio(lado, 3) * 0.4;
    for (let k = 0; k < nBand; k++) { zs.push([z, 1]); z -= F.passo[0] + (F.passo[1] - F.passo[0]) * sorteio(lado * 11 + k, 4); }
    // lado de lá: perto da bandeira (fora do cone da câmera do gol)
    z = F.zonas.la[1] - sorteio(lado, 5) * 0.3;
    for (let k = 0; k < nLa; k++) { zs.push([z, 1]); z -= F.passo[0] + (F.passo[1] - F.passo[0]) * sorteio(lado * 13 + k, 6); }
    for (const [zz, grupo] of zs) {
      if (zz < F.zonas.la[0] - 0.01 || zz > F.zonas.ca[1] + 0.01 || (zz > F.zonas.la[1] + 0.01 && zz < F.zonas.ca[0] - 0.01)) continue;
      const s = sorteio(i, 9);
      const f = {
        i, lado, x: 0, z: zz, rumo: 0,
        pose: sorteio(i, 10) < F.joelho ? 1 : 0,
        colete: grupo,
        pele: Math.floor(sorteio(i, 11) * F.cores.pele.length),
        cabelo: Math.floor(sorteio(i, 12) * F.cores.cabelo.length),
        manga: Math.floor(sorteio(i, 13) * F.cores.manga.length),
        calca: Math.floor(sorteio(i, 14) * F.cores.calca.length),
        lenteBranca: sorteio(i, 15) < F.lenteBranca,
        temFlash: sorteio(i, 16) < F.temFlash,
        w: R.w[0] + (R.w[1] - R.w[0]) * s,
        raio: R.raio[0] + (R.raio[1] - R.raio[0]) * sorteio(i, 17),
        quente: R.quente[0] + (R.quente[1] - R.quente[0]) * sorteio(i, 18),
        fase: sorteio(i, 19) * 2,
      };
      // de frente para a área dele (a marca do pênalti, puxada para o lado onde ele está), com um pouco de cada um
      let ok = false;
      for (let k = 0, recuo = F.recuo; recuo >= F.recuoMin - 1e-9; k++, recuo = F.recuo - 0.08 * k) {
        f.x = lado * (PX + recuo + (sorteio(i, 20) - 0.5) * 0.12);
        const ax = lado * (CAMPO.meioX - CAMPO.marcaPenalti) - f.x, az = f.z * 0.35 - f.z;
        f.rumo = Math.atan2(az, ax) + (sorteio(i, 21) - 0.5) * 0.14;
        if (cabe(f, solido, F.folga)) { ok = true; break; }
      }
      if (ok) { lista.push(f); i++; }
    }
  }
  return lista;
}

/**
 * O sólido do estádio do jogo em (x, y, z) com a folga f, sem o chão (o solidoEm acusa o chão abaixo de 0,3 m + f/2 — a folga da
 * câmera; os pés e o banquinho pisam nele): perto do chão, o ponto sobe até logo acima dessa faixa (a placa e a arquibancada
 * começam no chão, então continuam valendo).
 */
export function solidoSemChao(x, y, z, f) {
  const s = solidoEm(x, Math.max(y, 0.31 + f * 0.5), z, f, false);
  return s === 'chão' ? null : s;
}

/** Nenhum ponto do corpo dentro (ou a menos de `folga`) de um sólido, nas miras extremas e com a câmera no olho e no colo. */
function cabe(f, solido, folga) {
  const R = FOTOGRAFOS.reacao, FACE = CAMPO.meioX + CAMPO.entorno - 0.02; // a face de LED das placas (render/campo.js)
  for (const y of [-R.yawMax, 0, R.yawMax]) for (const q of R.pitch) for (const e of [0, 1]) {
    for (const p of pontosFotografo(f, y, q, e)) {
      // nada na frente das placas (nem a ponta da lente: "may never work in front of the advertising boards")
      if (Math.abs(p.x) - p.r < FACE + folga) return false;
      if (solido(p.x, p.y, p.z, folga + p.r)) return false;
    }
  }
  return true;
}

// ------------------------------------------------------------------------------------------------- os quadros e as juntas
/** Um quadro: [ex(3), ey(3), ez(3), o(3)] no mundo. */
const novoQuadro = () => new Float64Array(12);
/** Os quadros de um fotógrafo: {base, tronco, cabeca, camera} e as juntas dinâmicas `j` (NJF × 3), no mundo. */
export function criarQuadros() {
  return { base: novoQuadro(), tronco: novoQuadro(), cabeca: novoQuadro(), camera: novoQuadro(), j: new Float64Array(NJF * 3) };
}
/** p no quadro Q → mundo (out[k..k+2]). */
function aplicar(Q, x, y, z, out, k = 0) {
  out[k] = Q[9] + Q[0] * x + Q[3] * y + Q[6] * z;
  out[k + 1] = Q[10] + Q[1] * x + Q[4] * y + Q[7] * z;
  out[k + 2] = Q[11] + Q[2] * x + Q[5] * y + Q[8] * z;
}
/** Direção no quadro Q → mundo. */
function girar(Q, x, y, z, out, k = 0) {
  out[k] = Q[0] * x + Q[3] * y + Q[6] * z;
  out[k + 1] = Q[1] * x + Q[4] * y + Q[7] * z;
  out[k + 2] = Q[2] * x + Q[5] * y + Q[8] * z;
}
/** O quadro filho de B: guinada `a` (a frente para a direita), depois arfagem `p` (a frente para cima), origem o (mundo). */
function filho(B, a, p, o, out) {
  const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p);
  // no local de B: ex' = (ca cp, sp, sa cp); ey' = (−ca sp, cp, −sa sp); ez' = (−sa, 0, ca)
  girar(B, ca * cp, sp, sa * cp, out, 0);
  girar(B, -ca * sp, cp, -sa * sp, out, 3);
  girar(B, -sa, 0, ca, out, 6);
  out[9] = o[0]; out[10] = o[1]; out[11] = o[2];
}
const _o = new Float64Array(3), _p = new Float64Array(3), _q = new Float64Array(3);

/**
 * Os quadros e as juntas de um fotógrafo com a mira (guinada y e arfagem q, no quadro da base) e a câmera erguida e (0 colo – 1
 * olho). A pose (POSES) é fixa; o tronco gira uma fração da mira e se inclina mais com a câmera no olho; a cabeça olha a mira; a
 * câmera vai do colo ao olho; os braços por IK de dois ossos (ombro → mão, o cotovelo para baixo e para fora); o monopé do pé no
 * chão ao colar da lente. A MESMA conta para o desenho e para os testes.
 */
export function quadrosFotografo(f, y, q, e, Q) {
  const P = POSES[f.pose], R = FOTOGRAFOS.reacao;
  const B = Q.base, cr = Math.cos(f.rumo), sr = Math.sin(f.rumo);
  B[0] = cr; B[1] = 0; B[2] = sr; B[3] = 0; B[4] = 1; B[5] = 0; B[6] = -sr; B[7] = 0; B[8] = cr; B[9] = f.x; B[10] = 0; B[11] = f.z;
  const es = suave(e);
  const tw = clamp(y * R.torcao, -R.torcaoMax, R.torcaoMax);
  aplicar(B, P.pelve[0], P.pelve[1], P.pelve[2], _o);
  filho(B, tw, -(P.lean + 0.1 * es), _o, Q.tronco);
  aplicar(Q.tronco, PESCOCO[0], PESCOCO[1], PESCOCO[2], _o);
  // a cabeça: olha a mira (no olho, um pouco menos para baixo: o visor); a guinada é a do corpo inteiro (o pescoço compensa)
  filho(B, y, clamp(q, -0.5, 0.42) * (1 - 0.25 * es), _o, Q.cabeca);
  // a câmera: do colo (no quadro do tronco) ao olho (no da cabeça)
  aplicar(Q.tronco, DESCANSO.o[0], DESCANSO.o[1], DESCANSO.o[2], _p);
  aplicar(Q.cabeca, OLHO[0], OLHO[1], OLHO[2], _q);
  for (let k = 0; k < 3; k++) _o[k] = _p[k] + (_q[k] - _p[k]) * es;
  filho(B, tw + (y - tw) * es, DESCANSO.pitch + (q - DESCANSO.pitch) * es, _o, Q.camera);
  // as juntas
  const J = Q.j;
  for (const [lado, iO, iC, iM, m] of [[1, JF.OMBRO_D, JF.COTOVELO_D, JF.MAO_D, CAMERA.maoD], [-1, JF.OMBRO_E, JF.COTOVELO_E, JF.MAO_E, CAMERA.maoE]]) {
    aplicar(Q.tronco, OMBRO[0], OMBRO[1], OMBRO[2] * lado, J, iO * 3);
    aplicar(Q.camera, m[0], m[1], m[2], J, iM * 3);
    cotovelo(J, iO, iM, iC, B, lado);
  }
  aplicar(B, P.monope[0], P.monope[1], P.monope[2], J, JF.MONO_PE * 3);
  aplicar(Q.camera, CAMERA.colar[0], CAMERA.colar[1], CAMERA.colar[2], J, JF.MONO_TOPO * 3);
  aplicar(Q.camera, CAMERA.emissor[0], CAMERA.emissor[1], CAMERA.emissor[2], J, JF.EMISSOR * 3);
  return Q;
}
/** IK de dois ossos (BRACO): o cotovelo entre o ombro e a mão, dobrado para baixo, um pouco para trás e para o lado de fora. */
function cotovelo(J, iO, iM, iC, B, lado) {
  const sx = J[iO * 3], sy = J[iO * 3 + 1], sz = J[iO * 3 + 2];
  let ux = J[iM * 3] - sx, uy = J[iM * 3 + 1] - sy, uz = J[iM * 3 + 2] - sz;
  const L1 = BRACO[0], L2 = BRACO[1];
  let d = Math.hypot(ux, uy, uz) || 1e-6;
  ux /= d; uy /= d; uz /= d;
  d = clamp(d, 0.05, L1 + L2 - 1e-4);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  // a dobra no quadro da base: (−0,25, −1, 0,7 · lado), tirada a parte ao longo do braço
  girar(B, -0.25, -1, 0.7 * lado, _p);
  const dp = _p[0] * ux + _p[1] * uy + _p[2] * uz;
  let nx = _p[0] - dp * ux, ny = _p[1] - dp * uy, nz = _p[2] - dp * uz;
  const nl = Math.hypot(nx, ny, nz) || 1;
  nx /= nl; ny /= nl; nz /= nl;
  J[iC * 3] = sx + ux * a + nx * h; J[iC * 3 + 1] = sy + uy * a + ny * h; J[iC * 3 + 2] = sz + uz * a + nz * h;
}

/**
 * Pontos do corpo (esferas {x, y, z, r} no mundo) com a mira (y, q, e): as juntas, os segmentos amostrados, a cabeça, a câmera,
 * a lente e o banquinho — o que os testes conferem contra os sólidos, as placas, a área técnica, os trilhos e os cones.
 */
export function pontosFotografo(f, y, q, e, Q = criarQuadros()) {
  quadrosFotografo(f, y, q, e, Q);
  const P = POSES[f.pose], out = [], t = new Float64Array(3), u = new Float64Array(3);
  const ponto = (x, yy, z, r) => out.push({ x, y: yy, z, r });
  const segmento = (a, b, r, n = 4) => { for (let k = 0; k <= n; k++) { const s = k / n; ponto(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, r); } };
  // as pernas (fixas na base)
  for (const perna of P.pernas) {
    const w = perna.map(p => { aplicar(Q.base, p[0], p[1], p[2], t); return [t[0], t[1], t[2]]; });
    segmento(w[0], w[1], 0.075); segmento(w[1], w[2], 0.055); segmento(w[2], w[3], 0.045, 2);
  }
  if (P.banco) for (const [x, yy, z] of [[0.13, 0.4, 0.13], [-0.15, 0.4, 0.13], [0.13, 0.4, -0.13], [-0.15, 0.4, -0.13], [-0.01, 0, 0]]) { aplicar(Q.base, x, yy, z, t); ponto(t[0], t[1], t[2], 0.03); }
  // o tronco (os cantos dos anéis), a cabeça, a câmera e a lente
  for (const [yy, hx, hz] of TRONCO) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { aplicar(Q.tronco, hx * a, yy, hz * b, t); ponto(t[0], t[1], t[2], 0.02); }
  aplicar(Q.cabeca, CABECA.c[0], CABECA.c[1], CABECA.c[2], t); ponto(t[0], t[1], t[2], CABECA.r[1]);
  aplicar(Q.camera, CAMERA.corpo.c[0], CAMERA.corpo.c[1], CAMERA.corpo.c[2], t); ponto(t[0], t[1], t[2], 0.09);
  aplicar(Q.camera, CAMERA.lente.x[0], CAMERA.lente.y, CAMERA.lente.z, t); aplicar(Q.camera, CAMERA.parasol.x[1], CAMERA.lente.y, CAMERA.lente.z, u);
  segmento(t, u, CAMERA.parasol.r, 5);
  // os braços e o monopé
  const J = Q.j, jp = k => [J[k * 3], J[k * 3 + 1], J[k * 3 + 2]];
  segmento(jp(JF.OMBRO_D), jp(JF.COTOVELO_D), RAIOS.braco[0]); segmento(jp(JF.COTOVELO_D), jp(JF.MAO_D), RAIOS.antebraco[0]);
  segmento(jp(JF.OMBRO_E), jp(JF.COTOVELO_E), RAIOS.braco[0]); segmento(jp(JF.COTOVELO_E), jp(JF.MAO_E), RAIOS.antebraco[0]);
  segmento(jp(JF.MONO_PE), jp(JF.MONO_TOPO), RAIOS.monope + 0.01, 4);
  return out;
}

// ------------------------------------------------------------------------------------------------- a reação
/** O estado da reação (um por página): a mira, a câmera erguida e o flash de cada um. */
export function criarEstadoFotografos(lista) {
  const n = lista.length;
  const est = {
    n, t: 0,
    y: new Float64Array(n), vy: new Float64Array(n), q: new Float64Array(n), vq: new Float64Array(n),
    e: new Float64Array(n), quer: new Uint8Array(n), quente: new Uint8Array(n),
    tiro: new Float64Array(n).fill(-1e9), prox: new Float64Array(n), disparos: new Uint32Array(n), flash: new Float64Array(n),
    iniciado: false,
    forcado: null,             // testes e prints: o flash de todos os que têm, com esta força (null: a reação)
  };
  for (let i = 0; i < n; i++) est.prox[i] = lista[i].fase;
  return est;
}

const molaW = (x, v, alvo, w, dt) => { const y0 = x - alvo, j1 = v + y0 * w, ex = Math.exp(-w * dt); return [alvo + (y0 + j1 * dt) * ex, (v - j1 * w * dt) * ex]; };
const difAng = (a, b) => { let d = a - b; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; };

/**
 * Um passo da reação (dt: o tempo do desenho; 0 parado). ctx = {alvo: {x, y, z} (a bola desenhada; na comemoração, o autor),
 * comemora (+1 | −1: a ponta do gol, os dois grupos atrás dele fotografam | 0), noite (bool), prejogo (bool: a fila em campo —
 * metade com a câmera no olho, sem flash), corte (bool: a mira vai direto, sem a mola)}. Mexe em est; nada no mundo.
 */
export function passoFotografos(est, lista, ctx, dt) {
  const F = FOTOGRAFOS, R = F.reacao, FL = F.flash;
  const corte = !!ctx.corte || !est.iniciado;
  est.iniciado = true;
  if (dt > 0) est.t += dt;
  const t = est.t, A = ctx.alvo;
  for (let i = 0; i < est.n; i++) {
    const f = lista[i];
    // a mira (no quadro da base): da altura do olho até o alvo
    const oy = OLHO_ALT[f.pose];
    const dx = A.x - f.x, dz = A.z - f.z, hz = Math.hypot(dx, dz) || 1e-6;
    const yA = clamp(difAng(Math.atan2(dz, dx), f.rumo), -R.yawMax, R.yawMax);
    const qA = clamp(Math.atan2((A.y ?? 0.11) + 0.1 - oy, hz), R.pitch[0], R.pitch[1]);
    if (corte) { est.y[i] = yA; est.vy[i] = 0; est.q[i] = qA; est.vq[i] = 0; }
    else if (dt > 0) {
      [est.y[i], est.vy[i]] = molaW(est.y[i], est.vy[i], yA, f.w, dt);
      [est.q[i], est.vq[i]] = molaW(est.q[i], est.vq[i], qA, f.w, dt);
    }
    // a câmera sobe com a bola perto do gol DELE (ou na comemoração na ponta dele); desce com folga
    const dGol = Math.hypot(A.x - f.lado * CAMPO.meioX, A.z);
    let quer;
    if (ctx.prejogo) quer = sorteio(f.i, 30) < 0.5;
    else if (ctx.comemora) quer = ctx.comemora === f.lado;
    else quer = est.quer[i] ? dGol < f.raio + R.folgaRaio : dGol < f.raio;
    est.quer[i] = quer ? 1 : 0;
    const quente = !ctx.prejogo && (ctx.comemora ? ctx.comemora === f.lado : dGol < f.quente);
    est.quente[i] = quente ? 1 : 0;
    if (corte) est.e[i] = quer ? 1 : 0;
    else if (dt > 0) est.e[i] = clamp(est.e[i] + (quer ? dt / R.sobe : -dt / R.desce), 0, 1);
    // o flash: de noite, com a câmera no olho e o lance quente, em rajadas (vagas de `intervalo`; cada vaga dispara com
    // `chance`); fora disso a próxima vaga anda junto (a rajada nunca começa atrasada)
    const pode = FL.ligado && ctx.noite && f.temFlash && quente && est.e[i] > 0.9;
    if (!pode) { if (t >= est.prox[i]) est.prox[i] = t + 0.05 + 0.2 * sorteio(f.i, est.disparos[i]); }
    else if (t >= est.prox[i]) {
      const k = est.disparos[i]++;
      if (sorteio(f.i * 977 + 3, k) < FL.chance) est.tiro[i] = est.prox[i];
      est.prox[i] += FL.intervalo[0] + (FL.intervalo[1] - FL.intervalo[0]) * sorteio(f.i * 131 + 7, k);
      if (est.prox[i] < t) est.prox[i] = t + FL.intervalo[0];
    }
    const idade = t - est.tiro[i];
    est.flash[i] = est.forcado != null ? (f.temFlash ? est.forcado : 0) : idade >= 0 && idade < FL.dur ? 1 - idade / FL.dur : 0;
  }
  return est;
}

// ------------------------------------------------------------------------------------------------- o modelo (os vértices)
// Cada vértice: [tipo, a, b, c, d, e, f, g] (RIG = 8 números): tipo 0–3 = rígido no quadro (0 base, 1 tronco, 2 cabeça, 3
// câmera) com (x, y, z, nx, ny, nz) local; tipo 4 = segmento dinâmico entre as juntas a e b (índices de JF) em t, raio r, no
// ângulo (cs, sn) em volta do eixo, e g = o eixo do quadro da base (0 ex, 1 ey, 2 ez) que dá a base do corte.
export const RIG = 8;
const hex = c => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];
const lin = c => c.map(v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
/** As cores (lineares, como o three com vertexColors e ColorManagement) de um fotógrafo, por região. */
export function coresFotografo(f) {
  const C = FOTOGRAFOS.cores;
  const L = k => lin(hex(k));
  return {
    pele: L(C.pele[f.pele]), cabelo: L(C.cabelo[f.cabelo]), colete: L(C.colete[f.colete]), manga: L(C.manga[f.manga]),
    calca: L(C.calca[f.calca]), sapato: L(C.sapato), camera: L(C.camera), lente: L(f.lenteBranca ? C.lenteBranca : C.lentePreta),
    parasol: L(C.parasol), flash: L(C.flash), banco: L(C.banco), monope: L(C.monope),
  };
}

/**
 * O modelo de um fotógrafo (lod 0 = de perto, ~200 triângulos; 1 = de longe, ~30): {desc (Float32Array, RIG por vértice), cor
 * (rgb linear por vértice), idx (Uint16Array, local), nv, nt}. Feito uma vez por fotógrafo e nível.
 */
export function modeloFotografo(f, lod = 0) {
  const P = POSES[f.pose], cor = coresFotografo(f);
  const desc = [], cores = [], idx = [];
  const v = (tipo, a, b, c, d, e, g, rgb, h = 0) => { desc.push(tipo, a, b, c, d, e, g, h); cores.push(rgb[0], rgb[1], rgb[2]); return desc.length / RIG - 1; };
  const tri = (a, b, c) => idx.push(a, b, c);
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  // prisma rígido no quadro k entre A e B (local), `lados`, raios rA/rB (ou [rx, rz] para a seção elíptica perpendicular a +Y)
  function prismaRigido(k, A, B, rA, rB, lados, rgbA, rgbB = rgbA, tampas = [false, false]) {
    const ax = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...ax) || 1;
    const u = ax.map(x => x / l);
    const ref = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let e1 = [u[1] * ref[2] - u[2] * ref[1], u[2] * ref[0] - u[0] * ref[2], u[0] * ref[1] - u[1] * ref[0]];
    const l1 = Math.hypot(...e1); e1 = e1.map(x => x / l1);
    const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
    const anel = (C, r, rgb) => {
      const ids = [];
      for (let s = 0; s < lados; s++) {
        const th = (2 * PI * s) / lados + PI / lados, cs = Math.cos(th), sn = Math.sin(th);
        const n = [e1[0] * cs + e2[0] * sn, e1[1] * cs + e2[1] * sn, e1[2] * cs + e2[2] * sn];
        ids.push(v(k, C[0] + n[0] * r, C[1] + n[1] * r, C[2] + n[2] * r, n[0], n[1], n[2], rgb));
      }
      return ids;
    };
    const a = anel(A, rA, rgbA), b = anel(B, rB, rgbB);
    for (let s = 0; s < lados; s++) { const s1 = (s + 1) % lados; quad(a[s], a[s1], b[s1], b[s]); }
    if (tampas[0]) { const c = v(k, A[0], A[1], A[2], -u[0], -u[1], -u[2], rgbA); for (let s = 0; s < lados; s++) tri(c, a[(s + 1) % lados], a[s]); }
    if (tampas[1]) { const c = v(k, B[0], B[1], B[2], u[0], u[1], u[2], rgbB); for (let s = 0; s < lados; s++) tri(c, b[s], b[(s + 1) % lados]); }
  }
  // caixa rígida (centro c, meias medidas h) no quadro k, faces com a normal delas
  function caixaRigida(k, c, h, rgb, semBaixo = false) {
    const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const n of F) {
      if (semBaixo && n[1] === -1) continue;
      const a = n[0] ? 1 : n[1] ? 2 : 0, b = n[0] ? 2 : n[1] ? 0 : 1; // dois eixos da face
      const ids = [];
      for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = [c[0] + n[0] * h[0], c[1] + n[1] * h[1], c[2] + n[2] * h[2]];
        p[a] += sa * h[a]; p[b] += sb * h[b];
        ids.push(v(k, p[0], p[1], p[2], n[0], n[1], n[2], rgb));
      }
      // a ordem pela normal (anti-horário visto de fora)
      const sgn = n[0] + n[1] + n[2];
      if (sgn > 0) quad(ids[0], ids[1], ids[2], ids[3]); else quad(ids[0], ids[3], ids[2], ids[1]);
    }
  }
  // segmento dinâmico (entre juntas) com anéis em t, `lados`; ref = o eixo da base para o corte
  function segmentoDinamico(ja, jb, aneis, lados, ref) {
    const ids = aneis.map(([tt, r, rgb]) => {
      const lista = [];
      for (let s = 0; s < lados; s++) { const th = (2 * PI * s) / lados + PI / lados; lista.push(v(4, ja, jb, tt, r, Math.cos(th), Math.sin(th), rgb, ref)); }
      return lista;
    });
    for (let a = 0; a + 1 < ids.length; a++) for (let s = 0; s < lados; s++) { const s1 = (s + 1) % lados; quad(ids[a][s], ids[a][s1], ids[a + 1][s1], ids[a + 1][s]); }
  }
  // a cabeça (elipsoide de `lados`, polos e anéis), o cabelo em cima
  function cabeca(lados, aneis) {
    const c = CABECA.c, r = CABECA.r;
    const pt = (th, ph) => { const n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; return [c[0] + n[0] * r[0], c[1] + n[1] * r[1], c[2] + n[2] * r[2], n]; };
    const topo = (() => { const [x, y, z, n] = pt(0, 0); return v(2, x, y, z, n[0], n[1], n[2], cor.cabelo); })();
    const base = (() => { const [x, y, z, n] = pt(PI, 0); return v(2, x, y, z, n[0], n[1], n[2], cor.pele); })();
    const rings = aneis.map(([th, rgb]) => { const l = []; for (let s = 0; s < lados; s++) { const [x, y, z, n] = pt(th, (2 * PI * s) / lados); l.push(v(2, x, y, z, n[0], n[1], n[2], rgb)); } return l; });
    for (let s = 0; s < lados; s++) { const s1 = (s + 1) % lados; tri(topo, rings[0][s1], rings[0][s]); }
    for (let a = 0; a + 1 < rings.length; a++) for (let s = 0; s < lados; s++) { const s1 = (s + 1) % lados; quad(rings[a][s], rings[a][s1], rings[a + 1][s1], rings[a + 1][s]); }
    const u = rings[rings.length - 1];
    for (let s = 0; s < lados; s++) { const s1 = (s + 1) % lados; tri(base, u[s], u[s1]); }
  }
  const T = TRONCO, Cm = CAMERA;
  if (lod === 0) {
    // as pernas, os sapatos e o banquinho (fixos na base)
    for (const perna of P.pernas) {
      const [q0, q1, q2, q3] = perna;
      prismaRigido(0, q0, q1, 0.075, 0.062, 6, cor.calca);
      prismaRigido(0, q1, q2, 0.058, 0.046, 6, cor.calca, cor.calca, [false, false]);
      prismaRigido(0, [q2[0] - (q3[0] - q2[0]) * 0.25, q2[1] - 0.02, q2[2]], q3, 0.048, 0.04, 3, cor.sapato, cor.sapato, [true, true]);
    }
    if (P.banco) {
      caixaRigida(0, [-0.02, 0.4, 0], [0.14, 0.02, 0.14], cor.banco, true);
      prismaRigido(0, [-0.02, 0, 0], [-0.02, 0.38, 0], 0.02, 0.02, 3, cor.banco);
    }
    // o tronco (octogonal, a calça embaixo, o colete do anel do cinto para cima) com a tampa dos ombros
    {
      const LT = 8;
      const aneis = T.map(([yy, hx, hz], k) => {
        const rgb = k === 0 ? cor.calca : cor.colete, l = [];
        for (let s = 0; s < LT; s++) { const th = (2 * PI * s) / LT; const cs = Math.cos(th), sn = Math.sin(th); const nl = Math.hypot(cs / hx, sn / hz); l.push(v(1, hx * cs, yy, hz * sn, cs / hx / nl, 0, sn / hz / nl, rgb)); }
        return l;
      });
      for (let a = 0; a + 1 < aneis.length; a++) for (let s = 0; s < LT; s++) { const s1 = (s + 1) % LT; quad(aneis[a][s], aneis[a + 1][s], aneis[a + 1][s1], aneis[a][s1]); }
      const topo = v(1, 0, T[2][0] + 0.035, 0, 0, 1, 0, cor.colete), u = aneis[2];
      for (let s = 0; s < LT; s++) tri(topo, u[(s + 1) % LT], u[s]);
    }
    cabeca(8, [[0.75, cor.cabelo], [1.45, cor.pele], [2.2, cor.pele]]);
    // os braços (a manga até o punho; a mão da cor da pele) e o monopé
    for (const [o, c, m] of [[JF.OMBRO_D, JF.COTOVELO_D, JF.MAO_D], [JF.OMBRO_E, JF.COTOVELO_E, JF.MAO_E]]) {
      segmentoDinamico(o, c, [[0, RAIOS.braco[0], cor.manga], [1, RAIOS.braco[1], cor.manga]], 4, 2);
      segmentoDinamico(c, m, [[0, RAIOS.antebraco[0], cor.manga], [0.78, RAIOS.antebraco[1], cor.manga], [1.08, RAIOS.mao, cor.pele]], 4, 2);
    }
    segmentoDinamico(JF.MONO_PE, JF.MONO_TOPO, [[0, RAIOS.monope, cor.monope], [1, RAIOS.monope, cor.monope]], 3, 0);
    // a câmera: o corpo, a lente (a cor dela), o para-sol e o flash
    caixaRigida(3, Cm.corpo.c, Cm.corpo.h, cor.camera);
    prismaRigido(3, [Cm.lente.x[0], Cm.lente.y, Cm.lente.z], [Cm.lente.x[1], Cm.lente.y, Cm.lente.z], Cm.lente.r[0], Cm.lente.r[1], 6, cor.lente, cor.lente, [true, false]);
    prismaRigido(3, [Cm.parasol.x[0], Cm.lente.y, Cm.lente.z], [Cm.parasol.x[1], Cm.lente.y, Cm.lente.z], Cm.parasol.r, Cm.parasol.r, 6, cor.parasol);
    if (f.temFlash) caixaRigida(3, Cm.flash.c, Cm.flash.h, cor.flash);
  } else {
    // de longe (a LOD baixa): o bloco das pernas, o tronco com a tampa, a cabeça de 4 lados e a lente de 3
    const q0 = P.pernas[0][0], q1 = P.pernas[0][1], p1 = P.pernas[1][1];
    prismaRigido(0, [q0[0], q0[1], 0], [(q1[0] + p1[0]) / 2, (q1[1] + p1[1]) / 2, (q1[2] + p1[2]) / 2], 0.13, 0.1, 3, cor.calca);
    {
      const aneis = [T[0], T[2]].map(([yy, hx, hz], k) => {
        const rgb = k === 0 ? cor.calca : cor.colete, l = [];
        for (let s = 0; s < 4; s++) { const th = (2 * PI * s) / 4 + PI / 4; const cs = Math.cos(th), sn = Math.sin(th); l.push(v(1, hx * cs * 1.2, yy, hz * sn * 1.2, cs, 0, sn, rgb)); }
        return l;
      });
      for (let s = 0; s < 4; s++) { const s1 = (s + 1) % 4; quad(aneis[0][s], aneis[1][s], aneis[1][s1], aneis[0][s1]); }
      // a tampa dos ombros com os próprios vértices (a normal para cima: os do anel são radiais)
      const [yy, hx, hz] = T[2], tampa = [];
      for (let s = 0; s < 4; s++) { const th = (2 * PI * s) / 4 + PI / 4; tampa.push(v(1, hx * Math.cos(th) * 1.2, yy, hz * Math.sin(th) * 1.2, 0, 1, 0, cor.colete)); }
      quad(tampa[3], tampa[2], tampa[1], tampa[0]);
    }
    cabeca(4, [[1.4, cor.pele]]);
    prismaRigido(3, [Cm.corpo.c[0] - 0.02, Cm.lente.y, Cm.lente.z], [Cm.parasol.x[1], Cm.lente.y, Cm.lente.z], 0.075, 0.08, 3, cor.lente);
  }
  // a ordem dos triângulos rígidos para fora: o triângulo cuja normal geométrica vai contra a média das normais dos vértices é
  // virado (os segmentos dinâmicos saem certos da conta: o teste-fotografos M2 confere todos no mundo)
  for (let k = 0; k < idx.length; k += 3) {
    const [a, b, c] = [idx[k] * RIG, idx[k + 1] * RIG, idx[k + 2] * RIG];
    if (desc[a] >= 4 || desc[b] >= 4 || desc[c] >= 4) continue;
    const e1 = [desc[b + 1] - desc[a + 1], desc[b + 2] - desc[a + 2], desc[b + 3] - desc[a + 3]];
    const e2 = [desc[c + 1] - desc[a + 1], desc[c + 2] - desc[a + 2], desc[c + 3] - desc[a + 3]];
    const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    let d = 0;
    for (const o of [a, b, c]) d += g[0] * desc[o + 4] + g[1] * desc[o + 5] + g[2] * desc[o + 6];
    if (d < 0) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  }
  return { desc: Float32Array.from(desc), cor: Float32Array.from(cores), idx: Uint16Array.from(idx), nv: desc.length / RIG, nt: idx.length / 3, lod };
}

const _a = new Float64Array(3), _b = new Float64Array(3), _r = new Float64Array(3);
/**
 * Escreve os vértices do modelo no mundo (pos e nrm, a partir de `ofs` vértices) com os quadros Q (quadrosFotografo).
 */
export function montarFotografo(M, Q, pos, nrm, ofs = 0) {
  const D = M.desc, quadros = [Q.base, Q.tronco, Q.cabeca, Q.camera], J = Q.j, B = Q.base;
  for (let i = 0; i < M.nv; i++) {
    const k = i * RIG, tipo = D[k], o = (ofs + i) * 3;
    if (tipo < 4) {
      const QQ = quadros[tipo];
      aplicar(QQ, D[k + 1], D[k + 2], D[k + 3], pos, o);
      girar(QQ, D[k + 4], D[k + 5], D[k + 6], nrm, o);
    } else {
      const ja = D[k + 1] * 3, jb = D[k + 2] * 3, t = D[k + 3], r = D[k + 4], cs = D[k + 5], sn = D[k + 6], ref = D[k + 7];
      let ux = J[jb] - J[ja], uy = J[jb + 1] - J[ja + 1], uz = J[jb + 2] - J[ja + 2];
      const l = Math.hypot(ux, uy, uz) || 1e-6;
      ux /= l; uy /= l; uz /= l;
      const rx = B[ref * 3], ry = B[ref * 3 + 1], rz = B[ref * 3 + 2];
      let ax = uy * rz - uz * ry, ay = uz * rx - ux * rz, az = ux * ry - uy * rx;
      const al = Math.hypot(ax, ay, az) || 1e-6;
      ax /= al; ay /= al; az /= al;
      const bx = uy * az - uz * ay, by = uz * ax - ux * az, bz = ux * ay - uy * ax;
      const nx = ax * cs + bx * sn, ny = ay * cs + by * sn, nz = az * cs + bz * sn;
      pos[o] = J[ja] + (J[jb] - J[ja]) * t + nx * r;
      pos[o + 1] = J[ja + 1] + (J[jb + 1] - J[ja + 1]) * t + ny * r;
      pos[o + 2] = J[ja + 2] + (J[jb + 2] - J[ja + 2]) * t + nz * r;
      nrm[o] = nx; nrm[o + 1] = ny; nrm[o + 2] = nz;
    }
  }
}

/** O ponto do flash (o emissor no alto da câmera) no mundo, nos quadros Q. */
export function pontoFlash(Q, out = new Float64Array(3)) {
  out[0] = Q.j[JF.EMISSOR * 3]; out[1] = Q.j[JF.EMISSOR * 3 + 1]; out[2] = Q.j[JF.EMISSOR * 3 + 2];
  return out;
}

/** A esfera que envolve o fotógrafo (para o corte pela câmera): o centro (x, y, z) e o raio. */
export function esferaFotografo(f, out = {}) {
  const P = POSES[f.pose];
  out.x = f.x + Math.cos(f.rumo) * 0.15; out.y = P.pelve[1] + 0.25; out.z = f.z + Math.sin(f.rumo) * 0.15; out.r = 1.15;
  return out;
}

/**
 * A escolha do modelo de cada um pela distância à câmera (com folga: quem está perto fica perto até `perto` + `folga`; longe
 * demais, nada): 0 perto, 1 longe, −1 fora. `ant` (o nível do quadro anterior) faz a folga.
 */
export function nivelPelaDistancia(d, ant) {
  const L = FOTOGRAFOS.lod;
  if (d > L.longe + (ant >= 0 ? L.folga : 0)) return -1;
  if (ant === 0 ? d <= L.perto + L.folga : d <= L.perto) return 0;
  return 1;
}

// ------------------------------------------------------------------------------------------------- os cones (os testes)
/**
 * A distância (m) do raio de `c` até p à reta que passa pelo ponto mais perto de um corpo de esferas; devolve se o raio cruza
 * alguma esfera (com `folga`) antes de `ate` m (null = até o chão). Usado pelo teste dos cones: a boca do gol vista de uma câmera.
 */
export function raioCruzaEsferas(c, d, esferas, folga = 0, ate = null) {
  // d normalizado; o raio termina no chão (y = 0) ou em `ate`
  const tChao = d[1] < -1e-9 ? -c[1] / d[1] : Infinity;
  const tMax = Math.min(tChao, ate ?? Infinity);
  for (const s of esferas) {
    const ox = s.x - c[0], oy = s.y - c[1], oz = s.z - c[2];
    const t = ox * d[0] + oy * d[1] + oz * d[2];
    if (t < 0 || t > tMax + s.r) continue;
    const px = ox - d[0] * t, py = oy - d[1] * t, pz = oz - d[2] * t;
    if (px * px + py * py + pz * pz <= (s.r + folga) * (s.r + folga)) return true;
  }
  return false;
}
