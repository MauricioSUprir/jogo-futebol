// Online 1×1 — a parte da PÁGINA (DOM): o transporte (a MessagePort que o Total Match entrega, ou um BroadcastChannel nos
// testes), os avisos na tela (aguardando, instável, pausado, W.O., dessincronia) e a pausa combinada. A lógica da
// sessão é a de js/online.js (puro); o laço que roda os passos fica no main.js (quadroOnline). Carregado por import
// dinâmico só com o pedido do TM modo "online" (ou ?online=<sala>&transporte=bc&lado=0|1 nos testes).
//
// Porta do TM (protocolo no topo de legacy-total-match/js/online3d.js, seção 5): o quadro manda 'tm3d:pronto' (ponte-tm.js)
// e recebe {tipo: 'tm3d:porta', porta} — nela chegam {t:'j', b} (pacote do jogo), {t:'c', m} (controle) e {t:'estado', ...};
// saem {t:'j', b} (transferido), {t:'c', m}, {t:'religar'} e {t:'estado?'}.
import * as O from './online.js';
import { aoTocar } from './toque-botao.js';

// A tela antes do jogo (item 64; contrato "Tela antes do jogo (item 64)" no CONTRATOS.md): a FASE de cada lado vai no byte 19 do
// pacote (o `estado`), em bits definidos AQUI — o online.js (entrada do fecho do hash) fica intocado; os bits 0–2 continuam os
// dele (30 qps, menu, aba escondida). Todo pacote leva a fase: o canal do jogo é sem ordem e sem reenvio, mas a fase só avança
// (tela → pronto → pré-jogo → jogo), então a do outro é o MAIOR valor já recebido — um pacote velho não desfaz nada.
export const E_TELA = 8, E_PRONTO = 16, E_PREJOGO = 32;
// Item 30: E_CENA = este lado segura a SUA simulação por uma cena local (a substituição, o replay, a comemoração no gol + 149):
// o outro, parado esperando, diz "{nome} ainda está vendo a cena." em vez de "A conexão parou" (os pacotes chegam: a conexão
// não parou). Só texto: a fase continua a do jogo (faseDoEstado não o lê) e o online.js não o lê.
export const E_CENA = 64;
// O par do Modo Leilão (PR 5 do Leilão; o pedido traz online.simular): E_SIMULAR = este lado escolheu "Simular partida" na tela antes
// do jogo. Quem recebe sai também (ao.simular), e os dois voltam ao TM com 'tm3d:sair' {motivo: 'simular'} — o TM grava o simulado
// com a semente, uma vez. Também vai pelo canal de controle ({tipo: 'simular'}, confiável); o bit cobre a mensagem perdida. Só a
// página lê (faseDoEstado e o online.js não).
export const E_SIMULAR = 128;
/** A fase (0 tela, 1 pronto, 2 pré-jogo, 3 jogo) pelo byte de estado de um pacote. */
export function faseDoEstado(e) {
  if (e & E_PREJOGO) return 2;
  if (e & E_TELA) return e & E_PRONTO ? 1 : 0;
  return 3;
}

/**
 * A cena de substituição no online (item 30): a escolha do ANFITRIÃO (lado 0) vale nos dois aparelhos. minha = a regra local
 * (?substituicao, a preferência salva, desligada nos testes automatizados, o padrão); doAnfitriao = o `subst` da mensagem
 * 'opcoes' dele (undefined = ainda não chegou). O convidado sem a mensagem fica com "só a faixa": a cena é só desenho, então
 * a diferença nunca dessincroniza — no máximo um aparelho espera o outro.
 */
export function substOnline(lado, minha, doAnfitriao) {
  if (lado !== 1) return !!minha;
  return typeof doAnfitriao === 'boolean' ? doAnfitriao : false;
}

/**
 * O texto de baixo do aviso de espera (puro). o = {nomeOutro, faseRemota (-1 sem pacote), estadoRemoto (o byte 19 do último
 * pacote), ultimoPacote (null = nenhum pacote do outro ainda), semPacoteMs}; longa = a espera já passou de AGUARDANDO_MS (o
 * estado 'aguardando' do online.js; na curta, sem motivo conhecido, nada). Com os pacotes do outro chegando, o motivo dele —
 * antes do jogo, no pré-jogo, vendo uma cena (E_CENA) ou, na espera longa, "ainda não voltou ao jogo" (o celular em pé) —;
 * "A conexão parou" só sem pacote há AGUARDANDO_MS (antes ela aparecia em toda espera longa: a do replay, da comemoração e
 * da cena de substituição do outro).
 */
export function textoEspera(o, longa) {
  if (o.ultimoPacote == null) return longa ? 'O outro aparelho ainda está abrindo a partida.' : '';
  if (o.semPacoteMs >= O.AGUARDANDO_MS) return longa ? 'A conexão parou. Se não voltar, vocês podem encerrar.' : '';
  if (o.faseRemota === 0 || o.faseRemota === 1) return `${o.nomeOutro} ainda está antes do jogo.`;
  if (o.faseRemota === 2) return `${o.nomeOutro} ainda está no pré-jogo.`;
  if (o.estadoRemoto & E_CENA) return `${o.nomeOutro} ainda está vendo a cena.`;
  return longa ? `${o.nomeOutro} ainda não voltou ao jogo.` : '';
}

