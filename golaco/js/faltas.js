// Faltas e cartões (IFAB Regra 12; Etapa 4). Puro (sorteios pelo m.rng); constantes em config.js FALTAS; só na partida;
// no Modo Livre (m.livre) não há falta nenhuma: o bote da IA que seria falta vira BOTE_SEM_GANHAR (contato sem apito) e a
// dividida que seria falta segue como lance sem falta.
// Ganchos: sim.js boteIA (bote da IA, falta tática/segurar), defesa.js resolverBote (DIVIDIDA), sim.js colisaoCorpos
// (carga, guardarChoque), defesa.js contatosHomemCarrinho (o CARRINHO: faltaNoCarrinho; item 34). A falta vira
// m.faltaPendente e o evento 'falta'; partida.js decide vantagem, tiro livre ou
// pênalti e o cartão (Regra 12.1: imprudente, temerária = amarelo, força excessiva = vermelho; 12.3: SPA amarelo, DOGSO
// vermelho — na própria área tentando a bola, amarelo e pênalti). E o cartão SEM falta (item 120): a reclamação e a conduta
// antidesportiva depois do apito (reclamacaoNaParada, chamada no partida.js passoPartida). Contrato: CONTRATOS.md.

import { FALTAS, CAMPO, ACOES, PASSO, RECLAMACAO, CLASSICO } from './config.js';
import { MD } from './matdet.js';
import { clamp, lerp } from './mat.js';
import { uniforme, hash01 } from './rng.js';
import { timeDaPessoa } from './tatica.js';

const MX = CAMPO.meioX, AREA_U = CAMPO.meioX - CAMPO.area.profundidade, AREA_W = CAMPO.area.largura / 2;
const COS_DOGSO = MD.cos(FALTAS.dogso.angulo);

function porId(m, id) {
  for (const o of m.jogadores) if (o.id === id) return o;
  return null;
}

/** Direção do condutor: a da corrida (≥ 1 m/s), senão o rumo do corpo. */
function direcao(c) {
  const v = MD.hypot(c.vx, c.vz);
  if (v >= 1) return { x: c.vx / v, z: c.vz / v, v };
  return { x: MD.cos(c.rumo), z: MD.sin(c.rumo), v };
}

/** De onde o defensor `d` chega ao condutor `c`: 'frente' | 'lado' | 'tras' (pela direção do condutor). */
export function chegada(d, c) {
  const u = direcao(c);
  const dx = d.x - c.x, dz = d.z - c.z, l = MD.hypot(dx, dz) || 1;
  const cos = (dx * u.x + dz * u.z) / l;
  return cos > 0.35 ? 'frente' : cos < -0.45 ? 'tras' : 'lado';
}

/** O ponto (x, z) está dentro da área que o time `t` defende? */
export function naAreaDe(m, t, x, z) {
  const s = -m.ataca[t]; // o gol do time t fica em x = s · 52,5
  return x * s > AREA_U && Math.abs(z) < AREA_W;
}

/**
 * Chance clara de gol (DOGSO, os 4 critérios da Regra 12.3): o condutor `c` está a ≤ FALTAS.dogso.dist do gol que ataca,
 * indo para ele (ângulo entre a corrida e o gol ≤ dogso.angulo, a ≥ 2 m/s), com a bola dominada, e nenhum defensor de
 * linha (fora o que fez a falta) entre ele e o gol.
 */
export function chanceClara(m, c, def) {
  if (m.posse !== c.id) return false;
  const lado = m.ataca[c.time];
  const gx = lado * MX;
  const dist = MD.hypot(gx - c.x, c.z);
  if (dist > FALTAS.dogso.dist) return false;
  const u = direcao(c);
  if (u.v < 2) return false;
  // (cosseno do ângulo entre a corrida e o gol, sem acos: a conta fica igual em todo motor JS)
  if ((u.x * (gx - c.x) + u.z * (0 - c.z)) / (dist || 1) < COS_DOGSO) return false;
  for (const o of m.jogadores) {
    if (o.time === c.time || o === def || o.posicao === 'GOL') continue;
    // entre ele e o gol: mais perto do gol que ele e dentro do cone de ±25° até o gol
    if ((o.x - c.x) * lado <= 0) continue;
    const ox = o.x - c.x, oz = o.z - c.z, ol = MD.hypot(ox, oz) || 1;
    const cosG = (ox * (gx - c.x) + oz * (0 - c.z)) / (ol * (dist || 1));
    if (cosG > 0.9) return false;
  }
  return true;
}

