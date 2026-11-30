// Gera os ciclos da camada A do mocap (Etapa 5.3a; PESQUISA-ETAPA5.md "5.3a" e "Etapa 5: captura de movimento" §5.7):
// cada clipe capturado (Microsoft Rocketbox FBX, CMU ASF/AMC, 100STYLE BVH) → os MARCOS do corpo por quadro (quadris,
// coluna, pescoço, cabeça, ombros, cotovelos, punhos, mãos, tornozelos, pontas) → os 13 ossos do desenho do jogo (pelve,
// 3 da coluna, cabeça, clavículas, braços, antebraços, mãos) como referenciais (o eixo do osso pelos marcos e a torção pelo
// plano do cotovelo / pela rotação do osso da fonte) → as passadas pelos CONTATOS dos pés (o pé E pousa em u = 0, o D em
// u = 0,5: a mesma fase do jogo, j.fase) → 32 amostras por passada, a média das passadas e o ESPELHO (E ↔ D, meia passada
// depois: o ciclo fica simétrico e emenda sem degrau) → o desvio da média do ciclo na pelve, na coluna, na cabeça e nas
// clavículas (a postura média é a do jogo; o mocap dá a oscilação) e a rotação local nos braços (o braço em relação ao
// peito é absoluto: o cotovelo dobrado da captura) → "smallest three" de 32 bits (js/mocap.js) → assets/mocap/locomocao.js.
// Sem translação (a simulação manda no corpo); só rotações. Nada daqui vai para o site.
//
//   node golaco/tools/mocap/gerar.mjs <pasta dos downloads> [--saida golaco/assets/mocap/locomocao.js] [--medir]
//   (a pasta: rb-anim/*.fbx + LICENSE.md, cmu/*.asf|*.amc, 100style/*.bvh + Frame_Cuts.csv; README.md desta pasta)
// --medir: a tabela das medidas da CAPTURA (tools/lib/mocap-medidas.mjs, as mesmas contas do teste-mocap no jogo).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { lerFBX, lerASFAMC, lerBVH } from './fontes.mjs';
import { instanteLoco, medidasTrecho, mediana, pct } from '../lib/mocap-medidas.mjs';

const AQUI = path.dirname(new URL(import.meta.url).pathname);
const MOC = await import(pathToFileURL(path.join(AQUI, '../../js/mocap.js')).href);
const A = await import(pathToFileURL(path.join(AQUI, '../../js/anim.js')).href);
const { OSSOS, NOSSOS, AMOSTRAS, PAR, qMul, qConj, qDeColunas, qNorm, qAngulo, qEspelho, codificarQ, decodificarQ } = MOC;
const { J, NJ } = A;

const args = process.argv.slice(2);
let DL = path.resolve(args[0] ?? '.');
/** (rascunhos e testes que importam este arquivo) a pasta dos downloads. */
export function pastaDownloads(p) { DL = path.resolve(p); }
const SAIDA = args.includes('--saida') ? path.resolve(args[args.indexOf('--saida') + 1]) : path.join(AQUI, '../../assets/mocap/locomocao.js');
const MEDIR = args.includes('--medir');

// ------------------------------------------------------------------------------------------------------- vetores
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const orto = (v, e) => nrm(sub(v, esc(e, dot(v, e))));
const colM = (R, k) => [R[k], R[3 + k], R[6 + k]];
const aplM = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
const aplMT = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]];

// ------------------------------------------------------------------------------------------- marcos de cada fonte
// coluna: do meio dos quadris à base do pescoço (a polilinha pela fonte); cabeça: o meio do osso da cabeça
const MAPA = {
  rb: {
    quadrilE: 'Bip01 L Thigh', quadrilD: 'Bip01 R Thigh', tornE: 'Bip01 L Foot', tornD: 'Bip01 R Foot', pontaE: 'Bip01 L Toe0', pontaD: 'Bip01 R Toe0',
    coluna: ['Bip01 Spine', 'Bip01 Spine1', 'Bip01 Spine2', 'Bip01 Neck'], cabeca: ['Bip01 Head', 'Bip01 HeadNub'], ossoCabeca: 'Bip01 Head',
    ombroE: 'Bip01 L UpperArm', cotE: 'Bip01 L Forearm', punhoE: 'Bip01 L Hand', maoE: 'Bip01 L Finger2', ossoMaoE: 'Bip01 L Hand',
    ombroD: 'Bip01 R UpperArm', cotD: 'Bip01 R Forearm', punhoD: 'Bip01 R Hand', maoD: 'Bip01 R Finger2', ossoMaoD: 'Bip01 R Hand',
  },
  cmu: {
    quadrilE: 'lfemur', quadrilD: 'rfemur', tornE: 'lfoot', tornD: 'rfoot', pontaE: 'ltoes', pontaD: 'rtoes',
    coluna: ['lowerback', 'upperback', 'thorax', 'lowerneck'], cabeca: ['head', 'head:fim'], ossoCabeca: 'head',
    ombroE: 'lhumerus', cotE: 'lradius', punhoE: 'lwrist', maoE: 'lhand:fim', ossoMaoE: 'lhand',
    ombroD: 'rhumerus', cotD: 'rradius', punhoD: 'rwrist', maoD: 'rhand:fim', ossoMaoD: 'rhand',
  },
  bvh: {
    quadrilE: 'LeftHip', quadrilD: 'RightHip', tornE: 'LeftAnkle', tornD: 'RightAnkle', pontaE: 'LeftToe', pontaD: 'RightToe',
    coluna: ['Chest', 'Chest2', 'Chest3', 'Chest4', 'Neck'], cabeca: ['Head', 'Head_fim'], ossoCabeca: 'Head',
    ombroE: 'LeftShoulder', cotE: 'LeftElbow', punhoE: 'LeftWrist', maoE: 'LeftWrist_fim', ossoMaoE: 'LeftWrist',
    ombroD: 'RightShoulder', cotD: 'RightElbow', punhoD: 'RightWrist', maoD: 'RightWrist_fim', ossoMaoD: 'RightWrist',
  },
};
const pos = (q, nome) => { const [n, fim] = nome.split(':'); const b = q.get(n); if (!b) throw new Error('sem o osso ' + n); return fim ? b.fim : b.p; };

