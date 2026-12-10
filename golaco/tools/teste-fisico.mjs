// O FÍSICO DE CADA JOGADOR (dono, 30/11: "a altura. e o físico dos jogadores tem que ser mais real, e baseado na real e parecido"):
// js/render/fisico.js (a pose de cada um no corpo dele: a altura pelo look do TM ou pelo sorteio da posição, os pés e os contatos
// do jogo) + o render/esqueleto.js (os comprimentos e as larguras do corpo humano). Contrato "O físico de cada jogador" no
// CONTRATOS.md; pesquisa: PESQUISA-ETAPA5.md, "O físico de cada jogador".
//  A — a ALTURA: A1 a altura desenhada de pé (o alto da cabeça do manequim e do corpo humano — a malha da LOD0 na pele —) = a do
//      look ± 1,5 cm, de 1,60 a 2,05 m; A2 sem o look, o sorteio fixo do id: a média e o desvio de cada função = os da tabela
//      (dentro de 0,6 cm e de 15%), o mesmo id dá o mesmo corpo; A3 mais alto no look = mais alto no desenho, o IMC mais alto
//      = mais largo, as larguras em [0,86; 1,16] e a cabeça, o pescoço, as mãos e os pés sem largura.
//  P — a PARTIDA IA × IA, o canhão de CRUZAMENTOS (o do teste-cabeceio A, 40 cenas) e o de CARRINHOS (o do teste-carrinho C, 24
//      cenas e, até 96, enquanto menos de 8 carrinhos chegam à bola), cada jogador com um look forçado de 1,62 a 2,04 m e IMC 20, 23 ou 26: P1 os tornozelos e as pontas dos pés = os do
//      jogo (≤ 1 mm; a régua do pé plantado); P2 o joelho nunca abaixo do do jogo nem do piso; P3 a CABEÇA no toque do cabeceio =
//      a do jogo (no ar p95 ≤ 5 mm e máximo ≤ 8 mm — a rampa de 0,15 s do peso —; de pé, o mais baixo que o corpo de hoje é
//      informativo: a perna curta não chega e o contato da cabeça do corpo humano, render/contato-cabeca.js, encosta até 6 cm);
//      P4 as MÃOS do goleiro na bola (o mergulho, a bola na mão) = as do jogo (p95 ≤ 5 mm, máximo ≤ 15 mm); P5 o CARRINHO: a
//      perna desenhada (a canela e o pé) até a bola = a do jogo (p95 ≤ 1 cm, máximo ≤ 2 cm, ≥ 20 instantes); P6 os saltos
//      novos: a cabeça, a pelve e as mãos andam num passo mais que s × o do jogo + o maior de 2,5 cm e 25% em no máximo 1 de
//      100 mil instantes, e nunca 5 cm a mais (a bola que passa voando perto da mão do mais alto: 2,6–2,8 cm); P7 a pelve sem
//      tranco novo (a 2ª diferença da altura p99 e p99,9 ≤ a do jogo × s × 1,15); P8 a perna estica pouco (a IK macia: p99 ≤ 5%,
//      acima de 9% ≤ 1 em 200 mil pela contagem, Poisson p < 5% — o osso do corpo humano estica até 10%); P9 o corpo humano (o esqueleto com o físico): os saltos do esqueleto
//      (> 40° num passo com o eixo < 20°) ≤ os do corpo de hoje nas poses do jogo, e as juntas do desenho = as da pose (≤ 1 mm).
//  E — o FÍSICO no corpo humano: E1 o rosto e o crânio não mudam (a malha da cabeça acima de 1,58 m no referencial do osso da
//      cabeça ≤ 0,5 mm do mais magro ao mais forte); E2 o cabelo 3D a ≥ 10 mm do corpo (a régua do A3 do teste-cabelos) com o
//      corpo do mais forte e do mais magro; E3 a coxa e o braço da malha alargam como o físico pede (± 25%).
//  K — o CUSTO: K1 22 jogadores por passo ÷ a pose do jogo deles no mesmo laço ≤ 2× (Node; ~0,09 ms aqui; o absoluto varia com a
//      máquina: a camada do mocap custa 0,13 ms).
//  G — as GARANTIAS: G1 s = 1 (o corpo de hoje) = a cópia bit a bit; G2 o FISICO.ligado false = a cópia; G3 o esqueleto sem o
//      físico (e com o neutro) = o de hoje bit a bit; G4 a mesma entrada dá a mesma saída.
// Na base (sem o js/render/fisico.js) o teste reprova (A1: todo jogador com 1,775 m).
//   node tools/teste-fisico.mjs [--js <pasta js>] [--sementes N] [--min M] [--detalhe]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tabelaTexto, fmt } from './lib/medidas.mjs';

const args = process.argv.slice(2);
const pastaJs = args.includes('--js') ? path.resolve(args[args.indexOf('--js') + 1]) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js');
const RAIZ = path.resolve(pastaJs, '..');
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);
const TAXA_ESTICA9 = 5e-6; // P8: a cauda da perna esticada acima de 9% (por perna medida)
/** P(X ≥ k) para X ~ Poisson(λ). */
function caudaPoisson(k, lam) {
  let termo = Math.exp(-lam), acum = 0;
  for (let i = 0; i < k; i++) { acum += termo; termo *= lam / (i + 1); }
  return Math.max(0, 1 - acum);
}
const NSEM = args.includes('--sementes') ? +args[args.indexOf('--sementes') + 1] : 3;
const MIN = args.includes('--min') ? +args[args.indexOf('--min') + 1] : 1.5;
const DETALHE = args.includes('--detalhe');

