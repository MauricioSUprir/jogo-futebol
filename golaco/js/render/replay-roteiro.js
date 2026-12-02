// Roteiros e relógio do REPLAY. Puro (sem three.js nem DOM): roda nos testes em Node (tools/teste-replay-anel.mjs).
//
// Um roteiro é uma lista de PLANOS {de, ate (ticks do anel), vel (fração da velocidade real), cam ('tv' | 'atras' |
// 'lateral' | 'linha'), congela?: {tick, s, velDepois}} mais o que a câmera e a linha precisam. Os roteiros nunca
// atravessam um corte do anel (montagem de recomeço, saída de bola: replay-anel.js ultimoCorte) — antes do corte o
// mundo desenhado era outro. O relógio do replay anda em ticks fracionários (lerQuadro interpola).
//
// Transmissão (PESQUISA-ESTADIO.md §Replay): o gol tem 2 planos — a jogada na câmera de TV na velocidade real e o chute
// de trás do gol em câmera lenta —, mais a lateral baixa bem lenta no golaço (EA FC 25: replays com câmeras próprias,
// "3 ângulos"); o impedimento é o do VAR: câmera alinhada com a linha até o toque (P1 'linha') e a ANÁLISE
// semiautomática congelada no passe (P2 'saot': render/replay-saot.js; Premier League/FA 2025, FIFA 2022). A checagem de
// POSIÇÃO LEGAL (a mesma análise, verde) entra no fim do replay do gol e do "Replay" da pausa quando o lance foi
// apertado (replay-saot.js checagemLegal). Um plano 'saot' é SÓ congelado (de = ate = o passe; congela.s = a análise).
// 3ª e 4ª câmeras do gol (pedidos do dono de 12/10): depois de TV, atrás [e lateral] entram a 1ª PESSOA do autor
// ('primeira', 0,6×) e a VISÃO DO TREINADOR do time que marcou ('treinador', 1×, com o `corte` da parte 1 — o que ele vê —
// para a parte 2 — ele reagindo), com orçamento próprio (REPLAY.gol.extras); a checagem de posição legal continua por
// último. Os planos de antes ficam campo a campo iguais (planosExtrasGol só acrescenta).
// Replays nas PARADAS (pedido do dono de 22/10; PLANO-CENAS.md §2; js/lances.js): a falta e a chance perdida na bola
// parada, em 2 planos — a jogada na TV 1× e o lance mais fechado e mais lento ('fechada' na falta, 'atras' na chance) —,
// ≤ REPLAY_PARADA.maximo s (roteiroParada).
import { REPLAY, CAMPO } from '../config.js';
import { REPLAY_PARADA, ehChance } from '../lances.js';
import { bolaNoTick, jogadorNoTick } from './replay-anel.js';
import { cenaImpedimento, checagemLegal, faseSaot, duracaoSaot } from './replay-saot.js';
import { enquadrarPrimeira, enquadrarTreinador, corpoNaLente, lenteRuimPrimeira } from './replay-olhos.js';

const s60 = s => Math.round(s * 60);
const _b = { x: 0, y: 0, z: 0 };

/**
 * A pose do plano 'atras' do replay (atrás do gol, alta, por cima da rede; render/replay.js), pura: o gol do lado `s` (±1) e o
 * ponto seguido (lx, ly, lz: a bola com a mola do plano) → out = {px, py, pz (a lente), lx, ly, lz (o ponto olhado)}. O
 * teste-fotografos confere o cone dela até a bola e a boca do gol.
 */
export function poseAtrasReplay(s, lx, ly, lz, out = {}) {
  const A = REPLAY.atras;
  out.px = s * (CAMPO.meioX + A.recuo); out.py = A.altura;
  out.pz = Math.max(-A.ladoMax, Math.min(A.ladoMax, lz * A.lado));
  out.lx = lx; out.ly = Math.max(0.6, ly * 0.6); out.lz = lz;
  return out;
}

/** Duração (s reais) de um roteiro: soma dos planos na velocidade de cada um, mais os congelamentos. */
export function duracao(r) {
  if (!r) return 0;
  let s = 0;
  for (const p of r.planos) {
    if (p.congela) {
      const c = Math.min(Math.max(p.congela.tick, p.de), p.ate);
      s += (c - p.de) / 60 / p.vel + p.congela.s + (p.ate - c) / 60 / (p.congela.velDepois ?? p.vel);
    } else s += (p.ate - p.de) / 60 / p.vel;
  }
  return s;
}

/** Golaço: a bola estava a ≥ REPLAY.gol.golaco m do centro do gol atacado (lado ±1) no tick do chute. */
export function ehGolaco(anel, chuteTick, lado) {
  if (chuteTick == null) return false;
  const b = bolaNoTick(anel, chuteTick, _b);
  if (!b) return false;
  return Math.hypot(b.x - lado * CAMPO.meioX, b.z) >= REPLAY.gol.golaco;
}