// as frações da coluna do jogo (anim.js): os quadris 3 cm abaixo da pelve; pelve → lombar 0,17; → peito 0,22; → pescoço 0,13
const COL = [0.03, 0.17, 0.22, 0.13];
const COL_T = COL.reduce((s, x) => s + x, 0);
const FRAC = [COL[0] / COL_T, (COL[0] + COL[1]) / COL_T, (COL[0] + COL[1] + COL[2]) / COL_T, 1];
function naPolilinha(pts, f) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(...sub(pts[i], pts[i - 1])));
  const alvo = f * L[L.length - 1];
  for (let i = 1; i < pts.length; i++) if (L[i] >= alvo - 1e-12) return lerp3(pts[i - 1], pts[i], (alvo - L[i - 1]) / ((L[i] - L[i - 1]) || 1));
  return pts[pts.length - 1];
}

/** Os marcos de um quadro (no referencial da fonte, y para cima). */
function marcos(q, M) {
  const qE = pos(q, M.quadrilE), qD = pos(q, M.quadrilD), centro = lerp3(qE, qD, 0.5);
  const col = [centro, ...M.coluna.map(n => pos(q, n))];
  const [pelve, lombar, peito, pescoco] = FRAC.map(f => naPolilinha(col, f));
  const cabeca = lerp3(pos(q, M.cabeca[0]), pos(q, M.cabeca[1]), 0.5);
  const R = n => q.get(n.split(':')[0]).R;
  return {
    qE, qD, centro, pelve, lombar, peito, pescoco, cabeca,
    oE: pos(q, M.ombroE), cE: pos(q, M.cotE), pE: pos(q, M.punhoE), mE: pos(q, M.maoE),
    oD: pos(q, M.ombroD), cD: pos(q, M.cotD), pD: pos(q, M.punhoD), mD: pos(q, M.maoD),
    tE: pos(q, M.tornE), tD: pos(q, M.tornD), ptE: pos(q, M.pontaE), ptD: pos(q, M.pontaD),
    Rcab: R(M.ossoCabeca), RmE: R(M.ossoMaoE), RmD: R(M.ossoMaoD),
  };
}
const CAMPOS_P = ['qE', 'qD', 'centro', 'pelve', 'lombar', 'peito', 'pescoco', 'cabeca', 'oE', 'cE', 'pE', 'mE', 'oD', 'cD', 'pD', 'mD', 'tE', 'tD', 'ptE', 'ptD'];

/** A frente do corpo pela linha dos quadris (horizontal; F = U × R). */
const frenteQuadris = m => { const r = sub(m.qD, m.qE); return nrm([r[2], 0, -r[0]]); };

// ------------------------------------------------------------------------------------------ marcos interpolados
function interpQuadro(ms, f) {
  const i = Math.max(0, Math.min(ms.length - 1, Math.floor(f))), k = Math.min(ms.length - 1, i + 1), t = f - i;
  const a = ms[i], b = ms[k], o = {};
  for (const c of CAMPOS_P) o[c] = lerp3(a[c], b[c], t);
  for (const c of ['Rcab', 'RmE', 'RmD']) o[c] = t < 0.5 ? a[c] : b[c]; // (só a torção: o eixo de referência sai do quadro mais perto)
  return o;
}

// -------------------------------------------------------------------------------------- referenciais dos ossos
// cada referencial: colunas X (frente), Y (o eixo do osso: para cima na coluna e na cabeça; do punho para o ombro no braço:
// no descanso do jogo, com o braço pendurado, Y = cima), Z (direita) — no referencial do RUMO (H)
function referenciais(m, H, eixos) {
  const loc = v => aplMT(H, v);
  const P = {};
  for (const c of CAMPOS_P) P[c] = loc(m[c]);
  const Rh = nrm(sub(P.qD, P.qE)), Ro = nrm(sub(P.oD, P.oE));
  const quadro = (Y, Zr) => { const Z = orto(Zr, Y); const X = cruz(Y, Z); return qDeColunas(X, Y, Z); };
  const q = new Float64Array(NOSSOS * 4);
  const por = (k, v) => q.set(v, k * 4);
  // pelve: Z = a linha dos quadris; Y = do meio dos quadris à lombar
  { const Z = Rh, Y = orto(sub(P.lombar, P.centro), Z), X = cruz(Y, Z); por(0, qDeColunas(X, Y, Z)); }
  por(1, quadro(nrm(sub(P.lombar, P.pelve)), nrm(lerp3(Rh, Ro, 0.35))));
  por(2, quadro(nrm(sub(P.peito, P.lombar)), nrm(lerp3(Rh, Ro, 0.75))));
  const Yp = nrm(sub(P.pescoco, P.peito));
  por(3, quadro(Yp, Ro));
  // cabeça: Y = do pescoço ao meio da cabeça; X = a frente da cabeça (o eixo do osso da fonte que aponta para a frente)
  {
    const Y = nrm(sub(P.cabeca, P.pescoco));
    const Xf = orto(loc(aplM(m.Rcab, eixos.cab)), Y);
    por(4, qDeColunas(Xf, Y, cruz(Xf, Y)));
  }
  // clavícula: o desvio é tirado depois (o ombro no referencial do peito); aqui só guarda o vetor
  const peito = q.subarray(12, 16);
  const oLoc = (o) => { const pc = sub(o, P.peito); return rotInv(peito, pc); };
  // braços: Y = do cotovelo ao ombro (do punho ao cotovelo no antebraço), Z = a DIREITA DO PEITO sem a parte ao longo do osso —
  // a torção ancorada no corpo, a mesma em toda fonte e em todo ciclo. Pelo eixo da dobra do cotovelo (o plano do braço), o
  // braço quase esticado (o passo de lado da 100STYLE: 10–18° de dobra) virava a torção de um lado para o outro e, misturado
  // aos ciclos de frente, o antebraço ia para onde a mistura das torções mandava (9°/passo de uma vez)
  const Rpeito = colQ(peito, 2);
  for (const [k0, o, c, p, mo, Rm, eix] of [[6, P.oE, P.cE, P.pE, P.mE, m.RmE, eixos.maoE], [10, P.oD, P.cD, P.pD, P.mD, m.RmD, eixos.maoD]]) {
    const u = sub(c, o), f = sub(p, c);
    const Yb = nrm(esc(u, -1)), Ya = nrm(esc(f, -1)), Ym = nrm(sub(p, mo));
    por(k0, quadro(Yb, Rpeito));
    por(k0 + 1, quadro(Ya, Rpeito));
    const Zm = orto(loc(aplM(Rm, eix)), Ym);
    por(k0 + 2, qDeColunas(cruz(Ym, Zm), Ym, Zm));
  }
  return { q, ombroE: oLoc(P.oE), ombroD: oLoc(P.oD), P };
}
function rotInv(q, v) { const c = qConj(q); const o = [0, 0, 0]; MOC.qRot(c, v[0], v[1], v[2], o); return o; }
function colQ(q, k) { const e = [0, 0, 0]; e[k] = 1; const o = [0, 0, 0]; MOC.qRot(q, e[0], e[1], e[2], o); return o; }

