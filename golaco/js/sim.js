// Mundo da simulação: estado completo + passo fixo. Sem three.js nem DOM.
// O mundo é um objeto simples (copiável); a mesma semente e as mesmas entradas geram a
// mesma partida bit a bit (ver hashMundo).

import { profundidadeVeu } from './rede-forma.js';
import { PASSO, ENTRADA, BOTAO, CONDUCAO, JOGADOR, TREINO, CAMPO, BOLA, GOLEIRO, IA, AEREO, CABECEIO, TROCA_AEREA, DEFESA_HUMANO, FALTAS, RECEPCAO, BLOQUEIO, G } from './config.js';
import { criarRng, entre, uniforme, normal } from './rng.js';
import { criarBola, passoBola, chutarRasteiro, copiarBola } from './bola.js';
import { criarJogador, passoCorpo, passoPassada, passoPeDesenhado, faseLocal } from './jogador.js';
import { alturaQuadril, pose, poseMergulho, NJ, J as JUNTA, RAIO_CABECA, solidosCorpo, corpoNoPonto, SEGMENTOS } from './anim.js';
// cabeceio na bola rolando (entrega de 12/10): o pulo desenhado e a intenção (cabeceio.js)
import { alcanceCabeceio, planejarPulo, sairDoChao, passoCorpoNoAr, pesNoAr, intencaoCabeceio, subidaPara, preparoPulo, puloAtivo } from './cabeceio.js';
import { clamp, difAng, quantizar, lerp } from './mat.js';
import {
  criarCond, controlarComBola, movimentoComBola, movimentoBase, movimentoRecepcao, tentarDominio, verificarPerda,
  executarToque, saidaParaToque, atualizarGesto, peLivre, noAlcance, preverBola,
} from './conducao.js';
import { MD } from './matdet.js';
import { atualizarBotoesAcao, processarPedido, executarAcao, bolaAltaPassando, executarCabeceio, ataca, assumirControle, alvoReposicao, arremessoGoleiro, direcaoPedida } from './acoes.js';
import { iniciarReposicao, reposicaoAtiva, bolaReposicao, chutaDaMao } from './reposicao.js';
import { lerChute, aplicarDefesa, movimentoGoleiro, bolaNaMao, soltarDaMao, linhaDoGol, mergulhoAtivo, passoMergulho, fixarMergulho, pesMergulho, maoNaBola, abafar, goleiroSaiNoAlto, atualizarBaseGoleiro } from './goleiro.js';
import { entradaIA } from './ia.js';
import { ACOES, DIFICULDADE, CLASSICO } from './config.js';
import { nivelContra, timeDaPessoa } from './tatica.js';
// Etapa 3 (partida 11×11): tudo isto só liga com m.times — o treino continua bit a bit igual
// (tools/hash-igual.mjs). Exceção: os botões de defesa do humano (defesa.js), que só agem com
// CONTER/DIVIDIDA/PRESSÃO apertados (nenhum roteiro do treino aperta).
import { entradaIATatica, olhaBolaPartida, entradaGoleiroPe, cortandoPasse } from './ia-tatica.js';
import { trocaAerea, alvoAereo, escolhaManual } from './troca.js';
import { entradaConter, dividida, pedidoPressao, rumoConter, chanceDividida, pressaoPedida, semAtropelar, chamadoRecente, boteContidoDoChamado, encerrarPressao, entradaPressaoPropria, carrinho, contatosCarrinho, fimDoDeslize, contatosHomemCarrinho, carrinhoIA, iaDaCarrinho, pertoDoCarrinhoIA, corpoNaBolaMorta, esquivaCarrinho } from './defesa.js';
// o carrinho (item 34; carrinho.js): o corpo pelo quadro do plano, como o mergulho do goleiro
import { passoCarrinho, fixarCarrinho, pesCarrinho, segSeg } from './carrinho.js';
import { misturarTimes } from './escalacao.js';
import { misturarPartida, paredeParada, ladoPenaltiHumano } from './partida.js';
import { planejarRecepcao } from './recepcao.js';
import { faltaNoBote, faltaTatica, faltaNaCarga, registrarFalta, chegada, guardarChoque, BOTE_EVITADO, BOTE_SEM_GANHAR, faltaNoAlto, faltaNoEscanteio } from './faltas.js';
// Regras da mão do goleiro e o goleiro jogando com o pé (pedido do dono, 11/10; só na partida)
import { maoPermitida, motivoSemMao, registrarToque, estadoMao, paredeAreaMao, naPropriaArea, goleiroNoPe } from './regras-goleiro.js';
import { lateralSegurando, segurarLateral } from './lateral.js';
import { notaAerea, colisaoBarreira, bolaParadaAtiva } from './bolas-paradas.js';
import { naCorrida, correndo, saidaCorrida, contatoCorrida } from './corrida.js';

const BOTOES_DEFESA = BOTAO.CONTER | BOTAO.DIVIDIDA | BOTAO.PRESSAO;
/** Parada da partida ainda não cobrada: só o cobrador toca a bola. */
const naParada = m => m.parada && !m.parada.rolou;

/**
 * Cria o mundo. opcoes:
 *   semente      inteiro
 *   jogadores    [{id, x, z, rumo, attr, time, papel}]  papel: 'humano' | 'marcador' | 'parado'
 *   bola         {x, z} (posição inicial); posse: id do jogador com a bola
 */
export function criarMundo(opcoes = {}) {
  const semente = opcoes.semente ?? 1;
  const m = {
    tick: 0,
    semente,
    rng: criarRng(semente),
    bola: criarBola(opcoes.bola?.x ?? 0.4, opcoes.bola?.z ?? 0),
    jogadores: [],
    posse: opcoes.posse ?? null,
    eventos: [],
    log: opcoes.log ? [] : null,
    stats: { perdas: 0, roubadas: 0, passes: 0, chutes: 0, defesas: 0, gols: 0 },
    ataca: opcoes.ataca ?? { 0: 1, 1: -1 },
    controlado: {},
    humanos: [],
    placar: { 0: 0, 1: 0 },
    voo: null,
    naMao: null,
    proximaTroca: {},
    botoesTimeAgora: {},       // botões do humano de cada time neste passo e no anterior
    botoesTimeAnt: {},
  };
  for (const d of opcoes.jogadores ?? [{ id: 0, x: 0, z: 0, rumo: 0 }]) {
    const j = criarJogador(d.id, d.x, d.z, d.rumo ?? 0, d.attr ?? {}, d.time ?? 0);
    j.papel = d.papel ?? 'humano';
    j.posicao = d.posicao ?? 'MEI';
    if (d.vaga) j.vaga = { x: d.vaga.x, z: d.vaga.z };
    j.cond = criarCond();
    m.jogadores.push(j);
    if (j.papel === 'humano' && m.controlado[j.time] == null) {
      m.controlado[j.time] = j.id;
      if (!m.humanos.includes(j.time)) m.humanos.push(j.time);
    }
  }
  if (opcoes.controlado) Object.assign(m.controlado, opcoes.controlado);
  return m;
}

/** Desliga a recepção assistida de j neste passo (devolve null). */
function semRecepcao(j) {
  if (j.recep) j.recep.ativo = false;
  return null;
}

/** O jogador j é o controlado pelo humano do time dele? */
export function ehControlado(m, j) {
  return m.humanos.includes(j.time) && m.controlado[j.time] === j.id;
}

export function jogadorPorId(m, id) {
  for (const j of m.jogadores) if (j.id === id) return j;
  return null;
}

/** Aplica a entrada (analógico já em coordenadas do mundo, |v| ≤ 1). */
export function aplicarEntrada(j, e, tick) {
  const q = ENTRADA.quant;
  let x = quantizar(e?.x ?? 0, q), z = quantizar(e?.z ?? 0, q);
  let mag = MD.hypot(x, z);
  if (mag > 1) { x /= mag; z /= mag; mag = 1; }
  // um limiar só para andar e para virar: abaixo dele o pedido é zero
  if (mag <= ENTRADA.magDirecao) { x = 0; z = 0; mag = 0; }
  j.botoesAnt = j.botoes;
  j.botoes = (e?.botoes ?? 0) | 0;
  if (mag > 0) {
    const r = MD.atan2(z, x);
    const d = difAng(j.intRumo, r);
    if (j.imag > 0 && Math.abs(d) < 0.12) {
      // giro contínuo do analógico: mede a velocidade angular pedida
      const w = d / PASSO;
      j.intW += (w - j.intW) * Math.min(1, PASSO / 0.12);
    } else {
      j.intW = 0; // salto (tecla, flick): não extrapola
      // o analógico pulou neste tick (o toque marcado para agora espera o fim do gesto: conducao.js)
      if (j.imag > 0 && Math.abs(d) > CONDUCAO.saltoGesto) j.saltoTick = tick;
    }
    j.intRumo = r;
    j.ix = x / mag; j.iz = z / mag;
    // a mira das ações (C6, contrato "Mira pela tela"): a direção do analógico NA TELA levada ao gramado pela câmera do
    // quadro (a página manda e.mx/e.mz, quantizados como x/z); sem ela (IA, demo, a entrada que a defesa e a recepção
    // montam, os testes de Node) a mesma do analógico. A corrida e a condução seguem com ix/iz
    if (e.mx != null) {
      const mx = quantizar(e.mx, q), mz = quantizar(e.mz ?? 0, q), mm = MD.hypot(mx, mz);
      if (mm > 1e-9) { j.imx = mx / mm; j.imz = mz / mm; } else { j.imx = j.ix; j.imz = j.iz; }
    } else { j.imx = j.ix; j.imz = j.iz; }
  } else {
    j.intW *= MD.exp(-PASSO / 0.1);
  }
  // leitura nova do analógico neste passo? (`repete`: a MESMA leitura do passo anterior — main.js: a 30 qps os 2 passos
  // do quadro usam a leitura do 1º). O toque que espera o fim de um gesto espera a próxima leitura NOVA (conducao.js)
  if (!e?.repete) j.leituraTick = tick;
  j.imag = mag;
  // pedalada: dois toques no modificador
  const sub = (j.botoes & BOTAO.MOD) && !(j.botoesAnt & BOTAO.MOD);
  if (sub) {
    if (j.ultMod != null && (tick - j.ultMod) * PASSO < CONDUCAO.pedaladaToqueDuplo) {
      j.pedidoPedalada = true;
      j.ultMod = null;
    } else j.ultMod = tick;
  }
}

function moverMarcador(m, j) {
  // marcador de treino: vai na bola; encostado no condutor, contorna pelo lado da bola
  const b = m.bola;
  const dono = m.posse != null ? jogadorPorId(m, m.posse) : null;
  let tx = b.p.x, tz = b.p.z, contorna = false;
  if (dono && dono !== j) {
    const dx = j.x - dono.x, dz = j.z - dono.z;
    const d = MD.hypot(dx, dz);
    if (d < 1.3) {
      // contorna: gira em volta do condutor na direção da bola
      const aM = MD.atan2(dz, dx);
      const aB = MD.atan2(b.p.z - dono.z, b.p.x - dono.x);
      const dif = difAng(aM, aB);
      if (Math.abs(dif) < TREINO.marcadorBote) {
        // a bola ficou do lado dele: vai nela (bote)
        tx = b.p.x; tz = b.p.z;
      } else {
        const a2 = aM + (dif >= 0 ? 1 : -1) * 0.9;
        tx = dono.x + MD.cos(a2) * 0.75;
        tz = dono.z + MD.sin(a2) * 0.75;
      }
      contorna = true;
    }
  }
  const dx = tx - j.x, dz = tz - j.z;
  const d = MD.hypot(dx, dz) || 1;
  // contornando, corre em volta do condutor (não anda devagar até o ponto)
  const vel = Math.min(TREINO.marcadorVel, contorna ? (j.contorno ?? TREINO.marcadorContorno) : 0.6 + d * 2.2);
  return { dx: dx / d, dz: dz / d, vel, rumoAlvo: MD.atan2(b.p.z - j.z, b.p.x - j.x) };
}

function colisaoCorpos(m) {
  const js = m.jogadores;
  const r2 = JOGADOR.raio * 2;
  for (let a = 0; a < js.length; a++) {
    for (let c = a + 1; c < js.length; c++) {
      const p = js[a], q = js[c];
      const dx = q.x - p.x, dz = q.z - p.z;
      const d = MD.hypot(dx, dz);
      if (d >= r2 || d < 1e-9) continue;
      // (item 80) quem pula a perna do carrinho (a esquiva) passa por cima de quem está no chão (o carrinho e a queda), no ar e
      // até `folga` s depois do pouso: sem trombada — empurrado para trás no ar, a perna dele não alcançava os pés que iam ao pouso
      // e o quadril desabava; pousando em cima do disco de quem está deitado, saía empurrado 0,24 m num tick
      if ((p.carrinho && esquivaSobre(q, m.tick)) || (q.carrinho && esquivaSobre(p, m.tick))) continue;
      const nx = dx / d, nz = dz / d;
      const fp = p.par.attr.forca, fq = q.par.attr.forca;
      const wp = fq / (fp + fq), wq = fp / (fp + fq); // quem é mais forte se mexe menos
      const pen = r2 - d;
      p.x -= nx * pen * wp; p.z -= nz * pen * wp;
      q.x += nx * pen * wq; q.z += nz * pen * wq;
      const rv = (q.vx - p.vx) * nx + (q.vz - p.vz) * nz;
      // (só na partida) a força com que cada um entrou no outro, antes da resposta (faltas.js forcaContato)
      if (rv < 0 && m.partida) guardarChoque(m, p, q, nx, nz);
      // Etapa 4 (só na partida): carga por trás no condutor (faltas.js; o árbitro decide nas regras). Com o carrinho num dos
      // dois, a falta é só a do carrinho (defesa.js contatosHomemCarrinho): nunca duas pelo mesmo lance
      if (rv < 0 && m.partida && m.posse != null && (p.id === m.posse || q.id === m.posse) && !m.faltaPendente && !p.carrinho && !q.carrinho) {
        const f = faltaNaCarga(m, p, q, -rv);
        if (f) registrarFalta(m, f);
      }
      if (rv < 0) {
        p.vx += nx * rv * wp; p.vz += nz * rv * wp;
        q.vx -= nx * rv * wq; q.vz -= nz * rv * wq;
      }
    }
  }
}

/**
 * Bloqueio com a perna (partida; config.js BLOQUEIO): logo depois do chute — ou do passe baixo perto da linha de fundo —
 * o defensor perto de quem bateu e de frente para ele estica a perna; a bola baixa que passa ao alcance dela (a reta do
 * passo, de (x0, z0) até onde a bola está) bate na perna com a chance sorteada uma vez por bola e defensor, e sai pela
 * física do contato (reflexão na canela atravessada no caminho). Devolve true se bloqueou.
 */