/**
 * Ataque promissor (SPA): o condutor dominando a bola no campo de ataque (a ≥ spa.u m do meio), indo para a frente a ≥
 * spa.vFrente m/s, com no máximo spa.defensores defensores de linha entre ele e a linha de fundo.
 */
export function ataquePromissor(m, c) {
  if (m.posse !== c.id) return false;
  const lado = m.ataca[c.time];
  if (c.x * lado < FALTAS.spa.u || c.vx * lado < FALTAS.spa.vFrente) return false;
  let n = 0;
  for (const o of m.jogadores) if (o.time !== c.time && o.posicao !== 'GOL' && (o.x - c.x) * lado > 0) n++;
  return n <= FALTAS.spa.defensores;
}

/**
 * Monta a falta do defensor `d` no condutor `c` (pura, sem sortear): {def, cond, time (de quem sofreu), x, z, area
 * (pênalti), chegada, v (de quem chegou), grau, cartao, motivo, origem}. O cartão: excessivo → vermelho; DOGSO →
 * vermelho (na área, com tentativa de jogar a bola → amarelo); temerário → amarelo; SPA → amarelo; senão nenhum.
 * `tentouBola`: o bote/dividida (tentou jogar a bola) × carga/segurar (não tentou). `temerario`: o temerário já sorteado
 * (o carrinho, faltaNoCarrinho; os outros chamadores não o passam). SPA na própria área com a tentativa de jogar a bola
 * (o bote da IA, a DIVIDIDA e o carrinho): pênalti SEM cartão (Regra 12.4: "except where the referee awards a penalty kick for
 * an offence which was an attempt to play the ball or for a challenge for the ball"; item 74 — até ele, só no carrinho).
 */
export function montarFalta(m, d, c, origem, tentouBola, excessivo = false, temerario = false) {
  const ch = chegada(d, c);
  const v = MD.hypot(d.vx, d.vz);
  const area = naAreaDe(m, d.time, c.x, c.z);
  let grau = 'imprudente';
  if (excessivo) grau = 'excessivo';
  else if (temerario) grau = 'temerario';
  else if (ch === 'tras' && v >= FALTAS.temerario) grau = 'temerario';
  else if (ch === 'tras' && origem === 'carga' && forcaContato(m, d, c) >= FALTAS.carga.temeraria) grau = 'temerario';
  const dogso = chanceClara(m, c, d);
  let cartao = null, motivo = grau;
  if (grau === 'excessivo') { cartao = 'vermelho'; motivo = 'forcaExcessiva'; }
  else if (dogso && !(area && tentouBola)) { cartao = 'vermelho'; motivo = 'dogso'; }
  else if (dogso) { cartao = 'amarelo'; motivo = 'dogsoArea'; }
  else if (grau === 'temerario') cartao = 'amarelo';
  else if (origem === 'tatica' || (ataquePromissor(m, c) && !(area && tentouBola))) { cartao = 'amarelo'; motivo = 'spa'; }
  return { def: d.id, cond: c.id, time: c.time, x: c.x, z: c.z, area, chegada: ch, v, grau, cartao, motivo, origem, tick: m.tick };
}

/** Registra a falta do passo (a 1ª vale): m.faltaPendente e o evento 'falta'. */
export function registrarFalta(m, f) {
  if (m.faltaPendente) return false;
  m.faltaPendente = f;
  m.eventos.push({ tipo: 'falta', def: f.def, id: f.cond, time: f.time, x: f.x, z: f.z, area: f.area, grau: f.grau, cartao: f.cartao, motivo: f.motivo, origem: f.origem });
  return true;
}