/** O eixo local de um osso da fonte que melhor aponta para `alvo(m)` (média do clipe): a torção sem depender da convenção. */
function eixoLocal(ms, R, alvo) {
  let s = [0, 0, 0];
  for (const m of ms) s = add(s, aplMT(m[R], alvo(m)));
  return nrm(s);
}

// ---------------------------------------------------------------------------------------------- contatos e passadas
/** Os pousos de cada pé (índices de quadro, fracionários) pela altura e a velocidade do pé. */
function pousos(ms, fps, lado) {
  const tK = 't' + lado, pK = 'pt' + lado;
  const alt = ms.map(m => Math.min(m[tK][1], m[pK][1]));
  const chao = pct(alt, 0.03), topo = pct(alt, 0.97);
  const lim = chao + 0.12 * (topo - chao);
  const vel = ms.map((m, i) => { const a = ms[Math.max(0, i - 1)], b = ms[Math.min(ms.length - 1, i + 1)]; const pa = lerp3(a[tK], a[pK], 0.5), pb = lerp3(b[tK], b[pK], 0.5); return Math.hypot(pb[0] - pa[0], pb[2] - pa[2]) * fps / ((Math.min(ms.length - 1, i + 1) - Math.max(0, i - 1)) || 1); });
  const vc = ms.map((m, i) => { const a = ms[Math.max(0, i - 1)], b = ms[Math.min(ms.length - 1, i + 1)]; return Math.hypot(b.centro[0] - a.centro[0], b.centro[2] - a.centro[2]) * fps / ((Math.min(ms.length - 1, i + 1) - Math.max(0, i - 1)) || 1); });
  const noChao = ms.map((m, i) => alt[i] < lim && vel[i] < 0.5 * vc[i] + 0.35);
  const ev = [];
  // o pouso de verdade (o calcanhar tocando) vem ANTES do pé parado no chão: pelo método de Zeni, Richards e Higginson (2008),
  // o instante em que o pé está mais À FRENTE do quadril no sentido da passada — o máximo de (tornozelo − meio dos quadris) ·
  // direção do deslocamento — procurado nos ~0,2 s antes do pé parado (pela altura, o pouso saía no pé chapado: ~12% do ciclo
  // atrasado no andar, e o braço parecia adiantado)
  const dirEm = i => {
    const a = ms[Math.max(0, i - Math.round(fps * 0.2))].centro, b = ms[Math.min(ms.length - 1, i + Math.round(fps * 0.2))].centro;
    const d = [b[0] - a[0], 0, b[2] - a[2]], l = Math.hypot(d[0], d[2]) || 1;
    return [d[0] / l, 0, d[2] / l];
  };
  const frente = (i, d) => { const m = ms[i], q = sub(m[tK], m.centro); return q[0] * d[0] + q[2] * d[2]; };
  for (let i = 1; i < ms.length; i++) if (noChao[i] && !noChao[i - 1]) {
    // fica só se o pé passa ao menos 3 quadros no chão (a 30 qps: 2)
    let n = 0; for (let k = i; k < ms.length && noChao[k]; k++) n++;
    if (n < Math.max(2, Math.round(fps * 0.04))) continue;
    const d = dirEm(i), j0 = Math.max(1, i - Math.round(fps * 0.2)), j1 = Math.min(ms.length - 2, i + 1);
    let k = i, mx = -Infinity;
    for (let jx = j0; jx <= j1; jx++) { const f = frente(jx, d); if (f > mx) { mx = f; k = jx; } }
    // o vértice da parábola pelos 3 quadros em volta (subquadro)
    const ya = frente(k - 1, d), yb = frente(k, d), yc = frente(k + 1, d), den = ya - 2 * yb + yc;
    const off = Math.abs(den) > 1e-12 ? Math.max(-0.5, Math.min(0.5, 0.5 * (ya - yc) / den)) : 0;
    ev.push(k + off);
  }
  return ev;
}

/**
 * As passadas de um clipe: [{ini, meio, fim, desde}] em quadros fracionários — E → D → E (desde 0: o pouso do E é u = 0) e
 * também D → E → D (desde 0,5: o pouso do D é u = 0,5; os ensaios curtos da CMU têm um pouso só de um dos pés).
 */
function passadas(ms, fps) {
  const e = pousos(ms, fps, 'E'), d = pousos(ms, fps, 'D');
  const out = [];
  for (const [a, b, desde] of [[e, d, 0], [d, e, 0.5]]) for (let k = 0; k + 1 < a.length; k++) {
    const meio = b.filter(x => x > a[k] && x < a[k + 1]);
    if (meio.length !== 1) continue;
    out.push({ ini: a[k], meio: meio[0], fim: a[k + 1], desde });
  }
  return out;
}