function bloqueioPerna(m, x0, z0) {
  const v = m.voo, b = m.bola, B = BLOQUEIO;
  if (!v || m.posse != null || m.naMao != null || naParada(m) || b.p.y > B.altoPasse) return false;
  const chute = v.tipo === 'chute' || v.tipo === 'colocado';
  const passe = v.tipo === 'passe' || v.tipo === 'cruzamento' || v.tipo === 'enfiada';
  // (também no passo do chute: o toque do defensor fica como o último — partida.js atualizarUltimoToque — e a bola desviada
  // pela linha de fundo é escanteio)
  const idade = m.tick - (v.tick0 ?? m.tick);
  if ((!chute && !passe) || idade < 0 || idade > B.ticks) return false;
  let st = m.bloq;
  if (!st || st.chave !== v.tickChave) {
    const k = v.de != null ? jogadorPorId(m, v.de) : null;
    st = m.bloq = { chave: v.tickChave, x: k ? k.x : x0, z: k ? k.z : z0, feitos: [] };
    // o passe só perto da linha de fundo que o defensor defende (o cruzamento rasteiro, o passe para trás da linha)
    if (passe && CAMPO.meioX - st.x * ataca(m, v.time) > B.fundo) st.feitos = null;
  }
  if (!st.feitos) return false;
  // a bola baixa (até `alto` m); o passe/cruzamento ainda perto do pé de quem cruzou (a até `pertoPasse` m), até `altoPasse`
  // m — o marcador que fecha o cruzamento bloqueia com a perna levantada, a coxa ou o quadril
  if (b.p.y > (passe && MD.hypot(b.p.x - st.x, b.p.z - st.z) < B.pertoPasse ? B.altoPasse : B.alto)) return false;
  const sx = b.p.x - x0, sz = b.p.z - z0, s2 = sx * sx + sz * sz;
  for (const j of m.jogadores) {
    if (j.time === v.time || j.posicao === 'GOL' || j.papel === 'parado' || j.papel === 'marcador') continue;
    // (no carrinho a perna é a DESENHADA: nada da perna esticada sorteada em volta da pelve deitada — carrinho.js)
    if (st.feitos.includes(j.id) || voando(j, m.tick) || j.carrinho) continue;
    // o ponto do caminho da bola mais perto dele: neste passo (ou no começo dele, se já passou); ainda à frente, espera
    const t = s2 > 1e-9 ? Math.max(0, ((j.x - x0) * sx + (j.z - z0) * sz) / s2) : 1;
    if (t > 1) continue;
    const cx = x0 + sx * t, cz = z0 + sz * t;
    const d = MD.hypot(cx - j.x, cz - j.z);
    if (d >= B.perna || d < RAIO_CORPO_BOLA) continue; // (no corpo: colisaoBolaCorpo)
    if (MD.hypot(j.x - st.x, j.z - st.z) > B.dist) continue;
    if (Math.abs(difAng(j.rumo, MD.atan2(st.z - j.z, st.x - j.x))) > B.frente) continue;
    st.feitos.push(j.id);
    const k = (d - RAIO_CORPO_BOLA) / (B.perna - RAIO_CORPO_BOLA);
    const des = j.par.attr.desarme ?? 70;
    const p = lerp(B.p[0], B.p[1], k) * (1 + B.kAttr * (des - 70) / 100);
    if (uniforme(m.rng) >= p) continue;
    // a perna atravessada no caminho: perto do corpo a bola bate de frente na canela (a normal volta contra ela); na
    // ponta do pé, de raspão (a normal vira para fora, do lado dele para o da bola: ela segue desviada). A normal vira psi
    // da frente (de psi[0] a psi[1] pelo alcance, ± psiVar) e sobe phi (a bola acima do eixo da canela)
    const vh = MD.hypot(b.v.x, b.v.z);
    if (vh < 1) continue;
    const ux = b.v.x / vh, uz = b.v.z / vh;
    let lx = cx - j.x, lz = cz - j.z;
    const ll = MD.hypot(lx, lz) || 1; lx /= ll; lz /= ll;
    const phi = lerp(B.phi[0], B.phi[1], uniforme(m.rng));
    const psi = clamp(lerp(B.psi[0], B.psi[1], k) + (2 * uniforme(m.rng) - 1) * B.psiVar, 0, 1.5);
    const ch = MD.cos(phi), cp = MD.cos(psi), sp = MD.sin(psi);
    const nx = (-ux * cp + lx * sp) * ch, nz = (-uz * cp + lz * sp) * ch, ny = MD.sin(phi);
    const vn = b.v.x * nx + b.v.y * ny + b.v.z * nz;
    if (vn >= 0) continue;
    b.p.x = cx; b.p.z = cz;
    b.v.x -= (1 + B.e) * vn * nx; b.v.y -= (1 + B.e) * vn * ny; b.v.z -= (1 + B.e) * vn * nz;
    b.w.x *= 0.3; b.w.y *= 0.3; b.w.z *= 0.3;
    if (b.v.y > 0.01) { b.rolando = false; if (b.p.y < BOLA.raio) b.p.y = BOLA.raio; }
    else if (b.rolando) { b.v.y = 0; b.w.x = b.v.z / BOLA.raio; b.w.z = -b.v.x / BOLA.raio; }
    // (28/10) subindo da canela: ninguém a domina (pé, peito, cabeça) enquanto ela sobe no 1º voo (bolaLivre)
    st.sobe = b.v.y > 0.01 ? m.tick : null;
    m.eventos.push({ tipo: 'bateuCorpo', id: j.id, bloqueio: true });
    registrarToque(m, j, 'corpo');
    m.desvio = m.tick;
    for (const o of m.jogadores) if (o.cond && o.cond.toque && o.cond.toque.tipo === 'aereo') o.cond.toque = null;
    return true;
  }
  return false;
}

/** Bola batendo nas pernas de quem não está conduzindo. */
const RAIO_CORPO_BOLA = 0.2 + 0.11; // m: o corpo (as pernas) + o raio da bola
function colisaoBolaCorpo(m) {
  const b = m.bola;
  if (b.p.y > 0.9) return;
  for (const j of m.jogadores) {
    if (j.id === m.posse) continue;
    if (naParada(m) && j.id !== m.parada.cobrador) continue; // partida: bola parada não bate em ninguém
    // quem acabou de bater na bola não a rebate no próprio corpo; o goleiro com a defesa já
    // decidida (sorteio da leitura) também não: o resultado é o da leitura
    if (m.ultimoToque && m.ultimoToque.id === j.id && m.tick - m.ultimoToque.tick < 10) continue;
    if (j.defesa && !j.defesa.fora && m.tick <= j.defesa.tick + 2) continue;
    // a perna do carrinho acabou de tocar a bola neste passo (defesa.js contatosCarrinho): o contato já foi resolvido
    if (j.carrinho && j.carrinho.bola === m.tick) continue;
    const dx = b.p.x - j.x, dz = b.p.z - j.z;
    const d = MD.hypot(dx, dz);
    const lim = RAIO_CORPO_BOLA;
    if (d >= lim || d < 1e-9) continue;
    const nx = dx / d, nz = dz / d;
    b.p.x = j.x + nx * lim; b.p.z = j.z + nz * lim;
    const vn = (b.v.x - j.vx) * nx + (b.v.z - j.vz) * nz;
    if (vn < 0) {
      b.v.x -= 1.35 * vn * nx; b.v.z -= 1.35 * vn * nz;
      if (b.rolando) { b.w.x = b.v.z / 0.11; b.w.z = -b.v.x / 0.11; }
      m.eventos.push({ tipo: 'bateuCorpo', id: j.id });
      registrarToque(m, j, 'corpo');
      m.desvio = m.tick; // o goleiro relê o chute desviado (goleiro.js lerChute)
      // a bola desviada não passa mais onde o domínio aéreo / cabeceio marcado esperava: o plano cai (o jogador ia
      // para o ponto antigo enquanto a bola fugia — contraprova M4: até 3 m em lançamento que bate no corpo)
      for (const o of m.jogadores) if (o.cond && o.cond.toque && o.cond.toque.tipo === 'aereo') o.cond.toque = null;
      const dono = m.posse != null ? jogadorPorId(m, m.posse) : null;
      if (dono) dono.cond.bolaDesviada = true;
    }
  }
}

/**
 * (partida, C3) O CORPO DESENHADO do goleiro fora de uma defesa desenhada viva (anim.js solidosCorpo: as cápsulas do
 * manequim, afuniladas e achatadas frente–trás como no render/jogador3d.js, a cabeça e o cabelo, na pose deste passo — em
 * pé, no mergulho ou no salto): vale para QUALQUER goleiro da partida sem a leitura viva — fora da área sem a mão
 * (goleiro.js lerChute `semMao`), com a leitura dizendo que a bola vai fora, o passe ou o cruzamento que passa por ele sem
 * leitura, o mergulho/salto depois do contato da defesa (`tick + 2`) — e na saída no cruzamento que falha (o sorteio, já no
 * pulo, ou a mão que não chega), com a bola ACIMA das pernas (0,9 m; abaixo é a colisaoBolaCorpo de todo jogador). O
 * caminho do passo (de (x0, y0, z0) até a bola de agora, em pedaços de até GOLEIRO.realista.bloqueio.amostra m e o ponto de
 * entrada refinado ao milímetro) que entra no corpo bate nele: a bola sai do ponto de entrada (na superfície) com a reflexão pela normal do sólido (relativa ao corpo,
 * a mesma restituição da colisaoBolaCorpo). Antes (revisão do C3): um cilindro fixo de 0,9 a 1,75 m no (j.x, j.z) — a
 * bola batia no ar acima da cabeça do goleiro agachado na base (até 32 cm do corpo) e entrava no peito inclinado sem
 * contato (até 15 cm); antes dele, nada: a bola atravessava o tronco (C1: um gol com ela 22,7 cm dentro do corpo).
 * O cabeceio marcado fica com a cabeça desenhada (cabecaNaBola); o domínio no peito/coxa marcado acontece quando a bola
 * encosta no corpo (o tick dele passa para o passo seguinte, a bola parada no ponto de entrada).
 */
const _poseGol = new Float32Array(NJ * 3), _cg = { nx: 0, ny: 0, nz: 0, prof: 0, q: 0 }, _mTick = { tick: 0, naMao: null };
let _solGol;
function colisaoCorpoGoleiro(m, x0, y0, z0) {
  const b = m.bola, R = GOLEIRO.realista.bloqueio, rb = BOLA.raio;
  if (y0 <= 0.9 && b.p.y <= 0.9) return;
  const sx = b.p.x - x0, sy = b.p.y - y0, sz = b.p.z - z0;
  const n = Math.max(1, Math.ceil(MD.hypot(sx, sy, sz) / R.amostra));
  for (const j of m.jogadores) {
    if (j.posicao !== 'GOL' || j.id === m.posse || m.naMao === j.id) continue;
    if (naParada(m) && j.id !== m.parada.cobrador) continue;
    if (m.ultimoToque && m.ultimoToque.id === j.id && m.tick - m.ultimoToque.tick < 10) continue;
    // a defesa desenhada (e o bloqueio dela: goleiro.js aplicarDefesa) decide a bola lida no gol — menos a saída no
    // cruzamento já sorteada para falhar (o corpo do pulo é este); depois dela, o corpo do mergulho/salto é o desenhado
    const d = j.defesa;
    if (d && !d.fora && m.tick <= d.tick + 2 && !(d.saidaAlta && !d.sucesso)) continue;
    // o toque no alto já marcado (bolaAltaNoCorpo): o cabeceio fica com a cabeça desenhada (cabecaNaBola); o domínio no
    // peito/coxa, abaixo
    const tq = j.cond && j.cond.toque && j.cond.toque.tipo === 'aereo' && m.tick < j.cond.toque.tick ? j.cond.toque : null;
    if (tq && j.cab && j.cab.tc > m.tick) continue;
    // (o corpo desenhado cabe no cilindro de raio `alcance` em volta dele: os braços com a bola)
    if (MD.hypot(x0 + sx / 2 - j.x, z0 + sz / 2 - j.z) > R.alcance + MD.hypot(sx, sz) / 2) continue;
    // (a pose do FIM deste passo no mergulho/salto — o quadro é puro no tick; em pé, a de agora, com o corpo já andado)
    if (mergulhoAtivo(j, m.tick + 1)) { _mTick.tick = m.tick + 1; _mTick.naMao = m.naMao; poseMergulho(j, _mTick, _poseGol); }
    else pose(j, m, _poseGol);
    let topo = 0;
    for (let k = 1; k < NJ * 3; k += 3) if (_poseGol[k] > topo) topo = _poseGol[k];
    topo += 0.2 + rb;
    if (y0 > topo && b.p.y > topo) continue;
    _solGol = solidosCorpo(_poseGol, true, _solGol);
    const dentro = u => { const py = y0 + sy * u; return py > 0.9 && py <= topo && corpoNoPonto(_solGol, x0 + sx * u, py, z0 + sz * u, rb, null) < 1; };
    for (let i = 0; i <= n; i++) {
      if (!dentro(i / n)) continue;
      if (i === 0) {
        // já dentro no começo do passo (o corpo andou para a bola): sai pela normal até a superfície
        corpoNoPonto(_solGol, x0, y0, z0, rb, _cg);
        b.p.x = x0 + _cg.nx * (_cg.prof + 1e-3); b.p.y = y0 + _cg.ny * (_cg.prof + 1e-3); b.p.z = z0 + _cg.nz * (_cg.prof + 1e-3);
      } else {
        // o ponto de entrada entre o último pedaço fora e este (bisseção: ~1 mm)
        let lo = (i - 1) / n, hi = i / n;
        for (let it = 0; it < 7; it++) { const mid = (lo + hi) / 2; if (dentro(mid)) hi = mid; else lo = mid; }
        corpoNoPonto(_solGol, x0 + sx * hi, y0 + sy * hi, z0 + sz * hi, rb, _cg);
        b.p.x = x0 + sx * lo; b.p.y = y0 + sy * lo; b.p.z = z0 + sz * lo;
      }
      if (tq) {
        // o domínio no peito/coxa já marcado: a bola encosta no corpo e ele a domina no passo seguinte (antes ela entrava até
        // ~20 cm no peito desenhado esperando o tick marcado e, se o domínio falhava, atravessava o goleiro)
        tq.tick = m.tick + 1;
        return;
      }
      const nx = _cg.nx, ny = _cg.ny, nz = _cg.nz;
      const vn = (b.v.x - j.vx) * nx + b.v.y * ny + (b.v.z - j.vz) * nz;
      if (vn < 0) { b.v.x -= 1.35 * vn * nx; b.v.y -= 1.35 * vn * ny; b.v.z -= 1.35 * vn * nz; }
      b.rolando = false;
      m.eventos.push({ tipo: 'bateuCorpo', id: j.id });
      registrarToque(m, j, 'corpo');
      m.desvio = m.tick;
      for (const o of m.jogadores) if (o.cond && o.cond.toque && o.cond.toque.tipo === 'aereo') o.cond.toque = null;
      return;
    }
  }
}

/**
 * Pedalada: o pé de fora é o pé livre do arco por cima da bola e o outro segura o corpo
 * (travaApoio: não sai do chão até o fim do arco). Sem salto de fase nem pé teletransportado:
 * com os dois pés no chão, a passada tira o pé de fora do chão pelo ritmo (como no toque); se o
 * outro pé estava no ar, ele termina o passo e fica no chão. Devolve o pedido de saída para a
 * passada (jogador.js passoPassada) ou null.
 */
function pesDaPedalada(m, j) {
  const pd = j.cond.pedalada;
  const t = (m.tick - pd.tick0) * PASSO;
  if (t >= 0.8 * CONDUCAO.pedaladaDuracao) { j.travaApoio = null; return null; }
  const fora = pd.lado > 0 ? 0 : 1;
  j.travaApoio = 1 - fora;
  // no ar, o pé de fora só pousa no fim do arco (o passo fica mais lento, sem salto de fase; o
  // arco por cima da bola é desenhado em anim.js)
  return { pe: fora, em: PASSO, pousoEm: PEDALADA_POUSO * CONDUCAO.pedaladaDuracao - t };
}
const PEDALADA_POUSO = 0.85; // fração da pedalada em que o pé de fora pousa

/**
 * Lado da pedalada: o pé de fora (o do arco por cima da bola; lado > 0 = pé 0) é o que está livre
 * agora (no ar, com o outro no chão), ou o que a passada tira do chão primeiro (os dois no chão),
 * ou o que pousa por último (os dois no ar). Assim o arco começa já, sem esperar o outro pé pousar.
 */
function ladoPedalada(j) {
  const a0 = j.pes[0].apoio, a1 = j.pes[1].apoio;
  let fora;
  if (a0 !== a1) fora = a0 ? 1 : 0;
  else if (a0) fora = faseLocal(j.fase, 1) > faseLocal(j.fase, 0) ? 1 : 0;
  else fora = j.pes[0].fasePouso >= j.pes[1].fasePouso ? 0 : 1;
  return fora === 0 ? 1 : -1;
}

function roubarComMarcador(m, j) {
  const b = m.bola;
  if (m.posse == null) return; // bola livre não é roubada (quem chegar primeiro domina)
  if (b.p.y > 0.5) return;
  const d = MD.hypot(b.p.x - j.x, b.p.z - j.z);
  if (d > TREINO.marcadorAlcance + 0.11) return;
  const dono = jogadorPorId(m, m.posse);
  // tira a bola: empurra na direção em que o marcador está virado
  const v = 3.2;
  chutarRasteiro(b, MD.cos(j.rumo) * v, MD.sin(j.rumo) * v);
  // quem perdeu não domina de novo no tick seguinte (a bola ainda está ao alcance dele)
  if (dono) { dono.cond.toque = null; dono.cond.busca = false; dono.cond.semDominioAte = m.tick + 30; }
  m.posse = null;
  m.stats.roubadas++;
  m.eventos.push({ tipo: 'roubada', id: j.id });
  j.descanso = 60; // 1 s sem tentar de novo
}

// a dificuldade (item 33; config.js DIFICULDADE): a vontade do bote da IA contra a pessoa por nível, juntada uma vez na carga
// (o Normal não está aqui: usa o ACOES.boteIA de sempre, o mesmo objeto)
const BOTE_D = {};
for (const n of DIFICULDADE.niveis) if (DIFICULDADE[n].boteIA) BOTE_D[n] = { ...ACOES.boteIA, ...DIFICULDADE[n].boteIA };
// o clássico (item 35; config.js CLASSICO): a vontade do bote dos DOIS times com m.classico, por cima do nível — juntada uma vez
// na carga em objetos NOVOS (MD.pow: determinístico); o resto (alcance, colada, vParado: o árbitro lê o ACOES.boteIA) copiado do
// de origem. Duas vontades (revisão do item 35): a da IA × IA (a demo, o Simular o resto) e a do jogo COM uma pessoa (os dois
// times dela: a IA contra ela, com o nível por cima, e os companheiros) — contra a pessoa a vontade alta virava a dificuldade de
// cima (a pessoa perdia a bola e chutava um terço menos) e saturava o Difícil e o Lenda no mesmo teto
function boteClassico(b, vontade) {
  const C = CLASSICO;
  return { ...b,
    chancePorPasso: Math.max(b.chancePorPasso, Math.min(C.boteTeto, 1 - MD.pow(1 - b.chancePorPasso, vontade))),
    descanso: Math.min(b.descanso, Math.max(C.descansoMin, Math.round(b.descanso / vontade))) };
}
const BOTE_C = boteClassico(ACOES.boteIA, CLASSICO.vontade), BOTE_CP = boteClassico(ACOES.boteIA, CLASSICO.vontadePessoa), BOTE_DC = {};
for (const n of DIFICULDADE.niveis) BOTE_DC[n] = BOTE_D[n] ? boteClassico(BOTE_D[n], CLASSICO.vontadePessoa) : BOTE_CP;
/** O clássico com uma pessoa jogando de verdade num dos times (tatica.js timeDaPessoa: também o online, as duas)? Senão, IA × IA. */
function classicoComPessoa(m) {
  return timeDaPessoa(m, 0) || timeDaPessoa(m, 1);
}
/**
 * A tabela do bote da IA do time t: a dificuldade contra a pessoa (tatica.js nivelContra) e o clássico (m.classico, os DOIS
 * times: a vontade da IA × IA ou a do jogo com a pessoa); sem nada, o ACOES.boteIA de sempre (o mesmo objeto). Exportada para
 * o teste-classico (K0/K3).
 */