/**
 * Força do contato de `d` em `c` (m/s, ≥ 0): min(v_d · n, (v_d − v_c) · n)⁺, n de d para c, ou a do choque guardado
 * (guardarChoque) nos últimos FALTAS.forca.janela s; 0 além de FALTAS.forca.alcance m (CONTRATOS.md "Faltas com sentido").
 */
export function forcaContato(m, d, c) {
  const rx = c.x - d.x, rz = c.z - d.z, l = MD.hypot(rx, rz) || 1;
  if (l > FALTAS.forca.alcance) return 0;
  const nx = rx / l, nz = rz / l;
  let f = Math.max(0, Math.min(d.vx * nx + d.vz * nz, (d.vx - c.vx) * nx + (d.vz - c.vz) * nz));
  const ch = d.choque;
  if (ch && ch.id === c.id && (m.tick - ch.tick) * PASSO <= FALTAS.forca.janela) f = Math.max(f, ch.f);
  return f;
}

/** Memória do choque (sim.js colisaoCorpos, antes da resposta): a força com que cada um entrou no outro (a maior da janela). */
export function guardarChoque(m, p, q, nx, nz) {
  const rv = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; // > 0: fechando
  if (rv <= 0) return;
  const fp = Math.max(0, Math.min(p.vx * nx + p.vz * nz, rv)), fq = Math.max(0, Math.min(-(q.vx * nx + q.vz * nz), rv));
  anotarChoque(m, p, q.id, fp);
  anotarChoque(m, q, p.id, fq);
}
function anotarChoque(m, j, id, f) {
  const ch = j.choque;
  if (ch && ch.id === id && f < ch.f && (m.tick - ch.tick) * PASSO <= FALTAS.forca.janela) return;
  if (ch) { ch.id = id; ch.tick = m.tick; ch.f = f; } else j.choque = { id, tick: m.tick, f };
}

/** Fator da força no bote: 0 até FALTAS.forca.min, rampa até cheia, × (1 + porForca · (f − min)). */
export function fatorForca(f) {
  const F = FALTAS.forca;
  return clamp((f - F.min) / (F.cheia - F.min), 0, 1) * (1 + F.porForca * Math.max(0, f - F.min));
}

/** A rampa da força (o 1º fator do fatorForca): 0 até FALTAS.forca.min, 1 a partir de cheia. */
export function rampaForca(f) {
  const F = FALTAS.forca;
  return clamp((f - F.min) / (F.cheia - F.min), 0, 1);
}

/** Chance de o bote/dividida de `d` em `c` ser falta (sem sortear). */
export function chanceFaltaBote(d, c) {
  const B = FALTAS.bote;
  const ch = chegada(d, c);
  const v = MD.hypot(d.vx, d.vz);
  const base = ch === 'tras' ? B.tras : ch === 'lado' ? B.lado : B.frente;
  const des = lerp(B.desarme[0], B.desarme[1], clamp((d.par.attr.desarme - 40) / 50, 0, 1));
  // no condutor parado/lento o bote vem devagar e de perto: menos falta (B.lento)
  const lento = MD.hypot(c.vx, c.vz) < ACOES.boteIA.vParado ? B.lento : 1;
  return clamp(base * (1 + B.porVel * Math.max(0, v - B.vLivre)) * des * lento, 0, 0.95);
}

/** Chance de a DIVIDIDA do humano que não ganhou a bola ser falta: a régua do bote da IA × FALTAS.dividida[motivo]. */
export function chanceFaltaDividida(m, d, c, motivo) {
  return Math.min(0.95, chanceFaltaBote(d, c) * fatorForca(forcaContato(m, d, c))) * (FALTAS.dividida[motivo] ?? 0);
}

/** faltaNoBote: o defensor tirou o corpo (na própria área ou na chance clara) — o bote não sai neste passo. */
export const BOTE_EVITADO = Object.freeze({ evitado: true });
/** faltaNoBote: o bote chegou sem o corpo entrar no condutor e não ganhou a bola — ele segura o contato e segue. */
export const BOTE_SEM_GANHAR = Object.freeze({ semGanhar: true });

/**
 * O bote da IA (sim.js boteIA, depois do sorteio de que ele chega) é falta? Sorteia pelo m.rng (só na partida).
 * Devolve a falta montada, BOTE_EVITADO (ele tirou o corpo: sem bote) ou null (bote limpo: a IA leva a bola como antes).
 */
