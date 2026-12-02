// O MOCAP da locomoção (Etapa 5.3a e 5.3b; itens 50 e 51 da FILA; dono, 29/11: "aumente em 100% a taxa de realismo dos
// jogadores ... de uma forma equilibrada e realista"): js/mocap.js + assets/mocap/locomocao.js (gerado por
// tools/mocap/gerar.mjs a partir do Microsoft Rocketbox, da CMU e do 100STYLE). Contrato "Mocap — Etapa 5.3" no
// CONTRATOS.md; pesquisa e números: PESQUISA-ETAPA5.md, "Etapa 5.3a/5.3b".
//  D — os DADOS: D1 a codificação "smallest three" (100 mil rotações ao acaso: erro médio ≤ 0,1°, máximo ≤ 0,2°) e o asset
//      o erro guardado pelo gerador nos dados do asset (os mesmos limites); D2 os ciclos fecham sem degrau (a 2ª diferença na emenda
//      — a amostra 31 → 0 e, nos de meia passada, 15 → 16 — ≤ 2°); D3 o espelho: nos ciclos de frente e de costas a amostra
//      s + 16 é o espelho da s (E ↔ D) — ≤ 0,01°; D4 o asset ≤ 26 KB e os ciclos de cada família em ordem de velocidade.
//  M — as METAS na pose DESENHADA da partida IA × IA (a mesma conta na captura: tools/lib/mocap-medidas.mjs; trechos de
//      ≥ 0,67 s sem a bola, |a| ≤ 1,5 m/s², o corpo alinhado com a velocidade; p5–p95 dentro de cada trecho, a mediana dos
//      trechos), base (a camada desligada: a pose do jogo de hoje) × com a camada, de 2,4 a 5,5 m/s: M1 a obliquidade da pelve
//      7–15° (captura: CMU 8,7–10,3; Rocketbox 5,8–8,9); M2 a rolagem do tronco 5–14° (CMU 6,3–7,7); M3 o cotovelo
//      (ângulo interno médio) 65–90° (CMU 64–74, Rocketbox 84–105); M4 o braço p5–p95 ≤ 75° de 3 a 5 m/s (CMU 27–43,
//      Rocketbox 40–44) e ≤ a captura a ~6 m/s + 10° (a única captura livre nessa faixa, o Rocketbox fast: 55–86°); M5 a
//      cabeça oscila menos que o tronco (em ≥ 70% dos trechos; a captura: 7 de 7 ciclos de corrida).
//  G — as GARANTIAS: G1 o tornozelo do pé no apoio = o do anim.js (≤ 1 mm); G2 a ponta do pé parada no apoio (≤ 1 cm do
//      pouso ao fim do apoio); G3 a cabeça desenhada = a da simulação no pulo do cabeceio, do começo ao contato (≤ 1 mm;
//      cabeceios roteirizados e os da partida); G4 nenhum osso gira > 25° num passo onde a pose do jogo gira < 10° (a camada
//      não cria salto); G5 os ossos com o comprimento da pose (≤ 1 mm) e nenhum NaN; G6 sem os dados ou com peso 0 a pose
//      sai IGUAL (bit a bit) e a mesma entrada dá a mesma saída (o estado anda uma vez por passo); G7 o custo para 22
//      jogadores (Node) ≤ 2,5× o da pose do jogo (o ~0,1 ms do plano ao lado; a CPU desta máquina varia ±20%);
//      G8 a mão ou o antebraço dentro do tronco ou da coxa (raios do manequim): com ≤ sem + 1 ponto.
// Na base (sem o mocap) o teste não carrega; com a camada desligada (--sem-camada: MOCAP.ligado = false, a pose do jogo de hoje)
// reprova M1–M3 (a pelve sem obliquidade, o tronco sem rolagem, o cotovelo a 127°).
//   node tools/teste-mocap.mjs [--js <pasta js>] [--sementes N] [--min M] [--sem-camada] [--detalhe]
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tabelaTexto, fmt } from './lib/medidas.mjs';
import { instanteLoco, medidasTrecho, mediana, pct, GRAU } from './lib/mocap-medidas.mjs';

const args = process.argv.slice(2);
const pastaJs = args.includes('--js') ? path.resolve(args[args.indexOf('--js') + 1]) : path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js');
const RAIZ = path.resolve(pastaJs, '..');
const imp = f => import(pathToFileURL(path.join(pastaJs, f)).href);
const NSEM = args.includes('--sementes') ? +args[args.indexOf('--sementes') + 1] : 4;
const MIN = args.includes('--min') ? +args[args.indexOf('--min') + 1] : 1.5;
const DETALHE = args.includes('--detalhe');

const linhas = [['teste', 'medido', 'meta', 'resultado']];
let falhas = 0;
function reg(nome, medido, meta, ok, info = false) { linhas.push([nome, medido, meta, info ? 'INFO' : ok ? 'PASSOU' : 'REPROVOU']); if (!ok && !info) falhas++; }
const f1 = v => fmt(v, 1), f2 = v => fmt(v, 2), f3 = v => fmt(v, 3);

