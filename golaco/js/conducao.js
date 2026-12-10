// Condução de bola SEM ímã: entre os toques a bola é física pura (bola.js). Em cada toque o
// impulso é calculado para a bola chegar, rolando, ao ponto onde o pé vai estar no PRÓXIMO
// toque — prevendo o caminho do próprio corpo com a mesma função de locomoção (jogador.js).
// O toque é sincronizado com a passada: o pé que toca está no balanço e o outro no chão.
// O toque SEMPRE sai do pé livre (no ar): com os dois pés no chão (parado, andando devagar), a
// passada tira do chão o pé do toque antes (saidaParaToque) e o toque espera por ele.
//
// Estado em j.cond:
//   toque   próximo toque marcado {tick, pe, bx, bz, tipo}  (bx,bz = onde a bola vai estar)
//   ult     último toque {tick, pe, bx, bz, dx, dz, v, tipo}
//   ref     referência para replanejar {tick, intRumo, intW, vel, mod, prot}
//   busca   true quando a bola saiu do alcance e o corpo vai buscá-la
//   longeDesde  tick em que a bola ficou longe (perda)
//   pedalada {tick0, lado} | null
//   semDominioAte  tick até o qual não domina (acabou de ter a bola roubada)
//   puxada  {tick0, rumo} | null — puxada de sola em andamento (ult.tipo === 'sola')
//   esperaSalto  tick em que o toque marcado esperou o fim de um gesto do analógico (-1: não esperou)
//   esperaInicio, esperaLeitura  tick em que essa espera começou e a leitura do analógico (j.leituraTick) de então
//   restoPassos  resto da difusão do erro dos passos por toque (passosDoToque)

import { CONDUCAO, PASSO, BOTAO, SUBPASSOS_BOLA, ENTRADA, GESTO, RECEPCAO, CAMPO, BOLA } from './config.js';
import { clamp, difAng, lerp, tabela } from './mat.js';
import { passoCorpo, freqPassada, cargaPassada, faseLocal, velocidadeDesejada } from './jogador.js';
import { velParaDistancia, velParaParar, chutarRasteiro, copiarBola, passoBola, proxVelRolando, DT_BOLA, distAteParar } from './bola.js';
import { normal } from './rng.js';
import { MD } from './matdet.js';
import { movimentoAssistido, recepcaoAtiva } from './recepcao.js';

const DT = PASSO;
const PROT_INTERVALO = Math.round(0.3 / PASSO); // ticks — toque de proteção mais espaçado
// ticks que o toque espera a leitura nova do analógico depois de um gesto (a entrada repetida do quadro: até 20 qps)
const ESPERA_LEITURA = 3;
const MAG_DIR = ENTRADA.magDirecao; // pedido de direção (sim.js zera o analógico abaixo disso)
const BUSCA_PEDIDO_MAX = 1.75;       // rad (~100°) — indo buscar a bola, pedido até aqui curva o corpo
const TAB_OFS = [[0, CONDUCAO.ofsFrente.curta], [3, CONDUCAO.ofsFrente.trote], [5.5, CONDUCAO.ofsFrente.corrida], [7.6, CONDUCAO.ofsFrente.arrancada]];
// placas em volta do campo (bola.js colidirPlacas): onde o centro da bola encosta nelas, menos uma folga
const PLACA_X = CAMPO.meioX + CAMPO.entorno - BOLA.raio - 0.05, PLACA_Z = CAMPO.meioZ + CAMPO.entorno - BOLA.raio - 0.05;

export function criarCond() {
  // bolaDesviada (sim.js) declarado já (undefined, como antes da 1ª escrita): todos os cond com a mesma forma
  return { toque: null, ult: null, ref: null, busca: false, longeDesde: -1, pedalada: null, nToques: 0, cortePendente: null, corteRumo: null, semDominioAte: -1, puxada: null, bolaDesviada: undefined, esperaSalto: -1, esperaInicio: -1, esperaLeitura: -1, restoPassos: 0 };
}

/** Distância de toque à frente do corpo pela velocidade. */
export function ofsFrente(s, curta) {
  return curta ? CONDUCAO.ofsFrente.curta : tabela(TAB_OFS, s, 1);
}

function temBotao(j, b) { return (j.botoes & b) !== 0; }

/** Adversário mais perto (para proteção e pressão). */
export function adversarioMaisPerto(m, j) {
  let melhor = null, dm = Infinity;
  for (const o of m.jogadores) {
    if (o.time === j.time) continue;
    const d = MD.hypot(o.x - j.x, o.z - j.z);
    if (d < dm) { dm = d; melhor = o; }
  }
  return melhor ? { o: melhor, d: dm } : null;
}

/** Em proteção? (modificador segurado e marcador perto) */
export function emProtecao(m, j) {
  if (!temBotao(j, BOTAO.MOD)) return null;
  if (m.partida && j.vx * j.vx + j.vz * j.vz > CONDUCAO.protecaoVmax * CONDUCAO.protecaoVmax) return null;
  const a = adversarioMaisPerto(m, j);
  if (!a || a.d > CONDUCAO.protecaoDist) return null;
  return a.o;
}

/** Giro máximo (rad/s) do protetor em volta da bola, pela agilidade. */
function giroProtecao(j) {
  return CONDUCAO.giroProtecao * (0.8 + 0.4 * j.par.attr.agilidade / 100);
}

/**
 * Protegendo e andando: direção (unitária ou menor) e velocidade com que o grupo corpo+bola
 * anda pelo analógico — sem a parte na direção do marcador (ux, uz = unitário bola→marcador).
 */
function andarProtegendo(ix, iz, imag, vel, ux, uz) {
  if (!(imag > MAG_DIR)) return { wx: 0, wz: 0, v: 0 };
  let wx = ix, wz = iz;
  const pm = wx * ux + wz * uz;
  if (pm > 0) { wx -= pm * ux; wz -= pm * uz; }
  return { wx, wz, v: Math.min(vel, CONDUCAO.vProtecao) };
}

/**
 * Movimento pedido sem considerar a bola (o que o analógico manda). Usado pela simulação e
 * pela previsão. ctx: {marcador:{x,z}} quando protegendo. out (opcional): objeto reaproveitado em
 * que a resposta {dx, dz, vel, rumoAlvo} é escrita (a previsão do corpo usa um só); sem ele, um novo.
 */
export function movimentoBase(j, ix, iz, imag, botoes, comBola, rumoAtual, ctx, out) {
  const correr = (botoes & BOTAO.CORRER) !== 0;
  const mod = (botoes & BOTAO.MOD) !== 0;
  let vel = velocidadeDesejada(j.par, imag, correr, mod, comBola);
  let rumoAlvo = imag > MAG_DIR ? MD.atan2(iz, ix) : rumoAtual;
  if (ctx && ctx.marcador) {
    if (ctx.bola) {
      // PROTEÇÃO: o corpo gira em volta da bola para ficar entre ela e o marcador, de
      // costas para ele. Andando (analógico), o grupo corpo+bola anda junto devagar: o corpo
      // ganha a velocidade do analógico por cima do giro (a sola leva a bola no toque de
      // proteção) — sem a parte que iria na direção do marcador (não atravessa o marcador)
      // e sem sair da linha bola–marcador.
      let ux = ctx.marcador.x - ctx.bola.x, uz = ctx.marcador.z - ctx.bola.z;
      const ul = MD.hypot(ux, uz) || 1;
      ux /= ul; uz /= ul;
      const { wx, wz, v: vAnda } = andarProtegendo(ix, iz, imag, vel, ux, uz);
      // gira EM VOLTA da bola (pelo círculo), nunca por cima dela
      const aCorpo = MD.atan2(ctx.corpoZ - ctx.bola.z, ctx.corpoX - ctx.bola.x);
      const aAlvo = MD.atan2(uz, ux);
      const a = aCorpo + clamp(difAng(aCorpo, aAlvo), -0.9, 0.9);
      const r = CONDUCAO.protecaoOfs;
      const px = ctx.bola.x + MD.cos(a) * r;
      const pz = ctx.bola.z + MD.sin(a) * r;
      const dx = px - ctx.corpoX, dz = pz - ctx.corpoZ;
      const d = MD.hypot(dx, dz);
      // o giro protegendo tem limite (a sola segura a bola): um marcador que contorna mais
      // rápido que isso acaba chegando à bola
      const vg = Math.min(giroProtecao(j) * r, d * 8);
      const vx = (d > 1e-6 ? dx / d : 0) * vg + wx * vAnda, vz = (d > 1e-6 ? dz / d : 0) * vg + wz * vAnda;
      const v = Math.min(MD.hypot(vx, vz), CONDUCAO.vProtecao * 2.4);
      return mvEm(out, v > 1e-6 ? vx / v : ix, v > 1e-6 ? vz / v : iz, v, MD.atan2(-uz, -ux));
    }
    vel = Math.min(vel, CONDUCAO.vProtecao);
    rumoAlvo = MD.atan2(ctx.corpoZ - ctx.marcador.z, ctx.corpoX - ctx.marcador.x);
  }
  if (ctx && ctx.pedalada) vel = Math.min(vel, 1.0);
  return mvEm(out, ix, iz, vel, rumoAlvo);
}

/** Pedido de movimento {dx, dz, vel, rumoAlvo}: escrito em `out` ou num objeto novo. */
function mvEm(out, dx, dz, vel, rumoAlvo) {
  if (!out) return { dx, dz, vel, rumoAlvo };
  out.dx = dx; out.dz = dz; out.vel = vel; out.rumoAlvo = rumoAlvo;
  return out;
}

/**
 * Posição prevista do marcador daqui a t segundos, girando em volta do ponto (cx, cz) (o
 * protetor) com a velocidade angular atual — sem extrapolar a aproximação em linha reta,
 * que "atravessaria" o protetor e inverteria o lado da bola.
 */
export function marcadorPrevisto(o, cx, cz, t, out = { x: 0, z: 0 }) {
  const rx = o.x - cx, rz = o.z - cz;
  const r2 = rx * rx + rz * rz;
  if (r2 < 1e-6) { out.x = o.x; out.z = o.z; return out; }
  const w = (rx * o.vz - rz * o.vx) / r2;
  const a = MD.atan2(rz, rx) + clamp(w * t, -1.2, 1.2);
  const r = Math.sqrt(r2);
  out.x = cx + MD.cos(a) * r; out.z = cz + MD.sin(a) * r;
  return out;
}

/** Rumo pedido extrapolado t segundos à frente (o giro do analógico continua, amortecido). */
export function rumoExtrapolado(intRumo, intW, t) {
  const th = CONDUCAO.meiaVidaGiroPedido;
  let ang = intW * th * (1 - MD.exp(-t / th));
  ang = clamp(ang, -0.9, 0.9);
  return intRumo + ang;
}

// Previsão do corpo sem alocar (Etapa 3, plano 4.3): dois jogos de vetores que se revezam (a resposta
// vale até a SEGUNDA chamada seguinte — nenhum chamador guarda a previsão: todos a leem na própria
// função), o estado cinemático de trabalho, o contexto da proteção e o pedido de movimento, todos
// reaproveitados. Os vetores crescem quando um horizonte maior é pedido (as posições além de n
// sobram da conta anterior: quem lê usa só 0..n).
const _pcs = [0, 1].map(() => ({ n: 0, cap: 0, xs: null, zs: null, rs: null, ss: null, fs: null }));
let _pcVez = 0;
// mesma forma do objeto de copiaCinematica (jogador.js): o passoCorpo vê sempre a mesma classe
const _kc = { x: 0, z: 0, vx: 0, vz: 0, rumo: 0, giro: 0, ax: 0, az: 0, inv: false, fase: 0 };
const _ctx = { marcador: null, corpoX: 0, corpoZ: 0, pedalada: false, bola: null };
const _ctxBola = { x: 0, z: 0 }, _ctxMarc = { x: 0, z: 0 };
const _mvPrev = { dx: 0, dz: 0, vel: 0, rumoAlvo: 0 };

/**
 * Previsão do corpo n ticks à frente com o analógico extrapolado. Devolve arrays planos
 * {n, xs, zs, rs, ss, fs}, SÓ DE LEITURA e REAPROVEITADOS (valem até a segunda chamada seguinte de
 * preverCorpo; os vetores podem ter mais de n + 1 posições). Não muda j. rec (opcional) = bola
 * prevista {xs, zs}: aplica a mesma regra de movimentoRecepcao de frente (freia e vira para a bola),
 * para o domínio marcado com esta previsão acontecer de verdade. assist (opcional, com rec) = o plano da
 * recepção assistida (recepcao.js): o corpo previsto anda pela MESMA movimentoAssistido da simulação.
 */