/** A passada amostrada: 32 conjuntos de quaternions (no referencial do rumo da passada) + o vetor de cada ombro. */
function amostrarPassada(ms, ps, eixos) {
  // o rumo: a média das frentes dos quadris na passada
  let f = [0, 0, 0];
  for (let i = Math.ceil(ps.ini); i <= Math.floor(ps.fim); i++) f = add(f, frenteQuadris(ms[i]));
  const F = nrm([f[0], 0, f[2]]), U = [0, 1, 0], Rr = cruz(F, U);
  const H = [F[0], U[0], Rr[0], F[1], U[1], Rr[1], F[2], U[2], Rr[2]]; // colunas F, U, R (linhas da matriz)
  const am = [];
  for (let s = 0; s < AMOSTRAS; s++) {
    // a amostra s é u = s/32; na passada que começa no pouso do D (desde 0,5), u = 0,5 é o início dela
    const u = ((s / AMOSTRAS - ps.desde) % 1 + 1) % 1;
    const fq = u < 0.5 ? ps.ini + (ps.meio - ps.ini) * (u / 0.5) : ps.meio + (ps.fim - ps.meio) * ((u - 0.5) / 0.5);
    am.push(referenciais(interpQuadro(ms, fq), H, eixos));
  }
  const a = interpQuadro(ms, ps.ini), b = interpQuadro(ms, ps.fim);
  const d = sub(b.centro, a.centro);
  const dur = (ps.fim - ps.ini);
  return { am, H, F, d, dur };
}

// ------------------------------------------------------------------------------------------------- ciclos
/** Média de quaternions (com o sinal alinhado ao 1º). */
function mediaQ(lista, out = new Float64Array(4), io = 0) {
  const r = lista[0];
  let x = 0, y = 0, z = 0, w = 0;
  for (const [q, i, p = 1] of lista) {
    const s = (q[i] * r[0][r[1]] + q[i + 1] * r[0][r[1] + 1] + q[i + 2] * r[0][r[1] + 2] + q[i + 3] * r[0][r[1] + 3]) < 0 ? -p : p;
    x += s * q[i]; y += s * q[i + 1]; z += s * q[i + 2]; w += s * q[i + 3];
  }
  out[io] = x; out[io + 1] = y; out[io + 2] = z; out[io + 3] = w;
  return qNorm(out, io);
}
function arco(a, b) {
  // a rotação mínima de a para b (unitários)
  const c = cruz(a, b), d = dot(a, b);
  const q = new Float64Array([c[0], c[1], c[2], 1 + d]);
  if (q[3] < 1e-9) { const e = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const ax = nrm(cruz(a, e)); q.set([ax[0], ax[1], ax[2], 0]); }
  return qNorm(q);
}

/**
 * O ciclo de um conjunto de passadas: a média das passadas por amostra (e o espelho, se `espelhar`), o desvio da média do
 * ciclo na pelve/coluna/cabeça (no referencial do rumo) e nas clavículas (o vetor do ombro no peito), e as rotações locais
 * dos braços (braço no peito, antebraço no braço, mão no antebraço).
 */
function ciclo(ps, espelhar) {
  const n = AMOSTRAS;
  // 1) a média das passadas (global no rumo) e dos vetores dos ombros
  const G = new Float64Array(n * NOSSOS * 4), OE = [], OD = [];
  for (let s = 0; s < n; s++) {
    for (let b = 0; b < NOSSOS; b++) mediaQ(ps.map(p => [p.am[s].q, b * 4]), G, (s * NOSSOS + b) * 4);
    OE.push(nrm(ps.reduce((acc, p) => add(acc, nrm(p.am[s].ombroE)), [0, 0, 0])));
    OD.push(nrm(ps.reduce((acc, p) => add(acc, nrm(p.am[s].ombroD)), [0, 0, 0])));
  }
  // 2) o espelho: a amostra s junto com o espelho da s + n/2 (E ↔ D)
  if (espelhar) {
    const G2 = new Float64Array(G.length), O2E = [], O2D = [], tmp = new Float64Array(4);
    for (let s = 0; s < n; s++) {
      const s2 = (s + n / 2) % n;
      for (let b = 0; b < NOSSOS; b++) {
        qEspelho(G, tmp, 0, (s2 * NOSSOS + PAR[b]) * 4);
        mediaQ([[G, (s * NOSSOS + b) * 4], [tmp, 0]], G2, (s * NOSSOS + b) * 4);
      }
      const esp = v => [v[0], v[1], -v[2]];
      O2E.push(nrm(add(OE[s], esp(OD[s2])))); O2D.push(nrm(add(OD[s], esp(OE[s2]))));
    }
    G.set(G2); OE.splice(0, n, ...O2E); OD.splice(0, n, ...O2D);
  }
  // 3) o que se guarda por amostra
  const Q = new Float64Array(n * NOSSOS * 4), tmp = new Float64Array(4), inv = new Float64Array(4);
  const media = b => mediaQ(Array.from({ length: n }, (_, s) => [G, (s * NOSSOS + b) * 4]));
  const Mb = [0, 1, 2, 3, 4].map(media);
  const mOE = nrm(OE.reduce((a, v) => add(a, v), [0, 0, 0])), mOD = nrm(OD.reduce((a, v) => add(a, v), [0, 0, 0]));
  for (let s = 0; s < n; s++) {
    const o = s * NOSSOS * 4;
    for (let b = 0; b < 5; b++) { qConj(Mb[b], inv); qMul(inv, G, Q, o + b * 4, 0, o + b * 4); }
    Q.set(arco(mOE, OE[s]), o + 5 * 4);
    Q.set(arco(mOD, OD[s]), o + 9 * 4);
    // braço no peito, antebraço no braço, mão no antebraço
    for (const k of [6, 10]) {
      qConj(G.subarray(o + 3 * 4, o + 3 * 4 + 4), inv); qMul(inv, G, Q, o + k * 4, 0, o + k * 4);
      qConj(G.subarray(o + k * 4, o + k * 4 + 4), inv); qMul(inv, G, Q, o + (k + 1) * 4, 0, o + (k + 1) * 4);
      qConj(G.subarray(o + (k + 1) * 4, o + (k + 1) * 4 + 4), inv); qMul(inv, G, Q, o + (k + 2) * 4, 0, o + (k + 2) * 4);
    }
    for (let b = 0; b < NOSSOS; b++) { qNorm(Q, o + b * 4); if (Q[o + b * 4 + 3] < 0) for (let c = 0; c < 4; c++) Q[o + b * 4 + c] *= -1; }
  }
  // a suavização circular [1 2 1]/4, 2 vezes, osso a osso (a resposta na fundamental: 98%; na 2ª harmônica: 93%): tira o
  // joelho da reamostragem pela fase (o tempo é linear de um pouso ao outro: as duas meias passadas de durações diferentes
  // davam uma quina em u = 0 e 0,5) e o ruído da captura nas mãos. O ciclo simétrico continua simétrico (o filtro comuta com o
  // espelho)
  for (let passe = 0; passe < SUAVIZA; passe++) {
    const Qs = new Float64Array(Q.length), tq = new Float64Array(4);
    for (let s = 0; s < n; s++) for (let b = 0; b < NOSSOS; b++) {
      const i = (s * NOSSOS + b) * 4;
      mediaQ([[Q, i, 2], [Q, (((s + n - 1) % n) * NOSSOS + b) * 4, 1], [Q, (((s + 1) % n) * NOSSOS + b) * 4, 1]], tq);
      Qs.set(tq, i);
    }
    Q.set(Qs);
  }
  // continuidade de sinal entre amostras vizinhas (o nlerp do jogo alinha, mas o espelho guarda metade)
  for (let s = 1; s < n; s++) for (let b = 0; b < NOSSOS; b++) {
    const i = (s * NOSSOS + b) * 4, j = ((s - 1) * NOSSOS + b) * 4;
    if (Q[i] * Q[j] + Q[i + 1] * Q[j + 1] + Q[i + 2] * Q[j + 2] + Q[i + 3] * Q[j + 3] < 0) for (let c = 0; c < 4; c++) Q[i + c] *= -1;
  }
  return { Q, G, OE, OD };
}