const A = await imp('anim.js');
const { pose, J, NJ, SEGMENTOS, JUNTAS: J_NOME } = A;
const C = await imp('config.js');
const { PASSO } = C;
const P = await imp('partida.js');
const MC = await imp('mocap.js');
const MA = await imp('marcha.js');
// a pose estendida (5.3d): o olhar e a palma (a pasta de antes dela: sem a seção O)
const PE = fs.existsSync(path.join(pastaJs, 'pose-estendida-contas.js')) ? await imp('pose-estendida-contas.js') : null;
const NJP = PE ? PE.NJX : NJ;
const _bp = new Float64Array(12);
const L = (await import(pathToFileURL(path.join(RAIZ, 'assets/mocap/locomocao.js')).href)).LOCOMOCAO;
const D = MC.decodificar(L);
if (args.includes('--sem-camada')) MC.MOCAP.ligado = false;

// ================================================================================================ D: os dados
{
  // D1 a codificação: rotações ao acaso (Shoemake) e o asset recodificado
  let s = 12345;
  const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const q = new Float64Array(4), d = new Float64Array(4);
  let soma = 0, max = 0;
  const N = 100000;
  for (let i = 0; i < N; i++) {
    const u1 = r(), u2 = r() * 2 * Math.PI, u3 = r() * 2 * Math.PI;
    q[0] = Math.sqrt(1 - u1) * Math.sin(u2); q[1] = Math.sqrt(1 - u1) * Math.cos(u2); q[2] = Math.sqrt(u1) * Math.sin(u3); q[3] = Math.sqrt(u1) * Math.cos(u3);
    MC.decodificarQ(MC.codificarQ(q), d);
    const e = MC.qAngulo(q, d) * GRAU;
    soma += e; if (e > max) max = e;
  }
  reg('D1 codificação: erro médio (100 mil rotações)', `${f3(soma / N)}°`, '≤ 0,1°', soma / N <= 0.1);
  reg('D1 codificação: erro máximo', `${f3(max)}°`, '≤ 0,2°', max <= 0.2);
  // o erro nos DADOS (o gerar.mjs mede cada quaternion decodificado contra o original e guarda no asset)
  const cod = L.codificacao ?? {};
  reg('D1 o erro nos dados do asset (médio; máximo)', `${f3(cod.medio)}°; ${f3(cod.max)}° (${cod.n} quaternions)`, '≤ 0,1°; ≤ 0,2°', cod.medio <= 0.1 && cod.max <= 0.2);
  // D2 as emendas: o DEGRAU = o passo da amostra 31 para a 0 (e, nos de meia passada, da 15 para a 16) além do maior dos dois
  // passos vizinhos (um ciclo liso tem o passo da emenda do tamanho dos vizinhos; um degrau de δ soma δ)
  const NA = D.amostras, NO = MC.NOSSOS;
  const qde = (c, a, b, o) => { for (let k = 0; k < 4; k++) o[k] = c.q[(((a % NA) + NA) % NA * NO + b) * 4 + k]; return o; };
  const q0 = new Float64Array(4), q1 = new Float64Array(4);
  const passo = (c, a, b) => { qde(c, a, b, q0); qde(c, a + 1, b, q1); return MC.qAngulo(q0, q1) * GRAU; };
  let degrau = 0, pior = '', maior = 0;
  for (const c of D.ciclos) for (let b = 0; b < NO; b++) {
    const emendas = c.tipo === 'frente' || c.tipo === 'costas' ? [NA - 1, NA / 2 - 1] : [NA - 1];
    for (const a of emendas) {
      const e = passo(c, a, b) - Math.max(passo(c, a - 1, b), passo(c, a + 1, b));
      if (e > degrau) { degrau = e; pior = `${c.nome} ${MC.OSSOS[b]} ${a}→${(a + 1) % NA}`; }
    }
    for (let a = 0; a < NA; a++) maior = Math.max(maior, passo(c, a, b));
  }
  reg('D2 os ciclos fecham sem degrau (o passo da emenda além dos vizinhos)', `${f2(degrau)}°${pior ? ` (${pior})` : ''}; o maior passo de uma amostra ${f1(maior)}°`, '≤ 2°', degrau <= 2);
  // D3 o espelho
  let esp = 0;
  const e1 = new Float64Array(4), e2 = new Float64Array(4);
  for (const c of D.ciclos) if (c.tipo === 'frente' || c.tipo === 'costas') for (let a = 0; a < NA / 2; a++) for (let b = 0; b < NO; b++) {
    qde(c, a, MC.PAR[b], e1); MC.qEspelho(e1, e2); qde(c, a + NA / 2, b, e1);
    esp = Math.max(esp, MC.qAngulo(e1, e2) * GRAU);
  }
  reg('D3 o espelho (frente e costas: s + 16 = espelho de s)', `${f3(esp)}°`, '≤ 0,01°', esp <= 0.01);
  const kb = fs.statSync(path.join(RAIZ, 'assets/mocap/locomocao.js')).size / 1024;
  const ordem = D.frente.every(l => l.every((c, i) => i === 0 || c.v > l[i - 1].v)) && [D.costas, D.lado].every(l => l.every((c, i) => i === 0 || c.v > l[i - 1].v));
  reg('D4 o asset (KB) e os ciclos em ordem de velocidade', `${f1(kb)} KB, ${D.ciclos.length} ciclos, ordem ${ordem ? 'ok' : 'NÃO'}`, '≤ 26 KB', kb <= 26 && ordem && !!D.parado);
}

