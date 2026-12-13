// CARRINHO (item 34 da FILA): o corpo de quem dá o carrinho como um PLANO puro montado no aperto (j.carrinho) e um QUADRO
// puro do tempo (quadroCarrinho) — o molde do mergulho do goleiro (goleiro.js iniciarMergulho / quadroMergulho). A
// simulação (sim.js), a pose (anim.js poseCarrinho) e as cenas leem o MESMO quadro: as juntas das duas pernas saem daqui,
// SEM IK depois, e a perna que a simulação confere com a bola e com o adversário é, bit a bit, a perna desenhada.
// Módulo FOLHA: só config.js, matdet.js e mat.js (o anim.js importa este; nada do jogo é importado aqui). Sem three.js
// nem DOM; trigonometria só pelo MD (matdet.js: o online compara o hash dos dois aparelhos; teste-math-proibido). Nada
// aqui sorteia. Contrato: CONTRATOS.md "Carrinho (item 34)"; constantes em config.js DEFESA_HUMANO.carrinho. O disparo (o
// aperto, as guardas e a bola prevista da ajuda de mira) mora no defesa.js carrinho; a pose no anim.js poseCarrinho.
// Desde o item 76, o MESMO campo j.carrinho guarda também a QUEDA de quem sofre o carrinho da pessoa (`queda: true`: montarQueda
// / quadroQueda, no fim deste arquivo; o quadroCarrinho despacha), para tudo que vale para o deitado valer para quem caiu.
//
// Fases (t em s desde o aperto, o tick0; o quadro de t = 0 é o corpo no aperto):
//   0 queda     0 → tAr       a pelve cai pela gravidade (h0 → hImpacto) em QUALQUER entrada; a velocidade horizontal
//                             gira de V0 a ve·u até tq (≤ tAr + tImpacto: o desvio do analógico é limitado para caber)
//   1 impacto   tAr → tD      joelho → quadril: a pelve vai ao chão (hChao) e o corpo perde perdaImpacto
//   2 deslize   tD → tS       desacelera aD (= desac/esc) até parar
//   3 chão      tS → tL       parado, deitado (da parada até de pé: 1,2 s no erro, 0,5 s quando ganhou a bola)
//   4 levantar  tL → tF       o pé dobrado PLANTA em (levX, levZ), o da bola sobe e pousa ao lado; de pé no tick `fim`
// O centro anda por fórmulas fechadas de aceleração constante por trecho (exatas a qualquer t, também nos subpassos da
// bola); nada de teletransporte: P(0) e V(0) são os do corpo no aperto.

import { PASSO, JOGADOR, PASSADA, ENTRADA, DEFESA_HUMANO } from './config.js';
import { clamp, normAng, tabela } from './mat.js';
import { MD } from './matdet.js';

const C = DEFESA_HUMANO.carrinho;
const L1 = JOGADOR.coxa, L2 = JOGADOR.canela;
const LMAX = (L1 + L2) * 0.998;          // o mesmo alcance da IK do jogo (anim.js)
const TORN = JOGADOR.alturaTornozelo;
const MQ = JOGADOR.larguraQuadril / 2;   // MEIO_QUADRIL do anim.js
const AF = PASSADA.afastamentoLateral;   // pé plantado ao lado do centro (de pé)
const T_AR = C.tAr, T_IMP = C.tImpacto, T_D = C.tAr + C.tImpacto;
const DV_MAX = C.aEntrada * T_D;          // o giro da velocidade horizontal cabe até o fim do impacto (4,8 m/s)
const N_ENC0 = Math.round(C.encontro[0] / PASSO), N_ENC1 = Math.round(C.encontro[1] / PASSO);
// perna da bola: o comprimento quadril–tornozelo EXATO com a flexão joelhoFrente (lei dos cossenos; ≤ LMAX)
const LB = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * MD.cos(C.joelhoFrente));
// perna dobrada (desenho, no referencial do corpo: f = frente, o = para fora do lado dela, y): o quadril na altura da pelve
// deitada (hChao), a coxa no chão para a frente e para fora até o joelho (a yJoelho), a canela para trás e para dentro até o
// tornozelo (à altura de sempre) — os dois ossos com o comprimento exato (o esqueleto do corpo novo só aceita 0,9–1,1)
const DY_J = C.hChao - C.dobra.yJoelho;
const HK = Math.sqrt(L1 * L1 - DY_J * DY_J);
const DK_F = HK * MD.cos(C.dobra.joelho), DK_O = HK * MD.sin(C.dobra.joelho), DK_Y = C.dobra.yJoelho - C.hChao;
const DY_T = TORN - C.dobra.yJoelho;
const HA = Math.sqrt(L2 * L2 - DY_T * DY_T);
const DA_F = DK_F + HA * MD.cos(C.dobra.canela), DA_O = DK_O + HA * MD.sin(C.dobra.canela);
// o polo do joelho de pé (o mesmo do anim.js pose: a frente do pé, um pouco para fora, um pouco para cima)
const POLO_FORA = 0.1, POLO_CIMA = 0.05;
// o joelho nunca abaixo disto (o do desenho deitado, menos a folga do arredondamento): joelhoFora
const Y_JOELHO_MIN = C.dobra.yJoelho - 1e-6;
// a ponta do pé: de pé, a do anim.js (0,17 m à frente, 0,055 abaixo do tornozelo, y ≥ 0,025: PONTA_DE_PE m do tornozelo);
// deitado, `PONTA` m de través com a canela (a da bola a 45° para cima, com a sola para a bola; a dobrada para fora), y ≥ 0,03
const PONTA_PE = 0.17, PONTA_BAIXO = 0.055, PONTA = 0.19, PONTA_Y0 = 0.025, PONTA_Y1 = 0.03;
const PONTA_DE_PE = Math.sqrt(PONTA_PE * PONTA_PE + PONTA_BAIXO * PONTA_BAIXO);
// a elevação da ponta: de pé (−0,055 m em 0,17: −17,9°), deitada a da bola (45° para cima) e a dobrada (0)
const EL_PE = -MD.atan2(PONTA_BAIXO, PONTA_PE), EL_BOLA = Math.PI / 4, MEIO_PI = Math.PI / 2;

/** Os raios das cápsulas das pernas que o contato confere (coxa, canela, chuteira): o maior de cada uma no SEGMENTOS do
 * anim.js (o teste-carrinho confere que são os mesmos). */
export const RAIOS_PERNA = [0.085, 0.058, 0.045];

const sm = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const dsm = u => (u <= 0 || u >= 1 ? 0 : 6 * u * (1 - u));

/** Escala do atributo (desarme 40 → 90: attr[0] → attr[1]). */
export function escalaCarrinho(j) {
  const d = j.par?.attr?.desarme ?? 65;
  return C.attr[0] + (C.attr[1] - C.attr[0]) * clamp((d - 40) / 50, 0, 1);
}

/** O desvio máximo (rad) de u em relação à corrida a v m/s: livre abaixo de desvioLivre; a tabela (90° a 2 → 45° a 6) e
 * asin(aEntrada·(tAr + tImpacto)/v) — o giro da velocidade horizontal cabe até o fim do impacto. */
export function desvioMax(v) {
  if (!(v >= C.desvioLivre)) return Math.PI;
  let lim = tabela(C.desvio, v, 1);
  const a = DV_MAX / v;
  if (a < 1) { const s = MD.asin(a); if (s < lim) lim = s; }
  return lim;
}

/** A bola está alta para o carrinho (no ar acima de altoBola ou subindo)? O mesmo predicado barra o disparo e decide o
 * sentido do L/X na defesa (entrada.js). */
export function bolaAlta(m) {
  const b = m.bola;
  return !b.rolando && (b.p.y > C.altoBola || b.v.y > 0);
}

/** O carrinho de j vale no tick (para a POSE e a altura do quadril; na simulação, "fora do lance" é a existência do
 * plano)? A regra do mergulhoAtivo, com o relógio parado no apito (`congela`, partida.js fimDoTempo). */
export function carrinhoAtivo(j, tick) {
  const c = j.carrinho;
  return !!c && tick > c.tick0 && (c.congela != null && c.congela < tick ? c.congela : tick) <= c.fim;
}