export function preverCorpo(m, j, n, comBola, prot, rec, assist) {
  const res = _pcs[_pcVez];
  _pcVez ^= 1;
  if (res.cap < n + 1) {
    const cap = Math.max(n + 1, 128);
    res.cap = cap;
    res.xs = new Float64Array(cap); res.zs = new Float64Array(cap); res.rs = new Float64Array(cap);
    res.ss = new Float64Array(cap); res.fs = new Float64Array(cap);
  }
  res.n = n;
  const { xs, zs, rs, ss, fs } = res;
  const k = _kc;
  k.x = j.x; k.z = j.z; k.vx = j.vx; k.vz = j.vz; k.rumo = j.rumo; k.giro = j.giro;
  k.ax = j.ax; k.az = j.az; k.inv = j.inv; k.fase = j.fase;
  xs[0] = k.x; zs[0] = k.z; rs[0] = k.rumo; ss[0] = MD.hypot(k.vx, k.vz); fs[0] = k.fase;
  const mov = j.imag > MAG_DIR;
  const ped = !!(j.cond && j.cond.pedalada);
  const ctx = _ctx;
  ctx.marcador = null; ctx.corpoX = 0; ctx.corpoZ = 0; ctx.pedalada = ped; ctx.bola = null;
  // corte pendente: o corpo segura o rumo até o toque (só nos primeiros ticks)
  const reto = j.cond ? ticksCorteRestantes(j.cond, m.tick) : 0;
  const pbProt = prot ? preverBola(m.bola, n) : null;
  const s0 = MD.hypot(k.vx, k.vz);
  const rv0 = MD.atan2(k.vz, k.vx);
  for (let i = 1; i <= n; i++) {
    const t = i * DT;
    let ix = j.ix, iz = j.iz;
    if (mov) {
      const r = rumoExtrapolado(j.intRumo, j.intW, t);
      ix = MD.cos(r); iz = MD.sin(r);
    }
    if (prot) {
      const tp = Math.min(t, 0.5);
      ctx.marcador = marcadorPrevisto(prot, j.x, j.z, tp, _ctxMarc);
      ctx.corpoX = k.x; ctx.corpoZ = k.z;
      _ctxBola.x = pbProt.xs[i - 1]; _ctxBola.z = pbProt.zs[i - 1];
      ctx.bola = _ctxBola;
    } else ctx.marcador = null;
    const mv = movimentoBase(j, ix, iz, j.imag, j.botoes, comBola, k.rumo, ctx, _mvPrev);
    if (i <= reto && s0 > 1) {
      const rc = rumosCorte(j.cond.corteRumo ?? rv0, MD.atan2(iz, ix), mv.rumoAlvo);
      mv.dx = MD.cos(rc.dir); mv.dz = MD.sin(rc.dir); mv.vel = Math.min(mv.vel, s0); mv.rumoAlvo = rc.tronco;
    }
    if (assist) movimentoAssistido(k, assist, m.tick + i, rec.xs[i], rec.zs[i], j.par, j.ix, j.iz, j.imag, mv);
    else if (rec) { mv.vel = Math.min(mv.vel, VEL_RECEPCAO); mv.rumoAlvo = MD.atan2(rec.zs[i] - k.z, rec.xs[i] - k.x); }
    passoCorpo(k, mv.dx, mv.dz, mv.vel, mv.rumoAlvo, j.par, DT, comBola);
    const s = MD.hypot(k.vx, k.vz);
    const ativa = s > 0.22 || Math.abs(k.giro) > 1.6;
    if (ativa) k.fase += freqPassada(s, comBola) * DT;
    xs[i] = k.x; zs[i] = k.z; rs[i] = k.rumo; ss[i] = s; fs[i] = k.fase;
  }
  return res;
}

// A última bola prevista (Etapa 3, plano 4.3: a previsão da bola é compartilhada no passo e não aloca).
// Dois jogos de vetores que se revezam a cada bola nova (uma resposta antiga continua valendo até a
// SEGUNDA bola nova seguinte; nenhum chamador a guarda tanto), e a bola de trabalho, que fica no último
// tick previsto: a MESMA bola pedida com um horizonte maior continua a conta de onde parou (passoBola é
// função pura do estado, então as posições já calculadas são as mesmas, bit a bit).
// (02/12, o custo da partida) Duas previsões independentes, cada uma com os seus vetores, a sua bola de trabalho e a sua
// chave: a de todos (preverBola) e a do corte do passe na partida (preverBolaCorte, ia-tatica.js pontoDeCorte), que além
// disso DESLIZA pela trajetória já prevista (ver prever).
const CAP_BOLA = 256; // o maior horizonte pedido hoje é 240 (ia.js, enfiada)
// quantos ticks à frente uma bola nova é procurada na trajetória já prevista (a previsão que desliza)
const DESLIZE_MAX = 30;
const novaPrevisao = () => ({
  pbs: [0, 1].map(() => ({ cap: 0, n: -1, res: { xs: null, zs: null, ys: null, rol: null, vx: null, vy: null, vz: null }, vx: null, vy: null, vz: null, wx: null, wy: null, wz: null })),
  vez: 0,
  c: copiarBola({ p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 }, rolando: true }),
  k: { n: -1, rol: false, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, res: null, buf: null },
});
const _prevTodos = novaPrevisao(), _prevCorte = novaPrevisao(), _prevGoleiro = novaPrevisao();

/** Garante capacidade para n + 1 posições (crescendo, copia o que já foi calculado até `ate`). */
function capBola(buf, n, ate) {
  if (buf.cap >= n + 1) return;
  const cap = Math.max(n + 1, CAP_BOLA), r = buf.res;
  const xs = new Float64Array(cap), zs = new Float64Array(cap), ys = new Float64Array(cap), rol = new Uint8Array(cap);
  const vx = new Float64Array(cap), vy = new Float64Array(cap), vz = new Float64Array(cap);
  const wx = new Float64Array(cap), wy = new Float64Array(cap), wz = new Float64Array(cap);
  if (ate >= 0 && r.xs) {
    const k = ate + 1;
    xs.set(r.xs.subarray(0, k)); zs.set(r.zs.subarray(0, k)); ys.set(r.ys.subarray(0, k)); rol.set(r.rol.subarray(0, k));
    vx.set(buf.vx.subarray(0, k)); vy.set(buf.vy.subarray(0, k)); vz.set(buf.vz.subarray(0, k));
    wx.set(buf.wx.subarray(0, k)); wy.set(buf.wy.subarray(0, k)); wz.set(buf.wz.subarray(0, k));
  }
  r.xs = xs; r.zs = zs; r.ys = ys; r.rol = rol; r.vx = vx; r.vy = vy; r.vz = vz;
  buf.vx = vx; buf.vy = vy; buf.vz = vz; buf.wx = wx; buf.wy = wy; buf.wz = wz;
  buf.cap = cap;
}

/** O estado da bola b é, bit a bit, o do tick i previsto no buffer? (a posição, a velocidade, o giro e se rola) */
function estadoNoTick(buf, i, b) {
  const r = buf.res, ig = Object.is;
  return ig(r.xs[i], b.p.x) && ig(r.zs[i], b.p.z) && ig(r.ys[i], b.p.y) && (r.rol[i] === 1) === b.rolando
    && ig(buf.vx[i], b.v.x) && ig(buf.vy[i], b.v.y) && ig(buf.vz[i], b.v.z)
    && ig(buf.wx[i], b.w.x) && ig(buf.wy[i], b.w.y) && ig(buf.wz[i], b.w.z);
}

/** Grava o estado da bola de trabalho no tick i do buffer. */
function gravarTick(buf, i, c) {
  const r = buf.res;
  r.xs[i] = c.p.x; r.zs[i] = c.p.z; r.ys[i] = c.p.y; r.rol[i] = c.rolando ? 1 : 0;
  buf.vx[i] = c.v.x; buf.vy[i] = c.v.y; buf.vz[i] = c.v.z; buf.wx[i] = c.w.x; buf.wy[i] = c.w.y; buf.wz[i] = c.w.z;
}

/**
 * Bola prevista n ticks à frente (física pura): {xs, zs, ys, rol, vx, vy, vz} (rol[i] = 1 se ela rola no tick i; a
 * velocidade no tick i em vx/vy/vz).
 * Os arrays devolvidos são SÓ DE LEITURA, REAPROVEITADOS (valem até a segunda bola nova prevista
 * depois desta) e podem ter mais de n + 1 posições: a mesma bola prevista de novo — a bola livre testa o
 * domínio de cada candidato no mesmo passo, a IA, a condução e a bola alta (acoes.js bolaAltaPassando)
 * também preveem — sai da memória. A chave é o estado que a física lê (posição, velocidade, giro e se
 * rola; a orientação é só do desenho), então a resposta é a mesma conta, bit a bit
 * (tools/hash-igual.mjs); nenhum chamador escreve nos arrays nem os guarda.
 */
export function preverBola(b, n) {
  return prever(_prevTodos, b, n, false);
}

/**
 * A mesma previsão (o mesmo contrato e a mesma conta, bit a bit), numa memória SÓ do corte do passe na partida
 * (ia-tatica.js pontoDeCorte: cada defensor e cada companheiro dele a cada passo com o passe no ar) e que DESLIZA: a bola
 * de agora já está na trajetória prevista no passo anterior (seguiu só a física: nenhum toque, nenhum corpo) — o tick s
 * dela é, bit a bit, este estado — e a previsão é a de lá a partir do tick s; só os ticks do fim se calculam. (02/12, o
 * custo da partida: a conta inteira de 120 ticks a cada passo de passe no ar era ~7% da partida IA × IA.)
 */
export function preverBolaCorte(b, n) {
  return prever(_prevCorte, b, n, true);
}

/**
 * A mesma previsão numa memória SÓ da leitura do chute do goleiro NA PARTIDA (goleiro.js lerChute → preverPassagem), que
 * também desliza: toda bola rápida indo para o gol que não chega à linha era lida de novo a cada passo, 2 × 150 ticks
 * (02/12, ~6% da partida IA × IA). Com a velocidade em vx/vy/vz (o preverPassagem lê a do tick).
 */
export function preverBolaGoleiro(b, n) {
  return prever(_prevGoleiro, b, n, true);
}

function prever(E, b, n, desliza) {
  const k = E.k;
  const p = b.p, v = b.v, w = b.w;
  // Object.is: −0 e +0 são estados diferentes para a conta (atan2 etc.)
  const ig = Object.is;
  const c = E.c;
  let i0;
  if (k.res && k.rol === b.rolando && ig(k.px, p.x) && ig(k.py, p.y) && ig(k.pz, p.z) && ig(k.vx, v.x) && ig(k.vy, v.y)
    && ig(k.vz, v.z) && ig(k.wx, w.x) && ig(k.wy, w.y) && ig(k.wz, w.z)) {
    if (k.n >= n) return k.res;
    // a mesma bola com um horizonte maior: continua do último tick previsto
    capBola(k.buf, n, k.n);
    i0 = k.n + 1;
  } else {
    // a bola nova numa trajetória já prevista (só com `desliza`): procura no buffer da última previsão (s ≥ 1) e no outro
    // (s ≥ 0), até DESLIZE_MAX ticks; achando, copia de lá a partir do tick s. Sem achar, a conta inteira.
    const novo = E.pbs[E.vez];
    let fonte = null, s = -1;
    if (desliza && k.buf) {
      for (const bf of [k.buf, k.buf === E.pbs[0] ? E.pbs[1] : E.pbs[0]]) {
        const ate = Math.min(bf.n, DESLIZE_MAX);
        for (let i = bf === k.buf ? 1 : 0; i <= ate; i++) if (estadoNoTick(bf, i, b)) { fonte = bf; s = i; break; }
        if (fonte) break;
      }
    }
    E.vez ^= 1;
    if (fonte) {
      const resto = fonte.n - s;
      if (fonte === novo) {
        if (s > 0) {
          const r = novo.res, e = fonte.n + 1;
          r.xs.copyWithin(0, s, e); r.zs.copyWithin(0, s, e); r.ys.copyWithin(0, s, e); r.rol.copyWithin(0, s, e);
          novo.vx.copyWithin(0, s, e); novo.vy.copyWithin(0, s, e); novo.vz.copyWithin(0, s, e);
          novo.wx.copyWithin(0, s, e); novo.wy.copyWithin(0, s, e); novo.wz.copyWithin(0, s, e);
        }
        capBola(novo, n, resto);
      } else {
        capBola(novo, Math.max(n, resto), -1);
        const r = novo.res, f = fonte.res, e = fonte.n + 1;
        r.xs.set(f.xs.subarray(s, e)); r.zs.set(f.zs.subarray(s, e)); r.ys.set(f.ys.subarray(s, e)); r.rol.set(f.rol.subarray(s, e));
        novo.vx.set(fonte.vx.subarray(s, e)); novo.vy.set(fonte.vy.subarray(s, e)); novo.vz.set(fonte.vz.subarray(s, e));
        novo.wx.set(fonte.wx.subarray(s, e)); novo.wy.set(fonte.wy.subarray(s, e)); novo.wz.set(fonte.wz.subarray(s, e));
      }
      novo.n = resto;
      // a bola de trabalho no último tick já previsto (o estado gravado, exato)
      const r = novo.res;
      c.p.x = r.xs[resto]; c.p.y = r.ys[resto]; c.p.z = r.zs[resto]; c.rolando = r.rol[resto] === 1;
      c.v.x = novo.vx[resto]; c.v.y = novo.vy[resto]; c.v.z = novo.vz[resto]; c.w.x = novo.wx[resto]; c.w.y = novo.wy[resto]; c.w.z = novo.wz[resto];
      i0 = resto + 1;
    } else {
      capBola(novo, n, -1);
      c.p.x = p.x; c.p.y = p.y; c.p.z = p.z; c.v.x = v.x; c.v.y = v.y; c.v.z = v.z;
      c.w.x = w.x; c.w.y = w.y; c.w.z = w.z; // (a orientação q é só do desenho: a física não a lê)
      c.rolando = b.rolando;
      gravarTick(novo, 0, c);
      i0 = 1;
    }
    k.rol = b.rolando; k.px = p.x; k.py = p.y; k.pz = p.z; k.vx = v.x; k.vy = v.y; k.vz = v.z;
    k.wx = w.x; k.wy = w.y; k.wz = w.z; k.res = novo.res; k.buf = novo;
  }
  const buf = k.buf;
  for (let i = i0; i <= n; i++) {
    passoBola(c, null);
    gravarTick(buf, i, c);
  }
  k.n = buf.n = i0 - 1 > n ? i0 - 1 : n;
  return k.res;
}