// ================================================================================================ M e G: a partida
const BANDAS = [[2.4, 3.0], [3.0, 3.8], [3.8, 4.6], [4.6, 5.5], [5.5, 6.5]];
const tre = { base: BANDAS.map(() => []), moc: BANDAS.map(() => []) };
const ossos = SEGMENTOS.filter(([a, b]) => !(a === J.ombroE && b === J.ombroD) && !(a === J.quadrilE && b === J.quadrilD));
const g = { passada: [], msPose: 0, torn: 0, pontaM: [], pontaB: [], pontaIg: 0, cab: 0, cabN: 0, salto: 0, saltoN: 0, comp: 0, nan: 0, igual: 0, puro: 0, ms: 0, chamadas: 0, dentroB: 0, dentroM: 0, n: 0 };
const dist = (o, a, b) => Math.hypot(o[a * 3] - o[b * 3], o[a * 3 + 1] - o[b * 3 + 1], o[a * 3 + 2] - o[b * 3 + 2]);
const dif3 = (o, q, i) => Math.hypot(o[i * 3] - q[i * 3], o[i * 3 + 1] - q[i * 3 + 1], o[i * 3 + 2] - q[i * 3 + 2]);
/** O ângulo (graus) entre o osso a → b em duas poses. */
function angOsso(o, q, a, b) {
  const ux = o[b * 3] - o[a * 3], uy = o[b * 3 + 1] - o[a * 3 + 1], uz = o[b * 3 + 2] - o[a * 3 + 2];
  const vx = q[b * 3] - q[a * 3], vy = q[b * 3 + 1] - q[a * 3 + 1], vz = q[b * 3 + 2] - q[a * 3 + 2];
  const c = (ux * vx + uy * vy + uz * vz) / ((Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz)) || 1);
  return Math.acos(Math.max(-1, Math.min(1, c))) * GRAU;
}
// G8: a mão ou o antebraço (pontos ao longo dele) dentro do tronco (lombar → pescoço, raio 0,13) ou da coxa (raio 0,075)
function dentro(o) {
  const cap = (px, py, pz, a, b, r) => {
    const ax = o[a * 3], ay = o[a * 3 + 1], az = o[a * 3 + 2], dx = o[b * 3] - ax, dy = o[b * 3 + 1] - ay, dz = o[b * 3 + 2] - az;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
    return Math.hypot(px - ax - dx * t, py - ay - dy * t, pz - az - dz * t) < r;
  };
  for (const [c, m] of [[J.cotoveloE, J.maoE], [J.cotoveloD, J.maoD]]) for (let k = 0; k <= 4; k++) {
    const t = 0.25 + 0.75 * k / 4, x = o[c * 3] + (o[m * 3] - o[c * 3]) * t, y = o[c * 3 + 1] + (o[m * 3 + 1] - o[c * 3 + 1]) * t, z = o[c * 3 + 2] + (o[m * 3 + 2] - o[c * 3 + 2]) * t;
    if (cap(x, y, z, J.lombar, J.pescoco, 0.13) || cap(x, y, z, J.quadrilE, J.joelhoE, 0.075) || cap(x, y, z, J.quadrilD, J.joelhoD, 0.075)) return true;
  }
  return false;
}

const Pb = new Float32Array(NJ * 3), Pm = new Float32Array(NJP * 3), P2 = new Float32Array(NJ * 3), OP = { t: 0 };
// O: o olhar e a palma (5.3d)
const ol = { err: [], errB: [], aMax: 0, vel: [], junta: 0, msOl: 0, nOl: 0, nanPalma: 0, wPalma: [], angPalma: [], saltoPalma: 0, nPalma: 0 };
const _ang = new Float64Array(3), _R = new Float64Array(9), _pn = new Float64Array(3);
const olAnt = new Map(); // id → {tick, yaw (da cabeça no mundo), yb (da bola vista da cabeça), pe: [n E, n D]}
const difA = (a, b) => { let d = b - a; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); return d; };
/**
 * O1–O3 e O5: a cabeça (os pontos da pose estendida de Pm) contra a bola; a base, a frente de sempre (o pescoço da pose do jogo,
 * Pb). Conta: a bola de 1,5 a 40 m da cabeça, a até 60° do peito (na horizontal), mexendo a < 60°/s vista da cabeça.
 */