/** O t do quadro (s desde o aperto) no tick, com o relógio parado no apito (`congela`) e a fração do subpasso (s). */
export function tempoCarrinho(c, tick, frac = 0) {
  return ((c.congela != null && c.congela < tick ? c.congela : tick) - c.tick0) * PASSO + frac;
}

/** O 1º toque que GANHA a bola (defesa.js): da parada até de pé passa a chaoAcertou — só antes da parada (nada salta).
 * Devolve true se mudou. */
export function marcarAcerto(c, tick) {
  if (c.tChao === C.chaoAcertou || tempoCarrinho(c, tick) >= c.tS) return false;
  c.tChao = C.chaoAcertou;
  c.fim = c.tick0 + Math.round((c.tS + c.tChao) / PASSO);
  return true;
}

/** A bola está VIVA para o carrinho (contato com a bola e com o homem: CONTRATOS.md "Carrinho", B.0)? Na partida em jogo,
 * fora de parada não cobrada e sem gol (m.golTick: o próprio tick do gol e a bola morta — partida.js bolaMorta grava MORTA).
 * Fora disso o corpo segue pelo quadro sem efeito nenhum: nenhum toque, evento, tempo no chão ou sorteio (o registrarFalta
 * da bola morta viraria uma falta fantasma: contada na súmula sem apito nem cartão). */
export function vivaCarrinho(m) {
  return !!m.partida && m.partida.estado === 'jogo' && !(m.parada && !m.parada.rolou) && m.golTick == null;
}

// ------------------------------------------------------------------ geometria do contato (pura; defesa.js)

const EPS_SEG = 1e-14;

/**
 * Os pontos mais perto entre os segmentos P1→Q1 (parâmetro s) e P2→Q2 (parâmetro t), s, t ∈ [0, 1] (Ericson, "Real-Time
 * Collision Detection" §5.1.9). Escreve o.s, o.t e o.d2 (a distância ao quadrado). Exata a menos do arredondamento: o
 * contato da perna com a bola (defesa.js contatosCarrinho) e com o homem.
 */
export function segSeg(p1x, p1y, p1z, q1x, q1y, q1z, p2x, p2y, p2z, q2x, q2y, q2z, o) {
  const d1x = q1x - p1x, d1y = q1y - p1y, d1z = q1z - p1z;
  const d2x = q2x - p2x, d2y = q2y - p2y, d2z = q2z - p2z;
  const rx = p1x - p2x, ry = p1y - p2y, rz = p1z - p2z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (a <= EPS_SEG && e <= EPS_SEG) { s = 0; t = 0; }
  else if (a <= EPS_SEG) { s = 0; t = clamp(f / e, 0, 1); }
  else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= EPS_SEG) { t = 0; s = clamp(-c / a, 0, 1); }
    else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b;
      s = den > EPS_SEG ? clamp((b * f - c * e) / den, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); }
      else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  const dx = p1x + d1x * s - (p2x + d2x * t), dy = p1y + d1y * s - (p2y + d2y * t), dz = p1z + d1z * s - (p2z + d2z * t);
  o.s = s; o.t = t; o.d2 = dx * dx + dy * dy + dz * dz;
  return o;
}

/** A distância do ponto P ao segmento A→B; o parâmetro do ponto mais perto em o.t (se o for dado). */
export function distPontoSeg(px, py, pz, ax, ay, az, bx, by, bz, o = null) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const l2 = dx * dx + dy * dy + dz * dz;
  let t = l2 > EPS_SEG ? ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = ax + dx * t - px, ey = ay + dy * t - py, ez = az + dz * t - pz;
  if (o) o.t = t;
  return Math.sqrt(ex * ex + ey * ey + ez * ez);
}

/** A junta do começo (fim = false) ou do fim do segmento i (0 coxa: quadril → joelho; 1 canela: joelho → tornozelo; 2
 * chuteira: tornozelo → ponta) da perna k no quadro q (a mesma ordem dos RAIOS_PERNA). */
export function juntaPerna(q, k, i, fim) {
  return i === 0 ? (fim ? q.jo[k] : q.qd[k]) : i === 1 ? (fim ? q.to[k] : q.jo[k]) : (fim ? q.po[k] : q.to[k]);
}

/**
 * Joelho e tornozelo pela conta de 2 ossos (coxa, canela) do quadril H ao alvo T, com o polo P (para onde o joelho aponta):
 * a MESMA fórmula do anim.js ik (copiada: o anim.js importa este módulo). Escreve em jo e to ({x, y, z}).
 */
export function joelho2Ossos(hx, hy, hz, tx, ty, tz, px, py, pz, jo, to) {
  const dx = tx - hx, dy = ty - hy, dz = tz - hz;
  const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const ux = dx / d, uy = dy / d, uz = dz / d;
  const dd = clamp(d, 0.05, LMAX);
  const a = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const pd = px * ux + py * uy + pz * uz;
  let qx = px - pd * ux, qy = py - pd * uy, qz = pz - pd * uz;
  const ql = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
  qx /= ql; qy /= ql; qz /= ql;
  jo.x = hx + ux * a + qx * h; jo.y = hy + uy * a + qy * h; jo.z = hz + uz * a + qz * h;
  to.x = hx + ux * dd; to.y = hy + uy * dd; to.z = hz + uz * dd;
}

/** Um quadro novo (para reusar: o quadro escreve nele). */
export function novoQuadroCarrinho() {
  const p = () => ({ x: 0, y: 0, z: 0 });
  return {
    t: 0, fase: 0, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, h: 0, w: 0, incl: 0, rol: 0, lado: 1,
    qd: [p(), p()], jo: [p(), p()], to: [p(), p()], po: [p(), p()], apoio0: false, apoio1: false, mao: p(),
    // (a queda, item 76: o peso dos braços no apoio — de bruços nos antebraços, sentado nos cotovelos; a pose os monta)
    wb: 0, costas: false,
  };
}

// ------------------------------------------------------------------ o plano (no aperto)

/** O tornozelo DESENHADO do pé no aperto (a conta do anim.js pePrevisto, com o rumo do pé). */
function peDesenhado(pe) {
  return pe.apoio ? { x: pe.x, y: TORN, z: pe.z, r: pe.rumo } : { x: pe.tx + pe.ox, y: pe.ty, z: pe.tz + pe.oz, r: pe.lrumo };
}

/** Grava a direção u (com o desvio limitado pela corrida) e as contas que dependem dela. */
function definirDirecao(c, ux, uz, bola) {
  const l = Math.sqrt(ux * ux + uz * uz) || 1;
  ux /= l; uz /= l;
  const v0 = Math.sqrt(c.vx0 * c.vx0 + c.vz0 * c.vz0);
  if (v0 >= C.desvioLivre) {
    const vx = c.vx0 / v0, vz = c.vz0 / v0;
    const d = MD.atan2(vx * uz - vz * ux, vx * ux + vz * uz);
    const lim = desvioMax(v0);
    if (d > lim || d < -lim) {
      const a = MD.atan2(vz, vx) + (d > 0 ? lim : -lim);
      ux = MD.cos(a); uz = MD.sin(a);
    }
  }
  c.ux = ux; c.uz = uz;
  const vMin = C.vMin * c.esc;
  c.ve = clamp(Math.max(c.vx0 * ux + c.vz0 * uz, vMin), vMin, C.vMax);
  const dx = c.ve * ux - c.vx0, dz = c.ve * uz - c.vz0;
  c.tq = clamp(Math.sqrt(dx * dx + dz * dz) / C.aEntrada, T_AR, T_D);
  c.v1 = Math.max(0.5, c.ve - C.perdaImpacto);
  c.tS = T_D + c.v1 / c.aD;
  // o pé da bola: o do lado dela em relação a u (o corpo cai do lado do outro); sem bola, o direito
  c.frente = !bola || -(bola.x - c.x0) * uz + (bola.z - c.z0) * ux >= 0 ? 1 : 0;
  c.fim = c.tick0 + Math.round((c.tS + c.tChao) / PASSO);
}