/** Situação dos pés pela fase (para previsão): o pé p está no chão? (sem alocar) */
function apoioPrevisto(fase, s, p) {
  return faseLocal(fase, p) < 2 * cargaPassada(s);
}

/** A bola (bx,bz) está no alcance de um pé do corpo (x,z,rumo)? */
export function noAlcance(x, z, rumo, bx, bz, by, relaxado) {
  if (by > 0.45) return false;
  const hx = MD.cos(rumo), hz = MD.sin(rumo);
  const dx = bx - x, dz = bz - z;
  const fr = dx * hx + dz * hz;
  const la = -dx * hz + dz * hx;
  const d = MD.hypot(dx, dz);
  // no domínio vale a parte de dentro/fora do pé, de lado
  if (relaxado) return d <= CONDUCAO.alcance && fr >= -0.3 && Math.abs(la) <= 0.68;
  return d <= CONDUCAO.alcance && fr >= CONDUCAO.alcanceFrente && Math.abs(la) <= 0.55;
}

/**
 * Procura o primeiro tick (a partir de `lead`) em que um pé pode tocar a bola: o pé está no
 * balanço, o outro no chão, e a bola no alcance. Devolve {i, pe} ou null. recFrente: prevê o
 * corpo com a regra da recepção de frente (preverCorpo rec). assist: com o plano da recepção assistida.
 */
export function procurarOportunidade(m, j, lead, max, comBola, prot, relaxado, recFrente, assist) {
  const pb = preverBola(m.bola, max);
  const pc = preverCorpo(m, j, max, comBola, prot, recFrente || assist ? pb : null, assist);
  for (let i = Math.max(1, lead); i <= max; i++) {
    if (!noAlcance(pc.xs[i], pc.zs[i], pc.rs[i], pb.xs[i], pb.zs[i], pb.ys[i], relaxado)) continue;
    const ap0 = apoioPrevisto(pc.fs[i], pc.ss[i], 0), ap1 = apoioPrevisto(pc.fs[i], pc.ss[i], 1);
    let pe = -1;
    if (ap0 !== ap1) pe = ap0 ? 1 : 0;
    else if (ap0 && ap1) {
      // os dois no chão: na condução, o pé que a passada tira do chão primeiro (o de trás);
      // no domínio, o do lado da bola
      pe = relaxado ? ladoDaBola(pc.xs[i], pc.zs[i], pc.rs[i], pb.xs[i], pb.zs[i]) : (faseLocal(pc.fs[i], 1) > faseLocal(pc.fs[i], 0) ? 1 : 0);
    }
    else if (relaxado) pe = ladoDaBola(pc.xs[i], pc.zs[i], pc.rs[i], pb.xs[i], pb.zs[i]);
    if (pe < 0) continue;
    return { i, pe, bx: pb.xs[i], bz: pb.zs[i] };
  }
  return null;
}

function ladoDaBola(x, z, rumo, bx, bz) {
  const la = -(bx - x) * MD.sin(rumo) + (bz - z) * MD.cos(rumo);
  return la >= 0 ? 1 : 0; // direita (+z local) = pé direito
}

/** Velocidade pedida agora (referência para replanejar). */
function velPedida(j, comBola) {
  return velocidadeDesejada(j.par, j.imag, temBotao(j, BOTAO.CORRER), temBotao(j, BOTAO.MOD), comBola);
}

function marcarReferencia(m, j, prot) {
  const c = j.cond;
  c.ref = {
    tick: m.tick, intRumo: j.intRumo, intW: j.intW, vel: velPedida(j, true),
    mod: temBotao(j, BOTAO.MOD), prot: !!prot, mov: j.imag > MAG_DIR,
  };
}

/**
 * Planeja onde a bola deve estar no próximo toque: prevê o corpo até o tick em que o pé do
 * próximo toque estará no balanço (com o outro no chão) e mira à frente dele.
 * forcarI: força o tick do próximo toque (≤ previsão).
 */
function planejarAlvo(m, j, pe, passos, pc, prot, curta, forcarI, dominio, orientado) {
  const b = m.bola;
  const H = pc.n;
  const apoio = 1 - pe;
  const nApoio = j.pes[apoio].apoio ? j.pes[apoio].faseApoio : apoio + 2 * Math.floor((j.fase - apoio) / 2);
  const minI = Math.ceil(CONDUCAO.intervaloMin / DT);
  let iN = -1;
  let proxPe = passos === 2 ? pe : apoio;
  if (forcarI) {
    // tick forçado (antes de o corpo alcançar a bola, ou no intervalo mínimo freando): cai num
    // tick em que a passada prevista deixa um pé livre com o outro no chão — senão o toque
    // marcado caía na fase de voo da corrida, não saía, e a bola ia embora. O mais perto do
    // forçado, antes dele se o forçado é o limite do corpo alcançar a bola.
    iN = Math.max(minI, Math.min(H, forcarI));
    const v = tickComPeLivre(pc, iN, minI, H, forcarI > minI);
    if (v) { iN = v.i; proxPe = v.pe; }
  } else {
    for (let i = minI; i <= H; i++) {
      const carga = cargaPassada(pc.ss[i]);
      const alvoFase = nApoio + passos + CONDUCAO.faseToque * 2 * carga;
      if (pc.fs[i] >= alvoFase) { iN = i; break; }
    }
    if (iN < 0) iN = H; // corpo parado: a bola para no ponto e espera
    // protegendo, a sola mexe na bola pelo menos a cada PROT_INTERVALO (o marcador gira em
    // volta e a bola tem que continuar do lado de lá), mesmo com o corpo quase parado
    if (prot) iN = Math.max(minI, Math.min(iN, PROT_INTERVALO));
  }
  const xN = pc.xs[iN], zN = pc.zs[iN], rN = pc.rs[iN], sN = pc.ss[iN];
  const hx = MD.cos(rN), hz = MD.sin(rN);
  const lado = proxPe === 0 ? -1 : 1;
  let tx, tz;
  if (prot) {
    const mp = marcadorPrevisto(prot, j.x, j.z, Math.min(iN * DT, 0.5));
    let ux = xN - mp.x, uz = zN - mp.z;
    const ul = MD.hypot(ux, uz) || 1;
    ux /= ul; uz /= ul;
    // andando protegendo: o grupo anda pelo analógico no passo de proteção até o próximo
    // toque (a partir de onde o corpo está AGORA: sem realimentar a corrida atrás da bola)
    const w = andarProtegendo(j.ix, j.iz, j.imag, velPedida(j, true), -ux, -uz);
    const bx0 = w.v > 0 ? j.x + w.wx * w.v * iN * DT : xN, bz0 = w.v > 0 ? j.z + w.wz * w.v * iN * DT : zN;
    // a sola também não gira a bola em volta do corpo mais rápido que o giro de proteção
    const aAgora = MD.atan2(b.p.z - j.z, b.p.x - j.x);
    const aQuer = MD.atan2(uz, ux);
    const aBola = aAgora + clamp(difAng(aAgora, aQuer), -giroProtecao(j) * iN * DT, giroProtecao(j) * iN * DT);
    tx = bx0 + MD.cos(aBola) * CONDUCAO.protecaoOfs;
    tz = bz0 + MD.sin(aBola) * CONDUCAO.protecaoOfs;
  } else {
    const fr = ofsFrente(sN, curta);
    tx = xN + hx * fr + (-hz) * lado * CONDUCAO.ofsLado;
    tz = zN + hz * fr + hx * lado * CONDUCAO.ofsLado;
  }
  let dx = tx - b.p.x, dz = tz - b.p.z;
  let dist = MD.hypot(dx, dz);
  // CORTE (a bola iria longe do rumo pedido, correndo): a bola sai NA DIREÇÃO PEDIDA (±20°)
  // e o próximo toque é marcado no ponto dessa linha mais perto de onde o pé vai estar. Sem
  // isso o embalo do corpo mandaria a bola na diagonal.
  let tolerancia = CONDUCAO.desvioReplanejar;
  if (!prot && (tipoCorte(j, dx, dz) || (dominio && j.imag > 0.3))) {
    const aPed = orientado != null ? orientado : MD.atan2(j.iz, j.ix);
    let melhor = null;
    // domínio orientado da recepção assistida: a bola sai na direção pedida (orientado, rad) e só entorta (até
    // ±5°) o que precisa para passar a ≤ DO.lado de onde o pé vai estar no próximo toque (o erro do 1º toque
    // vem do atributo; a recepção já pôs a bola do lado para onde ele vai — recepcao.js ladoDoToque); no
    // corte e no domínio da IA, a linha (±20°) que mais se aproxima desse ponto (pedido do dono, 10/10: o 1º
    // toque saía até 40° fora do analógico quando o corpo ainda ia virar)
    for (let k = -8; k <= 8; k++) {
      const a = aPed + k * 0.04363; // passos de 2,5°
      const ux = MD.cos(a), uz = MD.sin(a);
      const sProj = (tx - b.p.x) * ux + (tz - b.p.z) * uz;
      if (sProj < 0.15) continue;
      const e = Math.abs(-(tx - b.p.x) * uz + (tz - b.p.z) * ux);
      const custo = orientado != null ? Math.max(0, e - DO.lado) + DO.entorta * Math.abs(k) * 0.04363 : e + 0.15 * Math.abs(k) * 0.04363;
      if (orientado != null && Math.abs(k) > DO.kmax) continue;
      if (!melhor || custo < melhor.custo) melhor = { custo, e, ux, uz, sProj };
    }
    const sv = MD.hypot(j.vx, j.vz);
    const paraTras = sv > CORTE_VEMBALO && Math.abs(difAng(MD.atan2(j.vz, j.vx), aPed)) > CORTE_ANG_MAX;
    if (melhor && !dominio && paraTras && !linhaAlcancavel(b, melhor, iN, pc)) {
      // corte para trás do corpo embalado (mais de ~95° do sentido da corrida): o corpo não
      // alcança a bola rolando na linha pedida (±20°) em até CORTE_ALCANCE_T. A bola sai na
      // direção mais perto da pedida em que o corpo ainda a alcança — ela vira junto com o corpo
      // nos toques seguintes, em vez de fugir dele. (Até ~95° a linha pedida vale sempre: o corte
      // de 90° correndo responde em ≤ 0,4 s — teste-cortes.)
      melhor = null;
      for (let k = 9; k <= 36 && !melhor; k++) {
        for (const sg of [1, -1]) {
          const a = aPed + sg * k * 0.04363;
          const ux = MD.cos(a), uz = MD.sin(a);
          const sProj = (tx - b.p.x) * ux + (tz - b.p.z) * uz;
          if (sProj < 0.15) continue;
          const e = Math.abs(-(tx - b.p.x) * uz + (tz - b.p.z) * ux);
          const cand = { custo: e, e, ux, uz, sProj };
          if ((!melhor || e < melhor.e) && linhaAlcancavel(b, cand, iN, pc)) melhor = cand;
        }
      }
    }
    if (!melhor && orientado != null) {
      // o ponto do próximo toque não fica à frente da bola nessa linha (o corpo ainda vai virar para lá):
      // a bola sai mesmo assim na linha do analógico, curta, e o corpo vai com ela
      const ux = MD.cos(aPed), uz = MD.sin(aPed);
      melhor = { custo: 0, e: 0, ux, uz, sProj: DO.curto };
    }
    // domínio orientado: a bola anda pelo menos DO.curto na linha (o toque que só amortece não leva
    // a bola para o lado pedido)
    if (melhor && orientado != null && melhor.sProj < DO.curto) melhor.sProj = DO.curto;
    if (melhor) {
      dx = melhor.ux * melhor.sProj; dz = melhor.uz * melhor.sProj;
      tx = b.p.x + dx; tz = b.p.z + dz;
      dist = melhor.sProj;
      // o pé vai encontrar a bola a ~e da linha: não replaneja por isso
      tolerancia = Math.max(tolerancia, melhor.custo + 0.12);
    }
  }
  return { iN, proxPe, tx, tz, dx, dz, dist, tolerancia, violacao: -1, folgaMax: 0 };
}