export function cfgBote(m, t) {
  const nv = nivelContra(m, t);
  if (m.classico) return nv ? BOTE_DC[nv] : classicoComPessoa(m) ? BOTE_CP : BOTE_C;
  return nv ? BOTE_D[nv] ?? ACOES.boteIA : ACOES.boteIA;
}
/**
 * O `segura` do clássico (faltas.js faltaTatica) do time t: o da IA × IA nos dois times; no jogo com a pessoa, o da IA contra
 * ela — os companheiros dela NÃO (1): a falta tática deles é amarelo e suspensão no TM que a pessoa não escolheu (revisão do item
 * 35: com o segura neles os cartões do time da pessoa iam de 6 a 18 em 128 partidas e os da IA de 68 a 81). Sem o clássico, 1.
 */
export function seguraClassico(m, t) {
  if (!m.classico) return 1;
  if (!classicoComPessoa(m)) return CLASSICO.segura;
  return timeDaPessoa(m, t) ? 1 : CLASSICO.seguraPessoa;
}

/**
 * Bote da IA defensora: com a bola do adversário ao alcance do pé e solta do pé dele, tenta tirar
 * (sorteio por passo, com descanso depois). A bola sai para longe de quem conduzia.
 */
function boteIA(m, j) {
  // no carrinho (deitado; o controle pode ter saído dele): nada de bote — sem gastar o descansoBote, que só desce aqui
  if (j.carrinho) return;
  if (j.descansoBote > 0) { j.descansoBote--; return; }
  // a DIVIDIDA errada da pessoa (defesa.js resolverBote): sem bote até o tick `semBoteAte` — pelo relógio, não por um contador
  // que só desceria aqui (item 73: com a pessoa no controle ele ficava guardado e valia quando a IA voltasse a guiá-lo)
  if (j.semBoteAte > m.tick) return;
  if (m.posse == null || m.naMao != null) return;
  if (naParada(m)) return; // partida: ninguém dá bote na cobrança
  const dono = jogadorPorId(m, m.posse);
  if (!dono || dono.time === j.time) return;
  // (a dificuldade, item 33: só no time da IA contra a pessoa — nivelContra; o Normal é o ACOES.boteIA de sempre; e o clássico,
  // item 35: os dois times com m.classico — cfgBote)
  const b = m.bola, cfg = cfgBote(m, j.time);
  // Etapa 4 (só na partida): o marcador batido, colado atrás do condutor, segura — o chamado da PRESSÃO não (parar o
  // contra-ataque com falta é decisão da pessoa, pela DIVIDIDA)
  const chamado = m.partida && chamadoRecente(m, j);
  if (m.partida && !m.faltaPendente && !chamado) {
    // (o clássico, item 35: o batido segura mais — a decisão dele; o apito e o cartão iguais)
    const ft = faltaTatica(m, j, dono, seguraClassico(m, j.time));
    if (ft) { registrarFalta(m, ft); dono.vx *= 0.3; dono.vz *= 0.3; j.descansoBote = cfg.descanso; return; }
  }
  if (b.p.y > 0.5) return;
  const dB = MD.hypot(b.p.x - j.x, b.p.z - j.z);
  if (dB > cfg.alcance) return;
  // o chamado pelo PRESSÃO do humano aperta com responsabilidade: sem bote embalado (fechando no condutor a mais de
  // FALTAS.bote.vLivre, pela conta do faltas.js forcaContato — correndo junto dele ou parado diante de quem vem, tenta), por
  // trás ou com o corpo entrando no condutor (> FALTAS.forca.min) — chega, freia e tira a bola ("delay, don't dive in";
  // defesa.js boteContidoDoChamado)
  if (chamado && boteContidoDoChamado(m, j, dono)) return;
  const dD = MD.hypot(b.p.x - dono.x, b.p.z - dono.z);
  // (só na partida) condutor parado/lento (< vParado m/s) sem tocar há semToque s: a bola à frente do pé não está
  // "colada" — quem chega ao alcance dela tenta tirar (dono, 11/10: "se eu deixo o meu jogador parado, ninguém pega")
  const ultT = dono.cond?.ult;
  const lento = !!m.partida && MD.hypot(dono.vx, dono.vz) < cfg.vParado && !(ultT && (m.tick - ultT.tick) * PASSO < cfg.semToque);
  // colada no pé de quem conduz: não alcança — salvo ENCOSTADA no marcador à frente ou de lado, os dois andando juntos
  const encostada = dB <= cfg.encostada && MD.hypot(j.vx - dono.vx, j.vz - dono.vz) <= cfg.encostadaVrel
    && chegada(j, dono) !== 'tras';
  if (!lento && !encostada && (dD < cfg.colada || dB > dD)) return;
  if (uniforme(m.rng) >= cfg.chancePorPasso) return;
  // Etapa 4 (só na partida): o bote que chega pode ser falta (faltas.js); o árbitro decide nas regras
  if (m.partida && !m.faltaPendente) {
    const f = faltaNoBote(m, j, dono, lento);
    if (f === BOTE_EVITADO) { j.descansoBote = cfg.descanso; return; }
    if (f === BOTE_SEM_GANHAR) { j.descansoBote = cfg.descanso; m.eventos.push({ tipo: 'boteErrado', id: j.id }); return; }
    if (f) { registrarFalta(m, f); dono.vx *= 0.5; dono.vz *= 0.5; j.descansoBote = cfg.descanso; return; }
  }
  // contra o condutor parado/lento o bote ganha pela chance da DIVIDIDA do humano (simetria); errou, descansa
  if (lento && uniforme(m.rng) >= chanceDividida(j, dono, b.p.x, b.p.z)) {
    j.descansoBote = cfg.descanso;
    m.eventos.push({ tipo: 'boteErrado', id: j.id });
    return;
  }
  // tira: para longe de quem conduzia
  let ux = b.p.x - dono.x, uz = b.p.z - dono.z;
  const l = MD.hypot(ux, uz) || 1; ux /= l; uz /= l;
  // (só na partida) com o condutor embalado, a bola sai para o lado do defensor e um pouco para trás (senão ele pegava)
  const vD = MD.hypot(dono.vx, dono.vz);
  if (m.partida && vD > cfg.vLado) {
    const cx = dono.vx / vD, cz = dono.vz / vD;
    let px = -cz, pz = cx;
    if ((j.x - dono.x) * px + (j.z - dono.z) * pz < 0) { px = -px; pz = -pz; }
    ux = px - cfg.tras * cx; uz = pz - cfg.tras * cz;
    const k = MD.hypot(ux, uz) || 1; ux /= k; uz /= k;
  }
  chutarRasteiro(b, ux * cfg.vSai, uz * cfg.vSai);
  dono.cond.toque = null; dono.cond.busca = false;
  // (só na partida) quem perdeu a bola não a domina de novo logo em seguida (a mesma regra da DIVIDIDA do humano)
  if (m.partida) dono.cond.semDominioAte = m.tick + Math.round(DEFESA_HUMANO.dividida.semDominio / PASSO);
  m.posse = null;
  m.voo = null;
  m.ultimoToque = { id: j.id, time: j.time, tick: m.tick };
  m.stats.roubadas++;
  m.eventos.push({ tipo: 'roubada', id: j.id, ia: true });
  registrarToque(m, j, 'roubada');
  j.descansoBote = cfg.descanso;
}

/**
 * Um passo de simulação (1/60 s). entradas: { [time]: {x, z, botoes} } — o analógico já no
 * mundo; vai para o jogador CONTROLADO daquele time (m.controlado). Os demais são da IA.
 */
