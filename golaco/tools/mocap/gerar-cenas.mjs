// Gera os CLIPES DAS CENAS do mocap (Etapa 5.3c, a camada B; PESQUISA-ETAPA5.md "5.3c" e "Etapa 5.3c/5.3d — as cenas e a pose
// estendida"): cada clipe capturado NO LUGAR (Microsoft Rocketbox, `all_animations_max_motextr_static`) → os MARCOS do corpo
// por quadro (os mesmos do gerar.mjs: marcos, referenciais) → os 13 ossos do desenho (pelve, coluna, cabeça, clavículas,
// braços, antebraços, mãos) num trecho do clipe, reamostrados a 30 qps (os parados a 15) → no tronco (pelve, coluna, cabeça),
// o DESVIO do 1º quadro do arquivo (o neutro em pé: a postura é a da cena, a captura dá o movimento); nas clavículas, o arco do
// ombro neutro ao de agora; nos braços, a rotação local (o braço no peito, o antebraço no braço, a mão no antebraço) → a RAIZ
// (o meio dos quadris em relação ao do neutro, no referencial da frente do neutro: o peso que passa de um pé para o outro, o
// agachar da festa) em mm → "smallest three" de 32 bits (js/mocap.js codificarQ) → assets/mocap/cenas.js. Os laços (os
// parados) emendam o fim no começo (a média dos dois em ~0,5 s). Nada daqui vai para o site.
//
//   node golaco/tools/mocap/gerar-cenas.mjs <pasta dos downloads> [--saida golaco/assets/mocap/cenas.js]
//   (a pasta: rb-anim/*.fbx — os arquivos da lista CLIPES —; tools/mocap/README.md)
// A mão: o eixo da mão da fonte que melhor aponta para a DIREITA do corpo no neutro (os 0,5 s do começo: os braços pendurados,
// a palma para dentro) — a palma do neutro fica para o meio do corpo, como a do descanso do desenho (render/esqueleto.js).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { lerFBX } from './fontes.mjs';

const AQUI = path.dirname(new URL(import.meta.url).pathname);
const MOC = await import(pathToFileURL(path.join(AQUI, '../../js/mocap.js')).href);
const G = await import(pathToFileURL(path.join(AQUI, 'gerar.mjs')).href);
const { OSSOS, NOSSOS, qMul, qConj, qNorm, qAngulo, codificarQ, decodificarQ } = MOC;

const args = process.argv.slice(2);
const DL = path.resolve(args[0] ?? '.');
const SAIDA = args.includes('--saida') ? path.resolve(args[args.indexOf('--saida') + 1]) : path.join(AQUI, '../../assets/mocap/cenas.js');

// ------------------------------------------------------------------------------------------------------- os clipes
// uso: parado (a fila do pré-jogo e quem fica fixo nas cenas: o corpo inteiro, em laço), festa (a comemoração: quem comemora
// de longe e a finalização "braços" do autor), palmas (as palmas da cena e dos treinadores), palmasAlto (por cima da cabeça:
// o aplauso à torcida no fim), aceno (o braço erguido para a torcida: o melhor em campo), ombros (o "o que foi?" do treinador
// que reclama). de/ate: o trecho do arquivo (s); laco: [a, b] o trecho que repete (s, no do arquivo; sem ele, uma vez só).
// O tempo de cada um foi lido pela linha do tempo das mãos (a altura delas sobre o ombro e a distância entre elas).
export const CLIPES = [
  // (os parados a 10 qps: o peso passa de um pé para o outro a ~0,1 Hz e a respiração a ~0,25 Hz; o B-spline guarda > 99% delas)
  { nome: 'parado-1', uso: 'parado', clipe: 'm_idle_neutral_01', de: 0, ate: 11.7, fps: 10, laco: true },
  { nome: 'parado-2', uso: 'parado', clipe: 'm_idle_neutral_02', de: 0, ate: 15.5, fps: 10, laco: true },
  { nome: 'parado-3', uso: 'parado', clipe: 'm_idle_breathe_02', de: 0, ate: 10.0, fps: 10, laco: true },
  // a festa (uma vez; começam e terminam no neutro): os dois braços para cima balançando; o soco à frente; os socos curtos
  // com o corpo baixo; as palmas por cima da cabeça; os socos para cima
  { nome: 'festa-v', uso: 'festa', clipe: 'm_cheer_04', de: 0.2, ate: 4.5 },
  { nome: 'festa-soco', uso: 'festa', clipe: 'm_cheer_03', de: 0.3, ate: 3.6 },
  { nome: 'festa-socos', uso: 'festa', clipe: 'm_cheer_05', de: 0.2, ate: 3.5 },
  { nome: 'festa-palmas', uso: 'festa', clipe: 'm_cheer_01', de: 11.2, ate: 14.4 },
  { nome: 'festa-punho', uso: 'festa', clipe: 'm_cheer_01', de: 16.5, ate: 20.0 },
  // as palmas (o meio repete: as mãos batem a ~3 por segundo)
  { nome: 'palmas-1', uso: 'palmas', clipe: 'm_claphands_01', de: 0.1, ate: 5.4, laco: [0.7, 4.6] },
  { nome: 'palmas-2', uso: 'palmas', clipe: 'm_claphands_02', de: 0.1, ate: 5.0, laco: [0.8, 4.2] },
  { nome: 'palmas-alto', uso: 'palmasAlto', clipe: 'm_cheer_01', de: 11.4, ate: 14.3, laco: [12.4, 13.8] },
  { nome: 'aceno', uso: 'aceno', clipe: 'm_wave_01', de: 0.2, ate: 2.4, laco: [0.95, 1.7] },
  { nome: 'ombros', uso: 'ombros', clipe: 'm_gestic_shrug_02', de: 0.9, ate: 3.0 },
];
const EMENDA = 0.5; // s — o fim dos laços vai ao começo (a média dos dois) nesse tempo