/** Pé que pode tocar no tick i da previsão (um no ar e o outro no chão; os dois no chão: o
 * que a passada tira primeiro) ou -1 (fase de voo). */
function peLivrePrevisto(pc, i) {
  const ap0 = apoioPrevisto(pc.fs[i], pc.ss[i], 0), ap1 = apoioPrevisto(pc.fs[i], pc.ss[i], 1);
  if (ap0 !== ap1) return ap0 ? 1 : 0;
  if (ap0 && ap1) return faseLocal(pc.fs[i], 1) > faseLocal(pc.fs[i], 0) ? 1 : 0;
  return -1;
}

/**
 * Tick com um pé livre na previsão perto de i0 (em [iMin, iMax]): primeiro i0 e, se antes,
 * para trás até iMin; depois para a frente. Devolve {i, pe} ou null.
 */
function tickComPeLivre(pc, i0, iMin, iMax, antes) {
  let pe = peLivrePrevisto(pc, i0);
  if (pe >= 0) return { i: i0, pe };
  if (antes) for (let i = i0 - 1; i >= iMin; i--) { pe = peLivrePrevisto(pc, i); if (pe >= 0) return { i, pe }; }
  for (let i = i0 + 1; i <= iMax; i++) { pe = peLivrePrevisto(pc, i); if (pe >= 0) return { i, pe }; }
  return null;
}

// O toque (executarToque) pede a MESMA velocidade de saída (velParaDistancia: busca binária com ~35
// rolagens inteiras da bola) e a mesma rolagem até 4 vezes por plano — semUltrapassar, desvioDoArco, de
// novo e a velocidade do toque. Memória das últimas respostas (Etapa 3, plano 4.3: o passo do toque era
// o pico do p95): as mesmas contas, na mesma ordem, bit a bit.
const _vdD = new Float64Array(4), _vdN = new Float64Array(4), _vdV = new Float64Array(4);
let _vdUsados = 0, _vdProx = 0;
/** velParaDistancia(d, n) com memória das 4 últimas (d, n). */
function velDist(d, n) {
  for (let i = 0; i < _vdUsados; i++) if (Object.is(_vdD[i], d) && _vdN[i] === n) return _vdV[i];
  const v = velParaDistancia(d, n);
  _vdD[_vdProx] = d; _vdN[_vdProx] = n; _vdV[_vdProx] = v;
  _vdProx = (_vdProx + 1) & 3;
  if (_vdUsados < 4) _vdUsados++;
  return v;
}
// distância rolada até o fim de cada tick saindo a v0 (subpasso a subpasso, como a física): guardada
// para a última v0 e estendida quando um horizonte maior é pedido
const _rol = { v0: NaN, n: 0, s: 0, d: 0, ds: new Float64Array(128) };
/** d[i] = distância rolada no fim do tick i (1..n) saindo a v0. Vetor reaproveitado, só de leitura. */
function rolagem(v0, n) {
  const r = _rol;
  if (!Object.is(r.v0, v0)) { r.v0 = v0; r.n = 0; r.s = v0; r.d = 0; }
  if (r.n < n) {
    if (r.ds.length < n + 1) { const ds = new Float64Array(Math.max(n + 1, 2 * r.ds.length)); ds.set(r.ds); r.ds = ds; }
    let s = r.s, d = r.d;
    const ds = r.ds;
    for (let i = r.n + 1; i <= n; i++) {
      for (let k = 0; k < SUBPASSOS_BOLA; k++) { s = proxVelRolando(s, DT_BOLA); d += s * DT_BOLA; }
      ds[i] = d;
    }
    r.s = s; r.d = d; r.n = n;
  }
  return r.ds;
}

/**
 * A bola, tocada na linha (ux, uz) para rolar sProj até o tick iN, entra no alcance do pé do
 * corpo previsto (pc) em algum tick depois do intervalo mínimo e em até CORTE_ALCANCE_T?
 */
function linhaAlcancavel(b, linha, iN, pc) {
  const { ux, uz, sProj } = linha;
  const minI = Math.ceil(CONDUCAO.intervaloMin / DT);
  const nMax = Math.min(pc.n, Math.round(CORTE_ALCANCE_T / DT));
  const ds = rolagem(velDist(sProj, iN), nMax);
  for (let i = 1; i <= nMax; i++) {
    if (i < minI) continue;
    const d = ds[i];
    if (noAlcance(pc.xs[i], pc.zs[i], pc.rs[i], b.p.x + ux * d, b.p.z + uz * d, 0.11)) return true;
  }
  return false;
}

/**
 * A bola, rolando até o alvo, fica sempre à frente do corpo previsto? (o corpo não pode
 * passar por cima da bola entre dois toques). Marca plano.violacao com o 1º tick ruim.
 */
function semUltrapassar(b, plano, pc) {
  const { iN, dist } = plano;
  if (dist < 0.05) return true;
  const ux = plano.dx / dist, uz = plano.dz / dist;
  const ds = rolagem(velDist(dist, iN), iN - 1);
  plano.folgaMax = 0;
  for (let i = 1; i < iN; i++) {
    const d = ds[i];
    const bx = b.p.x + ux * d, bz = b.p.z + uz * d;
    const ex = bx - pc.xs[i], ez = bz - pc.zs[i];
    const fr = ex * MD.cos(pc.rs[i]) + ez * MD.sin(pc.rs[i]);
    if (fr < 0.14 || ex * ex + ez * ez < 0.04) { plano.violacao = i; return false; }
    if (fr > plano.folgaMax) plano.folgaMax = fr;
  }
  return true;
}

/**
 * Quanto a bola, rolando reta até o alvo, fica de lado em relação ao corpo previsto (pelo rumo
 * dele) até o próximo toque: numa curva fechada a bola segue reta e o corpo faz o arco.
 */
function desvioDoArco(b, plano, pc) {
  const { iN, dist } = plano;
  if (dist < 0.05) return 0;
  const ux = plano.dx / dist, uz = plano.dz / dist;
  const ds = rolagem(velDist(dist, iN), iN - 1);
  let dm = 0;
  for (let i = 1; i < iN; i++) {
    const d = ds[i];
    const ex = b.p.x + ux * d - pc.xs[i], ez = b.p.z + uz * d - pc.zs[i];
    const la = Math.abs(-ex * MD.sin(pc.rs[i]) + ez * MD.cos(pc.rs[i]));
    if (la > dm) dm = la;
  }
  return dm;
}

/**
 * Passos até o próximo toque (condução curta, 12/10): pela velocidade do corpo (CONDUCAO.passosPorToque), 1 ou 2 —
 * no meio da tabela os dois se alternam pela difusão do erro (o resto fica em c.restoPassos; sem sorteio, a mesma
 * regra para o humano e para a IA). Um toque por passada (2), como antes, no domínio, na inversão do corpo, na
 * freada (pede 1 m/s a menos do que corre), com o analógico além de angRitmo do sentido da corrida (o giro e o corte
 * pedem o toque no tempo de antes: com toque a cada passo a deriva do giro de 180° ia a 1,9 m) e com passe ou chute
 * carregando.
 */
function passosDoToque(j, c, s, dom) {
  if (dom || j.inv || velPedida(j, true) < s - 1.0 || j.carga > 0 || j.pedido
    || (s > 1 && j.imag > MAG_DIR && Math.abs(difAng(MD.atan2(j.vz, j.vx), MD.atan2(j.iz, j.ix))) > CONDUCAO.angRitmo)) {
    c.restoPassos = 0;
    return 2;
  }
  const acc = c.restoPassos + tabela(CONDUCAO.passosPorToque, s, 1);
  const n = acc >= 1.5 ? 2 : 1;
  c.restoPassos = acc - n;
  return n;
}

/**
 * Executa o toque agora (tick atual, antes de integrar a bola). Planeja o próximo.
 * tipo: 'conducao' | 'dominio' | 'ajuste' | 'protecao' (a puxada de sola é executarPuxada)
 */
export function executarToque(m, j, pe, tipo, freio = false) {
  // domínio da IA embalada (só na partida): o 1º toque com o corpo seguindo a corrida (CONDUCAO.dominioIA)
  const s0 = MD.hypot(j.vx, j.vz);
  if (tipo !== 'dominio' || !m.partida || j.porHumano || s0 < CONDUCAO.dominioIA.vMin || recepcaoAtiva(m, j)) {
    executarToqueCom(m, j, pe, tipo, freio);
    return;
  }
  const ix = j.ix, iz = j.iz, imag = j.imag, intRumo = j.intRumo, intW = j.intW, botoes = j.botoes;
  const ux = j.vx / s0, uz = j.vz / s0;
  j.ix = ux; j.iz = uz; j.intRumo = MD.atan2(uz, ux); j.intW = 0;
  j.botoes = botoes & ~(BOTAO.CORRER | BOTAO.MOD);
  j.imag = magParaVelocidade(j.par, s0);
  if (j.imag >= 1 && velocidadeDesejada(j.par, 1, false, false, true) < s0) j.botoes |= BOTAO.CORRER;
  executarToqueCom(m, j, pe, tipo, freio);
  j.ix = ix; j.iz = iz; j.imag = imag; j.intRumo = intRumo; j.intW = intW; j.botoes = botoes;
}

/** Inclinação do analógico (0–1, sem CORRER) que pede a velocidade v com a bola (velocidadeDesejada), por bisseção. */
export function magParaVelocidade(par, v) {
  if (velocidadeDesejada(par, 1, false, false, true) <= v) return 1;
  let a = 0, b = 1;
  for (let k = 0; k < 24; k++) { const c = 0.5 * (a + b); if (velocidadeDesejada(par, c, false, false, true) < v) a = c; else b = c; }
  return 0.5 * (a + b);
}