export function faltaNoBote(m, d, c, lento = false) {
  if (!m.partida) return null;
  // falta é o corpo entrando no condutor (forcaContato × fatorForca); na área/chance clara ele TIRA O CORPO (BOTE_EVITADO)
  const cuidado = (naAreaDe(m, d.time, c.x, c.z) ? FALTAS.bote.naArea : 1) * (chanceClara(m, c, d) ? FALTAS.bote.naChanceClara : 1);
  const pb = Math.min(0.95, chanceFaltaBote(d, c)), ff = fatorForca(forcaContato(m, d, c));
  const p = Math.min(0.95, pb * ff);
  const u = uniforme(m.rng);
  if (u >= p) {
    // sem o corpo entrar o condutor segura o contato e segue, abaixo de semCorpoV m/s (CONTRATOS.md "Faltas com sentido")
    if (!lento && MD.hypot(c.vx, c.vz) < FALTAS.bote.semCorpoV && u < p + FALTAS.bote.semCorpo * pb * Math.max(0, 1 - ff)) return BOTE_SEM_GANHAR;
    return null;
  }
  // Modo Livre (sem faltas: livre.js): pelo MESMO sorteio, o bote que seria falta (ou que ele evitaria) é contato sem ganhar
  // a bola e sem apito — o condutor segura e segue, como a DIVIDIDA do humano que seria falta (defesa.js)
  if (m.livre) return BOTE_SEM_GANHAR;
  if (u >= p * cuidado) return BOTE_EVITADO;
  const v = MD.hypot(d.vx, d.vz);
  const exc = chegada(d, c) === 'tras' && v >= FALTAS.excessivo && uniforme(m.rng) < FALTAS.excessivoP;
  return montarFalta(m, d, c, 'bote', true, exc);
}

// ------------------------------------------------------------------------------------ CARRINHO (item 34)
// A falta do carrinho é só no CONTATO da perna desenhada com o homem (defesa.js contatosHomemCarrinho, no fim do passo, com
// a bola viva): os únicos sorteios do carrinho moram aqui. ctx = {depois, f, fExc, v, naMao, dois, tentouBola}: `depois` a
// perna já tocou a bola (o "follow-through"); `f` a velocidade de aproximação dos CORPOS na normal do contato perna a perna
// (o tropeço conta: quem corre para a perna parada também dá força); `fExc` só a do corpo de quem desliza na normal (o
// vermelho: o atacante que corre não torna o carrinho "excessivo"); `v` a velocidade do corpo de quem desliza; `naMao` o
// goleiro com a bola nas mãos (Regra 12.2: falta sempre); `dois` dois carrinhos de times opostos (falta de quem não tocou
// a bola, sem sorteio de chance); `tentouBola` a intenção do aperto (Regra 12.4: a possibilidade de jogar a bola).

/** A chance de o contato do carrinho de `d` no adversário `c` ser falta (sem sortear; CONTRATOS.md "Carrinho", C.1). */
export function chanceFaltaCarrinho(m, d, c, ctx) {
  if (m.livre) return 0; // Modo Livre: contato sem apito (também o goleiro com a bola na mão)
  if (ctx.naMao) return 1;
  if (ctx.dois) return fatorForca(ctx.f) > 0 ? 1 : 0; // (abaixo de forca.min o contato é incidental)
  const K = FALTAS.carrinho;
  if (!ctx.depois) return Math.min(0.95, K.antes * fatorForca(ctx.f));
  const v = ctx.v ?? MD.hypot(d.vx, d.vz);
  const vel = 1 + K.porVel * Math.max(0, v - K.vLivre);
  return Math.min(0.95, K.depois[chegada(d, c)] * vel * rampaForca(ctx.f));
}

/**
 * O contato do carrinho de `d` no adversário `c` é falta? Sorteia pelo m.rng, na ordem: a falta (só com 0 < chance < 1: o
 * goleiro com a bola na mão e os dois carrinhos não sorteiam a chance), o vermelho direto (antes da bola, fExc ≥
 * excessivoF: excessivoP) e o amarelo pela chegada; devolve a falta montada (origem 'carrinho') ou null.
 */
