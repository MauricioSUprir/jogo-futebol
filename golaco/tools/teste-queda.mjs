// teste-queda (itens 76 e 79 da FILA, categoria F, o carrinho): quem sofre o carrinho da PESSOA cai e levanta (o plano da queda
// no j.carrinho, carrinho.js montarQueda/quadroQueda, a pose anim.js poseQueda, defesa.js derrubar) e, entre o apito e a
// montagem, a bola morta não passa por dentro de quem está deitado (defesa.js corpoNaBolaMorta). Contrato: CONTRATOS.md
// "Carrinho (item 34)", partes "A queda" e "A bola morta"; constantes: config.js DEFESA_HUMANO.carrinho.queda; pesquisa:
// PESQUISA-ETAPA4.md §22. O molde das partes A, P, E e G do teste-carrinho.
//
// Na base (sem carrinho.js montarQueda) REPROVA: "a queda existe — não existe nesta lógica"; as medidas do canhão (C3, M) rodam
// também na base (só leem o plano do deslize e a pose), para o antes → depois (`--js <pasta da base>`).
//
// Metas (as exatas reprovam em qualquer caso; "·" = informativa):
//  0. estrutura: montarQueda/quadroQueda/poseQueda; o plano é objeto simples (structuredClone dá o mesmo quadro), montado igual
//     duas vezes, e o quadro e a pose não escrevem nele.
//  A. a física (quedas montadas em estados de uma partida de verdade, semente 3002: jogadores de linha dos dois times, com o
//     contato por trás, de lado e de frente pela direção do embalo e a força 1,2 / 3 / 5,5 m/s; o mundo anda pela partida com o
//     plano no jogador até ele ficar de pé):
//     A1 a pelve no chão (≤ a deitada + 1 cm) em 0,5–0,7 s do contato (Hsiao & Robinovitch 1998: ~0,7 s da perda do equilíbrio
//        ao impacto, de pé; o tropeço correndo já vem com o corpo à frente) e de pé em 2,0–3,2 s (o carrinho errado: 2,2 s);
//     A2 sem teletransporte: o centro anda ≤ (v + 0,2)·PASSO por tick; a velocidade muda ≤ 15 m/s²·PASSO por tick; o rumo
//        ≤ 20°/tick;
//     A3 a direção (Smeesters et al. 2001: o tropeço derruba para a FRENTE em qualquer velocidade): com o embalo ≥ 3 m/s e o
//        empurrão menor que ele, a queda de bruços e para a frente do embalo; o parado empurrado por trás cai de costas;
//     A4 os pés: nenhum apoiado da queda ao fim do chão; no levantar, o plantado ≤ 0,05 m/s; no ar ≤ 2,5·v + 3 m/s;
//     A5 no fim: os dois pés plantados, v = 0, a pelve 0,92 ± 0,03;
//     A6 continuidade: a pelve salta ≤ 0,05 m (além do centro) da pose normal no contato ao 1º quadro e do último quadro à pose
//        normal de pé; nesses dois saltos, as mãos e a cabeça além da pelve ≤ a RÉGUA (o p99,9 da pose normal correndo, a do
//        teste-carrinho A6).
//  P. a pose (os quadros de A): P1 os ossos da perna no comprimento exato (± 1 mm); P2 as juntas das pernas = as do quadro
//     (Float32); P3 o fundo de todas as cápsulas do manequim e da cabeça ≥ −1 cm; P4 deitado, a cabeça ≤ 17° da linha peito →
//     pescoço (o portão da postura do corpo novo); P5 o corpo novo (LOD0): o vértice mais baixo da pele ≥ −1 cm, O1 juntas ≤ 1 mm,
//     O2 saltos (> 40° com o eixo < 20°) ≤ 0,03%, O3 NaN 0 e a escala no limite ≤ 0,5% (as réguas do teste-ossos); P6 deitado,
//     os antebraços no chão (o cotovelo ≤ 0,08 m de bruços; ≤ 0,08 sentado).
//  C. o canhão do teste-carrinho C (estados do MEIO da partida, semente 3001 + k; o jogador do time 0 a 2/3/4/5,5 m da bola ×
//     frente/lado/trás × 3/5/6,5 m/s, o bit no 1º passo; a partida pela demo até 4 s): C1 todo contato da perna da pessoa num
//     jogador de linha com falta ou com força ≥ fMin derruba (o evento `queda` e o plano), e nenhum abaixo sem falta (exato); C2
//     quem caiu não tem a bola, não recebe passe nem o controle até ficar de pé (exato); C3 · as pernas de quem sofreu × as de
//     quem deslizou nos 0,6 s depois do contato (a maior entrada e os ticks com > 2 cm; roda também na base); C4 · o tempo fora do
//     lance e a fração de bruços.
//  M. a bola morta (item 79; o canhão de C): nas faltas do carrinho, entre o apito e a montagem (a parada sem cobrador), a bola
//     dentro de um corpo deitado — o carrinho da pessoa ou a queda — mais de 1 cm (as cápsulas do SEGMENTOS e a cabeça; e só as
//     pernas de quem deslizou, a medida da revisão): 0 (na base, a revisão do item 34 viu 24 de 99); e nenhum evento do contato.
//  E. as travas: E1 o carrinho da IA (o plano sem `pessoa`) não derruba (o mesmo contato com o plano da pessoa derruba); E2 o
//     plano da queda nunca joga a bola nem faz falta (a perna na bola e no homem pulam a queda).
//  G. as cenas e as regras de sempre com quem caiu: G1 a cópia da cena (cena-atores) anda a queda pelo quadro da cópia até de
//     pé, sem salto (≤ 0,1 m/tick), sem gesto no chão, e o plano do mundo fica igual; G2 o `congela` do apito (partida.js
//     fimDoTempo): a pelve desenhada parada no intervalo; G3 o teleportar o põe de pé (plano e quadril zerados); G4 o levar
//     (cena-atores) desloca o plano da cópia sem salto.
//   node tools/teste-queda.mjs                  (lógica do repositório)
//   node tools/teste-queda.mjs --js <pasta>     (outra cópia da lógica; a da main antes da queda → REPROVA, com as medidas)
//   node tools/teste-queda.mjs --estados N      (os estados do canhão; padrão 8)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const JS = path.resolve(arg('--js', path.join(AQUI, '../js')));
const N_ESTADOS = Number(arg('--estados', 8));
const imp = f => import(pathToFileURL(path.join(JS, f)).href);

const linhas = [];
let falhas = 0;
const reg = (nome, medido, meta, ok) => { linhas.push([ok ? '✓' : '✗', nome, String(medido), meta]); if (!ok) falhas++; };
const info = (nome, medido, ref) => linhas.push(['·', nome, String(medido), ref]);
function fim() {
  const larg = [1, 2, 3].map(c => Math.min(70, Math.max(...linhas.map(l => String(l[c]).length))));
  console.log(linhas.map(l => `${l[0]} ${String(l[1]).padEnd(larg[0])} | ${String(l[2]).padEnd(larg[1])} | ${l[3]}`).join('\n'));
  console.log(falhas ? `\nteste-queda: REPROVOU (${falhas})` : '\nteste-queda: PASSOU');
  process.exit(falhas ? 1 : 0);
}