/**
 * A marca E_CENA do pacote deste quadro (pura; item 30). pend = a do quadro anterior; cena = segurei a MINHA simulação por uma
 * cena neste quadro (no começo dele ou no fim); rodou = os passos rodados neste quadro. A marca vale do quadro da cena até o 1º
 * passo rodado DEPOIS dela: o quadro em que a cena acaba (e um seguinte sem passo) manda o pacote sem entrada nova — sem a marca,
 * o outro, esperando, piscava "ainda não voltou ao jogo" entre "ainda está vendo a cena" e o aviso sumir. (A página tira a marca
 * com a minha pausa e o celular em pé: a cena congela e eu não a estou vendo.)
 */
export function marcaCena(pend, cena, rodou) {
  return !!cena || (!!pend && !(rodou > 0));
}

/**
 * O estado da conexão para o aviso deste quadro (puro; item 30). c = o do online.js estadoConexao; pode = a entrada do outro para
 * o meu próximo passo já chegou (online.js podePassar). O `paradoDesde` só zera no fim do quadro, depois do passo: com a entrada
 * já aqui a espera acabou — sem isto o aviso ficava mais um quadro, com o texto do pacote novo (o que chega depois da cena do
 * outro já não tem a marca dela: "ainda não voltou ao jogo" piscava). Sem pacote há AGUARDANDO_MS continua 'aguardando'.
 */
export function conexaoNoQuadro(c, pode) {
  if (!pode || !(c.paradoMs > 0)) return c;
  const sp = c.semPacoteMs;
  return { estado: sp >= O.AGUARDANDO_MS ? 'aguardando' : sp >= O.INSTAVEL_MS ? 'instavel' : 'ok', paradoMs: 0, semPacoteMs: sp };
}

/**
 * O W.O. que um acontecimento do outro dá (puro; a revisão do PR 5 do Leilão): o abandono — o "Sair da partida" dele — é 'saiu',
 * só antes do apito (com ctx.fim o placar de verdade vale: nada); a ligação fechada é 'caiu' e 90 s sem pacote, 'sumiu'. O motivo
 * vai ao TM no `online.wo`: o Online 3D da sala dá o W.O. em todos; o par do Leilão, só no 'saiu' (os outros, o simulado).
 */
export function woDe(evento, ctx = {}) {
  if (evento === 'abandono') return ctx.fim ? null : 'saiu';
  if (evento === 'fechado') return 'caiu';
  if (evento === 'sumiu') return 'sumiu';
  return null;
}
/** Os textos da ligação que fechou no meio (puro): [título, linha de baixo, botão do 90 s sem pacote]. quedaSimula = o par do Leilão. */
export function textosQueda(quedaSimula, nomeOutro) {
  return quedaSimula ? [`A ligação com ${nomeOutro} caiu.`, 'A partida vai ser simulada.', 'Encerrar e simular a partida']
    : [`${nomeOutro} saiu da partida.`, 'Vitória por W.O.', 'Encerrar com vitória por W.O.'];
}

// ------------------------------------------------------------------ a volta depois de recarregar (item 44; contrato "Online 1×1")
// Quem recarrega a página no meio da partida volta a ela: o aparelho novo pede o log ('retomar', pelo canal confiável), quem ficou
// responde ('log': online.js logDaSessao → logParaTexto; ou 'logNao' com a partida encerrada), o novo refaz os passos sem desenhar
// (o main.js) mandando o andamento ('voltando' {p}) e avisa que voltou ('retomado'). Quem ficou PARA esperando (o lockstep) e vê
// o aviso: a ligação caiu e o prazo de VOLTA_MS sem W.O.; o outro voltando, com o andamento. Na porta do TM a mensagem só chega
// depois de o TM conferir quem voltou (a conta e a chave da partida: legacy-total-match/js/online3d.js); nos testes (o
// BroadcastChannel), qualquer aba da sala.
/** O prazo (ms) em que quem ficou espera o outro voltar SEM o W.O. (depois dele, o W.O. de sempre e o "Esperar mais"). */
export const VOLTA_MS = 90000;
/** Sem notícia do outro voltando (o 'voltando') por esse tempo: ele caiu de novo — a espera volta a ser a da queda. */
export const VOLTA_SILENCIO_MS = 20000;
/** Quem volta pede o log a cada PEDIDO_MS e desiste depois de PEDIDO_PRAZO_MS sem resposta. */
export const PEDIDO_MS = 1000, PEDIDO_PRAZO_MS = 45000;
/** m:ss para cima, nunca negativo (puro). */
const mmssPara = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/**
 * O aviso de quem ficou com a ligação caída e a volta ligada (puro): [título, linha de baixo]. semNadaMs = há quanto tempo nada
 * chega do outro. Dentro do prazo, a contagem; depois dele, o texto de sempre do W.O. (os botões são da página).
 */