export function faltaNoCarrinho(m, d, c, ctx) {
  const K = FALTAS.carrinho;
  const p = chanceFaltaCarrinho(m, d, c, ctx);
  if (!(p > 0)) return null;
  if (p < 1 && uniforme(m.rng) >= p) return null;
  const exc = !ctx.depois && ctx.fExc >= K.excessivoF && uniforme(m.rng) < K.excessivoP;
  const tem = !exc && uniforme(m.rng) < K.amarelo[chegada(d, c)];
  return montarFalta(m, d, c, 'carrinho', !!ctx.tentouBola, exc, tem);
}

// ------------------------------------------------------------------------------------ NO ALTO E NO ESCANTEIO (item 28)
// As faltas que o jogo ainda não tinha (FILA item 28; PESQUISA-ETAPA4.md §21; CONTRATOS.md "Faltas com sentido", parte "No alto
// e no escanteio"). IFAB Regra 12.1: "jumps at", "pushes", "holds" e "impedes with contact" — o desafio de quem ENTRA no outro.
// StatsBomb Open Data (275 jogos, tools/pesquisa/faltas_sb.py): a falta em 2,7–4,0% dos duelos pelo alto (1,1–1,6 por jogo,
// 4–6% das faltas; cartão em ~6%); no escanteio, a falta na área em 2,6% deles — 63% na disputa da bola (o duelo) e 37% longe
// dela, quase toda de quem ATACA (o empurrão para se soltar, 2,5% dos escanteios); a de quem defende (o segurar: pênalti) em
// 0,11%. Nos dois, só com os corpos DESENHADOS encostando (a falta aparece no desenho: sim.js mede a folga entre o tronco, os
// ombros e os braços da pose) e a força de quem entra (forcaContato) acima do incidental (forca.min: nenhuma a passo).

/**
 * A falta no DUELO PELO ALTO (sim.js bolaAltaNoCorpo, no tick do contato de j com a bola e o rival o junto): quem ENTRA no
 * outro com mais força (forcaContato, um contra o outro) faz a falta com a chance FALTAS.alto.chance × fatorForca(f) (× porTras
 * pulando nas costas; × naArea quem defende na própria área). `folga` = a distância entre os corpos de cima desenhados (m; ≤ FALTAS.alto.folga: encostam). Sorteia pelo
 * m.rng só com o contato e a força (no Livre e fora da partida, nada). Devolve a falta montada (origem 'alto': tentou a bola) ou
 * null.
 */
export function faltaNoAlto(m, j, o, folga) {
  if (!m.partida || m.livre || m.faltaPendente || typeof folga !== 'number' || !(folga <= FALTAS.alto.folga)) return null;
  const fj = forcaContato(m, j, o), fo = forcaContato(m, o, j);
  const d = fj >= fo ? j : o, c = d === j ? o : j, f = Math.max(fj, fo);
  const ff = fatorForca(f);
  if (!(ff > 0)) return null;
  // na própria área quem defende quase nunca leva a falta no alto (StatsBomb: 4 pênaltis contra 71 faltas de ataque na área):
  // × `alto.naArea`
  const p = Math.min(0.95, FALTAS.alto.chance * ff * (chegada(d, c) === 'tras' ? FALTAS.alto.porTras : 1)
    * (naAreaDe(m, d.time, c.x, c.z) ? FALTAS.alto.naArea : 1));
  if (uniforme(m.rng) >= p) return null;
  return montarFalta(m, d, c, 'alto', true);
}

/**
 * O SEGURAR e o EMPURRAR no escanteio (sim.js, a cada passo com o cruzamento do escanteio no ar: bolas-paradas.js
 * bolaParadaAtiva): cada par marcador × atacante marcado (o papel 'marca' da defesa mista) com os corpos desenhados encostando.
 * O atacante que ENTRA no marcador (forcaContato ≥ forca.min) para se soltar empurra: FALTAS.escanteio.empurra × fatorForca(f)
 * por passo (tiro livre direto para quem defende); o marcador de quem escapa (faltas.js escapando: ≥ tatica.escapa m/s) segura:
 * FALTAS.escanteio.segura por passo (o pênalti). `folga(d, a)` = a distância entre os corpos de cima desenhados. Devolve a falta
 * montada (origem 'empurra' ou 'segura', sem tentar a bola) ou null.
 */