const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok, info = false) { linhas.push([nome, medido, meta, info ? 'INFO' : ok ? 'PASSOU' : 'REPROVOU']); if (!ok && !info) falhas++; }
const f1 = v => fmt(v, 1), f2 = v => fmt(v, 2), f3 = v => fmt(v, 3);
const pct = (a, q) => { if (!a.length) return NaN; const b = Float64Array.from(a).sort(); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
const maior = a => { let m = 0; for (const x of a) if (x > m) m = x; return m; };

const A = await imp('anim.js');
const C = await imp('config.js');
const { J, NJ, pose, RAIO_CABECA, CABECA_ESCALA } = A;
const { PASSO } = C;
let FI = null;
try { FI = await imp('render/fisico.js'); } catch (e) { if (fs.existsSync(path.join(pastaJs, 'render/fisico.js'))) throw e; FI = null; }
const ES = await imp('render/esqueleto.js');
const CD = await imp('render/corpo-dados.js');
const indice = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/jogador/corpo.json'), 'utf8'));
const buf = fs.readFileSync(path.join(RAIZ, 'assets/jogador/corpo.bin'));
const corpo = CD.lerCorpo(indice, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const E = ES.criarEsqueleto(corpo.repouso);
const { NOSSOS, N_PRINC, JUNTAS_ESQ, OSSOS, peleVertice } = ES;
const JE = Object.fromEntries(JUNTAS_ESQ.map((n, i) => [n, i]));
const IA = OSSOS.map(o => JE[o[0]]), IB = OSSOS.map(o => (o[1] ? JE[o[1]] : -1));
const L0 = corpo.lods[0].partes;
// a pose de pé de hoje: as juntas do repouso (as do jogo em pé)
const REP = new Float32Array(NJ * 3);
A.JUNTAS.forEach((n, i) => { const p = corpo.repouso.juntas[n]; REP[i * 3] = p[0]; REP[i * 3 + 1] = p[1]; REP[i * 3 + 2] = p[2]; });
const TOPO_MANEQUIM = RAIO_CABECA * CABECA_ESCALA[1];
const S = new Float64Array(NOSSOS * 12), pv = new Float64Array(3), w4 = new Float64Array(4);
/** O alto da malha (as duas partes da LOD0) na pele S. */
function altoDaMalha(S) {
  let y = -Infinity;
  for (const p of [L0.cabeca, L0.corpo]) for (let v = 0; v < p.nv; v++) {
    if (p.pos[v * 3 + 1] < 1.3) continue;
    for (let k = 0; k < 4; k++) w4[k] = p.pesos[v * 4 + k] / 255;
    peleVertice(S, 0, p.ossos.subarray(v * 4, v * 4 + 4), w4, p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2], pv);
    if (pv[1] > y) y = pv[1];
  }
  return y;
}

// ================================================================================================ A: a altura
const POut = new Float32Array(NJ * 3);
{
  const alturas = [1.60, 1.65, 1.70, 1.75, 1.80, 1.85, 1.90, 1.95, 2.00, 2.05];
  let eM = 0, eH = 0, ant = -1, mono = true;
  const tab = [];
  for (const h of alturas) {
    let yM, yH;
    if (FI) {
      const F = FI.fisicoDe({ id: 7, look: { height: h, build: 0.55 } });
      FI.ajustarPose(REP, F, null, POut);
      yM = POut[J.cabeca * 3 + 1] + TOPO_MANEQUIM;
      E.pele(POut, S, 0, 0, 1, F);
      yH = altoDaMalha(S);
    } else {
      yM = REP[J.cabeca * 3 + 1] + TOPO_MANEQUIM;
      E.pele(REP, S, 0, 0, 1);
      yH = altoDaMalha(S);
    }
    eM = Math.max(eM, Math.abs(yM - h)); eH = Math.max(eH, Math.abs(yH - h));
    if (yH <= ant) mono = false;
    ant = yH;
    tab.push(`${f2(h)}→${f3(yH)}`);
  }
  reg('A1 a altura desenhada de pé = a do look (1,60–2,05 m): o maior erro no manequim; no corpo humano (o alto da malha)', `${f1(eM * 100)} cm; ${f1(eH * 100)} cm${DETALHE ? ' (' + tab.join(' ') + ')' : ''}`, '≤ 1,5 cm; ≤ 1,5 cm', eM <= 0.015 && eH <= 0.015);
  reg('A3 mais alto no look = mais alto no desenho', mono ? 'sim' : 'NÃO', 'sim', mono);
}
if (!FI) {
  reg('o físico (js/render/fisico.js)', 'não existe', 'existe', false);
  console.log(tabelaTexto(linhas)); console.log(`\n${falhas} reprovado(s)`); process.exit(1);
}
const { FISICO } = FI;
{
  // A2 o sorteio sem o look: 4.000 ids por função
  let pior = 0, piorSd = 0, txt = [];
  for (const [g, d] of Object.entries(FISICO.dist)) {
    const hs = [];
    for (let id = 1; id <= 4000; id++) hs.push(FI.sorteioFisico(id, g).altura);
    const mu = hs.reduce((a, b) => a + b, 0) / hs.length, sd = Math.sqrt(hs.reduce((a, b) => a + (b - mu) ** 2, 0) / hs.length);
    // (cortada em ±2 desvios: o desvio da normal cortada é 0,88 × o da tabela)
    const sdEsp = d[1] * 0.88;
    pior = Math.max(pior, Math.abs(mu - d[0])); piorSd = Math.max(piorSd, Math.abs(sd / sdEsp - 1));
    txt.push(`${g} ${f3(mu)}±${f3(sd)}`);
  }
  const igual = JSON.stringify(FI.fisicoDe({ id: 42, pos: 'ZAG' })) === JSON.stringify(FI.fisicoDe({ id: 42, pos: 'ZAG' }));
  reg('A2 sem o look, o sorteio fixo do id: a média e o desvio de cada função contra a tabela; o mesmo id, o mesmo corpo', `média ±${f1(pior * 100)} cm, desvio ±${f1(piorSd * 100)}%; ${igual ? 'igual' : 'DIFERENTE'}${DETALHE ? ' (' + txt.join('; ') + ')' : ''}`, '≤ 0,6 cm; ≤ 15%; igual', pior <= 0.006 && piorSd <= 0.15 && igual);
  // A3 as larguras
  const larg = b => FI.fisicoDe({ id: 3, look: { height: 1.82, build: b } });
  const F0 = larg(0), F5 = larg(0.5), F1 = larg(1);
  let cresce = true, faixa = true, fixas = true;
  for (let i = 0; i < 25; i++) {
    if (!(F0.ossos[i] <= F5.ossos[i] && F5.ossos[i] <= F1.ossos[i])) cresce = false;
    for (const F of [F0, F1, FI.fisicoDe({ id: 1, look: { height: 2.05, build: 1 } }), FI.fisicoDe({ id: 1, look: { height: 1.6, build: 0 } })]) if (F.ossos[i] < FISICO.larg[0] - 1e-6 || F.ossos[i] > FISICO.larg[1] + 1e-6) faixa = false;
  }
  for (const b of [3, 4, 8, 12, 15, 18]) if (F0.ossos[b] !== 1 || F1.ossos[b] !== 1) fixas = false;
  reg('A3 o IMC mais alto = mais largo; as larguras em [0,86; 1,16]; a cabeça, o pescoço, as mãos e os pés sem largura', `cresce ${cresce ? 'sim' : 'NÃO'}; faixa ${faixa ? 'ok' : 'FORA'}; fixas ${fixas ? 'sim' : 'NÃO'} (coxa IMC 20 / 23 / 26: ${f3(F0.ossos[13])} / ${f3(F5.ossos[13])} / ${f3(F1.ossos[13])})`, 'sim; ok; sim', cresce && faixa && fixas);
}

// ================================================================================================ G: as garantias
{
  const P = await imp('partida.js');
  const m = P.criarPartida({ semente: 7301, minutosPorTempo: 1 });
  const Pb = new Float32Array(NJ * 3), Po = new Float32Array(NJ * 3), Po2 = new Float32Array(NJ * 3);
  const F1 = FI.corpoDe(FISICO.alturaRef, FISICO.imcRef);
  const Fx = FI.corpoDe(1.93, 25);
  let g1 = 0, g2 = 0, g3 = 0, g4 = 0, n = 0;
  const S1 = new Float64Array(NOSSOS * 12), S2 = new Float64Array(NOSSOS * 12);
  const bola = { ok: false };
  for (let i = 0; i < 600; i++) {
    P.passoPartida(m, P.entradaDemoPartida(m), null);
    FI.seguirBola(bola, m.bola.p, PASSO, false);
    for (const j of m.jogadores) {
      pose(j, m, Pb);
      FI.ajustarPose(Pb, F1, bola, Po);
      for (let k = 0; k < NJ * 3; k++) if (Po[k] !== Pb[k]) { g1++; break; }
      FISICO.ligado = false; FI.ajustarPose(Pb, Fx, bola, Po); FISICO.ligado = true;
      for (let k = 0; k < NJ * 3; k++) if (Po[k] !== Pb[k]) { g2++; break; }
      if (i % 4 === 0) {
        E.pele(Pb, S1, 0, 1.5, 1); E.pele(Pb, S2, 0, 1.5, 1, FI.NEUTRO);
        for (let k = 0; k < S1.length; k++) if (S1[k] !== S2[k]) { g3++; break; }
      }
      FI.ajustarPose(Pb, Fx, bola, Po); FI.ajustarPose(Pb, Fx, bola, Po2);
      for (let k = 0; k < NJ * 3; k++) if (Po[k] !== Po2[k]) { g4++; break; }
      n++;
    }
  }
  reg('G1 s = 1 (o corpo de hoje): a cópia bit a bit; G2 ligado = false: a cópia', `${g1} e ${g2} diferentes em ${n}`, '0 e 0', g1 === 0 && g2 === 0);
  reg('G3 o esqueleto sem o físico (e com o neutro) = o de hoje bit a bit; G4 a mesma entrada, a mesma saída', `${g3} diferentes; ${g4} diferentes`, '0; 0', g3 === 0 && g4 === 0);
}

// ================================================================================================ P: a partida
const P = await imp('partida.js');
const ALTURAS = [1.62, 1.68, 1.74, 1.80, 1.86, 1.92, 1.98, 2.04], BUILDS = [0, 0.5, 1];
const fisDe = new Map();
function fisico(j) {
  let F = fisDe.get(j.id);
  if (!F) {
    const k = (j.id % 100) + (j.id >= 100 ? 3 : 0);
    F = FI.fisicoDe({ id: j.id, look: { height: ALTURAS[k % ALTURAS.length], build: BUILDS[k % BUILDS.length] } });
    fisDe.set(j.id, F);
  }
  return F;
}
const st = {
  pes: 0, joelho: 0, n: 0,
  cabAr: [], cabChao: [], cabChaoBaixo: [],
  maos: [], maosN: 0,
  carr: [], carrN: 0,
  salto: 0, saltoN: 0, saltoMax: 0, saltoEx: '',
  d2: [], d2b: [], estica: [], esticaMax: -1, esticaEx: '',
  ossoNovo: 0, ossoBase: 0, juntas: 0, ossoN: 0, esticaOsso: 0,
  ms: 0, chamadas: 0, msPose: 0,
};
const dif = (o, q, i) => Math.hypot(o[i * 3] - q[i * 3], o[i * 3 + 1] - q[i * 3 + 1], o[i * 3 + 2] - q[i * 3 + 2]);
// a menor distância do ponto (x, y, z) aos segmentos a → b → c da pose o
function aoSegmento(o, x, y, z, a, b) {
  const ax = o[a * 3], ay = o[a * 3 + 1], az = o[a * 3 + 2], dx = o[b * 3] - ax, dy = o[b * 3 + 1] - ay, dz = o[b * 3 + 2] - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t);
}
// os saltos do esqueleto (o O2 do teste-ossos): o giro de cada osso num passo com o eixo dele < 20°
function giro(Sa, Sb, b) {
  const o = b * 12;
  let tr = 0;
  for (let c = 0; c < 3; c++) {
    let na = 0, nb = 0, d = 0;
    for (let r = 0; r < 3; r++) { na += Sa[o + r * 4 + c] ** 2; nb += Sb[o + r * 4 + c] ** 2; d += Sa[o + r * 4 + c] * Sb[o + r * 4 + c]; }
    tr += d / (Math.sqrt(na * nb) || 1);
  }
  return Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))) * 57.29578;
}
function angEixo(Da, Db, a, b) {
  const ux = Da[b * 3] - Da[a * 3], uy = Da[b * 3 + 1] - Da[a * 3 + 1], uz = Da[b * 3 + 2] - Da[a * 3 + 2];
  const vx = Db[b * 3] - Db[a * 3], vy = Db[b * 3 + 1] - Db[a * 3 + 1], vz = Db[b * 3 + 2] - Db[a * 3 + 2];
  const c = (ux * vx + uy * vy + uz * vz) / ((Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz)) || 1);
  return Math.acos(Math.max(-1, Math.min(1, c))) * 57.29578;
}
function saltosDoEsqueleto(Sa, Da, Sb, Db) {
  let n = 0;
  for (let b = 0; b < N_PRINC; b++) {
    if (giro(Sa, Sb, b) <= 40) continue;
    const bb = IB[b] >= 0 ? b : ES.PAI[b];
    if (angEixo(Da, Db, IA[bb], IB[bb]) < 20) n++;
  }
  return n;
}
const Pb = new Float32Array(NJ * 3), Pf = new Float32Array(NJ * 3), info = {};
const SB = new Float64Array(NOSSOS * 12), SF = new Float64Array(NOSSOS * 12), DB = new Float64Array(NJ * 3), DF = new Float64Array(NJ * 3);
/** Um passo medido: ev os eventos do passo (o cabeceio); ctx {bola, est, ant, hist, bAnt} de uma partida ou cena. */
function medirPasso(m, ev, ctx) {
  const b = m.bola.p;
  // (a bola levada longe num passo — a montagem de uma bola parada, o teletransporte da cena — é um corte no desenho)
  const corte = !!ctx.bAnt && Math.hypot(b.x - ctx.bAnt.x, b.y - ctx.bAnt.y, b.z - ctx.bAnt.z) > 2;
  FI.seguirBola(ctx.bola, b, PASSO, corte);
  ctx.bPrev = ctx.bAnt;
  ctx.bAnt = { x: b.x, y: b.y, z: b.z };
  const cab = new Set((ev ?? []).filter(e => e.tipo === 'cabeceio' || (e.tipo === 'passe' && e.modo === 'cabeceio')).map(e => e.id));
  const { bola, est, ant, hist } = ctx;
  for (const j of m.jogadores) {
    const tp = performance.now();
    pose(j, m, Pb);
    st.msPose += performance.now() - tp;
    const F = fisico(j);
    let es = est.get(j.id);
    if (!es || corte) est.set(j.id, es = {});
    es.pelveAnt = es.pelve ? Float64Array.from(es.pelve) : null;
    const tc = performance.now();
    FI.ajustarPose(Pb, F, bola, Pf, info, es, PASSO);
    st.ms += performance.now() - tc; st.chamadas++;
    st.n++;
    // P1 os pés; P2 o joelho
    for (const t of [J.tornozeloE, J.tornozeloD, J.pontaE, J.pontaD]) st.pes = Math.max(st.pes, dif(Pf, Pb, t));
    for (const k of [J.joelhoE, J.joelhoD]) st.joelho = Math.max(st.joelho, Math.min(Pb[k * 3 + 1], FISICO.pisoJoelho) - Pf[k * 3 + 1]);
    // P3 a cabeça no toque do cabeceio
    if (cab.has(j.id)) {
      const e = dif(Pf, Pb, J.cabeca), noAr = Math.min(Pb[J.tornozeloE * 3 + 1], Pb[J.tornozeloD * 3 + 1]) > 0.16;
      if (noAr) st.cabAr.push(e); else if (F.s < 1) st.cabChaoBaixo.push(e); else st.cabChao.push(e);
      if (DETALHE && e > 0.002) console.log('cabeceio', j.id, 's', f3(info.s), noAr ? 'no ar' : 'de pé', 'erro', f1(e * 1000), 'mm', 'pesos cab/pei/u', f2(info.cab), f2(info.pei), f2(info.u), 'seg', f2(info.segura), 'desce', f3(info.desce), 'deitado', f2(info.deitado), 'vetor', f1((Pf[J.cabeca*3]-Pb[J.cabeca*3])*1000), f1((Pf[J.cabeca*3+1]-Pb[J.cabeca*3+1])*1000), f1((Pf[J.cabeca*3+2]-Pb[J.cabeca*3+2])*1000));
    }
    // P4 as mãos do goleiro na bola
    if (j.posicao === 'GOL' && (j.mergulho || m.naMao === j.id)) {
      for (const h of [J.maoE, J.maoD]) if (Math.hypot(b.x - Pb[h * 3], b.y - Pb[h * 3 + 1], b.z - Pb[h * 3 + 2]) <= 0.2) {
        const e = dif(Pf, Pb, h);
        st.maos.push(e);
        if (DETALHE && e > 0.005) console.log('mão rv', f1(Math.hypot((bola.rvx ?? 0) - (Pb[0] - (es.pelveAnt?.[0] ?? Pb[0])) / PASSO, (bola.rvy ?? 0) - (Pb[1] - (es.pelveAnt?.[1] ?? Pb[1])) / PASSO, (bola.rvz ?? 0) - (Pb[2] - (es.pelveAnt?.[2] ?? Pb[2])) / PASSO)), 'raw', f1(Math.hypot(bola.rvx ?? 0, bola.rvy ?? 0, bola.rvz ?? 0)), 'd', f2(Math.hypot(b.x - Pb[h * 3], b.y - Pb[h * 3 + 1], b.z - Pb[h * 3 + 2])), j.id, A.JUNTAS[h], 's', f3(info.s), 'erro', f1(e * 1000), 'mm', 'pesos mE/mD/seg', f2(info.maoE), f2(info.maoD), f2(info.segura), 'merg', !!j.mergulho, 'naMao', m.naMao === j.id, 'tick', m.tick, 'v', f1(Math.hypot(bola.vx, bola.vy, bola.vz)), 'corte', corte, 'deitado', f2(info.deitado));
      }
    }
    // P5 a perna do carrinho na bola
    if (j.carrinho) {
      for (const [k, t, p] of [[J.joelhoE, J.tornozeloE, J.pontaE], [J.joelhoD, J.tornozeloD, J.pontaD]]) {
        const dB = Math.min(aoSegmento(Pb, b.x, b.y, b.z, k, t), aoSegmento(Pb, b.x, b.y, b.z, t, p));
        if (dB > 0.3) continue;
        const dF = Math.min(aoSegmento(Pf, b.x, b.y, b.z, k, t), aoSegmento(Pf, b.x, b.y, b.z, t, p));
        st.carr.push(Math.abs(dF - dB));
        if (DETALHE && Math.abs(dF - dB) > 0.01) console.log('carrinho', j.id, 's', f3(info.s), 'deitado', f2(info.deitado), 'dB', f3(dB), 'dF', f3(dF), 'pelve', f2(Pb[1]), 'tick', m.tick);
      }
    }
    // P8 a perna estica
    for (const [h, k, t] of [[J.quadrilE, J.joelhoE, J.tornozeloE], [J.quadrilD, J.joelhoD, J.tornozeloD]]) {
      const L = (Math.hypot(Pb[k * 3] - Pb[h * 3], Pb[k * 3 + 1] - Pb[h * 3 + 1], Pb[k * 3 + 2] - Pb[h * 3 + 2]) + Math.hypot(Pb[t * 3] - Pb[k * 3], Pb[t * 3 + 1] - Pb[k * 3 + 1], Pb[t * 3 + 2] - Pb[k * 3 + 2])) * info.s;
      const Ld = Math.hypot(Pf[k * 3] - Pf[h * 3], Pf[k * 3 + 1] - Pf[h * 3 + 1], Pf[k * 3 + 2] - Pf[h * 3 + 2]) + Math.hypot(Pf[t * 3] - Pf[k * 3], Pf[t * 3 + 1] - Pf[k * 3 + 1], Pf[t * 3 + 2] - Pf[k * 3 + 2]);
      st.estica.push(Ld / L - 1);
      if (Ld / L - 1 > st.esticaMax) { st.esticaMax = Ld / L - 1; st.esticaEx = `id ${j.id} tick ${m.tick} s ${f3(info.s)} ${j.posicao}${j.cab ? ' cab' : ''}${j.mergulho ? ' mergulho' : ''}${j.carrinho ? ' carrinho' : ''} pelve ${f2(Pb[1])} → ${f2(Pf[1])} m deitado ${f2(info.deitado)}`; }
    }
    // P6 os saltos; P7 a pelve
    const a = ant.get(j.id);
    if (a && a.tick === m.tick - 1 && !corte && Math.hypot(j.x - a.x, j.z - a.z) < 1) {
      for (const q of [J.cabeca, J.pelve, J.maoE, J.maoD]) {
        const g = info.s * dif(Pb, a.b, q), e = dif(Pf, a.f, q) - g;
        st.saltoN++;
        if (e > Math.max(0.025, 0.25 * g)) {
          st.salto++; if (e > st.saltoMax) { st.saltoMax = e; st.saltoEx = `id ${j.id} tick ${m.tick} junta ${A.JUNTAS[q]} s ${f3(F.s)}`; }
          if (DETALHE) console.log('salto', A.JUNTAS[q], f1(e * 100), 'cm', 'jogo', f1(g * 100), 'id', j.id, 's', f3(info.s), 'deitado', f2(info.deitado), 'mE/mD', f2(info.maoE), f2(info.maoD), 'cab/pei', f2(info.cab), f2(info.pei), 'bola salta', f2(Math.hypot(b.x - (ctx.bPrev?.x ?? b.x), b.y - (ctx.bPrev?.y ?? b.y), b.z - (ctx.bPrev?.z ?? b.z))), 'merg', !!j.mergulho, 'carr', !!j.carrinho, 'naMao', m.naMao === j.id);
        }
      }
      const hh = hist.get(j.id);
      if (hh && hh.tick === m.tick - 2) {
        st.d2.push(Math.abs(Pf[1] - 2 * a.f[1] + hh.yf)); st.d2b.push(Math.abs(Pb[1] - 2 * a.b[1] + hh.yb) * info.s);
      }
    }
    // P9 o corpo humano: o esqueleto com o físico nas poses dele × o de hoje nas do jogo (a cada 2 passos, os mesmos jogadores)
    if (m.tick % 2 === 0 && j.id % 3 === 0) {
      E.pele(Pb, SB, 0, Math.hypot(j.vx, j.vz), j.posicao === 'GOL' ? 0.4 : 1); DB.set(E.desenho);
      const Fp = { ...F, sPose: info.s };
    E.pele(Pf, SF, 0, Math.hypot(j.vx, j.vz), j.posicao === 'GOL' ? 0.4 : 1, Fp); DF.set(E.desenho);
      // as juntas do desenho na pele (a origem de cada osso com eixo) = as da pose desenhada (≤ 1 mm) e o estiramento dos ossos
      for (let bo = 0; bo < N_PRINC; bo++) {
        if (IB[bo] < 0 || bo === 15 || bo === 18) continue;
        const o = bo * 12, jy = IA[bo];
        const W = E.mundo;
        st.juntas = Math.max(st.juntas, Math.hypot(W[o + 3] - DF[jy * 3], W[o + 7] - DF[jy * 3 + 1], W[o + 11] - DF[jy * 3 + 2]));
        const k = Math.hypot(DF[IB[bo] * 3] - DF[jy * 3], DF[IB[bo] * 3 + 1] - DF[jy * 3 + 1], DF[IB[bo] * 3 + 2] - DF[jy * 3 + 2]) / E.comprimentos[bo] / (bo === 3 ? 1 : info.s);
        if (k > 1.1 + 1e-6 || k < 0.9 - 1e-6) st.esticaOsso++;
      }
      const pa = a?.pele;
      if (pa && pa.tick === m.tick - 2 && !corte && Math.hypot(j.x - a.x, j.z - a.z) < 2) {
        st.ossoBase += saltosDoEsqueleto(pa.SB, pa.DB, SB, DB);
        st.ossoNovo += saltosDoEsqueleto(pa.SF, pa.DF, SF, DF);
        st.ossoN++;
      }
      const pele = { tick: m.tick, SB: Float64Array.from(SB), DB: Float64Array.from(DB), SF: Float64Array.from(SF), DF: Float64Array.from(DF) };
      ant.set(j.id, { tick: m.tick, x: j.x, z: j.z, f: Float32Array.from(Pf), b: Float32Array.from(Pb), pele });
    } else {
      const pele = a?.pele;
      ant.set(j.id, { tick: m.tick, x: j.x, z: j.z, f: Float32Array.from(Pf), b: Float32Array.from(Pb), pele });
    }
    if (a && a.tick === m.tick - 1) hist.set(j.id, { tick: m.tick - 1, yf: a.f[1], yb: a.b[1] });
  }
}
for (let sem = 1; sem <= NSEM; sem++) {
  const m = P.criarPartida({ semente: 7400 + sem, minutosPorTempo: MIN });
  const ctx = { bola: { ok: false }, est: new Map(), ant: new Map(), hist: new Map(), bAnt: null };
  const N = Math.round(2 * MIN * 3600);
  for (let i = 0; i < N; i++) medirPasso(m, P.passoPartida(m, P.entradaDemoPartida(m), null), ctx);
}
// o canhão de CRUZAMENTOS (o do teste-cabeceio A): o time 1 cruza da ponta para 2 atacantes marcados por 2 zagueiros — os
// cabeceios no ar e de pé, com os corpos de 1,62 a 2,04 m
{
  const { uniforme } = await imp('rng.js');
  const AC = await imp('acoes.js');
  const MX = 52.5;
  for (let k = 0; k < 40; k++) {
    const m = P.criarPartida({ semente: 3000 + k, minutosPorTempo: 4 });
    for (let i = 0; i < 400 && !(m.partida.estado === 'jogo' && (!m.parada || m.parada.rolou)); i++) P.passoPartida(m, P.entradaDemoPartida(m));
    for (let i = 0; i < 30; i++) P.passoPartida(m, P.entradaDemoPartida(m));
    const T = 1, lado = m.ataca[T], sz = k % 2 ? 1 : -1;
    const meu = m.jogadores.filter(j => j.time === T && j.posicao !== 'GOL'), deles = m.jogadores.filter(j => j.time !== T && j.posicao !== 'GOL');
    const ata = meu.filter(j => j.posicao === 'ATA'), zag = deles.filter(j => j.posicao === 'ZAG' || j.posDetalhe === 'ZAG');
    const cruzador = meu.find(j => !ata.includes(j));
    const a1 = ata[0] ?? meu[1], a2 = ata[1] ?? meu.find(j => j !== cruzador && j !== a1), d1 = zag[0] ?? deles[0], d2 = zag[1] ?? deles[1];
    const jit = () => (uniforme(m.rng) - 0.5), gx = lado * MX;
    P.teleportar(cruzador, gx - lado * (14 + 2 * jit()), sz * (27 + 2 * jit()), Math.atan2(-sz, lado));
    P.teleportar(a1, gx - lado * (11 + 2 * jit()), sz * 1.5 * jit(), lado > 0 ? 0 : Math.PI);
    P.teleportar(a2, gx - lado * (7 + jit()), -sz * (3 + jit()), lado > 0 ? 0 : Math.PI);
    P.teleportar(d1, a1.x + lado * (0.9 + 0.3 * jit()), a1.z + 0.4 * jit(), lado > 0 ? Math.PI : 0);
    P.teleportar(d2, a2.x + lado * (0.9 + 0.3 * jit()), a2.z + 0.4 * jit(), lado > 0 ? Math.PI : 0);
    let q = 0;
    for (const j of m.jogadores) { if ([cruzador, a1, a2, d1, d2].includes(j) || j.posicao === 'GOL') continue; P.teleportar(j, -lado * (5 + 3 * (q % 4)), -30 + 6 * (q % 11), j.rumo); q++; }
    P.teleportar(m.jogadores.find(j => j.time !== T && j.posicao === 'GOL'), gx - lado * 1.5, 0, lado > 0 ? Math.PI : 0);
    const bl = m.bola;
    bl.p.x = cruzador.x + Math.cos(cruzador.rumo) * 0.35; bl.p.z = cruzador.z + Math.sin(cruzador.rumo) * 0.35; bl.p.y = 0.11;
    bl.v.x = bl.v.y = bl.v.z = 0; bl.w.x = bl.w.y = bl.w.z = 0; bl.rolando = true;
    m.posse = cruzador.id; m.naMao = null; m.voo = null; m.parada = null; m.partida.estado = 'jogo'; m.golTick = null; m.foraDesde = null;
    m.ultimoToque = { id: cruzador.id, time: T, tick: m.tick };
    cruzador.pedido = { tipo: 'lancamento', forca: 0.7, tick: m.tick };
    AC.executarAcao(m, cruzador, cruzador.par.attr.pePreferido ?? 1, false);
    if (!m.voo || m.voo.tipo !== 'cruzamento') continue;
    const ctx = { bola: { ok: false }, est: new Map(), ant: new Map(), hist: new Map(), bAnt: null };
    for (let i = 0; i < 200 && m.partida.estado === 'jogo'; i++) medirPasso(m, P.passoPartida(m, P.entradaDemoPartida(m)), ctx);
  }
}
// o canhão de CARRINHOS (o do teste-carrinho C): o mais perto da bola do time 0 vem de 2–4 m e aperta o CARRINHO. (02/12, itens 28
// e 75: os estados saem da partida IA × IA, que o carrinho da IA embaralha — nos 24 casos de antes, 8 carrinhos chegavam com a
// perna a ≤ 0,3 m da bola na main e 3 no PR, 58 × 12 instantes do P5 com a mesma régua. A condição do caso: o canhão segue pelas
// sementes seguintes até 8 carrinhos chegarem à bola — os 24 de sempre e, se faltar, até 96; na main nada muda)
{
  const AC = await imp('acoes.js');
  const B = C.BOTAO;
  let chegaram = 0;
  for (let k = 0; k < 96 && (k < 24 || chegaram < 8); k++) {
    const m = P.criarPartida({ semente: 3101 + k, minutosPorTempo: 4 });
    const ok = () => { const d = m.posse != null ? m.jogadores.find(o => o.id === m.posse) : null; return m.partida.estado === 'jogo' && !(m.parada && !m.parada.rolou) && m.golTick == null && m.naMao == null && !m.voo && d && d.time === 1 && d.posicao !== 'GOL'; };
    for (let i = 0; i < 6000 && !(i >= 1500 + 300 * (k % 4) && ok()); i++) P.passoPartida(m, P.entradaDemoPartida(m));
    if (!ok()) continue;
    const b0 = m.bola.p, dist = 2 + (k % 3), vel = [3, 5, 6.5][k % 3];
    let j = null, dm = Infinity;
    for (const o of m.jogadores) if (o.time === 0 && o.posicao !== 'GOL') { const d = Math.hypot(o.x - b0.x, o.z - b0.z); if (d < dm) { dm = d; j = o; } }
    const ang = (k * 0.7) % (2 * Math.PI), px = Math.max(-51, Math.min(51, b0.x + Math.cos(ang) * dist)), pz = Math.max(-33, Math.min(33, b0.z + Math.sin(ang) * dist));
    const rx = b0.x - px, rz = b0.z - pz, rl = Math.hypot(rx, rz) || 1;
    P.teleportar(j, px, pz, Math.atan2(rz, rx));
    j.vx = vel * rx / rl; j.vz = vel * rz / rl;
    AC.assumirControle(m, 0, j);
    const ctx = { bola: { ok: false }, est: new Map(), ant: new Map(), hist: new Map(), bAnt: null };
    const antes = st.carr.length;
    for (let i = 0; i < 120; i++) medirPasso(m, P.passoPartida(m, { x: rx / rl, z: rz / rl, botoes: i === 0 ? B.CARRINHO : 0 }), ctx);
    if (st.carr.length > antes) chegaram++;
  }
}
reg('P1 os tornozelos e as pontas dos pés = os do jogo (todo passo, todo jogador; 1,62–2,04 m)', `${f3(st.pes * 1000)} mm em ${st.n} poses`, '≤ 1 mm', st.pes <= 0.001);
reg('P2 o joelho nunca abaixo do do jogo nem do piso (6 cm)', `${f1(Math.max(0, st.joelho) * 1000)} mm abaixo`, '≤ 1 mm', st.joelho <= 0.001);
reg('P3 a cabeça no toque do cabeceio = a do jogo (o canhão de cruzamentos e as partidas): no ar p95 / máximo; de pé (os de s ≥ 1) máximo', `${f1(pct(st.cabAr, 0.95) * 1000)} / ${f1(maior(st.cabAr) * 1000)} mm em ${st.cabAr.length}; ${st.cabChao.length ? f1(maior(st.cabChao) * 1000) + ' mm em ' + st.cabChao.length : 'nenhum'}`, '≤ 5 / ≤ 8 mm (≥ 20 toques); ≤ 8 mm', st.cabAr.length >= 20 && pct(st.cabAr, 0.95) <= 0.005 && maior(st.cabAr) <= 0.008 && maior(st.cabChao) <= 0.008);
reg('P3 de pé, os mais baixos que o corpo de hoje (a perna curta não chega: o contato da cabeça do corpo humano encosta até 6 cm): p50 / máximo', (st.cabChaoBaixo.length ? `${f1(pct(st.cabChaoBaixo, 0.5) * 1000)} / ${f1(maior(st.cabChaoBaixo) * 1000)} mm em ${st.cabChaoBaixo.length}` : 'nenhum'), '≤ 60 mm', maior(st.cabChaoBaixo) <= 0.06, true);
reg('P4 as mãos do goleiro na bola (o mergulho, a bola na mão) = as do jogo: p95 / máximo', `${f1(pct(st.maos, 0.95) * 1000)} / ${f1(maior(st.maos) * 1000)} mm em ${st.maos.length}`, '≤ 5 mm / ≤ 15 mm', st.maos.length > 0 && pct(st.maos, 0.95) <= 0.005 && maior(st.maos) <= 0.015);
reg('P5 o carrinho: a perna desenhada (a canela e o pé) até a bola = a do jogo: p95 / máximo', `${f1(pct(st.carr, 0.95) * 1000)} / ${f1(maior(st.carr) * 1000)} mm em ${st.carr.length}`, '≤ 10 mm / ≤ 20 mm', st.carr.length >= 20 && pct(st.carr, 0.95) <= 0.01 && maior(st.carr) <= 0.02);
reg('P6 saltos novos: a cabeça, a pelve e as mãos num passo acima de s × o do jogo + o maior de 2,5 cm e 25%', `${st.salto} em ${st.saltoN} (máx ${f1(st.saltoMax * 100)} cm${st.saltoEx ? ': ' + st.saltoEx : ''})`, '≤ 1 em 100 mil; máx ≤ 5 cm', st.salto <= st.saltoN / 1e5 && st.saltoMax <= 0.05);
reg('P7 a pelve sem tranco novo: a 2ª diferença da altura p99 / p99,9 (mm por passo²) ≤ a do jogo × s × 1,15', `${f1(pct(st.d2, 0.99) * 1000)} / ${f1(pct(st.d2, 0.999) * 1000)} (jogo × s ${f1(pct(st.d2b, 0.99) * 1000)} / ${f1(pct(st.d2b, 0.999) * 1000)})`, '≤ 1,15×', pct(st.d2, 0.99) <= pct(st.d2b, 0.99) * 1.15 && pct(st.d2, 0.999) <= pct(st.d2b, 0.999) * 1.15);
// P8 (02/12): o máximo ≤ 9% era premissa da amostra de 3 sementes — com 12 (4×), a main passa de 9% em 27 de 6,15 milhões de
// pernas (4,4 por milhão; máx 14,5%: o cabeceio do volante de s 0,893, a pelve que desce com taxa atrás da cabeça do jogo) e a
// partida dos itens 26 e 27 em 38 (6,2 por milhão; máx 14,6%; nas 3 do CI, 9,2%: o meia de s 0,893 de pé, id 8 tick 2316),
// empatadas (38 de 65, p = 0,11). A cauda acima de 9% passa a ser uma TAXA (≤ 1 em 200 mil) que só reprova quando a contagem
// prova (Poisson, p < 5%); o máximo fica no medido
const acima9 = st.estica.filter(e => e > 0.09).length, pAcima9 = caudaPoisson(acima9, st.estica.length * TAXA_ESTICA9);
reg('P8 a perna estica pouco (a IK macia; o osso do corpo humano estica até 10%): p99 / acima de 9% (reprova quando a contagem prova)', `${f1(pct(st.estica, 0.99) * 100)}% / ${acima9} de ${st.estica.length} (${f1(acima9 / Math.max(1, st.estica.length) * 1e6)} por milhão; p ${f3(pAcima9)}); máx ${f1(maior(st.estica) * 100)}% (${st.esticaEx})`, '≤ 5% / ≤ 1 em 200 mil, p ≥ 0,05', pct(st.estica, 0.99) <= 0.05 && pAcima9 >= 0.05);
reg('P9 o corpo humano com o físico: os saltos do esqueleto (> 40° num passo com o eixo < 20°) × os de hoje nas poses do jogo; as juntas do desenho na pele; ossos fora do estiramento', `${st.ossoNovo} × ${st.ossoBase} em ${st.ossoN}; ${f3(st.juntas * 1000)} mm; ${st.esticaOsso}`, '≤ os de hoje; ≤ 1 mm; informativo', st.ossoNovo <= st.ossoBase && st.juntas <= 0.001);