/**
 * Roteiro do gol: g = {golTick, chuteTick (tick do último chute/cabeceio que vale o gol; null = sem chute), lado (±1:
 * o gol em que a bola entrou), time? (quem fez o gol: com ele entra a checagem de posição legal), golaco?}. Sem golaco
 * definido, decide pela distância do chute (ehGolaco). Devolve null se o gol já saiu do anel.
 * Com a checagem (checagemLegal achou um passe apertado em posição legal no lance): o replay ganha a análise verde no
 * fim (REPLAY.saot.legal.dura s) e o orçamento cresce REPLAY.saot.extraGol s (12 → 13 s; golaço 14 → 15): primeiro
 * encolhe o plano de TV (nunca começando depois de 0,5 s antes do passe checado), depois o de trás do gol; se ainda não
 * couber, sai sem checagem. Sem checagem o roteiro é exatamente o de antes.
 * O lance LENTO (28/10; a bola que demora a entrar: o chute bloqueado que sobe, quica e entra): o de trás do gol pode
 * começar até `lentoAntes` s antes do GOL; depois sai a lateral do golaço; por último o de trás do gol — a base fica
 * SEMPRE ≤ 12 s (golaço 14; checagem + 1) e, com os extras ≤ 7 s, o total ≤ 19/21 (+ 1). Ver montarGol.
 * Extras (12/10; g.extras === false desliga): g.autor (id do autor de verdade), g.contra, g.desvio, g.tipoChute ('chute' |
 * 'cabeceio'), g.reduzirMovimento — a 1ª pessoa e a visão do treinador entram antes da checagem (planosExtrasGol).
 */
export function roteiroGol(anel, g) {
  const base = montarGol(anel, g, null);
  let r = base;
  if (base && g.time != null && g.checagem !== false) {
    // o passe checado tem de caber no plano de TV com 0,5 s antes dele: a partir do começo mais cedo possível da TV
    const cena = checagemLegal(anel, { golTick: g.golTick, time: g.time, lado: g.lado, de: base.iniTV + 30 });
    if (cena) r = montarGol(anel, g, cena) ?? base;
  }
  // 3ª e 4ª câmeras: logo antes da checagem (que fica por último); a parte antiga não muda (orçamento próprio)
  if (r && g.extras !== false) {
    const ex = planosExtrasGol(anel, { ...g, chuteTick: g.chuteTick != null && anel.slot(g.chuteTick) >= 0 ? g.chuteTick : null }, r);
    if (ex.length) { const i = r.planos.findIndex(p => p.cam === 'saot'); r.planos.splice(i < 0 ? r.planos.length : i, 0, ...ex); }
  }
  return r;
}