function executarToqueCom(m, j, pe, tipo, freio) {
  const c = j.cond;
  const b = m.bola;
  c.cortePendente = null;
  const prot = emProtecao(m, j);
  const curta = temBotao(j, BOTAO.MOD);
  const H = Math.round(CONDUCAO.horizonte / DT);
  const pc = preverCorpo(m, j, H, true, prot);
  const sAgora0 = MD.hypot(j.vx, j.vz);
  // um toque por passada; se o corpo for passar a bola no meio do caminho (freada forte),
  // toca a cada passo — como quem freia com a bola
  const dom = tipo === 'dominio';
  // domínio orientado da recepção assistida: o analógico do humano é a direção do 1º toque (o da IA é o
  // movimento dela, e o domínio da IA fica como era). Embalado (mais que DO.vLivre m/s), o 1º toque sai no
  // máximo anguloEmbalado(v) do sentido da corrida, para o lado do analógico: a bola mandada para trás ou de
  // lado fugia do corpo que ainda corre (contraprova de 10/10: o 1º toque saía 137–171° do analógico e a bola
  // ficava a 1,3–2,1 m do pé); o corpo vira com ela na condução
  let ori = null;
  if (dom && recepcaoAtiva(m, j) && j.imag > 0.3) {
    ori = MD.atan2(j.iz, j.ix);
    const sv = MD.hypot(j.vx, j.vz);
    if (sv > DO.vLivre) {
      const aV = MD.atan2(j.vz, j.vx), lim = anguloEmbalado(sv);
      const d = difAng(aV, ori);
      if (d > lim || d < -lim) ori = aV + clamp(d, -lim, lim);
    }
  }
  // passos até o próximo toque: 1 na condução curta (MOD) e na proteção; senão pela velocidade (passosDoToque)
  const passos = prot || curta ? 1 : passosDoToque(j, c, sAgora0, dom);
  let plano = planejarAlvo(m, j, pe, passos, pc, prot, curta, 0, dom, ori);
  // um toque por passada que deixaria a bola abrir demais (saindo do parado) vira toque a cada passo: assim ela
  // está sempre ao alcance de um corte pedido no meio do caminho; e numa curva fechada, se a
  // bola rolando reta se afastaria demais do arco do corpo até o próximo toque
  // (curva = o analógico girando de forma contínua; um gesto brusco não conta)
  const curvando = Math.abs(j.intW) > 0.3;
  if (!prot && !curta && passos === 2 && (!semUltrapassar(b, plano, pc) || plano.folgaMax > CONDUCAO.folgaMax || (curvando && desvioDoArco(b, plano, pc) > CONDUCAO.arcoMax))) {
    plano = planejarAlvo(m, j, pe, 1, pc, prot, curta, 0, dom, ori);
  }
  if (!semUltrapassar(b, plano, pc)) {
    // nem a cada passo: marca o próximo toque antes do ponto em que o corpo alcançaria a bola.
    // Se isso cair antes do intervalo mínimo FREANDO (soltou o analógico ou pediu bem menos
    // velocidade), marca no intervalo mínimo e mira à frente de onde o corpo vai estar: a bola
    // sai mais rápida que o corpo freando (em vez de rolar devagar até o fim da previsão e ser
    // atropelada). Virando, não: a bola mais forte fugiria do corpo que está fazendo a curva.
    const iv = plano.violacao, minI = Math.ceil(CONDUCAO.intervaloMin / DT);
    if (iv > minI) plano = planejarAlvo(m, j, pe, 1, pc, prot, curta, iv, dom, ori);
    else if (velPedida(j, true) < sAgora0 - 1.0) plano = planejarAlvo(m, j, pe, 1, pc, prot, curta, minI, dom, ori);
  }
  let { iN, proxPe, tx, tz, dx, dz, dist, tolerancia } = plano;
  // TOQUE DE FREIO (gesto do analógico ainda pela borda no tick do toque): a bola sai no sentido da corrida e para
  // onde o corpo para — s²/(2·freioGiro) à frente dele, mais o ponto do toque — pela mesma conta da rolagem
  // (velParaParar); o próximo toque, com o analógico já no fim do gesto, leva a bola para o lado novo
  let parar = false;
  if (freio && !dom && !prot && !curta && sAgora0 > 2.5) {
    const av = MD.atan2(j.vz, j.vx), ux = MD.cos(av), uz = MD.sin(av);
    const dPara = sAgora0 * sAgora0 / (2 * j.par.freioGiro) + ofsFrente(sAgora0, false);
    const pr = Math.max(0.05, (j.x + ux * dPara - b.p.x) * ux + (j.z + uz * dPara - b.p.z) * uz);
    parar = true; dx = ux * pr; dz = uz * pr; dist = pr; tx = b.p.x + dx; tz = b.p.z + dz;
  }
  // o toque não manda a bola na placa (o roteiro do teste-perda leva o condutor para fora do campo a 6–7 m/s): com o
  // alvo além dela, a bola sai para parar antes dela (a mesma conta da rolagem) — antes ela batia e voltava de lado
  // e o corpo, invertendo, ficava até 1,7 s longe dela
  if (!prot && dist > 0.05) {
    const lim = ateAPlaca(b.p.x, b.p.z, dx / dist, dz / dist);
    if (lim < dist) { const k = Math.max(0.02, lim) / dist; dx *= k; dz *= k; dist *= k; tx = b.p.x + dx; tz = b.p.z + dz; parar = true; }
  }
  const apoio = 1 - pe;
  const hx = MD.cos(pc.rs[iN]), hz = MD.sin(pc.rs[iN]);
  // erro do toque: cresce com a velocidade e cai com o atributo
  const attr = tipo === 'dominio' ? j.par.attr.controle : j.par.attr.drible;
  const sAgora = MD.hypot(j.vx, j.vz);
  let sigAng = lerp(CONDUCAO.erroAngRuim, CONDUCAO.erroAngBase, attr / 100) * (1 + 0.3 * (sAgora / 7) * (sAgora / 7)) * (curta ? 0.7 : 1);
  let sigVel = lerp(CONDUCAO.erroVelRuim, CONDUCAO.erroVelBase, attr / 100);
  if (tipo === 'dominio') {
    const sIn = MD.hypot(b.v.x, b.v.z);
    const q = CONDUCAO;
    const pressao = (() => { const a = adversarioMaisPerto(m, j); return a && a.d < q.dominioPressaoDist ? 1.6 : 1; })();
    const dif = (1 + Math.max(0, sIn - 6) / q.dominioVRef) * pressao;
    // entre fraco.ate e craque.desde, a conta publicada; acima, o erro cai mais depressa até craque.ang/vel no
    // 100 — o bom domina mais limpo (pedido do dono, 10/10: "controle de bola melhor"); abaixo de fraco.ate,
    // cresce mais depressa até fraco.ang/vel no 0
    const C = q.dominioCraque, F = q.dominioFraco;
    if (attr < F.ate) {
      // abaixo de F.ate (nenhum titular dos dois elencos: o menor controle é 59), o fraco espirra mais
      const u = (F.ate - Math.max(0, attr)) / F.ate;
      sigAng = lerp(lerp(q.dominioErroAng.ruim, q.dominioErroAng.bom, F.ate / 100), F.ang, u) * dif;
      sigVel = lerp(lerp(q.dominioErroVel.ruim, q.dominioErroVel.bom, F.ate / 100), F.vel, u) * dif;
    } else if (attr <= C.desde) {
      sigAng = lerp(q.dominioErroAng.ruim, q.dominioErroAng.bom, attr / 100) * dif;
      sigVel = lerp(q.dominioErroVel.ruim, q.dominioErroVel.bom, attr / 100) * dif;
    } else {
      const u = Math.min(1, (attr - C.desde) / (100 - C.desde));
      sigAng = lerp(lerp(q.dominioErroAng.ruim, q.dominioErroAng.bom, C.desde / 100), C.ang, u) * dif;
      sigVel = lerp(lerp(q.dominioErroVel.ruim, q.dominioErroVel.bom, C.desde / 100), C.vel, u) * dif;
    }
  }
  const ea = normal(m.rng) * sigAng;
  const ev = normal(m.rng) * sigVel;
  if (dist > 1e-4) { dx /= dist; dz /= dist; } else { dx = hx; dz = hz; dist = 0; }
  const ca = MD.cos(ea), sa = MD.sin(ea);
  const ddx = dx * ca - dz * sa, ddz = dx * sa + dz * ca;
  // protegendo parado, a bola é rolada de leve com a sola e para no ponto (não foge do corpo);
  // andando, chega ao ponto no próximo toque, no passo de proteção (sem disparar)
  let vBase;
  if (parar) vBase = velParaParar(dist);
  else if (!prot) vBase = velDist(dist, iN);
  else if (j.imag > MAG_DIR) vBase = Math.min(velDist(dist, iN), CONDUCAO.vProtecao * 1.6);
  else vBase = velParaParar(dist);
  let v0 = vBase * Math.max(0.5, 1 + ev);
  v0 = Math.min(v0, 14);
  chutarRasteiro(b, ddx * v0, ddz * v0);
  c.ult = { tick: m.tick, pe, bx: b.p.x, bz: b.p.z, dx: ddx, dz: ddz, v: v0, tipo };
  c.toque = { tick: m.tick + iN, pe: proxPe, bx: tx, bz: tz, tipo: 'conducao', tol: tolerancia };
  c.busca = false;
  c.longeDesde = -1;
  c.nToques++;
  marcarReferencia(m, j, prot);
  m.posse = j.id;
  m.eventos.push({ tipo: 'toque', id: j.id, pe, modo: tipo, v: v0 });
  if (m.log) m.log.push({ t: m.tick, id: j.id, pe, tipo, bx: b.p.x, bz: b.p.z, dx: ddx, dz: ddz, v: v0, ir: j.intRumo, s: sAgora, apoio: j.pes[apoio].apoio });
}

const CORTE_MAX = 15; // ticks (0,25 s) no máximo segurando o rumo à espera do toque
const DO = CONDUCAO.dominioOrientado;
/**
 * Maior ângulo entre o 1º toque e o sentido da corrida que o corpo a v m/s acompanha (o "directional first
 * touch" limitado pelo embalo): 90° a DO.vLado m/s, caindo DO.queda rad por m/s até DO.angMin.
 */
export function anguloEmbalado(v) {
  return clamp(1.5707963267948966 - (v - DO.vLado) * DO.queda, DO.angMin, 3.141592653589793);
}
/** A conta inversa: a velocidade (m/s) em que anguloEmbalado chega a th rad (Infinity até DO.angMin; ≥ 0). */
export function velocidadeParaAngulo(th) {
  if (th <= DO.angMin) return Infinity;
  return Math.max(0, DO.vLado + (1.5707963267948966 - th) / DO.queda);
}
// Segurando o rumo à espera do toque do corte, o corpo já começa a ir para o lado pedido (a
// velocidade até CORTE_DESVIO do rumo em que estava; o tronco até CORTE_TRONCO): responde ao
// comando sem tirar a bola do alcance do pé.
const CORTE_DESVIO = 0.2;  // rad (~11°)
const CORTE_TRONCO = 0.6;  // rad (~34°)
const CORTE_ANG_MAX = 1.66; // rad (~95°) — corte mais fechado que isso, embalado, é "para trás"
const CORTE_VEMBALO = 5.0;  // m/s — embalado
const CORTE_ALCANCE_T = 0.5; // s — o corpo tem que alcançar a bola na linha do corte em até isso

/** Direção (rad) e rumo do tronco segurando o corte a partir do rumo da corrida rc. */
function rumosCorte(rc, aPed, rumoAlvo) {
  return {
    dir: rc + clamp(difAng(rc, aPed), -CORTE_DESVIO, CORTE_DESVIO),
    tronco: rc + clamp(difAng(rc, rumoAlvo), -CORTE_TRONCO, CORTE_TRONCO),
  };
}

export function ticksCorteRestantes(c, tick) {
  if (c.cortePendente == null) return 0;
  return Math.max(0, CORTE_MAX - (tick - c.cortePendente));
}

/** O pedido é um corte em relação a para onde a bola (ou o corpo) está indo? */
function tipoCorte(j, dx, dz) {
  // a bola iria (dx,dz) longe demais do rumo pedido — a bola tem que seguir o analógico
  if (j.imag < 0.3) return false;
  const s = MD.hypot(j.vx, j.vz);
  if (s < 2.5) return false;
  if (MD.hypot(dx, dz) < 0.05) return false;
  const d = Math.abs(difAng(MD.atan2(dz, dx), MD.atan2(j.iz, j.ix)));
  return d > 0.35 && d < 1.92;
}

/** Precisa antecipar o toque? (o analógico mudou, a velocidade pedida mudou, etc.) */
function precisaReplanejar(m, j, prot) {
  const c = j.cond, r = c.ref;
  if (!r) return true;
  const mov = j.imag > MAG_DIR;
  if (mov !== r.mov) return true;
  if (temBotao(j, BOTAO.MOD) !== r.mod) return true;
  if (!!prot !== r.prot) return true;
  if (Math.abs(velPedida(j, true) - r.vel) > 1.2) return true;
  if (mov) {
    const esp = rumoExtrapolado(r.intRumo, r.intW, (m.tick - r.tick) * DT);
    if (Math.abs(difAng(esp, j.intRumo)) > CONDUCAO.angReplanejar) return true;
  }
  if (c.bolaDesviada) return true;
  // o corpo está alcançando a bola antes da hora
  const hx = MD.cos(j.rumo), hz = MD.sin(j.rumo);
  const fr = (m.bola.p.x - j.x) * hx + (m.bola.p.z - j.z) * hz;
  // (parado e sem pedir nada, a bola rolando devagar até o ponto não precisa de toque novo:
  // antes ele tocava a cada 5 ticks com a bola embaixo do corpo)
  const andando = MD.hypot(j.vx, j.vz) > 0.5 || mov;
  if (andando && fr < 0.2 && c.toque && c.toque.tick - m.tick > 4) return true;
  // onde o pé vai estar no toque marcado × onde a bola vai estar (física pura)
  const n = c.toque ? c.toque.tick - m.tick : 0;
  if (n > 6 && (m.tick & 1) === 0) {
    const pc = preverCorpo(m, j, n, true, prot);
    const pb = preverBola(m.bola, n);
    const curta = temBotao(j, BOTAO.MOD);
    const ofs = prot ? CONDUCAO.protecaoOfs : ofsFrente(pc.ss[n], curta);
    const cx = pc.xs[n] + MD.cos(pc.rs[n]) * ofs, cz = pc.zs[n] + MD.sin(pc.rs[n]) * ofs;
    const lim = prot ? CONDUCAO.desvioReplanejar * 1.5 : (c.toque.tol ?? CONDUCAO.desvioReplanejar);
    if (MD.hypot(cx - pb.xs[n], cz - pb.zs[n]) > lim + 0.06) return true;
  }
  return false;
}

/**
 * Controle de bola do jogador com a posse, a cada tick (depois do passo do corpo, antes da
 * bola integrar).
 */