function medirOlhar(j, m, tick) {
  const c = J.cabeca * 3, b = m.bola.p, hx = b.x - Pm[c], hz = b.z - Pm[c + 2], dist = Math.hypot(hx, b.y - Pm[c + 1], hz);
  const yb = Math.atan2(hz, hx);
  const f = PE.JX.cabecaFrente * 3, yh = Math.atan2(Pm[f + 2] - Pm[c + 2], Pm[f] - Pm[c]);
  PE.pescocoDe(Pb, _R);
  const y0 = Math.atan2(_R[8], _R[6]);
  const rx = Pm[J.ombroD * 3] - Pm[J.ombroE * 3], rz = Pm[J.ombroD * 3 + 2] - Pm[J.ombroE * 3 + 2], yp = Math.atan2(-rx, rz);
  const a0 = olAnt.get(j.id);
  const vb = a0 && a0.tick === tick - 1 ? Math.abs(difA(a0.yb, yb)) / PASSO : Infinity;
  if (a0 && a0.tick === tick - 1 && Number.isFinite(a0.yh) && Math.hypot(j.x - a0.x, j.z - a0.z) < 0.5) {
    // (com o peito calmo — < 100°/s —: virando depressa, a cabeça presa no limite do pescoço vai com ele)
    const vv = Math.abs(difA(a0.yh, yh)) / PASSO;
    if (Math.abs(difA(a0.yp, yp)) / PASSO * GRAU < 100) ol.vel.push(vv);
    if (DETALHE && vv * GRAU > 400 && ol.vel.filter(x => x * GRAU > 400).length <= 8) console.log('cabeça', j.id, j.posicao, (vv * GRAU).toFixed(0) + '°/s', 'peito', (Math.abs(difA(a0.yp, yp)) / PASSO * GRAU).toFixed(0) + '°/s', 'tick', tick, 'v', Math.hypot(j.vx, j.vz).toFixed(2), j.cab ? 'cab' : '', j.carrinho ? 'carrinho' : '', j.mergulho ? 'merg' : '');
  }
  if (dist >= 1.5 && dist <= 40 && Math.abs(difA(yp, yb)) <= 60 * Math.PI / 180 && vb < 60 * Math.PI / 180 && m.partida?.estado === 'jogo') {
    ol.err.push(Math.abs(difA(yh, yb)) * GRAU); ol.errB.push(Math.abs(difA(y0, yb)) * GRAU);
  }
  if (PE.angulosCabeca(Pm, _ang)) ol.aMax = Math.max(ol.aMax, Math.abs(_ang[0]));
  // a palma: o peso, o ângulo com o antebraço e o salto da normal num passo
  const pe = [null, null];
  for (let l = 0; l < 2; l++) {
    const i = (l ? PE.JX.palmaD : PE.JX.palmaE) * 3;
    if (Pm[i] !== Pm[i]) { ol.nanPalma++; continue; }
    const w = PE.pesoPalma(Pm, l, _pn);
    ol.nPalma++; ol.wPalma.push(w);
    if (w > 0.5) {
      const iC = (l ? J.cotoveloD : J.cotoveloE) * 3, iM = (l ? J.maoD : J.maoE) * 3;
      const ax = Pm[iC] - Pm[iM], ay = Pm[iC + 1] - Pm[iM + 1], az = Pm[iC + 2] - Pm[iM + 2], la = Math.hypot(ax, ay, az) || 1;
      ol.angPalma.push(Math.acos(Math.max(-1, Math.min(1, (ax * _pn[0] + ay * _pn[1] + az * _pn[2]) / la))) * GRAU);
      pe[l] = [_pn[0], _pn[1], _pn[2]];
      const q = a0 && a0.tick === tick - 1 ? a0.pe[l] : null;
      const sp = q ? Math.acos(Math.max(-1, Math.min(1, q[0] * _pn[0] + q[1] * _pn[1] + q[2] * _pn[2]))) * GRAU : 0;
      // (com o antebraço e o braço da pose calmos — < 10° neste passo —: a pose que salta, a montagem, leva a mão junto)
      const pa = ant.get(j.id);
      const calmo = pa && pa.tick === tick - 1 && angOsso(Pm, pa.m, l ? J.cotoveloD : J.cotoveloE, l ? J.maoD : J.maoE) < 10 && angOsso(Pm, pa.m, l ? J.ombroD : J.ombroE, l ? J.cotoveloD : J.cotoveloE) < 10;
      if (sp > 25 && calmo) {
        ol.saltoPalma++;
        if (DETALHE && ol.saltoPalma <= 12) {
          const fa = pa ? angOsso(Pm, pa.m, l ? J.cotoveloD : J.cotoveloE, l ? J.maoD : J.maoE) : NaN, ba = pa ? angOsso(Pm, pa.m, l ? J.ombroD : J.ombroE, l ? J.cotoveloD : J.cotoveloE) : NaN;
          console.log('palma', j.id, j.posicao, l ? 'D' : 'E', sp.toFixed(1), 'antebraço', fa.toFixed(1), 'braço', ba.toFixed(1), 'w', w.toFixed(2), 'v', Math.hypot(j.vx, j.vz).toFixed(2), 'tick', tick, j.cond?.toque?.tipo ?? '');
        }
      }
    }
  }
  olAnt.set(j.id, { tick, yb, yh, pe, yp, x: j.x, z: j.z });
}
const ant = new Map(); // id → {b, m}: as poses do passo anterior
for (let sem = 1; sem <= NSEM; sem++) {
  const m = P.criarPartida({ semente: 7100 + sem, minutosPorTempo: MIN });
  const corrente = new Map(); // id → trecho em andamento {banda, base: [], moc: []}
  const estados = new Map();  // id → o estado da camada (MC.estadoJogo: o que o main.js guarda por jogador)
  const apoio = new Map();    // `${id}:${p}` → {x, y, z} da ponta no pouso
  const N = Math.round(2 * MIN * 3600);
  for (let i = 0; i < N; i++) {
    P.passoPartida(m, P.entradaDemoPartida(m), null);
    const tick = m.tick, t = tick * PASSO;
    for (const j of m.jogadores) {
      const tp = performance.now();
      pose(j, m, Pb);
      g.msPose += performance.now() - tp;
      Pm.set(Pb);
      const t0 = performance.now();
      let es = estados.get(j.id);
      if (!es) estados.set(j.id, es = {});
      const w = MC.estadoJogo(j, m, Pb, es);
      MC.aplicarMocap(D, Pm, j, w, es);
      g.ms += performance.now() - t0; g.chamadas++;
      if (PE && MC.olharJogo) {
        const c0 = [Pm[J.cabeca * 3], Pm[J.cabeca * 3 + 1], Pm[J.cabeca * 3 + 2]], t1 = performance.now();
        MC.olharJogo(j, m, Pm, es);
        ol.msOl += performance.now() - t1; ol.nOl++;
        ol.junta = Math.max(ol.junta, Math.hypot(Pm[J.cabeca * 3] - c0[0], Pm[J.cabeca * 3 + 1] - c0[1], Pm[J.cabeca * 3 + 2] - c0[2]));
        medirOlhar(j, m, tick);
      }
      // G6: a mesma entrada, a mesma saída; sem os dados ou com peso 0, igual
      if (i % 97 === 0) {
        P2.set(Pb); MC.aplicarMocap(D, P2, j, w, es);
        for (let k = 0; k < NJ * 3; k++) if (P2[k] !== Pm[k]) { g.puro++; break; }
        P2.set(Pb); MC.aplicarMocap(null, P2, j, 1, es); MC.aplicarMocap(D, P2, j, 0, { t: es.t });
        for (let k = 0; k < NJ * 3; k++) if (P2[k] !== Pb[k]) { g.igual++; break; }
        // G9 o braço da passada da camada (a cópia da conta do anim.js) contra o da pose do jogo, quando a conferência diz 1
        if (j.posicao !== 'GOL' && MA.conferencia(Pb, j) === 1) {
          MC.bracosPassada(Pb, j, _bp);
          let d = 0;
          for (const [i, k] of [[J.cotoveloE, 0], [J.cotoveloD, 3], [J.maoE, 6], [J.maoD, 9]]) d = Math.max(d, Math.hypot(Pb[i * 3] - _bp[k], Pb[i * 3 + 1] - _bp[k + 1], Pb[i * 3 + 2] - _bp[k + 2]));
          g.passada.push(d);
        }
      }
      // G5 os ossos e o NaN
      for (let k = 0; k < NJ * 3; k++) if (!Number.isFinite(Pm[k])) { g.nan++; break; }
      for (const [a, b] of ossos) g.comp = Math.max(g.comp, Math.abs(dist(Pm, a, b) - dist(Pb, a, b)));
      // G1 o tornozelo do pé no apoio; G2 a ponta no apoio
      for (let p = 0; p < 2; p++) {
        const pe = j.pes[p], iT = p ? J.tornozeloD : J.tornozeloE, iP = p ? J.pontaD : J.pontaE, k = j.id + ':' + p;
        if (pe.apoio) {
          g.torn = Math.max(g.torn, dif3(Pm, Pb, iT));
          g.pontaIg = Math.max(g.pontaIg, dif3(Pm, Pb, iP));
          // a ponta parada desde o pouso (sem o pé que gira no lugar, o pivô: o rumo do pé plantado muda; nem o teletransporte
          // da montagem de uma bola parada)
          const a0 = apoio.get(k);
          if (!a0 || a0.rumo !== pe.rumo || Math.hypot(pe.x - a0.x, pe.z - a0.z) > 1e-9) apoio.set(k, { x: pe.x, z: pe.z, rumo: pe.rumo, p: [Pm[iP * 3], Pm[iP * 3 + 1], Pm[iP * 3 + 2]], b: [Pb[iP * 3], Pb[iP * 3 + 1], Pb[iP * 3 + 2]] });
          else {
            const dm = Math.hypot(Pm[iP * 3] - a0.p[0], Pm[iP * 3 + 1] - a0.p[1], Pm[iP * 3 + 2] - a0.p[2]);
            const db = Math.hypot(Pb[iP * 3] - a0.b[0], Pb[iP * 3 + 1] - a0.b[1], Pb[iP * 3 + 2] - a0.b[2]);
            g.pontaM.push(dm); g.pontaB.push(db);
          }
        } else apoio.delete(k);
      }
      // G3 a cabeça no pulo do cabeceio (do começo ao contato)
      if (j.cab && tick >= j.cab.tA && tick <= j.cab.tc) { g.cab = Math.max(g.cab, dif3(Pm, Pb, J.cabeca)); g.cabN++; }
      // G4 o salto de um passo para o outro
      const pa = ant.get(j.id);
      // (sem os recomeços da simulação: o corpo levado longe ou a passada recomeçada — a pose do jogo também recomeça ali)
      if (pa && pa.tick === tick - 1 && Math.hypot(j.x - pa.x, j.z - pa.z) < 2 && Math.abs(j.fase - pa.fase) <= 1) {
        // (a pose do jogo calma: nenhum osso dela gira 10° ou mais neste passo — o tronco do jogo inclina 14° num passo na
        // curva brusca, e o braço da captura vai com o peito)
        let bmax = 0;
        for (const [a, b] of ossos) bmax = Math.max(bmax, angOsso(Pb, pa.b, a, b));
        for (const [a, b] of ossos) {
          const am = angOsso(Pm, pa.m, a, b), ab = bmax;
          if (ab < 10) {
            g.saltoN++;
            if (am > 25) {
              g.salto++;
              if (DETALHE && g.salto <= 25) console.log('salto', 'sem', sem, j.id, j.posicao, `${J_NOME[a]}→${J_NOME[b]}`, am.toFixed(1) + '°', 'w', pa.w.toFixed(2), '→', w.toFixed(2), 'v', Math.hypot(j.vx, j.vz).toFixed(2), 'tick', tick,
                j.cab ? 'cab' : '', j.cond?.toque?.tipo ?? '', j.cond?.ult?.tipo ?? '', j.cond?.pedalada ? 'ped' : '', j.pes[0].apoio ? 'E' : '-', j.pes[1].apoio ? 'D' : '-');
            }
          }
        }
      }
      ant.set(j.id, { tick, w, x: j.x, z: j.z, fase: j.fase, b: Float32Array.from(Pb), m: Float32Array.from(Pm) });
      // G8
      if (j.posicao !== 'GOL') { g.n++; if (dentro(Pb)) g.dentroB++; if (dentro(Pm)) g.dentroM++; }
      // M: os trechos
      const v = Math.hypot(j.vx, j.vz), a = Math.hypot(j.ax, j.az);
      const alinhado = v > 0.5 && Math.abs(Math.atan2(Math.sin(Math.atan2(j.vz, j.vx) - j.rumo), Math.cos(Math.atan2(j.vz, j.vx) - j.rumo))) < 0.35;
      const banda = BANDAS.findIndex(([lo, hi]) => v >= lo && v < hi);
      const ok = j.posicao !== 'GOL' && m.posse !== j.id && a <= 1.5 && alinhado && banda >= 0 && m.partida?.estado === 'jogo' && w > 0.99;
      let tr = corrente.get(j.id);
      if (tr && (!ok || tr.banda !== banda)) {
        if (tr.base.length >= 40) { tre.base[tr.banda].push(medidasTrecho(tr.base)); tre.moc[tr.banda].push(medidasTrecho(tr.moc)); }
        corrente.delete(j.id); tr = null;
      }
      if (ok) {
        if (!tr) corrente.set(j.id, tr = { banda, base: [], moc: [] });
        tr.base.push(instanteLoco(Pb, J, j.rumo)); tr.moc.push(instanteLoco(Pm, J, j.rumo));
      }
    }
  }
}