/** Os planos do gol; `chk` = a cena de posição legal (null: o roteiro de sempre). Null se não couber. */
function montarGol(anel, g, chk) {
  const G = REPLAY.gol;
  const { golTick, lado } = g;
  if (anel.slot(golTick) < 0) return null;
  const chute = g.chuteTick != null && anel.slot(g.chuteTick) >= 0 ? g.chuteTick : Math.max(anel.primeiro, golTick - 45);
  // fim: nunca no corte depois do gol (montagem da saída ou do intervalo: o mundo desenhado já é outro)
  const cDepois = anel.primeiroCorte(golTick + 1, Math.min(anel.ultimo, golTick + s60(Math.max(G.depois, G.lentoDepois))));
  const fimMax = cDepois != null ? cDepois - 1 : anel.ultimo;
  const fimTV = Math.min(fimMax, golTick + s60(G.depois));
  // começo: chute − antes, ou depois do último corte (a jogada desenhada antes dele era outra)
  let ini = Math.max(anel.primeiro, chute - s60(G.antes));
  const c = anel.ultimoCorte(ini, golTick);
  if (c != null) ini = c;
  const iniTV = ini;
  const fimA = Math.min(fimMax, golTick + s60(G.lentoDepois));
  // golaço: o 3º plano (lateral baixa) em volta do chute
  const golaco = g.golaco ?? ehGolaco(anel, g.chuteTick, lado);
  let lat = golaco ? { de: Math.max(ini, chute - s60(G.lateralAntes)), ate: Math.min(fimMax, chute + s60(G.lateralDepois)), vel: G.vel[2], cam: 'lateral' } : null;
  // com a checagem: + extraGol no orçamento, − a análise (que entra no fim)
  const extra = chk ? REPLAY.saot.extraGol : 0, analise = chk ? duracaoSaot('legal') : 0;
  const pisoTV = chk ? Math.min(chute - s60(G.antesMin), chk.fotoTick - 30) : chute - s60(G.antesMin);
  // TV + atrás ≤ orçamento: o começo do plano de TV encolhe (até antesMin antes do chute — com a checagem, até 0,5 s antes
  // do passe checado, se for antes); se ainda passar, o começo do plano de trás do gol (até 0,3 s antes do chute).
  // 28/10 (o LANCE LENTO: o chute bloqueado que sobe da perna, quica, bate na trave e entra 2–3 s depois; a classe nova do
  // goleiro realista): com Δ = gol − chute, os pisos de cima davam a base ≥ 4,9 + 3Δ s (+ 3,14 da lateral no golaço) e
  // nada mais encolhia — Δ ≳ 2 s passava dos 12/14 s do contrato (semente 102: 16,94 s; 14 do CI: 15,19). A leitura do lance
  // fica: a TV (1×) mostra o chute e o desvio inteiros (os pisos dela não mudam); o de trás do gol (0,5×) é o plano "mais
  // fechado e mais lento" da transmissão (patente US7657836) e mostra o GOL: se ainda passar, o começo dele vai para perto
  // do gol, até `lentoAntes` s antes DELE (o mesmo 1 s, contado do gol em vez do chute: 4 s de plano no mínimo, a ordem do
  // plano de replay da SoccerNet — 6,8 s em média); se ainda passar, sai o 3º ângulo, a lateral do golaço ("se dá para
  // resolver em dois ângulos, melhor que em três" — LaLiga; a SoccerNet: 1 a 3 ângulos por lance), e o orçamento volta a
  // ser só de TV + atrás; por último (só fora do golaço, com Δ ≳ 5,7 s — nenhum nas partidas medidas; no golaço a TV, ≤ 8,3 s
  // na saída de bola pelo anel de 10 s, sempre cabe com o de trás do gol no piso), sai o de trás do gol e fica a TV (≤ 10 s:
  // o anel). Com a checagem, o passo novo NÃO roda (\`!chk\`): não cabendo com os pisos de sempre, sai a checagem como
  // antes e a base sem ela recebe o tratamento do lance lento (com o passo também na checagem, gols comuns com o passe
  // apertado e Δ ~1–2 s ficavam com a checagem e o de trás do gol começava DEPOIS do chute: 53 de 136 na revisão).
  // Sem a checagem, nos gols que já cabiam nada muda (o passo novo só age no excesso que sobrava).
  let iniA, comA = true;
  const total = () => (fimTV - ini) / 60 / G.vel[0] + (comA ? (fimA - iniA) / 60 / G.vel[1] : 0);
  const encaixar = () => {
    const orcamento = (golaco ? G.maximoGolaco + extra - (lat ? Math.max(0, lat.ate - lat.de) / 60 / G.vel[2] : 0) : G.maximo + extra) - analise;
    ini = iniTV; iniA = Math.max(ini, chute - s60(G.lentoAntes));
    let excesso = total() - orcamento;
    if (excesso > 0) ini = Math.max(ini, Math.min(ini + s60(excesso * G.vel[0]), pisoTV));
    excesso = total() - orcamento;
    if (excesso > 0 && comA) iniA = Math.max(iniA, Math.min(iniA + Math.ceil(excesso * 60 * G.vel[1]), chute - 18));
    excesso = total() - orcamento;
    if (excesso > 1e-9 && comA && !chk) iniA = Math.max(iniA, Math.min(iniA + Math.ceil(excesso * 60 * G.vel[1]), golTick - s60(G.lentoAntes)));
    return total() <= orcamento + 1e-9;
  };
  let cabe = encaixar();
  if (chk && (!cabe || ini > chk.fotoTick - 30)) return null;
  if (!cabe && lat) { lat = null; cabe = encaixar(); }
  if (!cabe) { comA = false; encaixar(); }
  const planos = [{ de: ini, ate: fimTV, vel: G.vel[0], cam: 'tv' }];
  if (comA) planos.push({ de: iniA, ate: fimA, vel: G.vel[1], cam: 'atras' });
  if (lat) { lat.de = Math.max(lat.de, ini); planos.push(lat); }
  const validos = planos.filter(p => p.ate > p.de);
  if (!validos.length) return null;
  const r = { tipo: 'gol', planos: validos, lado: lado >= 0 ? 1 : -1, golTick, chuteTick: chute, golaco };
  // (fora da enumeração: o roteiro sem checagem fica igual ao de antes, campo a campo)
  Object.defineProperty(r, 'iniTV', { value: iniTV, enumerable: false });
  if (chk) { r.planos.push(planoSaot(chk)); r.checagem = true; }
  return r;
}

const durPlano = p => (p.ate - p.de) / 60 / p.vel;
/**
 * Os planos extras do replay do gol (12/10): a 1ª PESSOA do autor e a VISÃO DO TREINADOR do time que marcou. g = {golTick,
 * chuteTick (null = sem chute), lado, time, autor, contra, desvio, tipoChute, reduzirMovimento}; base = o roteiro de antes
 * (os planos dele não mudam). Regras:
 *  - nenhum plano atravessa um corte (começa depois do último antes do chute; acaba antes do primeiro depois do gol);
 *  - 1ª pessoa: chute − antes a gol + depois, 0,6× (sem gol contra, sem autor ou chute no anel, sem "reduzir movimento");
 *    outro corpo a < 0,3 m da lente no quadro corta o fim dela (fica se sobrar ≥ sobraMin s reais; senão sai);
 *  - treinador (id 210 + time): parte 1 de chute − antes até gol + corte, parte 2 até gol + fim (sem lugar para a câmera ou
 *    com < parte2Min s, sai só a parte 2); o plano com < planoMin s sai;
 *  - extras ≤ REPLAY.gol.extras.maximo s: encolhe o começo da 1ª pessoa (até chute − primeiraMin), o fim da parte 2 (até
 *    gol + parte2Min) e o começo da parte 1 (até chute − parte1Min), nessa ordem; se ainda passar, a 1ª pessoa sai e o
 *    treinador volta ao plano dele (encolhendo só o que passar); no lance lento (28/10) a parte 1 começa mais perto do gol,
 *    até gol − Tr.antes — os extras ficam sempre ≤ extras.maximo.
 * Cada plano leva o enquadramento (replay-olhos.js) fora da enumeração (o roteiro impresso fica pequeno).
 */