export function controlarComBola(m, j) {
  const c = j.cond;
  const b = m.bola;
  const prot = emProtecao(m, j);
  // puxada de sola em andamento: a bola volta rolando por baixo/ao lado do corpo; o próximo
  // toque só é procurado depois (o corpo ainda está de frente para o lado antigo)
  if (c.puxada && m.tick - c.puxada.tick0 < PUXADA_TRONCO) return;
  if (c.puxada && m.tick - c.puxada.tick0 >= PUXADA_TRONCO + 20) c.puxada = null;
  if (!c.puxada && !prot && puxadaPedida(j) && noAlcance(j.x, j.z, j.rumo, b.p.x, b.p.z, b.p.y)) {
    // PUXADA DE SOLA: modificador + analógico para trás. A sola do pé do lado da bola puxa a
    // bola para onde o analógico manda, com o outro pé no chão (senão espera o apoio)
    const pe = ladoDaBola(j.x, j.z, j.rumo, b.p.x, b.p.z);
    if (j.pes[1 - pe].apoio) { executarPuxada(m, j, pe); return; }
    if (j.pes[pe].apoio) { executarPuxada(m, j, 1 - pe); return; }
  }
  // toque marcado para agora
  if (c.toque && m.tick >= c.toque.tick) {
    const alc = noAlcance(j.x, j.z, j.rumo, b.p.x, b.p.z, b.p.y);
    const pe = peLivre(j, c.toque.pe, false);
    if (alc && pe >= 0) {
      // o analógico pulou NESTE tick (gesto rápido do polegar pela borda): o 1º tick ainda está no meio do caminho e
      // não decide o toque. Espera 1 tick (se a bola continua ao alcance) e lê o analógico de novo; se ele ainda
      // pula, ou a bola sairia do alcance, toque de FREIO. (Antes a bola saía na direção do meio do gesto: no giro de
      // 180° a 6 m/s com o gesto no tick do toque, até 4,2 m de deriva para o lado — teste-cortes)
      // A espera é pela próxima leitura NOVA do analógico: a 30 qps o 2º passo do quadro repete a leitura do 1º
      // (`repete`; j.leituraTick parado) e não decide nada — o toque segue esperando (até ESPERA_LEITURA ticks e com a
      // bola ao alcance); chegou a leitura nova: pulou de novo → freio; não pulou → o toque normal, já com o analógico
      // no fim do gesto. Se a passada tira o pé do toque antes disso, o toque fica para o passo seguinte (como todo
      // toque sem pé livre): nem o freio (manda a bola reto nos cortes de uma vez, tecla ou polegar rápido — trechos de
      // > 1 s com a bola longe no roteiro duro) nem o toque com a leitura do meio do gesto (4,2 m de deriva no giro).
      // (Contraprova, 13/10: sem isso, a 30 qps o toque que esperou saía na direção do meio do gesto)
      if (j.saltoTick >= 0 && j.saltoTick === j.leituraTick && m.tick - j.leituraTick < ESPERA_LEITURA) {
        const esperou = c.esperaSalto === m.tick - 1;
        const semLeituraNova = esperou && j.leituraTick === c.esperaLeitura && m.tick - c.esperaInicio < ESPERA_LEITURA;
        if ((!esperou || semLeituraNova) && bolaFicaNoAlcance(j, b)) {
          if (!esperou) { c.esperaInicio = m.tick; c.esperaLeitura = j.leituraTick; }
          c.esperaSalto = m.tick;
          return;
        }
        c.esperaSalto = -1;
        executarToque(m, j, pe, 'conducao', true);
        return;
      }
      c.esperaSalto = -1;
      executarToque(m, j, pe, 'conducao');
      return;
    }
    // os dois pés no chão: a passada está tirando o pé do toque do chão — espera por ele
    if (alc && j.pes[0].apoio && j.pes[1].apoio && m.tick - c.toque.tick < GESTO.esperaSaida) return;
    // sem pé de apoio agora (fase de voo) ou fora do alcance: remarca para a próxima
    // oportunidade real (a passada de verdade pode estar uns ticks fora da prevista)
    const op = procurarOportunidade(m, j, 1, 20, true, prot, false);
    if (op) { c.toque = { tick: m.tick + op.i, pe: op.pe, bx: op.bx, bz: op.bz, tipo: 'ajuste' }; return; }
    c.toque = null; // procura de novo abaixo (ou vai buscar a bola)
  }
  if (c.toque && !precisaReplanejar(m, j, prot)) { c.bolaDesviada = false; return; }
  // replanejar: procura a primeira oportunidade de toque
  c.bolaDesviada = false;
  // mudança grande de rumo pedido (corte): o toque tem que sair já (a janela é curta)
  const grande = c.ref && j.imag > 0.3 && Math.abs(difAng(c.ref.intRumo, j.intRumo)) > 0.6;
  if (grande && !prot) {
    // corte correndo: o corpo segura o rumo até o toque (planta, toca e só então vira)
    const s = MD.hypot(j.vx, j.vz);
    const ab = MD.atan2(m.bola.v.z, m.bola.v.x);
    const d = Math.abs(difAng(ab, j.intRumo));
    if (s > 2.5 && d > 0.6 && d < 1.92) { c.cortePendente = m.tick; c.corteRumo = MD.atan2(j.vz, j.vx); }
  }
  // virando aos poucos (o analógico passou pela borda em vários replanejamentos pequenos) com a
  // bola já fora do rumo pedido: o toque também tem que sair já (como no corte) — senão a janela
  // em que o pé ainda alcança a bola passa e o corpo vai buscá-la de lado
  const vb = MD.hypot(m.bola.v.x, m.bola.v.z);
  const virando = !prot && j.imag > 0.3 && vb > 0.5 && Math.abs(difAng(MD.atan2(m.bola.v.z, m.bola.v.x), j.intRumo)) > 0.6;
  const lead = grande || virando ? 2 : Math.round(0.067 / DT);
  const op = procurarOportunidade(m, j, lead, 45, true, prot, false);
  marcarReferencia(m, j, prot);
  if (op) {
    if (!c.toque || m.tick + op.i < c.toque.tick - 1) {
      c.toque = { tick: m.tick + op.i, pe: op.pe, bx: op.bx, bz: op.bz, tipo: 'ajuste' };
    }
    c.busca = false;
  } else if (!c.toque || !toqueMarcadoViavel(m, j, prot)) {
    // nenhum toque possível tão cedo e o marcado não vai alcançar a bola: vai buscá-la
    c.toque = null;
    c.busca = true;
  }
}

/** Distância da bola (bx, bz) até a placa andando na direção (ux, uz) (Infinity se não chega a uma; 0 se já passou). */
function ateAPlaca(bx, bz, ux, uz) {
  if (Math.abs(bx) > PLACA_X || Math.abs(bz) > PLACA_Z) return Infinity; // fora delas (posta lá): não muda o toque
  let d = Infinity;
  if (ux > 1e-6) d = Math.min(d, (PLACA_X - bx) / ux); else if (ux < -1e-6) d = Math.min(d, (-PLACA_X - bx) / ux);
  if (uz > 1e-6) d = Math.min(d, (PLACA_Z - bz) / uz); else if (uz < -1e-6) d = Math.min(d, (-PLACA_Z - bz) / uz);
  return Math.max(0, d);
}

/** A bola continua ao alcance do pé no próximo tick (corpo e bola seguindo como estão)? */
function bolaFicaNoAlcance(j, b) {
  return noAlcance(j.x + j.vx * DT, j.z + j.vz * DT, j.rumo, b.p.x + b.v.x * DT, b.p.z + b.v.z * DT, b.p.y);
}

/** O toque marcado ainda vai encontrar a bola no alcance (corpo e bola previstos)? */
function toqueMarcadoViavel(m, j, prot) {
  const t = j.cond.toque;
  const n = t.tick - m.tick;
  if (n <= 0) return true;
  if (n > 110) return false;
  const pc = preverCorpo(m, j, n, true, prot);
  const pb = preverBola(m.bola, n);
  return noAlcance(pc.xs[n], pc.zs[n], pc.rs[n], pb.xs[n], pb.zs[n], pb.ys[n]);
}

// ------------------------------------------------------------ puxada de sola
const PUXADA_ANG = 2.1;      // rad (~120°) — analógico para trás em relação ao tronco
const PUXADA_TRONCO = 12;    // ticks (0,2 s) — o tronco segura o rumo enquanto a bola volta
const PUXADA_VMAX = 3.0;     // m/s — acima disso não dá para parar puxando a bola com a sola

/** Modificador segurado, devagar (condução curta) e o analógico pedindo para trás? */
function puxadaPedida(j) {
  if (!temBotao(j, BOTAO.MOD) || !(j.imag > 0.3) || (j.cond && j.cond.pedalada)) return false;
  if (j.vx * j.vx + j.vz * j.vz > PUXADA_VMAX * PUXADA_VMAX) return false;
  return Math.abs(difAng(j.rumo, MD.atan2(j.iz, j.ix))) > PUXADA_ANG;
}

/**
 * Puxada de sola: o pé passa por cima da bola e a puxa para onde o analógico manda (para trás
 * ou para trás e de lado) a CONDUCAO.puxadaVel, com o tronco ainda de frente para o lado antigo;
 * depois o corpo vira e vai com a bola (o próximo toque é planejado normalmente).
 */
export function executarPuxada(m, j, pe) {
  const c = j.cond;
  const b = m.bola;
  const ea = normal(m.rng) * lerp(CONDUCAO.erroAngRuim, CONDUCAO.erroAngBase, j.par.attr.drible / 100);
  const a = MD.atan2(j.iz, j.ix) + ea;
  const dx = MD.cos(a), dz = MD.sin(a), v = CONDUCAO.puxadaVel;
  chutarRasteiro(b, dx * v, dz * v);
  c.ult = { tick: m.tick, pe, bx: b.p.x, bz: b.p.z, dx, dz, v, tipo: 'sola' };
  c.toque = null; c.ref = null; c.busca = false; c.longeDesde = -1; c.cortePendente = null;
  c.puxada = { tick0: m.tick, rumo: j.rumo };
  c.nToques++;
  m.posse = j.id;
  m.eventos.push({ tipo: 'toque', id: j.id, pe, modo: 'sola', v });
  if (m.log) m.log.push({ t: m.tick, id: j.id, pe, tipo: 'sola', bx: b.p.x, bz: b.p.z, dx, dz, v, ir: j.intRumo, s: MD.hypot(j.vx, j.vz), apoio: j.pes[1 - pe].apoio, rumo: j.rumo });
}