export function passo(m, entradas) {
  m.eventos = [];
  const js = m.jogadores;
  // o último tick de cada time com a bola (no pé ou na mão) no começo do passo: a escolha manual do TROCAR vale até o
  // time dela ter a bola (troca.js escolhaManual). Por time — guardar só o último time com a bola fazia a escolha antiga
  // "reviver" quando o adversário recuperava a bola (contraprova, teste-botoes B14b)
  if (m.posse != null) {
    const d = jogadorPorId(m, m.posse);
    if (d) (m.possePorTime ??= {})[d.time] = m.tick;
  }
  // o carrinho acabou (carrinho.js: de pé no tick `fim`, os dois pés plantados) → o plano some no começo do passo, antes das
  // entradas: o botão apertado nesse passo já vale (no passo 2 o atualizarBotoesAcao ainda o via no carrinho e o perdia)
  for (const j of js) if (j.carrinho && m.tick >= j.carrinho.fim) j.carrinho = null;
  // botões de cada time humano (bordas de TROCAR e botões segurados na troca)
  for (const t of m.humanos) {
    m.botoesTimeAnt[t] = m.botoesTimeAgora[t] ?? 0;
    m.botoesTimeAgora[t] = (entradas?.[t]?.botoes ?? 0) | 0;
    // a IA jogando pelo humano (demo, e.ia): o goleiro dele repõe sozinho, como antes (sim.js goleiroComBola)
    if (m.partida) (m.iaJoga ??= {})[t] = !!entradas?.[t]?.ia;
    // ...e qualquer marca da IA (`ia` ou `iaCobra`, a cobrança da IA pelo controlado): o portão do "só contra a pessoa"
    // (tatica.js pessoaJoga) — uma pessoa nunca manda nenhuma das duas. Fora do hash, como o m.iaJoga (o nome m.iaMarca é
    // o cache da marcação do ia.js: escrever nele mudava a marcação do time da pessoa)
    if (m.partida) (m.iaNaEntrada ??= {})[t] = !!(entradas?.[t]?.ia || entradas?.[t]?.iaCobra);
  }
  // 1) entradas: humano (o controlado de cada time humano) e IA (entrada virtual)
  for (const j of js) {
    if (j.papel === 'marcador' || j.papel === 'parado') continue;
    const e = m.humanos.includes(j.time) ? entradas?.[j.time] : null;
    j.botoesTime = e ? (e.botoes | 0) : 0;
    // os botões deste passo são da pessoa (não da demo/IA jogando pelo humano, `e.ia`): a cavadinha por dois toques
    // e a espera do toque rápido no CHUTE são só do humano (acoes.js)
    j.porHumano = !!e && !e.ia && !e.iaCobra && ehControlado(m, j);
    if (ehControlado(m, j)) {
      // passe chegando com o analógico solto: a assistência de antes (a IA leva ao encontro / ao ponto da
      // enfiada) — vale quando a recepção assistida não acha encontro (bola alta longe de descer)
      const antiga = j.recebe && m.posse !== j.id && !(e && MD.hypot(e.x ?? 0, e.z ?? 0) > 0.25);
      // Etapa 3: CONTER (defesa.js) e a assistência na bola alta (troca.js, só na partida)
      const ed = !antiga && (j.defH || (e && (e.botoes & BOTOES_DEFESA))) ? entradaConter(m, j, e) : null;
      // PRESSÃO segurado com o analógico solto: o próprio controlado também aperta (DEFESA_HUMANO.pressao.controlado,
      // LIGADO — dono, 24/10: "meu jogador aperta também"; defesa.js entradaPressaoPropria)
      const ep = DEFESA_HUMANO.pressao.controlado && !ed && !antiga && m.partida && e && !e.ia && (e.botoes & BOTAO.PRESSAO)
        && !(e.botoes & (BOTAO.CONTER | BOTAO.DIVIDIDA)) && MD.hypot(e.x ?? 0, e.z ?? 0) <= DEFESA_HUMANO.pressao.soltoMax
        && j.posicao !== 'GOL' ? entradaPressaoPropria(m, j) : null;
      const ea = !antiga && !ed && !ep && m.times ? alvoAereo(m, j, e) : null;
      // recepção assistida (recepcao.js; pedido do dono, 10/10): a bola vindo para ele, o CORPO vai ao
      // encontro dela (passo 2, movimentoRecepcao) e o analógico fica para o 1º toque — nada de sair da
      // bola. O plano usa o analógico do passo anterior (j.ix, j.iz, j.botoes): um passo de atraso no
      // modo/pressa da recepção, nunca no corpo
      // (a entrada da demo — a IA jogando pelo humano, e.ia — recebe como a IA, sem a assistência)
      const rp = !ed && !ep && !ea && !(e && e.ia) ? planejarRecepcao(m, j) : semRecepcao(j);
      if (!rp && antiga) {
        const ia = m.times ? entradaIATatica(m, j) : entradaIA(m, j);
        aplicarEntrada(j, { ...ia, botoes: (e?.botoes ?? 0) | (ia.botoes & BOTAO.CORRER) }, m.tick);
      } else {
        aplicarEntrada(j, ed ?? (ep ? { ...ep, botoes: ep.botoes | (e.botoes & ~BOTAO.CORRER) } : null) ?? ea ?? e, m.tick);
      }
      if (e && (e.botoes & BOTAO.PRESSAO)) pedidoPressao(m, j);
    } else if (j.posicao === 'GOL') {
      // partida: o goleiro da IA com a bola no pé (ou indo à bola que não pode pegar com a mão) joga com o pé
      aplicarEntrada(j, m.partida && goleiroNoPe(m, j) ? entradaGoleiroPe(m, j) : null, m.tick);
    } else {
      aplicarEntrada(j, m.times ? entradaIATatica(m, j) : entradaIA(m, j), m.tick);
    }
    atualizarBotoesAcao(m, j);
  }
  trocarJogador(m, entradas);
  if (m.partida) pegarDoHumano(m); // PEGAR (goleiro do humano com a bola no pé, na área)
  if (m.times) trocaAerea(m); // Etapa 3: troca automática para quem disputa a bola alta
  // 2) movimento de cada corpo
  for (const j of js) {
    let mv;
    // CARRINHO (item 34; carrinho.js, defesa.js carrinho): com o plano (desde o tick do aperto: "fora do lance" é a
    // EXISTÊNCIA dele) o corpo anda pelo quadro, sem a locomoção, o semAtropelar nem a parede da bola parada; a borda do bit
    // no controlado monta o plano (só com as guardas)
    // (o carrinho da IA, item 75: quem a IA guia — e o controlado da demo, a IA jogando pelo humano —, no time em que a IA
    // desliza: defesa.js iaDaCarrinho/carrinhoIA)
    if (j.carrinho || ((j.botoes & BOTAO.CARRINHO) && !(j.botoesAnt & BOTAO.CARRINHO) && ehControlado(m, j) && carrinho(m, j))
      || (m.times && j.posicao !== 'GOL' && pertoDoCarrinhoIA(m, j) && (guiadoPelaIA(m, j) || (m.iaJoga?.[j.time] && ehControlado(m, j)))
        && iaDaCarrinho(m, j.time) && carrinhoIA(m, j))) {
      // (item 80) quem a perna derrubou no pulo da esquiva: a queda já vale no desenho deste passo em diante — o pulo sai
      if (j.cab && j.cab.esquiva) j.cab = null;
      passoCarrinho(m, j);
      continue;
    }
    // cabeceio (cabeceio.js): o pulo acabou → some; no passo da saída do chão (m.tick = td) guarda a velocidade e os pés
    // (longe do ponto: não pula); no ar (até o pouso) o corpo segue com a velocidade da saída, sem a locomoção
    if (j.cab || j.disputaAlta) {
      if (j.cab && m.tick > j.cab.tf) j.cab = null;
      if (j.disputaAlta && m.tick > j.disputaAlta.tc) j.disputaAlta = null;
      // bola morta (partida: saiu, falta, impedimento — a parada ainda sem cobrar): ninguém sai do chão nem corre para ela;
      // quem já está no ar termina o pulo (contraprova de 14/10: na semente 1008 dois pularam para a bola que já tinha saído
      // pela linha de fundo, atrás do gol)
      if (naParada(m)) {
        if (j.cab && !j.cab.saiu) { j.cab = null; if (j.cond && j.cond.toque && j.cond.toque.tipo === 'aereo') j.cond.toque = null; }
        j.disputaAlta = null;
      }
      const c = j.cab;
      if (c && c.h > 0 && !c.saiu && m.tick >= c.td) sairDoChao(m, j);
      if (voando(j, m.tick + 1)) { passoCorpoNoAr(m, j); continue; }
    }
    // partida: a base de goleiro (j.baseGk: pés abertos e o fim de passo da base, jogador.js) só vale no movimento de
    // goleiro — indo como jogador de linha (a bola no pé, o analógico do humano) ela ficava velha (velPosicao não roda);
    // e a pose da base (anim.js) anda para o alvo sem salto (goleiro.js atualizarBaseGoleiro)
    if (m.partida && j.posicao === 'GOL') {
      if ((j.baseGk != null || j.setGk) && goleiroComoLinha(m, j)) { j.baseGk = null; j.setGk = false; }
      atualizarBaseGoleiro(m, j);
    }
    if (j.papel === 'marcador') {
      if (j.descanso > 0) { j.descanso--; mv = { dx: MD.cos(j.rumo), dz: MD.sin(j.rumo), vel: 0, rumoAlvo: j.rumo }; }
      else mv = moverMarcador(m, j);
    } else if (j.papel === 'parado') {
      // j.guia (só a disputa de pênaltis, disputa.js): o pedido de movimento já pronto — o cobrador andando até a marca e
      // a reação depois da cobrança, pela locomoção de sempre; sem ele (a partida e o treino), parado como antes
      mv = j.guia ?? { dx: 1, dz: 0, vel: 0, rumoAlvo: j.rumo };
    } else if (j.posicao === 'GOL' && !goleiroComoLinha(m, j)) {
      // (com a trava "só o meu jogador" do Total Match, o goleiro que não é o travado decide sozinho, como o da IA: senão
      // ele só sairia do gol com o botão GOLEIRO, que o travado não tem)
      mv = movimentoGoleiro(m, j, m.humanos.includes(j.time) && !(m.trava?.[j.time] != null && m.trava[j.time] !== j.id));
      // defesa desenhada (mergulho, salto, em pé): o corpo anda pela conta do mergulho, não pela locomoção
      if (mergulhoAtivo(j, m.tick + 1)) { passoMergulho(m, j); continue; }
      // partida: o goleiro do humano com a bola nas mãos anda pelo analógico até a borda da área (nunca sai dela)
      if (m.partida && m.naMao === j.id && ehControlado(m, j) && !m.iaJoga?.[j.time] && !(m.parada && !m.parada.rolou)) mv = andarComBolaNaMao(m, j);
      // no gesto da reposição (C5; reposicao.js) ele para e vira para onde vai a bola
      const ar = m.partida && m.naMao === j.id ? reposicaoAtiva(m, j) : null;
      if (ar) mv = { dx: MD.cos(ar.rumo), dz: MD.sin(ar.rumo), vel: 0, rumoAlvo: ar.rumo };
    } else if (m.posse === j.id) {
      if (j.pedidoPedalada) {
        j.pedidoPedalada = false;
        j.cond.pedalada = { tick0: m.tick, lado: ladoPedalada(j) };
        j.cond.ref = null; // replaneja: a bola para junto do corpo
      }
      if (j.cond.pedalada && (m.tick - j.cond.pedalada.tick0) * PASSO > CONDUCAO.pedaladaDuracao) {
        j.cond.pedalada = null; j.cond.ref = null;
      }
      mv = movimentoComBola(m, j);
    } else {
      j.pedidoPedalada = false;
      // (só na partida, o controlado do humano) a bola com OUTRO: o domínio marcado acabou — o plano velho seguia guiando
      // o corpo e ele não obedecia ao analógico (teste-nao-passa meta 4; na IA fica: CONTRATOS.md, "Ninguém passa da bola")
      if (m.partida && m.posse != null && j.cond?.toque?.tipo === 'dominio' && ehControlado(m, j) && !m.iaJoga?.[j.time]) j.cond.toque = null;
      mv = movimentoAereo(m, j, movimentoRecepcao(m, j, movimentoBase(j, j.ix, j.iz, j.imag, j.botoes, false, j.rumo, null)));
      // IA sem a bola andando/trotando olha para a bola (passo de lado ou de costas, como no jogo de
      // verdade); antes andava de costas para o lance. Contínuo: quanto mais devagar, mais o tronco
      // pode se afastar do sentido do movimento (parado: todo; IA.olhaBola[1] m/s ou mais: nada) —
      // um liga/desliga na velocidade do trote fazia o tronco ir e voltar
      // (Etapa 3, só na partida: o olhar com a velocidade filtrada, o ponto de chegada do passe no ar
      // e o giro do olhar limitado — ia-tatica.js olhaBolaPartida; o treino continua com o de baixo)
      if (m.times && guiadoPelaIA(m, j) && !j.recebe && !j.cond?.toque) mv = olhaBolaPartida(m, j, mv, desvioOlhaBola);
      else if (guiadoPelaIA(m, j) && !j.recebe && !j.cond?.toque) {
        const v = Math.max(mv.vel, MD.hypot(j.vx, j.vz));
        const lim = desvioOlhaBola(v);
        if (lim > 0) {
          const aB = MD.atan2(m.bola.p.z - j.z, m.bola.p.x - j.x);
          let d = difAng(mv.rumoAlvo, aB);
          // bola quase atrás: mantém o lado escolhido (sem o tronco cruzar de um lado para o outro)
          if (Math.abs(d) > 2.6 && j.ladoOlha) d = j.ladoOlha * Math.abs(d);
          j.ladoOlha = d >= 0 ? 1 : -1;
          mv = { ...mv, rumoAlvo: mv.rumoAlvo + clamp(d, -lim, lim) };
        }
      }
    }
    // a IA sem a bola gira o tronco parado mais devagar (o tronco rodopiava no lugar); o jogador do
    // humano mantém o giro rápido (virar 90° parado em ~0,12 s)
    j.giroParado = guiadoPelaIA(m, j) && m.posse !== j.id ? IA.giroParado : null;
    // CONTER (defesa.js): o controlado acompanhando o condutor fica de frente para ele (j.conter só
    // existe depois do CONTER apertado: o treino não muda)
    if (j.conter && m.posse !== j.id) mv = troncoConter(m, j, mv);
    // partida: o time jogado por uma pessoa não atropela o condutor adversário (defesa.js semAtropelar; a demo não muda)
    if (m.partida && m.posse !== j.id && j.posicao !== 'GOL' && m.humanos.includes(j.time) && !m.iaJoga?.[j.time]) mv = semAtropelar(m, j, mv);
    // partida: na bola parada, ninguém entra no raio (e quem está dentro sai) pela locomoção
    if (m.parada) mv = paredeParada(m, j, mv);
    passoCorpo(j, mv.dx, mv.dz, mv.vel, mv.rumoAlvo, j.par, PASSO, m.posse === j.id);
  }
  colisaoCorpos(m);
  // a passada depois da trombada: o pé que sai do chão mira o pouso pela velocidade que o corpo
  // tem DEPOIS do contato (antes mirava pela de antes e o pé caía longe do corpo)
  for (const j of js) {
    // carrinho: o corpo e a velocidade voltam ao quadro (não é empurrado) e os pés são os do quadro (carrinho.js)
    if (j.carrinho) { fixarCarrinho(m, j); pesCarrinho(m, j); continue; }
    // goleiro na defesa desenhada: o corpo e os pés são os do quadro do mergulho (trombada não o tira dele)
    if (j.posicao === 'GOL' && mergulhoAtivo(j, m.tick + 1)) { fixarMergulho(m, j); pesMergulho(m, j); continue; }
    // pulo do cabeceio: os pés no ar (sobem e descem com o quadril) e plantados no pouso (cabeceio.js pesNoAr)
    if (voando(j, m.tick + 1)) { pesNoAr(m, j); continue; }
    const ped = j.cond && j.cond.pedalada ? pesDaPedalada(m, j) : null;
    if (!(j.cond && j.cond.pedalada) && j.travaApoio != null) j.travaApoio = null;
    // (a corrida da cobrança, item 70: na última passada o pouso do pé de apoio no ponto dele — corrida.js saidaCorrida)
    passoPassada(j, m.posse === j.id, PASSO, null, ped || (m.parada ? saidaCorrida(m, j) : null) || saidaParaToque(m, j));
  }
  // 3) ações e controle de bola
  for (const j of js) if (j.pedido) processarPedido(m, j);
  if (m.naMao != null) {
    const g = jogadorPorId(m, m.naMao);
    if (g) goleiroComBola(m, g);
  } else if (m.parada && lateralSegurando(m)) {
    // lateral (Etapa 4): a bola está nas mãos do cobrador — nada de condução até o arremesso (partida.js cobrar)
  } else if (m.posse != null) {
    const dono = jogadorPorId(m, m.posse);
    if (dono && m.parada && naCorrida(m, dono)) {
      // a cobrança com corrida (item 70, P1): a bola presa no ponto, sem condução; correndo, o contato (corrida.js)
      if (correndo(m, dono)) contatoCorrida(m, dono);
    } else if (dono) {
      const t = dono.cond.toque;
      if (t && t.tipo === 'acao' && m.tick >= t.tick) {
        if (!executarAcaoMarcada(m, dono)) controlarComBola(m, dono);
      } else controlarComBola(m, dono);
    }
  } else {
    bolaLivre(m);
  }
  for (const j of js) {
    if (j.papel === 'marcador' && !(j.descanso > 0) && m.posse !== j.id) roubarComMarcador(m, j);
    else if (j.posicao !== 'GOL' && guiadoPelaIA(m, j)) boteIA(m, j);
    else if ((j.defH || ((j.botoes | j.botoesAnt) & BOTAO.DIVIDIDA)) && ehControlado(m, j)) dividida(m, j); // Etapa 3
  }
  // partida: o goleiro cai nos pés da bola do toque longo do dono adversário (goleiro.js abafar; GOLEIRO.realista.abafa)
  if (m.partida && m.posse != null && m.naMao == null) {
    for (const j of js) if (j.posicao === 'GOL' && !goleiroComoLinha(m, j) && abafar(m, j)) { ganhouPosse(m, j); break; }
  }
  // 4) goleiros leem o chute e defendem
  for (const j of js) {
    if (j.posicao !== 'GOL') continue;
    lerChute(m, j);
    const antes = m.naMao;
    aplicarDefesa(m, j);
    // encaixou: com o goleiro do time humano, o controle vai para ele como no "pegou" (antes o encaixe
    // deixava o controle na linha e o pegou o passava ao goleiro: dois comportamentos para a mesma bola)
    if (m.naMao === j.id && antes !== j.id && m.humanos.includes(j.time) && m.controlado[j.time] !== j.id && assumirControle(m, j.time, j)) {
      m.eventos.push({ tipo: 'troca', id: j.id, auto: true });
    }
  }
  // 5) bola
  if (m.naMao != null) {
    const g = jogadorPorId(m, m.naMao);
    // (no gesto da reposição — C5 —, a bola do gesto: nas mãos até a soltura e caindo até o pé no bate-pronto/chutão)
    const ar = g ? reposicaoAtiva(m, g) : null;
    if (ar) bolaNaReposicao(m, g, ar);
    else if (g) bolaNaMao(m, g);
  } else if (m.parada && segurarLateral(m)) {
    // lateral (Etapa 4): a bola nas duas mãos (atrás da cabeça ou no arco do arremesso), sem física
  } else {
    const bx0 = m.bola.p.x, by0 = m.bola.p.y, bz0 = m.bola.p.z;
    passoBola(m.bola, m.eventos);
    // o carrinho (item 34): a perna DESENHADA de quem desliza na bola (defesa.js contatosCarrinho; sem carrinho nada roda) —
    // tocou, o bloqueio sorteado não roda neste passo (um contato só)
    if (m.partida && !contatosCarrinho(m, bx0, by0, bz0)) bloqueioPerna(m, bx0, bz0);
    colisaoBolaCorpo(m);
    // a bola morta no corpo deitado do carrinho da pessoa e de quem ele derrubou (item 79; defesa.js corpoNaBolaMorta: sem efeito
    // de jogo; sem parada aberta ou sem ninguém deitado nada roda)
    if (m.partida) corpoNaBolaMorta(m, bx0, by0, bz0);
    if (m.partida) colisaoCorpoGoleiro(m, bx0, by0, bz0);
    if (m.partida && m.partida.barreira) colisaoBarreira(m); // tiro livre: a bola na barreira que pula (Etapa 4)
  }
  // o carrinho que chegou à parada sem tocar a bola: o evento do erro (defesa.js fimDoDeslize; sem carrinho nada roda)
  if (m.partida) fimDoDeslize(m);
  verificarGol(m);
  // 6) posse
  if (m.posse != null && m.naMao == null && !(m.parada && lateralSegurando(m))) {
    const dono = jogadorPorId(m, m.posse);
    if (dono && !(m.parada && naCorrida(m, dono))) verificarPerda(m, dono);
  }
  if (m.voo && m.posse != null) m.voo = null;
  // "o cobrador não toca de novo" acaba quando outro jogador toca a bola (posse, mão, chute/passe/bote/defesa, corpo)
  if (m.cobrou) {
    const c = m.cobrou, u = m.ultimoToque;
    let outro = (m.posse != null && m.posse !== c.id) || (m.naMao != null && m.naMao !== c.id) || (!!u && u.id !== c.id && u.tick > c.tick);
    if (!outro) for (const e of m.eventos) if (e.tipo === 'bateuCorpo' && e.id !== c.id) { outro = true; break; }
    if (outro) m.cobrou = null;
  }
  // passe que morreu (a bola rolando a menos de 1 m/s meio segundo depois da hora de chegar): vira bola livre.
  // Antes o passe continuava "do recebedor" para sempre: ele já tinha desistido (j.recebe vence em 4 s) e os
  // companheiros mais perto não iam na bola do passe de outro — os 22 ficavam parados em volta dela (medido
  // na partida IA × IA, semente 7: 40% do tempo com a bola parada no meio-campo)
  else if (m.voo && m.voo.para != null && m.naMao == null && m.bola.rolando && m.tick > (m.voo.tickChegada ?? m.voo.tick0) + 30
    && MD.hypot(m.bola.v.x, m.bola.v.z) < 1) m.voo = null;
  // 7) gesto do toque (só visual: o pé desenhado indo até a bola, com velocidade limitada)
  for (const j of js) if (j.cond) atualizarGesto(m, j);
  // 8) pé desenhado no balanço (trajetória + gesto, com a velocidade de um pé humano) e altura
  // do quadril da pose (sobe com velocidade limitada: anim.js alturaQuadril)
  // (no carrinho os pés são os do quadro: carrinho.js pesCarrinho)
  for (const j of js) if (!(j.posicao === 'GOL' && mergulhoAtivo(j, m.tick + 1)) && !voando(j, m.tick + 1) && !j.carrinho) passoPeDesenhado(j, m, PASSO);
  m.tick++;
  for (const j of js) j.quadril = alturaQuadril(j, m);
  // o carrinho (item 34): a perna DESENHADA de quem desliza no adversário, com o quadro e a pose do tick novo — a falta pela
  // Regra 12 (defesa.js contatosHomemCarrinho, faltas.js faltaNoCarrinho: os únicos sorteios do carrinho; sem carrinho nada
  // roda)
  if (m.partida) contatosHomemCarrinho(m);
  // (item 80) quem viu o aperto do carrinho da pessoa pula a perna que chega, no último momento em que os pés passam por cima
  // dela (defesa.js esquivaCarrinho; o pulo sai do chão no próximo passo; sem o carrinho da pessoa nada roda)
  if (m.partida) esquivaCarrinho(m);
  // (item 28) o segurar e o empurrar no escanteio, com a pose do tick novo (faltas.js faltaNoEscanteio; fora do escanteio nada)
  if (m.partida) faltasNoEscanteio(m);
}

/**
 * Tronco do controlado no CONTER (defesa.js rumoConter: de frente para a bola do condutor), limitado
 * pela velocidade com a mesma regra do "olha a bola" da IA (IA.olhaBola; função própria, para o CONTER
 * não mudar se o "olha a bola" da IA for recalibrado): devagar (o "jockey"), de frente; correndo atrás
 * do condutor, o tronco vai com a corrida (ninguém corre de lado a 3 m/s; acima de 2,5 m/s o passoCorpo
 * prende o tronco a ≤ 80° da corrida, e um limite que não chegasse antes disso faria o tronco virar de
 * uma vez nessa velocidade). Sem pedido: `mv`.
 */
function troncoConter(m, j, mv) {
  const r = rumoConter(m, j);
  if (r == null) return mv;
  const v = Math.max(mv.vel, MD.hypot(j.vx, j.vz));
  const { vLivre, vLado, vSome } = IA.olhaBola;
  const v1 = vLivre * 1.5;
  const lat = a => MD.asin(Math.min(1, vLado / a));
  const lim = v <= vLivre ? Math.PI : v < v1 ? lerp(Math.PI, lat(v1), (v - vLivre) / (v1 - vLivre)) : lat(v) * clamp((vSome - v) / 1.0, 0, 1);
  return { dx: mv.dx, dz: mv.dz, vel: mv.vel, rumoAlvo: mv.rumoAlvo + clamp(difAng(mv.rumoAlvo, r), -lim, lim) };
}

/** Executa a ação marcada para este tick (pé de apoio no chão, bola no alcance). */
function executarAcaoMarcada(m, j) {
  const t = j.cond.toque;
  const b = m.bola;
  const pe = t.pe, apoio = 1 - pe;
  const alc = MD.hypot(b.p.x - j.x, b.p.z - j.z) <= CONDUCAO.alcance + 0.1 && b.p.y < 0.7;
  if (!alc) { j.cond.toque = null; return false; }
  const peFinal = j.pes[apoio].apoio ? pe : (j.pes[pe].apoio ? apoio : pe);
  if (!j.pes[1 - peFinal].apoio && m.tick - t.tick < 8) return true; // espera o pé de apoio pisar
  return executarAcao(m, j, peFinal, false);
}