export function textosEsperaVolta(nomeOutro, semNadaMs, prazoMs = VOLTA_MS) {
  if (semNadaMs < prazoMs) return [`A ligação com ${nomeOutro} caiu.`, `Esperando ${nomeOutro} voltar · ${mmssPara(prazoMs - semNadaMs)}`];
  return [`${nomeOutro} não voltou.`, 'Você pode encerrar com vitória por W.O. ou esperar mais.'];
}
/** O aviso de quem ficou com o outro voltando (puro): [título, linha de baixo]; p = o andamento (0–1) ou null. */
export function textosVoltando(nomeOutro, p) {
  return [`${nomeOutro} está voltando à partida…`, p == null ? 'Recarregando o jogo dele.' : `Refazendo a partida · ${Math.min(99, Math.floor(p * 100))}%`];
}
/** O texto de quem volta (puro): fase 'pedindo' | 'refazendo' | 'recusada' | 'sem-resposta' | 'log-ruim'. */
export function textoQuemVolta(fase, p, nomeOutro) {
  if (fase === 'pedindo') return `Voltando à partida… Conectando com ${nomeOutro}.`;
  if (fase === 'refazendo') return `Voltando à partida… ${Math.min(99, Math.floor((p ?? 0) * 100))}%`;
  if (fase === 'recusada') return 'A partida já acabou enquanto você estava fora.';
  if (fase === 'log-ruim') return 'Não deu para voltar à partida: os dados vieram com erro.';
  return `Não deu para voltar à partida: ${nomeOutro} não respondeu.`;
}

const CSS = `
#online-aviso{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;min-width:min(86vw,360px);max-width:92vw;
  background:rgba(5,8,7,.92);color:#fff;border:1px solid rgba(34,197,94,.45);border-radius:14px;padding:14px 18px;text-align:center;
  font:600 15px/1.35 var(--p-fonte,var(--fonte));box-shadow:0 10px 30px rgba(0,0,0,.45);pointer-events:auto}
#online-aviso[hidden]{display:none}
#online-aviso small{display:block;font-weight:400;opacity:.8;margin-top:4px;font-size:13px}
#online-aviso .linha{display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap}
#online-aviso button{min-height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);
  color:#fff;font:600 14px var(--p-fonte,var(--fonte));cursor:pointer}
#online-aviso button.primario{background:linear-gradient(180deg,#22c55e,#16a34a);border-color:transparent;color:#04130a}
#online-selo{position:fixed;right:calc(var(--sa-r,env(safe-area-inset-right,0px)) + 10px);top:calc(var(--sa-t,env(safe-area-inset-top,0px)) + 8px);
  z-index:40;font:800 13px var(--f-disp,var(--fonte));letter-spacing:.06em;text-transform:uppercase;color:#fff;background:rgba(5,8,7,.75);border-radius:999px;padding:4px 10px;pointer-events:none}
#online-selo[hidden]{display:none}
html.pausa-aberta #online-selo{display:none}
/* (a comemoração do gol: como os avisos do jogo, o selo espera a cena — item 31, revisão R3; desde o item 126 o cartão do autor fica
   no canto de BAIXO à direita, então o canto de cima não é mais disputado: a regra fica pela tela limpa da cena, não pelo cartão) */
html.em-comemoracao #online-selo{display:none}
/* (a cena de substituição, item 30: do HUD fica só o placar e a faixa ENTRA/SAI; com a minha simulação segurada, o atraso do
   outro não me atrasa — o selo enganava) */
html.em-substituicao #online-selo{display:none}
`;