/** Movimento do corpo do jogador com a posse neste tick. */
export function movimentoComBola(m, j) {
  const c = j.cond;
  const prot = emProtecao(m, j);
  const ctx = prot ? { marcador: prot, corpoX: j.x, corpoZ: j.z, bola: m.bola.p, pedalada: !!c.pedalada } : { pedalada: !!c.pedalada };
  const base = movimentoBase(j, j.ix, j.iz, j.imag, j.botoes, true, j.rumo, ctx);
  // puxada de sola: o corpo freia de frente para o lado antigo enquanto a bola volta (e
  // também enquanto espera o pé de apoio pisar para puxar)
  if (c.puxada && m.tick - c.puxada.tick0 < PUXADA_TRONCO) return { dx: base.dx, dz: base.dz, vel: 0, rumoAlvo: c.puxada.rumo };
  if (!c.puxada && !prot && puxadaPedida(j) && noAlcance(j.x, j.z, j.rumo, m.bola.p.x, m.bola.p.z, m.bola.p.y)) {
    return { dx: base.dx, dz: base.dz, vel: 0, rumoAlvo: j.rumo };
  }
  if (ticksCorteRestantes(c, m.tick) > 0 && !c.busca) {
    const s = MD.hypot(j.vx, j.vz);
    if (s > 1) {
      const rc = rumosCorte(c.corteRumo ?? MD.atan2(j.vz, j.vx), MD.atan2(j.iz, j.ix), base.rumoAlvo);
      return { dx: MD.cos(rc.dir), dz: MD.sin(rc.dir), vel: Math.min(base.vel, s), rumoAlvo: rc.tronco };
    }
  }
  // com um toque marcado, o corpo faz o que o analógico pede (o toque já foi planejado para
  // esse corpo); sem toque marcado, não larga a bola que vai embora
  if (!c.busca) {
    // (a IA com um toque marcado e a bola de lado, fora da faixa do pé: vai para a linha dela; D5)
    // (só na partida, m.times: o treino fica bit a bit igual)
    if (c.toque && !j.porHumano && m.times && CONDUCAO.ladoIA) { const r = bolaDeLadoIA(m, j, base); if (r) return r; }
    return c.toque ? base : acompanharBola(m, j, base);
  }
  // a bola saiu do alcance: vai buscá-la. Se ela ainda está no corredor do rumo pedido
  // (±angBusca), o corpo segue o analógico e só corrige o mínimo para passar com a bola no pé.
  const b = m.bola;
  const s = MD.hypot(j.vx, j.vz);
  let dx = b.p.x - j.x, dz = b.p.z - j.z;
  const d = MD.hypot(dx, dz);
  const tp = clamp(d / Math.max(s + 1.5, 2), 0, 1.2);
  const px = b.p.x + b.v.x * tp, pz = b.p.z + b.v.z * tp;
  dx = px - j.x; dz = pz - j.z;
  const dl = MD.hypot(dx, dz) || 1;
  // velocidade para alcançar: a da bola (no sentido dela) + o que falta fechar em ~0,8 s,
  // sem passar da chegada suave (para não atropelar a bola)
  const vbAl = (b.v.x * dx + b.v.z * dz) / dl;
  const chegar = Math.sqrt(2 * j.par.freio * Math.max(0, dl - 0.45)) + Math.max(0, vbAl);
  const alcancar = Math.max(0, vbAl) + Math.max(1.0, (dl - 0.5) / 0.8);
  const velF = clamp(Math.min(Math.max(base.vel, alcancar), chegar), 0, j.par.vArrancada * 0.95);
  const aBola = MD.atan2(dz, dx);
  if (j.imag > MAG_DIR) {
    const aPedido = MD.atan2(j.iz, j.ix);
    // o pedido perto do corredor (até ~100° da bola) vale até a borda do corredor (±angBusca): o
    // corpo já começa a ir para o lado pedido enquanto alcança a bola
    let alfa = difAng(aPedido, aBola);
    if (Math.abs(alfa) <= BUSCA_PEDIDO_MAX) {
      if (Math.abs(alfa) > CONDUCAO.angBusca) alfa = Math.sign(alfa) * CONDUCAO.angBusca;
      const aPed = aBola - alfa;
      // desvio mínimo: passar com a bola a ≤ 0,3 m de lado
      const lado = dl * MD.sin(Math.abs(alfa));
      let beta = 0;
      if (lado > 0.3) beta = Math.sign(alfa) * (Math.abs(alfa) - MD.asin(Math.min(1, 0.3 / dl)));
      const r = aPed + beta;
      return { dx: MD.cos(r), dz: MD.sin(r), vel: velF, rumoAlvo: r };
    }
  }
  return { dx: dx / dl, dz: dz / dl, vel: velF, rumoAlvo: aBola };
}

/**
 * A IA com um toque marcado e a bola à frente mas DE LADO, além de CONDUCAO.ladoIA.lado m da linha do corpo (D5; a pendência
 * "a bola ao lado do pé" do teste-nao-passa): seguindo o analógico reto, o toque marcado não alcançava, o corpo passava da
 * bola e o adversário ficava com ela (3 de ~140 partidas IA × IA). O corpo vai para a linha da bola, sem passar da
 * velocidade dela + ladoIA.folga m/s, até o toque. Só a IA: a condução da pessoa não muda. null = o de sempre.
 */
function bolaDeLadoIA(m, j, base) {
  const L = CONDUCAO.ladoIA, b = m.bola, s = MD.hypot(j.vx, j.vz);
  if (s < 1) return null;
  const hx = j.vx / s, hz = j.vz / s, ex = b.p.x - j.x, ez = b.p.z - j.z;
  const fr = ex * hx + ez * hz, la = -ex * hz + ez * hx;
  if (fr < 0.2 || Math.abs(la) < L.lado) return null;
  const sb = MD.hypot(b.v.x, b.v.z), px = b.p.x + b.v.x * L.antecipa, pz = b.p.z + b.v.z * L.antecipa;
  const dx = px - j.x, dz = pz - j.z, d = MD.hypot(dx, dz) || 1;
  return { dx: dx / d, dz: dz / d, vel: Math.min(base.vel, sb + L.folga), rumoAlvo: MD.atan2(dz, dx) };
}

/**
 * Freada ou soltou o analógico com a bola indo embora (empurrada na arrancada): o corpo não
 * larga a bola — acompanha até o próximo toque, que então amortece a bola para o ritmo novo.
 */
function acompanharBola(m, j, base) {
  const b = m.bola;
  const sb = MD.hypot(b.v.x, b.v.z);
  if (sb < 0.8) return base;
  const s = MD.hypot(j.vx, j.vz);
  const bdx = b.v.x / sb, bdz = b.v.z / sb;
  const ex = b.p.x - j.x, ez = b.p.z - j.z;
  const fr = ex * bdx + ez * bdz;
  if (fr < 0.25) return base;
  // onde a bola para × onde o corpo para com o pedido atual
  const dBola = distAteParar(sb);
  const pedido = base.vel;
  const dCorpo = pedido < s ? (s * s - pedido * pedido) / (2 * j.par.freio) : 0;
  const folga = fr + dBola - dCorpo - (pedido > 0.2 ? 1e9 : 0);
  if (pedido <= 0.2 && folga > 0.9) {
    // soltou o analógico: vai até a bola e para com ela (chegada suave)
    const vel = Math.min(j.par.vArrancada * 0.9, Math.sqrt(2 * j.par.freio * Math.max(0, fr + dBola - 0.45)));
    return { dx: bdx, dz: bdz, vel, rumoAlvo: MD.atan2(bdz, bdx) };
  }
  // pediu menos velocidade que a da bola: segura o ritmo da bola até o toque
  const vAlong = sb;
  if (pedido > 0.2 && vAlong > pedido + 0.4 && fr > 0.45) {
    return { ...base, vel: Math.min(Math.max(pedido, Math.min(s, vAlong)), j.par.vArrancada) };
  }
  return base;
}

// ------------------------------------------------------------ recepção (domínio)
// Dois jeitos de receber:
//  - DE FRENTE (parado, ou a bola vem contra o sentido da corrida): freia e vira para a bola;
//  - EM CORRIDA (a bola vem por trás ou de lado, mais ou menos no sentido da corrida, ou está
//    quase parada à frente): não freia nem vira para a bola — corrige o caminho só o necessário
//    para a bola chegar ao pé e domina em velocidade, com o primeiro toque para a frente (na
//    direção do analógico: executarToque 'dominio').
// O domínio é marcado com a MESMA previsão do movimento que o corpo vai fazer depois.

const VEL_RECEPCAO = 1.0;          // m/s — teto de quem recebe de frente
const REC_VMIN_CORRIDA = 2.0;      // m/s — abaixo disso recebe "parado" (de frente)
const REC_COS_CORRIDA = MD.cos(1.92); // bola até ~110° do sentido da corrida = em corrida
const REC_LADO = 0.35;             // m — bola ao lado do corpo no toque, depois do desvio
const REC_ALCANCE = 0.72;          // m — distância bola–corpo no toque (no máximo)
const REC_ACEL_LAT = 6;            // m/s² — aceleração lateral para o desvio (previsão)
const REC_DESVIO = 0.42;           // ~seno de 25°: desvio máximo do caminho para ir na bola

/** 'corrida' ou 'frente' (ver acima). */
export function modoRecepcao(j, b) {
  const s = MD.hypot(j.vx, j.vz);
  if (s < REC_VMIN_CORRIDA) return 'frente';
  const sb = MD.hypot(b.v.x, b.v.z);
  if (sb < 1.0) return 'corrida';
  return (b.v.x * j.vx + b.v.z * j.vz) / (sb * s) >= REC_COS_CORRIDA ? 'corrida' : 'frente';
}

/**
 * Recepção em corrida: primeiro tick em que a bola fica ao alcance do corpo que segue o
 * analógico, depois de um pequeno desvio do caminho para a bola passar ao lado do pé (nem
 * longe demais, nem batendo nas pernas). O desvio respeita a aceleração lateral do corpo.
 * Devolve também o ponto (qx, qz) onde o corpo tem que estar nesse tick.
 */
function oportunidadeCorrida(m, j, max) {
  const pb = preverBola(m.bola, max);
  const pc = preverCorpo(m, j, max, false, null);
  for (let i = 1; i <= max; i++) {
    if (pb.ys[i] > 0.45) continue;
    const hx = MD.cos(pc.rs[i]), hz = MD.sin(pc.rs[i]);
    const dx = pb.xs[i] - pc.xs[i], dz = pb.zs[i] - pc.zs[i];
    const fr = dx * hx + dz * hz, la = -dx * hz + dz * hx;
    if (fr < -0.25 || fr > 0.55) continue;
    // bola ao lado do pé: entre 0,2 e REC_LADO para o lado dela
    const lado = la >= 0 ? 1 : -1;
    const laAlvo = lado * clamp(Math.abs(la), 0.2, REC_LADO);
    const t = i * DT;
    const sh = Math.min(pc.ss[i] * REC_DESVIO * t, 0.5 * REC_ACEL_LAT * t * t);
    const corr = clamp(la - laAlvo, -sh, sh);
    const la2 = la - corr;
    if (Math.abs(la2) > 0.55 || fr * fr + la2 * la2 > REC_ALCANCE * REC_ALCANCE) continue;
    return { i, pe: lado > 0 ? 1 : 0, bx: pb.xs[i], bz: pb.zs[i], qx: pc.xs[i] - hz * corr, qz: pc.zs[i] + hx * corr };
  }
  return null;
}

/**
 * Poda EXATA da recepção (Etapa 3, plano 4.3): a bola livre testa o domínio de cada candidato a cada
 * passo, e cada teste prevê o corpo por 36–45 ticks. Se em nenhum tick da previsão a bola (no chão)
 * fica a menos de (alcance do toque + o que o corpo pode andar até lá) do corpo de AGORA, não há
 * domínio — o mesmo "não" que a previsão daria, sem fazê-la. O corpo anda no máximo
 * Σ|v_i|·dt ≤ n·|v0|·dt + aMax·dt²·n(n+1)/2 (velocidade ≤ |v0| + aMax·t, aMax = a maior aceleração que
 * passoCorpo aplica: arrancada, freada, inversão com a correção de lado, curva). O toque alcança a bola
 * a CONDUCAO.alcance do corpo (de frente) ou a REC_ALCANCE + o desvio do caminho (em corrida, ≤ 3·t²).
 * Folga de 0,3 m sobre os dois limites. corrida = o modo da recepção.
 */
function semDominioPossivel(m, j, max, corrida) {
  const pb = preverBola(m.bola, max);
  const par = j.par;
  const aFrente = Math.max(par.acel0, par.freio), aLado = Math.max(par.latNormal, par.latCorte);
  const aMax = Math.max(aFrente, par.freioGiro + par.latCorte, Math.sqrt(aFrente * aFrente + aLado * aLado));
  const s0 = MD.hypot(j.vx, j.vz);
  for (let i = 1; i <= max; i++) {
    if (pb.ys[i] > 0.45) continue; // alta: nenhum dos dois modos toca (noAlcance e oportunidadeCorrida pulam)
    const t = i * DT;
    const anda = s0 * t + aMax * DT * DT * i * (i + 1) / 2;
    const toque = corrida ? REC_ALCANCE + 0.5 * REC_ACEL_LAT * t * t : CONDUCAO.alcance;
    if (MD.hypot(pb.xs[i] - j.x, pb.zs[i] - j.z) <= anda + toque + 0.3) return false;
  }
  return true;
}

/**
 * Jogador sem a posse e bola livre: procura o primeiro toque (domínio). Devolve true se
 * marcou um domínio. primeira (opcional, Etapa 2): com uma ação pedida, bate de primeira.
 */
export function tentarDominio(m, j, primeira) {
  const c = j.cond;
  const b = m.bola;
  // acabou de ter a bola roubada: não recupera no tick seguinte
  if (c.semDominioAte != null && m.tick < c.semDominioAte) return false;
  if (recepcaoAtiva(m, j)) return dominioAssistido(m, j, primeira);
  if (c.toque && c.toque.tipo === 'dominio') {
    if (m.tick >= c.toque.tick) {
      if (noAlcance(j.x, j.z, j.rumo, b.p.x, b.p.z, b.p.y, true)) {
        const pe = peLivre(j, c.toque.pe, true);
        if (pe >= 0) {
          // de primeira: com uma ação pedida, bate sem dominar
          if (primeira && primeira(m, j, pe)) { c.toque = null; return true; }
          executarToque(m, j, pe, 'dominio');
          return true;
        }
        // os dois pés no chão: espera o pé do toque sair do chão (a bola ainda está no alcance)
        if (m.tick - c.toque.tick < GESTO.esperaSaida) return true;
      }
      c.toque = null;
    } else {
      // em corrida o plano é refeito de tempos em tempos (fora da janela da animação do pé)
      if (c.toque.modo === 'corrida' && c.toque.tick - m.tick > 10 && (m.tick - c.toque.desde) % 4 === 0) {
        const op = oportunidadeCorrida(m, j, 45);
        if (op) Object.assign(c.toque, { tick: m.tick + op.i, pe: op.pe, bx: op.bx, bz: op.bz, qx: op.qx, qz: op.qz });
      }
      return true;
    }
  }
  const d = MD.hypot(b.p.x - j.x, b.p.z - j.z);
  const vb = MD.hypot(b.v.x, b.v.z);
  const s = MD.hypot(j.vx, j.vz);
  if (d > 1.0 + (vb + s) * 0.8) return false;
  const modo = modoRecepcao(j, b);
  if (semDominioPossivel(m, j, modo === 'corrida' ? 45 : 36, modo === 'corrida')) return false;
  const op = modo === 'corrida' ? oportunidadeCorrida(m, j, 45) : procurarOportunidade(m, j, 1, 36, false, null, true, true);
  if (!op) return false;
  c.toque = { tick: m.tick + op.i, pe: op.pe, bx: op.bx, bz: op.bz, tipo: 'dominio', modo, desde: m.tick, qx: op.qx, qz: op.qz };
  if (op.i <= 1) {
    // a bola chega já: domina (ou bate de primeira) neste tick se estiver no alcance
    const pe = peLivre(j, op.pe, true);
    if (pe >= 0 && noAlcance(j.x, j.z, j.rumo, b.p.x, b.p.z, b.p.y, true)) {
      if (primeira && primeira(m, j, pe)) c.toque = null;
      else executarToque(m, j, pe, 'dominio');
    }
  }
  return true;
}