// candidatos da bola livre (vetores reaproveitados: nada alocado por passo)
const _cands = [], _candD = [];
/**
 * Candidatos da bola livre em _cands[0..n): os jogadores de linha (sem marcador nem parado), o
 * recebedor marcado (alvo) primeiro e depois pela distância até a bola, com empate na ordem de
 * m.jogadores — a MESMA ordem do antigo filter + sort (estável) com o comparador (alvo primeiro ||
 * distância), por inserção estável. Devolve n.
 */
function candidatosBolaLivre(m, alvo) {
  const b = m.bola, js = m.jogadores;
  let n = 0;
  for (let k = 0; k < js.length; k++) {
    const j = js[k];
    if (j.papel === 'marcador' || j.papel === 'parado') continue;
    // partida: quem cobrou a bola parada não toca de novo antes de outro jogador (partida.js rolou: m.cobrou)
    if (m.cobrou && m.cobrou.id === j.id) continue;
    // o goleiro só disputa a bola livre com o pé quando não pode pegá-la com a mão (partida: recuo, a bola que ele
    // soltou, fora da área — Regra 12)
    if (j.posicao === 'GOL' && !(m.partida && !maoPermitida(m, j, b.p.x, b.p.z))) continue;
    const d = MD.hypot(j.x - b.p.x, j.z - b.p.z);
    const pri = j.id === alvo;
    let i = n - 1;
    // anda para a direita quem vem DEPOIS de j na ordem (comparador > 0): não é o alvo sendo j o alvo,
    // ou mesma prioridade e mais longe
    while (i >= 0 && ((pri && _cands[i].id !== alvo) || ((_cands[i].id === alvo) === pri && _candD[i] - d > 0))) {
      _cands[i + 1] = _cands[i]; _candD[i + 1] = _candD[i]; i--;
    }
    _cands[i + 1] = j; _candD[i + 1] = d;
    n++;
  }
  return n;
}

// m: acima disto (e fora do chão) a bola livre é bola alta — peito, cabeça (bolaAltaNoCorpo) —, não domínio no pé
const ALTO_BOLA_LIVRE = 0.45;

/** Bola livre: quem vai recebê-la? Recebedor marcado primeiro; depois, os mais perto. */
function bolaLivre(m) {
  const b = m.bola;
  // (28/10) partida: a bola que a perna do bloqueio mandou para cima (bloqueioPerna, `m.bloq.sobe`) não é dominada — nem
  // no pé, nem no peito/cabeça (bolaAltaNoCorpo) — enquanto sobe e ainda vai passar de ALTO_BOLA_LIVRE (o topo do voo, y +
  // vy²/2g); desce, outro toque (o voo some ou muda) ou posse = acabou. Antes o bloqueador — ou o chutador, a meio metro —
  // a matava no passo seguinte com ela subindo a ~11 m/s (bola de 20 m/s na canela), ou um vizinho a matava no peito
  // subindo a 10–19 m/s, e das que seguiam em jogo a defesa ficava com 80% (o ataque tocava primeiro em 19,6% ± 5,3, 64
  // partidas; agora 48,4% ± 6,3, 96 partidas). StatsBomb open data, 1.493 chutes bloqueados em 215 partidas (Copa 2022,
  // Euro 2024, Premier League 2015/16), medido aqui: o ataque toca primeiro em 50,5% ± 1,6 das que seguem em jogo
  // (PESQUISA-ETAPA4.md §13.3)
  const bq = m.partida ? m.bloq : null;
  if (bq && bq.sobe != null && (b.v.y <= 0 || !m.voo || m.voo.tickChave !== bq.chave)) bq.sobe = null;
  const sobeDoBloqueio = !!(bq && bq.sobe != null) && b.p.y + b.v.y * b.v.y / (2 * G) > ALTO_BOLA_LIVRE;
  const alvo = m.voo && m.voo.para != null ? m.voo.para : null;
  const nc = candidatosBolaLivre(m, alvo);
  const passou = m.voo && m.voo.de != null && m.tick - (m.voo.tick0 ?? 0) < 6 ? m.voo.de : null;
  // passe para outro (só na partida): quem só MARCOU o domínio não tira a vez de quem está com a bola lenta no pé
  // (RECEPCAO.passeLento; pedido do dono, 15/10: ele passava por ela) nem do adversário que foi cortar o passe rasteiro
  // (ia-tatica.js cortaPasse, ou o controlado pelo humano; pedido de 12/10)
  const vooCorte = m.partida && m.voo && m.voo.para != null && m.voo.time != null ? m.voo : null;
  let soMarcou = false;
  for (let k = 0; k < nc; k++) {
    const j = _cands[k];
    if (j.id === passou) continue; // quem acabou de bater não domina a própria bola
    // no carrinho (carrinho.js; desde o tick do aperto) não domina — nem no pé, nem no peito/cabeça — até ficar de pé
    if (j.carrinho) continue;
    if (soMarcou && !bolaLentaNoPe(m, j) && (j.time === vooCorte.time || !(cortandoPasse(m, j) || (ehControlado(m, j) && !m.iaJoga?.[j.time])))) continue;
    if (naParada(m) && j.id !== m.parada.cobrador) continue; // partida: só o cobrador
    // toque aéreo vencido (a hora passou): não segura a bola livre para quem não vai mais nela
    const ta = j.cond?.toque;
    if (ta && ta.tipo === 'aereo' && aereoVencido(m, j, ta)) j.cond.toque = null;
    if (!b.rolando && b.p.y > ALTO_BOLA_LIVRE) {
      if (sobeDoBloqueio) continue; // (28/10) subindo da perna do bloqueio: nem peito nem cabeça ainda (acima)
      // (só quem TOCOU na bola encerra a vez; quem marcou o toque ou ainda espera por ele, não — antes o 1º da fila
      // esperando um toque marcado tirava a vez de quem cabeceava ANTES dele e a do goleiro, que pega a bola logo abaixo)
      if (bolaAltaNoCorpo(m, j) === true) return;
      continue;
    }
    if (noArAgora(m, j)) continue; // no ar (pulo do cabeceio): não domina a bola baixa
    if (sobeDoBloqueio) continue; // (28/10) subindo da perna do bloqueio: nem o pé (acima)
    const antes = m.posse, chave = vooCorte ? vooCorte.tickChave : -1;
    if (tentarDominio(m, j, primeira)) {
      if (m.posse === j.id && antes !== j.id) ganhouPosse(m, j);
      if (vooCorte && m.posse == null && m.voo === vooCorte && vooCorte.tickChave === chave) { soMarcou = true; continue; }
      // (partida) ele só MARCOU o domínio para depois: o goleiro com a bola ao alcance da mão AGORA ainda a pega (abaixo).
      // Antes o atacante a 4–5 m que marcou o domínio para dali a ~0,5 s segurava a vez, e o goleiro, indo na bola solta que
      // voltou da trave, a empurrava com o corpo para o próprio gol (teste-goleiro-realista B4, semente 1006; itens 26 e 27)
      if (m.partida && m.posse == null && j.cond?.toque?.tipo === 'dominio' && j.cond.toque.tick > m.tick) break;
      return;
    }
  }
  // o goleiro pega a bola solta perto dele (dentro da área)
  for (const g of m.jogadores) {
    if (g.posicao !== 'GOL') continue;
    // (com o recebedor só com o domínio marcado: o goleiro de quem passou não pega)
    if (soMarcou && g.time === vooCorte.time) continue;
    if (naParada(m) && g.id !== m.parada.cobrador) continue; // partida: só o cobrador
    const gx = linhaDoGol(m, g);
    // (partida: só onde a mão vale — na área, com qualquer parte da bola sobre a linha, sem recuo nem a bola que ele
    // soltou: regras-goleiro.js)
    const naArea = m.partida ? maoPermitida(m, g, b.p.x, b.p.z) : Math.abs(b.p.x - gx) < 16.5 && Math.abs(b.p.z) < 20.16;
    // no meio da defesa desenhada (o corpo já está no quadro do próximo tick), só com a mão desenhada na bola
    // a própria espalmada não volta para as mãos logo depois (GOLEIRO.reagarra)
    const espalmou = m.ultimoToque && m.ultimoToque.id === g.id && (m.tick - m.ultimoToque.tick) * PASSO < GOLEIRO.reagarra;
    // (partida: indo na bola solta da área — goleiro.js varrer — pega também a mais rápida, até GOLEIRO.realista.varre.vPega)
    // (só com a ida à bola solta calculada NESTE passo — goleiro.js varrer, j.varre.vivo: o plano velho, de antes de um
    // chute ou de um mergulho, não vale)
    const vPega = m.partida && g.varre && g.varre.ok && g.varre.vivo === m.tick ? GOLEIRO.realista.varre.vPega : 9;
    // (partida, C3) a defesa desta bola já sorteada — espalmada ou batido (goleiro.js lerChute, pela StatsBomb) — e ainda por
    // vir, FORA do corpo: a mão desenhada que passa a pegaMergulho dela antes do contato não a agarra (antes 7 de 58 defesas da
    // bola alta a ≥ 1,2 m de lado viravam "pegou" assim, por cima da espalmada sorteada). A bola NO corpo (defesa.corpo) ele
    // ainda junta (o "Saved Twice" da StatsBomb, 9,6% das defesas; o teste-goleiro-realista B1 foi calibrado com ela)
    const dP = g.defesa;
    const sorteada = !!m.partida && !!dP && !dP.fora && !dP.corpo && dP.tipo !== 'encaixe' && !!m.voo && dP.chave === m.voo.tickChave && m.tick < dP.tick;
    if (naArea && !espalmou && !sorteada && MD.hypot(b.p.x - g.x, b.p.z - g.z) < 1.0 && b.p.y < 2.2 && MD.hypot(b.v.x, b.v.z) < vPega
      && (!mergulhoAtivo(g, m.tick + 1) || maoNaBola(g, m.tick + 1, b.p))) {
      m.naMao = g.id; m.posse = g.id; g.segura = { desde: m.tick };
      b.v.x = 0; b.v.y = 0; b.v.z = 0; m.voo = null;
      m.eventos.push({ tipo: 'defesa', id: g.id, modo: 'pegou' });
      ganhouPosse(m, g);
      return;
    }
  }
}

/** A bola, no chão e lenta (até RECEPCAO.passeLento m/s), está ao alcance do pé de j agora (o alcance do domínio)? */
function bolaLentaNoPe(m, j) {
  const b = m.bola;
  return b.v.x * b.v.x + b.v.z * b.v.z <= RECEPCAO.passeLento * RECEPCAO.passeLento && noAlcance(j.x, j.z, j.rumo, b.p.x, b.p.z, b.p.y, true);
}

/** De primeira: com uma ação pedida, bate na bola que chega em vez de dominar. */
function primeira(m, j, pe) {
  if (!j.pedido) return false;
  const ok = executarAcao(m, j, pe, true);
  return ok;
}

/**
 * Toque aéreo marcado que não vale mais: a hora dele passou (a bola foi para outro ou ficou baixa) ou a bola já é de
 * outro jogador. Antes ele ficava marcado para sempre (só bolaAltaNoCorpo limpava, e só com a bola alta e livre): o
 * corpo ia para o ponto velho e o analógico não mexia o jogador — o controlado do humano ficou preso 7 s (auditoria dos
 * botões, 12/10).
 */
function aereoVencido(m, j, t) {
  return m.tick > t.tick + 1 || (m.posse != null && m.posse !== j.id);
}

/**
 * Com cabeceio/domínio aéreo marcado (ou indo disputar a bola alta: j.disputaAlta): vai para o ponto e chega na hora, de
 * frente para a bola. Com o pulo do cabeceio planejado (j.cab), chega ao ponto do corpo na saída do chão (cab.td).
 */
function movimentoAereo(m, j, base) {
  let t = j.cond.toque;
  // (auditoria dos botões, 12/10) o toque aéreo vencido não prende o corpo no ponto velho
  if (t && t.tipo === 'aereo' && aereoVencido(m, j, t)) { j.cond.toque = null; t = null; }
  const marcado = !!t && t.tipo === 'aereo';
  const da = j.disputaAlta && m.tick < j.disputaAlta.tc ? j.disputaAlta : null;
  if ((!marcado && !da) || m.posse === j.id) return base;
  // quem vai disputar sendo o controlado: só com o analógico solto (mexendo, o humano decide; a IA jogando por ele, a demo,
  // vai como a IA)
  if (!marcado && ehControlado(m, j) && !m.iaJoga?.[j.time] && j.imag > TROCA_AEREA.analogicoSolto) return base;
  const cab = j.cab && !j.cab.saiu ? j.cab : null;
  const tx = cab ? cab.cx : marcado ? t.bx : da.x, tz = cab ? cab.cz : marcado ? t.bz : da.z;
  // (com o pulo, chega CABECEIO.antes s antes da saída: chegando em cima da hora, qualquer trombada o tirava do ponto)
  const tAlvo = cab ? Math.max(m.tick + 1, cab.td - Math.round(CABECEIO.antes / PASSO)) : marcado ? t.tick : da.tc;
  const dx = tx - j.x, dz = tz - j.z, d = MD.hypot(dx, dz);
  const resta = Math.max(1, tAlvo - m.tick) * PASSO;
  const b = m.bola;
  const rumo = MD.atan2(b.p.z - j.z, b.p.x - j.x);
  if (d < 0.05) return { dx: base.dx, dz: base.dz, vel: 0, rumoAlvo: rumo };
  return { dx: dx / d, dz: dz / d, vel: Math.min(j.par.vArrancada, d / resta), rumoAlvo: rumo };
}

const _poseCab = new Float32Array(NJ * 3);
/**
 * A cabeça DESENHADA de j (anim.js pose neste tick: o pulo e o tronco indo à bola) está na bola? Superfície com superfície
 * a até CABECEIO.folga + extra m. A física do cabeceio presa ao desenho (pedido do dono: quem joga vê o cabeceio).
 */
function cabecaNaBola(m, j, extra = 0) {
  const p = pose(j, m, _poseCab), k = JUNTA.cabeca * 3, b = m.bola.p;
  return MD.hypot(b.x - p[k], b.y - p[k + 1], b.z - p[k + 2]) - RAIO_CABECA - 0.11 <= CABECEIO.folga + extra;
}

// (item 28) a folga entre os corpos de cima DESENHADOS de dois jogadores (anim.js pose: o tronco, os ombros e os braços, cápsula
// com cápsula; m, < 0 = se atravessam): a falta no alto e no escanteio só sai com eles encostando — aparece no desenho
const SEG_CIMA = [1, 2, 4, 5, 6, 7, 8].map(i => SEGMENTOS[i]);
const _poseA = new Float32Array(NJ * 3), _poseB = new Float32Array(NJ * 3), _ss = { s: 0, t: 0, d2: 0 };
function folgaCorpos(m, a, b) {
  if (MD.hypot(a.x - b.x, a.z - b.z) > 1.6) return 9; // (longe: nenhum contato; um número, o evento vai sem Infinity)
  const pa = pose(a, m, _poseA), pb = pose(b, m, _poseB);
  let menor = Infinity;
  for (const [ia, ja, ra0, ra1] of SEG_CIMA) {
    const ra = Math.max(ra0, ra1);
    for (const [ib, jb, rb0, rb1] of SEG_CIMA) {
      segSeg(pa[ia * 3], pa[ia * 3 + 1], pa[ia * 3 + 2], pa[ja * 3], pa[ja * 3 + 1], pa[ja * 3 + 2],
        pb[ib * 3], pb[ib * 3 + 1], pb[ib * 3 + 2], pb[jb * 3], pb[jb * 3 + 1], pb[jb * 3 + 2], _ss);
      const g = Math.sqrt(_ss.d2) - ra - Math.max(rb0, rb1);
      if (g < menor) menor = g;
    }
  }
  return menor;
}

/**
 * (item 28) O segurar e o empurrar no escanteio (faltas.js faltaNoEscanteio): a cada passo com o cruzamento do escanteio no ar,
 * os pares da defesa mista (o marcador e o atacante marcado: bolas-paradas.js papeisEscanteio, 'marca' e 'borda').
 */
const _pares = [];
function faltasNoEscanteio(m) {
  if (!m.partida || m.faltaPendente || !m.voo || !m.voo.bolaParada || m.posse != null) return;
  const bp = bolaParadaAtiva(m);
  if (!bp || bp.tipo !== 'escanteio' || !bp.papeis) return;
  _pares.length = 0;
  for (const q of bp.papeis) {
    if (q.marca == null || q.marca < 0) continue;
    const d = jogadorPorId(m, q.id), a = jogadorPorId(m, q.marca);
    if (d && a && d.time !== bp.time && a.time === bp.time) _pares.push(d, a);
  }
  if (!_pares.length) return;
  const f = faltaNoEscanteio(m, _pares, (d, a) => folgaCorpos(m, d, a));
  if (f) { registrarFalta(m, f); const v = jogadorPorId(m, f.cond); if (v) { v.vx *= 0.5; v.vz *= 0.5; } }
}