// ------------------------------------------------------------------------------------------------- as fontes
// os ciclos (a lista é o "dance card" livre: cada linha = um ciclo do jogo; fam = a família de corredores — a personalidade
// a velocidade do JOGO em que o trote vale inteiro: a passada da tabela do jogo ganha voo a ~2,1 m/s (PASSADA.tabela: a carga
// passa de 0,5) — a troca do andar para a corrida (Hreljac 1993: ~2,0 m/s). Pela velocidade capturada (2,73–3,15), o trote de
// 2,4–3,0 m/s do jogo (a corrida estável mais comum na partida) levava 20–26% do andar: o cotovelo a 91° e a pelve a 6°
const VTROTE = 2.4;
// e o andar vale inteiro até VANDAR (quem anda no túnel, na fila e nas cenas anda a 1,2–2,2 m/s: misturado ao trote desde a
// velocidade dele, 1,1–1,4, era meio andar e meio trote a 1,8 m/s — o cotovelo dobrado de quem corre andando)
const VANDAR = 1.8;
// de cada jogador mistura as 3 pelo id): tipo frente (pela velocidade), costas, lado (andando para a DIREITA) e parado
const CICLOS = [
  // família 0: o andar do Rocketbox (MIT) e a corrida da CMU, sujeitos 02, 143 e 127. As corridas lentas e neutras do Rocketbox
  // (m_run_slow_01/02, m_run_neutral*) ficaram de fora: a pelve cai de um lado só (−1,2 × +0,1 cm) e logo no pouso (na CMU, no
  // meio do apoio) — misturadas às da CMU pela personalidade, apagavam a obliquidade (5,2° contra 7–15) e a rolagem
  { nome: 'rb-andar', fam: 0, tipo: 'frente', fonte: 'rb', clipes: ['m_walk_neutral'], vFim: VANDAR },
  { nome: 'cmu02-trote', fam: 0, tipo: 'frente', fonte: 'cmu', clipes: ['02_03', '143_01'], vJogo: VTROTE },
  { nome: 'cmu127-corrida', fam: 0, tipo: 'frente', fonte: 'cmu', clipes: ['127_06'] },
  // família 1: CMU, sujeito 16
  { nome: 'cmu16-andar', fam: 1, tipo: 'frente', fonte: 'cmu', clipes: ['16_15'], vFim: VANDAR },
  { nome: 'cmu16-trote', fam: 1, tipo: 'frente', fonte: 'cmu', clipes: ['16_35', '16_36', '16_55'], vJogo: VTROTE },
  { nome: 'cmu16-corrida', fam: 1, tipo: 'frente', fonte: 'cmu', clipes: ['16_45', '16_46'] },
  // família 2: CMU, sujeitos 35 e 09 (o andar da 100STYLE, a 0,82 m/s e com o braço quase reto — 6° de dobra —, saiu: o 35_01)
  { nome: 'cmu35-andar', fam: 2, tipo: 'frente', fonte: 'cmu', clipes: ['35_01'], vFim: VANDAR },
  { nome: 'cmu35-trote', fam: 2, tipo: 'frente', fonte: 'cmu', clipes: ['35_17', '35_18'], vJogo: VTROTE },
  { nome: 'cmu09-corrida', fam: 2, tipo: 'frente', fonte: 'cmu', clipes: ['09_01', '09_02', '09_03', '09_04', '09_05', '09_06', '35_22', '35_24'] },
  // a rápida (~5,8 m/s; nenhuma outra fonte livre tem captura nessa faixa): a m_run_fast_01 do Rocketbox nas 3 famílias, com a
  // PELVE e a COLUNA emprestadas da média das corridas da CMU — no Rocketbox a pelve cai do lado do APOIO (Δy dos quadris −1,8 cm
  // no apoio do D, +1,1 no do E), o contrário da captura (a do balanço cai: Perry e Burnfield 2010; Novacheck 1998) e,
  // misturada às da CMU, apagava a obliquidade a 5 m/s (1,1° p5–p95); os braços, as clavículas e a cabeça ficam (o braço de
  // 55°, o cotovelo de 105°: a corrida rápida balança mais que a de 4 m/s). A m_run_fast_02 ficou de fora (117° de braço)
  { nome: 'rb-rapida', fam: [0, 1, 2], tipo: 'frente', fonte: 'rb', clipes: ['m_run_fast_01'],
    emprestado: { de: ['cmu127-corrida', 'cmu16-corrida', 'cmu09-corrida'], ossos: [0, 1, 2, 3] } },
  // recuo e lado (100STYLE, CC BY 4.0): andando e correndo
  { nome: '100s-costas-andar', fam: -1, tipo: 'costas', fonte: 'bvh', clipes: ['Neutral_BW'], quadros: 'BW' },
  // (o correr de costas da 100STYLE é a 1,0 m/s, só 0,34 m/s acima do andar de costas, com o cotovelo de 85° contra 167°: no jogo
  // ele vale para o recuo a partir de 2 m/s — o zagueiro recua correndo a 2–3 m/s — e a mistura com o andar fica de 0,66 a 2,0)
  { nome: '100s-costas-correr', fam: -1, tipo: 'costas', fonte: 'bvh', clipes: ['Neutral_BR'], quadros: 'BR', vJogo: 2.0, vFim: 2.0 },
  { nome: '100s-lado-andar', fam: -1, tipo: 'lado', fonte: 'bvh', clipes: ['Neutral_SW'], quadros: 'SW' },
  { nome: '100s-lado-correr', fam: -1, tipo: 'lado', fonte: 'bvh', clipes: ['Neutral_SR'], quadros: 'SR' },
  // parado (Rocketbox): a respiração, pelo tempo (não há passada)
  { nome: 'rb-parado', fam: -1, tipo: 'parado', fonte: 'rb', clipes: ['m_idle_breathe_01'] },
];