const K = await imp('carrinho.js');
const CFG = await imp('config.js');
const P = await imp('partida.js');
const A = await imp('anim.js');
const SIM = await imp('sim.js');
const AC = await imp('acoes.js');
const TEM = typeof K.montarQueda === 'function' && typeof K.quadroQueda === 'function' && typeof A.poseQueda === 'function';
const PASSO = CFG.PASSO, B = CFG.BOTAO;
const CC = CFG.DEFESA_HUMANO.carrinho, QD = CC.queda ?? null;
const GRAU = Math.PI / 180;
const f2 = x => (Number.isFinite(x) ? x.toFixed(2) : String(x));
const f3 = x => (Number.isFinite(x) ? x.toFixed(3) : String(x));
const porId = (w, id) => { for (const o of w.jogadores) if (o.id === id) return o; return null; };
const NJ = A.NJ, JJ = A.J, SEG = A.SEGMENTOS;
const JP = JJ.pelve * 3;
const linhaDe = o => o.posicao !== 'GOL';
const pct = (a, b) => `${a}/${b} (${b ? (100 * a / b).toFixed(1) : '–'}%)`;

// ------------------------------------------------------------------ geometria (a pose como sólido: as cápsulas do SEGMENTOS)
/** A menor distância do ponto (px, py, pz) ao segmento A → B (as juntas a3, b3 de po) menos o raio no ponto: a folga. */
function folgaSeg(po, a, b, ra, rb, px, py, pz) {
  const ax = po[a * 3], ay = po[a * 3 + 1], az = po[a * 3 + 2], dx = po[b * 3] - ax, dy = po[b * 3 + 1] - ay, dz = po[b * 3 + 2] - az;
  const l2 = dx * dx + dy * dy + dz * dz;
  const u = l2 > 1e-12 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(ax + dx * u - px, ay + dy * u - py, az + dz * u - pz) - (ra + (rb - ra) * u);
}
/** A maior entrada (m) da bola (centro p, raio rb) no corpo da pose po; `pernas`: só as cápsulas das pernas. */
const PERNAS = new Set([JJ.joelhoE, JJ.tornozeloE, JJ.pontaE, JJ.joelhoD, JJ.tornozeloD, JJ.pontaD]);
function entradaBola(po, p, rb, pernas = false) {
  let e = -Infinity;
  for (const [a, b, ra, rB] of SEG) {
    if (pernas && !PERNAS.has(b)) continue;
    e = Math.max(e, -(folgaSeg(po, a, b, ra, rB, p.x, p.y, p.z) - rb));
  }
  if (!pernas) { const c = JJ.cabeca * 3; e = Math.max(e, A.RAIO_CABECA + rb - Math.hypot(po[c] - p.x, po[c + 1] - p.y, po[c + 2] - p.z)); }
  return e;
}
/** A maior interpenetração (m) entre as cápsulas das pernas de duas poses. */
function entradaPernas(pa, pb) {
  let e = -Infinity;
  const segs = SEG.filter(s => PERNAS.has(s[1]));
  for (const [a1, b1, r1a, r1b] of segs) for (const [a2, b2, r2a, r2b] of segs) {
    // (amostrado: 6 pontos ao longo do 1º segmento contra o 2º)
    for (let k = 0; k <= 5; k++) {
      const u = k / 5;
      const px = pa[a1 * 3] + (pa[b1 * 3] - pa[a1 * 3]) * u, py = pa[a1 * 3 + 1] + (pa[b1 * 3 + 1] - pa[a1 * 3 + 1]) * u, pz = pa[a1 * 3 + 2] + (pa[b1 * 3 + 2] - pa[a1 * 3 + 2]) * u;
      e = Math.max(e, -(folgaSeg(pb, a2, b2, r2a, r2b, px, py, pz) - (r1a + (r1b - r1a) * u)));
    }
  }
  return e;
}

// ------------------------------------------------------------------ 0. estrutura
if (!TEM) reg('a queda existe (carrinho.js montarQueda/quadroQueda, anim.js poseQueda)', 'não existe nesta lógica', 'existe', false);
const m0 = P.criarPartida({ semente: 3002, minutosPorTempo: 4 });
for (let i = 0; i < 900; i++) P.passoPartida(m0, P.entradaDemoPartida(m0));
if (TEM) {
  const j = m0.jogadores.find(o => o.time === 1 && linhaDe(o) && o.id !== m0.posse);
  const a = K.montarQueda(j, m0.tick, { nx: 0.6, nz: 0.8, f: 3, de: 1 }), b = K.montarQueda(j, m0.tick, { nx: 0.6, nz: 0.8, f: 3, de: 1 });
  const antes = JSON.stringify(a);
  const qa = K.quadroCarrinho(a, 0.9, K.novoQuadroCarrinho()), qc = K.quadroCarrinho(structuredClone(a), 0.9, K.novoQuadroCarrinho());
  const salvo = j.carrinho; j.carrinho = a;
  const mw = { tick: a.tick0 + 40, bola: m0.bola };
  for (let i = 0; i < 50; i++) { A.pose(j, mw); A.alturaQuadril(j, mw); }
  j.carrinho = salvo;
  reg('0 o plano da queda: o mesmo duas vezes, structuredClone dá o mesmo quadro, o quadro e a pose não escrevem nele',
    `${JSON.stringify(a) === JSON.stringify(b) ? 'igual' : 'DIFERENTE'}; quadro ${JSON.stringify(qa) === JSON.stringify(qc) ? 'igual' : 'DIFERENTE'}; ${JSON.stringify(a) === antes ? 'intacto' : 'ESCRITO'}`,
    'igual; igual; intacto', JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(qa) === JSON.stringify(qc) && JSON.stringify(a) === antes);
  reg('0 o plano da queda no campo do chão: queda, os ticks absolutos só tick0 e fim, os do deslize neutros',
    `queda ${a.queda}, pessoa ${a.pessoa}, bola ${a.bola}, homem ${a.homem}`, 'true, false, −1, null', a.queda === true && a.pessoa === false && a.bola === -1 && a.homem === null);
}

// ------------------------------------------------------------------ a RÉGUA (A6): o salto de um tick além da pelve na pose normal
const MAOS = [JJ.maoE, JJ.maoD], CAB = [JJ.cabeca];
function saltoAlemPelve(a, b, ids) {
  const dpx = b[JP] - a[JP], dpy = b[JP + 1] - a[JP + 1], dpz = b[JP + 2] - a[JP + 2];
  let s = 0;
  for (const id of ids) { const k = id * 3; s = Math.max(s, Math.hypot(b[k] - a[k] - dpx, b[k + 1] - a[k + 1] - dpy, b[k + 2] - a[k + 2] - dpz)); }
  return s;
}
const REGUA = { mao: [], cab: [] };
{
  const mm = P.criarPartida({ semente: 3002, minutosPorTempo: 4 });
  const ant = new Map();
  for (let i = 0; i < 3600; i++) {
    P.passoPartida(mm, P.entradaDemoPartida(mm));
    if (i < 600 || mm.partida.estado !== 'jogo') { ant.clear(); continue; }
    for (const j of mm.jogadores) {
      if (!linhaDe(j)) continue;
      const po = A.pose(j, mm, new Float32Array(NJ * 3));
      const a = ant.get(j.id);
      ant.set(j.id, { po, x: j.x, z: j.z });
      if (!a || j.cab || j.carrinho || j.arremesso || Math.hypot(j.x - a.x, j.z - a.z) > 0.2 || Math.hypot(j.vx, j.vz) < 4) continue;
      REGUA.mao.push(saltoAlemPelve(a.po, po, MAOS)); REGUA.cab.push(saltoAlemPelve(a.po, po, CAB));
    }
  }
}
const p999 = l => { const s = Float64Array.from(l).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(0.999 * s.length))] : NaN; };
const REG_MAO = p999(REGUA.mao), REG_CAB = p999(REGUA.cab);
info('A6 a régua: o salto de um tick além da pelve na pose normal correndo (p99,9): mãos / cabeça', `${f3(REG_MAO)} / ${f3(REG_CAB)} m (${REGUA.mao.length} amostras)`, 'IA × IA, semente 3002, ≥ 4 m/s (o teste-carrinho A6: 0,120 / 0,114)');