const ESPERA = 'espera';
/**
 * Bola alta chegando ao corpo: cabeceio (planejado com o pulo desenhado) ou domínio no peito/coxa. Devolve true quando
 * tocou na bola, ESPERA quando marcou o toque ou ainda espera por ele, false quando não vai nela.
 */
function bolaAltaNoCorpo(m, j) {
  const c = j.cond;
  const b = m.bola;
  if (c.toque && c.toque.tipo === 'aereo') {
    if (m.tick < c.toque.tick) return ESPERA;
    c.toque = null;
    const d = MD.hypot(b.p.x - j.x, b.p.z - j.z);
    const bp = !!(m.voo && m.voo.bolaParada);
    // de cabeça: só com o cabeceio planejado para este tick e a cabeça desenhada na bola; senão o peito/coxa (a bola no
    // corpo, até um pouco acima do peito)
    const cab = j.cab && j.cab.tc === m.tick && j.cab.cabeceio ? j.cab : null;
    const okJ = cab ? cabecaNaBola(m, j) : (d <= 0.75 && b.p.y <= ACOES.cabeceio.alturaPeito[1] + 0.15);
    // disputa pelo alto (só na partida): na bola parada, o adversário mais perto que alcança (Etapa 4); no jogo corrido,
    // quem foi disputar (agendarDisputa) e chegou com a cabeça na bola
    let o = m.partida && b.p.y >= AEREO.yMin ? rivalNoAlto(m, j, bp) : null;
    // sem quem ia na bola alcançar, o rival que pulou só fica com ela com a cabeça desenhada nela de verdade (sem a folga de
    // chegar de raspão, que só vale para atrapalhar)
    if (!okJ && o && !bp && o.cab && puloAtivo(o, m.tick) && !cabecaNaBola(m, o)) o = null;
    if (!okJ && !o) return false;
    if (o) {
      // (item 28) a falta no duelo: com os corpos de cima DESENHADOS encostando, quem entra no outro (faltas.js faltaNoAlto) —
      // ninguém cabeceia, a bola segue o voo e o árbitro decide nas regras (o duelo conta, como na Opta)
      const folga = m.partida ? folgaCorpos(m, j, o) : null;
      const fa = m.partida && !m.faltaPendente ? faltaNoAlto(m, j, o, folga) : null;
      if (fa) {
        registrarFalta(m, fa);
        m.eventos.push({ tipo: 'disputaAerea', id: fa.cond, perdeu: fa.def, dono: j.id, bolaParada: bp, alcancou: okJ, p: 0, falta: true, folga });
        j.pedido = null; j.perdeuAlto = m.tick; o.pedido = null; o.perdeuAlto = m.tick;
        if (o.cond) o.cond.toque = null;
        return true;
      }
      const venceu = okJ && ganhaDisputa(m, j, o, bp);
      m.eventos.push({ tipo: 'disputaAerea', id: venceu ? j.id : o.id, perdeu: venceu ? o.id : j.id, dono: j.id, bolaParada: bp, alcancou: okJ, p: okJ ? m.pDisputa : 0, folga });
      if (!venceu) {
        // o rival ganhou (ou só ele alcançou): cabeceia; quem ia na bola não toca nela — nem logo depois, ainda no ar
        // (AEREO.perdeuSalto s: antes ele cabeceava a bola recém-afastada, colada nele, para o gol)
        j.pedido = null; j.perdeuAlto = m.tick;
        // jogo corrido, com a cabeça desenhada dele perto mas não na bola: um raspão (a bola desvia, perde força e sobe um
        // pouco) — o desenho não mostra um cabeceio limpo de longe
        if (!bp && o.cab && puloAtivo(o, m.tick) && !cabecaNaBola(m, o)) { raspao(m, o); return true; }
        // bola parada: afasta (como na Etapa 4); jogo corrido: a intenção dele (cabeceio.js; o botão do humano manda)
        const p0 = bp ? (o.pedido && o.pedido.tipo !== 'chute' ? o.pedido : { tipo: 'lancamento', forca: 0.8 })
          : (o.pedido && b.p.y > CABECEIO.alturaPedido ? o.pedido : intencaoCabeceio(m, o, 9) ?? { tipo: 'passe', forca: 0.5 });
        o.pedido = null; if (o.cond) o.cond.toque = null;
        if (!bp && okJ) o.disputa = m.tick; // ganhou disputando: o cabeceio sai mais impreciso
        executarCabeceio(m, o, p0);
        m.eventos.push({ tipo: 'cabeceio', id: o.id });
        return true;
      }
      j.disputa = m.tick; // ganhou disputando: o cabeceio sai mais impreciso (acoes.js)
    }
    if (cab) {
      // o botão manda (acima de CABECEIO.alturaPedido); sem botão, a intenção (cabeceio.js: a gol na área, afastar no meu
      // terço, passe no resto) — para a IA e para o humano que não apertou nada
      const p = (j.pedido && b.p.y > CABECEIO.alturaPedido ? j.pedido : null) ?? intencaoCabeceio(m, j, 9) ?? { tipo: 'passe', forca: 0.5 };
      j.pedido = null;
      executarCabeceio(m, j, p);
      m.eventos.push({ tipo: 'cabeceio', id: j.id });
      return true;
    }
    // domínio no peito/coxa: a bola morre e cai no pé, e o toque leva para onde o analógico manda
    const sobra = lerp(ACOES.dominioAereo.sobra[0], ACOES.dominioAereo.sobra[1], j.par.attr.controle / 100);
    const vRel = MD.hypot(b.v.x - j.vx, b.v.y, b.v.z - j.vz);
    b.v.x = j.vx + (b.v.x - j.vx) * sobra; b.v.z = j.vz + (b.v.z - j.vz) * sobra; b.v.y = 0; b.p.y = 0.11; b.rolando = true;
    const peD = peLivre(j, j.par.attr.pePreferido, true);
    executarToque(m, j, peD >= 0 ? peD : j.par.attr.pePreferido, 'dominio');
    m.eventos.push({ tipo: 'dominioAereo', id: j.id, altura: b.p.y, vChegada: vRel, sobra: vRel * sobra });
    registrarToque(m, j, 'peito');
    ganhouPosse(m, j);
    return true;
  }
  if (j.perdeuAlto != null && (m.tick - j.perdeuAlto) * PASSO < AEREO.perdeuSalto) return false;
  if (noArAgora(m, j)) return false; // no ar (pulo de outro cabeceio): não marca outro toque
  // partida: o goleiro do time vai sair nessa bola no alto ("deixa!"): o companheiro não vai nela (salvo o do humano)
  if (m.partida && (!ehControlado(m, j) || m.iaJoga?.[j.time]) && goleiroSaiNoAlto(m, j)) return false;
  // indo disputar o toque de um adversário (agendarDisputa): o pulo dele é o da disputa — não planeja outro por cima
  if (j.disputaAlta && m.tick <= j.disputaAlta.tc) return ESPERA;
  const peito = ACOES.cabeceio.alturaPeito[1];
  // de cabeça? Acima do peito, sempre; com botão, acima de CABECEIO.alturaPedido; sem botão, na altura do peito só para o
  // gol ou para afastar (cabeceio.js intencaoCabeceio). O pulo (e o tronco indo à bola) fica planejado já: a pose o desenha
  const querCabeca = y => y > peito || (y > CABECEIO.alturaPedido && !!(j.pedido || intencaoCabeceio(m, j, y)));
  let r = bolaAltaPassando(m, j, 60);
  if (r && (r.y > alcanceCabeceio(j) || r.y < 0.2)) r = null;
  if (r && !querCabeca(r.y)) {
    // peito/coxa: a bola passa nele (como antes)
    if (j.cab && j.cab.tc > m.tick && !j.cab.saiu) j.cab = null;
    c.toque = { tick: m.tick + r.i, pe: j.par.attr.pePreferido, bx: r.x, bz: r.z, tipo: 'aereo', y: r.y };
    return ESPERA;
  }
  // de cabeça: o 1º ponto da trajetória que ele alcança A TEMPO DE PULAR (correr até lá + contramovimento + subida) —
  // esperar a bola passar a 0,6 m dele (bolaAltaPassando) não deixava tempo para a subida. O controlado com o analógico
  // mexido só cabeceia a bola que passa nele (o humano decide para onde vai)
  const livre = !ehControlado(m, j) || !!m.iaJoga?.[j.time] || j.imag <= TROCA_AEREA.analogicoSolto;
  // (vai antes à bola de cabeça só quando vale: com botão, para o gol ou para afastar, ou com um adversário perto — a
  // disputa; sozinho no meio-campo ele espera a bola cair no peito/pé, como antes)
  const vale = y => y > CABECEIO.alturaPedido && (!!j.pedido || adversarioPerto(m, j, CABECEIO.disputaPerto)
    || (intencaoCabeceio(m, j, y)?.tipo ?? 'passe') !== 'passe');
  // (na bola parada quem defende ataca a bola na zona dele: AEREO.zonaBolaParada)
  const zona = m.voo && m.voo.bolaParada && m.voo.time !== j.time ? AEREO.zonaBolaParada : Infinity;
  let pc = livre ? pontoDeCabeceio(m, j, vale, zona) : null;
  // alguém já vai a esta bola de cabeça e chega antes (ou junto): não corro para ela também — o companheiro: os dois
  // corriam, o que chegava depois voltava (o vai e volta do teste-movimento subia) e amontoavam debaixo do cruzamento; o
  // adversário: a disputa com ele é a do agendarDisputa (quem chega primeiro a ela), não um 2º pulo por conta própria
  if (pc && !ehControlado(m, j) && alguemNoAlto(m, j, m.tick + pc.i + AEREO.juntoTicks)) pc = null;
  const q = pc ?? r;
  // (partida: a bola que já terá saído inteira do campo no contato não se cabeceia — contraprova de 14/10)
  if (!q || (m.partida && bolaForaEm(q.x, q.z)) || !planejarPulo(m, j, m.tick + q.i, q.x, q.y, q.z, q.ux ?? -MD.cos(j.rumo), q.uz ?? -MD.sin(j.rumo))) {
    // a cabeça não alcança: a bola na altura do peito ele ainda domina; mais alta, passa
    if (!r || r.y > peito) return false;
    c.toque = { tick: m.tick + r.i, pe: j.par.attr.pePreferido, bx: r.x, bz: r.z, tipo: 'aereo', y: r.y };
    return ESPERA;
  }
  c.toque = { tick: m.tick + q.i, pe: j.par.attr.pePreferido, bx: q.x, bz: q.z, tipo: 'aereo', y: q.y };
  if (m.partida && !(m.voo && m.voo.bolaParada)) agendarDisputa(m, j, j.cab);
  return ESPERA;
}

const N_CAB = 72; // ticks da trajetória olhados para o ponto do cabeceio (1,2 s)
/** A bola com o centro em (x, z) já passou INTEIRA da linha lateral ou da de fundo (Regra 9)? */
const bolaForaEm = (x, z) => Math.abs(x) > CAMPO.meioX + BOLA.raio || Math.abs(z) > CAMPO.meioZ + BOLA.raio;
const _pc = { i: 0, x: 0, y: 0, z: 0, ux: 0, uz: 0 };
/**
 * O 1º ponto da trajetória prevista da bola (conducao.js preverBola: a mesma física) em que j cabeceia a tempo: a bola
 * na altura da cabeça (querCabeca(y), até o alcance do pulo) e ele chega ao ponto do corpo (a bola CABECEIO.chega m à
 * frente) correndo e ainda pula (cabeceio.js preparoPulo) antes dela. Antes de a bola descer abaixo da cabeça. {i, x,
 * y, z, ux, uz} (reaproveitado) ou null. raioMax: só pontos a até isto do corpo (a zona do defensor na bola parada).
 */
function pontoDeCabeceio(m, j, querCabeca, raioMax = Infinity) {
  const b = m.bola;
  if (b.rolando || MD.hypot(b.p.x - j.x, b.p.z - j.z) > 30) return null;
  const pb = preverBola(b, N_CAB);
  const alc = alcanceCabeceio(j);
  let achou = -1;
  for (let i = 4; i <= N_CAB; i += 2) {
    if (pb.rol[i]) break;
    // (partida) a bola saiu inteira do campo (Regra 9) nesse ponto: dali em diante não há cabeceio — antes o jogador corria
    // para trás da linha de fundo, por dentro da rede, para cabecear a bola que ia para o tiro de meta
    if (m.partida && bolaForaEm(pb.xs[i], pb.zs[i])) break;
    const y = pb.ys[i];
    if (y > alc) continue;
    if (!querCabeca(y)) { if (y <= ACOES.cabeceio.alturaPeito[1]) break; continue; }
    let ux = pb.xs[i] - pb.xs[i - 1], uz = pb.zs[i] - pb.zs[i - 1];
    const l = MD.hypot(ux, uz);
    if (l < 1e-6) continue;
    ux /= l; uz /= l;
    const cx = pb.xs[i] + ux * CABECEIO.chega, cz = pb.zs[i] + uz * CABECEIO.chega;
    if (raioMax < Infinity && MD.hypot(cx - j.x, cz - j.z) > raioMax) continue;
    const t = tempoCorrida(j, cx, cz) + preparoPulo(subidaPara(y, CABECEIO.chega));
    if (t > i * PASSO) continue;
    // o 1º ponto que ele alcança a tempo; se a bola ainda está no limite do pulo, um pouco depois (até CABECEIO.desce s),
    // já descendo a uma altura confortável (CABECEIO.conforto m abaixo do alcance) — ataca a bola na descida
    if (achou < 0) achou = i;
    _pc.i = i; _pc.x = pb.xs[i]; _pc.y = y; _pc.z = pb.zs[i]; _pc.ux = ux; _pc.uz = uz;
    if (y <= alc - CABECEIO.conforto || (i - achou) * PASSO >= CABECEIO.desce) return _pc;
  }
  return achou >= 0 ? _pc : null;
}

/** Algum outro jogador (dos dois times) com o cabeceio planejado (toque aéreo marcado e o pulo) para o tick t ou antes? */
function alguemNoAlto(m, j, t) {
  for (const o of m.jogadores) {
    if (o === j || !o.cab || !o.cab.cabeceio || o.cab.tc > t || o.cab.tc < m.tick) continue;
    if (o.cond && o.cond.toque && o.cond.toque.tipo === 'aereo') return true;
  }
  return false;
}

/** Algum adversário de linha a até d m de j? */
function adversarioPerto(m, j, d) {
  for (const o of m.jogadores) {
    if (o.time === j.time || o.posicao === 'GOL' || o.papel === 'parado' || o.papel === 'marcador') continue;
    if (MD.hypot(o.x - j.x, o.z - j.z) <= d) return true;
  }
  return false;
}

/** Tempo (s) para j chegar correndo a (x, z): a velocidade que já leva na direção e a aceleração até a máxima (troca.js). */
function tempoCorrida(j, x, z) {
  const dx = x - j.x, dz = z - j.z, dist = MD.hypot(dx, dz);
  const d = Math.max(0, dist - 0.3);
  if (d <= 0) return 0;
  const vmax = j.par.vArrancada;
  const s0 = Math.max(0, Math.min(vmax, (j.vx * dx + j.vz * dz) / dist));
  const tAcel = (vmax - s0) / 7, dAcel = (s0 + vmax) / 2 * tAcel;
  return d <= dAcel ? d / Math.max((s0 + vmax) / 2, 1) : tAcel + (d - dAcel) / vmax;
}

/** j está na esquiva (item 80: o pulo por cima da perna do carrinho), do 1º tick no ar ao fim da folga depois do pouso (tf), no
 * passo que leva ao estado do tick t + 1? */
function esquivaSobre(j, t) {
  const c = j.cab;
  return !!c && c.esquiva === true && c.saiu && t + 1 > c.td && t + 1 <= c.tf;
}

/** O corpo de j anda pelo pulo do cabeceio no passo que leva ao estado do tick t (da saída ao pouso, inclusive)? */
function voando(j, t) {
  const c = j.cab;
  return !!c && c.saiu && t > c.td && t <= c.tp;
}

/**
 * Raspão na disputa pelo alto (jogo corrido): o rival chega de raspão e a bola desvia (AEREO.raspao: o quanto da
 * velocidade fica e o desvio, rad, sorteado pelo m.rng), subindo um pouco. Bola livre; o goleiro relê (m.desvio).
 */
function raspao(m, o) {
  const b = m.bola, R = AEREO.raspao;
  const a = normal(m.rng) * R.desvio, c = MD.cos(a), s = MD.sin(a);
  const vx = b.v.x * R.fica, vz = b.v.z * R.fica;
  b.v.x = vx * c - vz * s; b.v.z = vx * s + vz * c;
  b.v.y = Math.abs(b.v.y) * R.fica + R.sobe; b.rolando = false;
  m.voo = null;
  m.ultimoToque = { id: o.id, time: o.time, tick: m.tick };
  m.desvio = m.tick;
  registrarToque(m, o, 'corpo');
  m.eventos.push({ tipo: 'raspao', id: o.id });
}

/** j está no ar agora (pulo do cabeceio, entre a saída e o pouso)? */
function noArAgora(m, j) {
  const c = j.cab;
  return !!c && c.saiu && m.tick > c.td && m.tick < c.tp;
}