const _enc = { t: 0, d: 0, px: 0, pz: 0, bx: 0, bz: 0 };
const _qe = novoQuadroCarrinho(), _be = { x: 0, z: 0 }, _pp = { x: 0, y: 0, z: 0 };

/** O instante do encontro (para a mira): nos instantes de `encontro` (de 2 em 2 ticks), o 1º em que a ponta da perna da
 * bola chega à distância (do corpo no aperto) em que a bola prevista está — interpolado entre as duas amostras; sem
 * cruzar, o de menor diferença (o 1º no empate). A ponta e a bola nele em `o`. (Pelo instante da MENOR distância a mira
 * convergia devagar: com a ponta passando à frente da bola, a menor distância cai depois do encontro e as duas voltas
 * paravam a ~5° dele — 0,33–0,34 m no A9 do teste-carrinho a 4 e 5,5 m.) */
function encontro(c, prever, o) {
  let gA = 0, tA = 0, melhor = Infinity, tM = N_ENC0 * PASSO, tX = -1;
  for (let n = N_ENC0; n <= N_ENC1; n += 2) {
    const t = n * PASSO;
    pontaCarrinho(c, t, _pp);
    prever(t, _be);
    const px = _pp.x - c.x0, pz = _pp.z - c.z0, bx = _be.x - c.x0, bz = _be.z - c.z0;
    const g = Math.sqrt(px * px + pz * pz) - Math.sqrt(bx * bx + bz * bz);
    if (n > N_ENC0 && gA < 0 && g >= 0) { tX = tA + (t - tA) * gA / (gA - g); break; }
    const ag = g < 0 ? -g : g;
    if (ag < melhor) { melhor = ag; tM = t; }
    gA = g; tA = t;
  }
  const t = tX >= 0 ? tX : tM;
  pontaCarrinho(c, t, _pp);
  prever(t, _be);
  o.t = t; o.px = _pp.x; o.pz = _pp.z; o.bx = _be.x; o.bz = _be.z;
}

/** A menor distância (horizontal), nos instantes de `encontro`, entre a ponta da perna da bola no quadro e a bola prevista
 * no mesmo instante (o 1º no empate), em `o.d` — a intenção de jogar a bola (mirou). */
function procurar(c, prever, o) {
  let best = Infinity;
  for (let n = N_ENC0; n <= N_ENC1; n += 2) {
    const t = n * PASSO;
    pontaCarrinho(c, t, _pp);
    prever(t, _be);
    const px = _pp.x, pz = _pp.z;
    const dx = _be.x - px, dz = _be.z - pz, d2 = dx * dx + dz * dz;
    if (d2 < best) { best = d2; o.t = t; o.px = px; o.pz = pz; o.bx = _be.x; o.bz = _be.z; }
  }
  o.d = Math.sqrt(best);
}

/**
 * O PLANO do carrinho de j, montado no tick do aperto (puro: não escreve em j; nada sorteia). opc:
 *  - bola: {x, z}, a bola agora (a direção sem o analógico, a ≤ assistLonge m; o lado da perna da bola) ou null;
 *  - prever(t, out): a bola prevista t s depois do aperto em out.x/out.z — a procura do encontro (a ajuda de mira) — ou
 *    null (sem ajuda). O disparo (defesa.js carrinho) a monta pelo estado do mundo: o condutor, a bola rolando (bola.js
 *    distRolando) ou no ar.
 * A direção: o analógico (|imag| ≥ ENTRADA.magDirecao); sem ele, a bola a ≤ assistLonge m; senão, o rumo. A ajuda gira u,
 * em até duas voltas, pelo ângulo (visto do corpo no aperto) entre a ponta da perna no quadro e a bola prevista no
 * instante do encontro, se o u novo fica a ≤ assist rad do pedido (com o corpo parado ou alinhado, é a direção da bola
 * prevista no encontro). O desvio de u em relação à corrida é limitado (desvioMax) em todo plano montado.
 * Os campos que a simulação escreve depois (defesa.js): `bola` (o tick do 1º toque da perna na bola, −1 sem toque), `tChao`/
 * `fim` (marcarAcerto) e `homem` (null ou o 1º contato com um adversário: {id, tick, depois, falta, f, fExc, ch} — a força
 * dos corpos na normal, a do corpo de quem desliza e a chegada; contatosHomemCarrinho) e `desarmou` (o id do condutor de quem
 * a perna tirou a bola, −1 sem isso: a falta 'depois' nele desfaz o desarme — tocarBolaCarrinho/homemDoCarrinho).
 */
export function montarCarrinho(j, tick, opc = {}) {
  const bola = opc.bola ?? null, prever = opc.prever ?? null, dir = opc.dir ?? null;
  const esc = escalaCarrinho(j);
  const c = {
    tick0: tick, x0: j.x, z0: j.z, vx0: j.vx, vz0: j.vz, rumo0: j.rumo, h0: j.quadril ?? C.hPe,
    ux: 1, uz: 0, ve: 0, tq: T_AR, v1: 0, aD: C.desac / esc, tD: T_D, tS: T_D,
    frente: 1, p0: [peDesenhado(j.pes[0]), peDesenhado(j.pes[1])], levX: j.x, levZ: j.z,
    esc, mirou: false, dMira: -1, tMira: -1, tChao: C.chaoErrou, fim: tick, bola: -1, homem: null, desarmou: -1,
    // o carrinho da PESSOA (o botão: defesa.js carrinho grava true): só ele derruba quem sofre o contato (item 76) e tem a perna
    // sólida para a bola morta (item 79); o da IA (item 75) fica como antes — a partida IA × IA não muda
    pessoa: false,
    // quem viu o aperto do carrinho da pessoa (os ids; defesa.js carrinho grava, esquivaCarrinho lê: item 80); null no da IA
    veem: null,
  };
  // 1) a direção pedida (opc.dir: a da IA, defesa.js carrinhoIA — no lugar do analógico)
  let ux, uz;
  const im = Math.sqrt(j.ix * j.ix + j.iz * j.iz);
  if (dir) { ux = dir.x; uz = dir.z; }
  else if (j.imag >= ENTRADA.magDirecao && im > 1e-9) { ux = j.ix / im; uz = j.iz / im; }
  else {
    const dx = bola ? bola.x - j.x : 0, dz = bola ? bola.z - j.z : 0, d = Math.sqrt(dx * dx + dz * dz);
    if (bola && d > 1e-6 && d <= C.assistLonge) { ux = dx / d; uz = dz / d; }
    else { ux = MD.cos(j.rumo); uz = MD.sin(j.rumo); }
  }
  const u0x = ux, u0z = uz;
  definirDirecao(c, ux, uz, bola);
  // 2) a ajuda de mira pelo encontro (contas fechadas, sem sorteio): ≤ 2 × 26 quadros, só no aperto
  if (prever) {
    for (let k = 0; k < 2; k++) {
      encontro(c, prever, _enc);
      const ax = _enc.px - c.x0, az = _enc.pz - c.z0, bx = _enc.bx - c.x0, bz = _enc.bz - c.z0;
      const ang = MD.atan2(ax * bz - az * bx, ax * bx + az * bz);
      const cs = MD.cos(ang), sn = MD.sin(ang);
      const nx = c.ux * cs - c.uz * sn, nz = c.ux * sn + c.uz * cs;
      if (Math.abs(MD.atan2(u0x * nz - u0z * nx, u0x * nx + u0z * nz)) > C.assist) break;
      definirDirecao(c, nx, nz, bola);
    }
    // 3) a intenção de jogar a bola (Regra 12.4): a ponta passa a ≤ tentouMira da bola prevista no mesmo instante
    procurar(c, prever, _enc);
    c.mirou = _enc.d <= C.tentouMira;
    // (a decisão da IA, item 75: a menor distância e o instante dela — defesa.js carrinhoIA; a simulação não lê)
    c.dMira = _enc.d; c.tMira = _enc.t;
  }
  // 4) o ponto do pé dobrado no levantar: o tornozelo dele no quadro da parada (o corpo fica parado de tS em diante)
  quadroCarrinho(c, c.tS, _qe);
  c.levX = _qe.to[1 - c.frente].x; c.levZ = _qe.to[1 - c.frente].z;
  return c;
}