const FPS_CMU = { 143: 60 };
const SUAVIZA = 2;
function cortes100() {
  const t = fs.readFileSync(path.join(DL, '100style/Frame_Cuts.csv'), 'utf8').trim().split(/\r?\n/).map(l => l.split(','));
  const cab = t[0], lin = t.find(l => l[0] === 'Neutral');
  const o = {};
  cab.forEach((c, i) => { o[c] = lin[i]; });
  return o;
}

/** Os marcos de um clipe (com o laço do Rocketbox repetido 3 vezes: a passada atravessa a emenda). */
function lerClipe(fonte, nome, cortes) {
  if (fonte === 'rb') {
    const c = lerFBX(path.join(DL, 'rb-anim', nome + '.max.fbx'));
    const ms0 = c.quadros.map(q => marcos(q, MAPA.rb));
    // laço: o último quadro é o 1º deslocado (o caminho do clipe); repete com o deslocamento
    const n = ms0.length - 1, d = sub(ms0[n].centro, ms0[0].centro);
    const ms = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
      const m = { ...ms0[i] };
      for (const k of CAMPOS_P) m[k] = add(ms0[i][k], esc(d, r));
      ms.push(m);
    }
    return { fps: c.fps, ms, laco: n };
  }
  if (fonte === 'cmu') {
    const s = nome.split('_')[0];
    const c = lerASFAMC(path.join(DL, 'cmu', s + '.asf'), path.join(DL, 'cmu', nome + '.amc'));
    // o site diz 120 qps para todos, mas o 143 é de 60: a 120, a 143_01 daria 5,9 m/s com 5,5 passos/s e passos de 1,08 m (um
    // trote: a 6 m/s o passo de um corredor tem ~1,8 m); a 60, 2,95 m/s e 2,73 passos/s (o comprimento do passo não depende dos qps)
    const fps = FPS_CMU[s] ?? c.fps;
    return { fps, ms: c.quadros.map(q => marcos(q, MAPA.cmu)) };
  }
  const k = cortes;
  const c = lerBVH(path.join(DL, '100style', nome + '.bvh'), 0.01, k ? +k[0] : 0, k ? +k[1] : Infinity);
  return { fps: c.fps, ms: c.quadros.map(q => marcos(q, MAPA.bvh)) };
}