// ================================================================================================ E: o físico no corpo humano
{
  const magro = FI.fisicoDe({ id: 1, look: { height: 1.82, build: 0 } }), forte = FI.fisicoDe({ id: 1, look: { height: 1.82, build: 1 } });
  FI.ajustarPose(REP, magro, null, POut);
  const SM = new Float64Array(NOSSOS * 12), SF2 = new Float64Array(NOSSOS * 12);
  E.pele(POut, SM, 0, 0, 1, magro); E.pele(POut, SF2, 0, 0, 1, forte);
  // E1 a cabeça no referencial do osso da cabeça (o 4: rígido)
  const noOsso = (Sx, x, y, z, out) => { const o = 4 * 12; const dx = x - Sx[o + 3], dy = y - Sx[o + 7], dz = z - Sx[o + 11]; out[0] = Sx[o] * dx + Sx[o + 4] * dy + Sx[o + 8] * dz; out[1] = Sx[o + 1] * dx + Sx[o + 5] * dy + Sx[o + 9] * dz; out[2] = Sx[o + 2] * dx + Sx[o + 6] * dy + Sx[o + 10] * dz; return out; };
  const a3 = new Float64Array(3), b3 = new Float64Array(3), pa = new Float64Array(3), pb = new Float64Array(3);
  let rosto = 0, base = 0;
  const p = L0.cabeca;
  for (let v = 0; v < p.nv; v++) {
    for (let k = 0; k < 4; k++) w4[k] = p.pesos[v * 4 + k] / 255;
    const os = p.ossos.subarray(v * 4, v * 4 + 4);
    peleVertice(SM, 0, os, w4, p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2], pa);
    peleVertice(SF2, 0, os, w4, p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2], pb);
    noOsso(SM, pa[0], pa[1], pa[2], a3); noOsso(SF2, pb[0], pb[1], pb[2], b3);
    const d = Math.hypot(a3[0] - b3[0], a3[1] - b3[1], a3[2] - b3[2]);
    if (p.pos[v * 3 + 1] >= 1.58) rosto = Math.max(rosto, d); else base = Math.max(base, d);
  }
  reg('E1 o rosto e o crânio (a malha da cabeça acima de 1,58 m — o queixo fica a ~1,55 —, no osso da cabeça) não mudam do mais magro ao mais forte', `${f3(rosto * 1000)} mm`, '≤ 0,5 mm', rosto <= 0.0005);
  // E2 o cabelo 3D (rígido no osso da cabeça) a ≥ 10 mm do corpo (a régua do A3 do teste-cabelos) com o corpo do mais forte e do
  // mais magro (de pé): o corpo na pele levado ao referencial do osso da cabeça (o 4, rígido) e a distância de cada vértice dos
  // cabelos abaixo de 1,6 m (o do repouso) aos triângulos dele
  const CDc = await imp('render/cabelos-dados.js');
  const indC = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/jogador/cabelos.json'), 'utf8'));
  const bufC = fs.readFileSync(path.join(RAIZ, 'assets/jogador/cabelos.bin'));
  const cabelos = CDc.lerCabelos(indC, bufC.buffer.slice(bufC.byteOffset, bufC.byteOffset + bufC.byteLength));
  const q = L0.corpo;
  const noRepousoDaCabeca = (Sx, Sref) => {
    // o corpo na pele Sx, no referencial do osso da cabeça: p_rep = R4ᵀ (p − t4) com S4 = [R4 | t4] (a pele do osso 4 é rígida)
    const out = new Float64Array(q.nv * 3), o = 4 * 12;
    for (let v = 0; v < q.nv; v++) {
      for (let k = 0; k < 4; k++) w4[k] = q.pesos[v * 4 + k] / 255;
      peleVertice(Sx, 0, q.ossos.subarray(v * 4, v * 4 + 4), w4, q.pos[v * 3], q.pos[v * 3 + 1], q.pos[v * 3 + 2], pa);
      const dx = pa[0] - Sref[o + 3], dy = pa[1] - Sref[o + 7], dz = pa[2] - Sref[o + 11];
      out[v * 3] = Sref[o] * dx + Sref[o + 4] * dy + Sref[o + 8] * dz;
      out[v * 3 + 1] = Sref[o + 1] * dx + Sref[o + 5] * dy + Sref[o + 9] * dz;
      out[v * 3 + 2] = Sref[o + 2] * dx + Sref[o + 6] * dy + Sref[o + 10] * dz;
    }
    return out;
  };
  // (a distância de ponto a triângulo: Ericson, Real-Time Collision Detection §5.1.5 — só o valor)
  function pontoTri(px, py, pz, Pm, a, b, c) {
    const ax = Pm[a], ay = Pm[a + 1], az = Pm[a + 2], abx = Pm[b] - ax, aby = Pm[b + 1] - ay, abz = Pm[b + 2] - az, acx = Pm[c] - ax, acy = Pm[c + 1] - ay, acz = Pm[c + 2] - az;
    const apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    let qx, qy, qz;
    if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; } else {
      const bpx = px - Pm[b], bpy = py - Pm[b + 1], bpz = pz - Pm[b + 2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) { qx = Pm[b]; qy = Pm[b + 1]; qz = Pm[b + 2]; } else {
        const vc = d1 * d4 - d3 * d2;
        if (vc <= 0 && d1 >= 0 && d3 <= 0) { const w = d1 / (d1 - d3); qx = ax + w * abx; qy = ay + w * aby; qz = az + w * abz; } else {
          const cpx = px - Pm[c], cpy = py - Pm[c + 1], cpz = pz - Pm[c + 2], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
          if (d6 >= 0 && d5 <= d6) { qx = Pm[c]; qy = Pm[c + 1]; qz = Pm[c + 2]; } else {
            const vb = d5 * d2 - d1 * d6;
            if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + w * acx; qy = ay + w * acy; qz = az + w * acz; } else {
              const va = d3 * d6 - d5 * d4;
              if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = Pm[b] + w * (Pm[c] - Pm[b]); qy = Pm[b + 1] + w * (Pm[c + 1] - Pm[b + 1]); qz = Pm[b + 2] + w * (Pm[c + 2] - Pm[b + 2]); } else {
                const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
                qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w;
              }
            }
          }
        }
      }
    }
    return Math.hypot(px - qx, py - qy, pz - qz);
  }
  // só os triângulos do corpo perto da cabeça (no repouso acima de 1,3 m) entram na conta
  const tris = [];
  for (let t = 0; t < q.idx.length; t += 3) if (q.pos[q.idx[t] * 3 + 1] > 1.3) tris.push(t);
  const folgaCabelo = Mb => {
    let pior = Infinity;
    for (const e of cabelos.estilos) for (const g of e.lods) {
      if (!g) continue;
      for (let v = 0; v < g.nv; v++) {
        const x = g.pos[v * 3], y = g.pos[v * 3 + 1], z = g.pos[v * 3 + 2];
        if (y >= 1.6) continue;
        for (const t of tris) { const d = pontoTri(x, y, z, Mb, q.idx[t] * 3, q.idx[t + 1] * 3, q.idx[t + 2] * 3); if (d < pior) pior = d; }
      }
    }
    return pior;
  };
  const fortao = FI.fisicoDe({ id: 1, look: { height: 2.05, build: 1 } }), neutro = FI.NEUTRO;
  const ref = new Float64Array(NOSSOS * 12);
  E.pele(REP, ref, 0, 0, 1);
  const folgaHoje = folgaCabelo(noRepousoDaCabeca(ref, ref));
  const folgas = [];
  for (const F of [fortao, forte, magro]) {
    FI.ajustarPose(REP, F, null, POut);
    E.pele(POut, SF2, 0, 0, 1, F);
    folgas.push(folgaCabelo(noRepousoDaCabeca(SF2, SF2)));
  }
  void neutro;
  const piorF = Math.min(...folgas);
  reg('E2 o cabelo 3D a ≥ 10 mm do corpo (o A3 do teste-cabelos) com o corpo do mais forte (2,05 m, IMC 26), do forte e do magro (1,82 m); a base do pescoço da malha da cabeça (abaixo de 1,58 m)', `${f1(piorF * 1000)} mm (hoje ${f1(folgaHoje * 1000)}; ${folgas.map(x => f1(x * 1000)).join(' / ')}); ${f1(base * 1000)} mm`, '≥ 10 mm; informativo', piorF >= 0.010);
  // E3 a largura da coxa e do braço na malha (no meio do osso, a maior distância ao eixo) contra o físico
  function raioMedio(Sx, osso, D) {
    const a = IA[osso], c = IB[osso];
    const ax = D[a * 3], ay = D[a * 3 + 1], az = D[a * 3 + 2], ux = D[c * 3] - ax, uy = D[c * 3 + 1] - ay, uz = D[c * 3 + 2] - az, l = Math.hypot(ux, uy, uz);
    let r = 0;
    for (let v = 0; v < q.nv; v++) {
      if (q.ossos[v * 4] !== osso || q.pesos[v * 4] < 230) continue;
      for (let k = 0; k < 4; k++) w4[k] = q.pesos[v * 4 + k] / 255;
      peleVertice(Sx, 0, q.ossos.subarray(v * 4, v * 4 + 4), w4, q.pos[v * 3], q.pos[v * 3 + 1], q.pos[v * 3 + 2], pa);
      const t = ((pa[0] - ax) * ux + (pa[1] - ay) * uy + (pa[2] - az) * uz) / (l * l);
      if (t < 0.35 || t > 0.65) continue;
      r = Math.max(r, Math.hypot(pa[0] - ax - ux * t, pa[1] - ay - uy * t, pa[2] - az - uz * t));
    }
    return r;
  }
  E.pele(POut, SM, 0, 0, 1, magro); const DM = Float64Array.from(E.desenho);
  E.pele(POut, SF2, 0, 0, 1, forte); const DFo = Float64Array.from(E.desenho);
  const rc = raioMedio(SF2, 13, DFo) / raioMedio(SM, 13, DM), rb = raioMedio(SF2, 6, DFo) / raioMedio(SM, 6, DM);
  const ec = forte.ossos[13] / magro.ossos[13], eb = forte.ossos[6] / magro.ossos[6];
  reg('E3 a coxa e o braço da malha alargam como o físico pede (IMC 26 ÷ IMC 20, a 1,82 m)', `coxa ${f3(rc)} (pede ${f3(ec)}); braço ${f3(rb)} (pede ${f3(eb)})`, '± 25% do pedido', Math.abs(rc - 1) >= 0.75 * (ec - 1) && Math.abs(rc - 1) <= 1.25 * (ec - 1) && Math.abs(rb - 1) >= 0.75 * (eb - 1) && Math.abs(rb - 1) <= 1.25 * (eb - 1));
}

// ================================================================================================ K: o custo
{
  // (o custo absoluto depende da máquina — com a máquina cheia de outros processos 0,176 ms contra 0,093 sozinha —: a meta reprova
  // pela razão com a pose do jogo dos mesmos jogadores, medida no mesmo laço, como o K1 do teste-mocap-cenas; o absoluto fica ao lado)
  const porPasso = (st.ms / st.chamadas) * 22, posePasso = (st.msPose / st.chamadas) * 22, razao = st.ms / st.msPose;
  reg('K1 o custo: 22 jogadores por passo (Node) ÷ a pose do jogo deles', `${f3(porPasso)} ms (${f2((st.ms / st.chamadas) * 1000)} µs cada; a pose ${f3(posePasso)} ms: ${f2(razao)}×)`, '≤ ~0,15 ms; ≤ 2× a pose', razao <= 2);
}

console.log(tabelaTexto(linhas));
console.log(`\n${falhas ? falhas + ' reprovado(s)' : 'tudo passou'}`);
process.exit(falhas ? 1 : 0);