/**
 * Domínio da recepção assistida (recepcao.js): a bola no alcance com um pé livre, domina (ou bate de
 * primeira) já; senão marca o toque previsto pela MESMA previsão do movimento assistido — o pé sai do
 * chão a tempo (saidaParaToque) e o gesto vai até a bola. Devolve true com o domínio marcado/feito.
 */
function dominioAssistido(m, j, primeira) {
  const c = j.cond, b = m.bola, pl = j.recep;
  const t = c.toque && c.toque.tipo === 'dominio' ? c.toque : null;
  if (noAlcance(j.x, j.z, j.rumo, b.p.x, b.p.z, b.p.y, true)) {
    // a bola no alcance: domina na hora marcada (a bola chegando ao ponto do encontro, do lado certo do
    // corpo) — ou já, se ela vai sair do alcance antes disso
    if (!t || m.tick >= t.tick || bolaSaindo(j, b)) {
      const pe = peLivre(j, t ? t.pe : ladoDaBola(j.x, j.z, j.rumo, b.p.x, b.p.z), true);
      if (pe >= 0) {
        if (primeira && primeira(m, j, pe)) { c.toque = null; return true; }
        executarToque(m, j, pe, 'dominio');
        return true;
      }
      // os dois pés no chão: o pé do toque está saindo (a bola ainda está no alcance)
      if (t && m.tick - t.tick < GESTO.esperaSaida) return true;
    }
  }
  // marca o toque previsto: o 1º tick no alcance a partir do encontro planejado (pl.alvo), pela MESMA
  // previsão do movimento assistido — o pé sai do chão a tempo (saidaParaToque) e o gesto vai até a bola
  const rel = pl.alvo - m.tick - 1;
  if (rel > RECEPCAO.janelaMarca) { if (t) c.toque = null; return false; }
  const lead = Math.max(1, rel);
  const op = procurarOportunidade(m, j, lead, lead + 15, false, null, true, false, pl)
    ?? (lead > 1 ? procurarOportunidade(m, j, 1, lead + 15, false, null, true, false, pl) : null);
  if (op) {
    c.toque = { tick: m.tick + op.i, pe: op.pe, bx: op.bx, bz: op.bz, tipo: 'dominio', modo: 'assistido', desde: t ? t.desde : m.tick, qx: pl.qx, qz: pl.qz };
    return true;
  }
  if (t) c.toque = null;
  return false;
}

/**
 * A bola (no alcance agora) sai do alcance do pé no próximo tick, ou bate no corpo antes de ser tocada? (os
 * dois seguindo como estão; o corpo + a bola = JOGADOR.raio + raio da bola, com folga)
 */
function bolaSaindo(j, b) {
  const x = j.x + j.vx * DT, z = j.z + j.vz * DT, bx = b.p.x + b.v.x * DT, bz = b.p.z + b.v.z * DT;
  if (MD.hypot(bx - x, bz - z) < BATE_CORPO) return true;
  return !noAlcance(x, z, j.rumo, bx, bz, b.p.y, true);
}
const BATE_CORPO = RECEPCAO.bateCorpo;

/**
 * Movimento de quem vai receber (domínio marcado). De frente: fica de frente para a bola e
 * quase parado; o analógico decide para onde vai o primeiro toque, não para onde o corpo foge.
 * Em corrida: segue correndo e só corrige o caminho até o ponto marcado (qx, qz).
 */
export function movimentoRecepcao(m, j, base) {
  const c = j.cond;
  // recepção assistida (recepcao.js): o corpo vai ao encontro da bola; o analógico fica para o 1º toque
  if (recepcaoAtiva(m, j)) return movimentoAssistido(j, j.recep, m.tick, m.bola.p.x, m.bola.p.z, j.par, j.ix, j.iz, j.imag);
  if (!c.toque || c.toque.tipo !== 'dominio') return base;
  const b = m.bola;
  if (c.toque.modo === 'corrida') {
    // passos de movimento até o tick do toque: este e mais n (o corpo anda antes do toque)
    const n = c.toque.tick - m.tick + 1;
    const dx = c.toque.qx - j.x, dz = c.toque.qz - j.z;
    const d = MD.hypot(dx, dz);
    if (n <= 0 || d < 0.05) return base;
    return { dx: dx / d, dz: dz / d, vel: Math.min(d / (n * DT), j.par.vTeto), rumoAlvo: base.rumoAlvo };
  }
  const rumo = MD.atan2(b.p.z - j.z, b.p.x - j.x);
  return { dx: base.dx, dz: base.dz, vel: Math.min(base.vel, VEL_RECEPCAO), rumoAlvo: rumo };
}

/** Verifica perda de posse (bola longe por tempo demais). */
export function verificarPerda(m, j) {
  const c = j.cond;
  const b = m.bola;
  const d = MD.hypot(b.p.x - j.x, b.p.z - j.z);
  if (d > CONDUCAO.perdaDist) {
    if (c.longeDesde < 0) c.longeDesde = m.tick;
    else if ((m.tick - c.longeDesde) * DT > CONDUCAO.perdaTempo) {
      m.posse = null;
      c.toque = null; c.busca = false; c.longeDesde = -1;
      m.eventos.push({ tipo: 'perda', id: j.id });
      if (m.stats) m.stats.perdas++;
      return true;
    }
  } else c.longeDesde = -1;
  return false;
}

/**
 * Pé que pode tocar a bola agora: o pé LIVRE (no ar) com o outro no chão — o marcado, se ele
 * estiver no ar; senão o outro. Os dois no ar só valem no domínio (voo = true; toca o marcado).
 * Os dois no chão: -1 (a passada tira o pé do toque do chão antes — saidaParaToque).
 */
export function peLivre(j, preferido, voo) {
  // livre = no ar desde antes deste tick (o pé que acaba de sair do chão ainda não alcança a bola)
  const livre = pe => !pe.apoio && pe.faseSaida < j.fase;
  const a = j.pes[preferido], b = j.pes[1 - preferido];
  if (livre(a) && b.apoio) return preferido;
  if (livre(b) && a.apoio) return 1 - preferido;
  if (!a.apoio && !b.apoio) return voo && livre(a) ? preferido : -1;
  return -1;
}

/**
 * Toque chegando: {pe, em} para a passada (jogador.js passoPassada). Com os dois pés no chão,
 * ela tira do chão o pé do toque até `em` segundos antes dele; parado, não apressa o pouso.
 */
export function saidaParaToque(m, j) {
  const c = j.cond, t = c && c.toque;
  if (!t) return null;
  if (m.posse !== j.id && t.tipo !== 'dominio') return null;
  const falta = (t.tick - m.tick) * DT;
  if (falta > GESTO.pedidoSaida) return null;
  return { pe: t.pe, em: Math.max(DT, falta - GESTO.saidaAntes) };
}

/**
 * Ponto em que o pé encosta na bola em (bx, bz): atrás dela, na direção do corpo até ela. Com a
 * bola perto do corpo o recuo diminui aos poucos (sem o ponto girar em volta do jogador).
 */
export function pontoContato(j, bx, bz, out = { x: 0, z: 0 }) {
  const dx = bx - j.x, dz = bz - j.z;
  const k = GESTO.recuo / Math.max(MD.hypot(dx, dz), GESTO.recuoPerto);
  out.x = bx - dx * k; out.z = bz - dz * k;
  return out;
}

/** s até o pé p pousar (no chão: Infinity), com a frequência de passos f. */
function tempoAtePouso(j, p, f) {
  return j.pes[p].apoio ? Infinity : (j.pes[p].fasePouso - j.fase) / f;
}
/** O pé p fica no ar até o toque (daqui a `falta` s)? */
function ficaNoAr(j, p, f, falta) {
  return !j.pes[p].apoio && tempoAtePouso(j, p, f) >= falta - DT;
}
const _naBola = { x: 0, z: 0 }, _noToque = { x: 0, z: 0 };

/**
 * Gesto do toque (só visual). Para cada pé: o peso `puxa` (0–1) com que o pé desenhado vai até
 * a bola — sobe na janela antes do toque e desce depois do acompanhamento — e o ponto (gx, gz)
 * aonde ele vai: o do toque marcado (onde a bola vai estar) e, depois do toque, a bola. Os dois
 * mudam com velocidade limitada e ficam no estado (a pose é função pura do estado): o pé nunca
 * salta, mesmo quando o toque é remarcado, cancelado ou sai do outro pé.
 */
export function atualizarGesto(m, j) {
  const c = j.cond;
  const t = c.toque;
  const f = Math.max(freqPassada(MD.hypot(j.vx, j.vz), m.posse === j.id), 0.5);
  let pa = -1; // pé que vai tocar
  const falta = t ? (t.tick - m.tick) * DT : 0;
  if (t && (m.posse === j.id || t.tipo === 'dominio') && falta <= GESTO.janela) {
    // o marcado se ele ficar no ar até o toque; senão o outro, se ficar; senão o marcado (no
    // chão: o gesto só aparece quando ele sair do chão)
    pa = ficaNoAr(j, t.pe, f, falta) ? t.pe : ficaNoAr(j, 1 - t.pe, f, falta) ? 1 - t.pe : t.pe;
  }
  const u = c.ult;
  const pu = u && (m.tick - u.tick) * DT < GESTO.acompanha ? u.pe : -1; // pé que acompanha a bola
  const b = m.bola.p;
  const naBola = pontoContato(j, b.x, b.z, _naBola);
  const noToque = pa >= 0 ? pontoContato(j, t.bx, t.bz, _noToque) : null;
  const vMax = (GESTO.velPonto[0] + GESTO.velPonto[1] * MD.hypot(j.vx, j.vz)) * DT;
  // mais rápido o corpo, mais rápido o gesto pode subir (folga até o limite físico do pé)
  const subida = lerp(GESTO.subida[0], GESTO.subida[1], clamp(MD.hypot(j.vx, j.vz) / GESTO.velRef, 0, 1));
  for (let p = 0; p < 2; p++) {
    const pe = j.pes[p];
    const q = p === pa && p !== pu ? noToque : naBola;
    if (pe.puxa <= 0) { pe.gx = q.x; pe.gz = q.z; } // sem peso, o ponto pode ir direto
    else {
      const dx = q.x - pe.gx, dz = q.z - pe.gz;
      const d = MD.hypot(dx, dz);
      const k = d > vMax ? vMax / d : 1;
      pe.gx += dx * k; pe.gz += dz * k;
    }
    // indo tocar: sobe até 1; acompanhando a bola depois do toque: só segura o peso que tinha
    // (se o pé não chegou à bola, ele não corre atrás dela depois)
    let alvo = p === pa ? 1 : p === pu ? pe.puxa : 0;
    let desce = DT / GESTO.descida;
    if (p !== pa && pe.puxa > 0) {
      // o pé vai pousar logo: o gesto se desfaz em todo o tempo que falta até o pouso (e não de
      // uma vez no fim do balanço)
      const resta = tempoAtePouso(j, p, f);
      if (resta < GESTO.acompanha + pe.puxa * GESTO.descida) {
        alvo = 0;
        desce = Math.max(desce, pe.puxa * DT / Math.max(resta, 2 * DT));
      }
    }
    const dp = alvo - pe.puxa;
    pe.puxa += dp > 0 ? Math.min(dp, DT / subida) : Math.max(dp, -desce);
    // pé no chão: o gesto acabou (no chão ele não aparece; não volta no próximo balanço)
    if (pe.apoio && p !== pa) pe.puxa = 0;
  }
}
