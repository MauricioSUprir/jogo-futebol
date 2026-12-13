// IA da partida 11×11 (Etapa 3): despacho por jogador e a IA SEM a bola (Parte 2): fase do time,
// bloco, linha alinhada, zona e marcação na área, 1º e 2º homem, gatilhos, contrapressão e
// recomposição, sempre pelo ponto de referência da tática (tatica.js posicaoTatica). Com a bola
// chama ia-ataque.js (Parte 3). O movimento continua saindo do para() do ia.js (modos calma/pressa
// e histerese), que fica congelado para o treino. Pura: sem three.js nem DOM; só MD e m.rng.
// Plano 2.1–2.4; constantes em config.js TATICA e IA_DEFESA.
//
// Só roda com m.times (sim.js: m.times ? entradaIATatica : entradaIA). Com m.partida.iaClassica
// (modo --antes dos testes) devolve a IA clássica do treino.
//
// Sem a bola, papéis (um por jogador, nesta ordem):
//  - contrapressão: até IA_DEFESA.contrapressao.max[pressão] dos que estavam a ≤ raio m da bola na
//    perda vão direto no condutor durante contrapressao.s[pressão] s (Bauer & Anzer 2021);
//  - 1º homem (o mais perto da bola, com a histerese IA.trocaPressao): CONTÉM a contencao[pressão] m
//    entre a bola e o meu gol; APERTA a IA_DEFESA.aperto m (e o boteIA do sim.js tenta tirar) com um
//    gatilho (passe para trás, toque pesado, de costas, na lateral, recepção — pesquisa §4.4), com a
//    bola perto do meu gol (IA_DEFESA.perigo) ou sempre na pressão Alta; com a bola longe do meu gol
//    (além de engaja[pressão], a linha de engajamento) não sai do bloco: segue a zona;
//  - PRESSÃO do humano (m.pedidoPressao[time] = tick): o companheiro escolhido por defesa.js
//    pressionadorDe (quem chega primeiro ao condutor, ≠ controlado; com o 1º homem já apertando, outro) persegue
//    e disputa a bola pela entrada de defesa.js entradaPressao;
//  - 2º homem: pressão Média/Alta cobre a cobertura m atrás do 1º, do lado do gol e por dentro; na
//    Alta, com gatilho, aperta junto;
//  - linha de defesa (grupo 'def'): a referência alinhada; com atacantes a ≤ individualArea m do meu
//    gol, marcação individual deles (FC 26: individual na área);
//  - zona (os outros): a referência; um adversário a ≤ zona.raio m dela, no nível dela ou nas costas,
//    a puxa zona.peso para o lado do gol dele (uma reivindicação por adversário: marcação única);
//  - recomposição: com a referência recuando, quem a segue mira à frente dela na profundidade, no
//    ritmo da bola (alvoCalmo, TATICA.suave.recuo).
// Com a bola (Parte 3: ia-ataque.js): o condutor e os apoios; null = condutor da IA clássica e,
// para os apoios, a referência tática com a bola (posicaoTatica 'com').

import { BOTAO, CAMPO, PASSO, IA, IA_DEFESA, IA_ATAQUE, IA_PESSOA, TATICA, ACOES, ENTRADA, GOLEIRO, DIFICULDADE, CLASSICO } from './config.js';
import { MD } from './matdet.js';
import { difAng, clamp, lerp } from './mat.js';
import { entradaIA, para, pontoInterceptacao, acaoIA } from './ia.js';
import { preverBolaCorte } from './conducao.js';
import { riscoLinha } from './acoes.js';
import { goleiroNoPe } from './regras-goleiro.js';
import { apoioTatico, condutorTatico, primeiraIA } from './ia-ataque.js';
import { faseDoTime, posicaoTatica, contraPessoa, nivelContra, classicoComPessoa, timeDaPessoa } from './tatica.js';
import { FORMACOES } from './formacoes.js';
import { chegada } from './faltas.js';
import { restricaoParada, ganchosLivre } from './partida.js';
import { alvoBolaParada } from './bolas-paradas.js';
import { entradaPressao, pressaoPedida, pressionadorDe, entradaVelocidade, passeAdversario, chamadoDaPressao } from './defesa.js';

const DT = PASSO;
const seg = s => Math.round(s / DT);
// o apoio pela referência do time da IA contra a pessoa (tatica.js contraPessoa; config.js IA_PESSOA.suaveApoio e
// suaveApoioLonge), juntado uma vez na carga
const SUAVE_APOIO_P = { ...TATICA.suaveApoio, ...IA_PESSOA.suaveApoio };
const SUAVE_APOIO_LONGE_P = { ...SUAVE_APOIO_P, ...IA_PESSOA.suaveApoioLonge.suave };
// D3 (a IA marca correndo contra a pessoa; config.js IA_PESSOA): o ponto calmo de quem marca perto da bola (zona e cobertura
// pelo TATICA.suave, a linha pelo TATICA.suaveLinha), a recomposição e o bloco do corredor, juntados uma vez na carga
const SUAVE_MARCA_P = { ...TATICA.suave, ...IA_PESSOA.marcaPerto.suave };
const SUAVE_LINHA_MARCA_P = { ...TATICA.suaveLinha, ...IA_PESSOA.marcaPerto.suave };
const RECOMP_P = { ...TATICA.recomp, ...IA_PESSOA.recomp };
const CORRIDA_P = { ...IA_DEFESA.corrida, ...IA_PESSOA.corrida };
// a dificuldade (item 33; config.js DIFICULDADE), só no time da IA contra a pessoa (tatica.js nivelContra), juntada uma vez na
// carga por nível — o Normal não está em nenhuma (usa as de sempre): a linha de engajamento (IA_PESSOA.engaja + m, teto 105),
// a fração do encurtar (IA_PESSOA.encurta[2]), a leitura do passe (IA_DEFESA.livre.le, só mais lenta), a distância da contenção
// do 1º homem (IA_DEFESA.contencao + m, nunca abaixo de 1,25) e a contrapressão (IA_DEFESA.contrapressao com s/max do nível)
const ENGAJA_D = {}, ENCURTA_D = {}, LE_D = {}, CONTEM_D = {}, CONTRA_D = {};
for (const n of DIFICULDADE.niveis) {
  const D = DIFICULDADE[n];
  if (D.engaja != null) ENGAJA_D[n] = IA_PESSOA.engaja.map(v => Math.min(105, v + D.engaja));
  if (D.encurta != null) ENCURTA_D[n] = D.encurta;
  if (D.le != null) LE_D[n] = D.le;
  if (D.contencao != null) CONTEM_D[n] = IA_DEFESA.contencao.map(v => Math.max(1.25, v + D.contencao));
  if (D.contrapressao) CONTRA_D[n] = { ...IA_DEFESA.contrapressao, ...D.contrapressao };
}

/**
 * Estado do para() (j.ia) pronto para este tick — a mesma inicialização do entradaIA (use antes de
 * chamar para() de fora do ia.js: o ponto suavizado só vale se a IA guiou o jogador no tick anterior).
 */
export function estadoIA(m, j) {
  const s = j.ia ??= { fx: 0, fz: 0, filtro: false, parado: false, corre: false, ataca: false, ramo: '', cond: -1, cvx: 0, cvz: 0, tick: -2 };
  if (m.tick - s.tick > 1) { s.filtro = false; s.parado = false; s.corre = false; s.ataca = false; }
  s.tick = m.tick;
  return s;
}

/** Entrada virtual {x, z, botoes} do jogador j (não controlado, de linha) na partida. */
export function entradaIATatica(m, j) {
  // modo --antes dos testes, e o goleiro com a bola nas mãos jogado pela IA (a reposição é do ia.js)
  if (m.partida?.iaClassica || m.naMao === j.id) return entradaIA(m, j);
  // o goleiro (a demo jogando pelo humano que controla o goleiro): com a bola no pé, a entrada do goleiro com o pé; sem
  // ela, nada (o sim.js o move pela IA do goleiro)
  if (j.posicao === 'GOL') return goleiroNoPe(m, j) ? entradaGoleiroPe(m, j) : { x: 0, z: 0, botoes: 0 };
  // o estado do time (fase, 1º/2º homem, contrapressão, referências) anda a TODO tick, com e sem a
  // bola: com o ataque da Parte 3 ninguém do time com a bola o chamava, a troca de fase com → sem
  // passava despercebida e a contrapressão nunca começava (integração das Partes 2 e 3)
  const B = blocoDoTime(m, j.time);
  // arranque calmo (alvoCalmo): quem vinha trotando e parou retoma devagar por TATICA.arranque.s s
  const A = TATICA.arranque;
  if (A) {
    const it = estadoT(j), v = MD.hypot(j.vx, j.vz);
    if (v > A.rapido) it.rap = true;
    else if (v < A.parado && it.rap) { it.rap = false; it.calmoAte = m.tick + seg(A.s); }
  }
  // trocou de vaga (Editar time: troca entre titulares ou formação nova): vai correndo para a vaga
  // nova antes de voltar ao papel (E7 do teste-editor; tela §8: "a IA leva o jogador à vaga nova")
  if (reposicionando(m, j, B) && m.posse !== j.id && !j.recebe) return reposicionar(m, j, B);
  // bola parada por cobrar (Etapa 4, bolas-paradas.js): o lugar de cada um no tiro de meta, no escanteio e na barreira
  if (m.parada && !m.parada.rolou && m.posse !== j.id) {
    const bp = alvoBolaParada(m, j, _bpar);
    if (bp) { estadoIA(m, j).ramo = 'bolaParada'; return irPara(m, j, bp.x, bp.z, 1, bp.correr, extraAcao(m, j), 'pressa'); }
  }
  // recebendo um passe, numa corrida marcada ou indo na bola livre: o código do ia.js (recebendo na área, a
  // finalização de primeira da Parte 3 aperta o CHUTE antes: ia-ataque.js primeiraIA)
  if (j.recebe && m.posse !== j.id) primeiraIA(m, j);
  if ((j.recebe && m.posse !== j.id) || j.corrida) return entradaIA(m, j);
  if (m.posse == null && m.naMao == null && vaiNaLivre(m, j)) return bolaLivre(m, j);
  // depois do chute do escanteio: cada um segue o papel dele enquanto o cruzamento está no ar (bolas-paradas.js)
  if (m.posse !== j.id && m.partida?.bp) {
    const bp = alvoBolaParada(m, j, _bpar);
    if (bp) { estadoIA(m, j).ramo = 'bolaParada'; return irPara(m, j, bp.x, bp.z, 1, bp.correr, extraAcao(m, j), 'pressa'); }
  }
  const f = faseDoTime(m, j.time);
  if (m.posse === j.id) return condutorTatico(m, j) ?? entradaIA(m, j);
  if (f.fase === 'com') return apoioTatico(m, j) ?? referenciaComBola(m, j, f);
  return semBola(m, j, f);
}

/**
 * O jogador j está indo para uma vaga nova? Liga quando j.vagaId muda (edição na pausa) e desliga a
 * TATICA.reposiciona.chega m da referência da vaga nova (ou depois de reposiciona.max s). Os
 * companheiros não passam para ele no caminho (ia-ataque.js) — atravessando o campo ele recebia a bola
 * no meio e ficava por lá.
 */
export function reposicionando(m, j, B = blocoDoTime(m, j.time)) {
  const it = estadoT(j);
  if (it.vagaAnt !== j.vagaId) {
    if (it.vagaAnt) it.reposAte = m.tick + seg(TATICA.reposiciona.max);
    it.vagaAnt = j.vagaId;
  }
  if (it.reposAte < m.tick) return false;
  const k = j.vagaIdx;
  if (MD.hypot(B.ref[2 * k] - j.x, B.ref[2 * k + 1] - j.z) <= TATICA.reposiciona.chega) { it.reposAte = -1; return false; }
  return true;
}

/** Corre para a referência da vaga nova (parada por cobrar: fora do raio). */
function reposicionar(m, j, B) {
  const s = estadoIA(m, j);
  s.ramo = 'reposiciona';
  const k = j.vagaIdx;
  return irPara(m, j, B.ref[2 * k], B.ref[2 * k + 1], 1, true, extraAcao(m, j), 'pressa');
}

/**
 * Quem vai na bola livre (a regra do ia.js vaiNaBolaLivre — quem do time chega primeiro, e no passe
 * do adversário só quem chega antes do recebedor — com histerese): quem já ia leva
 * IA_DEFESA.livre.histerese s de vantagem e, para entrar num passe do adversário, é preciso chegar
 * livre.margem s antes do recebedor. Sem isso, a cada passe deles o mais perto saía da zona para a
 * bola e voltava logo (o tronco ia e voltava: ~45% dos tremores eram até 0,7 s depois de um passe).
 */
function vaiNaLivre(m, j) {
  // (no carrinho — carrinho.js —, deitado: não vai na bola livre nem corta o passe; os companheiros também não o contam)
  if (j.posicao === 'GOL' || j.carrinho) return false;
  // quem cobrou a bola parada não toca de novo antes de outro jogador (partida.js rolou): não vai nela
  const cobrou = m.cobrou ? m.cobrou.id : -1;
  if (j.id === cobrou) return false;
  const v = m.voo, b = m.bola.p, Lv = (m.iaLivre ??= {}), ant = Lv[j.time];
  if (v && v.para != null && v.time === j.time && v.para !== j.id) return false;
  const atual = ant && ant.tick >= m.tick - 1 ? ant.id : -1, H = IA_DEFESA.livre.histerese;
  // passe do adversário no ar com destino: lê a LINHA do passe (pedido do dono de 12/10, "a defesa mal intercepta passe")
  // (o arremesso do lateral não: chega no ar, na coxa/peito de quem vem buscar, e quem marca disputa no corpo — com o corte
  // o time ficava com a bola em ~26% dos laterais, teste-bolas-paradas E2; main 67%)
  // (o chamado da PRESSÃO do humano segue a PRESSÃO no passe: defesa.js chamadoDaPressao)
  if (v && v.para != null && v.time !== j.time && m.partida && v.tipo !== 'lateral') {
    if (chamadoDaPressao(m, j)) { if (j.iaT) j.iaT.corte = null; return false; }
    return cortaPasse(m, j, v, Lv, atual);
  }
  const tempo = o => MD.hypot(o.x - b.x, o.z - b.z) / o.par.vArrancada - (o.id === atual ? H : 0);
  const tj = tempo(j);
  for (const o of m.jogadores) {
    if (o === j || o.time !== j.time || o.posicao === 'GOL' || o.papel === 'parado' || o.papel === 'marcador' || o.id === cobrou || o.carrinho) continue;
    const to = tempo(o);
    if (to < tj || (to === tj && o.id < j.id)) return false;
  }
  if (v && v.para != null && v.time !== j.time) {
    let r = null;
    for (const o of m.jogadores) if (o.id === v.para) { r = o; break; }
    if (r && tempo(r) < tj + (j.id === atual ? 0 : IA_DEFESA.livre.margem)) return false;
  }
  Lv[j.time] = { id: j.id, tick: m.tick };
  return true;
}

/**
 * Tempo (s) para o corpo de o chegar a (x, z) — a 0,5 m (o pé alcança): a velocidade que ele já leva na direção do ponto e a
 * aceleração IA_DEFESA.livre.acel até a arrancada (cinemática: t = (−s0 + √(s0² + 2ad)) / a; a conta média de
 * ia.js pontoInterceptacao subestima o tempo de quem sai parado em ~20%).
 */