// as metas (2,4 a 5,5 m/s: as bandas 0–3 — em 1,5 min × 4 sementes a corrida firme de 3 a 5,5 m/s dá só ~8 trechos; a 5,5–6,5
// só o braço)
const junta = (lado, bs) => bs.flatMap(b => tre[lado][b]);
const md = (xs, k) => mediana(xs.map(x => x[k]));
const linhaBandas = (k, f = f1) => BANDAS.map((b, i) => `${b[0]}–${b[1]}: ${f(md(tre.base[i], k))} → ${f(md(tre.moc[i], k))} (${tre.moc[i].length})`).join(' · ');
const B36 = [0, 1, 2, 3], B35 = [0, 1, 2, 3], B6 = [4];
{
  const mb = junta('base', B36), mm = junta('moc', B36);
  reg('M1 obliquidade da pelve p5–p95 (2,4–5,5 m/s)', `${f1(md(mb, 'obliq'))} → ${f1(md(mm, 'obliq'))}°`, '7–15°', md(mm, 'obliq') >= 7 && md(mm, 'obliq') <= 15);
  reg('   (por banda: base → mocap, trechos)', linhaBandas('obliq'), '', true, true);
  reg('M2 rolagem do tronco p5–p95 (2,4–5,5 m/s)', `${f1(md(mb, 'rolagem'))} → ${f1(md(mm, 'rolagem'))}°`, '5–14°', md(mm, 'rolagem') >= 5 && md(mm, 'rolagem') <= 14);
  reg('   (por banda)', linhaBandas('rolagem'), '', true, true);
  reg('M3 cotovelo, ângulo interno médio (2,4–5,5 m/s)', `${f1(md(mb, 'cotovelo'))} → ${f1(md(mm, 'cotovelo'))}°`, '65–90°', md(mm, 'cotovelo') >= 65 && md(mm, 'cotovelo') <= 90);
  reg('   (por banda)', linhaBandas('cotovelo'), '', true, true);
  const b35 = junta('moc', B35), b35b = junta('base', B35), b6 = junta('moc', B6), b6b = junta('base', B6);
  reg('M4 braço p5–p95 (2,4–5,5 m/s)', `${f1(md(b35b, 'braco'))} → ${f1(md(b35, 'braco'))}°`, '≤ 75°', md(b35, 'braco') <= 75);
  reg('M4 braço p5–p95 (5,5–6,5 m/s)', `${f1(md(b6b, 'braco'))} → ${f1(md(b6, 'braco'))}°`, '≤ 86 + 10° (Rocketbox fast)', b6.length === 0 || md(b6, 'braco') <= 96);
  reg('   (por banda)', linhaBandas('braco'), '', true, true);
  const fr = xs => xs.filter(x => x.cabMenor).length / (xs.length || 1);
  reg('M5 a cabeça oscila menos que o tronco (fração dos trechos, 2,4–5,5 m/s)', `${f2(fr(mb))} → ${f2(fr(mm))}`, '≥ 0,70', fr(mm) >= 0.7);
  reg('   torção ombros × quadris (informativo)', linhaBandas('torcao'), '', true, true);
  reg('   flexão do tronco (informativo)', linhaBandas('flexao'), '', true, true);
}
reg('G1 tornozelo do pé no apoio = o do anim.js', `${f2(g.torn * 1000)} mm`, '≤ 1 mm', g.torn <= 0.001);
// (a ponta do pé no apoio é a da pose do jogo, que a camada não toca: o pé fica onde a simulação o plantou; ela só anda quando a
// perna da pose passa do alcance — a trombada, a arrancada — e anda igual com e sem a camada)
reg('G2 a ponta do pé no apoio = a da pose (o pé é da simulação)', `${f3(g.pontaIg * 1000)} mm`, '≤ 1 mm', g.pontaIg <= 0.001);
reg('G2 a ponta parada do pouso ao fim do apoio: p99 sem → com a camada', `${f2(pct(g.pontaB, 0.99) * 100)} → ${f2(pct(g.pontaM, 0.99) * 100)} cm (p50 ${f2(pct(g.pontaM, 0.5) * 100)})`, '≤ 1 cm e = sem', pct(g.pontaM, 0.99) <= 0.01 + 1e-9 && Math.abs(pct(g.pontaM, 0.99) - pct(g.pontaB, 0.99)) <= 0.001);
reg('G3 a cabeça no pulo do cabeceio = a da simulação (do começo ao contato)', `${f3(g.cab * 1000)} mm em ${g.cabN} instantes`, '≤ 1 mm', g.cab <= 0.001);
reg('G4 ossos > 25° num passo (com a pose do jogo calma: < 10° em todos)', `${g.salto} de ${g.saltoN}`, '0', g.salto === 0);
reg('G5 o comprimento dos ossos; NaN', `${f3(g.comp * 1000)} mm; ${g.nan} NaN`, '≤ 1 mm; 0', g.comp <= 0.001 && g.nan === 0);
reg('G6 sem os dados / peso 0 = a pose do jogo; a mesma entrada, a mesma saída', `${g.igual} diferentes; ${g.puro} diferentes`, '0; 0', g.igual === 0 && g.puro === 0);
const usPorJog = g.ms * 1000 / g.chamadas, usPose = g.msPose * 1000 / g.chamadas;
// (o custo absoluto depende da máquina — o do CI varia de rodada para rodada —: a meta reprova pela razão com a pose do jogo,
// medida no mesmo laço; o absoluto fica ao lado)
reg('G7 custo por passo para 22 jogadores (Node): a camada ÷ a pose do jogo', `${f3(usPorJog * 22 / 1000)} ms (${f1(usPorJog)} µs cada; a pose ${f1(usPose)} µs: ${f2(usPorJog / usPose)}×)`, '≤ ~0,1 ms; ≤ 2,5× a pose', usPorJog / usPose <= 2.5);
{
  const ps = g.passada.slice().sort((a, b) => a - b), q = x => ps[Math.floor(x * (ps.length - 1))];
  reg('G9 o braço da passada da camada (a conta do anim.js copiada) = o da pose do jogo (conferência 1): mediana; p90', `${f3(q(0.5) * 1000)} mm; ${f3(q(0.9) * 1000)} mm (${ps.length} instantes)`, '≤ 0,01 mm; informativo', ps.length > 100 && q(0.5) <= 1e-5);
}
reg('G8 a mão/antebraço dentro do tronco ou da coxa (% dos instantes)', `${f2(100 * g.dentroB / g.n)} → ${f2(100 * g.dentroM / g.n)}%`, '≤ base + 1 ponto', 100 * (g.dentroM - g.dentroB) / g.n <= 1);