// ------------------------------------------------------------------ o quadro (puro)

/** O centro e a velocidade no t (sem o levantar): dois termos lineares por trecho, cada um com integral fechada. */
function centroEm(c, t, q) {
  const tq = c.tq, perda = c.ve - c.v1;
  const dqx = c.ve * c.ux - c.vx0, dqz = c.ve * c.uz - c.vz0;
  if (t <= T_D) {
    const R = t <= tq ? t * t / (2 * tq) : tq / 2 + (t - tq);
    const a = t <= tq ? t / tq : 1;
    const s = t <= T_AR ? 0 : t - T_AR;
    const S = s * s / (2 * T_IMP), b = s / T_IMP;
    q.x = c.x0 + c.vx0 * t + dqx * R - c.ux * perda * S;
    q.z = c.z0 + c.vz0 * t + dqz * R - c.uz * perda * S;
    q.vx = c.vx0 + dqx * a - c.ux * perda * b;
    q.vz = c.vz0 + dqz * a - c.uz * perda * b;
    return;
  }
  const RD = tq / 2 + (T_D - tq), SD = T_IMP / 2;
  const tau = (t < c.tS ? t : c.tS) - T_D;
  const d = c.v1 * tau - 0.5 * c.aD * tau * tau;
  q.x = c.x0 + c.vx0 * T_D + dqx * RD - c.ux * perda * SD + c.ux * d;
  q.z = c.z0 + c.vz0 * T_D + dqz * RD - c.uz * perda * SD + c.uz * d;
  const v = t < c.tS ? c.v1 - c.aD * tau : 0;
  q.vx = c.ux * v; q.vz = c.uz * v;
}

/** O alvo do tornozelo da perna k com o corpo em (x, z), a direita do corpo (rx, rz: o quadril) e os quadris na altura hy:
 * o desenho do deslize no referencial de u (a frente FIXA do carrinho: com o corpo virando para u, o alvo não varre em volta
 * dele — de costas para u, os pés iam a ~20 m/s); a perna da bola alcança o chão à frente com o comprimento LB. */
function alvoTornozelo(c, k, x, z, rx, rz, hy, out) {
  const s = k === 0 ? -1 : 1, fx = c.ux, fz = c.uz, ox = -fz * s, oz = fx * s;
  const hx = x + rx * s * MQ, hz = z + rz * s * MQ;
  if (k === c.frente) {
    const dy = hy - C.yBola;
    const a = Math.sqrt(Math.max(0, LB * LB - dy * dy));
    out.x = hx + fx * a; out.y = C.yBola; out.z = hz + fz * a;
  } else {
    out.x = hx + fx * DA_F + ox * DA_O; out.y = TORN; out.z = hz + fz * DA_F + oz * DA_O;
  }
}

/** O joelho nunca entra no chão: abaixo de yMin, gira no círculo dos dois ossos (em volta do eixo quadril → tornozelo)
 * para cima até yMin (os comprimentos ficam exatos). Sem isto, na transição da queda (o corpo girando, a pelve agachada,
 * um pé no ar longe), o polo do desenho deitado levava o joelho dobrado ao chão: em 6 de 6441 estados de partida
 * (sementes 3002–3006), o fundo da cápsula dele a até −2,1 cm. */
function joelhoFora(H, T, J, yMin) {
  if (J.y >= yMin) return;
  let ex = T.x - H.x, ey = T.y - H.y, ez = T.z - H.z;
  const L = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1;
  ex /= L; ey /= L; ez /= L;
  const a = (J.x - H.x) * ex + (J.y - H.y) * ey + (J.z - H.z) * ez;
  const ox = H.x + ex * a, oy = H.y + ey * a, oz = H.z + ez * a;
  let dx = J.x - ox, dy = J.y - oy, dz = J.z - oz;
  const r = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (r < 1e-9) return;
  dx /= r; dy /= r; dz /= r;
  // a direção "para cima" no plano do círculo, sem a componente da atual
  let ux = -ey * ex, uy = 1 - ey * ey, uz = -ey * ez;
  const ud = ux * dx + uy * dy + uz * dz;
  ux -= ud * dx; uy -= ud * dy; uz -= ud * dz;
  const lu = Math.sqrt(ux * ux + uy * uy + uz * uz);
  if (lu < 1e-9) return;
  ux /= lu; uy /= lu; uz /= lu;
  // y(φ) = oy + r·(cos φ·dy + sen φ·uy): o menor φ ≥ 0 com y = yMin (ou o mais alto, se não chega)
  const A = r * dy, B = r * uy, R = Math.sqrt(A * A + B * B), f0 = MD.atan2(B, A);
  const k = (yMin - oy) / R;
  const f = k >= 1 ? f0 : f0 - MD.acos(k);
  const cs = MD.cos(f), sn = MD.sin(f);
  J.x = ox + r * (cs * dx + sn * ux); J.y = oy + r * (cs * dy + sn * uy); J.z = oz + r * (cs * dz + sn * uz);
}

const _a = { x: 0, y: 0, z: 0 }, _a0 = { x: 0, y: 0, z: 0 }, _cs = { x: 0, z: 0, vx: 0, vz: 0 };

/**
 * O quadro do carrinho no t (s desde o aperto; aceita fração — os subpassos da bola; fora de [0, tF] fica nas pontas).
 * Puro: lê o plano e escreve só em q (novoQuadroCarrinho): o centro (x, z), a velocidade (vx, vz), o rumo (yaw), a pelve
 * (h), o peso do corpo deitado (w: 0 de pé → 1 deitado), as inclinações do tronco (incl para trás, rol para o lado
 * `lado` da perna dobrada), a fase (0–4), as juntas das DUAS pernas no mundo (qd quadril, jo joelho, to tornozelo, po ponta;
 * a pose as copia sem IK), os apoios (apoio0, apoio1) e o ponto da mão de apoio (mao).
 */