export function planosExtrasGol(anel, g, base) {
  const out = [];
  if (!base || g.time == null) return out;
  const F = REPLAY.primeira, Tr = REPLAY.treinador, X = REPLAY.gol.extras;
  const { golTick, lado } = g;
  const chute = g.chuteTick != null && anel.slot(g.chuteTick) >= 0 ? g.chuteTick : null;
  const cDepois = anel.primeiroCorte(golTick + 1, Math.min(anel.ultimo, golTick + s60(Math.max(Tr.fim, F.depois) + 0.5)));
  const fimMax = cDepois != null ? cDepois - 1 : anel.ultimo;
  // o começo: depois do último corte ATÉ O GOL (contraprova 15/10: um corte entre o chute e o gol — o autor levado longe no
  // passo seguinte ao chute, como no gol roteirizado dos testes — era atravessado: a 1ª pessoa começava no autor do outro
  // lado do campo e a câmera pulava 52 m no meio do plano)
  const inicio = t => { let de = Math.max(anel.primeiro, t); const c = anel.ultimoCorte(de, golTick); if (c != null) de = c; return de; };
  // 1ª pessoa (só com a corrida antes do chute no anel: ≥ extras.primeiraMin s dela depois do último corte)
  let prim = null;
  if (chute != null && !g.contra && !g.reduzirMovimento && g.autor != null && jogadorNoTick(anel, chute, g.autor)) {
    prim = { de: inicio(chute - s60(F.antes)), ate: Math.min(fimMax, golTick + s60(F.depois)), vel: F.vel, cam: 'primeira', autor: g.autor, chuteTick: chute, golTick, lado: lado >= 0 ? 1 : -1, tipoChute: g.tipoChute ?? 'chute', desvio: !!g.desvio };
    if (prim.ate <= prim.de || prim.de > chute - s60(X.primeiraMin)) prim = null;
  }
  // treinador do time que marcou (no gol contra, o que ganhou o gol: g.time)
  let tr = null;
  const tec = 210 + (g.time === 1 ? 1 : 0);
  const ref = chute ?? Math.max(anel.primeiro, golTick - 45);
  if (jogadorNoTick(anel, golTick, tec)) {
    const corte = golTick + s60(Tr.corte);
    tr = { de: inicio(ref - s60(Tr.antes)), corte: corte <= fimMax ? corte : null, ate: Math.min(fimMax, golTick + s60(Tr.fim)), vel: Tr.vel, cam: 'treinador', tecnico: tec, golTick, chuteTick: ref, lado: lado >= 0 ? 1 : -1 };
    if (tr.corte == null || (tr.ate - tr.corte) / 60 < Tr.parte2Min) { tr.ate = Math.min(tr.ate, tr.corte ?? tr.ate); tr.corte = null; }
  }
  // orçamento dos extras
  const total = () => (prim ? durPlano(prim) : 0) + (tr ? durPlano(tr) : 0);
  const tr0 = tr && { de: tr.de, corte: tr.corte, ate: tr.ate };
  const encolher = () => {
    let exc = total() - X.maximo;
    if (exc > 0 && prim) { const lim = Math.max(prim.de, chute - s60(X.primeiraMin)); prim.de = Math.min(lim, prim.de + Math.ceil(exc * 60 * prim.vel)); exc = total() - X.maximo; }
    if (exc > 0 && tr && tr.corte != null) { const lim = tr.corte + s60(X.parte2Min); tr.ate = Math.max(Math.min(tr.ate, lim), tr.ate - Math.ceil(exc * 60 * tr.vel)); exc = total() - X.maximo; }
    if (exc > 0 && tr) { const lim = Math.max(tr.de, ref - s60(X.parte1Min)); tr.de = Math.min(lim, tr.de + Math.ceil(exc * 60 * tr.vel)); exc = total() - X.maximo; }
    return exc;
  };
  let exc = encolher();
  // a 1ª pessoa não cabe: sai — e o treinador, que só encolheu para dar lugar a ela, volta ao plano dele e encolhe só o que
  // ele mesmo passar (28/10: antes ficava encolhido, com a parte 2 de 1,5 s, no gol lento)
  if (exc > 1e-9 && prim) { prim = null; if (tr) Object.assign(tr, tr0); exc = encolher(); }
  // 28/10 (o lance LENTO, Δ = gol − chute ≳ 4,9 s; nenhum nas partidas medidas): sem a 1ª pessoa, o treinador sozinho ainda
  // passava de extras.maximo (de chute − parte1Min ao corte e a parte 2 mínima já são Δ + 2,1 s) e o total do replay
  // estourava: a parte 1 começa mais perto do gol, até Tr.antes s antes DELE (o mesmo 0,8 s, contado do gol; o chute e o
  // desvio já passaram na TV, no de trás do gol e na lateral) — a reação dele (a parte 2) fica. Assim os extras ficam
  // SEMPRE ≤ extras.maximo (no pior caso 0,8 + 0,3 + parte2Min s) e o total ≤ a base + extras.maximo.
  if (exc > 1e-9 && tr) { const lim = Math.max(tr.de, golTick - s60(Tr.antes)); tr.de = Math.min(lim, tr.de + Math.ceil(exc * 60 * tr.vel)); exc = total() - X.maximo; }
  if (exc > 1e-9) tr = null; // (rede de segurança: não acontece com as constantes de hoje)
  // enquadramentos e os cortes da 1ª pessoa: os passos RUINS do plano — outro corpo a < `corpo` m da lente no quadro, a
  // lente dentro de algo sólido (o gol, as placas...; folga `solidoFolga`) ou perto do chão, o próprio corpo a < `proprio`
  // m dela — depois do chute acabam o plano antes (fica se sobrar ≥ sobraMin s reais); antes do chute, ele começa depois do
  // último (fica com ≥ extras.primeiraMin s antes do chute); senão sai. O enquadramento muda com o plano (a suavização e o
  // limite do giro vão até a borda): de novo, até não sobrar nenhum (15/10: um corte só deixava passar o que o
  // enquadramento novo trazia; a lente dentro do gol nem era olhada)
  if (prim) {
    let e = enquadrarPrimeira(anel, prim);
    const ruins = [];
    for (let it = 0; e; it++) {
      ruins.length = 0;
      corpoNaLente(anel, e, F.corpo, prim.autor, ruins);
      lenteRuimPrimeira(anel, e, F.solidoFolga, F.proprio, ruins);
      if (!ruins.length) break;
      if (it >= 6) { e = null; break; }
      let antes = -1, depois = Infinity;
      for (const t of ruins) { if (t < prim.chuteTick) antes = Math.max(antes, t); else depois = Math.min(depois, t); }
      if (antes >= 0) {
        if (antes + 1 > prim.chuteTick - s60(X.primeiraMin)) { e = null; break; }
        prim.de = antes + 1;
      }
      if (depois < Infinity) {
        if ((depois - 1 - prim.de) / 60 / prim.vel < F.sobraMin) { e = null; break; }
        prim.ate = depois - 1; prim.cortadoPelaLente = true;
      }
      e = enquadrarPrimeira(anel, prim);
    }
    if (e) { Object.defineProperty(prim, 'enq', { value: e, enumerable: false, writable: true }); out.push(prim); }
  }
  if (tr && durPlano(tr) >= Tr.planoMin) {
    const e = enquadrarTreinador(anel, tr);
    if (e) {
      if (tr.corte != null && !e.parte2) { tr.ate = tr.corte; tr.corte = null; e.corte = null; e.ate = tr.ate; }
      if (durPlano(tr) >= Tr.planoMin) { Object.defineProperty(tr, 'enq', { value: e, enumerable: false, writable: true }); out.push(tr); }
    }
  }
  return out;
}