// ------------------------------------------------------------------------------------------------------- vetores
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function arco(a, b) {
  const c = cruz(a, b), d = dot(a, b);
  const q = new Float64Array([c[0], c[1], c[2], 1 + d]);
  if (q[3] < 1e-9) { const e = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const ax = nrm(cruz(a, e)); q.set([ax[0], ax[1], ax[2], 0]); }
  return qNorm(q);
}
function slerpQ(a, b, t, o) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  for (let c = 0; c < 4; c++) o[c] = a[c] * (1 - t) + s * b[c] * t;
  return qNorm(o);
}

// ------------------------------------------------------------------------------------------------------- um clipe
/** Os quadros (Float64Array n × 13 × 4) e a raiz (n × 3, m) de um clipe da lista. */
function lerUm(def) {
  const c = lerFBX(path.join(DL, 'rb-anim', def.clipe + '.max.fbx'));
  const ms = c.quadros.map(q => G.marcos(q, G.MAPA.rb));
  // o neutro (o 1º quadro do arquivo): a frente pelos quadris, o referencial H (colunas F, U, R)
  const F = G.frenteQuadris(ms[0]), U = [0, 1, 0], Rr = cruz(F, U);
  const H = [F[0], U[0], Rr[0], F[1], U[1], Rr[1], F[2], U[2], Rr[2]];
  const ini = Math.min(ms.length - 1, Math.round(c.fps * 0.5));
  const direita = m => { const r = sub(m.oD, m.oE); return nrm([r[0], 0, r[2]]); };
  const eixos = {
    cab: G.eixoLocal(ms, 'Rcab', m => G.frenteQuadris(m)),
    maoE: G.eixoLocal(ms.slice(0, ini + 1), 'RmE', direita),
    maoD: G.eixoLocal(ms.slice(0, ini + 1), 'RmD', direita),
  };
  const ref = G.referenciais(ms[0], H, eixos);
  const fps = def.fps ?? 30;
  const n = Math.max(2, Math.round((def.ate - def.de) * fps) + 1);
  const Q = new Float64Array(n * NOSSOS * 4), R = new Float64Array(n * 3), inv = new Float64Array(4);
  const refQ = ref.q;
  for (let k = 0; k < n; k++) {
    const fq = Math.min(ms.length - 1, (def.de + k / fps) * c.fps);
    const r = G.referenciais(G.interpQuadro(ms, fq), H, eixos);
    const o = k * NOSSOS * 4, q = r.q;
    // tronco: o desvio do neutro (no referencial de cada osso)
    for (let b = 0; b < 5; b++) { qConj(refQ.subarray(b * 4, b * 4 + 4), inv); qMul(inv, q, Q, o + b * 4, 0, b * 4); }
    // clavículas: o arco do ombro neutro ao de agora (no peito)
    Q.set(arco(nrm(ref.ombroE), nrm(r.ombroE)), o + 5 * 4);
    Q.set(arco(nrm(ref.ombroD), nrm(r.ombroD)), o + 9 * 4);
    // braços: locais (o braço no peito, o antebraço no braço, a mão no antebraço)
    for (const kb of [6, 10]) {
      qConj(q.subarray(3 * 4, 3 * 4 + 4), inv); qMul(inv, q, Q, o + kb * 4, 0, kb * 4);
      qConj(q.subarray(kb * 4, kb * 4 + 4), inv); qMul(inv, q, Q, o + (kb + 1) * 4, 0, (kb + 1) * 4);
      qConj(q.subarray((kb + 1) * 4, (kb + 1) * 4 + 4), inv); qMul(inv, q, Q, o + (kb + 2) * 4, 0, (kb + 2) * 4);
    }
    for (let b = 0; b < NOSSOS; b++) { qNorm(Q, o + b * 4); if (Q[o + b * 4 + 3] < 0) for (let c2 = 0; c2 < 4; c2++) Q[o + b * 4 + c2] *= -1; }
    // a raiz: o meio dos quadris em relação ao do neutro (x frente, y cima, z direita)
    const d = sub(r.P.centro, ref.P.centro);
    R[k * 3] = d[0]; R[k * 3 + 1] = d[1]; R[k * 3 + 2] = d[2];
  }
  return { Q, R, n, fps, fonteFps: c.fps };
}