export function faltaNoEscanteio(m, pares, folga) {
  if (!m.partida || m.livre || m.faltaPendente) return null;
  const K = FALTAS.escanteio;
  for (let i = 0; i < pares.length; i += 2) {
    const d = pares[i], a = pares[i + 1];
    if (!d || !a || d.carrinho || a.carrinho) continue;
    if (MD.hypot(d.x - a.x, d.z - a.z) > K.dist) continue;
    const g = folga(d, a);
    if (typeof g !== 'number' || !(g <= FALTAS.alto.folga)) continue;
    const fa = forcaContato(m, a, d), ff = fatorForca(fa);
    if (ff > 0 && uniforme(m.rng) < Math.min(0.95, K.empurra * ff)) return montarFalta(m, a, d, 'empurra', false);
    if (escapando(d, a) && uniforme(m.rng) < K.segura) return montarFalta(m, d, a, 'segura', false);
  }
  return null;
}

/**
 * Falta tática (sim.js boteIA, antes do alcance da bola): o defensor da IA batido — atrás do condutor, colado (≤
 * FALTAS.tatica.dist) — num ataque promissor (não na chance clara: seria vermelho) puxa a camisa (SPA: amarelo); fora dele
 * segura quem escapa (FALTAS.tatica.semSPA, sem cartão: 'segurar'). NUNCA na própria área (item 127): lá a falta tática é
 * pênalti com amarelo — ninguém puxa a camisa de propósito dentro dela (antes o ramo SPA valia na área e dava 4 dos 8 pênaltis
 * contra o 'conduz' e os 4 que a IA cometia em 48 partidas contra os roteiros). Chance por passo; só na partida.
 * `segura` (item 35, o clássico: CLASSICO.segura pelo sim.js boteIA) multiplica a DECISÃO de segurar do jogador (fora da própria
 * área: dentro dela não há falta tática); o apito (sempre falta) e o cartão (SPA → amarelo; segurar → sem) não mudam. Sem ele,
 * × 1 = o mesmo número.
 */
export function faltaTatica(m, d, c, segura = 1) {
  if (!m.partida || m.livre || m.posse !== c.id) return null;
  if (MD.hypot(d.x - c.x, d.z - c.z) > FALTAS.tatica.dist) return null;
  if (chegada(d, c) !== 'tras') return null;
  if (chanceClara(m, c, d)) return null;
  // na PRÓPRIA área, nada (item 127): nem o SPA nem o segurar (sem sorteio: o m.rng não anda)
  if (naAreaDe(m, d.time, c.x, c.z)) return null;
  const spa = ataquePromissor(m, c);
  const p = (spa ? FALTAS.tatica.chancePorPasso : !escapando(d, c) ? 0 : FALTAS.tatica.semSPA) * segura;
  if (!(p > 0) || uniforme(m.rng) >= p) return null;
  return montarFalta(m, d, c, spa ? 'tatica' : 'segurar', false);
}

/** `c` escapa de `d`? Afasta-se a ≥ FALTAS.tatica.escapa m/s e d não ganha terreno (≤ FALTAS.tatica.ganhando). */
function escapando(d, c) {
  const rx = c.x - d.x, rz = c.z - d.z, l = MD.hypot(rx, rz) || 1;
  const nx = rx / l, nz = rz / l;
  const foge = c.vx * nx + c.vz * nz;
  const fecha = (d.vx - c.vx) * nx + (d.vz - c.vz) * nz;
  return foge >= FALTAS.tatica.escapa && fecha <= FALTAS.tatica.ganhando;
}

/**
 * Carga por trás (sim.js colisaoCorpos): `a` e `b` se tocaram fechando a `rv` m/s (> 0). Se um deles é o condutor e o
 * outro um adversário chegando por trás a ≥ FALTAS.carga.vMin, sorteia a falta. Só na partida.
 */