/** O plano da análise semiautomática: só congelado no passe (de = ate), a câmera 'saot', `cena` de replay-saot.js. */
function planoSaot(cena) {
  const t = cena.fotoTick;
  return { de: t, ate: t, vel: 1, cam: 'saot', congela: { tick: t, s: duracaoSaot(cena.tipo), velDepois: 1 }, saot: cena };
}

/**
 * Roteiro do impedimento: i = {fotoTick (o passe: a foto da Regra 11), apitoTick, linhaX, idImpedido, time (do
 * impedido), lado (±1: para onde o time do impedido ataca), defensor (id de quem fazia a linha; null = a bola ou o
 * meio), por (quem passou), parteAtac, parteDef ([x, y, z, junta]: as partes que a regra usou, item 57)}. P1 'linha':
 * a câmera alinhada com a linha, `vel` até o passe (a linha entra no quadro do
 * passe, sem congelar) e daí até o toque do impedido; P2 'saot': a análise semiautomática congelada no passe. Null se o
 * passe já saiu do anel.
 */
export function roteiroImpedimento(anel, i) {
  const I = REPLAY.impedimento;
  const { fotoTick, apitoTick } = i;
  if (fotoTick == null || anel.slot(fotoTick) < 0) return null;
  let ini = Math.max(anel.primeiro, fotoTick - s60(I.antes));
  const c = anel.ultimoCorte(ini, fotoTick);
  if (c != null) ini = c;
  // depois do passe: até o apito (o toque do impedido) em no máximo `depoisMax` s REAIS — o trecho longo (passe longo,
  // o impedido corre antes de tocar) anda mais depressa, até `velDepoisMax`; passou disso, para antes do toque. Nunca
  // atravessa um corte.
  let apito = Math.max(fotoTick, Math.min(anel.ultimo, apitoTick));
  const cd = anel.primeiroCorte(fotoTick + 1, apito);
  if (cd != null) apito = cd - 1;
  const velDepois = Math.min(I.velDepoisMax, Math.max(I.velDepois, (apito - fotoTick) / 60 / I.depoisMax));
  const fim = Math.min(apito, fotoTick + Math.floor(I.depoisMax * velDepois * 60 + 1e-9));
  const planos = [{ de: ini, ate: fim, vel: I.vel, cam: 'linha', congela: { tick: fotoTick, s: 0, velDepois } }];
  const cena = cenaImpedimento(anel, { fotoTick, id: i.idImpedido, defensor: i.defensor, por: i.por, linhaX: i.linhaX, lado: i.lado, parteAtac: i.parteAtac, parteDef: i.parteDef });
  if (cena) planos.push(planoSaot(cena));
  return {
    tipo: 'impedimento', planos,
    linhaX: i.linhaX, fotoTick, apitoTick, idImpedido: i.idImpedido, time: i.time, lado: i.lado >= 0 ? 1 : -1,
    defensor: i.defensor ?? null, por: i.por ?? null,
  };
}