if (PE && MC.olharJogo) {
  const pe = (xs, q) => pct(xs, q);
  reg('O1 a cabeça olha a bola: erro da guinada p50; p90 (a bola a ≤ 60° do peito, 1,5–40 m, < 60°/s) — antes → depois',
    `${f1(pe(ol.errB, 0.5))}; ${f1(pe(ol.errB, 0.9))} → ${f1(pe(ol.err, 0.5))}; ${f1(pe(ol.err, 0.9))}° (${ol.err.length} instantes)`, 'p90 ≤ 10°', ol.err.length > 1000 && pe(ol.err, 0.9) <= 10);
  reg('O2 a guinada da cabeça sobre o pescoço (máxima)', `${f1(ol.aMax * GRAU)}°`, '≤ 70°', ol.aMax * GRAU <= 70 + 1e-6);
  reg('O3 a velocidade da cabeça no mundo (o peito a < 100°/s): p99; máxima', `${f1(pe(ol.vel, 0.99) * GRAU)}; ${f1(ol.vel.reduce((a, b) => (b > a ? b : a), 0) * GRAU)}°/s`, 'p99 ≤ 300°/s', pe(ol.vel, 0.99) * GRAU <= 300);
  reg('O4 a junta da cabeça não sai do lugar (o olhar só gira)', `${f3(ol.junta * 1000)} mm`, '0', ol.junta === 0);
  reg('O5 a palma: pontos sem NaN; o peso p50; o ângulo com o antebraço p5–p95; saltos > 25° num passo (a pose calma)',
    `${ol.nanPalma} NaN; w ${f2(pe(ol.wPalma, 0.5))}; ${f1(pe(ol.angPalma, 0.05))}–${f1(pe(ol.angPalma, 0.95))}°; ${ol.saltoPalma} de ${ol.angPalma.length}`,
    '0 NaN; ⟂ (60–120°); 0', ol.nanPalma === 0 && pe(ol.angPalma, 0.05) >= 60 && pe(ol.angPalma, 0.95) <= 120 && ol.saltoPalma === 0);
  // (02/12) como o G7: o custo absoluto depende da máquina — no deploy do #673 o runner do CI levou a pose do jogo a 23,1 µs (~7×
  // a daqui) e o olhar a 5,6 µs (0,122 ms para 22: reprovava o "≤ 0,1 ms" sem nada ter mudado) —; a meta reprova pela RAZÃO com a
  // pose do jogo medida no mesmo laço (0,24 no runner lento; 0,31 aqui com a máquina livre; 0,46 com ela a carga 40 — o relógio em
  // volta de uma chamada de ~1 µs pesa mais com a máquina cheia): a meta no DOBRO do pior medido, o absoluto do plano informativo
  const usOl = ol.msOl * 1000 / ol.nOl, usPoseO = g.msPose * 1000 / g.chamadas;
  reg('O6 custo do olhar por passo para 22 jogadores (Node): o olhar ÷ a pose do jogo', `${f3(usOl * 22 / 1000)} ms (${f1(usOl)} µs cada; a pose ${f1(usPoseO)} µs: ${f2(usOl / usPoseO)}×)`, '≤ ~0,1 ms (o plano, informativo); ≤ 1,0× a pose', usOl / usPoseO <= 1.0);
}
console.log(tabelaTexto(linhas));
console.log(falhas ? `\nREPROVOU (${falhas})` : '\nPASSOU');
process.exit(falhas ? 1 : 0);