/**
 * Jogo corrido (partida): no cabeceio planejado de j, o adversário de linha que chega a até AEREO.vai m do ponto do contato
 * antes de sair do chão (com AEREO.folgaT s de folga) e alcança a bola vai disputar: corre para o lado do gol dele, colado
 * no ponto, e pula junto (o pulo dele desenhado, mesmo perdendo). O que chega mais depressa.
 */
function agendarDisputa(m, j, cab) {
  let mel = null, mt = Infinity;
  for (const o of m.jogadores) {
    if (o.time === j.time || o.posicao === 'GOL' || o.papel === 'parado' || o.papel === 'marcador' || o.carrinho) continue;
    if (o.disputaAlta && o.disputaAlta.contra === j.id && o.disputaAlta.tc === cab.tc) return; // já agendado
    if (o.cab && o.cab.tf >= m.tick) continue; // já num pulo
    if (o.cond && o.cond.toque && o.cond.toque.tipo === 'aereo') continue; // ele mesmo vai na bola (o toque dele)
    if (cab.by > alcanceCabeceio(o)) continue;
    const dist = Math.max(0, MD.hypot(cab.bx - o.x, cab.bz - o.z) - AEREO.vai);
    const t = dist / o.par.vArrancada;
    if (t + AEREO.folgaT > (cab.td - m.tick) * PASSO) continue;
    if (t < mt) { mt = t; mel = o; }
  }
  if (!mel) return;
  // ombro com ombro: quem ia na bola fica no ponto dele e o rival encosta do lado (CABECEIO.ombro m entre os centros, do
  // lado em que ele já está) — corpos no mesmo ponto se empurravam e um deles saía de baixo da bola
  let ux = cab.cx - cab.bx, uz = cab.cz - cab.bz;
  const l = MD.hypot(ux, uz);
  if (l > 1e-6) { ux /= l; uz /= l; } else { ux = MD.cos(j.rumo + Math.PI); uz = MD.sin(j.rumo + Math.PI); }
  let nx = -uz, nz = ux;
  if ((mel.x - cab.bx) * nx + (mel.z - cab.bz) * nz < 0) { nx = -nx; nz = -nz; }
  // o rival: CABECEIO.ombro m de lado e CABECEIO.recua m antes da bola na linha dela (a ~0,6 m de quem ia na bola: ombro
  // com ombro, sem os corpos se empurrarem), com a folga de chegar de raspão (AEREO.folgaRival)
  const o = CABECEIO.ombro, r = CABECEIO.chega + CABECEIO.recua;
  const pc = planejarPulo(m, mel, cab.tc, cab.bx, cab.by, cab.bz, ux, uz, nx * o - ux * r, nz * o - uz * r, CABECEIO.margem + AEREO.folgaRival);
  if (!pc) return;
  pc.cabeceio = false; // o pulo é dele; o contato é decidido no toque de j (rivalNoAlto)
  mel.disputaAlta = { tc: cab.tc, x: pc.cx, z: pc.cz, contra: j.id };
}

/**
 * Adversário de j que disputa a bola alta no toque dele (só na partida). Bola parada (Etapa 4): de linha, a ≤ AEREO.raio
 * m da bola e alcançando a altura dela; o mais perto. Jogo corrido: quem foi disputar com ele (agendarDisputa), a ≤
 * AEREO.raio m da bola e com a cabeça desenhada nela.
 */
function rivalNoAlto(m, j, bp) {
  const b = m.bola.p;
  let mel = null, dm = Infinity;
  for (const o of m.jogadores) {
    if (o.time === j.time || o.posicao === 'GOL' || o.papel === 'parado' || o.papel === 'marcador') continue;
    const d = MD.hypot(b.x - o.x, b.z - o.z);
    if (d > AEREO.raio) continue;
    if (bp) {
      if (b.y > alcanceCabeceio(o)) continue;
      // o controlado do humano ao alcance disputa (quem joga vê o próprio jogador subir); senão, o mais perto
      if (ehControlado(m, o)) return o;
      if (d < dm) { dm = d; mel = o; }
    } else {
      // jogo corrido: no pulo (agendarDisputa), com a cabeça desenhada perto da bola (AEREO.folgaRival a mais: ele
      // chega nela de raspão); sem pulo, só a bola que ele alcança de pé
      if (!(o.cab && puloAtivo(o, m.tick) ? cabecaNaBola(m, o, AEREO.folgaRival) : b.y <= CABECEIO.hyPe + CABECEIO.pescoco + CABECEIO.contato)) continue;
      if (d < dm) { dm = d; mel = o; }
    }
  }
  return mel;
}

/**
 * j (quem ia na bola) ganha a disputa pelo alto contra o? Logística (m.rng): a diferença de nota no alto; na bola parada,
 * o lado do gol (Etapa 4); no jogo corrido, quem está mais perto da bola no contato e, perto do gol de quem defende, o
 * lado do gol.
 */
function ganhaDisputa(m, j, o, bp) {
  const gx = ataca(m, o.time) * -CAMPO.meioX; // gol que o rival defende
  const oNoGol = MD.hypot(gx - o.x, o.z) < MD.hypot(gx - j.x, j.z);
  let x = AEREO.k * (notaAerea(j) - notaAerea(o)) / 100;
  if (bp) {
    x += oNoGol ? -AEREO.ladoGol : AEREO.ladoGol;
    // quem ataca a bola parada vem na corrida, no tempo da cobrança (AEREO.ataqueBolaParada)
    const tc = m.voo ? m.voo.time : -1;
    if (j.time === tc) x += AEREO.ataqueBolaParada; else if (o.time === tc) x -= AEREO.ataqueBolaParada;
  } else {
    const b = m.bola.p;
    // quem foi na bola escolheu o ponto e o tempo do pulo (a iniciativa); quem está mais perto dela chega antes
    x += AEREO.iniciativa + AEREO.kDist * (MD.hypot(b.x - o.x, b.z - o.z) - MD.hypot(b.x - j.x, b.z - j.z));
    // o lado do gol só conta perto do gol de quem defende (a área, a entrada dela)
    if (MD.hypot(gx - b.x, b.z) <= AEREO.ladoGolDist) x += oNoGol ? -AEREO.ladoGolRolando : AEREO.ladoGolRolando;
  }
  const p = 1 / (1 + MD.exp(-x));
  m.pDisputa = p; // (o evento da disputa leva a chance: diagnóstico)
  return uniforme(m.rng) < p;
}

/** O jogador ganhou a posse: o controle humano vai para ele (time humano). */
function ganhouPosse(m, j) {
  registrarToque(m, j, 'posse');
  // a retomada encerra o pedido de PRESSÃO do time (defesa.js: o toque de antes não volta a valer na próxima perda; o
  // encaixe e o PEGAR do goleiro, que não passam aqui, a pressaoPedida pega por m.possePorTime)
  encerrarPressao(m, j.time);
  if (m.humanos.includes(j.time) && m.controlado[j.time] !== j.id && assumirControle(m, j.time, j)) {
    m.eventos.push({ tipo: 'troca', id: j.id, auto: true });
  }
  j.recebe = null;
  m.voo = null;
  for (const t of m.humanos) {
    if (t === j.time) continue;
    // o outro time ganhou a bola: o humano vai para o jogador de linha mais perto dela — nunca por cima da escolha
    // manual (TROCAR) da jogada de defesa em andamento
    if (escolhaManual(m, t)) continue;
    // com o PRESSÃO segurado, quem foi chamado segue apertando o recebedor: o controle vai para o mais perto depois dele
    // (senão o humano, de analógico solto, ficava com o chamado e ele parava; outro partia do zero)
    const pc = pressaoPedida(m, t) ? m.pressaoHumano?.[t] : null;
    const chamado = pc && pc.ult >= 0 && m.tick - pc.ultTick <= 2 ? pc.ult : -1;
    let mel = null, dm = Infinity;
    for (const o of m.jogadores) {
      if (o.time !== t || o.posicao === 'GOL' || o.id === chamado || o.carrinho) continue;
      const d = MD.hypot(o.x - m.bola.p.x, o.z - m.bola.p.z);
      if (d < dm) { dm = d; mel = o; }
    }
    if (mel && m.controlado[t] !== mel.id && assumirControle(m, t, mel)) m.eventos.push({ tipo: 'troca', id: mel.id, auto: true });
  }
}

/** Jogador de linha que a IA move neste tick (não é o controlado nem um boneco do treino). */
function guiadoPelaIA(m, j) {
  return j.papel !== 'marcador' && j.papel !== 'parado' && !ehControlado(m, j);
}

/**
 * Quanto o tronco da IA sem a bola pode se afastar do sentido do movimento para olhar a bola, pela
 * velocidade: devagar, todo (até de costas); depois, só o que deixa a velocidade de lado em até
 * IA.olhaBola.vLado (ninguém corre de lado a 3 m/s — o passo lateral é curto); some na arrancada.
 */
function desvioOlhaBola(v) {
  const { vLivre, vLado, vSome } = IA.olhaBola;
  const lat = a => MD.asin(Math.min(1, vLado / a));
  if (v <= vLivre) return Math.PI;
  const v1 = vLivre * 1.5;
  if (v < v1) return lerp(Math.PI, lat(v1), (v - vLivre) / (v1 - vLivre));
  return lat(v) * clamp((vSome - v) / 1.0, 0, 1);
}

/**
 * Goleiro com a bola nas mãos: segura e repõe. Quem repõe sozinho: a IA (GOLEIRO.esperaIA); no treino e na demo (a IA
 * jogando pelo humano), o goleiro do humano depois de GOLEIRO.esperaHumano. Na PARTIDA o humano repõe quando quiser
 * (pedido do dono, 11/10: "eu não consigo mexer com o goleiro") — anda com a bola até a borda da área, PASSE rola curto,
 * LANÇAMENTO (ou CHUTE) é o chutão, ENFIADA solta a bola no chão para sair jogando com o pé — e a Regra 12.3 (mais de
 * 8 s: escanteio, partida.js) é o limite (o tiro de meta é com o pé, no chão: partida.js montarTiroDeMeta).
 */
function goleiroComBola(m, g) {
  // ainda no chão depois do encaixe no mergulho: levanta antes de repor
  if (mergulhoAtivo(g, m.tick + 1)) return;
  // de pé com a bola nas mãos: começa o relógio da Regra 12.3 (partida.js; só conta com a bola em jogo)
  if (g.segura && g.segura.dePe == null) g.segura.dePe = m.tick;
  const humano = ehControlado(m, g);
  const pr = m.parada && !m.parada.rolou ? m.parada : null;
  const livre = humano && m.partida && !m.iaJoga?.[g.time];
  // partida com a bola rolando: a reposição com o gesto (C5; o treino e a bola parada seguem como eram)
  if (m.partida && !pr) { reposicaoPartida(m, g, humano, livre); return; }
  if (!livre) {
    // IA: repõe depois de 1,5 s. Treino e demo: se o humano não apertar botão de ação (nem estiver carregando um), a IA
    // repõe por ele depois de GOLEIRO.esperaHumano — antes o goleiro ficava com a bola para sempre: "trava"
    const espera = Math.round((humano ? GOLEIRO.esperaHumano : GOLEIRO.esperaIA) / PASSO);
    if (!g.pedido && !g.carga && m.tick - (g.segura?.desde ?? m.tick) > espera) {
      // lança para o companheiro mais adiantado ou na direção do analógico/do corpo
      // para a frente, sem o analógico: quem não sabe repor mexe justamente o analógico (para o próprio
      // gol o goleiro pegava a própria reposição de novo, em laço)
      g.pedido = { tipo: 'lancamento', forca: 0.7, mod: false, tick: m.tick, dir: { x: ataca(m, g.time), z: 0 } };
    }
  }
  if (g.pedido && m.tick - (g.segura?.desde ?? m.tick) > 20) {
    if (livre && !pr) {
      // ENFIADA: solta a bola no chão e sai jogando com o pé (Regra 12.2: não pega de novo com a mão antes de outro tocar)
      if (g.pedido.tipo === 'enfiada') { soltarNoChao(m, g); return; }
      // CHUTE com a bola nas mãos: o chutão (bate-pronto), o mesmo do LANÇAMENTO
      if (g.pedido.tipo === 'chute') g.pedido.tipo = 'lancamento';
    }
    soltarDaMao(m, g);
    const b = m.bola;
    b.p.x = g.x + MD.cos(g.rumo) * 0.45; b.p.z = g.z + MD.sin(g.rumo) * 0.45;
    if (m.partida) bolaAquemDaLinha(m, g, b);
    executarAcao(m, g, g.par.attr.pePreferido, false);
    g.miraAuto = null;
    // sem recebedor (bola no espaço), o humano não fica controlando o goleiro sem a bola: o controle vai para o
    // jogador de linha mais perto de onde ela cai
    if (ehControlado(m, g)) {
      const a = m.voo?.alvo ?? b.p;
      let mel = null, dm = Infinity;
      for (const o of m.jogadores) {
        if (o.time !== g.time || o.posicao === 'GOL' || o.carrinho) continue;
        const d = MD.hypot(o.x - a.x, o.z - a.z);
        if (d < dm) { dm = d; mel = o; }
      }
      if (mel && assumirControle(m, g.time, mel)) m.eventos.push({ tipo: 'troca', id: mel.id, auto: true });
    }
  }
}

/**
 * Reposição com a bola nas mãos na partida (C5, item 16 da FILA; contrato "Reposição do goleiro com a mão"; reposicao.js).
 * A IA (e a demo / o treino pelo humano: m.iaJoga) espera GOLEIRO.esperaIA (esperaHumano) s e escolhe pela pressão: o
 * arremesso para o companheiro LIVRE que acoes.js alvoReposicao acha (rola até GOLEIRO.reposicao.rolarMax m; acima, por cima
 * do ombro) ou o chutão. O humano: PASSE = arremesso (rola; por cima acima de rolarMax m ou com a barra até ombroForca),
 * LANÇAMENTO = bate-pronto, CHUTE = chutão, ENFIADA = a bola no chão (soltarNoChao). A direção é a do aperto (no máximo
 * reposicao.virarMax rad do ataque: nunca para o próprio gol). O gesto leva a bola até a soltura (andamentoReposicao).
 */
function reposicaoPartida(m, g, humano, livre) {
  const ar = reposicaoAtiva(m, g);
  if (ar) { g.pedido = null; g.carga = null; andamentoReposicao(m, g, ar); return; }
  const desde = g.segura?.desde ?? m.tick;
  if (!livre) {
    const espera = Math.round((humano ? GOLEIRO.esperaHumano : GOLEIRO.esperaIA) / PASSO);
    if (!(m.tick - desde > espera)) return;
    g.pedido = null; g.carga = null;
    const C = GOLEIRO.reposicao, lado = ataca(m, g.time);
    const r = alvoReposicao(m, g, { x: lado, z: 0 }, true);
    if (r) {
      const dx = r.x - g.x, dz = r.z - g.z, L = MD.hypot(dx, dz) || 1;
      iniciarReposicao(m, g, { tipo: L <= C.rolarMax ? 'rolar' : 'ombro', para: r.id, dx: dx / L, dz: dz / L, L, forca: 0.7, gx: linhaDoGol(m, g) });
    } else iniciarReposicao(m, g, { tipo: 'chutao', para: null, dx: lado, dz: 0, L: 0, forca: 0.7, gx: linhaDoGol(m, g) });
    return;
  }
  if (!g.pedido || !(m.tick - desde > 20)) return;
  const p = g.pedido;
  // ENFIADA: solta a bola no chão e sai jogando com o pé (Regra 12.2: não pega de novo com a mão antes de outro tocar)
  if (p.tipo === 'enfiada') { soltarNoChao(m, g); return; }
  const C = GOLEIRO.reposicao, lado = ataca(m, g.time);
  let d = direcaoPedida(g);
  // nunca para trás: no máximo virarMax do ataque (para o próprio gol a bola entrava no gol ou voltava para ele)
  const a0 = MD.atan2(0, lado), a = MD.atan2(d.z, d.x), da = difAng(a0, a);
  if (Math.abs(da) > C.virarMax) { const aa = a0 + Math.sign(da) * C.virarMax; d = { x: MD.cos(aa), z: MD.sin(aa) }; }
  g.pedido = null;
  if (p.tipo === 'passe') {
    const r = alvoReposicao(m, g, d, false);
    const L = r ? MD.hypot(r.x - g.x, r.z - g.z) : lerp(C.dHumano[0], C.dHumano[1], p.forca);
    const dx = r ? (r.x - g.x) / L : d.x, dz = r ? (r.z - g.z) / L : d.z;
    iniciarReposicao(m, g, { tipo: L > C.rolarMax || p.forca >= C.ombroForca ? 'ombro' : 'rolar', para: r ? r.id : null, dx, dz, L, forca: p.forca, gx: linhaDoGol(m, g) });
  } else iniciarReposicao(m, g, { tipo: p.tipo === 'chute' ? 'chutao' : 'bate', para: null, dx: d.x, dz: d.z, L: 0, forca: p.forca, gx: linhaDoGol(m, g) });
}