// --------------------------------------------------------------------------------------------------------- principal
const saida = [], palavras = [], raizes = [];
let erroSoma = 0, erroMax = 0, erroN = 0, emendaMax = 0;
const dq = new Float64Array(4);
for (const def of CLIPES) {
  const { Q, R, n, fps } = lerUm(def);
  // a emenda do laço (o passo do último quadro ao primeiro, além do passo típico)
  let emenda = 0;
  if (def.laco === true) for (let b = 0; b < NOSSOS; b++) emenda = Math.max(emenda, qAngulo(Q, Q, ((n - 1) * NOSSOS + b) * 4, b * 4) * 180 / Math.PI);
  emendaMax = Math.max(emendaMax, emenda);
  const ini = palavras.length;
  for (let k = 0; k < n; k++) for (let b = 0; b < NOSSOS; b++) {
    const u = codificarQ(Q, (k * NOSSOS + b) * 4);
    palavras.push(u);
    decodificarQ(u, dq);
    const e = qAngulo(dq, Q, 0, (k * NOSSOS + b) * 4) * 180 / Math.PI;
    erroSoma += e; erroMax = Math.max(erroMax, e); erroN++;
  }
  const iniR = raizes.length / 3;
  for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) raizes.push(Math.max(-32767, Math.min(32767, Math.round(R[k * 3 + c] * 1000))));
  const laco = Array.isArray(def.laco) ? [+(def.laco[0] - def.de).toFixed(3), +(def.laco[1] - def.de).toFixed(3)] : def.laco === true ? true : false;
  saida.push({ nome: def.nome, uso: def.uso, fonte: def.clipe, de: def.de, ate: def.ate, fps, n, ini, iniRaiz: iniR, laco, T: +((n - 1) / fps).toFixed(4), emenda: +emenda.toFixed(2) });
}
const bytes = new Uint8Array(palavras.length * 4);
palavras.forEach((u, i) => { bytes[i * 4] = u & 255; bytes[i * 4 + 1] = (u >>> 8) & 255; bytes[i * 4 + 2] = (u >>> 16) & 255; bytes[i * 4 + 3] = (u >>> 24) & 255; });
const rb = new Uint8Array(raizes.length * 2);
raizes.forEach((v, i) => { const u = v & 0xffff; rb[i * 2] = u & 255; rb[i * 2 + 1] = u >>> 8; });
const ERRO = { medio: +(erroSoma / erroN).toFixed(4), max: +erroMax.toFixed(4), n: erroN };
const txt = `// GERADO por golaco/tools/mocap/gerar-cenas.mjs (não editar à mão). A camada B do mocap (Etapa 5.3c): ${saida.length} clipes das
// cenas, capturados no lugar, × ${NOSSOS} ossos (${OSSOS.join(', ')}) por quadro, quaternions "smallest three" de 32 bits (js/mocap.js
// decodificarCenas): no tronco o desvio do neutro, nas clavículas o arco do ombro, nos braços a rotação local; a raiz (o meio dos
// quadris em relação ao do neutro: frente, cima, direita) em mm (Int16). Fonte e licença: assets/mocap/CREDITOS.md (Microsoft
// Rocketbox, MIT — modificados: redirecionados para o esqueleto do jogo, cortados e reamostrados).
export const CENAS_MOCAP = {
  versao: 1,
  codificacao: ${JSON.stringify(ERRO)},
  ossos: ${JSON.stringify(OSSOS)},
  clipes: [
${saida.map(m => '    ' + JSON.stringify(m)).join(',\n')},
  ],
  dados: '${Buffer.from(bytes).toString('base64')}',
  raiz: '${Buffer.from(rb).toString('base64')}',
};
`;
fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
fs.writeFileSync(SAIDA, txt);
console.log(`codificação: ${erroN} quaternions, erro médio ${ERRO.medio}°, máximo ${ERRO.max}°; a maior emenda dos laços ${emendaMax.toFixed(2)}°`);
console.log(`gravado ${SAIDA}: ${(txt.length / 1024).toFixed(1)} KB (dados ${(bytes.length / 1024).toFixed(1)} KB, raiz ${(rb.length / 1024).toFixed(1)} KB)`);
for (const m of saida) console.log(`  ${m.nome.padEnd(14)} ${m.uso.padEnd(10)} ${m.fonte.padEnd(20)} ${m.n} quadros a ${m.fps} qps (${m.T} s)${m.laco ? ' laço ' + JSON.stringify(m.laco) : ''}${m.emenda ? ' emenda ' + m.emenda + '°' : ''}`);