function el(tag, attrs = {}, filhos = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'texto') e.textContent = v; else if (k === 'classe') e.className = v; else e.setAttribute(k, v); }
  for (const f of filhos) e.append(f);
  return e;
}
const seg = ms => Math.max(0, Math.ceil(ms / 1000));
const mmss = ms => { const s = seg(ms); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/**
 * opc: {lado, D, nomes: [anfitrião, convidado], transporte: 'porta' | 'bc', sala, opcoes (só o anfitrião: o que ele decide pelos
 * dois — {subst}; item 30), ao: {sair(motivo), wo(vencedor, motivo), dessinc(info), fase(f) — a fase do outro subiu, opcoes(m)
 * — as do anfitrião chegaram (só no convidado), simular() — o outro escolheu "Simular partida" (o par do Leilão; uma vez);
 * item 44: log(texto) — o log da volta chegou (quem volta refaz os passos), voltaFalhou(fase, motivo), voltaOutro(sim) — o outro
 * começou a voltar (true) ou voltou (false)}, volta (item 44): {aceita (responder ao 'retomar' do outro: a sala do Online 3D),
 * retomar (ESTE aparelho volta à partida: pede o log em vez de começar do zero)}}.
 * Devolve a página do online (s = a sessão).
 */
export function criarPaginaOnline(opc) {
  const lado = opc.lado === 1 ? 1 : 0;
  const nomes = opc.nomes ?? ['Anfitrião', 'Convidado'];
  const nomeOutro = String(nomes[1 - lado] ?? 'O adversário').slice(0, 40);
  const s = O.criarSessao({ lado, D: opc.D });
  const ao = opc.ao ?? {};

  // ------------------------------------------------------------------ transporte
  let porta = null, bc = null;
  const filaSaida = [];        // o que tentou sair antes da porta existir
  let estadoLig = { estado: 'ligando', rtt: null };
  const ctrlRecebidos = [];
  // (item 44) a volta depois de recarregar: voltaEu = ESTE aparelho voltando ({id, fase: 'pedindo' | 'refazendo' | 'pronta' |
  // 'recusada' | 'sem-resposta' | 'log-ruim', desde, pedido (ms do último 'retomar'), p}); voltaOutro = o OUTRO voltando ({desde,
  // ultimo (a última notícia), p}); logsDados = o log já mandado a cada pedido (o pedido repetido recebe o MESMO: o online.js
  // esquece o que veio depois do remSeq a cada log); pausasDoOutro = as pausas combinadas que restam ao outro (vão no log)
  const volta = { aceita: !!opc.volta?.aceita, logs: 0, pedidos: 0, caiu: false, reabriuEm: null };
  let voltaEu = opc.volta?.retomar ? { id: `v${Date.now().toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}`, fase: 'pedindo', desde: null, pedido: -1e9, p: 0 } : null;
  let voltaOutro = null;
  const logsDados = new Map();
  let pausasDoOutro = 3;
  function aoControle(m) {
    if (!m || typeof m !== 'object') return;
    if (m.tipo === 'retomar' || m.tipo === 'log' || m.tipo === 'logNao' || m.tipo === 'voltando' || m.tipo === 'retomado') { controleVolta(m); return; }
    if (m.tipo === 'acao') O.receberAcao(s, m.n, m.acao);
    else if (m.tipo === 'hash') O.receberHash(s, m.n, m.h);
    // (item 30) as opções do anfitrião: na hora, só no convidado (o anfitrião manda; repetidas, quem recebe só copia)
    else if (m.tipo === 'opcoes') { if (lado === 1) ao.opcoes?.(m); }
    // (o par do Leilão) o outro escolheu "Simular partida": eu saio também
    else if (m.tipo === 'simular') avisaSimular();
    else ctrlRecebidos.push(m);
  }
  // a fase do outro: o maior valor recebido (-1 = nenhum pacote ainda)
  let faseRemota = -1;
  // (o par do Leilão) o outro escolheu "Simular partida": uma vez, pelo bit do pacote ou pela mensagem de controle. Marcado só
  // quando a página AGIU (ao.simular devolve true): o aviso que chega antes de a tela abrir fica pendente e a página confere de
  // novo (simularPendente/reavisarSimular, a cada quadro da tela) — revisão do PR 5 do Leilão
  let simularRemoto = false, simularVisto = false;
  function avisaSimular() { simularVisto = true; if (simularRemoto) return; if (ao.simular?.() === true) simularRemoto = true; }
  // (o par do Leilão: a ligação que cai e os 90 s sem pacote são o SIMULADO no TM — o W.O. só pelo "Sair da partida" do outro,
  // o abandono. Os textos dizem isso; o motivo vai separado: 'saiu' = o abandono, 'caiu' = a ligação fechada, 'sumiu' = 90 s)
  const quedaSimula = !!opc.quedaSimula;
  function aoMensagem(d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'j' && d.b instanceof ArrayBuffer) {
      // (a fase que subiu avisa na hora — a saída conjunta da tela não espera o próximo quadro, que com o 3D atrás é lento)
      if (O.receber(s, d.b, performance.now())) {
        const f = faseDoEstado(s.estadoRemoto), primeiro = faseRemota < 0;
        // (o Simular ANTES da fase: o pacote com os dois bits não leva a tela ao jogo — a saída conjunta confere o simular)
        if (s.estadoRemoto & E_SIMULAR) avisaSimular();
        if (f > faseRemota) { faseRemota = f; ao.fase?.(f); }
        // (item 30) o 1º pacote do outro: as opções do anfitrião de novo (no BroadcastChannel dos testes a mandada ao criar se
        // perde quando a outra aba ainda não abriu o canal; a porta do TM guarda — repetir não faz mal)
        if (primeiro) mandarOpcoes();
      }
    }
    else if (d.t === 'c') aoControle(d.m);
    else if (d.t === 'estado') {
      // (item 44) a ligação que fechou e abriu de novo (o TM religou com quem voltou): o 'religar' (restartIce) não vai por um
      // tempo — sem pacotes enquanto o outro carrega o 3D e refaz a partida, ele mexeria numa ligação nova que está boa
      if (d.estado === 'fechado') volta.caiu = true;
      else if (d.estado === 'aberto' && volta.caiu) { volta.caiu = false; volta.reabriuEm = performance.now(); }
      estadoLig = { estado: d.estado, rtt: d.rtt ?? null, motivo: d.motivo ?? null };
    }
  }
  function enviar(msg, transf) {
    if (porta) { try { porta.postMessage(msg, transf ?? []); } catch (_) { /* a porta fechou */ } return; }
    if (bc) { try { bc.postMessage({ de: lado, ...msg }); } catch (_) { /* fechado */ } return; }
    if (filaSaida.length < 64) filaSaida.push([msg, transf]);
  }
  if (opc.transporte === 'bc' && typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel('golaco-online-' + (opc.sala ?? 'teste'));
    bc.onmessage = e => { if (e.data && e.data.de !== lado) aoMensagem(e.data); };
    estadoLig = { estado: 'aberto', rtt: null };
  } else {
    window.addEventListener('message', e => {
      const d = e.data;
      if (!d || d.tipo !== 'tm3d:porta') return;
      const p = e.ports?.[0] ?? d.porta;
      if (!p) return;
      try { porta?.close(); } catch (_) { /* já fechada */ }
      porta = p;
      porta.onmessage = ev => aoMensagem(ev.data);
      try { porta.start?.(); } catch (_) { /* start implícito */ }
      for (const [m, t] of filaSaida.splice(0)) enviar(m, t);
      enviar({ t: 'estado?' });
    });
  }
  const enviarControle = m => enviar({ t: 'c', m });
  // (item 30) o que o ANFITRIÃO decide pelos dois sem entrar no mundo (a cena de substituição): pelo canal de controle
  // (confiável e em ordem), ao criar e de novo no 1º pacote do outro; nunca pelo pedido (a cena não está no hash e a
  // preferência é do GOLAÇO, não do TM)
  const opcoes = lado === 0 && opc.opcoes ? { ...opc.opcoes } : null;
  function mandarOpcoes() { if (opcoes) enviarControle({ ...opcoes, tipo: 'opcoes' }); }
  mandarOpcoes();
  // (item 44) a volta: as mensagens dela (as de quem volta só valem com o id do pedido dele)
  function controleVolta(m) {
    const agora = performance.now();
    if (m.tipo === 'retomar') {
      // o outro voltou e pede o log (só o OUTRO lado; com a volta ligada — a sala do Online 3D; o par do Leilão e as salas
      // antigas do TM, não)
      if (!volta.aceita || m.lado !== 1 - lado || typeof m.id !== 'string' || m.id.length > 64) return;
      // (os dois recarregaram: este também está voltando e não tem a partida para mandar)
      if (voltaEu && voltaEu.fase !== 'pronta') { enviarControle({ tipo: 'logNao', para: m.id, motivo: 'voltando' }); return; }
      if (encerrado || s.dessinc) { enviarControle({ tipo: 'logNao', para: m.id, motivo: 'encerrada' }); return; }
      let lg = logsDados.get(m.id);
      if (!lg) {
        lg = { ...O.logParaTexto(O.logDaSessao(s)), pausas: pausasDoOutro };
        logsDados.set(m.id, lg); volta.logs++;
        voltaOutro = { desde: agora, ultimo: agora, p: null };
        // (a pausa combinada dele acabou com a página dele; a minha continua: ele fica sabendo dela de novo, logo abaixo)
        pausaDele = null;
        ao.voltaOutro?.(true);
      }
      enviarControle({ tipo: 'log', para: m.id, log: lg });
      if (pausa && pausa.volta == null) enviarControle({ tipo: 'pausa', restam: pausasRestam });
      return;
    }
    if (m.tipo === 'voltando') { if (voltaOutro && Number.isFinite(m.p)) { voltaOutro.p = Math.max(0, Math.min(1, m.p)); voltaOutro.ultimo = agora; } return; }
    if (m.tipo === 'retomado') {
      if (voltaOutro || s.esperaVolta) { O.outroVoltou(s); voltaOutro = null; avisoChave = ''; ao.voltaOutro?.(false); }
      return;
    }
    // quem volta: a resposta ao MEU pedido
    if (!voltaEu || voltaEu.fase !== 'pedindo' || m.para !== voltaEu.id) return;
    // (os dois recarregaram: o outro também está voltando — ninguém tem a partida; para quem lê, ele "não respondeu")
    if (m.tipo === 'logNao') { voltaEu.fase = m.motivo === 'voltando' ? 'sem-resposta' : 'recusada'; ao.voltaFalhou?.(voltaEu.fase, m.motivo); return; }
    voltaEu.fase = 'refazendo';
    if (Number.isInteger(m.log?.pausas) && m.log.pausas >= 0 && m.log.pausas <= PAUSAS) { pausasRestam = m.log.pausas; marcarMenu(); }
    ao.log?.(m.log);
  }
  /** (item 44) Quem volta, a cada quadro antes dos passos refeitos: pede o log (a cada PEDIDO_MS) e desiste no prazo. A fase. */
  function quadroVolta(agora) {
    if (!voltaEu) return null;
    if (voltaEu.desde == null) voltaEu.desde = agora;
    if (voltaEu.fase === 'pedindo') {
      if (agora - voltaEu.desde >= PEDIDO_PRAZO_MS) { voltaEu.fase = 'sem-resposta'; ao.voltaFalhou?.('sem-resposta'); }
      else if ((porta || bc) && agora - voltaEu.pedido >= PEDIDO_MS) { voltaEu.pedido = agora; volta.pedidos++; enviarControle({ tipo: 'retomar', lado, id: voltaEu.id }); }
    }
    return voltaEu.fase;
  }
  /** (item 44) O andamento dos passos refeitos (0–1): o outro vê (no máximo ~3 avisos por segundo). */
  function progressoVolta(agora, p) {
    if (!voltaEu || voltaEu.fase !== 'refazendo') return;
    voltaEu.p = p;
    if (agora - (voltaEu.ultimoP ?? -1e9) >= 300) { voltaEu.ultimoP = agora; enviarControle({ tipo: 'voltando', p }); }
  }
  /** (item 44) Os passos refeitos acabaram: os pacotes do jogo voltam e o outro fica sabendo ('retomado'). */
  function voltaPronta() {
    if (!voltaEu || voltaEu.fase !== 'refazendo') return;
    voltaEu.fase = 'pronta';
    enviarControle({ tipo: 'retomado', n: s.n });
  }

  function enviarPacote(agora, bits) {
    // (item 44) voltando: nenhum pacote do jogo até os passos refeitos (a sessão ainda não é a da partida)
    if (voltaEu && voltaEu.fase !== 'pronta') return;
    const ab = O.pacote(s, agora, bits);
    enviar({ t: 'j', b: ab }, porta ? [ab] : []);
  }

  // ------------------------------------------------------------------ tela
  if (!document.getElementById('online-css')) document.head.append(el('style', { id: 'online-css', texto: CSS }));
  const aviso = el('div', { id: 'online-aviso', role: 'status', 'aria-live': 'polite', hidden: '' });
  const selo = el('div', { id: 'online-selo', hidden: '' });
  document.body.append(aviso, selo);
  let avisoChave = '';
  function mostrar(chave, titulo, sub = '', botoes = []) {
    const k = chave + '|' + titulo + '|' + sub;
    if (k === avisoChave) return;
    avisoChave = k;
    aviso.replaceChildren(el('div', { texto: titulo }));
    if (sub) aviso.append(el('small', { texto: sub }));
    if (botoes.length) {
      const l = el('div', { classe: 'linha' });
      for (const b of botoes) { const x = el('button', { type: 'button', classe: b.primario ? 'primario' : '', texto: b.texto }); x.addEventListener('click', b.fn); l.append(x); }
      aviso.append(l);
    }
    aviso.hidden = false;
  }
  function esconder() { if (!aviso.hidden) { aviso.hidden = true; avisoChave = ''; } }

  // ------------------------------------------------------------------ pausa combinada (3 por jogador, até 60 s)
  const PAUSAS = 3, PAUSA_MS = 60000, CONTAGEM_MS = 3000;
  let pausasRestam = PAUSAS;
  let pausa = null;            // a MINHA: {desde, volta: ms da volta (contagem) | null}
  let pausaDele = null;        // a do outro (informativa): {desde}
  let esperaWO = 90000;        // sem nada do outro por esse tempo: oferecer o W.O.
  let encerrado = false;

  function pausar(agora) {
    if (pausa || pausasRestam <= 0 || encerrado) return false;
    pausasRestam--;
    pausa = { desde: agora, volta: null };
    enviarControle({ tipo: 'pausa', restam: pausasRestam });
    marcarMenu();
    return true;
  }
  function retomar(agora) {
    if (!pausa || pausa.volta != null) return;
    pausa.volta = agora + CONTAGEM_MS;
    enviarControle({ tipo: 'retoma' });
  }

  /**
   * (item 44) Há quanto tempo nada chega do outro: sem pacote — ou, com ele voltando (a página recarregada refazendo a partida, sem
   * mandar pacote do jogo), desde a última notícia dele (o 'voltando'). O prazo do W.O. conta daí.
   */
  const semNadaDoOutro = (c, agora) => (voltaOutro ? Math.min(c.semPacoteMs, agora - voltaOutro.ultimo) : c.semPacoteMs);
  /** O texto de baixo do aviso de espera (textoEspera, puro). */
  const espera = (c, longa) => textoEspera({ nomeOutro, faseRemota, estadoRemoto: s.estadoRemoto, ultimoPacote: s.ultimoPacote, semPacoteMs: c.semPacoteMs }, longa);
  /**
   * A cada quadro (agora em ms): trata o controle que chegou, a pausa, o W.O. e a dessincronia, e mostra o aviso certo.
   * ctx: {fim: a partida acabou, antes: a tela antes do jogo aberta (sem passos: só a saída do outro e a ligação valem)}.
   * Devolve se a MINHA pausa segura a simulação.
   */
  function quadro(agora, ctx = {}) {
    for (const m of ctrlRecebidos.splice(0)) {
      if (m.tipo === 'pausa') { pausaDele = { desde: agora }; if (Number.isInteger(m.restam)) pausasDoOutro = m.restam; }
      else if (m.tipo === 'retoma') pausaDele = null;
      // (depois do apito, o placar de verdade vale: o abandono no pós-jogo não vira W.O. — revisão do PR 5 do Leilão, L1)
      else if (m.tipo === 'abandono' && !encerrado && woDe('abandono', ctx)) { encerrado = true; ao.wo?.(lado, woDe('abandono', ctx)); }
    }
    if (pausa && pausa.volta == null && agora - pausa.desde >= PAUSA_MS) retomar(agora);
    if (pausa && pausa.volta != null && agora >= pausa.volta) { pausa = null; marcarMenu(); }
    if (s.dessinc) {
      encerrado = true;
      selo.hidden = true;
      mostrar('dessinc', 'Os dois aparelhos ficaram diferentes por um erro do jogo.', 'A partida foi encerrada sem resultado: nada conta.',
        [{ texto: 'Voltar ao Total Match', primario: true, fn: () => ao.dessinc?.(s.dessinc) }]);
      return true;
    }
    if (encerrado || ctx.fim) { esconder(); selo.hidden = true; return false; }
    // (item 30) a entrada do outro para o meu próximo passo já chegou: a espera acabou neste quadro
    const c = conexaoNoQuadro(O.estadoConexao(s, agora), O.podePassar(s));
    if (pausa) {
      const falta = pausa.volta != null ? `Voltando em ${seg(pausa.volta - agora)}…` : `Você pausou · ${mmss(PAUSA_MS - (agora - pausa.desde))}`;
      mostrar('pausa', falta, pausa.volta != null ? '' : `${pausasRestam} ${pausasRestam === 1 ? 'pausa restante' : 'pausas restantes'}`,
        pausa.volta != null ? [] : [{ texto: 'Continuar a partida', primario: true, fn: () => retomar(performance.now()) }]);
    } else if (pausaDele) {
      mostrar('pausaDele', `Pausado por ${nomeOutro}`, `até ${mmss(PAUSA_MS - (agora - pausaDele.desde))}`);
    } else if (voltaOutro && agora - voltaOutro.ultimo < VOLTA_SILENCIO_MS) {
      // (item 44) o outro voltou e refaz a partida: o andamento, sem W.O. (o silêncio longo = caiu de novo: a espera de antes)
      const tv = textosVoltando(nomeOutro, voltaOutro.p);
      mostrar('voltando', tv[0], tv[1]);
    } else if (estadoLig.estado === 'fechado' && s.ultimoPacote != null && volta.aceita && !quedaSimula) {
      // (item 44) a ligação caiu com a volta ligada (a sala do Online 3D): VOLTA_MS de espera sem W.O. (a contagem desde o último
      // pacote dele); depois, o W.O. de sempre e o "Esperar mais"
      const semNada = semNadaDoOutro(c, agora);
      const tv = textosEsperaVolta(nomeOutro, semNada, Math.max(VOLTA_MS, esperaWO));
      mostrar('caiu', tv[0], tv[1], semNada < Math.max(VOLTA_MS, esperaWO) ? [] : [
        { texto: textosQueda(false, nomeOutro)[2], primario: true, fn: () => { encerrado = true; ao.wo?.(lado, woDe('fechado')); } },
        { texto: 'Esperar mais', fn: () => { esperaWO = semNada + 60000; avisoChave = ''; } },
      ]);
    } else if (estadoLig.estado === 'fechado' && s.ultimoPacote != null) {
      // (a ligação fechou: o motivo 'caiu' — no Online 3D da sala é o W.O. de sempre; no par do Leilão, o simulado)
      const tq = textosQueda(quedaSimula, nomeOutro);
      mostrar('fechado', tq[0], tq[1], [{ texto: 'Voltar ao Total Match', primario: true, fn: () => { encerrado = true; ao.wo?.(lado, woDe('fechado')); } }]);
    } else if (c.estado === 'aguardando') {
      const semNada = Math.max(semNadaDoOutro(c, agora), s.ultimoPacote == null ? c.paradoMs : 0);
      const botoes = semNada >= esperaWO ? [
        { texto: textosQueda(quedaSimula, nomeOutro)[2], primario: true, fn: () => { encerrado = true; ao.wo?.(lado, woDe('sumiu')); } },
        { texto: 'Esperar mais', fn: () => { esperaWO = semNada + 60000; avisoChave = ''; } },
      ] : [];
      // (o outro ainda na tela antes do jogo, no pré-jogo ou vendo uma cena, com os pacotes chegando: é isso que o aviso diz —
      // "a conexão parou" enganava; o W.O. continua só sem pacote por 90 s)
      mostrar('aguardando', `Aguardando ${nomeOutro}…`, espera(c, true), botoes);
      if (c.semPacoteMs >= O.AGUARDANDO_MS && porta && !(volta.reabriuEm != null && agora - volta.reabriuEm < 60000) && (Math.floor(c.semPacoteMs / 5000) !== quadro.ultReligar)) { quadro.ultReligar = Math.floor(c.semPacoteMs / 5000); enviar({ t: 'religar' }); }
    } else if (c.paradoMs >= 900 && !ctx.antes) {
      mostrar('espera', `Aguardando ${nomeOutro}…`, espera(c, false));
    } else esconder();
    // selo pequeno de conexão instável (só quando não há aviso maior)
    const instavel = c.estado === 'instavel' && aviso.hidden;
    selo.hidden = !instavel;
    if (instavel) selo.textContent = 'Conexão instável';
    return !!pausa;
  }

  // ------------------------------------------------------------------ o menu (pausa) do online: Pausar e Sair
  let bPausar = null, bSair = null, sairArmado = 0;
  function montarMenu() {
    const acoes = document.getElementById('menu-acoes');
    if (!acoes || document.getElementById('btn-online-pausar')) return;
    bPausar = el('button', { type: 'button', classe: 'btn', id: 'btn-online-pausar' });
    // (o texto do item no <span class="item-txt">, como os da pausa: o "…" de segurança)
    bPausar.append(el('span', { classe: 'item-txt', texto: 'Pausar a partida' }), ' ', el('small', { classe: 'estado', texto: `${pausasRestam} restantes` }));
    bSair = el('button', { type: 'button', classe: 'btn', id: 'btn-online-sair' });
    const descSair = el('small', { classe: 'desc', id: 'desc-online-sair', texto: 'conta como derrota' });
    const txSair = el('span', { classe: 'item-txt', texto: 'Sair da partida' });
    bSair.append(txSair, ' ', descSair);
    bSair.setAttribute('aria-describedby', 'desc-online-sair');
    // pelo toque, no pointerup do MESMO dedo (aoTocar: com outro dedo parado na tela o click não vem); mouse e teclado pelo click
    aoTocar(bPausar, () => { if (!bPausar.disabled) ao.menuPausar?.(); });
    // sair pede confirmação: o 1º toque arma (3 s), o 2º sai
    aoTocar(bSair, () => {
      const agora = performance.now();
      if (agora - sairArmado < 3000) { sairArmado = 0; ao.menuSair?.(); return; }
      sairArmado = agora;
      // (curto: "Toque de novo para sair" passava da linha com o foco no PC e em 667×375 — F1 da revisão do item 58)
      txSair.textContent = 'Toque de novo: sair';
      setTimeout(() => { if (performance.now() - sairArmado >= 2900) txSair.textContent = 'Sair da partida'; }, 3000);
    });
    // a pausa do item 58: o Pausar logo depois do "Voltar ao jogo" e o Sair por último
    const cont = document.getElementById('btn-continuar');
    if (cont && cont.parentElement === acoes) cont.after(bPausar); else acoes.prepend(bPausar);
    acoes.append(bSair);
  }
  function marcarMenu() {
    if (!bPausar) return;
    bPausar.querySelector('small').textContent = pausasRestam ? `${pausasRestam} ${pausasRestam === 1 ? 'restante' : 'restantes'}` : 'nenhuma restante';
    bPausar.disabled = pausasRestam <= 0 || !!pausa || encerrado;
  }
  montarMenu();

  function sair() {
    if (encerrado) return;
    encerrado = true;
    enviarControle({ tipo: 'abandono' });
  }

  return {
    s, lado, nomeOutro, enviarPacote, enviarControle, quadro, pausar, retomar, sair,
    get pausasRestam() { return pausasRestam; },
    /** A fase do outro (-1 sem pacote; 0 tela, 1 pronto, 2 pré-jogo, 3 jogo) — a tela antes do jogo sai com ela ≥ 1. */
    get faseRemota() { return faseRemota; },
    /** O outro escolheu "Simular partida" (o par do Leilão) e esta página agiu. */
    get simularRemoto() { return simularRemoto; },
    /** O "Simular partida" do outro chegou e a página ainda não agiu (a tela não estava aberta): a tela confere de novo. */
    get simularPendente() { return simularVisto && !simularRemoto; },
    reavisarSimular() { if (simularVisto && !simularRemoto) avisaSimular(); },
    get pausado() { return !!pausa; },
    // (item 44) a volta depois de recarregar
    quadroVolta, progressoVolta, voltaPronta,
    /** O aviso no meio da tela (a volta que não deu: o texto e os botões são da página). */
    mostrarAviso(chave, titulo, sub = '', botoes = []) { mostrar(chave, titulo, sub, botoes); },
    /** Quem volta: a fase de agora (ou null) e o que deu errado com os passos refeitos ('log-ruim'). */
    falhaVolta(fase) { if (voltaEu) voltaEu.fase = fase; },
    /** {eu: a fase de quem volta | null, p, outro: {p} | null (o outro voltando), logs (mandados), pedidos, aceita}. */
    get volta() {
      return { eu: voltaEu?.fase ?? null, p: voltaEu?.p ?? null, outro: voltaOutro ? { p: voltaOutro.p } : null, logs: volta.logs, pedidos: volta.pedidos, aceita: volta.aceita, esperaVolta: !!s.esperaVolta };
    },
    get encerrado() { return encerrado; },
    get estadoLigacao() { return estadoLig; },
  };
}