export function faltaNaCarga(m, a, b, rv) {
  if (!m.partida || m.livre || m.posse == null || rv < FALTAS.carga.vMin) return null;
  let c = null, d = null;
  if (a.id === m.posse) { c = a; d = b; } else if (b.id === m.posse) { c = b; d = a; }
  if (!c || d.time === c.time || d.posicao === 'GOL') return null;
  if (chegada(d, c) !== 'tras') return null;
  // quem fez a carga é quem ENTROU (forcaContato); quem acabou de perder a bola e segue a corrida no ladrão não
  if (forcaContato(m, d, c) < FALTAS.carga.vMin) return null;
  const ult = d.cond?.ult;
  if (ult && (m.tick - ult.tick) * PASSO < FALTAS.carga.perdeu) return null;
  // na chance clara de gol quem volta evita o contato (seria vermelho): a carga vira falta bem menos
  const p = FALTAS.carga.chance * (chanceClara(m, c, d) ? FALTAS.carga.naChanceClara : 1);
  if (uniforme(m.rng) >= p) return null;
  return montarFalta(m, d, c, 'carga', false);
}

// ------------------------------------------------------------------------------------ A RECLAMAÇÃO (item 120)
// O cartão sem falta (IFAB Regra 12.3: "dissent by word or action" e a conduta antidesportiva são amarelo — sempre, com o
// critério de sempre). O que sorteia é a DECISÃO do jogador de reclamar: config.js RECLAMACAO; contrato "Cartão sem falta: a
// reclamação (item 120)"; PESQUISA-CLASSICO.md §10.
const ATRASO_RECLAMA = Math.round(RECLAMACAO.atraso / PASSO);
// (o sal do sorteio sem estado: separa este dos outros hash01 da partida)
const SAL_RECLAMA = 0x7ec1a120;

/**
 * A reclamação depois do apito (partida.js passoPartida, depois das regras do passo): na bola morta de uma falta apitada (o
 * tiro livre direto e o pênalti, antes da montagem), RECLAMACAO.atraso s depois do apito, o jogador do time que fez a falta mais
 * perto do lugar dela (a ≤ RECLAMACAO.dist m; nunca o controlado de uma pessoa — ela não tem o botão de reclamar; nem o expulso,
 * que já saiu) decide reclamar com a chance RECLAMACAO.chance (× CLASSICO.reclama com m.classico: o clássico é dos jogadores,
 * não do árbitro). O sorteio é SEM estado (hash01 da semente, do tick e do id): o m.rng não anda e a partida em que ninguém
 * reclama não muda. Devolve {id, time, motivo: 'reclamacao' | 'conduta'} (o amarelo da Regra 12.3) ou null. Pura: não escreve.
 */
export function reclamacaoNaParada(m) {
  const p = m.partida, pr = m.parada;
  if (!p || m.livre || p.estado !== 'parada' || !pr || pr.rolou || pr.cobrador != null) return null;
  if (m.tick - pr.inicio !== ATRASO_RECLAMA) return null;
  if (!(pr.tipo === 'penalti' || (pr.tipo === 'tiroLivre' && pr.direto))) return null;
  const tf = 1 - pr.time; // o time que fez a falta (o tiro livre e o pênalti são de quem sofreu)
  const f = p.ultimaFalta && p.ultimaFalta.time === pr.time ? p.ultimaFalta : pr;
  const ctrl = timeDaPessoa(m, tf) ? m.controlado?.[tf] : null;
  let q = null, dq = RECLAMACAO.dist;
  for (const j of m.jogadores) {
    if (j.time !== tf || j.id === ctrl) continue;
    const d = MD.hypot(j.x - f.x, j.z - f.z);
    if (d <= dq) { dq = d; q = j; }
  }
  if (!q) return null;
  const c = RECLAMACAO.chance * (m.classico ? CLASSICO.reclama : 1);
  const u = hash01((m.semente ?? 1) ^ SAL_RECLAMA, m.tick, q.id);
  if (u >= c) return null;
  return { id: q.id, time: q.time, motivo: u < c * RECLAMACAO.conduta ? 'conduta' : 'reclamacao' };
}

export { porId };