/**
 * Roteiro do replay de uma PARADA (lances.js: o lance da bola morta, armado no main.js e tocado no passo antes da
 * montagem). lance = {classe, tipo, chave (tick do contato ou do chute), fim (tick do desfecho: a trave, a defesa, a bola
 * cruzando a linha), x, z (o ponto do lance), lado (±1: o gol do lance), ateMax? (o último tick que pode aparecer: o
 * expulso sai do mundo no passo da bola morta)}.
 *  - falta (penalti, vermelho, amarelo, faltaPerto): P1 'tv' 1× de chave − tv.antes até chave + tv.depois; P2 'fechada'
 *    (a TV do replay com o campo de visão fechado no lance) a lento.vel de chave − lento.antes até chave + lento.depois;
 *  - chance (lances.js ehChance: trave, espalmada, bloqueio, passouPerto, chuteFora): P1 'tv' 1× de chave − tv.antes até o
 *    desfecho + tv.depoisChance; P2 'atras'
 *    (atrás do gol) a lento.vel de chave − lento.antesChance até o desfecho + lento.depoisChance.
 * Total ≤ REPLAY_PARADA.maximo s: encolhe o começo do P1 (até chave − tv.antesMin) e depois o P2 (o começo até chave −
 * 0,3 s, o fim até o desfecho + 0,3 s; ainda passando, ele sai). Nenhum plano atravessa um corte (começa no último antes
 * da chave, acaba antes do primeiro depois dela) nem passa de ateMax. Null com a chave fora do anel (ou nada para mostrar).
 */
export function roteiroParada(anel, lance) {
  if (!lance || lance.chave == null || lance.chave < 0 || anel.slot(lance.chave) < 0) return null;
  const R = REPLAY_PARADA, k = lance.chave, chance = ehChance(lance.tipo);
  const desfecho = Math.max(k, lance.fim ?? k);
  // até onde dá: o fim do anel, o ateMax e o passo antes do 1º corte depois da chave
  let lim = Math.min(anel.ultimo, lance.ateMax ?? Infinity);
  const cD = lim > k ? anel.primeiroCorte(k + 1, lim) : null;
  if (cD != null) lim = cD - 1;
  // começo: chave − antes, ou o último corte até a chave (a jogada desenhada antes dele era outra)
  let base = Math.max(anel.primeiro, k - s60(R.tv.antes));
  const c = anel.ultimoCorte(base, k);
  if (c != null) base = c;
  let ini = base;
  let fimTV = Math.min(lim, chance ? desfecho + s60(R.tv.depoisChance) : k + s60(R.tv.depois));
  let iniL = Math.max(base, k - s60(chance ? R.lento.antesChance : R.lento.antes));
  let fimL = Math.min(lim, chance ? desfecho + s60(R.lento.depoisChance) : k + s60(R.lento.depois));
  // a falta sem o "depois" (o expulso sai do mundo no passo da bola morta: o replay acaba no contato): o lento fica com a
  // aproximação inteira, antes + depois, antes do contato
  if (!chance && lim < k + s60(R.lento.depois)) iniL = Math.max(base, lim - s60(R.lento.antes + R.lento.depois));
  if (fimTV <= ini) return null;
  let comLento = fimL > iniL;
  const total = () => (fimTV - ini) / 60 / R.tv.vel + (comLento ? (fimL - iniL) / 60 / R.lento.vel : 0);
  // orçamento: o começo do P1 primeiro (até antesMin antes da chave), depois o P2 (começo, fim), depois ele sai
  let exc = total() - R.maximo;
  if (exc > 0) ini = Math.min(Math.max(ini, k - s60(R.tv.antesMin)), ini + Math.ceil(exc * 60 * R.tv.vel));
  exc = total() - R.maximo;
  if (exc > 0 && comLento) iniL = Math.min(Math.max(iniL, k - 18), iniL + Math.ceil(exc * 60 * R.lento.vel));
  exc = total() - R.maximo;
  if (exc > 0 && comLento) fimL = Math.max(Math.min(fimL, desfecho + 18), fimL - Math.ceil(exc * 60 * R.lento.vel));
  if (comLento && (fimL <= iniL || total() > R.maximo + 1e-9)) {
    // o P2 saiu: o P1 volta a começar em `base` (sozinho ele cabe), encolhendo de novo só se ainda passar
    comLento = false; ini = base;
    exc = total() - R.maximo;
    if (exc > 0) ini = Math.min(Math.max(ini, k - s60(R.tv.antesMin)), ini + Math.ceil(exc * 60 * R.tv.vel));
  }
  // (só o P1 e ainda passando — desfecho longe da chave: o fim dele encolhe)
  exc = total() - R.maximo;
  if (exc > 0) fimTV = Math.max(ini + 1, fimTV - Math.ceil(exc * 60 * R.tv.vel));
  const planos = [{ de: ini, ate: fimTV, vel: R.tv.vel, cam: 'tv' }];
  if (comLento) planos.push({ de: iniL, ate: fimL, vel: R.lento.vel, cam: chance ? 'atras' : 'fechada' });
  return {
    tipo: 'parada', planos, lado: lance.lado >= 0 ? 1 : -1, chave: k, fim: desfecho, classe: lance.classe, lance: lance.tipo,
    x: lance.x, z: lance.z,
  };
}