function tempoCorte(o, x, z) {
  const dx = x - o.x, dz = z - o.z, dist = MD.hypot(dx, dz);
  const d = Math.max(0, dist - 0.5);
  if (d <= 0) return 0;
  const vmax = o.par.vArrancada, a = IA_DEFESA.livre.acel;
  const s0 = Math.max(0, Math.min(vmax, (o.vx * dx + o.vz * dz) / dist));
  const tA = (vmax - s0) / a, dA = (s0 + vmax) / 2 * tA;
  return d <= dA ? (Math.sqrt(s0 * s0 + 2 * a * d) - s0) / a : tA + (d - dA) / vmax;
}

const _corte = { i: 0, x: 0, z: 0, t: 0 };
/**
 * O 1º ponto da trajetória da bola (conducao.js preverBola: a física do jogo; rasteira ou até `alturaMax` m) a que o
 * chega a tempo, com `le` s de leitura. {i (ticks), x, z, t} reaproveitado, ou null.
 */
function pontoDeCorte(m, o, le) {
  const L = IA_DEFESA.livre, n = L.horizonte;
  const pb = preverBolaCorte(m.bola, n); // (a previsão própria do corte, que desliza: conducao.js; a mesma conta)
  for (let i = 2; i <= n; i += 2) {
    if (pb.ys[i] > L.alturaMax) continue;
    const t = tempoCorte(o, pb.xs[i], pb.zs[i]) + le;
    if (t <= i * PASSO) { _corte.i = i; _corte.x = pb.xs[i]; _corte.z = pb.zs[i]; _corte.t = t; return _corte; }
  }
  return null;
}

/**
 * Passe do adversário no ar (só na partida; pedido do dono de 12/10, "a defesa mal intercepta passe"): vai à bola quem do
 * meu time chega a um ponto da TRAJETÓRIA dela (pontoDeCorte, com IA_DEFESA.livre.le s para ler o passe) livre.antes s
 * antes de o recebedor chegar a ela (a mesma conta para ele, sem a leitura) — e só o primeiro do time. Decidido, segue o
 * corte até a bola passar (j.iaT.corte). Antes a regra comparava a distância até a bola AGORA com a do recebedor: o
 * defensor no meio da linha do passe nunca ia, e a interceptação só saía quando a bola batia nele (canhão do passe
 * arriscado, teste-intercepta: 2 de 76 passes alcançáveis cortados).
 */
function cortaPasse(m, j, v, Lv, atual) {
  const L = IA_DEFESA.livre;
  // (a dificuldade, item 33: no Fácil a IA lê o passe da pessoa mais devagar — DIFICULDADE.le)
  const nv = nivelContra(m, j.time), le = nv && LE_D[nv] != null ? LE_D[nv] : L.le;
  const it = estadoT(j);
  // compromisso: o corte já decidido para este passe segue até o tick do ponto (+ folga)
  if (it.corte && it.corte.chave === v.tickChave && m.tick <= it.corte.ate) { Lv[j.time] = { id: j.id, tick: m.tick }; return true; }
  it.corte = null;
  // o passe para quem está impedido na foto da jogada (impedimento.js): a defesa deixa a bandeira subir (cortando, a
  // jogada deliberada dela zeraria o impedimento — com o corte os impedimentos caíram de 1,15 para 0,46 por partida)
  const im = m.partida.imped;
  if (im && im.time === v.time && im.ids.includes(v.para)) return false;
  let r = null;
  for (const o of m.jogadores) if (o.id === v.para) { r = o; break; }
  const pr = r ? pontoDeCorte(m, r, 0) : null;
  const tr = pr ? pr.i * PASSO : Infinity;
  const pj = pontoDeCorte(m, j, le);
  if (!pj || !(pj.i * PASSO + L.antes <= tr)) return false;
  const tj = pj.i - (j.id === atual ? 6 : 0), cj = { i: pj.i, x: pj.x, z: pj.z };
  for (const o of m.jogadores) {
    if (o === j || o.time !== j.time || o.posicao === 'GOL' || o.papel === 'parado' || o.papel === 'marcador' || o.carrinho) continue;
    if (o.iaT?.corte && o.iaT.corte.chave === v.tickChave && m.tick <= o.iaT.corte.ate) return false; // um companheiro já vai
    const po = pontoDeCorte(m, o, le);
    if (po && (po.i < tj || (po.i === tj && o.id < j.id))) return false;
  }
  it.corte = { chave: v.tickChave, x: cj.x, z: cj.z, ate: m.tick + cj.i + L.segue };
  Lv[j.time] = { id: j.id, tick: m.tick };
  return true;
}

/** j decidiu cortar o passe no ar (cortaPasse) e segue nele? (o sim.js dá a ele a vez de tocar antes do recebedor) */
export function cortandoPasse(m, j) {
  const c = j.iaT?.corte, v = m.voo;
  return !!(c && v && c.chave === v.tickChave && m.tick <= c.ate);
}

/**
 * Bola livre: quem do time chega primeiro vai ao ponto de interceptação (ia.js pontoInterceptacao),
 * correndo, como no ramo 'livre' do ia.js — mas com o ponto filtrado (alvoPressa): a bola que quica
 * e desvia mexia o ponto a cada tick e o tronco de quem ia buscá-la tremia.
 */
function bolaLivre(m, j) {
  const s = estadoIA(m, j);
  const extra = extraAcao(m, j);
  // corte do passe (cortaPasse): direto ao ponto da trajetória, em disparada — sem o filtro da pressa nem o giro limitado
  // (com eles o defensor levava ~0,3 s para sair e chegava depois da bola)
  const ct = estadoT(j).corte;
  if (ct && m.voo && ct.chave === m.voo.tickChave && m.tick <= ct.ate) {
    s.ramo = 'corta';
    return { ...irPara(m, j, ct.x, ct.z, 1, true, extra, 'pressa'), botoes: extra | BOTAO.CORRER };
  }
  s.ramo = 'livre';
  const p = pontoInterceptacao(m, j);
  _t.x = p.x; _t.z = p.z;
  alvoPressa(m, j, _t);
  // (com uma bola parada por cobrar, o ponto respeita o raio da cobrança: partida.restricaoParada)
  // Arranca (CORRER) só quando é disputa: um adversário chega ao ponto até IA_DEFESA.livre.disputa s depois
  // dele; sozinho na bola, vai correndo sem o sprint (PR "IA intensa": o sprint em toda bola solta era ~25%
  // do tempo de sprint da partida e não é o jogo — Metrica: sprint 0,6% do tempo).
  // (IA_DEFESA.livre.disputa null: arranca em toda bola solta — jogo mais intenso, pedido do dono)
  const correr = IA_DEFESA.livre.disputa == null || disputada(m, j, _t.x, _t.z);
  const e = rumoPressa(m, j, { ...irPara(m, j, _t.x, _t.z, 1, correr, extra, 'pressa'), botoes: extra | (correr ? BOTAO.CORRER : 0) });
  return contraPessoa(m, j.time) ? chegarNaBola(m, j, e) : e;
}

/**
 * D3 (o time da IA contra a pessoa; IA_PESSOA.livreChega): perto de uma bola solta LENTA, CHEGA nela — a velocidade
 * pedida casa com a da bola mais uma folga que cai com a distância (o "arrive" de Reynolds 1999), sem o sprint. Vindo da
 * pressão a ~6,5 m/s numa bola a 2,5 m/s, o domínio em corrida planejado no fim não a alcançava de lado e ele passava
 * dela (teste-nao-passa meta 3: frente 3254 t 16649 #105, 0,77 m atrás e a pessoa ficou com ela).
 */
function chegarNaBola(m, j, e) {
  const L = IA_PESSOA.livreChega, b = m.bola;
  if (b.p.y > L.alturaMax) return e;
  const vb = MD.hypot(b.v.x, b.v.z);
  if (vb > L.vbMax) return e;
  const d = MD.hypot(b.p.x - j.x, b.p.z - j.z);
  if (d > L.longe) return e;
  const vAlvo = vb + L.folga + L.k * Math.max(0, d - L.perto);
  if (vAlvo >= j.par.vCorrida) return e;
  const l = MD.hypot(e.x, e.z), mag = magDaVel(j, vAlvo);
  const f = l > mag ? mag / l : 1;
  return { ...e, x: e.x * f, z: e.z * f, botoes: e.botoes & ~BOTAO.CORRER };
}

/**
 * Um adversário de linha chega a (x, z) até IA_DEFESA.livre.disputa s depois de j? j sem o sprint (a
 * velocidade de corrida: é assim que ele vai se achar que não há disputa) e o adversário no máximo (em
 * sprint): comparar os dois em sprint deixava passar ~1 s a mais a 20 m, e quem trotava chegava depois do
 * adversário (contraprova M5).
 */