// ------------------------------------------------------------------ o corpo novo (P5: as contas do teste-ossos e do teste-carrinho P3)
let EQ = null;
try {
  const ES = await imp('render/esqueleto.js');
  const CD = await imp('render/corpo-dados.js');
  const raiz = path.resolve(JS, '..');
  const ix = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/jogador/corpo.json'), 'utf8'));
  const bf = fs.readFileSync(path.join(raiz, 'assets/jogador/corpo.bin'));
  const CORPO = CD.lerCorpo(ix, bf.buffer.slice(bf.byteOffset, bf.byteOffset + bf.byteLength));
  const E = ES.criarEsqueleto(CORPO.repouso);
  const JE = Object.fromEntries(ES.JUNTAS_ESQ.map((n, i) => [n, i]));
  const partes = Object.values(CORPO.lods[0].partes).map(pt => ({ nv: pt.nv, pos: pt.pos, ossos: pt.ossos, w: Float64Array.from(pt.pesos, x => x / 255) }));
  EQ = { ES, E, JE, partes, NPR: ES.N_PRINC, D0: E.desenhoRepouso, COMPR: E.comprimentos, IA: ES.OSSOS.map(o => JE[o[0]]), IB: ES.OSSOS.map(o => (o[1] ? JE[o[1]] : -1)), S: new Float64Array(ES.NOSSOS * 12) };
} catch { EQ = null; }
const angulo = (ax, ay, az, bx, by, bz) => Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / (Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) || 1)))) / GRAU;
const angAxis = (pa, po, a, b) => angulo(pa[b * 3] - pa[a * 3], pa[b * 3 + 1] - pa[a * 3 + 1], pa[b * 3 + 2] - pa[a * 3 + 2], po[b * 3] - po[a * 3], po[b * 3 + 1] - po[a * 3 + 1], po[b * 3 + 2] - po[a * 3 + 2]);
const dobraJ = (q, a, b, c) => angulo(q[b * 3] - q[a * 3], q[b * 3 + 1] - q[a * 3 + 1], q[b * 3 + 2] - q[a * 3 + 2], q[c * 3] - q[b * 3], q[c * 3 + 1] - q[b * 3 + 1], q[c * 3 + 2] - q[b * 3 + 2]);
const RP = { peleN: 0, pele: 0, pelePior: Infinity, peleEx: '', o1: 0, o1pior: 0, o2: 0, o2n: 0, o2ex: '', o3nan: 0, o3lim: 0, o3n: 0 };
/** O corpo novo numa sequência de poses (a normal no contato, as da queda, a normal de pé no fim). */
function esqueletoSeq(poses, vels, nome, cada = 3) {
  const { ES, E, JE, partes, NPR, D0, COMPR, IA, IB, S } = EQ;
  let aS = null, aD = null;
  for (let i = 0; i < poses.length; i++) {
    E.pele(poses[i], S, 0, vels[i], 1);
    const D = E.desenho;
    if (!S.every(Number.isFinite)) RP.o3nan++;
    for (let b = 0; b < NPR; b++) {
      const o = b * 12, temEixo = IB[b] >= 0 && b !== 15 && b !== 18;
      if (temEixo) {
        RP.o3n++;
        const a = IA[b] * 3, c2 = IB[b] * 3;
        const k = Math.hypot(D[c2] - D[a], D[c2 + 1] - D[a + 1], D[c2 + 2] - D[a + 2]) / COMPR[b];
        if (k < 0.9 || k > 1.1) { RP.o3lim++; continue; }
      }
      for (const jt of temEixo ? [IA[b], IB[b]] : [IA[b]]) {
        const x = D0[jt * 3], y = D0[jt * 3 + 1], z = D0[jt * 3 + 2];
        const e = Math.hypot(S[o] * x + S[o + 1] * y + S[o + 2] * z + S[o + 3] - D[jt * 3], S[o + 4] * x + S[o + 5] * y + S[o + 6] * z + S[o + 7] - D[jt * 3 + 1],
          S[o + 8] * x + S[o + 9] * y + S[o + 10] * z + S[o + 11] - D[jt * 3 + 2]);
        if (e > RP.o1pior) RP.o1pior = e;
        if (e > 0.001) RP.o1++;
      }
    }
    RP.o2n++;
    if (aS) {
      for (let b = 0; b < NPR; b++) {
        const o = b * 12;
        let tr = 0;
        for (let c2 = 0; c2 < 3; c2++) {
          let na = 0, nb = 0, d = 0;
          for (let r = 0; r < 3; r++) { na += aS[o + r * 4 + c2] ** 2; nb += S[o + r * 4 + c2] ** 2; d += aS[o + r * 4 + c2] * S[o + r * 4 + c2]; }
          tr += d / (Math.sqrt(na * nb) || 1);
        }
        const th = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))) / GRAU;
        if (th <= 40) continue;
        const bb = IB[b] >= 0 ? b : ES.PAI[b];
        const ang = angAxis(aD, D, IA[bb], IB[bb]);
        let angPe = 0, angDobra = 0;
        if (b >= 13 && b <= 18) {
          const esq = b < 16;
          angPe = angAxis(aD, D, esq ? JE.tornozeloE : JE.tornozeloD, esq ? JE.pontaE : JE.pontaD);
          angDobra = Math.abs(dobraJ(aD, esq ? JE.quadrilE : JE.quadrilD, esq ? JE.joelhoE : JE.joelhoD, esq ? JE.tornozeloE : JE.tornozeloD)
            - dobraJ(D, esq ? JE.quadrilE : JE.quadrilD, esq ? JE.joelhoE : JE.joelhoD, esq ? JE.tornozeloE : JE.tornozeloD));
        } else if (b >= 6 && b <= 12 && b !== 9) {
          const esq = b < 9;
          angDobra = Math.abs(dobraJ(aD, esq ? JE.ombroE : JE.ombroD, esq ? JE.cotoveloE : JE.cotoveloD, esq ? JE.maoE : JE.maoD)
            - dobraJ(D, esq ? JE.ombroE : JE.ombroD, esq ? JE.cotoveloE : JE.cotoveloD, esq ? JE.maoE : JE.maoD));
        }
        if (ang < 20 && angPe < 20 && angDobra < 15) { RP.o2++; if (!RP.o2ex) RP.o2ex = `${nome} quadro ${i} osso ${ES.NOMES_OSSOS[b]} ${th.toFixed(0)}°`; }
      }
    }
    aS = Float64Array.from(S); aD = Float64Array.from(D);
    if (i > 0 && i < poses.length - 1 && i % cada === 0) {
      let mn = Infinity, osso = -1;
      for (const pt of partes) {
        const { nv, pos, ossos, w } = pt;
        for (let v = 0; v < nv; v++) {
          const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
          let oy = 0;
          for (let k = 0; k < 4; k++) {
            const wk = w[v * 4 + k];
            if (!wk) continue;
            const ib = ossos[v * 4 + k] * 12;
            oy += wk * (S[ib + 4] * x + S[ib + 5] * y + S[ib + 6] * z + S[ib + 7]);
          }
          if (oy < mn) { mn = oy; osso = ossos[v * 4]; }
        }
      }
      RP.peleN++;
      if (mn < RP.pelePior) { RP.pelePior = mn; RP.peleEx = `${nome} quadro ${i} (osso ${ES.NOMES_OSSOS[osso]})`; }
      if (mn < -0.01) RP.pele++;
    }
  }
}