/**
 * Roteiro de um LANCE GUARDADO (render/lances-guarda.js; os lances do intervalo e os "Melhores momentos" do fim: PLANO-CENAS.md
 * §4.2): um plano 'tv' 1× com o trecho inteiro da `fonte` — o mini-anel em que o lance foi descomprimido (tocar) —, sem
 * atravessar corte (começa no último). lance = a meta do guardador ({tipo, classe, chave, fim, de, ate, lado, x, z}; sem
 * de/ate, a fonte inteira). Null com a fonte vazia ou menos de 0,5 s.
 */
export function roteiroLance(fonte, lance = null) {
  if (!fonte || fonte.ultimo < 0) return null;
  let de = Math.max(fonte.primeiro, lance?.de ?? fonte.primeiro);
  const ate = Math.min(fonte.ultimo, lance?.ate ?? fonte.ultimo);
  if (ate <= de) return null;
  const c = fonte.ultimoCorte(de + 1, ate);
  if (c != null) de = c;
  if (ate - de < 30) return null;
  return {
    tipo: 'lance', planos: [{ de, ate, vel: 1, cam: 'tv' }], lado: (lance?.lado ?? 1) >= 0 ? 1 : -1,
    chave: lance?.chave ?? null, fim: lance?.fim ?? null, classe: lance?.classe ?? null, lance: lance?.tipo ?? null,
    x: lance?.x, z: lance?.z,
  };
}

/**
 * Roteiro do "Replay" da pausa: os últimos `s` segundos (sem atravessar o último corte), na câmera de TV. Pausa logo
 * depois de uma montagem (falta, lateral, escanteio: menos de `menu.minDepoisCorte` s desde o corte), o que vale rever é
 * o lance ANTES dela — o que parou o jogo —, até o corte (sem atravessar o corte anterior). Com `checar`, a checagem
 * de posição legal no fim (como no gol).
 */
export function roteiroMenu(anel, s = REPLAY.segundos, checar = true) {
  if (anel.ultimo < 0) return null;
  const N = s60(s);
  let de = Math.max(anel.primeiro, anel.ultimo - N + 1), ate = anel.ultimo;
  const c = anel.ultimoCorte(de + 1, anel.ultimo);
  if (c != null) {
    de = c;
    if (ate - c < s60(REPLAY.menu.minDepoisCorte)) {
      let de2 = Math.max(anel.primeiro, c - N);
      const c2 = anel.ultimoCorte(de2 + 1, c - 1);
      if (c2 != null) de2 = c2;
      if (c - 1 - de2 >= 30) { de = de2; ate = c - 1; }
    }
  }
  if (ate - de < 30) return null; // menos de 0,5 s de jogada: nada para rever
  const r = { tipo: 'menu', planos: [{ de, ate, vel: REPLAY.menu.vel, cam: 'tv' }], lado: 1 };
  // checagem de posição legal no fim, se a jogada tem um passe apertado que acabou em chute ou gol (com 0,5 s antes dele
  // no plano)
  const cena = checar ? checagemLegal(anel, { fimTick: ate, de: de + 30 }) : null;
  if (cena) { r.planos.push(planoSaot(cena)); r.checagem = true; }
  return r;
}

/**
 * Roteiro só da checagem de posição legal mais apertada do anel (testes e prints: `__golaco.replay.saotDeTeste`): sem
 * exigir chute nem gol (critério i), até 1,5 s de TV até o passe e a análise. `limite` (m): outro teto para a margem
 * (testes do desenho quando o anel não tem passe apertado). Null sem nenhuma.
 */
export function roteiroLegalTeste(anel, limite) {
  const cena = checagemLegal(anel, { teste: true, limite });
  if (!cena) return null;
  const c = anel.ultimoCorte(anel.primeiro, cena.fotoTick);
  const de = Math.max(anel.primeiro, c ?? anel.primeiro, cena.fotoTick - 90);
  if (de >= cena.fotoTick) return null;
  return { tipo: 'menu', planos: [{ de, ate: cena.fotoTick, vel: 1, cam: 'tv' }, planoSaot(cena)], lado: 1, checagem: true };
}

// ------------------------------------------------------------------------------------------------ relógio
/** Estado do relógio do replay (reaproveitado: nada é alocado por quadro). */
export function criarRelogio() {
  return { ativo: false, roteiro: null, i: 0, t: 0, congelado: 0, congelou: false, linhaT: 0, quadros: 0, novoPlano: false };
}