export function quadroCarrinho(c, t, q) {
  // (a queda de quem sofre o carrinho, item 76: o mesmo plano no chão, com o quadro dela)
  if (c.queda) return quadroQueda(c, t, q);
  const tF = (c.fim - c.tick0) * PASSO;
  if (!(t > 0)) t = 0; else if (t > tF) t = tF;
  const tS = c.tS, tL = tS > tF - C.levantar ? tS : tF - C.levantar, dL = tF - tL;
  const lev = t > tL;
  q.t = t;
  // ---- centro e velocidade (no levantar parte do ponto da parada)
  centroEm(c, lev ? tS : t, q);
  const yawU = MD.atan2(c.uz, c.ux);
  const yaw = t < c.tq ? c.rumo0 + normAng(yawU - c.rumo0) * sm(t / c.tq) : yawU;
  const fx = MD.cos(yaw), fz = MD.sin(yaw), rx = -fz, rz = fx;
  const b = c.frente, d = 1 - b, sb = b === 1 ? 1 : -1;
  // a mão de apoio: no chão atrás do quadril, do lado da perna dobrada (presa no levantar)
  q.mao.x = q.x + fx * C.mao[0] - rx * sb * C.mao[1];
  q.mao.y = C.mao[2];
  q.mao.z = q.z + fz * C.mao[0] - rz * sb * C.mao[1];
  // ---- pelve (no relógio da gravidade, não no do tq), peso deitado e fase
  let h, w, sL = 0;
  if (lev) sL = (t - tL) / dL;
  if (t <= T_AR) { const k = t / T_AR; h = c.h0 - (c.h0 - C.hImpacto) * k * k; }
  else if (t <= T_D) h = C.hImpacto + (C.hChao - C.hImpacto) * sm((t - T_AR) / T_IMP);
  else if (!lev) h = C.hChao;
  else h = C.hChao + (C.hPe - C.hChao) * sm(sL);
  w = t < T_D ? sm(t / T_D) : !lev ? 1 : 1 - sm(sL);
  q.fase = t < T_AR ? 0 : t < T_D ? 1 : t < tS ? 2 : !lev ? 3 : 4;
  if (lev) {
    // o centro vai do ponto da parada ao meio dos pés finais (o dobrado plantado, o da bola ao lado dele)
    const pfx = c.levX + rx * sb * AF, pfz = c.levZ + rz * sb * AF;
    const k = sm(sL), dk = dsm(sL) / dL;
    _cs.x = q.x; _cs.z = q.z;
    q.x = _cs.x + (pfx - _cs.x) * k; q.z = _cs.z + (pfz - _cs.z) * k;
    q.vx = (pfx - _cs.x) * dk; q.vz = (pfz - _cs.z) * dk;
  }
  q.yaw = yaw; q.h = h; q.w = w; q.incl = C.tronco * w; q.rol = C.rolagem * w; q.lado = -sb;
  const hy = h - 0.03 * (1 - w); // os quadris: de pé 0,03 abaixo da pelve (o anim.js); deitado, na altura dela
  const tr = t < T_D ? sm(t / T_D) : 1; // a transição dos tornozelos (do desenhado no aperto ao desenho do deslize)
  for (let k = 0; k < 2; k++) {
    const s = k === 0 ? -1 : 1;
    const H = q.qd[k];
    H.x = q.x + rx * s * MQ; H.y = hy; H.z = q.z + rz * s * MQ;
    // o alvo do tornozelo
    if (!lev) {
      alvoTornozelo(c, k, q.x, q.z, rx, rz, hy, _a);
      if (tr < 1) {
        // a diferença do começo some andando com o corpo: o pé nunca fica plantado com o quadril indo embora
        alvoTornozelo(c, k, c.x0, c.z0, -MD.sin(c.rumo0), MD.cos(c.rumo0), c.h0 - 0.03, _a0);
        const p0 = c.p0[k], e = 1 - tr;
        _a.x -= (_a0.x - p0.x) * e; _a.y -= (_a0.y - p0.y) * e; _a.z -= (_a0.z - p0.z) * e;
      }
    } else if (k === d) {
      _a.x = c.levX; _a.y = TORN; _a.z = c.levZ;   // o pé dobrado plantado
    } else {
      // o pé da bola sobe e pousa ao lado do dobrado
      alvoTornozelo(c, k, _cs.x, _cs.z, rx, rz, C.hChao, _a0);
      const k2 = sm(sL);
      const ex = c.levX + rx * sb * 2 * AF, ez = c.levZ + rz * sb * 2 * AF;
      _a.x = _a0.x + (ex - _a0.x) * k2;
      _a.y = _a0.y + (TORN - _a0.y) * k2 + C.passoLevanta * 4 * sL * (1 - sL);
      _a.z = _a0.z + (ez - _a0.z) * k2;
    }
    // dentro do alcance da perna (a IK não mexe no tornozelo: a pose copia)
    let ax = _a.x - H.x, ay = _a.y - H.y, az = _a.z - H.z;
    const da = Math.sqrt(ax * ax + ay * ay + az * az);
    if (da > LMAX) { const f = LMAX / da; ax *= f; ay *= f; az *= f; }
    // o polo do joelho: o de pé (a frente do pé no aperto, girando com o corpo) → o do desenho deitado (a perna da bola
    // para cima; a dobrada para o joelho no chão, no referencial de u como o alvo do tornozelo), pelo peso deitado
    const dp = lev ? 0 : normAng(c.p0[k].r - c.rumo0);
    const pf = yaw + dp, pcx = MD.cos(pf), pcz = MD.sin(pf);
    let px = (pcx + rx * s * POLO_FORA) * (1 - w), py = POLO_CIMA * (1 - w), pz = (pcz + rz * s * POLO_FORA) * (1 - w);
    if (k === b) py += w;
    else { px += (c.ux * DK_F - c.uz * s * DK_O) * w; py += DK_Y * w; pz += (c.uz * DK_F + c.ux * s * DK_O) * w; }
    const J = q.jo[k], T = q.to[k];
    joelho2Ossos(H.x, H.y, H.z, H.x + ax, H.y + ay, H.z + az, px, py, pz, J, T);
    joelhoFora(H, T, J, Y_JOELHO_MIN);
    // a ponta: a de pé (pela frente do pé, 0,055 m para baixo) → a deitada, pelo peso deitado, girando o ÂNGULO (o rumo e a
    // elevação; uma soma de vetores passava perto de zero quando o corpo vira muito na queda — o pé apontava para o chão e o
    // corpo novo o enterrava 10 cm). Deitada, o pé fica de través com a canela: o da bola a 45° para CIMA e para a frente (o
    // calcanhar no chão, a sola para a bola; a canela quase deitada para a frente: ~40° entre as duas), o dobrado deitado no
    // chão para FORA do lado dele (a canela para trás e para dentro). Pela canela (o pé no prolongamento dela) o esqueleto do
    // corpo novo degenerava — o eixo do pé paralelo ao da canela não dá a torção da perna (render/esqueleto.js basePe/membro):
    // a coxa e a canela da perna da bola giravam 180° num quadro no começo e no fim do deslize e o pé dobrado virava 100–160°
    // na queda (teste-carrinho P3 O2: 6,8% dos quadros). O rumo vai pelo caminho do corpo (o que falta do giro do yaw) + o
    // do pé em relação ao corpo, sem o atalho do normAng que trocaria de lado no meio da queda.
    const giroResto = t < c.tq ? normAng(yawU - c.rumo0) * (1 - sm(t / c.tq)) : 0;
    const rp = pf + w * (giroResto + normAng((k === b ? 0 : s * MEIO_PI) - dp));
    const el = EL_PE + ((k === b ? EL_BOLA : 0) - EL_PE) * w, ce = MD.cos(el);
    const P = q.po[k], L = PONTA_DE_PE + (PONTA - PONTA_DE_PE) * w;
    P.x = T.x + MD.cos(rp) * ce * L; P.y = T.y + MD.sin(el) * L; P.z = T.z + MD.sin(rp) * ce * L;
    const yMin = PONTA_Y0 + (PONTA_Y1 - PONTA_Y0) * w;
    if (P.y < yMin) P.y = yMin;
  }
  // os apoios: da queda ao fim do chão, nenhum (deslizam com o corpo); no levantar, o dobrado plantado e o da bola só no fim
  const ap0 = lev && (d === 0 || t >= tF), ap1 = lev && (d === 1 || t >= tF);
  q.apoio0 = ap0; q.apoio1 = ap1;
  return q;
}

/**
 * Só a PONTA da perna da bola (q.po[c.frente] do quadroCarrinho) no t, em o.x/o.y/o.z: a MESMA conta, operação por operação,
 * sem a outra perna, o joelho (a ponta sai do tornozelo, que a conta de 2 ossos põe na reta do quadril ao alvo, sem o polo)
 * nem a mão — a busca do encontro e a intenção de jogar a bola (encontro, procurar) leem só ela, ~75 quadros por plano. O
 * plano de teste do carrinho da IA (defesa.js carrinhoIA, item 75) monta um a cada vez que um dos três lances existe; com
 * o quadro inteiro ele custava ~3% da partida IA × IA (02/12, o teste-custo). Bit a bit igual: teste-carrinho A11 (as pontas
 * de 2.400 planos × 62 instantes, Object.is) e o hash da partida.
 */