// ------------------------------------------------------------------ A e P: quedas montadas em estados de uma partida de verdade
const RA = {
  n: 0, chao: [], fora: [], a1chao: 0, a1fora: 0, a2pos: 0, a2vel: 0, a2yaw: 0, a2piorPos: 0, a2piorAc: 0, a2piorYaw: 0,
  a3n: 0, a3frente: 0, a3ex: '', a3costasN: 0, a3costas: 0,
  a4apoioCedo: 0, a4plant: 0, a4piorPlant: 0, a4ar: 0, a4piorAr: 0, a5: 0, a5ex: '',
  a6ini: 0, a6piorIni: 0, a6fim: 0, a6piorFim: 0, a6mao: 0, a6cab: 0, a6ex: '',
  interrompidas: 0, a4ex: '', p1: 0, p1pior: 0, p2: 0, p2pior: 0, p2n: 0, p3: 0, p3pior: Infinity, p3ex: '', p4: 0, p4pior: 0, p6: 0, p6pior: 0, p6n: 0, costas: 0,
};
const fr = Math.fround;
const LC = CFG.JOGADOR.coxa, LK = CFG.JOGADOR.canela;
/** A queda de j montada no mundo w (o fim do passo: o corpo do tick), andada pela partida até o fim; mede A e P. */
function medirQueda(w0, idV, nx, nz, f, nome, comCorpo) {
  const w = SIM.copiarMundo(w0), j = porId(w, idV);
  if (w.posse === j.id) { if (j.cond) { j.cond.toque = null; j.cond.busca = false; } w.posse = null; }
  // (como o defesa.js derrubar: a pose normal do tick no plano)
  const c = K.montarQueda(j, w.tick, { nx, nz, f, de: -1, pose0: A.pose(j, w, new Float32Array(NJ * 3)) });
  j.carrinho = c; j.cond && (j.cond.toque = null); j.recebe = null; j.pedido = null; j.carga = null;
  RA.n++;
  if (c.costas) RA.costas++;
  const v0 = Math.hypot(c.vx0, c.vz0);
  const poses = [A.pose(j, w, new Float32Array(NJ * 3))], vels = [v0];
  // (o normal no contato: o tick0, antes do plano valer na pose)
  let ant = { x: j.x, z: j.z, vx: j.vx, vz: j.vz, rumo: j.rumo }, tChao = -1, pesAnt = null, pesFim = null, poFim = null;
  const hL = c.costas ? QD.hCostas : QD.hFrente;
  const q = K.novoQuadroCarrinho();
  for (let n = 0; n < 400 && j.carrinho; n++) {
    P.passoPartida(w, P.entradaDemoPartida(w));
    // o plano saiu: no tick `fim` (o começo do passo) ou antes (o teleporte de uma montagem: interrompida, fora de A5/A6 no fim)
    if (!j.carrinho) { if (w.tick - 1 === c.fim) poFim = A.pose(j, w, new Float32Array(NJ * 3)); break; }
    if (w.tick === c.fim) pesFim = [j.pes[0].apoio, j.pes[1].apoio, j.vx, j.vz];
    const t = (w.tick - c.tick0) * PASSO;
    K.quadroCarrinho(c, t, q);
    const po = A.pose(j, w, new Float32Array(NJ * 3));
    poses.push(po); vels.push(Math.hypot(j.vx, j.vz));
    // A2: o centro, a velocidade, o rumo
    const v = Math.hypot(ant.vx, ant.vz);
    const dp = Math.hypot(j.x - ant.x, j.z - ant.z);
    if (dp > (Math.max(v, Math.hypot(j.vx, j.vz)) + 0.2) * PASSO) { RA.a2pos++; }
    RA.a2piorPos = Math.max(RA.a2piorPos, dp / PASSO - Math.max(v, Math.hypot(j.vx, j.vz)));
    const ac = Math.hypot(j.vx - ant.vx, j.vz - ant.vz) / PASSO;
    RA.a2piorAc = Math.max(RA.a2piorAc, ac); if (ac > 15) RA.a2vel++;
    let dy = Math.abs(j.rumo - ant.rumo) % (2 * Math.PI); if (dy > Math.PI) dy = 2 * Math.PI - dy;
    RA.a2piorYaw = Math.max(RA.a2piorYaw, dy / GRAU); if (dy > 20 * GRAU) RA.a2yaw++;
    // A1: a pelve no chão
    if (tChao < 0 && po[JP + 1] <= hL + 0.01) tChao = t;
    // A4: os pés (o apoio da simulação, j.pes; o tornozelo desenhado)
    for (let p = 0; p < 2; p++) {
      const pe = j.pes[p], T = q.to[p];
      if (pe.apoio && q.fase !== 4) RA.a4apoioCedo++;
      if (pesAnt) {
        const vpe = Math.hypot(po[(p ? JJ.tornozeloD : JJ.tornozeloE) * 3] - pesAnt[p].x, po[(p ? JJ.tornozeloD : JJ.tornozeloE) * 3 + 2] - pesAnt[p].z) / PASSO;
        if (pe.apoio && pesAnt[p].apoio) { RA.a4piorPlant = Math.max(RA.a4piorPlant, vpe); if (vpe > 0.05) RA.a4plant++; }
        else { const lim = 2.5 * Math.max(Math.hypot(j.vx, j.vz), Math.hypot(ant.vx, ant.vz)) + 3; if (vpe - lim > RA.a4piorAr) { RA.a4piorAr = vpe - lim; RA.a4ex = `${nome} fase ${q.fase} t ${f2(t)}`; } if (vpe > lim) RA.a4ar++; }
      }
      void T;
    }
    pesAnt = [0, 1].map(p => ({ x: po[(p ? JJ.tornozeloD : JJ.tornozeloE) * 3], z: po[(p ? JJ.tornozeloD : JJ.tornozeloE) * 3 + 2], apoio: j.pes[p].apoio }));
    // P1: os ossos da perna; P2: as pernas da pose = as do quadro; P3: o fundo das cápsulas; P4: a cabeça deitada; P6: os antebraços
    if (K.carrinhoAtivo(j, w.tick)) {
      for (const [qa, ja, jb, L] of [['qd', JJ.quadrilE, JJ.joelhoE, LC], ['jo', JJ.joelhoE, JJ.tornozeloE, LK], ['qd', JJ.quadrilD, JJ.joelhoD, LC], ['jo', JJ.joelhoD, JJ.tornozeloD, LK]]) {
        void qa;
        const d = Math.hypot(po[jb * 3] - po[ja * 3], po[jb * 3 + 1] - po[ja * 3 + 1], po[jb * 3 + 2] - po[ja * 3 + 2]) - L;
        RA.p1pior = Math.max(RA.p1pior, Math.abs(d)); if (Math.abs(d) > 0.001) RA.p1++;
      }
      RA.p2n++;
      for (let p = 0; p < 2; p++) {
        for (const [chave, jt] of [['qd', p ? JJ.quadrilD : JJ.quadrilE], ['jo', p ? JJ.joelhoD : JJ.joelhoE], ['to', p ? JJ.tornozeloD : JJ.tornozeloE], ['po', p ? JJ.pontaD : JJ.pontaE]]) {
          const Q = q[chave][p];
          const e = Math.max(Math.abs(po[jt * 3] - fr(Q.x)), Math.abs(po[jt * 3 + 1] - fr(Q.y)), Math.abs(po[jt * 3 + 2] - fr(Q.z)));
          RA.p2pior = Math.max(RA.p2pior, e); if (e > 0) RA.p2++;
        }
      }
      let fundo = Infinity, onde = '';
      for (const [a, b, ra, rb] of SEG) {
        const y = Math.min(po[a * 3 + 1] - ra, po[b * 3 + 1] - rb);
        if (y < fundo) { fundo = y; onde = `${A.JUNTAS[a]}–${A.JUNTAS[b]}`; }
      }
      const yc = po[JJ.cabeca * 3 + 1] - A.RAIO_CABECA;
      if (yc < fundo) { fundo = yc; onde = 'cabeça'; }
      if (fundo < RA.p3pior) { RA.p3pior = fundo; RA.p3ex = `${nome} fase ${q.fase} ${onde}`; }
      if (fundo < -0.01) RA.p3++;
      if (q.w > 0.5) {
        const pe = JJ.peito * 3, pc = JJ.pescoco * 3, ca = JJ.cabeca * 3;
        const ang = angulo(po[pc] - po[pe], po[pc + 1] - po[pe + 1], po[pc + 2] - po[pe + 2], po[ca] - po[pc], po[ca + 1] - po[pc + 1], po[ca + 2] - po[pc + 2]);
        RA.p4pior = Math.max(RA.p4pior, ang); if (ang > 17) RA.p4++;
      }
      if (q.fase === 2 || q.fase === 3) {
        RA.p6n++;
        const cot = Math.max(po[JJ.cotoveloE * 3 + 1], po[JJ.cotoveloD * 3 + 1]);
        RA.p6pior = Math.max(RA.p6pior, cot); if (cot > 0.08) RA.p6++;
      }
    }
    ant = { x: j.x, z: j.z, vx: j.vx, vz: j.vz, rumo: j.rumo };
  }
  const tFora = (c.fim - c.tick0) * PASSO;
  RA.chao.push(tChao); RA.fora.push(tFora);
  if (!(tChao >= 0.5 && tChao <= 0.7)) RA.a1chao++;
  if (!(tFora >= 2.0 && tFora <= 3.2)) RA.a1fora++;
  // A3: a direção (o ponto de parada × o embalo)
  if (v0 >= 3 && f < v0) {
    RA.a3n++;
    const qs = K.quadroCarrinho(c, c.tS, K.novoQuadroCarrinho());
    const ok = !c.costas && (qs.x - c.x0) * c.vx0 + (qs.z - c.z0) * c.vz0 > 0;
    if (ok) RA.a3frente++; else RA.a3ex ||= `${nome} v0 ${f2(v0)} f ${f} costas ${c.costas}`;
  }
  // A5: no tick `fim` (o último com o plano): os pés plantados, v = 0, a pelve; a queda interrompida (o teleporte da montagem) fica
  // fora do fim
  if (!poFim) { RA.interrompidas++; return; }
  const okFim = !!pesFim && pesFim[0] && pesFim[1] && pesFim[2] === 0 && pesFim[3] === 0 && Math.abs(poses[poses.length - 1][JP + 1] - CC.hPe) <= 0.03;
  if (!okFim) { RA.a5++; RA.a5ex ||= `${nome}: pés ${pesFim}, pelve ${f3(poses[poses.length - 1][JP + 1])}`; }
  // A6: a pelve no começo e no fim; as mãos e a cabeça nos dois saltos
  const s0 = Math.hypot(poses[1][JP] - poses[0][JP] - (poses[1][JP] - poses[0][JP]), poses[1][JP + 1] - poses[0][JP + 1], 0);
  const ini = Math.abs(poses[1][JP + 1] - poses[0][JP + 1]) + Math.max(0, Math.hypot(poses[1][JP] - poses[0][JP], poses[1][JP + 2] - poses[0][JP + 2]) - (v0 + 0.2) * PASSO);
  void s0;
  RA.a6piorIni = Math.max(RA.a6piorIni, ini); if (ini > 0.05) RA.a6ini++;
  const ult = poses[poses.length - 1];
  const fimP = Math.abs(poFim[JP + 1] - ult[JP + 1]) + Math.max(0, Math.hypot(poFim[JP] - ult[JP], poFim[JP + 2] - ult[JP + 2]) - 0.2 * PASSO);
  RA.a6piorFim = Math.max(RA.a6piorFim, fimP); if (fimP > 0.05) RA.a6fim++;
  const sm0 = saltoAlemPelve(poses[0], poses[1], MAOS), sm1 = saltoAlemPelve(ult, poFim, MAOS);
  const sc = Math.max(saltoAlemPelve(poses[0], poses[1], CAB), saltoAlemPelve(ult, poFim, CAB));
  if (Math.max(sm0, sm1) > RA.a6mao) { RA.a6mao = Math.max(sm0, sm1); RA.a6ex = `${nome} ${sm0 > sm1 ? 'no começo' : 'no fim'}`; }
  RA.a6cab = Math.max(RA.a6cab, sc);
  if (comCorpo && EQ) { poses.push(poFim); vels.push(0); esqueletoSeq(poses, vels, nome); }
}
if (TEM) {
  // estados: a cada 45 ticks da partida 3002 (em jogo), um jogador de linha de cada time; o contato por trás, de lado e de
  // frente pela direção do embalo, a força 1,2 / 3 / 5,5 m/s
  const mm = P.criarPartida({ semente: 3002, minutosPorTempo: 4 });
  let n = 0, k = 0;
  for (let i = 0; i < 2 * 4 * 3600 && n < 26; i++) {
    P.passoPartida(mm, P.entradaDemoPartida(mm));
    if (i < 600 || i % 45 || mm.partida.estado !== 'jogo' || (mm.parada && !mm.parada.rolou) || mm.golTick != null) continue;
    n++;
    for (const t of [0, 1]) {
      const js = mm.jogadores.filter(o => o.time === t && linhaDe(o) && !o.carrinho && !(o.cab && o.cab.saiu));
      const j = js[(n * 7 + t * 3) % js.length];
      const v = Math.hypot(j.vx, j.vz), ux = v > 0.3 ? j.vx / v : Math.cos(j.rumo), uz = v > 0.3 ? j.vz / v : Math.sin(j.rumo);
      for (const [lado, ang] of [['tras', 0], ['lado', Math.PI / 2], ['frente', Math.PI]]) {
        // n: de quem desliza para quem sofre — por trás, a normal vai no sentido do embalo
        const nx = Math.cos(ang) * ux - Math.sin(ang) * uz, nz = Math.sin(ang) * ux + Math.cos(ang) * uz;
        const f = [1.2, 3, 5.5][k++ % 3];
        medirQueda(mm, j.id, nx, nz, f, `3002 tick ${mm.tick} j${j.id} (${lado}, v ${f2(v)}, f ${f})`, (k % 2) === 0);
      }
    }
  }
  // o parado empurrado por trás (de costas) e o parado empurrado de frente (de bruços)
  {
    const w = SIM.copiarMundo(mm), j = w.jogadores.find(o => o.time === 0 && linhaDe(o) && !o.carrinho);
    j.vx = 0; j.vz = 0;
    const fx = Math.cos(j.rumo), fz = Math.sin(j.rumo);
    const tras = K.montarQueda(j, w.tick, { nx: fx, nz: fz, f: 4, de: -1 }), frente = K.montarQueda(j, w.tick, { nx: -fx, nz: -fz, f: 4, de: -1 });
    RA.a3costasN = 2; RA.a3costas = (tras.costas ? 1 : 0) + (frente.costas ? 0 : 1);
  }
  const mn = l => Math.min(...l), mx = l => Math.max(...l);
  info('A quedas montadas (estados da partida 3002; trás / lado / frente; f 1,2 / 3 / 5,5 m/s)', `${RA.n} (de costas ${RA.costas}; interrompidas por um teleporte ${RA.interrompidas})`, '—');
  reg('A1 a pelve no chão (≤ a deitada + 1 cm) em 0,5–0,7 s do contato (Hsiao & Robinovitch 1998: ~0,7 s de pé)', `${RA.a1chao} fora (${f2(mn(RA.chao))}–${f2(mx(RA.chao))} s)`, '0', RA.a1chao === 0);
  reg('A1 de pé em 2,0–3,2 s do contato (o carrinho errado: 2,2 s)', `${RA.a1fora} fora (${f2(mn(RA.fora))}–${f2(mx(RA.fora))} s)`, '0', RA.a1fora === 0);
  reg('A2 o centro ≤ (v + 0,2)·PASSO por tick', `${RA.a2pos} (pior +${f2(RA.a2piorPos)} m/s)`, '0', RA.a2pos === 0);
  reg('A2 a velocidade muda ≤ 15 m/s² por tick', `${RA.a2vel} (pior ${f2(RA.a2piorAc)} m/s²)`, '0', RA.a2vel === 0);
  reg('A2 o rumo ≤ 20°/tick', `${RA.a2yaw} (pior ${f2(RA.a2piorYaw)}°)`, '0', RA.a2yaw === 0);
  reg('A3 o tropeço com o embalo ≥ 3 m/s e o empurrão menor: de bruços e para a frente do embalo (Smeesters et al. 2001)', `${pct(RA.a3frente, RA.a3n)}${RA.a3ex ? `; ex.: ${RA.a3ex}` : ''}`, 'todos (≥ 20)', RA.a3n >= 20 && RA.a3frente === RA.a3n);
  reg('A3 parado: empurrado por trás cai de costas; de frente, de bruços', `${RA.a3costas}/${RA.a3costasN}`, '2/2', RA.a3costas === 2);
  reg('A4 nenhum pé apoiado da queda ao fim do chão', RA.a4apoioCedo, '0', RA.a4apoioCedo === 0);
  reg('A4 o pé plantado no levantar ≤ 0,05 m/s', `${RA.a4plant} (pior ${f3(RA.a4piorPlant)} m/s)`, '0', RA.a4plant === 0);
  reg('A4 o pé no ar ≤ 2,5·v + 3 m/s', `${RA.a4ar} (pior ${f2(RA.a4piorAr)} m/s além: ${RA.a4ex})`, '0', RA.a4ar === 0);
  reg('A5 no fim: os dois pés plantados, sem plano, a pelve 0,92 ± 0,03', `${RA.a5}${RA.a5ex ? `; ex.: ${RA.a5ex}` : ''}`, '0', RA.a5 === 0);
  reg('A6 a pelve no começo (pose normal → 1º quadro) ≤ 0,05 m além do centro', `${RA.a6ini} (pior ${f3(RA.a6piorIni)} m)`, '0', RA.a6ini === 0);
  reg('A6 a pelve no fim (último quadro → pose normal de pé) ≤ 0,05 m', `${RA.a6fim} (pior ${f3(RA.a6piorFim)} m)`, '0', RA.a6fim === 0);
  reg('A6 as mãos e a cabeça além da pelve no começo e no fim ≤ a régua', `mãos ${f3(RA.a6mao)} (${RA.a6ex}), cabeça ${f3(RA.a6cab)} m`, `≤ ${f3(REG_MAO)} / ${f3(REG_CAB)}`, RA.a6mao <= REG_MAO && RA.a6cab <= REG_CAB);
  reg('P1 os ossos da perna no comprimento exato (± 1 mm)', `${RA.p1} (pior ${(RA.p1pior * 1000).toFixed(2)} mm)`, '0', RA.p1 === 0);
  reg('P2 as juntas das pernas da pose = as do quadro (Float32)', `${RA.p2} em ${RA.p2n} quadros (pior ${RA.p2pior.toExponential(1)} m)`, '0', RA.p2 === 0 && RA.p2n > 0);
  reg('P3 o fundo das cápsulas do manequim e da cabeça ≥ −1 cm', `${RA.p3} (pior ${f3(RA.p3pior)} m: ${RA.p3ex})`, '0', RA.p3 === 0);
  reg('P4 deitado, a cabeça ≤ 17° da linha peito → pescoço (o portão da postura do corpo novo)', `${RA.p4} (pior ${f2(RA.p4pior)}°)`, '0', RA.p4 === 0);
  reg('P6 deitado, os antebraços no chão: o cotovelo ≤ 0,08 m', `${RA.p6} de ${RA.p6n} quadros (pior ${f3(RA.p6pior)} m)`, '0', RA.p6 === 0 && RA.p6n > 0);
  if (EQ) {
    reg('P5 o vértice mais baixo da pele do corpo novo (LOD0) ≥ −1 cm', `${RA.pele ?? RP.pele} de ${RP.peleN} quadros (pior ${f3(RP.pelePior)} m: ${RP.peleEx})`, '0', RP.pele === 0 && RP.peleN > 0);
    reg('P5 O1 juntas do esqueleto ≤ 1 mm', `${RP.o1} (pior ${(RP.o1pior * 1000).toFixed(3)} mm)`, '0', RP.o1 === 0);
    reg('P5 O2 saltos (> 40° com o eixo < 20°)', `${RP.o2} em ${RP.o2n} quadros (${(100 * RP.o2 / Math.max(1, RP.o2n)).toFixed(4)}%)${RP.o2ex ? `; ex.: ${RP.o2ex}` : ''}`, '≤ 0,03%', RP.o2 <= 0.0003 * RP.o2n);
    reg('P5 O3 NaN e escala no limite [0,9; 1,1]', `NaN ${RP.o3nan}; limite ${(100 * RP.o3lim / Math.max(1, RP.o3n)).toFixed(3)}%`, '0; ≤ 0,5%', RP.o3nan === 0 && RP.o3lim <= 0.005 * RP.o3n);
  } else info('P5 o corpo novo', 'sem os arquivos do corpo', '—');
}