function comecarPlano(r, i) {
  r.i = i; const p = r.roteiro.planos[i];
  r.t = p.de; r.congelou = false; r.congelado = 0; r.novoPlano = true;
}

/** Começa um roteiro. Devolve false se ele é vazio. */
export function iniciarRelogio(r, roteiro) {
  if (!roteiro || !roteiro.planos.length || !(roteiro.planos[0].ate > roteiro.planos[0].de)) return false;
  r.roteiro = roteiro; r.ativo = true; r.quadros = 0; r.linhaT = 0;
  comecarPlano(r, 0);
  return true;
}

export function pararRelogio(r) { r.ativo = false; r.roteiro = null; }

/** Plano atual (ou null). */
export function planoAtual(r) { return r.ativo && r.roteiro ? r.roteiro.planos[r.i] : null; }

/** Velocidade agora (0 com o quadro congelado). */
export function velocidadeAgora(r) {
  const p = planoAtual(r);
  if (!p) return 0;
  if (p.congela && !r.congelou && r.t >= p.congela.tick) return 0;
  if (p.congela && r.congelou) return p.congela.velDepois ?? p.vel;
  return p.vel;
}

/**
 * Avança dt s reais. O tick do replay anda dt × 60 × vel; no tick do congelamento fica parado `congela.s` s (depois
 * segue a velDepois). No fim de um plano começa o próximo; no fim do último, desliga. Devolve false quando acabou.
 */
export function avancarRelogio(r, dt) {
  if (!r.ativo) return false;
  const p = planoAtual(r);
  r.quadros++;
  r.novoPlano = false;
  if (p.congela && !r.congelou && r.t >= p.congela.tick) {
    r.t = p.congela.tick;
    if (p.congela.s > 0) {
      r.congelado += dt;
      if (r.congelado >= p.congela.s - 1e-9) {
        r.congelou = true; r.congelado = 0;
        // nada para tocar depois do congelamento (a análise: de = ate = o tick do passe): o plano acaba neste quadro,
        // sem um quadro a mais parado (a 30 qps o impedimento passava 1 quadro dos 7,5 s)
        if (p.ate <= p.congela.tick) return fimDoPlano(r, p);
      }
      return true;
    }
    // congela.s = 0 (P1 do impedimento): só a troca de velocidade no quadro do passe, sem parar
    r.congelou = true;
  }
  const vel = p.congela && r.congelou ? (p.congela.velDepois ?? p.vel) : p.vel;
  r.t += dt * 60 * vel;
  if (p.congela && !r.congelou && r.t > p.congela.tick) r.t = p.congela.tick;
  if (r.t >= p.ate) return fimDoPlano(r, p);
  return true;
}

/** Fim do plano p: começa o próximo (true) ou, no último, desliga (false). */
function fimDoPlano(r, p) {
  if (r.i + 1 < r.roteiro.planos.length) { comecarPlano(r, r.i + 1); return true; }
  r.t = p.ate; pararRelogio(r); return false;
}

/**
 * Tempo (s) desde o corte para a análise no plano 'saot' atual (congelamento acabado: `s`; a análise de = ate acaba no
 * mesmo quadro em que o congelamento termina, então o último quadro desenhado é o de s − dt).
 */
export function tempoSaot(r) {
  const p = planoAtual(r);
  if (!p || p.cam !== 'saot') return 0;
  return r.congelou ? p.congela.s : r.congelado;
}

const _fs = {};
const COR_AMARELA = 0xffd84a;
/** Mistura duas cores 0xRRGGBB (t de 0 a 1). */
export function misturarCor(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}

/**
 * Linha de impedimento no quadro do replay, decidida pelo plano: no P1 'linha' do impedimento, do quadro do passe em
 * diante (amarela, entra em `linhaEntra` s; não apaga até o fim do plano); no plano 'saot', sempre — branco-gelo, verde
 * na decisão de posição legal. Escreve em out {visivel, x, opacidade, cor}.
 */
export function linhaDoReplay(r, dt, out) {
  const ro = r.roteiro, p = planoAtual(r);
  if (p && p.cam === 'saot') {
    const sc = p.saot, C = REPLAY.saot.cores;
    faseSaot(tempoSaot(r), sc.tipo, _fs, sc.mesmaLinha);
    // (mais suave que no P1: na análise a parede é a linha e a do chão não pode se confundir com as linhas do campo)
    out.visivel = true; out.x = sc.linhaX; out.opacidade = 0.75;
    out.cor = sc.tipo === 'legal' ? misturarCor(C.gelo, C.legal, _fs.cor) : C.gelo;
    return out;
  }
  if (!r.ativo || !ro || ro.tipo !== 'impedimento' || !p || p.cam !== 'linha' || r.t < ro.fotoTick - 1e-6) { out.visivel = false; out.opacidade = 0; r.linhaT = 0; return out; }
  r.linhaT += dt;
  out.visivel = true; out.x = ro.linhaX; out.cor = COR_AMARELA;
  out.opacidade = Math.min(1, Math.max(0, r.linhaT / REPLAY.impedimento.linhaEntra)) * 0.95;
  return out;
}