const _cp = { x: 0, z: 0, vx: 0, vz: 0 }, _cl = { x: 0, z: 0 }, _ap = { x: 0, y: 0, z: 0 }, _ap0 = { x: 0, y: 0, z: 0 };
export function pontaCarrinho(c, t, o) {
  const tF = (c.fim - c.tick0) * PASSO;
  if (!(t > 0)) t = 0; else if (t > tF) t = tF;
  const tS = c.tS, tL = tS > tF - C.levantar ? tS : tF - C.levantar, dL = tF - tL;
  const lev = t > tL;
  centroEm(c, lev ? tS : t, _cp);
  const yawU = MD.atan2(c.uz, c.ux);
  const yaw = t < c.tq ? c.rumo0 + normAng(yawU - c.rumo0) * sm(t / c.tq) : yawU;
  const fx = MD.cos(yaw), fz = MD.sin(yaw), rx = -fz, rz = fx;
  const b = c.frente, sb = b === 1 ? 1 : -1;
  let h, w, sL = 0;
  if (lev) sL = (t - tL) / dL;
  if (t <= T_AR) { const k = t / T_AR; h = c.h0 - (c.h0 - C.hImpacto) * k * k; }
  else if (t <= T_D) h = C.hImpacto + (C.hChao - C.hImpacto) * sm((t - T_AR) / T_IMP);
  else if (!lev) h = C.hChao;
  else h = C.hChao + (C.hPe - C.hChao) * sm(sL);
  w = t < T_D ? sm(t / T_D) : !lev ? 1 : 1 - sm(sL);
  let qx = _cp.x, qz = _cp.z;
  if (lev) {
    const pfx = c.levX + rx * sb * AF, pfz = c.levZ + rz * sb * AF;
    const k = sm(sL);
    _cl.x = qx; _cl.z = qz;
    qx = _cl.x + (pfx - _cl.x) * k; qz = _cl.z + (pfz - _cl.z) * k;
  }
  const hy = h - 0.03 * (1 - w);
  const tr = t < T_D ? sm(t / T_D) : 1;
  const k = b, s = k === 0 ? -1 : 1;
  const Hx = qx + rx * s * MQ, Hy = hy, Hz = qz + rz * s * MQ;
  if (!lev) {
    alvoTornozelo(c, k, qx, qz, rx, rz, hy, _ap);
    if (tr < 1) {
      alvoTornozelo(c, k, c.x0, c.z0, -MD.sin(c.rumo0), MD.cos(c.rumo0), c.h0 - 0.03, _ap0);
      const p0 = c.p0[k], e = 1 - tr;
      _ap.x -= (_ap0.x - p0.x) * e; _ap.y -= (_ap0.y - p0.y) * e; _ap.z -= (_ap0.z - p0.z) * e;
    }
  } else {
    alvoTornozelo(c, k, _cl.x, _cl.z, rx, rz, C.hChao, _ap0);
    const k2 = sm(sL);
    const ex = c.levX + rx * sb * 2 * AF, ez = c.levZ + rz * sb * 2 * AF;
    _ap.x = _ap0.x + (ex - _ap0.x) * k2;
    _ap.y = _ap0.y + (TORN - _ap0.y) * k2 + C.passoLevanta * 4 * sL * (1 - sL);
    _ap.z = _ap0.z + (ez - _ap0.z) * k2;
  }
  let ax = _ap.x - Hx, ay = _ap.y - Hy, az = _ap.z - Hz;
  const da = Math.sqrt(ax * ax + ay * ay + az * az);
  if (da > LMAX) { const f = LMAX / da; ax *= f; ay *= f; az *= f; }
  // o tornozelo da conta de 2 ossos (joelho2Ossos: só a parte dele; o joelho e o joelhoFora não o mexem)
  const dx = (Hx + ax) - Hx, dy = (Hy + ay) - Hy, dz = (Hz + az) - Hz;
  const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const ux = dx / d, uy = dy / d, uz = dz / d;
  const dd = clamp(d, 0.05, LMAX);
  const Tx = Hx + ux * dd, Ty = Hy + uy * dd, Tz = Hz + uz * dd;
  const dp = lev ? 0 : normAng(c.p0[k].r - c.rumo0);
  const pf = yaw + dp;
  const giroResto = t < c.tq ? normAng(yawU - c.rumo0) * (1 - sm(t / c.tq)) : 0;
  const rp = pf + w * (giroResto + normAng(0 - dp));
  const el = EL_PE + (EL_BOLA - EL_PE) * w, ce = MD.cos(el);
  const L = PONTA_DE_PE + (PONTA - PONTA_DE_PE) * w;
  o.x = Tx + MD.cos(rp) * ce * L; o.y = Ty + MD.sin(el) * L; o.z = Tz + MD.sin(rp) * ce * L;
  const yMin = PONTA_Y0 + (PONTA_Y1 - PONTA_Y0) * w;
  if (o.y < yMin) o.y = yMin;
  return o;
}

// ------------------------------------------------------------------ o corpo na simulação (o molde do mergulho)
// sim.js: no passo 2 o corpo de quem tem o plano anda pelo quadro (passoCarrinho, no lugar da locomoção) e depois das
// trombadas volta a ele (fixarCarrinho: o carrinho não é empurrado); os pés são os do quadro (pesCarrinho, no lugar da
// passada). Tudo pelo quadro do PRÓXIMO tick (o laço do passo incrementa m.tick no fim), como goleiro.js passoMergulho.

const _qs = novoQuadroCarrinho();

/** O corpo de j no quadro do próximo tick: centro, velocidade (a do quadro) e rumo; sem giro, aceleração nem inversão. */
export function passoCarrinho(m, j) {
  const c = j.carrinho;
  const q = quadroCarrinho(c, tempoCarrinho(c, m.tick + 1), _qs);
  j.x = q.x; j.z = q.z; j.vx = q.vx; j.vz = q.vz;
  j.rumo = q.yaw; j.giro = 0; j.ax = 0; j.az = 0; j.inv = false;
}

/** Recoloca o centro E a velocidade do quadro depois das trombadas (sim.js colisaoCorpos): o carrinho não é empurrado. */
export function fixarCarrinho(m, j) {
  const c = j.carrinho;
  const q = quadroCarrinho(c, tempoCarrinho(c, m.tick + 1), _qs);
  j.x = q.x; j.z = q.z; j.vx = q.vx; j.vz = q.vz;
}

/**
 * Os pés de j no carrinho (no lugar da passada; o pesMergulho do goleiro): o pé apoiado no quadro é PLANTADO no tornozelo
 * do quadro (o rumo do pé = o do corpo: a pose normal seguinte começa igual; faseApoio pela j.fase, que fica parada no
 * carrinho); no ar (deslizando com o corpo, de lado no chão) apoio = false com o pé desenhado (tx, ty, tz) no tornozelo do
 * quadro. No fim os dois ficam plantados e v = 0 (a locomoção volta dali).
 */
export function pesCarrinho(m, j) {
  const c = j.carrinho;
  const q = quadroCarrinho(c, tempoCarrinho(c, m.tick + 1), _qs);
  for (let p = 0; p < 2; p++) {
    const pe = j.pes[p], a = q.to[p], apoio = p === 0 ? q.apoio0 : q.apoio1;
    if (apoio) {
      if (!pe.apoio || pe.x !== a.x || pe.z !== a.z) {
        pe.apoio = true; pe.x = a.x; pe.z = a.z; pe.rumo = q.yaw; pe.faseApoio = j.fase - (p === 0 ? 0 : 1);
        pe.lx = a.x; pe.lz = a.z; pe.lrumo = q.yaw; pe.bx = a.x; pe.bz = a.z; pe.gx = a.x; pe.gz = a.z;
        pe.chegou = false; pe.pendente = false; pe.k = 0; pe.puxa = 0;
      }
    } else pe.apoio = false;
    pe.tx = a.x; pe.ty = a.y; pe.tz = a.z; pe.ox = 0; pe.oz = 0;
  }
  if (m.tick + 1 >= c.fim) { j.vx = 0; j.vz = 0; }
}