// ------------------------------------------------------------------ C, M e E: o canhão do teste-carrinho C
const RC = {
  carr: 0, cont: 0, contForte: 0, contFalta: 0, quedas: 0, quedaCerta: 0, quedaErrada: 0, semQueda: 0, ex: '',
  c2posse: 0, c2passe: 0, c2ctrl: 0, ticksQueda: 0,
  pernasN: 0, pernasPior: -Infinity, pernasTicks: 0, foraLance: [], costas: 0,
  faltas: 0, mortaCorpo: 0, mortaPernas: 0, mortaPior: -Infinity, mortaPernasPior: -Infinity, mortaEv: 0, mortaTicks: 0, mortaN: 0, mortaEx: '',
  e1n: 0, e1quedas: 0,
};
const RB = CFG.BOLA.raio;
function estadosCanhao() {
  const out = [];
  for (let k = 0; k < N_ESTADOS; k++) {
    const mm = P.criarPartida({ semente: 3001 + k, minutosPorTempo: 4 });
    for (let i = 0; i < 1600 + 600 * (k % 4); i++) P.passoPartida(mm, P.entradaDemoPartida(mm));
    for (let i = 0; i < 4000; i++) {
      P.passoPartida(mm, P.entradaDemoPartida(mm));
      const d = mm.posse != null ? porId(mm, mm.posse) : null;
      if (mm.partida.estado === 'jogo' && !(mm.parada && !mm.parada.rolou) && mm.golTick == null && d && d.time === 1 && linhaDe(d) && mm.naMao == null && !mm.voo) { out.push(SIM.copiarMundo(mm)); break; }
    }
  }
  return out;
}
const ESTADOS = estadosCanhao();
const _po = new Float32Array(NJ * 3), _po2 = new Float32Array(NJ * 3);
for (const base of ESTADOS) {
  for (const dist of [2, 3, 4, 5.5]) for (const [lado, ang] of [['frente', 0], ['lado', Math.PI / 2], ['tras', Math.PI]]) for (const v of [3, 5, 6.5]) {
    for (const iaPlano of [false, true]) {
      if (iaPlano && !(dist === 3 && v === 5)) continue; // (E1: um subconjunto com o plano do carrinho sem `pessoa`)
      const w = SIM.copiarMundo(base), d = porId(w, w.posse);
      const j = w.jogadores.filter(o => o.time === 0 && linhaDe(o)).sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0];
      const vd = Math.hypot(d.vx, d.vz), ux = vd > 0.3 ? d.vx / vd : Math.cos(d.rumo), uz = vd > 0.3 ? d.vz / vd : Math.sin(d.rumo);
      const cx = Math.cos(ang) * ux - Math.sin(ang) * uz, cz = Math.sin(ang) * ux + Math.cos(ang) * uz;
      const x = w.bola.p.x + cx * dist, z = w.bola.p.z + cz * dist;
      P.teleportar(j, x, z, Math.atan2(w.bola.p.z - z, w.bola.p.x - x));
      const dl = Math.hypot(w.bola.p.x - x, w.bola.p.z - z);
      j.vx = (w.bola.p.x - x) / dl * v; j.vz = (w.bola.p.z - z) / dl * v;
      AC.assumirControle(w, 0, j);
      const e = (b = 0) => ({ x: w.bola.p.x - j.x, z: w.bola.p.z - j.z, botoes: b });
      P.passoPartida(w, e(B.CARRINHO));
      if (!j.carrinho) continue;
      if (iaPlano) { j.carrinho.pessoa = false; RC.e1n++; }
      else RC.carr++;
      let vit = null, tContato = -1, faltaTick = -1, montou = false, pernasMax = -Infinity, pernasTicks = 0, mortaMax = -Infinity, mortaPernas = -Infinity, ev = 0;
      const plano = j.carrinho;
      for (let n = 0; n < 420; n++) {
        const tinhaHomem = !!plano.homem;
        P.passoPartida(w, e());
        // o 1º contato com o homem neste passo
        if (!tinhaHomem && plano.homem) {
          const h = plano.homem, o = porId(w, h.id);
          tContato = w.tick;
          const deveria = !!o && linhaDe(o) && !(o.carrinho && !o.carrinho.queda && o.carrinho !== plano) && (h.falta || h.f >= (QD?.fMin ?? 1));
          const caiu = w.eventos.some(ev2 => ev2.tipo === 'queda' && ev2.id === h.id);
          if (iaPlano) { if (caiu) RC.e1quedas++; }
          else {
            RC.cont++;
            if (h.falta) RC.contFalta++; else if (h.f >= (QD?.fMin ?? 1)) RC.contForte++;
            if (caiu) { RC.quedas++; vit = o; if (deveria) RC.quedaCerta++; else { RC.quedaErrada++; RC.ex ||= `caiu sem dever: f ${f2(h.f)}`; } }
            else if (deveria && o && !o.carrinho) { RC.semQueda++; RC.ex ||= `não caiu: f ${f2(h.f)} falta ${h.falta} ${o.posicao}`; }
            if (vit && vit.carrinho && vit.carrinho.costas) RC.costas++;
            if (vit && vit.carrinho) RC.foraLance.push((vit.carrinho.fim - vit.carrinho.tick0) * PASSO);
          }
          if (o && !iaPlano) RC.pernasN++;
          if (o) vit = vit ?? (iaPlano ? null : o);
        }
        if (iaPlano) { if (tContato >= 0 && w.tick - tContato > 40) break; continue; }
        // C3: as pernas de quem sofreu × as de quem deslizou nos 0,6 s depois do contato
        const vo = tContato >= 0 ? porId(w, plano.homem.id) : null;
        if (vo && w.tick - tContato <= 36 && j.carrinho === plano) {
          A.pose(vo, w, _po); A.pose(j, w, _po2);
          const pe = entradaPernas(_po, _po2);
          pernasMax = Math.max(pernasMax, pe); if (pe > 0.02) pernasTicks++;
        }
        // C2: quem caiu não tem a bola, não recebe passe nem o controle
        if (vit && vit.carrinho && vit.carrinho.queda) {
          RC.ticksQueda++;
          if (w.posse === vit.id) RC.c2posse++;
          if (w.voo && w.voo.para === vit.id && w.voo.tick0 > vit.carrinho.tick0) RC.c2passe++;
          if (w.controlado[vit.time] === vit.id && w.humanos.includes(vit.time)) RC.c2ctrl++;
        }
        // M: a falta do carrinho (o apito) e a bola morta até a montagem
        for (const ev2 of w.eventos) if (ev2.tipo === 'dividida' && ev2.carrinho && ev2.motivo === 'falta' && ev2.id === j.id && faltaTick < 0) faltaTick = w.tick;
        const pr = w.parada;
        if (faltaTick >= 0 && !montou && pr && !pr.rolou) {
          if (pr.cobrador != null) montou = true;
          else {
            RC.mortaTicks++;
            for (const o of w.jogadores) {
              if (!o.carrinho || !K.carrinhoAtivo(o, w.tick)) continue;
              A.pose(o, w, _po);
              if (_po[JP + 1] >= CC.pelveDeitado) continue;
              const eb = entradaBola(_po, w.bola.p, RB);
              mortaMax = Math.max(mortaMax, eb);
              if (o === j) mortaPernas = Math.max(mortaPernas, entradaBola(_po, w.bola.p, RB, true));
            }
            for (const ev2 of w.eventos) if ((ev2.carrinho === true || ev2.tipo === 'bateuCorpo') && w.tick > faltaTick) ev++;
          }
        }
        if ((montou || (faltaTick < 0 && w.tick - (tContato >= 0 ? tContato : w.tick) > 240)) && !(vit && vit.carrinho)) break;
        if (n > 240 && !(vit && vit.carrinho) && faltaTick < 0) break;
      }
      if (iaPlano) continue;
      if (pernasMax > -Infinity) { RC.pernasPior = Math.max(RC.pernasPior, pernasMax); RC.pernasTicks += pernasTicks; }
      if (faltaTick >= 0) {
        RC.faltas++;
        if (mortaMax > 0.01) { RC.mortaCorpo++; RC.mortaEx ||= `estado ${ESTADOS.indexOf(base)} ${dist} m ${lado} ${v} m/s: ${f3(mortaMax)} m`; }
        if (mortaPernas > 0.01) RC.mortaPernas++;
        RC.mortaPior = Math.max(RC.mortaPior, mortaMax); RC.mortaPernasPior = Math.max(RC.mortaPernasPior, mortaPernas);
        RC.mortaEv += ev;
      }
    }
  }
}
info('C o canhão (estados do meio da partida × 36; o time 0 desliza no condutor do time 1)', `${ESTADOS.length} estados, ${RC.carr} carrinhos, ${RC.cont} contatos no homem (${RC.contFalta} com falta, ${RC.contForte} sem falta com f ≥ fMin)`, '—');
if (TEM) {
  reg('C1 o contato da perna da pessoa com falta ou com força ≥ fMin num jogador de linha derruba; abaixo sem falta, não', `quedas ${RC.quedas}: certas ${RC.quedaCerta}, sem dever ${RC.quedaErrada}; não caiu devendo ${RC.semQueda}${RC.ex ? `; ex.: ${RC.ex}` : ''}`,
    '≥ 20 quedas; 0; 0', RC.quedas >= 20 && RC.quedaErrada === 0 && RC.semQueda === 0);
  reg('C2 quem caiu não tem a bola, não recebe passe nem o controle até ficar de pé', `posse ${RC.c2posse}, passe ${RC.c2passe}, controle ${RC.c2ctrl} em ${RC.ticksQueda} ticks de queda`, '0, 0, 0', RC.c2posse === 0 && RC.c2passe === 0 && RC.c2ctrl === 0 && RC.ticksQueda > 0);
  const fl = RC.foraLance;
  info('C4 fora do lance (do contato a de pé) e de costas', fl.length ? `${f2(Math.min(...fl))}–${f2(Math.max(...fl))} s (média ${f2(fl.reduce((a, b) => a + b, 0) / fl.length)}); de costas ${pct(RC.costas, RC.quedas)}` : '—', 'o carrinho errado: 2,2 s');
}
info('C3 as pernas de quem sofreu × as de quem deslizou nos 0,6 s depois do contato: a maior entrada, os ticks com > 2 cm', `${f3(RC.pernasPior)} m; ${RC.pernasTicks} ticks em ${RC.pernasN} contatos (${(RC.pernasTicks / Math.max(1, RC.pernasN)).toFixed(1)} por contato)`, 'antes → depois no PR');
reg('M a bola morta (do apito à montagem) dentro de um corpo deitado > 1 cm, nas faltas do carrinho', `${pct(RC.mortaCorpo, RC.faltas)} (pior ${f3(RC.mortaPior)} m; ${RC.mortaTicks} ticks de bola morta)${RC.mortaEx ? `; ex.: ${RC.mortaEx}` : ''}`, '0 (≥ 20 faltas)', RC.faltas >= 20 && RC.mortaCorpo === 0);
info('M · só as pernas de quem deslizou (a medida da revisão do item 34: 24 de 99)', `${pct(RC.mortaPernas, RC.faltas)} (pior ${f3(RC.mortaPernasPior)} m)`, '0');
reg('M nenhum evento de jogo do contato com a bola morta (bateuCorpo, do carrinho) até a montagem', RC.mortaEv, '0', RC.mortaEv === 0);
if (TEM) reg('E1 o carrinho da IA (o plano sem `pessoa`) não derruba', `${RC.e1quedas} quedas em ${RC.e1n} carrinhos`, '0 (≥ 20 carrinhos)', RC.e1n >= 20 && RC.e1quedas === 0);