export { marcos, MAPA, passadas, pousos, amostrarPassada, lerClipe, frenteQuadris, referenciais, eixoLocal, interpQuadro };
if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) await principal();
async function principal() {
// --------------------------------------------------------------------------------------------------------- principal
const C100 = cortes100();
const saida = [];
const medidasCaptura = [];
const tmpQ = new Float64Array(4);
for (const def of CICLOS) {
  const ps = [];
  let vel = [], dirs = [], durs = [];
  let parado = null;
  for (const nome of def.clipes) {
    const cortes = def.quadros ? [C100[def.quadros + '_START'], C100[def.quadros + '_STOP']] : null;
    const cl = lerClipe(def.fonte, nome, cortes);
    const ms = cl.ms;
    const eixos = {
      cab: eixoLocal(ms, 'Rcab', m => frenteQuadris(m)),
      maoE: eixoLocal(ms, 'RmE', m => { const u = sub(m.cE, m.oE), f = sub(m.pE, m.cE); return nrm(cruz(nrm(u), nrm(f))); }),
      maoD: eixoLocal(ms, 'RmD', m => { const u = sub(m.cD, m.oD), f = sub(m.pD, m.cD); return nrm(cruz(nrm(u), nrm(f))); }),
    };
    if (def.tipo === 'parado') {
      // o laço inteiro pelo tempo (32 amostras), no rumo da média
      const n = cl.laco;
      parado = { ms: ms.slice(0, n + 1), n, fps: cl.fps, eixos, dur: n / cl.fps };
      continue;
    }
    let lista = passadas(ms, cl.fps);
    if (args.includes('--pousos')) console.log(nome, 'E', pousos(ms, cl.fps, 'E').map(x => x.toFixed(1)).join(' '), '| D', pousos(ms, cl.fps, 'D').map(x => x.toFixed(1)).join(' '), '| passadas', lista.length);
    if (cl.laco) lista = lista.filter(p => p.ini >= cl.laco * 0.5 && p.ini < cl.laco * 1.5).slice(0, 1);
    for (const p of lista) {
      const a = amostrarPassada(ms, p, eixos);
      const v = Math.hypot(a.d[0], a.d[2]) / (a.dur / cl.fps);
      const dir = Math.atan2(dot(a.d, cruz(a.F, [0, 1, 0])), dot(a.d, a.F)); // 0 = para a frente, + para a direita
      // a frente das passadas que mudam de rumo (a 100STYLE anda em curvas e vira): só as retas
      let giro = 0;
      { const i0 = Math.ceil(p.ini), i1 = Math.floor(p.fim); const f0 = frenteQuadris(ms[i0]), f1 = frenteQuadris(ms[i1]); giro = Math.acos(Math.min(1, dot(f0, f1))); }
      a.v = v; a.dir = dir; a.giro = giro; a.nome = nome; a.durS = a.dur / cl.fps;
      ps.push(a);
    }
  }
  if (def.tipo === 'parado') { saida.push({ def, parado }); continue; }
  // filtros: as passadas retas na direção do tipo e na faixa de velocidade do meio do conjunto
  const alvoDir = def.tipo === 'frente' ? 0 : def.tipo === 'costas' ? Math.PI : Math.PI / 2;
  let boas = ps.filter(p => p.giro < 0.25);
  if (def.tipo === 'lado') {
    // andando para a direita: como está; para a esquerda: o espelho vira "para a direita" (a fase anda meia passada)
    boas = boas.filter(p => Math.abs(Math.abs(p.dir) - Math.PI / 2) < 0.4);
  } else boas = boas.filter(p => Math.abs(Math.atan2(Math.sin(p.dir - alvoDir), Math.cos(p.dir - alvoDir))) < 0.4);
  if (boas.length > 6) {
    const vs = boas.map(p => p.v), lo = pct(vs, 0.25), hi = pct(vs, 0.75);
    boas = boas.filter(p => p.v >= lo && p.v <= hi);
  }
  if (!boas.length) { console.error('sem passadas boas:', def.nome, ps.length); continue; }
  saida.push({ def, ps: boas });
}

// ---------------------------------------------------------------------------- o lado: a passada para a esquerda espelhada
function espelharPassada(p) {
  // espelho: E ↔ D e meia passada depois; os vetores dos ombros com z → −z
  const n = AMOSTRAS, am = [];
  for (let s = 0; s < n; s++) {
    const s2 = (s + n / 2) % n, src = p.am[s2], q = new Float64Array(NOSSOS * 4);
    for (let b = 0; b < NOSSOS; b++) qEspelho(src.q, q, b * 4, PAR[b] * 4);
    am.push({ q, ombroE: [src.ombroD[0], src.ombroD[1], -src.ombroD[2]], ombroD: [src.ombroE[0], src.ombroE[1], -src.ombroE[2]] });
  }
  return { ...p, am, dir: -p.dir };
}

// ---------------------------------------------------------------------------------------------- o ciclo parado
function cicloParado(pr) {
  const { ms, eixos, fps } = pr;
  let f = [0, 0, 0];
  for (const m of ms) f = add(f, frenteQuadris(m));
  const F = nrm([f[0], 0, f[2]]), U = [0, 1, 0], Rr = cruz(F, U);
  const H = [F[0], U[0], Rr[0], F[1], U[1], Rr[1], F[2], U[2], Rr[2]];
  const am = [];
  for (let s = 0; s < AMOSTRAS; s++) am.push(referenciais(interpQuadro(ms, s / AMOSTRAS * pr.n), H, eixos));
  // a emenda: o laço do clipe fecha no próprio clipe (o último quadro é o 1º)
  return { am, H, F, d: [0, 0, 0], dur: ms.length, v: 0, dir: 0, giro: 0 };
}

// ------------------------------------------------------------------------------------------------- codifica e grava
const meta = [], palavras = [];
for (const s of saida) {
  const def = s.def;
  let C, v, info;
  if (def.tipo === 'parado') {
    const p = cicloParado(s.parado);
    C = ciclo([p], false);
    v = 0; info = { T: +(s.parado.dur).toFixed(3) };
  } else {
    let ps = s.ps;
    if (def.tipo === 'lado') ps = ps.map(p => (p.dir < 0 ? espelharPassada(p) : p));
    C = ciclo(ps, def.tipo !== 'lado');
    v = mediana(ps.map(p => p.v));
    info = { passadas: ps.length, cadencia: +(2 / mediana(ps.map(p => p.durS))).toFixed(2) };
  }
  // os ossos emprestados (a média dos ciclos doadores, já prontos, amostra a amostra)
  if (def.emprestado) {
    const doad = def.emprestado.de.map(n => saida.find(x => x.def.nome === n).C.Q), tq = new Float64Array(4);
    for (let a = 0; a < AMOSTRAS; a++) for (const b of def.emprestado.ossos) {
      const i = (a * NOSSOS + b) * 4;
      mediaQ(doad.map(Qd => [Qd, i]), tq);
      C.Q.set(tq, i);
    }
  }
  const meio = def.tipo === 'frente' || def.tipo === 'costas';
  const nA = meio ? AMOSTRAS / 2 : AMOSTRAS;
  const ini = palavras.length;
  for (let a = 0; a < nA; a++) for (let b = 0; b < NOSSOS; b++) palavras.push(codificarQ(C.Q, (a * NOSSOS + b) * 4));
  // v: a velocidade do jogo em que o ciclo começa a valer inteiro; vFim: até onde ele vale inteiro (entre o vFim de um e o v do
  // seguinte, a mistura dos dois). O trote vale de VTROTE até a velocidade dele na captura
  const vIni = def.vJogo ?? v, vFim = def.vFim ?? (def.vJogo != null ? Math.max(def.vJogo, v) : v);
  meta.push({ nome: def.nome, tipo: def.tipo, fam: def.fam, v: +vIni.toFixed(2), vFim: +vFim.toFixed(2), vCaptura: +v.toFixed(2), meio, ini, ...info, fontes: def.clipes });
  s.C = C; s.v = v;
}
// o erro da codificação (a meta do teste-mocap: média ≤ 0,1°, máximo ≤ 0,2°)
const ERRO = {};
{
  let soma = 0, max = 0, n = 0;
  const d = new Float64Array(4);
  for (const s of saida) {
    const m = meta.find(x => x.nome === s.def.nome);
    const nA = m.meio ? AMOSTRAS / 2 : AMOSTRAS;
    for (let a = 0; a < nA; a++) for (let b = 0; b < NOSSOS; b++) {
      decodificarQ(palavras[m.ini + a * NOSSOS + b], d);
      const e = qAngulo(d, s.C.Q, 0, (a * NOSSOS + b) * 4) * 180 / Math.PI;
      soma += e; max = Math.max(max, e); n++;
    }
  }
  console.log(`codificação: ${n} quaternions, erro médio ${(soma / n).toFixed(3)}°, máximo ${max.toFixed(3)}°`);
  ERRO.medio = +(soma / n).toFixed(4); ERRO.max = +max.toFixed(4); ERRO.n = n;
}
const bytes = new Uint8Array(palavras.length * 4);
palavras.forEach((u, i) => { bytes[i * 4] = u & 255; bytes[i * 4 + 1] = (u >>> 8) & 255; bytes[i * 4 + 2] = (u >>> 16) & 255; bytes[i * 4 + 3] = (u >>> 24) & 255; });
const b64 = Buffer.from(bytes).toString('base64');
const txt = `// GERADO por golaco/tools/mocap/gerar.mjs (não editar à mão). A camada A do mocap (Etapa 5.3a): ${meta.length} ciclos × ${AMOSTRAS}
// amostras pela fase da passada × ${NOSSOS} ossos (${OSSOS.join(', ')}), quaternions "smallest three" de 32 bits (js/mocap.js
// decodificar). Os de frente e de costas guardam meia passada (a outra metade é o espelho). Fontes e licenças:
// assets/mocap/CREDITOS.md (Microsoft Rocketbox, MIT; CMU Graphics Lab Motion Capture Database; 100STYLE, CC BY 4.0 —
// modificados: retargetados, reamostrados pela fase, espelhados).
export const LOCOMOCAO = {
  versao: 1,
  amostras: ${AMOSTRAS},
  codificacao: ${JSON.stringify(ERRO)},
  ossos: ${JSON.stringify(OSSOS)},
  ciclos: [
${meta.map(m => '    ' + JSON.stringify(m)).join(',\n')},
  ],
  dados: '${b64}',
};
`;
fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
fs.writeFileSync(SAIDA, txt);
console.log(`gravado ${SAIDA}: ${(txt.length / 1024).toFixed(1)} KB (dados ${(bytes.length / 1024).toFixed(1)} KB)`);
for (const m of meta) console.log(`  ${m.nome.padEnd(20)} ${m.tipo.padEnd(7)} fam ${String(m.fam).padStart(2)} v ${m.v.toFixed(2)} m/s ${m.passadas != null ? `${m.passadas} passadas, ${m.cadencia} passos/s` : `T ${m.T} s`}`);

// --------------------------------------------------------------------------------- medidas da captura (§2 da pesquisa)
if (MEDIR) {
  console.log('\nmedidas da captura (as passadas usadas; pose das 19 juntas pelos marcos):');
  console.log('ciclo                 v     braço  cotovelo torção obliq  rolagem flexão cabeça tronco');
  for (const s of saida) {
    if (!s.ps) continue;
    const ms = [];
    for (const p of s.ps) {
      const ins = [];
      for (const a of p.am) {
        const P = new Float64Array(NJ * 3), L = a.P;
        const por = (i, v) => { P[i * 3] = v[0]; P[i * 3 + 1] = v[1]; P[i * 3 + 2] = v[2]; };
        por(J.pelve, L.pelve); por(J.lombar, L.lombar); por(J.peito, L.peito); por(J.pescoco, L.pescoco); por(J.cabeca, L.cabeca);
        por(J.ombroE, L.oE); por(J.cotoveloE, L.cE); por(J.maoE, L.pE); por(J.ombroD, L.oD); por(J.cotoveloD, L.cD); por(J.maoD, L.pD);
        por(J.quadrilE, L.qE); por(J.quadrilD, L.qD);
        ins.push(instanteLoco(P, J, 0));
      }
      ms.push(medidasTrecho(ins));
    }
    const md = k => mediana(ms.map(m => m[k]));
    console.log(`${s.def.nome.padEnd(20)} ${s.v.toFixed(2)}  ${md('braco').toFixed(1).padStart(5)} ${md('cotovelo').toFixed(1).padStart(7)} ${md('torcao').toFixed(1).padStart(6)} ${md('obliq').toFixed(1).padStart(6)} ${md('rolagem').toFixed(1).padStart(7)} ${md('flexao').toFixed(1).padStart(6)} ${md('cabeca').toFixed(1).padStart(6)} ${md('tronco').toFixed(1).padStart(6)}`);
    medidasCaptura.push({ nome: s.def.nome, v: s.v, ...Object.fromEntries(['braco', 'cotovelo', 'torcao', 'obliq', 'rolagem', 'flexao', 'cabeca', 'tronco', 'cabMenor'].map(k => [k, md(k)])) });
  }
  if (args.includes('--json')) fs.writeFileSync(args[args.indexOf('--json') + 1], JSON.stringify(medidasCaptura, null, 1));
}
}