// ------------------------------------------------------------------ A QUEDA de quem sofre o carrinho (item 76)
// O adversário que a perna do carrinho da PESSOA derruba (defesa.js derrubar, no contato da perna com o homem) ganha um plano
// no MESMO campo j.carrinho, com `queda: true` — o molde do deslize: um PLANO puro montado no contato e um QUADRO puro do tempo,
// lidos pela simulação (passoCarrinho/fixarCarrinho/pesCarrinho: o corpo e os pés pelo quadro, sem locomoção nem empurrão), pela
// altura do quadril e pela pose (anim.js poseQueda) e pelas cenas (a cópia funda, o levar, o assentar, o `congela` do apito). Por
// ser o mesmo campo, tudo que o deitado já não faz (dominar, receber, ser o 1º/2º homem, dar bote, o controle, a marcação, as
// listas de quem chega antes...) vale para quem caiu; o que é só do DESLIZE (a perna na bola e no homem, o 'fora', o acerto)
// pula o plano da queda (defesa.js). Nada aqui sorteia. Constantes: config.js DEFESA_HUMANO.carrinho.queda.
// Fases (t em s desde o contato; o quadro de t = 0 é o corpo no contato):
//   0 queda    0 → tC     o tropeço: a pelve cai (h0 → deitada, acelerando), o tronco cai para a direção da queda, os pés saem
//                         do chão num arco (passam por cima da perna) e vão para trás (de bruços) ou para a frente (sentado); o
//                         rumo gira até o da queda (≤ ~100°); a velocidade vai de V0 a d·v1 (o embalo perde `perda`)
//   2 desliza  tC → tS    deitado, o corpo desliza na direção da queda (desac) até parar
//   3 chão     tS → tL    parado no chão
//   4 levantar tL → tF    de bruços: um pé vem para baixo do corpo e depois o outro; sentado: os dois pés vêm, e a pelve sobe
//                         sobre eles; de pé no tick `fim`, os dois pés plantados
const QD = C.queda;
const EL_FRENTE = -0.95, EL_COSTAS = 0.95; // rad — a ponta do pé deitado: de bruços para baixo (os dedos no chão); sentado para cima

/** O centro e a velocidade da queda no t (sem o levantar): a velocidade vai de V0 a d·v1 em [0, tC] (linear: a integral
 * fechada) e depois desacelera em d até parar em tS. */
function centroQueda(c, t, q) {
  const tC = c.tC, v1x = c.ux * c.v1, v1z = c.uz * c.v1;
  if (t <= tC) {
    const k = t * t / (2 * tC);
    q.x = c.x0 + c.vx0 * t + (v1x - c.vx0) * k;
    q.z = c.z0 + c.vz0 * t + (v1z - c.vz0) * k;
    q.vx = c.vx0 + (v1x - c.vx0) * t / tC;
    q.vz = c.vz0 + (v1z - c.vz0) * t / tC;
    return q;
  }
  const tau = (t < c.tS ? t : c.tS) - tC;
  const d = c.v1 * tau - 0.5 * QD.desac * tau * tau;
  q.x = c.x0 + (c.vx0 + v1x) * tC / 2 + c.ux * d;
  q.z = c.z0 + (c.vz0 + v1z) * tC / 2 + c.uz * d;
  const v = t < c.tS ? c.v1 - QD.desac * tau : 0;
  q.vx = c.ux * v; q.vz = c.uz * v;
  return q;
}

/** O tornozelo deitado da perna k (s = −1 esquerda, +1 direita) com o quadril em (hx, hz) e a frente (fx, fz) do corpo: de
 * bruços para trás (os dedos no chão), sentado para a frente (o calcanhar no chão), a perna quase reta — a distância no chão
 * pela pelve DEITADA, fixa (pela pelve de agora, a raiz perto de zero fazia o alvo saltar ~0,1 m num tick no começo da queda). */
function tornozeloDeitado(c, k, hx, hz, fx, fz, out) {
  const s = k === 0 ? -1 : 1, rx = -fz, rz = fx;
  const y = c.costas ? QD.tornCostas : QD.tornFrente, L = c.costas ? QD.pernaCostas : QD.pernaFrente;
  const dy = (c.costas ? QD.hCostas : QD.hFrente) - y, a = Math.sqrt(Math.max(0, L * L - dy * dy)), sg = c.costas ? 1 : -1, ab = c.costas ? 0.06 : 0.04;
  out.x = hx + fx * a * sg + rx * s * ab; out.y = y; out.z = hz + fz * a * sg + rz * s * ab;
  return out;
}

const _cq = { x: 0, z: 0, vx: 0, vz: 0 };

/**
 * O PLANO da queda de j (o adversário que a perna do carrinho da pessoa derrubou), montado no tick do contato (o fim do passo:
 * o corpo de j é o do tick). Puro: não escreve em j; nada sorteia. opc: a normal do contato (nx, nz: de quem desliza para j),
 * a força f (a aproximação dos corpos nela, m/s) e o id de quem deslizou (de).
 * A direção da queda: d = V0 − empurra·f·n — o embalo de j e o empurrão da perna, para o lado de quem desliza (o corpo passa
 * por cima da perna: o tropeço); de costas quando d fica a mais de `costas` rad do rumo. Os campos do deslize que outros
 * módulos leem sem perguntar o tipo ficam com valores neutros (a perna na bola e no homem pula a queda: defesa.js).
 */
export function montarQueda(j, tick, opc) {
  const nx = opc.nx, nz = opc.nz, f = opc.f > 0 ? opc.f : 0;
  const vx0 = j.vx, vz0 = j.vz;
  let dx = vx0 - QD.empurra * f * nx, dz = vz0 - QD.empurra * f * nz;
  let dl = Math.sqrt(dx * dx + dz * dz);
  if (dl < 1e-6) { dx = -nx; dz = -nz; dl = Math.sqrt(dx * dx + dz * dz); }
  if (dl < 1e-6) { dx = MD.cos(j.rumo); dz = MD.sin(j.rumo); dl = 1; }
  dx /= dl; dz /= dl;
  const fx = MD.cos(j.rumo), fz = MD.sin(j.rumo);
  const phi = MD.atan2(fx * dz - fz * dx, fx * dx + fz * dz);
  const costas = phi > QD.costas || phi < -QD.costas;
  const v1 = clamp((1 - QD.perda) * Math.max(0, vx0 * dx + vz0 * dz), QD.vChao[0], QD.vChao[1]);
  const c = {
    queda: true, tick0: tick, x0: j.x, z0: j.z, vx0, vz0, rumo0: j.rumo, h0: j.quadril ?? C.hPe,
    ux: dx, uz: dz, costas, yawF: costas ? MD.atan2(-dz, -dx) : MD.atan2(dz, dx), v1, tC: costas ? QD.tChaoCostas : QD.tChao, tS: 0,
    p0: [peDesenhado(j.pes[0]), peDesenhado(j.pes[1])], primeira: (j.id & 1), levX: j.x, levZ: j.z, fim: tick, de: opc.de ?? -1,
    // o corpo de cima da pose normal no contato (opc.pose0, a do tick: as juntas 1–10 — lombar → mãos — em relação à pelve): a
    // pose da queda sai dela em `misturaIni` s (anim.js poseQueda), sem salto das mãos e da cabeça; sem ela, nada
    sup0: null,
    // (os campos do deslize, neutros: defesa.js pula a queda na perna na bola, no homem e no 'fora')
    frente: 1, bola: -1, homem: null, desarmou: -1, tChao: 0, mirou: false, pessoa: false, veem: null,
  };
  const p0 = opc.pose0;
  if (p0) {
    c.sup0 = [];
    for (let i = 3; i < 33; i++) c.sup0.push(p0[i] - p0[i % 3]);
  }
  c.tS = c.tC + v1 / QD.desac;
  c.fim = tick + Math.round((c.tS + QD.chao + QD.levantar) / PASSO);
  // de pé no fim: o centro à frente (do rumo final) da pelve deitada — sobre os pés que vêm para baixo do corpo
  centroQueda(c, c.tS, _cq);
  const av = costas ? QD.avancoCostas : QD.avancoFrente;
  c.levX = _cq.x + MD.cos(c.yawF) * av; c.levZ = _cq.z + MD.sin(c.yawF) * av;
  return c;
}

const _qa = { x: 0, y: 0, z: 0 }, _qa0 = { x: 0, y: 0, z: 0 }, _qcs = { x: 0, z: 0, vx: 0, vz: 0 };

/**
 * O quadro da QUEDA no t (s desde o contato; aceita fração; fora de [0, tF] fica nas pontas). Puro: lê o plano e escreve só em
 * q, com os MESMOS campos do quadro do deslize: o centro, a velocidade, o rumo, a pelve, o peso deitado w (0 de pé → 1 no
 * chão), a inclinação do tronco (incl: para trás positivo, como no deslize — de bruços negativo), a fase (0 queda, 2 desliza,
 * 3 chão, 4 levantar), as juntas das DUAS pernas (a pose as copia sem IK), os apoios e o peso dos braços no apoio (wb).
 */