// ------------------------------------------------------------------ G: as cenas e as regras de sempre com quem caiu
let CA = null, CM = null;
try { CA = await imp('cena-atores.js'); CM = await imp('comemoracao.js'); } catch { CA = null; }
if (TEM && CA) {
  /** Um mundo com um jogador do time 1 caindo (o plano montado agora) e n passos andados. */
  const caindo = n => {
    const w = SIM.copiarMundo(ESTADOS[0]);
    const j = w.jogadores.find(o => o.time === 1 && linhaDe(o) && o.id !== w.posse);
    j.carrinho = K.montarQueda(j, w.tick, { nx: -Math.cos(j.rumo), nz: -Math.sin(j.rumo), f: 2, de: -1 });
    for (let i = 0; i < n; i++) P.passoPartida(w, P.entradaDemoPartida(w));
    return { w, j };
  };
  // G1: a cópia no meio da queda (cena-atores, todos parados, braços para o céu o tempo todo): o quadro da cópia até de pé
  {
    const st = caindo(20);
    const antes = structuredClone(st.j.carrinho);
    const c = CA.criarBase(st.w);
    for (const o of st.w.jogadores) CA.adicionarJogador(c, o, 'resto');
    for (const a of c.atores) CA.poseInicial(c, a);
    const a = c.porId.get(st.j.id);
    const ant = Float32Array.from(a.atu);
    let salto = 0, fora = 0, gesto = 0, noChao = 0, pelveFim = 0, cx = a.j.x, cz = a.j.z;
    const q = K.novoQuadroCarrinho(), puro = new Float32Array(NJ * 3);
    for (let k = 0; k < 260; k++) {
      CA.passoAtores(c, (cc, aa) => CA.parar(cc, aa), (cc, aa) => CA.gCeu(aa.atu, aa.j.rumo, 1));
      const o = a.atu, jj = a.j;
      salto = Math.max(salto, Math.hypot(o[JP] - ant[JP] - (jj.x - cx), o[JP + 1] - ant[JP + 1], o[JP + 2] - ant[JP + 2] - (jj.z - cz)));
      ant.set(o); cx = jj.x; cz = jj.z;
      if (a.noCarrinho) {
        noChao++;
        K.quadroCarrinho(jj.carrinho, K.tempoCarrinho(jj.carrinho, c.mF.tick), q);
        fora = Math.max(fora, Math.hypot(o[JP] - q.x, o[JP + 1] - q.h, o[JP + 2] - q.z));
        A.pose(jj, c.mF, puro);
        for (let i = 0; i < o.length; i++) gesto = Math.max(gesto, Math.abs(o[i] - puro[i]));
      }
      pelveFim = o[JP + 1];
    }
    const igual = JSON.stringify(st.j.carrinho) === JSON.stringify(antes);
    reg('G1 a cópia da cena no meio da queda: o quadro da cópia até de pé, sem salto nem gesto no chão; o plano do mundo igual',
      `${noChao} ticks no chão, fora do quadro ${fora.toExponential(1)} m, salto ${f3(salto)} m/tick, gesto no chão ${gesto.toExponential(1)}, pelve no fim ${f2(pelveFim)}; mundo ${igual ? 'igual' : 'MUDOU'}`,
      '≥ 30; ≤ 1e-4; ≤ 0,1; ≤ 1e-6; ≥ 0,85; igual', noChao >= 30 && fora <= 1e-4 && salto <= 0.1 && gesto <= 1e-6 && pelveFim >= 0.85 && igual);
  }
  // G2: o `congela` do apito (partida.js fimDoTempo grava no plano): a pelve desenhada parada
  {
    const st = caindo(15);
    st.j.carrinho.congela = st.w.tick;
    const p0 = A.pose(st.j, st.w, new Float32Array(NJ * 3));
    let mx = 0;
    for (let i = 1; i <= 60; i++) { st.w.tick++; const p = A.pose(st.j, st.w, new Float32Array(NJ * 3)); mx = Math.max(mx, Math.hypot(p[JP] - p0[JP], p[JP + 1] - p0[JP + 1], p[JP + 2] - p0[JP + 2])); }
    reg('G2 o congela do apito: a pelve desenhada parada (1 s do relógio)', `${f3(mx)} m`, '≤ 0,001 m', mx <= 0.001);
  }
  // G3: o teleportar põe de pé (plano e quadril zerados) e a montagem não deixa ninguém caído em cima da bola parada
  {
    const st = caindo(15);
    P.teleportar(st.j, st.j.x + 3, st.j.z, st.j.rumo);
    const okTp = !st.j.carrinho && st.j.quadril == null;
    P.passoPartida(st.w, P.entradaDemoPartida(st.w));
    reg('G3 o teleportar põe de pé (o plano e o quadril zerados; de pé no passo seguinte)', `plano ${st.j.carrinho ? 'FICOU' : 'zerado'}, quadril ${f2(st.j.quadril)}`, 'zerado; ≥ 0,85', okTp && st.j.quadril >= 0.85);
  }
  // G4: o levar (cena-atores) desloca o plano da cópia junto: sem salto
  {
    const st = caindo(20);
    const c = CA.criarBase(st.w);
    for (const o of st.w.jogadores) CA.adicionarJogador(c, o, 'resto');
    for (const a of c.atores) CA.poseInicial(c, a);
    const a = c.porId.get(st.j.id);
    CA.levar(a.j, 3, -2);
    let salto = 0, cx = a.j.x, cz = a.j.z;
    const q = K.novoQuadroCarrinho();
    K.quadroCarrinho(a.j.carrinho, K.tempoCarrinho(a.j.carrinho, c.mF.tick + 1), q);
    const desl = Math.hypot(q.x - a.j.x, q.z - a.j.z);
    for (let k = 0; k < 120; k++) {
      CA.passoAtores(c, (cc, aa) => CA.parar(cc, aa), () => {});
      salto = Math.max(salto, Math.hypot(a.j.x - cx, a.j.z - cz)); cx = a.j.x; cz = a.j.z;
    }
    reg('G4 o levar (3, −2 m) no meio da queda: o corpo segue o quadro levado (sem salto)', `o quadro a ${f3(desl)} m do corpo levado; salto ${f3(salto)} m/tick`, '≤ 0,1; ≤ 0,1', desl <= 0.1 && salto <= 0.1);
  }
  void CM;
} else if (TEM) reg('G as cenas (cena-atores.js)', 'não carregou', 'existe', false);

fim();