/**
 * O gesto em andamento (reposicao.js): no tick da soltura o arremesso sai (acoes.js arremessoGoleiro) ou a bola cai das mãos
 * (o ponto guardado em ar.s); no tick do chute, o bate-pronto/chutão (o LANÇAMENTO de sempre, com a direção do aperto).
 */
function andamentoReposicao(m, g, ar) {
  const b = m.bola, chuta = chutaDaMao(ar.tipo);
  if (chuta && !ar.s && m.tick >= ar.solta) {
    if (m.partida) bolaAquemDaLinha(m, g, b);
    ar.s = { x: b.p.x, y: b.p.y, z: b.p.z };
    if (m.tick < ar.chuta) return;
  }
  if (m.tick < (chuta ? ar.chuta : ar.solta)) return;
  ar.feito = m.tick;
  m.naMao = null; g.segura = null; b.rolando = false;
  if (m.partida) bolaAquemDaLinha(m, g, b);
  let para = null;
  if (chuta) {
    g.pedido = { tipo: 'lancamento', forca: ar.forca, mod: false, tick: m.tick, dir: { x: ar.dx, z: ar.dz }, repos: ar.tipo };
    executarAcao(m, g, ar.pe, false);
    g.miraAuto = null;
    para = m.voo?.para ?? null;
  } else {
    const r = ar.para != null ? m.jogadores.find(o => o.id === ar.para && o.time === g.time) ?? null : null;
    arremessoGoleiro(m, g, ar, r);
    para = r ? r.id : null;
  }
  m.eventos.push({ tipo: 'reposicao', id: g.id, modo: ar.tipo, para });
  // sem recebedor (bola no espaço), o humano não fica controlando o goleiro sem a bola: o controle vai para o jogador de
  // linha mais perto de onde ela cai (como antes)
  if (ehControlado(m, g)) {
    const a = m.voo?.alvo ?? b.p;
    let mel = null, dm = Infinity;
    for (const o of m.jogadores) {
      if (o.time !== g.time || o.posicao === 'GOL' || o.carrinho) continue;
      const d = MD.hypot(o.x - a.x, o.z - a.z);
      if (d < dm) { dm = d; mel = o; }
    }
    if (mel && assumirControle(m, g.time, mel)) m.eventos.push({ tipo: 'troca', id: mel.id, auto: true });
  }
}

/** A bola do gesto da reposição (reposicao.js bolaReposicao, no fim deste passo): sem física, sem giro. */
function bolaNaReposicao(m, g, ar) {
  const b = m.bola;
  bolaReposicao(g, ar, m.tick + 1, _br);
  b.p.x = _br.x; b.p.y = _br.y; b.p.z = _br.z;
  b.v.x = 0; b.v.y = _br.vy; b.v.z = 0; b.w.x = 0; b.w.y = 0; b.w.z = 0;
  b.rolando = false;
}
const _br = { x: 0, y: 0, z: 0, vy: 0 };

/** ENFIADA com a bola nas mãos (partida): a bola no chão, no pé dele, e ele sai jogando (o "Drop Ball" do EA FC). */
function soltarNoChao(m, g) {
  soltarDaMao(m, g);
  const b = m.bola;
  b.p.x = g.x + MD.cos(g.rumo) * CONDUCAO.ofsFrente.curta; b.p.z = g.z + MD.sin(g.rumo) * CONDUCAO.ofsFrente.curta;
  bolaAquemDaLinha(m, g, b);
  b.v.x = 0; b.v.y = 0; b.v.z = 0; b.w.x = 0; b.w.y = 0; b.w.z = 0; b.rolando = true;
  m.posse = g.id;
  g.pedido = null; g.carga = null; g.miraAuto = null;
  const c = g.cond;
  if (c) { c.toque = null; c.ref = null; c.busca = false; c.longeDesde = -1; }
  estadoMao(m).soltou = g.id;
  m.eventos.push({ tipo: 'soltou', id: g.id });
}

/**
 * Partida: a bola que sai das mãos do goleiro (reposição, ENFIADA) nunca fica além da linha do próprio gol — no máximo a
 * GOLEIRO.soltaLinha m dela, do lado do campo. Com o humano andando com a bola nas mãos ele pode ficar de frente para o
 * gol: colado na linha (encaixe em cima dela), a bola caía dentro do gol (gol contra na hora — contraprova).
 */
function bolaAquemDaLinha(m, g, b) {
  const gx = linhaDoGol(m, g), s = gx > 0 ? 1 : -1;
  if ((gx - b.p.x) * s < GOLEIRO.soltaLinha) b.p.x = gx - s * GOLEIRO.soltaLinha;
}

/** Defesa automática do goleiro em andamento (chute lido, mergulho/salto/defesa em pé desenhados). */
function defesaDoGoleiro(m, j) {
  const d = j.defesa;
  return (d && !d.fora && d.sucesso !== undefined && m.tick < d.tick + 6) || mergulhoAtivo(j, m.tick + 1);
}

/**
 * O goleiro anda pela locomoção de jogador de linha neste tick (e não pela IA do goleiro, movimentoGoleiro)?
 * Treino: só o controlado com a bola no pé (como antes). Partida (a defesa automática — chute lido, mergulho — vem antes):
 * com a bola no pé; indo com o pé à bola que não pode pegar (goleiroNoPe); e o do humano sem a bola, com o analógico
 * mexido (pedido do dono, 11/10: "eu não consigo mexer com o goleiro"; o analógico solto devolve a posição à IA).
 */
function goleiroComoLinha(m, j) {
  if (ehControlado(m, j) && m.naMao !== j.id && m.posse === j.id) return true;
  if (!m.partida || m.naMao === j.id || defesaDoGoleiro(m, j)) return false;
  // pênalti montado (Regra 14): o analógico escolhe o lado (partida.js rolou: j.palpite) e dá o passo para ele, na linha —
  // no máximo GOLEIRO.penalti.passo m do meio (partida.js restricaoPenalti; antes andava até a trave e o lado certo virava
  // errado; congelado no meio, o lado certo escolhido no fim defendia menos que na main: 7 → 4 em 38, teste-botoes B6d).
  // Sem canto escolhido (para o batedor, para o gol: partida.js ladoPenaltiHumano = 0) ele fica com a IA do goleiro, no
  // meio, como com o analógico solto (antes andava na diagonal até o passo sem ter escolhido: teste-botoes B6e)
  const pr = m.parada;
  if (pr && !pr.rolou && pr.tipo === 'penalti' && pr.time !== j.time && ehControlado(m, j) && !m.iaJoga?.[j.time]) {
    return ladoPenaltiHumano(j) !== 0;
  }
  if (ehControlado(m, j) && !m.iaJoga?.[j.time]) return m.posse === j.id || j.imag > 0 || goleiroNoPe(m, j);
  return goleiroNoPe(m, j);
}

/**
 * Goleiro do humano com a bola nas mãos (partida): anda pelo analógico (até GOLEIRO.maoAnda.v m/s; com CORRER, vCorrer)
 * e a parede da área (regras-goleiro.js paredeAreaMao) o segura antes da linha — ele nunca sai da área com a bola na mão.
 */
function andarComBolaNaMao(m, j) {
  const A = GOLEIRO.maoAnda;
  const mv = movimentoBase(j, j.ix, j.iz, j.imag, j.botoes, false, j.rumo, null);
  mv.vel = Math.min(mv.vel, (j.botoes & BOTAO.CORRER) ? A.vCorrer : A.v);
  const out = paredeAreaMao(m, j, mv);
  // colado na linha do gol (encaixe em cima dela) ele não vira para o gol com a bola nas mãos: a bola, GOLEIRO.bolaMao.frente
  // m à frente do corpo, passaria a linha — gol contra só por virar (contraprova). O rumo pedido fica no arco em que a
  // mão fica a ≥ GOLEIRO.soltaLinha m aquém da linha
  const gx = linhaDoGol(m, j), s = gx > 0 ? 1 : -1, u = (gx - j.x) * s;
  const k = (u - GOLEIRO.soltaLinha) / GOLEIRO.bolaMao.frente; // máximo de cos(rumo)·s (a componente para o gol)
  if (k < 1 && MD.cos(out.rumoAlvo) * s > k) {
    const kk = Math.max(-1, k), sz = MD.sin(out.rumoAlvo) >= 0 ? 1 : -1;
    return { ...out, rumoAlvo: MD.atan2(sz * Math.sqrt(1 - kk * kk), s * kk) };
  }
  return out;
}

/**
 * PEGAR (partida; borda do botão, goleiro do humano com a bola no pé ou solta e devagar — até GOLEIRO.pegaVMax m/s —
 * ao alcance — GOLEIRO.pegaPe m —, na área):
 * com a mão permitida, a bola vai para as mãos ("pegou"); com o recuo, o lateral de companheiro ou a bola que ele soltou,
 * é a infração da Regra 12.2 — tiro livre INDIRETO do adversário (partida.js, m.infracaoMao). Fora da área não faz nada
 * (a mão lá é a de qualquer jogador).
 */
function pegarDoHumano(m) {
  for (const t of m.humanos) {
    const g = jogadorPorId(m, m.controlado[t]);
    if (!g || g.posicao !== 'GOL' || m.naMao != null || (m.parada && !m.parada.rolou)) continue;
    if (!((g.botoes & BOTAO.PEGAR) && !(g.botoesAnt & BOTAO.PEGAR))) continue;
    if (m.posse != null && m.posse !== g.id) continue;
    const b = m.bola;
    if (b.p.y > 1.2 || MD.hypot(b.p.x - g.x, b.p.z - g.z) > GOLEIRO.pegaPe) continue;
    // a bola rápida que passa (chute, passe) não: só a do pé ou a solta e devagar (a defesa é a automática)
    if (m.posse !== g.id && MD.hypot(b.v.x, b.v.y, b.v.z) > GOLEIRO.pegaVMax) continue;
    if (!naPropriaArea(m, g, b.p.x, b.p.z)) continue;
    if (maoPermitida(m, g, b.p.x, b.p.z)) {
      m.naMao = g.id; m.posse = g.id; g.segura = { desde: m.tick };
      b.v.x = 0; b.v.y = 0; b.v.z = 0; m.voo = null;
      if (g.cond) { g.cond.toque = null; g.cond.busca = false; }
      m.eventos.push({ tipo: 'defesa', id: g.id, modo: 'pegou' });
      registrarToque(m, g, 'defesa');
      continue;
    }
    // mão onde não podia: o árbitro apita na hora (a bola no ponto do toque)
    m.infracaoMao = { id: g.id, x: b.p.x, z: b.p.z, motivo: motivoSemMao(m, g, b.p.x, b.p.z) ?? 'recuo' };
    m.eventos.push({ tipo: 'maoGoleiro', id: g.id, motivo: m.infracaoMao.motivo });
  }
}

/** Gol: a bola passou inteira da linha entre as traves e por baixo do travessão. */
function verificarGol(m) {
  const b = m.bola;
  if (m.golTick != null) return;
  const R = 0.11;
  if (Math.abs(b.p.x) < CAMPO.meioX + R) return;
  // atrás do véu não é gol (a bola que escorrega por trás da rede fica lá)
  if (Math.abs(b.p.x) - CAMPO.meioX > profundidadeVeu(b.p.y < 0 ? 0 : b.p.y)) return;
  if (Math.abs(b.p.z) >= CAMPO.gol.largura / 2 || b.p.y >= CAMPO.gol.altura) return;
  const ladoGol = b.p.x > 0 ? 1 : -1;
  // marca quem ataca esse lado
  let time = 0;
  for (const t of Object.keys(m.ataca)) if (m.ataca[t] === ladoGol) time = +t;
  m.placar[time] = (m.placar[time] ?? 0) + 1;
  m.golTick = m.tick;
  m.stats.gols++;
  m.eventos.push({ tipo: 'gol', time, autor: m.ultimoToque?.id ?? null });
}

/** TROCAR (borda do botão): passa o controle para quem chega antes no caminho do condutor. */
function trocarJogador(m, entradas) {
  for (const t of m.humanos) {
    const melhor = candidatoTroca(m, t);
    m.proximaTroca[t] = melhor ? melhor.id : null;
    const j = jogadorPorId(m, m.controlado[t]);
    if (!j) continue;
    // a borda do botão é do TIME (não do jogador): segurar TROCAR troca uma vez só
    const agora = m.botoesTimeAgora[t] ?? 0, antes = m.botoesTimeAnt[t] ?? 0;
    const apertou = (agora & BOTAO.TROCAR) && !(antes & BOTAO.TROCAR);
    // partida: TROCAR segurado GOLEIRO.trocarGoleiro s leva o controle ao goleiro (o "Switch to Goalkeeper" do EA FC;
    // pedido do dono, 11/10: "eu não consigo mexer com o goleiro") — o toque curto continua trocando como antes
    if (m.partida) {
      const st = (m.trocarDesde ??= {});
      if (apertou) st[t] = m.tick;
      else if (!(agora & BOTAO.TROCAR)) st[t] = -1;
      if (st[t] >= 0 && m.tick - st[t] === Math.round(GOLEIRO.trocarGoleiro / PASSO)) {
        const g = m.jogadores.find(o => o.time === t && o.posicao === 'GOL');
        if (g && m.controlado[t] !== g.id && !(m.posse === j.id && m.naMao !== j.id) && assumirControle(m, t, g)) {
          (m.trocaManual ??= {})[t] = { tick: m.tick, id: g.id, goleiro: true };
          m.eventos.push({ tipo: 'troca', id: g.id, goleiro: true });
          continue;
        }
      }
    }
    // com a bola no pé o TROCAR não tira o controle de quem conduz; com a bola nas mãos do
    // goleiro, TROCAR passa o controle para um jogador de linha e a IA repõe
    const comBola = m.posse === j.id && m.naMao !== j.id;
    if (apertou && !comBola && melhor && melhor.id !== j.id && assumirControle(m, t, melhor)) {
      (m.trocaManual ??= {})[t] = { tick: m.tick, id: melhor.id, goleiro: false };
      m.eventos.push({ tipo: 'troca', id: melhor.id });
    }
  }
}

/** Melhor candidato à troca: quem chega antes num ponto entre a bola e o meu gol. */
export function candidatoTroca(m, t) {
  const b = m.bola;
  const lado = ataca(m, t);
  const meuGol = -lado * CAMPO.meioX;
  const gx = meuGol - b.p.x, gz = -b.p.z;
  const g = MD.hypot(gx, gz) || 1;
  const px = b.p.x + (gx / g) * 2.5, pz = b.p.z + (gz / g) * 2.5;
  let mel = null, mt = Infinity;
  for (const o of m.jogadores) {
    if (o.time !== t || o.posicao === 'GOL' || o.id === m.controlado[t]) continue;
    // quem está parado (na barreira, cobrador) ou é o marcador do treino não recebe o controle: a simulação não lê a
    // entrada dele — o TROCAR na barreira dava um zagueiro que não andava com o analógico
    if (o.papel === 'parado' || o.papel === 'marcador') continue;
    if (o.carrinho) continue; // no carrinho (deitado; carrinho.js): não recebe o controle
    const d = MD.hypot(o.x - px, o.z - pz);
    // chega antes = distância / velocidade de arrancada, com bônus para quem já corre para lá
    const v = Math.max(1, (o.vx * (px - o.x) + o.vz * (pz - o.z)) / Math.max(d, 1e-6));
    const tt = d / o.par.vArrancada - Math.min(0.4, v * 0.04);
    if (tt < mt) { mt = tt; mel = o; }
  }
  return mel;
}

// ---------------------------------------------------------------- determinismo

const _buf = new DataView(new ArrayBuffer(8));
/** Mistura um número (float64) no hash FNV-1a (usada também por escalacao.js e partida.js). */
export function misturarHash(h, x) {
  return misturar(h, x);
}
function misturar(h, x) {
  _buf.setFloat64(0, x);
  for (let i = 0; i < 8; i++) {
    h ^= _buf.getUint8(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/** Hash FNV-1a do estado relevante (bola, corpos, pés, posse, gerador). */
export function hashMundo(m) {
  let h = 2166136261 >>> 0;
  const b = m.bola;
  for (const v of [b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z, b.w.x, b.w.y, b.w.z, b.q.x, b.q.y, b.q.z, b.q.w]) h = misturar(h, v);
  for (const j of m.jogadores) {
    for (const v of [j.x, j.z, j.vx, j.vz, j.rumo, j.giro, j.fase, j.pes[0].x, j.pes[0].z, j.pes[1].x, j.pes[1].z]) h = misturar(h, v);
  }
  h = misturar(h, m.posse ?? -1);
  h = misturar(h, m.naMao ?? -1);
  for (const t of Object.keys(m.placar ?? {})) h = misturar(h, m.placar[t]);
  for (const t of Object.keys(m.controlado ?? {})) h = misturar(h, m.controlado[t]);
  h = misturar(h, m.tick);
  for (const s of m.rng.s) h = misturar(h, s);
  // Etapa 3: escalação, formação, tática, relógio e parada (só na partida: o hash do treino não muda)
  if (m.times) { h = misturarTimes(h, m); h = misturarPartida(h, m); }
  return h >>> 0;
}

/** Cópia profunda do mundo (replay, previsão, comparação). */
export function copiarMundo(m) {
  return structuredClone(m);
}