function disputada(m, j, x, z) {
  const tj = MD.hypot(x - j.x, z - j.z) / j.par.vCorrida + IA_DEFESA.livre.disputa;
  for (const o of m.jogadores) {
    if (o.time === j.time || o.posicao === 'GOL' || o.papel === 'parado' || o.carrinho) continue; // (o deitado não disputa)
    if (MD.hypot(x - o.x, z - o.z) / o.par.vArrancada <= tj) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------------- o time (bloco)

const ehLinha = o => o.posicao !== 'GOL' && o.papel !== 'parado' && o.papel !== 'marcador';
/**
 * O condutor adversário pode ser pressionado? Todo mundo com a bola no pé — também o goleiro (recuo, bola que ele soltou);
 * só o goleiro com a bola NAS MÃOS não (Regra 12.3: "o goleiro com a bola sob controle não pode ser disputado").
 */
const pressionavel = (m, o) => !!o && !(o.posicao === 'GOL' && m.naMao === o.id);
const passeNoAr = v => v && v.tipo !== 'chute' && v.tipo !== 'colocado' && v.tipo !== 'cavadinha';

/**
 * Estado do time sem/com a bola, uma vez por time e por tick (m.iaBloco[time]): quem é o 1º e o 2º
 * homem, se o 1º aperta, os gatilhos, a contrapressão, o pedido de PRESSÃO do humano, a marcação
 * individual na área e — a 10 Hz — as referências de cada vaga e as reivindicações da zona.
 * Guarda só ids e números (o mundo é copiado com structuredClone).
 */
export function blocoDoTime(m, t) {
  const todos = (m.iaBloco ??= {});
  let B = todos[t];
  if (B && B.tick === m.tick) return B;
  if (!B) {
    B = todos[t] = {
      tick: -1, faseAnt: null, p1: -1, p2: -1, aperta1: false, aperta2: false, pedido: -1, pedidoTick: -2, apertaProprio: false,
      gatilhoAte: -1, gatilho: '', vooTick: -1, recebePara: -1, donoAnt: -1, cPesado: false, cCostas: false, cLateral: false,
      contra: [], contraAte: -1,
      refTick: -99, ref: new Float64Array(22), zonaAdv: new Int32Array(11).fill(-1), marcaAdv: new Int32Array(11).fill(-1),
      foco: { x: 0, z: 0 }, cvx: 0, cvz: 0, cond: -1, dono: -1, dvx: 0, dvz: 0, bolaRef: { x: 0, z: 0 }, bolaRefDef: { x: 0, z: 0 },
      bfx: 0, bfz: 0, bTick: -2, lentoId: -1, lentoDesde: -1, lento: false, rapido: false,
    };
  }
  B.tick = m.tick;
  const f = faseDoTime(m, t);
  // bola do ataque (Parte 3): onde a bola estará daqui a IA_ATAQUE.antecipa s, filtrada em
  // IA_ATAQUE.antecipaFiltro s (o time com a bola anda com o passe, não depois dele; sem saltos a cada
  // toque). É a bola de referência da fase 'com' (referencias).
  {
    const ta = IA_ATAQUE.antecipa, bp = m.bola.p, bv = m.bola.v;
    const bx = Math.max(-CAMPO.meioX, Math.min(CAMPO.meioX, bp.x + bv.x * ta)), bz = Math.max(-CAMPO.meioZ, Math.min(CAMPO.meioZ, bp.z + bv.z * ta));
    if (B.bTick !== m.tick - 1) { B.bfx = bx; B.bfz = bz; }
    else { const k = Math.min(1, DT / IA_ATAQUE.antecipaFiltro); B.bfx += (bx - B.bfx) * k; B.bfz += (bz - B.bfz) * k; }
    B.bTick = m.tick;
  }
  const tat = m.times[t].tatica, p = tat.pressao;
  const lado = m.ataca[t], meuGol = -lado * CAMPO.meioX;
  const b = m.bola.p, js = m.jogadores;
  const idB = m.naMao ?? m.posse;
  let dono = null;
  if (idB != null) for (const o of js) if (o.id === idB) { dono = o; break; }
  const adv = dono && dono.time !== t ? dono : null;
  const naParada = !!(m.parada && !m.parada.rolou);
  const humano = m.humanos?.includes(t) ? m.controlado?.[t] : null;

  // foco da pressão: o condutor adversário; com um passe do adversário no ar, o ponto de chegada
  // (o 1º homem vai à recepção); senão a bola
  const v = m.voo;
  if (adv) { B.foco.x = b.x; B.foco.z = b.z; }
  else if (v && v.time != null && v.time !== t && passeNoAr(v) && m.posse == null) { B.foco.x = v.alvo.x; B.foco.z = v.alvo.z; }
  else { B.foco.x = b.x; B.foco.z = b.z; }
  // velocidade do condutor filtrada (~0,5 s): a antecipação do 1º homem (o mesmo filtro do ia.js)
  if (pressionavel(m, adv)) {
    if (B.cond !== adv.id) { B.cond = adv.id; B.cvx = adv.vx; B.cvz = adv.vz; }
    const a = DT / IA.filtroCondutor;
    B.cvx += (adv.vx - B.cvx) * a; B.cvz += (adv.vz - B.cvz) * a;
  } else { B.cond = -1; B.cvx = 0; B.cvz = 0; }
  // condutor RÁPIDO vindo para o meu gol (IA_DEFESA.corrida; com histerese): o 1º e o 2º homem acompanham pela velocidade,
  // o batido passa o 1º homem adiante e o bloco do corredor acompanha
  // (contra a pessoa, CORRIDA_P: IA_PESSOA.corrida por cima — D3, item 19)
  const CR = contraPessoa(m, t) ? CORRIDA_P : IA_DEFESA.corrida;
  {
    // (liga pela velocidade do corpo dele, agora — a filtrada atrasa ~0,5 s e a arrancada já estava em cima do 1º homem
    // —, e desliga pela filtrada)
    const vc = MD.hypot(B.cvx, B.cvz), vg = -B.cvx * lado;
    const vr = B.cond >= 0 ? MD.hypot(adv.vx, adv.vz) : 0, vgr = B.cond >= 0 ? -adv.vx * lado : 0;
    B.rapido = B.cond >= 0 && adv.posicao !== 'GOL' && !naParada
      && (B.rapido ? vc > CR.v - CR.hist && vg > 0.3 * vc : vr > CR.v && vgr > 0.5 * vr);
  }
  // velocidade (filtrada) de quem tem a bola no pé, de qualquer time: o bloco antecipa para onde a
  // bola vai (sem isso, no modo calma a referência que anda a ~3 m/s deixava o time ~6 m atrasado)
  if (dono && m.naMao == null && dono.posicao !== 'GOL') {
    if (B.dono !== dono.id) { B.dono = dono.id; B.dvx = dono.vx; B.dvz = dono.vz; }
    const a = DT / IA.filtroCondutor;
    B.dvx += (dono.vx - B.dvx) * a; B.dvz += (dono.vz - B.dvz) * a;
  } else { B.dono = -1; B.dvx = 0; B.dvz = 0; }

  // 1º e 2º homem, com histerese de IA.trocaPressao m. 1º: o mais perto do foco (sem o goleiro); quem
  // está — ou tem a referência — à frente da bola (do lado do gol dele) paga IA_DEFESA.frentePaga m:
  // chegar por trás para conter dá a volta no condutor, e o atacante que acompanhou o condutor desde
  // a saída entrega a contenção ao meio-campista quando a bola passa da linha dele. 2º (cobertura):
  // o mais perto entre os que estão do lado do meu gol (o centroavante não volta para cobrir).
  // Quem é da linha de defesa paga IA_DEFESA.defesaPaga m com a bola à frente da referência dele: o
  // lateral que sai para conter tira a linha de 4 do lugar (Metrica: 3,5 m de espalhamento no
  // bloco baixo) — o meio-campista chega antes.
  const ub = B.foco.x * lado, fp = IA_DEFESA.frentePaga, dp = IA_DEFESA.defesaPaga;
  const vagas = FORMACOES[m.times[t].formacao].vagas;
  // condutor rápido: quem ficou mais de CR.batido m atrás dele (o condutor já passou) paga CR.batidoPaga m — havendo alguém
  // do lado do gol a até CR.batidoFrente m do condutor, o 1º homem passa para ele (antes o batido seguia 1º homem, atrás)
  let passaAdiante = false;
  if (B.rapido) for (const o of js) if (o.time === t && ehLinha(o) && (o.x - adv.x) * lado < 0 && MD.hypot(o.x - adv.x, o.z - adv.z) <= CR.batidoFrente) { passaAdiante = true; break; }
  const efetiva = o => {
    let d = MD.hypot(o.x - B.foco.x, o.z - B.foco.z);
    if (passaAdiante && (o.x - adv.x) * lado > CR.batido) d += CR.batidoPaga;
    if (B.refTick < 0) return d;
    const ur = B.ref[2 * o.vagaIdx] * lado;
    if (o.x * lado > ub + 1 || ur > ub + 1) d += fp;
    else if (vagas[o.vagaIdx].grupo === 'def' && ub > ur + 3) d += dp;
    return d;
  };
  // (quem aperta a pedido do humano no tick anterior — PRESSÃO segurado — não é o 1º homem: o botão SOMA pressão, e o
  // papel dele no bloco passa ao próximo)
  const pedAnt = B.pedidoTick === m.tick - 1 && pressaoPedida(m, t) ? B.pedido : -1;
  // (D4, o time da pessoa contra a IA: o controlado — que só faz o que a pessoa manda — não é o 1º nem o 2º homem: o
  // companheiro mais perto contém e o seguinte cobre; IA_PESSOA.companheiros. Com a bola ALTA no ar a escolha é a de sempre:
  // o 1º homem ia ao ponto da queda e disputava a bola alta no lugar do controlado — a troca aérea do teste-aereo-troca caía a
  // 89%; só com a bola no pé, o 1º companheiro ia de 5,9 a 6,3 m do condutor da IA)
  const semCtrl = humano != null && !(v && v.alto && m.posse == null) && contraPessoa(m, 1 - t) ? humano : -1;
  B.compPessoa = semCtrl >= 0;
  let p1 = null, d1 = Infinity, at1 = null, dAt1 = Infinity;
  for (const o of js) {
    // (quem está no carrinho — carrinho.js —, deitado, não é o 1º nem o 2º homem nem faz a contrapressão; nas contas da
    // forma ele continua contando)
    if (o.time !== t || !ehLinha(o) || o.carrinho || o.id === pedAnt || o.id === semCtrl) continue;
    const d = efetiva(o);
    if (d < d1) { d1 = d; p1 = o; }
    if (o.id === B.p1) { at1 = o; dAt1 = d; }
  }
  if (at1 && at1 !== p1 && dAt1 < d1 + IA.trocaPressao) p1 = at1;
  let p2 = null, d2 = Infinity, at2 = null, dAt2 = Infinity;
  for (const o of js) {
    if (o.time !== t || !ehLinha(o) || o.carrinho || o === p1 || o.id === pedAnt || o.id === semCtrl || o.x * lado > ub + 1) continue;
    // (quem tem a referência à frente da bola — o atacante que a bola passou — paga frentePaga: a
    // cobertura é do meio; com o atacante cobrindo ~1/4 do tempo, a linha da frente ficava ~6 m
    // atrás da referência e o meio–ataque caía para ~8 m: teste-forma)
    let d = MD.hypot(o.x - B.foco.x, o.z - B.foco.z);
    if (B.refTick >= 0 && B.ref[2 * o.vagaIdx] * lado > ub + 1) d += fp;
    // (D6, item 23: quem é da linha de defesa paga IA_DEFESA.defesaPaga2 m também para cobrir, com a bola à frente da referência
    // dele: com a cobertura de um defensor em 77% do tempo no meu campo, a linha de 4 abria — 9 m entre os 4 defensores,
    // Metrica 3,5 — e o meio é quem cobre o 1º homem; 0 = como antes)
    else if (B.refTick >= 0 && IA_DEFESA.defesaPaga2 && vagas[o.vagaIdx].grupo === 'def' && ub > B.ref[2 * o.vagaIdx] * lado + 3) d += IA_DEFESA.defesaPaga2;
    if (d < d2) { d2 = d; p2 = o; }
    if (o.id === B.p2) { at2 = o; dAt2 = d; }
  }
  if (at2 && at2 !== p2 && dAt2 < d2 + IA.trocaPressao) p2 = at2;
  B.p1 = p1 ? p1.id : -1;
  B.p2 = p2 ? p2.id : -1;
  // a cobertura do volante (D6, item 23; TATICA.volanteCobre): sem a bola e com ela no meu campo, um defensor fora da linha —
  // o 1º ou o 2º homem, ou a mais de fora m da altura dela — deixa a vaga; o meio-campista mais perto dela (com a referência
  // atrás da bola, fora do 1º e do 2º homem) vai para ela, na altura da linha (sem isso, em 35% do tempo com a bola no meu campo
  // o 4º mais fundo não era defensor — e estava longe: a linha de 4 abria 7–9 m, Metrica 3,5)
  B.volante = -1;
  const VC = TATICA.volanteCobre;
  if (VC && f.fase === 'sem' && !naParada && B.refTick >= 0 && ub < 0) {
    let uL = 0, nL = 0, buraco = -1, pior = VC.fora;
    for (let q = 0; q < vagas.length; q++) if (vagas[q].grupo === 'def') { uL += B.ref[2 * q] * lado; nL++; }
    if (nL >= 3) {
      uL /= nL;
      for (const o of js) {
        if (o.time !== t || !ehLinha(o) || o.vagaIdx == null || vagas[o.vagaIdx].grupo !== 'def') continue;
        const fora = o.id === B.p1 || o.id === B.p2 ? VC.fora + 1 : Math.abs(o.x * lado - uL);
        if (fora > pior) { pior = fora; buraco = o.vagaIdx; }
      }
      if (buraco >= 0) {
        const bz = B.ref[2 * buraco + 1];
        let mel = null, dm = Infinity;
        for (const o of js) {
          if (o.time !== t || !ehLinha(o) || o.id === B.p1 || o.id === B.p2 || o.vagaIdx == null || vagas[o.vagaIdx].grupo !== 'mei') continue;
          if (B.ref[2 * o.vagaIdx] * lado > ub) continue;   // (só quem tem a referência atrás da bola)
          // (o de antes leva VC.hist m de vantagem: sem troca a cada tick)
          const d = MD.hypot(o.x - uL * lado, o.z - bz) - (o.id === B.volAnt ? VC.hist : 0);
          if (d < dm && d < VC.alcance) { dm = d; mel = o; }
        }
        if (mel) { B.volante = mel.id; B.volX = (uL + VC.frente) * lado; B.volZ = bz; }
      }
    }
  }
  B.volAnt = B.volante;

  // troca de fase: perdeu a bola → contrapressão dos que estavam perto (pesquisa §4.3: só com a perda
  // no campo adversário ou perto da lateral, e com gente perto — tantos ou mais que eles a ≤ raio m;
  // os outros recompõem). Não numa bola parada.
  // (a dificuldade, item 33: contra a pessoa, quantos e por quanto tempo — DIFICULDADE.contrapressao, CONTRA_D)
  const nvP = nivelContra(m, t), CP = (nvP && CONTRA_D[nvP]) || IA_DEFESA.contrapressao;
  if (B.faseAnt === 'com' && f.fase === 'sem' && !naParada && CP.s[p] > 0) {
    B.contra.length = 0;
    const R = IA_DEFESA.contrapressao.raio, max = CP.max[p];
    let meus = 0, deles = 0;
    for (const o of js) {
      if (!ehLinha(o) || o.carrinho || MD.hypot(o.x - b.x, o.z - b.z) > R) continue;
      if (o.time === t) meus++; else deles++;
    }
    const lugar = b.x * lado > IA_DEFESA.contrapressao.campo || Math.abs(b.z) > IA_DEFESA.gatilhos.lateral;
    if (lugar && meus >= deles - IA_DEFESA.contrapressao.inferioridade) {
      for (let k = 0; k < max; k++) {
        let mel = null, dm = R;
        for (const o of js) {
          if (o.time !== t || !ehLinha(o) || o.carrinho || o.id === humano || B.contra.includes(o.id)) continue;
          const d = MD.hypot(o.x - b.x, o.z - b.z);
          if (d < dm || (d === dm && mel && o.vagaIdx < mel.vagaIdx)) { dm = d; mel = o; }
        }
        if (!mel) break;
        B.contra.push(mel.id);
      }
      B.contraAte = m.tick + seg(CP.s[p]);
    }
    // e o 1º homem aperta logo depois da perda (FIFA 23: "pressão após perda"), se estiver perto
    if (p >= 1) gatilho(m, B, 'perda');
  }
  if (f.fase === 'com' || naParada) B.contraAte = -1;
  B.faseAnt = f.fase;

  // gatilhos de pressão (pesquisa §4.4), só na Média e na Alta
  const G = IA_DEFESA.gatilhos;
  if (f.fase === 'sem' && !naParada) {
    const ladoAdv = m.ataca[1 - t];
    if (v && v.time != null && v.time !== t && v.tick0 !== B.vooTick) {
      B.vooTick = v.tick0;
      B.recebePara = passeNoAr(v) && v.para != null ? v.para : -1;
      if (passeNoAr(v)) {
        let de = null;
        for (const o of js) if (o.id === v.de) { de = o; break; }
        if (de && de.posicao !== 'GOL' && (v.alvo.x - de.x) * ladoAdv < -G.passeTras) gatilho(m, B, 'passeTras');
      }
    }
    // os de estado disparam na BORDA (quando começam): de costas o tempo todo, o 1º homem apertaria
    // sem parar
    if (pressionavel(m, adv)) {
      if (G.recepcao && adv.id !== B.donoAnt && adv.id === B.recebePara) gatilho(m, B, 'recepcao');
      const pesado = MD.hypot(b.x - adv.x, b.z - adv.z) > G.toquePesado;
      const cr = MD.cos(adv.rumo), sr = MD.sin(adv.rumo);
      const costas = cr * ladoAdv < MD.cos(G.costas);
      const lateral = Math.abs(b.z) > G.lateral && sr * (b.z > 0 ? 1 : -1) > 0.5;
      const novo = adv.id !== B.donoAnt;
      if (pesado && (novo || !B.cPesado)) gatilho(m, B, 'toquePesado');
      if (costas && (novo || !B.cCostas)) gatilho(m, B, 'costas');
      if (lateral && (novo || !B.cLateral)) gatilho(m, B, 'lateral');
      B.cPesado = pesado; B.cCostas = costas; B.cLateral = lateral;
    } else { B.cPesado = false; B.cCostas = false; B.cLateral = false; }
  }
  B.donoAnt = adv ? adv.id : -1;
  B.gatilhoPerto = false;
  if (adv && p1) B.gatilhoPerto = MD.hypot(p1.x - adv.x, p1.z - adv.z) <= G.alcance;
  // (o gatilho só vale com o 1º homem perto o bastante para chegar: gatilhos.alcance m do condutor)
  const comGatilho = p >= 1 && B.gatilhoAte >= m.tick && B.gatilhoPerto;

  // 1º homem: aperta ou contém (o goleiro adversário com a bola na mão não é pressionado: Regra 12.3)
  const dGol = MD.hypot(B.foco.x - meuGol, B.foco.z);
  // (contra a pessoa, a linha de engajamento do D3: IA_PESSOA.engaja — item 20, a Média sai do bloco mais alto)
  // (D4: e os companheiros da pessoa contra a IA, a mesma linha — B.compPessoa)
  // (item 33: e a dificuldade soma metros a ela — DIFICULDADE.engaja, ENGAJA_D)
  const nvE = nivelContra(m, t);
  const engajado = dGol <= (contraPessoa(m, t) ? (nvE && ENGAJA_D[nvE]) || IA_PESSOA.engaja : B.compPessoa ? IA_PESSOA.companheiros.engaja : IA_DEFESA.engaja)[p];
  B.engajado = engajado;
  // gatilho de ESTADO "condutor lento" (pedido do dono, 11/10): o condutor de linha com a velocidade filtrada abaixo de
  // lento.v m/s por lento.s[pressão] s (+ lento.longe s fora da linha de engajamento) → o 1º homem sai do bloco e aperta
  // até o alcance do bote, e o 2º cobre. Os gatilhos acima só disparam na BORDA: quem ficava parado com a bola nunca
  // era apertado (a contenção a 2,75 m durava para sempre)
  const LT = IA_DEFESA.lento;
  if (pressionavel(m, adv) && !naParada && m.naMao == null && f.fase === 'sem' && MD.hypot(B.cvx, B.cvz) < LT.v) {
    if (B.lentoId !== adv.id) { B.lentoId = adv.id; B.lentoDesde = m.tick; }
  } else B.lentoId = -1;
  B.lento = B.lentoId >= 0 && (m.tick - B.lentoDesde) * DT >= LT.s[p] + (engajado ? 0 : LT.longe);
  // o 1º homem aperta por conta própria? (gatilho, perigo, Alta ou condutor lento)
  B.apertaProprio = pressionavel(m, adv) && (((comGatilho || dGol <= IA_DEFESA.perigo || IA_DEFESA.apertaSempre[p]) && engajado) || B.lento);
  // PRESSÃO segurada pelo humano (contrato m.pedidoPressao[time] = tick): quem aperta é o escolhido de defesa.js
  // pressionadorDe (quem chega primeiro ao condutor, ≠ controlado) — e o semBola dá a ele a entrada de defesa.js
  // entradaPressao. Com o 1º homem (≠ controlado) já apertando por conta própria, o botão chama OUTRO: dobra a
  // marcação (o "second man press" do EA FC). Calculado ANTES do aperto do 1º (antes ia com 1 tick de atraso)
  B.pedido = -1;
  // (no passe do adversário o pedido segue valendo: o chamado corre para onde a bola vai — defesa.js passeAdversario)
  if (f.fase === 'sem' && pressaoPedida(m, t) && (condutorAdversarioDe(m, t) || passeAdversario(m, t))) {
    B.pedido = pressionadorDe(m, t, B.apertaProprio && p1 && p1.id !== humano ? p1.id : -1);
  }
  B.pedidoTick = m.tick;
  // (o 1º homem segue o papel dele: apertando por conta própria ou contendo — com o pedido valendo, também além da linha
  // de engajamento — e o escolhido do botão vai na bola: um a mais apertando)
  B.aperta1 = B.apertaProprio;
  // (Alta: "2 pressionam" — o 2º homem fecha o lado de dentro junto com o 1º; tela §7.5)
  // (Média: com gatilho o 2º também aperta — a pressão coordenada do "pressing trigger": o 1º vai na bola e o 2º
  // fecha o lado de dentro; IA_DEFESA.segundoNoGatilho, correções da contraprova I2)
  B.aperta2 = pressionavel(m, adv) && engajado && ((p >= 2 && (comGatilho || IA_DEFESA.doisApertam[p])) || (comGatilho && !!IA_DEFESA.segundoNoGatilho?.[p]));


  // marcação individual dos atacantes perto do meu gol, pela linha de defesa (a cada tick: o
  // atacante na área corre)
  marcarNaArea(m, t, B, meuGol, humano, adv);
  // referências e zona a 10 Hz (escalonado por time)
  if (m.tick - B.refTick >= TATICA.avaliaTicks || (m.tick + t * 3) % TATICA.avaliaTicks === 0 || f.desde === m.tick) {
    B.refTick = m.tick;
    referencias(m, t, B, f, adv);
  }
  return B;
}

/** Bola no pé de um adversário de linha do time t (não nas mãos), fora de parada e no chão. */
function condutorAdversarioDe(m, t) {
  if (m.posse == null || m.naMao != null || (m.parada && !m.parada.rolou) || m.bola.p.y > 0.5) return false;
  for (const o of m.jogadores) if (o.id === m.posse) return o.time !== t;
  return false;
}

function gatilho(m, B, nome) {
  B.gatilhoAte = m.tick + seg(IA_DEFESA.gatilhos.janela);
  B.gatilho = nome;
}

/** Ocupado num papel de pressão (não marca nem guarda zona). */
function pressiona(m, B, id) {
  return id === B.p1 || id === B.pedido || (B.contraAte > m.tick && B.contra.includes(id)) || (B.aperta2 && id === B.p2);
}

const _ataq = [];
function marcarNaArea(m, t, B, meuGol, humano, adv) {
  const R = IA_DEFESA.individualArea;
  const ant = B.marcaAdv;
  // atacantes (sem o condutor e o goleiro) a ≤ R m do meu gol, do mais perto ao mais longe
  _ataq.length = 0;
  for (const o of m.jogadores) {
    if (o.time === t || !ehLinha(o) || (adv && o.id === adv.id)) continue;
    const d = MD.hypot(o.x - meuGol, o.z);
    if (d > R) continue;
    let k = _ataq.length;
    _ataq.push(o);
    while (k > 0) {
      const q = _ataq[k - 1], dq = MD.hypot(q.x - meuGol, q.z);
      if (dq < d || (dq === d && q.id < o.id)) break;
      _ataq[k] = q; _ataq[k - 1] = o; k--;
    }
  }
  // quem já marcava guarda o homem (IA.trocaMarcacao m de vantagem); o resto, guloso
  const novo = _novo; novo.fill(-1);
  if (_ataq.length) {
    const vagas = FORMACOES[m.times[t].formacao].vagas;
    for (const a of _ataq) {
      let mel = null, dm = Infinity;
      for (const o of m.jogadores) {
        if (o.time !== t || !ehLinha(o) || o.id === humano || vagas[o.vagaIdx].grupo !== 'def') continue;
        if (novo[o.vagaIdx] >= 0 || pressiona(m, B, o.id)) continue;
        const d = MD.hypot(a.x - o.x, a.z - o.z) - (ant[o.vagaIdx] === a.id ? IA.trocaMarcacao : 0);
        if (d < dm || (d === dm && mel && o.vagaIdx < mel.vagaIdx)) { dm = d; mel = o; }
      }
      if (mel) novo[mel.vagaIdx] = a.id;
    }
  }
  ant.set(novo);
}
const _novo = new Int32Array(11);

const _r = { x: 0, z: 0 }, _o = { x: 0, z: 0 };
/**
 * Referência de cada vaga do time t (B.ref[2k], B.ref[2k + 1]) pela posicaoTatica, com a mistura
 * com/sem nos TATICA.mistura s depois da troca de fase, e as reivindicações da zona (sem a bola).
 */
function referencias(m, t, B, f, adv) {
  const T = m.times[t], form = FORMACOES[T.formacao], lado = m.ataca[t];
  const v = m.voo;
  // bola de referência: com um passe no ar, o ponto de chegada (o bloco antecipa); com a bola nas
  // mãos de um goleiro, a referência é a saída de jogo (IA.saidaGoleiro m do gol dele)
  // A linha de defesa usa a bola onde ela estará em TATICA.antecipaDef s (velocidade filtrada de quem
  // a conduz; no máximo antecipaMax m): ela tem de recuar a tempo. O resto do bloco usa a bola de
  // agora (TATICA.antecipa) — antecipar todo mundo fazia o bloco ir e voltar a cada drible.
  const lim = CAMPO.meioX - IA.saidaGoleiro;
  const goleiro = m.naMao != null || (adv && adv.posicao === 'GOL') || (m.posse != null && !adv && donoEhGoleiro(m));
  if (f.fase === 'com') {
    // com a bola, a do ataque (blocoDoTime: antecipada e filtrada) para todo o time — a mesma
    // referência do apoio da Parte 3 (ia-ataque.js lê B.ref), e a prévia da tela continua sendo a
    // posicaoTatica dela (contrato b do teste-taticas)
    B.bolaRef.x = B.bfx; B.bolaRef.z = B.bfz;
    if (goleiro) B.bolaRef.x = Math.max(-lim, Math.min(lim, B.bolaRef.x));
    B.bolaRefDef.x = B.bolaRef.x; B.bolaRefDef.z = B.bolaRef.z;
  } else {
    bolaDeReferencia(m, B, v, TATICA.antecipa, goleiro, lim, B.bolaRef);
    bolaDeReferencia(m, B, v, TATICA.antecipaDef, goleiro, lim, B.bolaRefDef);
  }
  const outra = f.fase === 'com' ? 'sem' : 'com';
  // com a bola na mão do MEU goleiro, a referência com a bola vale na hora (sem a mistura): a 'sem'
  // com a bola na saída de jogo é a linha funda, e quem estava na área seguia para a própria linha
  // do gol (teste-movimento, bola na mão do goleiro)
  const mist = maoDoMeuGoleiro(m, t) ? 1 : f.mistura;
  for (const vg of form.vagas) {
    const k = form.indice[vg.id];
    const bola = vg.grupo === 'def' ? B.bolaRefDef : B.bolaRef;
    posicaoTatica(T.formacao, vg, T.tatica, bola, f.fase, lado, _r);
    if (mist < 1) {
      posicaoTatica(T.formacao, vg, T.tatica, bola, outra, lado, _o);
      _r.x = _o.x + (_r.x - _o.x) * mist;
      _r.z = _o.z + (_r.z - _o.z) * mist;
    }
    B.ref[2 * k] = _r.x; B.ref[2 * k + 1] = _r.z;
  }
  // Modo Livre (livre.js): com poucos de linha, as referências das vagas ocupadas se juntam perto da bola
  if (m.livre) ganchosLivre.comprimir(m, t, B.ref, B.bolaRef);
  // zona: cada adversário perto de uma referência (≤ zona.raio m) e no nível dela ou atrás (do lado
  // do meu gol: o que ataca as costas da zona; o da frente é do bloco que sobe com a bola) é
  // reivindicado por no máximo um jogador do meio (e da frente, na pressão Alta), o par mais perto
  // primeiro (o par de antes leva 1,5 m de vantagem)
  const ant = B.zonaAdv, novo = _novo;
  novo.fill(-1);
  if (f.fase === 'sem') {
    const pr = T.tatica.pressao;
    const R = IA_DEFESA.zona.raio, frente = IA_DEFESA.linhaDePasse.pressao[pr] ? IA_DEFESA.linhaDePasse.frente : IA_DEFESA.zona.frente;
    for (let it = 0; it < 11; it++) {
      let mk = -1, mo = null, dm = Infinity;
      for (const vg of form.vagas) {
        if (vg.grupo === 'gol' || vg.grupo === 'def') continue;
        // a linha da frente só reivindica na pressão Alta (fecha a saída); nas outras ela fica na
        // referência: marcando do lado do gol o meia que passava por ela, ficava ~5 m atrás da
        // referência e o meio–ataque caía (teste-forma)
        if (vg.sem.x >= 0 && !IA_DEFESA.linhaDePasse.pressao[pr]) continue;
        const k = form.indice[vg.id];
        if (novo[k] >= 0) continue;
        const rx = B.ref[2 * k], rz = B.ref[2 * k + 1];
        for (const o of m.jogadores) {
          if (o.time === t || !ehLinha(o) || (adv && o.id === adv.id)) continue;
          let livre = true;
          for (let q = 0; q < 11; q++) if (novo[q] === o.id) { livre = false; break; }
          if (!livre) continue;
          if ((o.x - rx) * lado > frente) continue;
          const d = MD.hypot(o.x - rx, o.z - rz) - (ant[k] === o.id ? 1.5 : 0);
          if (d < R && (d < dm || (d === dm && o.id < mo.id))) { dm = d; mk = k; mo = o; }
        }
      }
      if (mk < 0) break;
      novo[mk] = mo.id;
    }
  }
  ant.set(novo);
}

/**
 * Bola de referência (out): o ponto de chegada do passe no ar; com a bola no pé de alguém (de linha),
 * o CORPO de quem conduz (a bola vai e volta à frente dele a cada toque — a referência andava aos
 * trancos, a cada ~0,45 s, e o tronco de quem a seguia ia e voltava junto); senão a bola. Mais
 * `antecipa` s da velocidade de quem conduz. Com goleiro, a saída de jogo.
 */
function bolaDeReferencia(m, B, v, antecipa, goleiro, lim, out) {
  if (v && v.time != null && passeNoAr(v) && m.posse == null && m.naMao == null) { out.x = v.alvo.x; out.z = v.alvo.z; }
  else {
    let ax = B.dvx * antecipa, az = B.dvz * antecipa;
    const l = MD.hypot(ax, az);
    if (l > TATICA.antecipaMax) { ax *= TATICA.antecipaMax / l; az *= TATICA.antecipaMax / l; }
    let bx = m.bola.p.x, bz = m.bola.p.z;
    if (B.dono >= 0) for (const o of m.jogadores) if (o.id === B.dono) { bx = o.x; bz = o.z; break; }
    out.x = bx + ax; out.z = bz + az;
  }
  if (goleiro) out.x = Math.max(-lim, Math.min(lim, out.x));
  return out;
}

function donoEhGoleiro(m) {
  for (const o of m.jogadores) if (o.id === m.posse) return o.posicao === 'GOL';
  return false;
}

// ------------------------------------------------------------------------------- jogador sem bola

const _t = { x: 0, z: 0, mag: 1, modo: 'calma', correr: false };
const _bpar = { x: 0, z: 0, correr: false };

function extraAcao(m, j) {
  if (!j.iaAcao) return 0;
  if (m.tick < j.iaAcao.ate) return j.iaAcao.bot;
  j.iaAcao = null;
  return 0;
}

/** Leva ao ponto (x, z) respeitando a bola parada (adversários fora do raio da cobrança). */
function irPara(m, j, x, z, mag, correr, extra, modo) {
  if (m.parada && !m.parada.rolou) { restricaoParada(m, j, x, z, _t); x = _t.x; z = _t.z; }
  return para(j, x, z, mag, correr, extra, modo);
}

/**
 * Ponto calmo de quem segue a referência (zona, linha, cobertura, apoio). A referência anda a cada
 * passe e a cada avaliação de 10 Hz; seguir cada pedacinho dela a passo lento fazia o jogador ir e
 * voltar, andar de lado cruzando as pernas e o tronco tremer (teste-movimento --modo partida): na
 * faixa de ~1,2–1,8 m/s o sim.js estreita, pela velocidade, o quanto o tronco pode olhar a bola.
 * TATICA.suave (a linha de defesa usa TATICA.suaveLinha; o apoio com a bola sem a Parte 3, TATICA.suaveApoio):
 *  - o alvo passa por um filtro (tau s) e a velocidade dele por outro (tauVel s);
 *  - RECUO (só sem a bola, `lado` = m.ataca do time): com o alvo andando para o meu gol, o ponto vai
 *    à frente dele SÓ na profundidade, fRecuo × a velocidade dessa componente × recuo.s s (no máximo
 *    recuo.max m) — tira o atraso do filtro e do passo calmo (a linha ficava ~6 m alta com a bola
 *    entrando no meu terço); subindo, o mesmo com fSobe. Contínuo: quando a bola para, o ponto volta
 *    junto com o filtro, sem ir e voltar;
 *  - quieto a menos de quieto[0] m até o alvo passar de quieto[1] m; marcha lenta (intensidade
 *    marcha[2], ~1 m/s, abaixo da faixa) a menos de marcha[0] m até passar de marcha[1] m; mais longe,
 *    o modo calma do para() (≥ ~1,9 m/s, acima da faixa), trotando (intensidade no máximo trote[0])
 *    até trote[1] m — correr o tempo todo atrás de cada passe não é o jogo (e a passada de corrida
 *    cruza as pernas: teste-movimento);
 *  - AJUSTE: com o alvo parado (abaixo de vParado m/s) há ajusta[0] s, vai até ele com intensidade
 *    d / dist (no mínimo a da marcha) e fica quieto a ajusta[1] m (retoma além de ajusta[2] m): bola
 *    parada, posse lenta — chega no lugar, sem ficar parado a 1,5 m dele.
 * Reinicia quando o papel muda. Devolve out = {x, z, mag, modo, correr}.
 */
export function alvoCalmo(m, j, x, z, out, lado = 0, fRecuo = 1, fSobe = 0) {
  // (o apoio pela referência do time da IA contra a pessoa: SUAVE_APOIO_P perto da bola e SUAVE_APOIO_LONGE_P longe dela —
  // IA_PESSOA.suaveApoio e suaveApoioLonge, categoria D; suaveApoioPessoa)
  // (D3: quem marca perto da bola no time da IA contra a pessoa — zona, fechaLinha, linha e cobre —, SUAVE_MARCA_P ou
  // SUAVE_LINHA_MARCA_P: suaveMarcaPessoa)
  const r = j.ia.ramo, it = estadoT(j), S = (r === 'linha' || r === 'zona' || r === 'fechaLinha' || r === 'cobre' ? suaveMarcaPessoa(m, j, it, r) : null)
    || (r === 'linha' ? TATICA.suaveLinha : (r === 'apoioRef' && suaveApoioPessoa(m, j, it))
    || (r === 'apoio' || r === 'apoioRef' ? TATICA.suaveApoio : TATICA.suave));
  if (it.sTick !== m.tick - 1 || it.sRamo !== j.ia.ramo) {
    it.fx = x; it.fz = z; it.vx = 0; it.vz = 0; it.vf = 0;
    it.quieto = false; it.lento = false; it.tParado = 0;
  } else {
    const a = DT / S.tau, b = Math.min(1, DT / S.tauVel);
    const nx = it.fx + (x - it.fx) * a, nz = it.fz + (z - it.fz) * a;
    it.vx += ((nx - it.fx) / DT - it.vx) * b; it.vz += ((nz - it.fz) / DT - it.vz) * b;
    it.vf = MD.hypot(it.vx, it.vz);
    it.fx = nx; it.fz = nz;
  }
  it.sTick = m.tick; it.sRamo = j.ia.ramo;
  let px = it.fx;
  const vD = it.vx * lado, fD = vD < 0 ? fRecuo : fSobe;
  if (fD > 0) px += lado * Math.sign(vD) * fD * Math.min(S.recuo.max, Math.abs(vD) * S.recuo.s);
  out.x = px; out.z = it.fz; out.mag = 1; out.modo = 'calma'; out.correr = true;
  it.tParado = it.vf < S.vParado ? it.tParado + DT : 0;
  const d = MD.hypot(px - j.x, it.fz - j.z), q = S.quieto, g = S.marcha, A = S.ajusta;
  const ajuste = it.tParado >= A[0];
  it.quieto = it.quieto ? d < (ajuste ? A[2] : q[1]) : d < (ajuste ? A[1] : q[0]);
  it.lento = it.vf < g[3] && (it.lento ? d < g[1] : d < g[0]);
  // no ajuste, o modo pressa com intensidade d / dist (no mínimo a da marcha; a histerese de 0,6 m
  // dele deixa chegar a ajusta[1] m); senão o modo calma do para() (filtro, freada na linha e
  // histerese de 1,2 m)
  // não volta na hora: com o alvo (perto, a menos de volta[0] m) do lado de trás do movimento (mais
  // de 120°), freia e espera volta[1] s antes de ir para o outro lado — seguir cada ida e volta da
  // referência (que anda com a bola a cada passe) era o vai e volta (teste-movimento)
  // (D5, item 22: a espera vale até volta[0] + TATICA.volta.folga m depois de começar — freando, o corpo ainda se afasta
  // 0,5–2 m e, passando de volta[0], a espera caía e ele voltava na hora — e também QUIETO: entrando no quieto ainda
  // andando, o passinho ia na hora para o alvo que tinha ficado para trás)
  // (quem MARCA perto da bola — zona, linha, fechaLinha, cobre e marca a menos de TATICA.pertoBola m dela — fica como antes:
  // com a espera mais longa e a virada em arco/parada, o marcador a ≤ 3 m do condutor caía ~2–3 pontos)
  // (e com a bola na mão do meu goleiro também: quem recuava vira na hora — a espera e a virada parada o deixavam correndo
  // para a própria linha do gol, teste-movimento 13 → 18%)
  // (e com a bola a menos de TATICA.volta.bolaPerto m: a espera e a virada parada deixavam alguém parado com o passe lento
  // colado no pé, teste-nao-passa)
  const mao = maoDoMeuGoleiro(m, j.time), dBola = MD.hypot(m.bola.p.x - j.x, m.bola.p.z - j.z);
  const marca = MARCA_PERTO.has(r), perto = mao || dBola < TATICA.volta.bolaPerto || (marca && dBola < TATICA.pertoBola);
  // (a linha que SOBE — o alvo à frente dela, no sentido do ataque — vira na hora, sem a virada parada nem o arco: recuando
  // e mandada subir quando a bola volta, ela parava 0,5 s ou subia em arco e a armadilha do impedimento armava menos — no
  // painel de 144, 1,16 → 0,99 e 1,23 → 1,06 impedimentos por partida com o D5; TATICA.linhaSobe, D6)
  const sobe = TATICA.linhaSobe && r === 'linha' && lado !== 0 && (px - j.x) * lado > 0.5;
  // (a virada parada de quem marca, só com IA.viraParado.marca)
  j.ia.viraTick = perto || sobe || (marca && !IA.viraParado.marca) ? -9 : m.tick;
  const segurando = m.tick < it.seguraAte, VT = perto ? VOLTA_ANTES : TATICA.volta;
  if (S.volta && (VT.quieto || !it.quieto) && d < S.volta[0] + (segurando ? VT.folga : 0)) {
    const v = MD.hypot(j.vx, j.vz);
    if (v > 0.5 && (j.vx * (px - j.x) + j.vz * (it.fz - j.z)) < -0.5 * v * d) it.seguraAte = m.tick + seg(S.volta[1]);
    if (m.tick < it.seguraAte) { out.x = j.x; out.z = j.z; it.dTick = -9; return out; }
  } else it.seguraAte = -1;
  if (it.quieto) {
    // perto do alvo: ajusta andando bem devagar (passinho[0] de intensidade, ~0,6 m/s) até passinho[1] m
    // dele — ninguém fica plantado no jogo (Metrica: 0,9% do tempo parado; aqui eram ~10%)
    if (S.passinho && d > S.passinho[1]) { out.x = px; out.z = it.fz; out.mag = S.passinho[0]; out.modo = 'pressa'; out.correr = false; it.dTick = -9; return out; }
    out.x = j.x; out.z = j.z; it.dTick = -9; return out;
  }
  // (S.arranque === false: sem o arranque calmo — D3, quem marca perto da bola contra a pessoa)
  const arranque = TATICA.arranque && S.arranque !== false && m.tick < it.calmoAte && d < TATICA.arranque.dMax;
  if (ajuste) {
    out.modo = 'pressa'; out.mag = Math.min(1, Math.max(g[2], d / S.dist)); out.correr = d > S.corre;
    if (arranque) { out.mag = Math.min(out.mag, S.trote[2]); out.correr = false; }
  }
  else if (it.lento) out.mag = g[2];
  else {
    // longe: a intensidade do modo calma (d / 14), mas nunca abaixo de trote[2] (~1,9 m/s: acima
    // da faixa em que o tronco treme) e no máximo trote[0] até trote[1] m — pelo modo pressa, que
    // não tem piso próprio (o rumo já vem filtrado e com o giro limitado, abaixo)
    out.modo = 'pressa';
    // (S.div: o divisor da intensidade — d / 14, a do modo calma, se não houver; D3, quem marca perto da bola: d / 7)
    out.mag = Math.max(S.trote[2], Math.min(d < S.trote[1] ? S.trote[0] : 1, d / (S.div ?? 14)));
    // arranque calmo: logo depois de parar (TATICA.arranque.s s), um ajuste de até dMax m sai trotando
    // devagar (trote[2]) — parado no lugar e arrancando de novo a cada passe era o anda-para-anda
    // (teste-movimento; Metrica: 0,37/min, quase ninguém para de vez); a recomposição (abaixo) passa
    if (arranque) { out.mag = Math.min(out.mag, S.trote[2]); out.correr = false; }
    // recomposição: com o alvo recuando para o meu gol mais rápido que recomp[0] m/s, vai no ritmo
    // dele (+ recomp[1] m/s, no máximo recomp[2]) — trotando a ~2,6 m/s a linha ficava 5–10 m acima da
    // bola que entrava conduzida no meu terço (teste-forma: 3,5 de 10 atrás da bola no t1)
    if (lado && S.recomp && it.vx * lado < -S.recomp[0]) out.mag = Math.max(out.mag, magDaVel(j, Math.min(S.recomp[2], it.vf + S.recomp[1])));
    out.correr = d > S.corre;
  }
  // o rumo pedido gira no máximo giro[1] rad/s (trotando o tronco vai com o caminho); andando
  // (marcha) com a bola atrás do caminho (mais de giro[2] rad), no máximo giro[0]: ali o sim.js segura
  // o lado do olhar e o tronco gira o DOBRO do caminho — um ponto perto que pulava 25° virava um
  // tranco de 50° no tronco, e o próximo, para o outro lado; andando com a bola à frente ou de lado
  // o tronco só olha a bola (giro[3])
  if (d > 1e-6) {
    const aD = MD.atan2(out.z - j.z, out.x - j.x);
    if (it.dTick !== m.tick - 1) it.dir = MD.hypot(j.vx, j.vz) > 0.5 ? MD.atan2(j.vz, j.vx) : aD;
    const atras = Math.abs(difAng(it.dir, MD.atan2(m.bola.p.z - j.z, m.bola.p.x - j.x))) > S.giro[2];
    const w = (it.lento && !ajuste ? (atras ? S.giro[0] : S.giro[3]) : S.giro[1]) * DT, dA = difAng(it.dir, aD);
    // (virada grande — mais de giro[4] rad — vai de uma vez: o para() freia na linha antes de virar;
    // com a bola na mão do meu goleiro, qualquer virada vai de uma vez: girando aos poucos, quem
    // recuava quando ele pegou a bola seguia ~1–2 s para a própria linha do gol)
    // (D5, item 22: abaixo de TATICA.arco m/s a virada grande também vai pelo giro — em arco, sem parar: virar de uma vez a
    // 1–2 m/s passava pelo zero e era o vai e volta e o anda-para-anda do teste-movimento; acima, o para() freia na linha)
    const vArco = perto || sobe ? 0 : TATICA.arco, emArco = vArco > 0 && MD.hypot(j.vx, j.vz) < vArco && MD.hypot(j.vx, j.vz) > 0.5;
    it.dir = (Math.abs(dA) > S.giro[4] && !emArco) || mao ? aD : it.dir + Math.max(-w, Math.min(w, dA));
    out.x = j.x + MD.cos(it.dir) * d; out.z = j.z + MD.sin(it.dir) * d;
  }
  it.dTick = m.tick;
  return out;
}

/**
 * O ponto calmo do apoio pela referência no time da IA contra a pessoa (tatica.js contraPessoa; null = o de sempre):
 * SUAVE_APOIO_P perto da jogada e SUAVE_APOIO_LONGE_P a mais de IA_PESSOA.suaveApoioLonge.bola[0] m da bola (volta a
 * menos de bola[1]; histerese em it.longe).
 */
function suaveApoioPessoa(m, j, it) {
  if (!contraPessoa(m, j.time)) { it.longe = false; return null; }
  const L = IA_PESSOA.suaveApoioLonge.bola, d = MD.hypot(m.bola.p.x - j.x, m.bola.p.z - j.z);
  it.longe = it.longe ? d > L[1] : d > L[0];
  return it.longe ? SUAVE_APOIO_LONGE_P : SUAVE_APOIO_P;
}

/**
 * O ponto calmo de quem MARCA perto da bola no time da IA contra a pessoa (D3; tatica.js contraPessoa; null = o de sempre):
 * com a bola a até IA_PESSOA.marcaPerto.bola[0] m (sai a mais de bola[1]; histerese em it.marcaPerto), SUAVE_LINHA_MARCA_P
 * na linha de defesa e SUAVE_MARCA_P na zona e na cobertura — sem o teto do trote, a intensidade d / div, o sprint mais cedo
 * e sem o arranque calmo.
 */
function suaveMarcaPessoa(m, j, it, r) {
  if (!contraPessoa(m, j.time)) { it.marcaPerto = false; return null; }
  const L = IA_PESSOA.marcaPerto.bola, d = MD.hypot(m.bola.p.x - j.x, m.bola.p.z - j.z);
  it.marcaPerto = it.marcaPerto ? d < L[1] : d < L[0];
  return it.marcaPerto ? (r === 'linha' ? SUAVE_LINHA_MARCA_P : SUAVE_MARCA_P) : null;
}

/** Intensidade do analógico que pede a velocidade v (a inversa de jogador.js velocidadeDesejada, sem CORRER). */
function magDaVel(j, v) {
  const p = j.par, mt = ENTRADA.magTrote;
  if (v <= p.vTrote) return Math.max(0, mt * v / p.vTrote);
  return Math.min(1, mt + (1 - mt) * (v - p.vTrote) / (p.vCorrida - p.vTrote));
}

/** A bola está na mão do goleiro do time t? */
export function maoDoMeuGoleiro(m, t) {
  if (m.naMao == null) return false;
  for (const o of m.jogadores) if (o.id === m.naMao) return o.time === t;
  return false;
}

function semBola(m, j, f) {
  const s = estadoIA(m, j);
  const B = blocoDoTime(m, j.time);
  const extra = extraAcao(m, j);
  const lado = m.ataca[j.time], meuGol = -lado * CAMPO.meioX;
  const p = m.times[j.time].tatica.pressao;
  const b = m.bola.p;
  const advComBola = B.cond >= 0; // condutor adversário de linha com a bola no pé
  const naMaoAdv = m.naMao != null;
  // 1) PRESSÃO pedida pelo humano: a entrada do leitor da Parte 4 (aperta a DEFESA_HUMANO.pressao.aperto
  // m do lado do gol, correndo)
  if (j.id === B.pedido) {
    const ep = entradaPressao(m, j);
    if (ep) return extra ? { ...ep, botoes: ep.botoes | extra } : ep;
  }
  // 2) contrapressão (janela depois da perda)
  // (condutor rápido: quem está na contrapressão também acompanha pela velocidade, sem subir no corredor — ia de frente na
  // bola e o condutor passava por ele)
  if (B.contraAte > m.tick && B.contra.includes(j.id) && !naMaoAdv) {
    if (B.rapido) { const e = acompanhar(m, j, s, B, meuGol, extra, 'aperta'); if (e) return e; }
    return apertar(m, j, s, B, meuGol, extra, 'contra');
  }
  // 3) 1º homem
  // (com a bola além da linha de engajamento ele não sai do bloco: segue a zona, abaixo)
  // (o condutor lento — B.lento — tira o 1º do bloco também além dela)
  // (condutor rápido vindo para o meu gol: o 1º homem sai do bloco também além da linha de engajamento — a arrancada que
  // sai do fundo ficava ~30 m sem ninguém na frente — e acompanha pela velocidade)
  if (j.id === B.p1 && !naMaoAdv && (B.engajado || B.pedido >= 0 || B.lento || B.rapido)) {
    if (B.rapido) { const e = acompanhar(m, j, s, B, meuGol, extra, B.aperta1 ? 'aperta' : 'contem'); if (e) return e; }
    if (B.aperta1) return apertar(m, j, s, B, meuGol, extra, 'aperta');
    // (a dificuldade, item 33: a que distância ele contém o condutor da pessoa — DIFICULDADE.contencao, CONTEM_D)
    const nvC = nivelContra(m, j.time);
    return conter(m, j, s, B, meuGol, ((nvC && CONTEM_D[nvC]) || IA_DEFESA.contencao)[p], extra);
  }
  // 4) 2º homem (Média e Alta; com o condutor lento, em todos os níveis e também além da linha de engajamento; com o
  // condutor rápido, também — cobrindo pela velocidade)
  if (j.id === B.p2 && (p >= 1 || B.lento || B.rapido) && advComBola && !naMaoAdv) {
    if (B.rapido && !B.aperta2) { const e = acompanhar(m, j, s, B, meuGol, extra, 'cobre'); if (e) return e; }
    if (B.aperta2) return apertar(m, j, s, B, meuGol, extra, 'aperta', 1);
    if (B.engajado || B.lento) return cobrir(m, j, s, B, meuGol, extra);
  }
  // 5) marcação individual perto do meu gol (linha de defesa)
  const k = j.vagaIdx;
  if (B.marcaAdv[k] >= 0) {
    let a = null;
    for (const o of m.jogadores) if (o.id === B.marcaAdv[k]) { a = o; break; }
    if (a) {
      // do lado do gol do atacante, mas sem sair da linha para a frente: com o atacante à frente da
      // linha, o marcador fica na altura da linha e só acompanha de lado (a linha não se desmancha)
      // (pedido do dono de 12/10, "a defesa mal intercepta passe": e puxado para a linha de passe do condutor para ele —
      // pontoMarcacao —, colado nele: lê o passe sem deixar o homem livre)
      pontoMarcacao(m, B, a, meuGol, p, _pm);
      let tx = _pm.x;
      const xl = B.ref[2 * k];
      if ((tx - xl) * lado > 0) tx = xl;
      s.ramo = 'marca';
      return irPara(m, j, tx, _pm.z, 1, true, extra, 'pressa');
    }
  }
  const vaga = FORMACOES[m.times[j.time].formacao].vagas[k];
  // 6) recomposição em disparada: longe à frente do alvo (atrás da bola), volta correndo pelo lado do gol
  const rc = recompor(m, j, s, B, vaga, lado, extra);
  if (rc) return rc;
  // 7) referência (linha alinhada ou zona); o resto do recuo é o do alvoCalmo (abaixo)
  let tx = B.ref[2 * k], tz = B.ref[2 * k + 1];
  s.ramo = vaga.grupo === 'def' ? 'linha' : 'zona';
  // (a cobertura do volante: vai para a vaga do defensor que saiu, na altura da linha, como da linha)
  if (j.id === B.volante) { tx = B.volX; tz = B.volZ; s.ramo = 'linha'; }
  const za = j.id === B.volante ? -1 : B.zonaAdv[k];
  if (za >= 0) {
    for (const o of m.jogadores) {
      if (o.id !== za) continue;
      let ax, az;
      const L = IA_DEFESA.linhaDePasse;
      let c = null;
      if (L.pressao[p] && B.cond >= 0) for (const q of m.jogadores) if (q.id === B.cond) { c = q; break; }
      if (c && MD.hypot(o.x - c.x, o.z - c.z) <= L.alcance) {
        // pressão Alta: fecha a linha de passe do condutor para ele (FM: "os outros fecham linhas de
        // passe"; mais interceptações — o PPDA cai)
        ax = c.x + (o.x - c.x) * L.ponto; az = c.z + (o.z - c.z) * L.ponto;
        s.ramo = 'fechaLinha';
      } else {
        pontoMarcacao(m, B, o, meuGol, p, _pm);
        ax = _pm.x; az = _pm.z;
      }
      tx += (ax - tx) * IA_DEFESA.zona.peso; tz += (az - tz) * IA_DEFESA.zona.peso;
      break;
    }
  }
  // D3, contra a pessoa: quem guarda a zona do meio ou da frente a até encurta[0] m do condutor da pessoa sai do lugar para
  // ENCURTAR — o ponto vai encurta[2] do caminho até o ponto a encurta[1] m do condutor, do lado do meu gol (o plano D3: "quem
  // está entre 4 e 12 m sai do lugar para encurtar"; a linha de defesa fica na linha) —, só com o condutor abaixo de
  // encurta[3] m/s (a velocidade dele AGORA: a filtrada atrasa ~0,5 s) e, com encurta[4], só na janela de um gatilho de
  // pressão (B.gatilhoAte: a recepção, de costas, o toque pesado...). Sempre ligado, quem subia no condutor que arrancava era
  // passado indo na direção dele (teste-defesa-corrida: as faltas da IA no humano 1,96 → 2,67 por partida)
  const EN = IA_PESSOA.encurta;
  if (EN && vaga.grupo !== 'def' && advComBola && !naMaoAdv && !B.rapido && (!EN[4] || B.gatilhoAte >= m.tick) && contraPessoa(m, j.time)) {
    let c = null;
    for (const o of m.jogadores) if (o.id === B.cond) { c = o; break; }
    if (c && MD.hypot(c.vx, c.vz) < EN[3] && MD.hypot(c.x - j.x, c.z - j.z) <= EN[0]) {
      const gx = meuGol - c.x, gz = -c.z, g = MD.hypot(gx, gz) || 1;
      const ex = c.x + (gx / g) * EN[1], ez = c.z + (gz / g) * EN[1];
      // (a dificuldade, item 33: quanto do caminho ele encurta — DIFICULDADE.encurta)
      const nvC = nivelContra(m, j.time), fr = nvC && ENCURTA_D[nvC] != null ? ENCURTA_D[nvC] : EN[2];
      tx += (ex - tx) * fr; tz += (ez - tz) * fr;
    }
  }
  // (a linha da frente não recua a todo vapor — ela fica para a saída — e sobe junto com a bola que
  // volta para o goleiro deles, para pressionar; o meio e a defesa recuam no ritmo da bola; o meio
  // sobe com calma e a defesa com TATICA.sobeLinha do avanço: TATICA.recuoFrente)
  const frenteSem = vaga.grupo !== 'def' && vaga.sem.x >= 0;
  alvoCalmo(m, j, tx, tz, _t, lado, frenteSem ? TATICA.recuoFrente[0] : 1,
    frenteSem ? TATICA.recuoFrente[1] : vaga.grupo === 'def' ? TATICA.sobeLinha : 0);
  // condutor rápido no meu corredor: quem está do lado do gol, perto da linha dele, acompanha no ritmo dele (sem o teto do
  // trote do ponto calmo) — vai para o lugar dele na forma, sem ir na bola (só o 1º e o 2º vão)
  if (B.rapido && !frenteSem) {
    // ...e quem está NO CAMINHO dele (do lado do gol, perto da linha condutor → gol) recua junto, pela velocidade, para a
    // cobertura — parado no lugar da forma ele era ultrapassado a ~0 m/s
    if (noCaminho(m, j, B, meuGol)) { const e = acompanhar(m, j, s, B, meuGol, extra, 'cobre'); if (e) return e; }
    acompanhaCorredor(m, j, B, lado, _t);
  }
  desviaCondutor(m, j, B, _t);
  return irPara(m, j, _t.x, _t.z, _t.mag, _t.correr, extra, _t.modo);
}

const _pm = { x: 0, z: 0 };
/**
 * Onde fica quem marca o adversário a (pedido do dono de 12/10: "a defesa mal intercepta passe"): marcaDist m do lado do
 * meu gol dele e, com o condutor deles a até linhaDePasse.alcance m de a (e a mais de sombraMin), puxado sombra[pressão]
 * para o ponto a sombraDist m de a NA LINHA DE PASSE do condutor para ele — o marcador lê o passe pelo lado da bola, colado
 * no homem (nunca mais longe dele que ~marcaDist): corta ou intercepta sem deixá-lo livre. Escreve out {x, z}.
 */
function pontoMarcacao(m, B, a, meuGol, p, out) {
  const L = IA_DEFESA.linhaDePasse, d = IA_DEFESA.marcaDist;
  const gx = meuGol - a.x, gz = -a.z, g = MD.hypot(gx, gz) || 1;
  let px = a.x + (gx / g) * d, pz = a.z + (gz / g) * d;
  const k = L.sombra[p];
  if (k > 0 && B.cond >= 0 && B.cond !== a.id) {
    let c = null;
    for (const o of m.jogadores) if (o.id === B.cond) { c = o; break; }
    const cx = c ? c.x - a.x : 0, cz = c ? c.z - a.z : 0, l = MD.hypot(cx, cz);
    if (c && c.time === a.time && l <= L.alcance && l > L.sombraMin) {
      const sx = a.x + (cx / l) * L.sombraDist, sz = a.z + (cz / l) * L.sombraDist;
      px += (sx - px) * k; pz += (sz - pz) * k;
    }
  }
  out.x = px; out.z = pz;
}

/** j está no caminho do condutor rápido: do lado do gol, a menos de corrida.recua[0] m e a até corrida.caminho m da linha
 * condutor → meu gol? */
function noCaminho(m, j, B, meuGol) {
  const CR = contraPessoa(m, j.time) ? CORRIDA_P : IA_DEFESA.corrida;
  let c = null;
  for (const o of m.jogadores) if (o.id === B.cond) { c = o; break; }
  if (!c) return false;
  const gx = meuGol - c.x, gz = -c.z, g = MD.hypot(gx, gz) || 1, ux = gx / g, uz = gz / g;
  const rx = j.x - c.x, rz = j.z - c.z, ao = rx * ux + rz * uz;
  return ao > 0 && ao < CR.recua[0] && Math.abs(-rx * uz + rz * ux) < CR.caminho;
}

/**
 * Bloco do corredor com o condutor rápido (IA_DEFESA.corrida): quem está do lado do gol, a até corrida.raio m do condutor e
 * a até corrida.corredor m de lado da linha dele até o meu gol, segue o ponto calmo no ritmo de corrida.fBloco × a
 * velocidade dele (modo pressa; CORRER com mais de corrida.correLonge m de atraso). Muda out (o ponto calmo).
 */
function acompanhaCorredor(m, j, B, lado, out) {
  // (D3, contra a pessoa: CORRIDA_P — o bloco do corredor sprinta com menos atraso, IA_PESSOA.corrida)
  const CR = contraPessoa(m, j.time) ? CORRIDA_P : IA_DEFESA.corrida;
  let c = null;
  for (const o of m.jogadores) if (o.id === B.cond) { c = o; break; }
  if (!c || (j.x - c.x) * lado >= 0) return;
  const dc = MD.hypot(j.x - c.x, j.z - c.z);
  if (dc > CR.raio) return;
  // de lado da linha condutor → meu gol
  const gx = -lado * CAMPO.meioX - c.x, gz = -c.z, g = MD.hypot(gx, gz) || 1;
  if (Math.abs(-(j.x - c.x) * gz / g + (j.z - c.z) * gx / g) > CR.corredor) return;
  const d = MD.hypot(out.x - j.x, out.z - j.z);
  if (d < IA.chegou) return;
  out.modo = 'pressa';
  out.mag = Math.max(out.mag, magDaVel(j, Math.min(j.par.vCorrida, CR.fBloco * MD.hypot(B.cvx, B.cvz))));
  out.correr = d > CR.correLonge;
}

/**
 * Condutor rápido (B.rapido): o 1º homem ('contem', 'aperta') e o 2º ('cobre') acompanham pela VELOCIDADE — a do
 * condutor (a do corpo, agora) + corrida.ganho × (ponto − corpo), a conta do CONTER do humano (defesa.js entradaVelocidade, com o
 * CORRER pela velocidade pedida e histerese). Ponto: na linha condutor → meu gol a dist[0] + dist[1]·v m (contém), a
 * corrida.aperto m (aperta) ou na cobertura (atrás do 1º, do lado do gol e por dentro). Do lado do gol e perto, nunca
 * sobe: a velocidade para o meu gol é pelo menos a do condutor − recua[1] (longe do gol) a recua[2] (perto). Devolve a
 * entrada, ou null.
 */
function acompanhar(m, j, s, B, meuGol, extra, ramo) {
  const CR = contraPessoa(m, j.time) ? CORRIDA_P : IA_DEFESA.corrida;
  let c = null;
  for (const o of m.jogadores) if (o.id === B.cond) { c = o; break; }
  if (!c) return null;
  const b = m.bola.p;
  // a bola mais perto de mim que do pé dele: o desarme NA MESMA VELOCIDADE — vou à bola sem parar de correr para o meu gol
  // (o "nunca sobe" abaixo vale também aqui); antes ele parava e ia de frente na bola, e o condutor passava (2,4 m/s para
  // o gol com o condutor a 3 m)
  const ataca = ramo !== 'cobre' && atacaBola(m, j, s);
  s.ramo = ataca ? 'ataca' : ramo;
  const vc = MD.hypot(B.cvx, B.cvz);
  const gx = meuGol - c.x, gz = -c.z, g = MD.hypot(gx, gz) || 1, ux = gx / g, uz = gz / g;
  let px, pz;
  // perto do meu gol (engaja: 0 → 1 de engaja[1] a engaja[0] m) o 1º homem fecha até o bote
  const e = ataca || ramo === 'aperta' ? 1 : clamp((CR.engaja[1] - g) / (CR.engaja[1] - CR.engaja[0]), 0, 1);
  if (ataca) { px = b.x; pz = b.z; }
  else if (ramo === 'cobre') {
    let nx = -uz, nz = ux;
    const sz = c.z > 0 ? -1 : 1;
    if (nz * sz < 0) { nx = -nx; nz = -nz; }
    const d = Math.min(IA_DEFESA.cobertura, CR.cobre[0] + CR.cobre[1] * vc);
    px = c.x + ux * d + nx * IA_DEFESA.coberturaLado; pz = c.z + uz * d + nz * IA_DEFESA.coberturaLado;
  } else {
    // contém longe do gol; a menos de engaja[1] m dele a distância encolhe até o aperto (engaja[0] m): o bote
    const dc = Math.max(CR.dist[2], Math.min(CR.dist[3], CR.dist[0] + CR.dist[1] * vc));
    const d = ramo === 'aperta' ? CR.aperto : lerp(dc, CR.aperto, e);
    px = c.x + ux * d; pz = c.z + uz * d;
  }
  // (a velocidade dele AGORA: a filtrada atrasa ~0,5 s e, na arrancada, o defensor ficava para trás)
  let vx = c.vx + CR.ganho * (px - j.x), vz = c.vz + CR.ganho * (pz - j.z);
  // do lado do gol e perto: nunca sobe no corredor — longe do gol recua quase na velocidade dele (atrasa a arrancada);
  // perto, recua mais devagar (recua[2]) para fechar a distância do bote
  if ((j.x - c.x) * ux + (j.z - c.z) * uz > 0 && MD.hypot(j.x - c.x, j.z - c.z) < CR.recua[0]) {
    const vg = vx * ux + vz * uz, min = Math.max(0, c.vx * ux + c.vz * uz - lerp(CR.recua[1], CR.recua[2], e));
    if (vg < min) { vx += (min - vg) * ux; vz += (min - vg) * uz; }
  }
  const it = estadoT(j);
  it.pTick = -9; // (o filtro do ponto calmo de pressão recomeça quando ele voltar a ele)
  return entradaVelocidade(j, vx, vz, it.acomp ??= { corre: false }, extra);
}

/**
 * Quem só segue a referência (zona, linha, recomposição) e vem por trás do condutor adversário não o atravessa:
 * com ele a menos de IA_DEFESA.desvio[0] m e no caminho até o ponto (a menos de desvio[1] m da reta, antes do
 * ponto), o ponto vai para o lado dele, a desvio[1] m. Sem isso, o meio que voltava pelo meio empurrava o condutor
 * pelo corpo (colisão) e, com a referência presa ao corpo dele, os dois iam juntos para o meu gol. Quem já está do
 * lado do meu gol não desvia (fica no caminho dele).
 */
function desviaCondutor(m, j, B, out) {
  if (B.cond < 0) return;
  let c = null;
  for (const o of m.jogadores) if (o.id === B.cond) { c = o; break; }
  if (!c) return;
  // só quem vem por TRÁS dele (do lado do gol deles) contorna: quem já está do lado do meu gol fica no caminho —
  // é a marcação (o bote do sim.js tira a bola de quem vem para cima dele); contornar todo mundo tirava ~1 desarme
  // da zona por partida e o PPDA subia (correções da contraprova, I2)
  if ((j.x - c.x) * m.ataca[j.time] < 0) return;
  const D = IA_DEFESA.desvio, cx = c.x - j.x, cz = c.z - j.z, dc = MD.hypot(cx, cz);
  if (dc > D[0] || dc < 1e-6) return;
  const dx = out.x - j.x, dz = out.z - j.z, L = MD.hypot(dx, dz);
  if (L < 1e-6) return;
  const ux = dx / L, uz = dz / L, s = cx * ux + cz * uz;
  if (s <= 0 || s >= L) return;
  const lat = -cx * uz + cz * ux; // lado do condutor em relação ao caminho (+ = à esquerda do caminho)
  if (Math.abs(lat) >= D[1]) return;
  const lado = lat > 0 ? -1 : 1;
  out.x = c.x + -uz * lado * D[1] + ux * 0.5;
  out.z = c.z + ux * lado * D[1] + uz * 0.5;
}

/**
 * RECOMPOSIÇÃO EM DISPARADA (PR "IA intensa"; dono, 10/10: "a IA não corre para trás"). Sem a bola, quem
 * está mais de TATICA.recomp.liga m à frente do seu alvo volta CORRENDO até ficar a menos de desliga m dele:
 *  - alvo = a referência sem a bola da vaga; para quem não é da frente (a frente fica para o contra-ataque:
 *    "rest attack"), também atrás da linha da bola em `atras` m (FIFA EFI: o bloco tem 8 atrás da bola;
 *    Bauer & Anzer 2021: ≥ 4 atrás da bola na perda dá a transição; Forcher 2023: 3,7 × 2,0 na "rest
 *    defense") — a bola de agora ou, com um passe deles no ar, o ponto de chegada;
 *  - sprint (CORRER) com mais de `corre` m de atraso (Ju 2023: a "recovery run" é corrida de alta
 *    intensidade); a frente volta correndo, sem o sprint;
 *  - pelo lado do gol: enquanto está à frente da bola, o z anda só `lateral` do caminho até a referência —
 *    primeiro fica entre a bola e o gol, depois abre para a vaga;
 *  - no máximo `max` s seguidos; a fase com a bola, a bola parada e os papéis de pressão vêm antes (o
 *    semBola só chega aqui com a referência como papel).
 * Também liga (sem esperar os `liga` m) para quem não é da frente e ficou mais de `ligaBola` m à frente da
 * linha da bola com a referência atrás dela: a bola passou por ele, ele volta para o lado do gol.
 * Devolve a entrada, ou null (segue o ponto calmo da referência).
 */
function recompor(m, j, s, B, vaga, lado, extra) {
  // (D3, contra a pessoa: RECOMP_P — a virada em arco e, longe da bola, sem o sprint)
  const pessoa = contraPessoa(m, j.time);
  const R = pessoa ? RECOMP_P : TATICA.recomp;
  const it = estadoT(j);
  // o estado só vale se a recomposição rodou no tick anterior: com a bola de volta (o semBola não roda) ou
  // num papel de pressão no meio, `recomp` ficava velho e, na perda seguinte (> max s depois), o 1º tick
  // caía em "acabou pelo tempo" e bloqueava o jogador por `pausa` s justo na transição (contraprova I1)
  if (it.recomp && it.recompTick !== m.tick - 1) it.recomp = false;
  it.recompTick = m.tick;
  const v = m.voo;
  // (chute deles no ar: a bola vai para o meu gol a 25 m/s — "atrás da bola" seria a linha do gol)
  if (!R || (m.parada && !m.parada.rolou) || B.refTick < 0 || (v && m.posse == null && v.time !== j.time && !passeNoAr(v))) { it.recomp = false; return null; }
  const k = j.vagaIdx;
  const frente = vaga.grupo !== 'def' && vaga.sem.x >= 0;
  const bx = v && v.time != null && v.time !== j.time && passeNoAr(v) && m.posse == null && m.naMao == null ? v.alvo.x : m.bola.p.x;
  const ub = bx * lado, u = j.x * lado;
  const uRef = B.ref[2 * k] * lado;
  // (atrás da bola, mas o meio não entra na área: com a bola na linha de fundo, ele fica na entrada dela)
  const piso = vaga.grupo === 'def' ? TATICA.linhaPiso : Math.min(uRef, (TATICA.meioAtras?.[3] ?? 0) - CAMPO.meioX);
  const uAlvo = frente ? uRef : Math.max(piso, Math.min(uRef, ub - R.atras));
  const atraso = u - uAlvo;
  // a bola passou por ele: só na transição (até `janela` s depois da perda); no jogo organizado quem segue
  // a referência é o ponto calmo (ligar e desligar a cada passe deles era o anda-para-anda)
  const fase = faseDoTime(m, j.time);
  const naTransicao = fase.fase === 'sem' && m.tick - fase.desde < seg(R.janela);
  // (acabou pelo tempo: espera `pausa` s antes de começar outra — sem o liga/desliga a cada tick)
  // (a volta pela linha da bola espera `respiro` s depois de uma recomposição acabada: a bola que vai e volta
  // fazia o arranca-para-arranca — teste-movimento)
  if (it.recomp) {
    if (atraso < R.desliga) { it.recomp = false; it.recompFim = m.tick; }
    else if (m.tick - it.recompDesde > seg(R.max)) { it.recomp = false; it.recompBloq = m.tick + seg(R.pausa); }
  } else if (m.tick >= it.recompBloq && (atraso > (naTransicao ? R.liga : B.rapido ? (pessoa ? CORRIDA_P : IA_DEFESA.corrida).liga : R.ligaOrganizado)
    || (naTransicao && !frente && u > ub + R.ligaBola && uRef < ub && m.tick - it.recompFim > seg(R.respiro)))) {
    it.recomp = true; it.recompDesde = m.tick;
  }
  if (!it.recomp) return null;
  s.ramo = 'recompoe';
  const zRef = B.ref[2 * k + 1];
  _t.x = uAlvo * lado;
  _t.z = !frente && u > ub - R.atras ? j.z + (zRef - j.z) * R.lateral : zRef;
  // (o alvo fica pelo menos 2 m além na profundidade: o para() pressa chega com intensidade d/4 e, com o
  // alvo perto, o sprint virava trote antes de passar da bola)
  if (atraso > R.desliga) _t.x -= lado * 2;
  // voltando, ACOMPANHA o adversário da zona dele (o "recovery run" que acha o homem: a referência reivindicou um
  // adversário perto dela): o ponto vai `R.marca` para o lado do gol desse adversário — sem isso, quem voltava
  // passava pelo homem livre e o passe para ele saía sem disputa (contraprova I2: PPDA mais alto)
  const za = R.marca ? B.zonaAdv[k] : -1;
  if (za >= 0) {
    for (const o of m.jogadores) {
      if (o.id !== za) continue;
      const gx = -lado * CAMPO.meioX - o.x, gz = -o.z, g = MD.hypot(gx, gz) || 1;
      const ax = o.x + (gx / g) * IA_DEFESA.marcaDist, az = o.z + (gz / g) * IA_DEFESA.marcaDist;
      // (só se ele está no caminho de volta: do lado de lá do ponto não puxa para a frente)
      if ((ax - _t.x) * lado <= 2) { _t.x += (ax - _t.x) * R.marca; _t.z += (az - _t.z) * R.marca; }
      break;
    }
  }
  desviaCondutor(m, j, B, _t);
  // sprint só com urgência: a bola no meu campo (até `urgente` m além do meio) ou vindo para o meu gol a mais de
  // `vUrgente` m/s (o contra-ataque); a bola parada lá na frente, com a construção deles devagar, ele volta
  // correndo sem o sprint (Di Salvo 2009: o esforço máximo é raro e tem motivo)
  const vb = -(m.bola.v.x * lado);
  // (contra a pessoa, longe da bola — a mais de R.longe[0] m, fora da tela do celular — volta correndo a R.longe[1] de
  // intensidade e sem o sprint: a corrida vai para perto da jogada, o volume da transição não sobe)
  // (quem ficou à frente da bola — do lado do gol deles — só a mais de R.longe[2] m: ele volta a todo vapor até lá; com
  // R.longe[3], o MEIO que ficou à frente — nem a linha de defesa nem a frente — nunca: é o lance de que o dono reclama, o
  // meio que volta trotando depois da roubada; a velocidade de recuo do meio no teste-transicao --humano)
  // (só na TRANSIÇÃO — os `janela` s depois da perda, o volume que o V7 mede: no jogo organizado quem está longe do lugar
  // volta como antes, com o sprint da urgência — o ala da linha de defesa a 27 m da vaga trotava 6 s até ela; teste-taticas)
  const longe = R.longe != null && naTransicao && !(R.longe[3] && u >= ub && !frente && vaga.grupo !== 'def')
    && MD.hypot(m.bola.p.x - j.x, m.bola.p.z - j.z) > (u < ub ? R.longe[0] : R.longe[2] ?? R.longe[0]);
  const correr = !frente && !longe && atraso > R.corre && (ub < R.urgente || vb > R.vUrgente);
  const e = rumoPressa(m, j, { ...irPara(m, j, _t.x, _t.z, longe ? R.longe[1] : 1, correr, extra, 'pressa'), botoes: extra | (correr ? BOTAO.CORRER : 0) });
  return R.arco ? viradaEmArco(m, j, e, R.arco, extra) : e;
}

/**
 * Virada em ARCO de quem recompõe (D3, contra a pessoa; IA_PESSOA.recomp.arco): com o pedido a mais de arco[0] rad do
 * movimento e o corpo a mais de arco[1] m/s, pede o rumo a arco[2] rad do movimento, pelo lado do pedido (pedido quase atrás
 * — a menos de 0,2 rad de 180° —: pelo lado do meu gol), com o CORRER: o jogador.js passoCorpo vira na curva pela aceleração
 * lateral, sem a inversão (acima de JOGADOR.angInversao ele freia na linha até parar e só então vira). O rumo filtrado do
 * rumoPressa segue do arco (sem o salto de volta). Muda e devolve e.
 */
function viradaEmArco(m, j, e, A, extra) {
  const v = MD.hypot(j.vx, j.vz), l = MD.hypot(e.x, e.z);
  if (v <= A[1] || l < 1e-6) return e;
  const hv = MD.atan2(j.vz, j.vx), ap = MD.atan2(e.z, e.x), dA = difAng(hv, ap);
  if (Math.abs(dA) <= A[0]) return e;
  let lado = Math.sign(dA);
  if (Math.abs(dA) > Math.PI - 0.2) {
    // quase atrás: pelo lado do meu gol (o do meio do campo, com o gol à frente da curva)
    const gx = -m.ataca[j.time] * CAMPO.meioX - j.x, gz = -j.z;
    lado = (MD.cos(hv) * gz - MD.sin(hv) * gx) >= 0 ? 1 : -1;
  }
  // (com o CORRER: a ~5 m/s e a arco[2] rad o passoCorpo segura a velocidade — sem ele, só a velocidade da corrida, acima
  // de cos(arco) × vCorrida ele freia na linha e a virada volta a passar abaixo dos 4 m/s)
  const a = hv + lado * A[2];
  e.x = MD.cos(a) * l; e.z = MD.sin(a) * l;
  e.botoes = extra | BOTAO.CORRER;
  const it = estadoT(j);
  it.qdir = a; it.qTick = m.tick;
  return e;
}

/**
 * Ponto de quem pressiona (conter, apertar, contrapressão), com um filtro curto (TATICA.suave.tauPressa
 * s): o ponto anda com cada toque do condutor e, sem o filtro do modo calma, o tronco ia e voltava
 * a cada drible de lado. Com `lead` s (> 0), mira à frente pela velocidade do ponto filtrado (filtro
 * de tauVelPressa s): tira o atraso do filtro e do controle proporcional do modo pressa — quem contém
 * recua no ritmo do condutor, sem deixar ele chegar. Reinicia quando o papel muda.
 */
function alvoPressa(m, j, out, lead = 0) {
  const it = estadoT(j), S = TATICA.suave;
  // (trocando de papel, o filtro só recomeça com o ponto novo longe — IA_DEFESA.saltoPressa m: a troca contém ↔ aperta
  // apagava o avanço pela velocidade por 0,3–0,5 s)
  if (it.pTick !== m.tick - 1 || (it.pRamo !== j.ia.ramo && MD.hypot(out.x - it.px, out.z - it.pz) > IA_DEFESA.saltoPressa)) { it.px = out.x; it.pz = out.z; it.pvx = 0; it.pvz = 0; }
  else {
    const a = Math.min(1, DT / S.tauPressa), c = Math.min(1, DT / S.tauVelPressa);
    const nx = it.px + (out.x - it.px) * a, nz = it.pz + (out.z - it.pz) * a;
    it.pvx += ((nx - it.px) / DT - it.pvx) * c; it.pvz += ((nz - it.pz) / DT - it.pvz) * c;
    it.px = nx; it.pz = nz;
  }
  it.pTick = m.tick; it.pRamo = j.ia.ramo;
  out.x = it.px + it.pvx * lead; out.z = it.pz + it.pvz * lead;
  return out;
}

/**
 * Rumo do analógico de quem pressiona (bola livre, aperto, contenção) girando no máximo
 * IA_DEFESA.giroPressa[0] rad/s; virada de mais de giro[1] rad vai de uma vez (o para() freia antes).
 * O ponto de interceptação da bola que quica e o condutor que dribla mexiam o rumo para lá e para
 * cá e o tronco ia junto (teste-movimento: tremor perto da bola).
 */
function rumoPressa(m, j, e) {
  const it = estadoT(j), l = MD.hypot(e.x, e.z), G = IA_DEFESA.giroPressa;
  if (l < 1e-6) { it.qTick = -9; return e; }
  const a = MD.atan2(e.z, e.x);
  if (it.qTick !== m.tick - 1) it.qdir = a;
  else {
    const d = difAng(it.qdir, a), w = G[0] * DT;
    it.qdir = Math.abs(d) > G[1] ? a : it.qdir + Math.max(-w, Math.min(w, d));
  }
  it.qTick = m.tick;
  e.x = MD.cos(it.qdir) * l; e.z = MD.sin(it.qdir) * l;
  return e;
}

/**
 * Olhar da IA sem a bola na partida (sim.js, passo 2; só com m.times — o treino segue com o olhar do
 * sim.js). O mesmo desvio do tronco para a bola pela velocidade (desvio = sim.js desvioOlhaBola), mas:
 *  - a velocidade passa por um filtro de TATICA.olhar.tauVel s: o limite do desvio muda depressa entre
 *    ~1,2 e 1,8 m/s e cada variação da passada balançava o tronco;
 *  - com um passe ou chute no ar, olha para o ponto de chegada (m.voo.alvo), e não para a bola que
 *    passa: ~60% dos tremores do tronco eram até 0,7 s depois de um passe (o olhar varria junto com a
 *    bola e voltava no passe seguinte);
 *  - o desvio do olhar anda no máximo TATICA.olhar.giro rad/s (abaixo do 1,5 rad/s do tremor), e nunca
 *    passa do limite da velocidade (correndo, o tronco vai com o caminho).
 * Começa do tronco de agora (sem salto quando o jogador volta para a IA). Devolve o mv com o rumoAlvo
 * desviado.
 */
export function olhaBolaPartida(m, j, mv, desvio) {
  const it = estadoT(j), O = TATICA.olhar;
  const v0 = Math.max(mv.vel, MD.hypot(j.vx, j.vz));
  const novo = it.oTick !== m.tick - 1;
  if (novo) it.ov = v0;
  else it.ov += (v0 - it.ov) * Math.min(1, DT / O.tauVel);
  it.oTick = m.tick;
  const lim = desvio(it.ov);
  const v = m.voo;
  const px = v && m.posse == null && m.naMao == null && v.alvo ? v.alvo.x : m.bola.p.x;
  const pz = v && m.posse == null && m.naMao == null && v.alvo ? v.alvo.z : m.bola.p.z;
  let d = difAng(mv.rumoAlvo, MD.atan2(pz - j.z, px - j.x));
  // bola quase atrás: mantém o lado escolhido (sem o tronco cruzar de um lado para o outro)
  if (Math.abs(d) > 2.6 && j.ladoOlha) d = j.ladoOlha * Math.abs(d);
  j.ladoOlha = d >= 0 ? 1 : -1;
  // o olhar é uma direção ABSOLUTA (it.oAng) que gira no máximo `giro` até o alvo (o caminho + o desvio
  // permitido) e fica a no máximo `lim` do caminho; relativa ao caminho, ela realimentava o próprio
  // tronco parado (o caminho de quem está parado é o tronco) e balançava
  const alvo = mv.rumoAlvo + Math.max(-lim, Math.min(lim, d));
  if (novo) it.oAng = j.rumo;
  const w = O.giro * DT;
  let a = it.oAng + Math.max(-w, Math.min(w, difAng(it.oAng, alvo)));
  const off = difAng(mv.rumoAlvo, a);
  if (off > lim) a = mv.rumoAlvo + lim; else if (off < -lim) a = mv.rumoAlvo - lim;
  it.oAng = a;
  return { ...mv, rumoAlvo: mv.rumoAlvo + difAng(mv.rumoAlvo, a) };
}

/** Estado da IA tática do jogador (criado uma vez e reaproveitado). */
// D5: os ramos de quem marca (o ponto calmo de perto da bola fica o de antes) e a espera da volta de antes
const MARCA_PERTO = new Set(['linha', 'zona', 'fechaLinha', 'cobre', 'marca']);
const VOLTA_ANTES = { folga: 0, quieto: false };

function estadoT(j) {
  return j.iaT ??= { vagaAnt: j.vagaId, reposAte: -1, seguraAte: -1, rap: false, calmoAte: -1, oTick: -9, ov: 0, oAng: 0, sTick: -9, sRamo: '', fx: 0, fz: 0, vx: 0, vz: 0, vf: 0, quieto: false, lento: false, tParado: 0, dir: 0, dTick: -9, qdir: 0, qTick: -9, pTick: -9, pRamo: '', px: 0, pz: 0, pvx: 0, pvz: 0, recomp: false, recompDesde: -99999, recompBloq: -1, recompFim: -99999, recompTick: -9, acomp: null, corte: null };
}

/**
 * Ponto entre o foco (a bola; na contenção, o corpo do condutor: a distância real é até ele) e o meu
 * gol a `dist` m, mirando à frente pela velocidade (filtrada) do condutor.
 */
function pontoPressao(m, B, meuGol, dist, out, antecipa = IA.antecipaPressao, peloCorpo = false) {
  let fx = B.foco.x, fz = B.foco.z;
  if (peloCorpo && B.cond >= 0) for (const o of m.jogadores) if (o.id === B.cond) { fx = o.x; fz = o.z; break; }
  const gx = meuGol - fx, gz = -fz, g = MD.hypot(gx, gz) || 1;
  let ax = B.cvx * antecipa, az = B.cvz * antecipa;
  const l = MD.hypot(ax, az);
  if (l > IA.antecipaMax) { ax *= IA.antecipaMax / l; az *= IA.antecipaMax / l; }
  out.x = fx + (gx / g) * dist + ax;
  out.z = fz + (gz / g) * dist + az;
  return out;
}

/** Bola solta do pé de quem conduz (entre toques) e EU mais perto dela que ele: ataca a bola (como o ia.js). */
function atacaBola(m, j, s) {
  const b = m.bola.p;
  let d0 = null;
  if (m.posse != null) for (const o of m.jogadores) if (o.id === m.posse) { d0 = o; break; }
  if (d0 && d0.time !== j.time && pressionavel(m, d0)) {
    const dc = MD.hypot(b.x - d0.x, b.z - d0.z), dj = MD.hypot(b.x - j.x, b.z - j.z);
    s.ataca = s.ataca ? dj < dc + 0.3 : dc > ACOES.boteIA.bolaSolta && dj < dc - 0.2;
  } else s.ataca = false;
  return s.ataca;
}

// o clássico (item 121; config.js CLASSICO): o bote fisicamente mais forte — quem aperta corre (CORRER) até mais perto do ponto do
// aperto (IA_DEFESA.apertoArranca − arrancaMenos, nunca abaixo do da pressão Alta) e chega ao condutor mais rápido; a régua do
// árbitro é a mesma (faltas.js porVel, fatorForca: o MESMO contato dá a mesma chance; o contato é que fica mais forte). Juntado
// uma vez na carga, por contexto: os dois times da IA × IA (arrancaMenos) e, no jogo com uma pessoa, só o time da IA contra ela
// (arrancaMenosPessoa) — os companheiros dela chegam mais fortes pelo defesa.js semAtropelar (CLASSICO.chegaMais): com o arranque
// neles a IA chutava 20–30% menos contra a pessoa (PESQUISA-CLASSICO.md §9.2). Sem m.classico, o IA_DEFESA.apertoArranca
const PISO_ARRANCA = IA_DEFESA.apertoArranca[IA_DEFESA.apertoArranca.length - 1];
const ARRANCA_C = IA_DEFESA.apertoArranca.map(a => Math.max(Math.min(a, PISO_ARRANCA), a - CLASSICO.arrancaMenos));
const ARRANCA_CP = IA_DEFESA.apertoArranca.map(a => Math.max(Math.min(a, PISO_ARRANCA), a - CLASSICO.arrancaMenosPessoa));
/**
 * A distância do ponto do aperto além da qual quem aperta corre (CORRER), pelo time t e o nível de pressão p (o clássico:
 * ARRANCA_C na IA × IA; ARRANCA_CP no time da IA contra a pessoa; o time da pessoa e o online, o de sempre).
 */
export function arrancaDoAperto(m, t, p) {
  if (!m.classico) return IA_DEFESA.apertoArranca[p];
  if (!classicoComPessoa(m)) return ARRANCA_C[p];
  return timeDaPessoa(m, t) || m.humanos.includes(t) ? IA_DEFESA.apertoArranca[p] : ARRANCA_CP[p];
}

/** O jogador j está atrás do condutor adversário do bloco (a chegada 'tras' do faltas.js, pela direção do condutor)? */
function atrasDoCondutor(m, j, B) {
  if (B.cond < 0) return false;
  for (const o of m.jogadores) if (o.id === B.cond) return chegada(j, o) === 'tras';
  return false;
}

/** Aperta o condutor (1,5 m, e o boteIA tenta tirar). `lado2` = 2º a apertar (fecha por dentro). */
function apertar(m, j, s, B, meuGol, extra, ramo, lado2 = 0) {
  const b = m.bola.p;
  if (atacaBola(m, j, s)) { s.ramo = 'ataca'; return { ...irPara(m, j, b.x, b.z, 1, true, extra, 'pressa'), botoes: extra | BOTAO.CORRER }; }
  s.ramo = ramo;
  if (ramo === 'contra') pontoPressao(m, B, meuGol, IA_DEFESA.contrapressao.dist, _t, IA_DEFESA.antecipaContem);
  // (condutor lento: o 1º mira lento.aperto m da bola — com aperto[p] = 1,5 m e o "chegou" do para() ele parava fora do
  // alcance do bote, 0,65 m; a 0,2 m a colisão dos corpos o deixa a ~0,6 m do condutor e a 0,26–0,4 m da bola)
  else pontoPressao(m, B, meuGol, B.lento && !lado2 ? IA_DEFESA.lento.aperto : IA_DEFESA.aperto[m.times[j.time].tatica.pressao], _t);
  if (lado2) {
    // o 2º fecha o lado de dentro (para o meio do campo), sem disputar o mesmo ponto com o 1º
    const gx = _t.x - B.foco.x, gz = _t.z - B.foco.z, g = MD.hypot(gx, gz) || 1;
    const sz = B.foco.z > 0 ? -1 : 1;
    let nx = -gz / g, nz = gx / g;
    if (nz * sz < 0) { nx = -nx; nz = -nz; }
    _t.x += nx * IA_DEFESA.apertoLado; _t.z += nz * IA_DEFESA.apertoLado;
  }
  // arranca (CORRER) de longe; na pressão Alta, já de perto (fecha o condutor que trota)
  const d = MD.hypot(_t.x - j.x, _t.z - j.z);
  alvoPressa(m, j, _t);
  // (o clássico, item 121: o arranque mais perto só no aperto de FRENTE — o 1º e o 2º homem chegando ao condutor pela frente ou de
  // lado; na contrapressão e com ele atrás do condutor, o de sempre: chegando por trás em disparada, o contato vira carga e bote
  // temerários — Regra 12.1, amarelo — e os amarelos dobravam)
  const p = m.times[j.time].tatica.pressao;
  const arr = ramo === 'contra' || (m.classico && atrasDoCondutor(m, j, B)) ? IA_DEFESA.apertoArranca[p] : arrancaDoAperto(m, j.time, p);
  return rumoPressa(m, j, irPara(m, j, _t.x, _t.z, 1, d > arr, extra, 'pressa'));
}

/** Contém: entre a bola e o meu gol a `c` m, de frente para o condutor (sem bote). */
function conter(m, j, s, B, meuGol, c, extra) {
  const b = m.bola.p;
  if (atacaBola(m, j, s)) { s.ramo = 'ataca'; return { ...irPara(m, j, b.x, b.z, 1, true, extra, 'pressa'), botoes: extra | BOTAO.CORRER }; }
  s.ramo = 'contem';
  pontoPressao(m, B, meuGol, c, _t, IA_DEFESA.antecipaContem, true);
  const d = MD.hypot(_t.x - j.x, _t.z - j.z);
  alvoPressa(m, j, _t, IA_DEFESA.contemLead);
  return rumoPressa(m, j, irPara(m, j, _t.x, _t.z, 1, d > IA.pressaoArranca, extra, 'pressa'));
}

/** 2º homem: cobertura atrás do 1º, do lado do gol e por dentro (na diagonal). */
function cobrir(m, j, s, B, meuGol, extra) {
  s.ramo = 'cobre';
  const fx = B.foco.x, fz = B.foco.z;
  const gx = meuGol - fx, gz = -fz, g = MD.hypot(gx, gz) || 1;
  const ux = gx / g, uz = gz / g;
  // perpendicular para o meio do campo
  let nx = -uz, nz = ux;
  const sz = fz > 0 ? -1 : 1;
  if (nz * sz < 0) { nx = -nx; nz = -nz; }
  // (D4: o 2º companheiro da pessoa contra a IA cobre mais perto — IA_PESSOA.companheiros.cobertura)
  const d = B.compPessoa ? IA_PESSOA.companheiros.cobertura : IA_DEFESA.cobertura, l = IA_DEFESA.coberturaLado;
  let cx = fx + ux * d + nx * l;
  // quem cobre da linha de defesa cobre de lado, na altura da linha (no máximo coberturaFundo m atrás da
  // referência dele): 8,5 m para trás do 1º homem, ele quebrava a linha de 4 no meu terço (teste-forma:
  // espalhamento 7,3 m no t1; Metrica 3,5)
  const lado = m.ataca[j.time];
  if (FORMACOES[m.times[j.time].formacao].vagas[j.vagaIdx].grupo === 'def' && B.refTick >= 0) {
    const piso = B.ref[2 * j.vagaIdx] * lado - IA_DEFESA.coberturaFundo;
    if (cx * lado < piso) cx = piso * lado;
  }
  alvoCalmo(m, j, cx, fz + uz * d + nz * l, _t, lado);
  return irPara(m, j, _t.x, _t.z, _t.mag, _t.correr, extra, _t.modo);
}

// ------------------------------------------------------------------- com a bola (sem a Parte 3)

/**
 * Apoio sem a Parte 3 (apoioTatico devolveu null): a referência tática com a bola (posicaoTatica
 * 'com', misturada com a 'sem' logo depois da retomada).
 */
function referenciaComBola(m, j, f) {
  const s = estadoIA(m, j);
  const B = blocoDoTime(m, j.time);
  const extra = extraAcao(m, j);
  s.ramo = 'apoio';
  const k = j.vagaIdx;
  alvoCalmo(m, j, B.ref[2 * k], B.ref[2 * k + 1], _t);
  return irPara(m, j, _t.x, _t.z, _t.mag, _t.correr, extra, _t.modo);
}

// ------------------------------------------------------------------------- goleiro com a bola no pé (partida)

/**
 * Entrada do goleiro que joga com o pé (sim.js: a bola no pé dele, ou indo à bola que ele não pode pegar com a mão —
 * recuo, a bola que ele soltou, fora da área; pedido do dono, 11/10: "não pode recuo"). Sem a bola: vai ao ponto de
 * interceptação, correndo. Com ela: espera GOLEIRO.pe.espera s (domina e levanta a cabeça) e passa curto para o
 * companheiro de linha a dMin–dMax m com a linha de passe mais livre (riscoLinha; nunca para trás); sem ninguém livre,
 * ou com um adversário a menos de GOLEIRO.pe.pressao m, chutão para a frente, para o lado dele. Nunca conduz.
 */
export function entradaGoleiroPe(m, g) {
  const s = estadoIA(m, g);
  if (m.posse !== g.id) {
    s.ramo = 'golPe';
    const p = pontoInterceptacao(m, g);
    return { ...para(g, p.x, p.z, 1, true, 0, 'pressa'), botoes: BOTAO.CORRER };
  }
  const P = GOLEIRO.pe, lado = m.ataca[g.time];
  s.ramo = 'golPeBola';
  if (s.golPeTick !== m.tick - 1) { s.golPeDesde = m.tick; s.golPeX = lado; s.golPeZ = 0; }
  s.golPeTick = m.tick;
  // a ação já decidida: segura o botão pelo tempo da força, o analógico na direção escolhida (a mira do passe)
  if (g.iaAcao || g.pedido || g.carga) {
    const bot = g.iaAcao && m.tick < g.iaAcao.ate ? g.iaAcao.bot : 0;
    return { x: s.golPeX * 0.25, z: s.golPeZ * 0.25, botoes: bot };
  }
  let dAdv = Infinity;
  for (const o of m.jogadores) if (o.time !== g.time && o.papel !== 'parado') dAdv = Math.min(dAdv, MD.hypot(o.x - g.x, o.z - g.z));
  if ((m.tick - s.golPeDesde) * DT < P.espera && dAdv >= P.pressao) return { x: 0, z: 0, botoes: 0 };
  let mel = null, ms = Infinity;
  if (dAdv >= P.pressao) {
    for (const o of m.jogadores) {
      if (o.time !== g.time || o === g || o.posicao === 'GOL' || o.papel === 'parado' || o.carrinho) continue;
      const ox = o.x - g.x, oz = o.z - g.z, d = MD.hypot(ox, oz), u = ox * lado;
      if (d < P.dMin || d > P.dMax || u < -2) continue;
      const sc = 20 * riscoLinha(m, g, g.x, g.z, o.x, o.z, 12) + 0.3 * Math.abs(d - 14) - 0.1 * Math.max(-10, Math.min(15, u));
      if (sc < ms || (sc === ms && o.id < mel.id)) { ms = sc; mel = o; }
    }
  }
  if (mel && ms < 12) {
    const dx = mel.x - g.x, dz = mel.z - g.z, l = MD.hypot(dx, dz) || 1;
    s.golPeX = dx / l; s.golPeZ = dz / l;
    acaoIA(m, g, 'passe', P.forcaPasse);
  } else {
    // chutão: para a frente e para o lado dele (longe do meio, onde o rebote vira chance deles)
    const dz = g.z >= 0 ? 0.45 : -0.45, l = MD.hypot(1, dz);
    s.golPeX = lado / l; s.golPeZ = dz / l;
    acaoIA(m, g, 'lancamento', P.forcaChutao);
  }
  return { x: s.golPeX * 0.25, z: s.golPeZ * 0.25, botoes: g.iaAcao ? g.iaAcao.bot : 0 };
}