export function quadroQueda(c, t, q) {
  const tF = (c.fim - c.tick0) * PASSO;
  if (!(t > 0)) t = 0; else if (t > tF) t = tF;
  const tC = c.tC, tS = c.tS, tL = tS > tF - QD.levantar ? tS : tF - QD.levantar, dL = tF - tL;
  const lev = t > tL, sL = lev ? (t - tL) / dL : 0;
  q.t = t;
  centroQueda(c, lev ? tS : t, q);
  // o rumo gira até o da queda no tropeço (smoothstep: sem salto da velocidade de giro nas pontas)
  const yaw = t < tC ? c.rumo0 + normAng(c.yawF - c.rumo0) * sm(t / tC) : c.yawF;
  const fx = MD.cos(yaw), fz = MD.sin(yaw), rx = -fz, rz = fx;
  // a pelve: cai acelerando até o chão (a gravidade e a rotação do corpo em volta dos pés: Hsiao & Robinovitch 1998), deitada,
  // e sobe no levantar; o peso deitado pelo mesmo relógio
  const hL = c.costas ? QD.hCostas : QD.hFrente;
  let h, w;
  if (t <= tC) { const k = t / tC; h = c.h0 + (hL - c.h0) * k * k; w = sm(k); }
  else if (!lev) { h = hL; w = 1; }
  else { h = hL + (C.hPe - hL) * sm(sL); w = 1 - sm(sL); }
  q.fase = t < tC ? 0 : t < tS ? 2 : !lev ? 3 : 4;
  if (lev) {
    // o centro vai do ponto da parada ao de pé no fim (os pés plantados ao lado dele)
    const k = sm(sL), dk = dsm(sL) / dL;
    _qcs.x = q.x; _qcs.z = q.z;
    q.x = _qcs.x + (c.levX - _qcs.x) * k; q.z = _qcs.z + (c.levZ - _qcs.z) * k;
    q.vx = (c.levX - _qcs.x) * dk; q.vz = (c.levZ - _qcs.z) * dk;
  }
  const sg = c.costas ? -1 : 1;
  q.yaw = yaw; q.h = h; q.w = w; q.costas = c.costas;
  q.incl = -sg * (c.costas ? QD.troncoCostas : QD.troncoFrente) * w; q.rol = 0; q.lado = 1;
  // os braços: no apoio um pouco antes da pelve no chão (o punho ~38 ms antes: Hsiao & Robinovitch) e saindo na 1ª metade do
  // levantar (o corpo sobe por eles)
  q.wb = t <= tC ? sm(t / (0.9 * tC)) : !lev ? 1 : 1 - sm(sL / 0.6);
  q.mao.x = q.x; q.mao.y = C.mao[2]; q.mao.z = q.z;
  const hy = h - 0.03 * (1 - w);
  const tr = t < tC ? sm(t / tC) : 1; // os pés vão ao desenho deitado no tropeço
  // o levantar: de bruços uma perna de cada vez (a `primeira` vem para baixo do corpo); sentado, as duas juntas
  const sA = sm(sL / (c.costas ? 0.5 : 0.55)), sB = c.costas ? sA : sm((sL - 0.45) / 0.55);
  for (let k = 0; k < 2; k++) {
    const s = k === 0 ? -1 : 1;
    const H = q.qd[k];
    H.x = q.x + rx * s * MQ; H.y = hy; H.z = q.z + rz * s * MQ;
    let wp; // o peso deitado DESTA perna (o polo do joelho e a ponta do pé)
    if (!lev) {
      tornozeloDeitado(c, k, H.x, H.z, fx, fz, _qa);
      if (tr < 1) {
        // a diferença do começo some andando com o corpo (o molde do deslize) e os pés saem do chão num arco no meio
        const r0x = -MD.sin(c.rumo0), r0z = MD.cos(c.rumo0);
        tornozeloDeitado(c, k, c.x0 + r0x * s * MQ, c.z0 + r0z * s * MQ, MD.cos(c.rumo0), MD.sin(c.rumo0), _qa0);
        const p0 = c.p0[k], e = 1 - tr;
        _qa.x -= (_qa0.x - p0.x) * e; _qa.y -= (_qa0.y - p0.y) * e; _qa.z -= (_qa0.z - p0.z) * e;
        _qa.y += (c.costas ? QD.sobePe / 2 : QD.sobePe) * 4 * tr * (1 - tr); // (sentado, os pés vão à frente rentes ao chão)
      }
      wp = w;
    } else {
      // do desenho deitado no começo do levantar ao ponto de pé, num arco
      const sk = k === c.primeira ? sA : sB;
      const xL = _qcs.x + rx * s * MQ, zL = _qcs.z + rz * s * MQ;
      tornozeloDeitado(c, k, xL, zL, fx, fz, _qa0);
      const ex = c.levX + rx * s * AF, ez = c.levZ + rz * s * AF;
      _qa.x = _qa0.x + (ex - _qa0.x) * sk;
      _qa.y = _qa0.y + (TORN - _qa0.y) * sk + C.passoLevanta * 4 * sk * (1 - sk);
      _qa.z = _qa0.z + (ez - _qa0.z) * sk;
      wp = 1 - sk;
    }
    // dentro do alcance da perna (a IK não mexe no tornozelo: a pose copia)
    let ax = _qa.x - H.x, ay = _qa.y - H.y, az = _qa.z - H.z;
    const da = Math.sqrt(ax * ax + ay * ay + az * az);
    if (da > LMAX) { const f = LMAX / da; ax *= f; ay *= f; az *= f; }
    // o polo do joelho: o de pé (a frente do pé no contato, girando com o corpo) → o deitado (de bruços para o chão, sentado
    // para cima e para a frente), pelo peso desta perna
    const dp = lev ? 0 : normAng(c.p0[k].r - c.rumo0);
    const pf = yaw + dp * (1 - wp), pcx = MD.cos(pf), pcz = MD.sin(pf);
    // (de bruços para baixo e um pouco para fora: o joelho exatamente embaixo do eixo deixava o joelhoFora sem o "para cima"
    // do círculo, e o joelho ficava a 1,4 cm do chão)
    const px = (pcx + rx * s * POLO_FORA) * (1 - wp) + (c.costas ? fx * 0.3 : rx * s * 0.35) * wp;
    const py = POLO_CIMA * (1 - wp) + sg * -wp;
    const pz = (pcz + rz * s * POLO_FORA) * (1 - wp) + (c.costas ? fz * 0.3 : rz * s * 0.35) * wp;
    const J = q.jo[k], T = q.to[k];
    joelho2Ossos(H.x, H.y, H.z, H.x + ax, H.y + ay, H.z + az, px, py, pz, J, T);
    // (de bruços o joelho fica a joelhoFrente do chão: a coxa da pele do corpo novo é mais grossa na frente que a cápsula)
    joelhoFora(H, T, J, c.costas ? Y_JOELHO_MIN : Y_JOELHO_MIN + (QD.joelhoFrente - Y_JOELHO_MIN) * wp);
    // a ponta: para a frente do pé (o rumo dele no contato → o do corpo), descendo de bruços (os dedos no chão, o calcanhar para
    // cima) ou subindo sentado (o calcanhar no chão) — nunca no prolongamento da canela (o esqueleto do corpo novo degenera)
    const el = EL_PE + ((c.costas ? EL_COSTAS : EL_FRENTE) - EL_PE) * wp, ce = MD.cos(el);
    const P = q.po[k];
    P.x = T.x + MD.cos(pf) * ce * PONTA_DE_PE; P.y = T.y + MD.sin(el) * PONTA_DE_PE; P.z = T.z + MD.sin(pf) * ce * PONTA_DE_PE;
    const yMin = PONTA_Y0 + (PONTA_Y1 - PONTA_Y0) * wp;
    if (P.y < yMin) P.y = yMin;
  }
  // os apoios: da queda ao fim do chão, nenhum (deslizam com o corpo); no levantar, cada pé plantado quando chega ao ponto de pé
  q.apoio0 = lev && (0 === c.primeira ? sA : sB) >= 1;
  q.apoio1 = lev && (1 === c.primeira ? sA : sB) >= 1;
  return q;
}
