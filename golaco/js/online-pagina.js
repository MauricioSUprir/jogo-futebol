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
// (item 107: a escalação do Personalizar antes do jogo no online — só LÊ a lógica: o validador da edição e as formações. Nenhum
// destes módulos muda: o fecho do hash fica igual)
import { FORMACOES } from './formacoes.js';
import { estadoInicialTime, validarEdicao } from './escalacao.js';
import { TATICA_PADRAO } from './tatica.js';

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

// ------------------------------------------------------------------ o acordo do tick 0 (item 107; contrato "Online 1×1")
// O Personalizar da tela antes do jogo também no online (a sala do Online 3D; no par do Modo Leilão, não: lá a escalação é a da
// sala). Cada um edita SÓ o próprio time; a escalação vai pelo canal de controle (confiável e em ordem) a cada PRONTO do editor
// (provisória: o outro vê na Visão tática) e de novo no "Pronto" da tela (FINAL: depois dela nada muda — o Pronto é final; a saída
// conjunta da tela espera as duas finais). Os dois recriam o mundo do tick 0 com as DUAS escalações (criarPartida {times}) e trocam o
// hash desse mundo ('hash0') antes do 1º passo: igual, o lockstep começa; diferente, a dessincronia é acusada nos dois (nenhum passo
// roda). O online.js não muda (a sessão só ganha a marca s.dessinc de sempre).
/** Sem nenhuma mensagem do acordo do outro por esse tempo depois de ele estar pronto (fase ≥ 1): a página dele é de antes do item
 *  107 (o cache do navegador logo depois de um deploy) — segue com a escalação do pedido para ele, sem esperar o hash do tick 0
 *  (a escalação diferente, se houver, a dessincronia do passo 0 acusa: nunca trava). */
export const ACORDO_ANTIGO_MS = 5000;
const TATICAS_ACORDO = Object.keys(TATICA_PADRAO);
/**
 * A escalação de um time (puro): {formacao, vagas (na ordem das vagas da formação), tatica (só as 4 chaves)} — a forma que vai na
 * rede e entra no criarPartida({times}) dos dois lados (os dois aplicam o MESMO objeto). esc = {formacao, vagas, tatica} (a do
 * Personalizar: prepartida.js edicaoParaTimes, ou o estado de um time do mundo); elencoId = o elenco do time. Devolve null se ela
 * não vale pelas regras do Editar time (escalacao.js validarEdicao: a formação, as 11 vagas, os jogadores do elenco sem repetir,
 * a tática na faixa) — a edição de si para si mesma, sem substituição.
 */
export function escalacaoNormal(esc, elencoId) {
  if (!esc || typeof esc !== 'object' || typeof esc.formacao !== 'string' || !Object.prototype.hasOwnProperty.call(FORMACOES, esc.formacao)) return null;
  if (!esc.vagas || typeof esc.vagas !== 'object' || !esc.tatica || typeof esc.tatica !== 'object') return null;
  const f = FORMACOES[esc.formacao], vagas = {}, tatica = {};
  for (const v of f.vagas) vagas[v.id] = esc.vagas[v.id];
  for (const k of TATICAS_ACORDO) tatica[k] = esc.tatica[k];
  // (um elenco que não existe derruba o validador: a escalação não vale)
  try {
    const t0 = estadoInicialTime(elencoId, { formacao: esc.formacao, vagas, tatica });
    const ed = { tipo: 'editarTime', base: t0.versao, formacao: esc.formacao, vagas: esc.vagas, substituicoes: [], tatica };
    return validarEdicao(t0, ed, elencoId).ok ? { formacao: esc.formacao, vagas, tatica } : null;
  } catch (_) { return null; }
}
/** As duas escalações (normais, ou null = a do pedido) são a mesma? (puro) */
export function mesmaEscalacao(a, b) {
  if (!a || !b) return !a && !b;
  if (a.formacao !== b.formacao) return false;
  for (const v of FORMACOES[a.formacao].vagas) if (a.vagas[v.id] !== b.vagas[v.id]) return false;
  return TATICAS_ACORDO.every(k => a.tatica[k] === b.tatica[k]);
}
/** O hash do tick 0 (puro): 'espera' (falta um dos dois) | 'igual' | 'diferente'. */
export function conferirTick0(meu, dele) {
  if (meu == null || dele == null) return 'espera';
  return (meu >>> 0) === (dele >>> 0) ? 'igual' : 'diferente';
}
/**
 * O outro está numa página de antes do item 107? (puro) visto = já chegou alguma mensagem do acordo dele; prontoDesde = desde
 * quando ele está pronto ou além da tela (ms; null = ainda não). Uma página nova manda a escalação ao abrir e de novo no 1º pacote
 * de quem chega: com o outro pronto há ACORDO_ANTIGO_MS sem nada, ela é de antes.
 */
export function outroSemAcordo(visto, prontoDesde, agora) {
  return !visto && prontoDesde != null && agora - prontoDesde >= ACORDO_ANTIGO_MS;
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
/**
 * O aviso de quem ficou com a ligação caída e a volta ligada (puro): [título, linha de baixo]. semNadaMs = há quanto tempo nada
 * chega do outro. Dentro do prazo, a contagem; depois dele, o texto de sempre do W.O. (os botões são da página).
 */
export function textosEsperaVolta(nomeOutro, semNadaMs, prazoMs = VOLTA_MS) {
  if (semNadaMs < prazoMs) return [`A ligação com ${nomeOutro} caiu.`, `Esperando ${nomeOutro} voltar · ${mmss(prazoMs - semNadaMs)}`];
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

// ------------------------------------------------------------------ a pausa do online (item 98; contrato "Online 1×1", "A pausa do online")
/**
 * Por qual meio veio o toque no "Sair da partida" (puro): ev = o que o aoTocar passa (o {toque: true} do dedo ou o evento click);
 * entrada = o `#menu[data-entrada]` ('teclado' | 'pad' | 'toque', pelo último meio usado). O clique do mouse tem `detail` ≥ 1 (o
 * do teclado e o `.click()` do Ⓐ do controle, 0): 'toque' | 'mouse' | 'teclado' | 'pad'.
 */
export function meioDoSair(ev, entrada) {
  if (ev?.toque || ev?.pointerType === 'touch') return 'toque';
  if (ev?.pointerType === 'mouse' || (ev?.detail ?? 0) > 0) return 'mouse';
  return entrada === 'pad' ? 'pad' : entrada === 'toque' ? 'toque' : 'teclado';
}
/** O texto do Sair armado pelo meio (o do controle leva o disco Ⓐ da linha dos comandos antes: `disco`). */
export const TEXTO_SAIR = { toque: 'Toque de novo: sair', mouse: 'Clique de novo: sair', teclado: 'Enter de novo: sair', pad: 'de novo: sair' };
/** m:ss de uma duração em ms (para cima: "0:42" ainda com 41,2 s; nunca negativo; puro). */
export function relogioPausa(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

// ------------------------------------------------------------------ o sinal da conexão (item 42; contrato "Online 1×1", "O sinal")
/**
 * O indicador de sinal no HUD: 3 barras, sem texto, no lugar do selo "Conexão instável". As faixas vêm de duas réguas que o jogo
 * já tinha:
 *  - a MEDIANA do RTT (a latência de sempre) com as da linha "Conexão boa / razoável / lenta" do lobby do Online 3D
 *    (legacy-total-match/js/online3d.js faixa: ≤ 80 e ≤ 160 ms);
 *  - o P95 (os picos: o "jitter" do EA FC) pelo atraso D do lockstep (online.js atrasoPorRtt, D = ⌈(p95/2 + 16,7)/16,7⌉): até
 *    160 ms o D fica em ≤ 6 (≤ 100 ms de atraso no controle); até 300 ms o teto D 10 ainda esconde a rede; acima disso o jogo
 *    para esperando.
 * As barras são a MENOR das duas. Sem pacote há 0,75 s (o 'instavel' do online.js) ou 5 s ('aguardando'): 1 barra piscando.
 * A janela é a dos últimos janelaMs (as amostras que chegaram nela: online.js guarda até 300, sem a hora de cada uma); a leitura
 * é refeita a cada cadaMs (2 por segundo) e só sobe depois de `sobe` leituras seguidas acima (1 s; descer é na hora), para não
 * piscar entre duas faixas.
 */
export const SINAL = { medianaMax: [80, 160], p95Max: [160, 300], janelaMs: 3000, cadaMs: 500, minAmostras: 6, sobe: 2 };
/** As últimas k amostras de RTT (k = os pacotes que chegaram na janela; puro). */
export function janelaRtt(rtts, k) {
  if (!rtts || !(k > 0)) return [];
  return rtts.slice(Math.max(0, rtts.length - Math.floor(k)));
}
/** A leitura das amostras (puro): {barras 1–3, mediana, p95} ou null com menos de SINAL.minAmostras. */
export function leituraSinal(amostras) {
  if (!amostras || amostras.length < SINAL.minAmostras) return null;
  const o = amostras.slice().sort((a, b) => a - b);
  const mediana = o[(o.length - 1) >> 1], p95 = o[Math.max(0, Math.ceil(0.95 * o.length) - 1)];
  const faixa = (v, lim) => (v <= lim[0] ? 3 : v <= lim[1] ? 2 : 1);
  return { barras: Math.min(faixa(mediana, SINAL.medianaMax), faixa(p95, SINAL.p95Max)), mediana, p95 };
}
/**
 * O próximo sinal à vista (puro). ant = o de agora ({estado, barras, pend, n}) ou null; leitura = leituraSinal ou null; conexao =
 * o estado do online.js ('ok' | 'instavel' | 'aguardando' | 'dessinc'). Devolve {estado: 'medindo' | 'ok' | 'instavel', barras
 * (0 medindo; 1 no instável), pend, n}: sem pacote → 'instavel' na hora; sem leitura ainda → 'medindo' (depois do instável, 1 barra
 * parada); a 1ª leitura (também a 1ª depois do instável) e a MENOR ou igual valem na hora; a maior só depois de SINAL.sobe leituras
 * seguidas acima (vale a menor delas).
 */
export function proximoSinal(ant, leitura, conexao) {
  if (conexao === 'instavel' || conexao === 'aguardando') return { estado: 'instavel', barras: 1, pend: 0, n: 0 };
  // (sem leitura ainda: fica como está; a volta do instável sem leitura é 1 barra parada — os pacotes voltaram, o RTT ainda não)
  if (!leitura) {
    if (ant && ant.estado === 'ok') return { ...ant, pend: 0, n: 0 };
    return ant && ant.estado === 'instavel' ? { estado: 'ok', barras: 1, pend: 0, n: 0 } : { estado: 'medindo', barras: 0, pend: 0, n: 0 };
  }
  const b = leitura.barras;
  // (a 1ª leitura e a 1ª depois do instável valem na hora: o instável não é uma medida do RTT, é a falta de pacote)
  if (!ant || ant.estado === 'medindo' || ant.estado === 'instavel') return { estado: 'ok', barras: b, pend: 0, n: 0 };
  if (b <= ant.barras) return { estado: 'ok', barras: b, pend: 0, n: 0 };
  const n = (ant.n | 0) + 1, pend = ant.n > 0 ? Math.min(ant.pend, b) : b;
  return n >= SINAL.sobe ? { estado: 'ok', barras: pend, pend: 0, n: 0 } : { ...ant, pend, n };
}
/**
 * A conexão que o sinal lê (pura): a falta de pacote há semPacoteMs. Sem pacote há AGUARDANDO_MS (5 s) → 'aguardando'; há
 * INSTAVEL_MS (0,75 s) → 'instavel', MENOS quando o outro tem um motivo conhecido para mandar menos (a cena dele — E_CENA —, o
 * pré-jogo ou a tela antes do jogo dele, uma pausa combinada; item 44: ele voltando à partida): a espera pela cena do outro não é
 * conexão ruim (a regra do item 30; o selo de antes nem aparecia com o aviso da espera na tela). Nunca o "parado" do online.js (o
 * jogo esperando a entrada do outro com os pacotes chegando: o aviso da espera já diz o motivo).
 */
export function conexaoDoSinal(semPacoteMs, motivo) {
  if (semPacoteMs >= O.AGUARDANDO_MS) return 'aguardando';
  return semPacoteMs >= O.INSTAVEL_MS && !motivo ? 'instavel' : 'ok';
}
/** O nome do sinal para o leitor de tela (o aria-label; na tela, só as barras). */
export function rotuloSinal(sinal) {
  if (!sinal || sinal.estado === 'medindo') return 'Sinal da conexão: medindo';
  if (sinal.estado === 'instavel') return 'Sinal da conexão: instável';
  return `Sinal da conexão: ${sinal.barras >= 3 ? 'bom' : sinal.barras === 2 ? 'razoável' : 'fraco'}`;
}
/**
 * O medidor do sinal (puro: a página e o teste-online em Node usam o mesmo). ler(agora, rtts, recebidos, conexao) — a cada
 * quadro, com as amostras de RTT da sessão (online.js s.rtts), o contador de pacotes recebidos (s.recebidos) e o estado da
 * conexão — faz uma leitura a cada SINAL.cadaMs (devolve true quando leu) com as amostras que chegaram nos últimos
 * SINAL.janelaMs (no mínimo as SINAL.minAmostras últimas, com algum pacote na janela: com poucos quadros por segundo a janela
 * ficava sem leitura). Em `sinal` o que está à vista; em `leitura` a última; em `leituras` quantas.
 */
export function criarMedidorSinal() {
  let sinal = { estado: 'medindo', barras: 0, pend: 0, n: 0 }, leitura = null, prox = -Infinity, leituras = 0;
  const marcas = [];   // [agora, recebidos] de cada leitura
  return {
    ler(agora, rtts, recebidos, conexao) {
      if (agora < prox) return false;
      prox = agora + SINAL.cadaMs;
      marcas.push([agora, recebidos]);
      while (marcas.length > 1 && agora - marcas[1][0] >= SINAL.janelaMs) marcas.shift();
      let k = recebidos - marcas[0][1] || (agora - marcas[0][0] < SINAL.janelaMs ? recebidos : 0);
      if (k > 0 && k < SINAL.minAmostras) k = SINAL.minAmostras;
      leitura = leituraSinal(janelaRtt(rtts, k));
      sinal = proximoSinal(sinal, leitura, conexao);
      leituras++;
      return true;
    },
    get sinal() { return sinal; },
    get leitura() { return leitura; },
    get leituras() { return leituras; },
  };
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
/* (item 42) o sinal da conexão: 3 barras sem texto DENTRO do #hud (o orçamento do HUD do celular o conta: teste-hud-minimo H15),
   ao lado do ≡ — a 6 px do ícone, na altura dele, dentro do alvo de toque de 44 px do ≡ (não pega toque: tocar nele abre o menu,
   como tocar no ≡). Verde com 3, âmbar com 2, vermelho com 1; as que faltam, apagadas; sem pacote, a 1ª pisca (sem a animação com
   "reduzir movimento"). Some com as cenas e a pausa (como o ≡) e no fim. No lugar do selo "Conexão instável" (texto) de antes */
#online-sinal{position:absolute;top:calc(var(--sa-t,0px) + var(--m,14px) + 15px);right:calc(var(--sa-r,0px) + var(--m,14px) + 39px);width:14px;height:14px;
  pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.9))}
#online-sinal[hidden]{display:none}
#online-sinal svg{display:block;width:100%;height:100%}
#online-sinal rect{fill:rgba(255,255,255,.32)}
#online-sinal[data-barras="3"] rect{fill:#22c55e}
#online-sinal[data-barras="2"] rect:nth-of-type(-n+2){fill:#f5a524}
#online-sinal[data-barras="1"] rect:nth-of-type(1){fill:#f05252}
#online-sinal[data-estado="instavel"] rect:nth-of-type(1){animation:online-sinal-pisca 1s steps(1,end) infinite}
@keyframes online-sinal-pisca{50%{fill:rgba(255,255,255,.32)}}
@media (prefers-reduced-motion:reduce){#online-sinal[data-estado="instavel"] rect:nth-of-type(1){animation:none}}
@media (min-width:1001px){#online-sinal{width:16px;height:16px;top:calc(var(--sa-t,0px) + var(--m,14px) + 14px)}}
html.pausa-aberta #online-sinal,html.em-replay #online-sinal,html.em-comemoracao #online-sinal,html.em-substituicao #online-sinal,
html.em-cena #online-sinal,html.fim-faixa #online-sinal{display:none}
/* (item 98) a pausa combinada com a pausa aberta: o aviso dela (no meio da tela, por cima da lista e do cartão) sai e os segundos vão
   para a pausa — no título da faixa no celular (e no PC com o toque: a linha dos comandos some com ele), na linha dos comandos no PC
   (teclado e controle); só o ícone de pausa e m:ss, sem narração. Os outros avisos (a espera, a queda, o W.O., a dessincronia)
   continuam por cima */
html.pausa-aberta #online-aviso[data-tipo="pausa"],html.pausa-aberta #online-aviso[data-tipo="pausaDele"]{display:none}
#menu .online-pausa-tempo{display:none;flex:none;align-items:center;gap:5px;font:800 15px/1 var(--f-disp,var(--fonte));
  font-variant-numeric:tabular-nums;letter-spacing:.02em;color:var(--p-verde-cl,#4ade80)}
#menu .online-pausa-tempo svg,#menu .pc-pausa-online svg{flex:none;width:8px;height:10px;fill:currentColor}
html.online-pausa #menu .online-pausa-tempo{display:inline-flex}
#menu .pausa-comandos .pc-pausa-online{display:none;font-variant-numeric:tabular-nums;color:var(--p-verde-cl,#4ade80)}
@media (max-height:480px) and (max-width:600px){#menu .online-pausa-tempo{font-size:14px}}
@media (min-height:481px){
  #menu .online-pausa-tempo{font-size:min(3vh,30px)}
  #menu .online-pausa-tempo svg{width:calc(min(3vh,30px)*.5);height:calc(min(3vh,30px)*.62)}
  html.online-pausa #menu:not([data-entrada="toque"]) .online-pausa-tempo{display:none}
  html.online-pausa #menu .pausa-comandos .pc-pausa-online{display:inline-flex}
}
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
 * — as do anfitrião chegaram (só no convidado), simular() — o outro escolheu "Simular partida" (o par do Leilão; uma vez),
 * menuPausar(), menuRetomar() (item 98: o "Continuar a partida" da lista), menuSair(), meio() — o último meio de entrada usado
 * ('teclado' | 'pad' | 'toque'; item 98: o texto do Sair armado); item 44: log(texto) — o log da volta chegou (quem volta refaz
 * os passos), voltaFalhou(fase, motivo), voltaOutro(sim) — o outro começou a voltar (true) ou voltou (false)}, redeTeste (item
 * 42, só nos testes: {atraso, corte}), volta (item 44): {aceita (responder ao 'retomar' do outro: a sala do Online 3D), retomar
 * (ESTE aparelho volta à partida: pede o log em vez de começar do zero)}}.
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
    // (item 107) o acordo do tick 0: a escalação do outro e o hash do mundo dele (sem o acordo — o par do Leilão —, ninguém lê)
    else if (acordo.ligado && m.tipo === 'escalacao') receberEscalacao(m);
    else if (acordo.ligado && m.tipo === 'hash0') receberTick0(m);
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
        // (item 107) desde quando o outro está pronto ou além da tela: a régua da página dele de antes do acordo
        if (f >= 1 && acordo.prontoDesde == null) acordo.prontoDesde = performance.now();
        if (f > faseRemota) { faseRemota = f; ao.fase?.(f); }
        // (item 30) o 1º pacote do outro: as opções do anfitrião de novo (no BroadcastChannel dos testes a mandada ao criar se
        // perde quando a outra aba ainda não abriu o canal; a porta do TM guarda — repetir não faz mal); o acordo também (item 107)
        if (primeiro) { mandarOpcoes(); mandarAcordo(); }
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
  // (item 42, SÓ nos testes: o BroadcastChannel) a rede de mentira deste lado — o atraso de TUDO o que sai (em ordem: o canal de
  // controle continua ordenado) e o corte dos pacotes do jogo (o canal sem reenvio). A porta do TM nunca passa por aqui
  const rede = { atraso: Math.max(0, +opc.redeTeste?.atraso || 0), corte: !!opc.redeTeste?.corte, ate: 0 };
  function enviar(msg, transf) {
    if (porta) { try { porta.postMessage(msg, transf ?? []); } catch (_) { /* a porta fechou */ } return; }
    if (bc) {
      if (rede.corte && msg.t === 'j') return;
      const manda = () => { try { bc.postMessage({ de: lado, ...msg }); } catch (_) { /* fechado */ } };
      // (na ordem de saída também quando o atraso diminui: nada passa na frente do que já está esperando)
      const agora = performance.now(), quando = Math.max(agora + rede.atraso, rede.ate);
      if (quando > agora) { rede.ate = quando; setTimeout(manda, quando - agora); } else manda();
      return;
    }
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

  // ------------------------------------------------------------------ o acordo do tick 0 (item 107; as regras puras no topo)
  // opc.acordo = o contexto do main.js (a sala do Online 3D; sem ele — o par do Leilão, a página de antes — nada disto manda nem lê):
  // {mundo(), timesPedido (os times do pedido do TM ou null), lerTimes()/porTimes(v) (a timesAntes do main.js: a escalação dos
  // mundos novos), refazer() (o mundo do tick 0 recriado sem recomeçar nada: trocarMundo {antesDoJogo, tick0}), editorAberto(),
  // passos() (os passos rodados), hash(m), tela() (a tela antes do jogo: aberta, aviso), prontoTela() (o meu Pronto ou Simular)}.
  // Estado: volta = ESTE aparelho voltando a uma partida (item 44: as escalações chegam com o log, sem o hash do tick 0); minha/dele
  // = {seq, esc (a normal, ou null = a do pedido), final}; visto = já chegou alguma mensagem do acordo do outro; h0 = os hashes do
  // mundo do tick 0 (o meu e o dele); antigo = a página do outro é de antes (outroSemAcordo); prontoDesde = desde quando o outro está
  // pronto ou além da tela; fechado = as duas finais no mundo e o meu hash mandado; velho = a escalação do outro chegou com o editor
  // aberto (o mundo é refeito quando ele fecha: refazerSeVelho)
  const A = opc.acordo || null;
  const acordo = {
    ligado: !!A, volta: !!opc.volta?.retomar, minha: { seq: 0, esc: null, final: false }, dele: null, visto: false,
    h0: { meu: null, dele: null }, antigo: false, prontoDesde: null, fechado: false, velho: false,
  };
  /** A minha escalação (e o meu hash do tick 0, se já há) ao outro: ao abrir, a cada mudança e no 1º pacote dele. */
  function mandarAcordo() {
    if (!acordo.ligado || acordo.volta) return;
    const mi = acordo.minha;
    enviarControle({ tipo: 'escalacao', time: lado, seq: mi.seq, esc: mi.esc, final: mi.final });
    if (acordo.h0.meu != null) enviarControle({ tipo: 'hash0', h: acordo.h0.meu });
  }
  function definirEscalacao(esc, final) {
    if (!acordo.ligado || acordo.volta || acordo.minha.final) return false;
    acordo.minha = { seq: acordo.minha.seq + 1, esc: esc ?? null, final: !!final };
    mandarAcordo();
    return true;
  }
  const elencoDe = t => A.mundo().times?.[t]?.elenco;
  /** A escalação do time t no mundo de agora (normal) e a que o acordo quer para ele (esc, ou a do pedido), como o mundo a teria. */
  const escalacaoDoMundo = t => escalacaoNormal(A.mundo().times[t], elencoDe(t));
  const escalacaoQuerida = (t, esc) => esc ?? escalacaoNormal(estadoInicialTime(elencoDe(t), A.timesPedido?.[t]), elencoDe(t));
  /** A escalação do time t vale nos mundos novos desta página (a timesAntes do main.js; null = a do pedido). */
  function porEscalacao(t, esc) { A.porTimes({ ...(A.lerTimes() ?? A.timesPedido ?? {}), [t]: esc ?? A.timesPedido?.[t] }); }
  const noTick0 = () => A.passos() === 0 && A.mundo().tick === 0;
  /** O Personalizar vale agora? Só com o acordo, antes do meu Pronto (e do Simular) e antes de ele fechar. */
  const personalizarVale = () => acordo.ligado && !acordo.volta && !encerrado && !acordo.fechado && !A.prontoTela();
  /** A escalação do outro (o time DELE; seq só sobe; depois da final, nada): normal pelo elenco dele (a que não vale = null, a do
   *  pedido — o hash do tick 0 acusa a diferença). Ainda no tick 0, o mundo é refeito (com o editor aberto, quando ele fechar) e a
   *  tela mostra o aviso; a final fecha o acordo e tenta a saída da tela (ao.fase). */
  function receberEscalacao(m) {
    if (m.time !== 1 - lado || !Number.isInteger(m.seq) || m.seq < 0) return;
    acordo.visto = true;
    if (acordo.dele && (acordo.dele.final || m.seq <= acordo.dele.seq)) return;
    const esc = m.esc == null ? null : escalacaoNormal(m.esc, elencoDe(1 - lado));
    acordo.dele = { seq: m.seq, esc, final: m.final === true };
    if (acordo.fechado || !noTick0()) return;
    const antes = escalacaoDoMundo(1 - lado);
    porEscalacao(1 - lado, esc);
    if (A.editorAberto()) acordo.velho = true;
    else if (!mesmaEscalacao(antes, escalacaoQuerida(1 - lado, esc))) {
      A.refazer();
      if (A.tela()?.aberta) A.tela().aviso(`${nomeOutro} mudou o time.`, 2500);
    }
    if (acordo.dele.final && fecharAcordo()) ao.fase?.(faseRemota);
  }
  function receberTick0(m) {
    if (!Number.isInteger(m.h) || m.h < 0 || m.h > 0xffffffff) return;
    acordo.visto = true;
    acordo.h0.dele = m.h >>> 0;
    conferirAcordo();
  }
  /** Os dois hashes do tick 0 diferentes: a dessincronia de sempre (o aviso, nada conta), antes do 1º passo (n = -1). */
  function conferirAcordo() {
    if (s.dessinc || conferirTick0(acordo.h0.meu, acordo.h0.dele) !== 'diferente') return;
    // (a mesma marca do online.js conferir: o estadoConexao e o aviso da página leem dela; só a página a escreve aqui)
    s.dessinc = { n: -1, meu: acordo.h0.meu, dele: acordo.h0.dele, tick0: true };
  }
  /**
   * Fecha o acordo (uma vez): a minha final e a dele (ou a página dele de antes: a do pedido para ele) no mundo do tick 0 — refeito só
   * se ele ainda não for esse — e o hash dele ao outro. Fora do tick 0, com o editor aberto ou voltando (item 44), nada.
   */
  function fecharAcordo() {
    if (!acordo.ligado || acordo.volta || acordo.fechado || encerrado) return false;
    if (!acordo.minha.final || !(acordo.dele?.final || acordo.antigo) || !noTick0() || A.editorAberto()) return false;
    const dele = acordo.dele?.final ? acordo.dele.esc : null;
    porEscalacao(lado, acordo.minha.esc);
    porEscalacao(1 - lado, dele);
    if (!mesmaEscalacao(escalacaoDoMundo(lado), escalacaoQuerida(lado, acordo.minha.esc))
      || !mesmaEscalacao(escalacaoDoMundo(1 - lado), escalacaoQuerida(1 - lado, dele))) A.refazer();
    acordo.velho = false;
    acordo.fechado = true;
    acordo.h0.meu = A.hash(A.mundo()) >>> 0;
    enviarControle({ tipo: 'hash0', h: acordo.h0.meu });
    conferirAcordo();
    return true;
  }
  /** Quem volta (item 44): as duas escalações do tick 0 vieram com o log (esc: {0, 1}) — o mundo do pedido é refeito com elas ANTES
   *  dos passos refeitos (sem elas, o Personalizar de qualquer um separava os mundos já no passo 0; a que não vale fica a do pedido
   *  e os hashes do log acusam) e ficam para um log futuro. */
  function escalacoesDaVolta(esc) {
    if (!acordo.ligado || !esc || typeof esc !== 'object') return;
    const e = [0, 1].map(t => (esc[t] == null ? null : escalacaoNormal(esc[t], elencoDe(t))));
    acordo.minha = { seq: acordo.minha.seq + 1, esc: e[lado], final: true };
    acordo.dele = { seq: 1e9, esc: e[1 - lado], final: true };
    acordo.visto = true;
    if (e[0] == null && e[1] == null && !A.lerTimes()) return;
    A.porTimes({ ...(A.timesPedido ?? {}), 0: e[0] ?? A.timesPedido?.[0], 1: e[1] ?? A.timesPedido?.[1] });
    A.refazer();
  }
  mandarAcordo();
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
        // (item 107) com o acordo, as duas escalações do tick 0 vão junto: o mundo de quem volta nasce do pedido e as recebe antes
        // dos passos refeitos (sem elas, o Personalizar de qualquer um dos dois separava os mundos já no passo 0)
        lg = { ...O.logParaTexto(O.logDaSessao(s)), pausas: pausasDoOutro, ...(acordo.ligado ? { esc: escalacoesDoAcordo() } : {}) };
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
    escalacoesDaVolta(m.log?.esc);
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
  document.body.append(aviso);
  // (item 42) o sinal: dentro do #hud (some com ele no pré-jogo, na tela antes do jogo e com o HUD escondido; o hud.js o deixa
  // inert com a pausa aberta), três barras em SVG
  const NS = 'http://www.w3.org/2000/svg';
  const sinalEl = el('div', { id: 'online-sinal', class: 'online-sinal', 'data-caixa': 'sinal', role: 'img', 'aria-label': rotuloSinal(null), 'data-barras': '0', 'data-estado': 'medindo' });
  {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 14 14'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    for (const [x, y] of [[0, 9], [5.5, 5], [11, 1]]) {
      const r = document.createElementNS(NS, 'rect');
      for (const [k, v] of [['x', x], ['y', y], ['width', 3], ['height', 14 - y], ['rx', 0.8]]) r.setAttribute(k, String(v));
      svg.append(r);
    }
    sinalEl.append(svg);
  }
  (document.getElementById('hud') ?? document.body).append(sinalEl);
  const medidor = criarMedidorSinal();
  let sinalEscritas = 0, sinalForcado = null;
  /** O sinal à vista: escreve no DOM só quando muda. */
  function pintarSinal(v) {
    const b = String(v.barras);
    if (sinalEl.dataset.barras === b && sinalEl.dataset.estado === v.estado) return;
    if (sinalEl.dataset.barras !== b) sinalEl.dataset.barras = b;
    if (sinalEl.dataset.estado !== v.estado) sinalEl.dataset.estado = v.estado;
    const nome = rotuloSinal(v);
    if (sinalEl.getAttribute('aria-label') !== nome) sinalEl.setAttribute('aria-label', nome);
    sinalEscritas++;
  }
  /** A leitura do sinal a cada SINAL.cadaMs (o medidor puro) e o que fica à vista. */
  function atualizarSinal(agora, conexao, visivel) {
    if (sinalEl.hidden !== !visivel) sinalEl.hidden = !visivel;
    if (medidor.ler(agora, s.rtts, s.recebidos, conexao) && !sinalForcado) pintarSinal(medidor.sinal);
  }
  let avisoChave = '';
  function mostrar(chave, titulo, sub = '', botoes = []) {
    const k = chave + '|' + titulo + '|' + sub;
    if (k === avisoChave) return;
    avisoChave = k;
    // (item 98: o tipo, para o CSS tirar o da pausa combinada com a pausa aberta)
    if (aviso.dataset.tipo !== chave) aviso.dataset.tipo = chave;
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
    marcarMenu();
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
    // (item 44) a pausa do outro é só informativa: com a ligação fechada (ele caiu) ou passado o prazo dela sem o 'retoma' (ele
    // sumiu no meio dela: o 'retoma' sai no começo da contagem, até PAUSA_MS), ela sai — o aviso da queda (a contagem da volta, o
    // W.O.) não fica atrás de "Pausado por … 0:00"
    if (pausaDele && (estadoLig.estado === 'fechado' || agora - pausaDele.desde > PAUSA_MS + 5000)) pausaDele = null;
    if (s.dessinc) {
      encerrado = true;
      sinalEl.hidden = true;
      marcarTempoPausa(null);
      mostrar('dessinc', 'Os dois aparelhos ficaram diferentes por um erro do jogo.', 'A partida foi encerrada sem resultado: nada conta.',
        [{ texto: 'Voltar ao Total Match', primario: true, fn: () => ao.dessinc?.(s.dessinc) }]);
      return true;
    }
    if (encerrado || ctx.fim) { esconder(); sinalEl.hidden = true; marcarTempoPausa(null); return false; }
    // (item 30) a entrada do outro para o meu próximo passo já chegou: a espera acabou neste quadro
    const c = conexaoNoQuadro(O.estadoConexao(s, agora), O.podePassar(s));
    // (item 98) os segundos da pausa combinada também dentro da pausa aberta (o aviso dela sai com a pausa aberta: CSS)
    marcarTempoPausa(pausa ? (pausa.volta != null ? pausa.volta - agora : PAUSA_MS - (agora - pausa.desde)) : pausaDele ? PAUSA_MS - (agora - pausaDele.desde) : null);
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
    // (item 42) o sinal (antes: o selo "Conexão instável", só com o instável e sem aviso maior): sempre à vista no jogo, 2 leituras
    // por segundo; na tela antes do jogo ele mede, mas o #hud está escondido atrás dela. O instável é a FALTA DE PACOTE (não o
    // "parado" do online.js: esperar a cena do outro não é conexão ruim — item 30)
    // (item 44: o outro voltando — a página dele recarregada refazendo a partida, sem pacote do jogo até acabar — também é um motivo
    // conhecido, enquanto as notícias dele chegam; a ligação caída não: o instável é verdade)
    const motivo = !!pausa || !!pausaDele || (faseRemota >= 0 && faseRemota < 3) || !!(s.estadoRemoto & E_CENA)
      || !!(voltaOutro && agora - voltaOutro.ultimo < VOLTA_SILENCIO_MS);
    atualizarSinal(agora, conexaoDoSinal(c.semPacoteMs, motivo), true);
    return !!pausa;
  }

  // ------------------------------------------------------------------ o menu (pausa) do online: Pausar e Sair
  let bPausar = null, bSair = null, txSair = null, sairArmado = 0, tempoTit = null, tempoCmd = null, tempoTxt = null;
  /** (item 98) O texto do Sair: armado pelo meio ('toque' | 'mouse' | 'teclado' | 'pad') ou o de sempre (null). */
  function pintarSair(meio) {
    if (!txSair) return;
    if (!meio) { txSair.textContent = 'Sair da partida'; txSair.removeAttribute('aria-label'); delete bSair.dataset.armado; return; }
    bSair.dataset.armado = meio;
    if (meio === 'pad') { txSair.replaceChildren(el('i', { classe: 'pc-disco pc-a', 'aria-hidden': 'true', texto: 'A' }), ' ' + TEXTO_SAIR.pad); txSair.setAttribute('aria-label', 'A de novo: sair'); }
    else { txSair.textContent = TEXTO_SAIR[meio]; txSair.removeAttribute('aria-label'); }
  }
  const icPausa = () => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 8 10'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    for (const x of [0, 5]) { const r = document.createElementNS(NS, 'rect'); for (const [k, v] of [['x', x], ['y', 0], ['width', 3], ['height', 10], ['rx', 0.6]]) r.setAttribute(k, String(v)); svg.append(r); }
    return svg;
  };
  function montarMenu() {
    const acoes = document.getElementById('menu-acoes');
    if (!acoes || document.getElementById('btn-online-pausar')) return;
    bPausar = el('button', { type: 'button', classe: 'btn', id: 'btn-online-pausar' });
    // (o texto do item no <span class="item-txt">, como os da pausa: o "…" de segurança)
    bPausar.append(el('span', { classe: 'item-txt', texto: 'Pausar a partida' }), ' ', el('small', { classe: 'estado', texto: `${pausasRestam} restantes` }));
    bSair = el('button', { type: 'button', classe: 'btn', id: 'btn-online-sair' });
    const descSair = el('small', { classe: 'desc', id: 'desc-online-sair', texto: 'conta como derrota' });
    txSair = el('span', { classe: 'item-txt', texto: 'Sair da partida' });
    bSair.append(txSair, ' ', descSair);
    bSair.setAttribute('aria-describedby', 'desc-online-sair');
    // pelo toque, no pointerup do MESMO dedo (aoTocar: com outro dedo parado na tela o click não vem); mouse e teclado pelo click.
    // (item 98) com a MINHA pausa combinada correndo o item vira "Continuar a partida" (o aviso com o botão dela sai com a pausa
    // aberta): continua e fecha a pausa
    aoTocar(bPausar, () => {
      if (bPausar.disabled) return;
      if (pausa && pausa.volta == null) { retomar(performance.now()); ao.menuRetomar?.(); return; }
      ao.menuPausar?.();
    });
    // sair pede confirmação: o 1º toque arma (3 s), o 2º sai. (item 98) O texto armado pelo meio que armou: "Toque de novo: sair"
    // (o toque), "Clique de novo: sair" (o mouse), "Enter de novo: sair" (o teclado), "Ⓐ de novo: sair" (o controle, com o disco
    // da linha dos comandos). Curto: "Toque de novo para sair" passava da linha com o foco no PC e em 667×375 (F1 do item 58)
    aoTocar(bSair, ev => {
      const agora = performance.now();
      if (agora - sairArmado < 3000) { sairArmado = 0; ao.menuSair?.(); return; }
      sairArmado = agora;
      // (o último meio usado AGORA, pela entrada — ao.meio —: o #menu[data-entrada] só muda no fim do quadro, e o 1º Ⓐ do controle
      // depois do teclado chegava aqui com o 'teclado' de antes)
      pintarSair(meioDoSair(ev, ao.meio?.() ?? document.getElementById('menu')?.dataset.entrada));
      setTimeout(() => { if (performance.now() - sairArmado >= 2900) pintarSair(null); }, 3000);
    });
    // a pausa do item 58: o Pausar logo depois do "Voltar ao jogo" e o Sair por último
    const cont = document.getElementById('btn-continuar');
    if (cont && cont.parentElement === acoes) cont.after(bPausar); else acoes.prepend(bPausar);
    acoes.append(bSair);
    // (item 98) os lugares dos segundos da pausa combinada: no título da faixa (depois do nome da competição, que cede o lugar) e
    // no fim da linha dos comandos do PC
    const topo = document.querySelector('#menu .pausa-faixa .janela-topo');
    if (topo) { tempoTit = el('span', { classe: 'online-pausa-tempo', 'aria-hidden': 'true' }); tempoTit.append(icPausa(), el('b')); topo.append(tempoTit); }
    const cmds = document.querySelector('#menu .pausa-comandos');
    if (cmds) { tempoCmd = el('span', { classe: 'pc-pausa-online' }); tempoCmd.append(icPausa(), el('b')); cmds.append(tempoCmd); }
  }
  function marcarMenu() {
    if (!bPausar) return;
    const minha = !!pausa && pausa.volta == null && !encerrado;
    const tx = bPausar.querySelector('.item-txt'), est = bPausar.querySelector('small');
    const texto = minha ? 'Continuar a partida' : 'Pausar a partida';
    if (tx.textContent !== texto) tx.textContent = texto;
    est.textContent = minha ? '' : pausasRestam ? `${pausasRestam} ${pausasRestam === 1 ? 'restante' : 'restantes'}` : 'nenhuma restante';
    est.hidden = minha;
    bPausar.disabled = minha ? false : pausasRestam <= 0 || !!pausa || encerrado;
  }
  /** (item 98) Os segundos da pausa combinada (a minha, a contagem da volta ou a do outro; null = nenhuma) nos dois lugares da pausa. */
  function marcarTempoPausa(ms) {
    const raiz = document.documentElement, com = ms != null;
    if (raiz.classList.contains('online-pausa') !== com) raiz.classList.toggle('online-pausa', com);
    const t = com ? relogioPausa(ms) : '';
    if (t === tempoTxt) return;
    tempoTxt = t;
    for (const e of [tempoTit, tempoCmd]) if (e) e.lastChild.textContent = t;
  }
  montarMenu();

  function sair() {
    if (encerrado) return;
    encerrado = true;
    enviarControle({ tipo: 'abandono' });
  }

  /** (item 107) As escalações do acordo por time ({0, 1}: a normal ou null = a do pedido) — as que valem no mundo do tick 0. */
  function escalacoesDoAcordo() {
    return { [lado]: acordo.minha.esc, [1 - lado]: acordo.dele?.esc ?? null };
  }
  return {
    s, lado, nomeOutro, enviarPacote, enviarControle, quadro, pausar, retomar, sair,
    // ---- (item 107) o acordo do tick 0 (o Personalizar no online; contrato "Online 1×1", parte "O Personalizar no online")
    /** O Personalizar vale agora? (só com o acordo, antes do meu Pronto e de ele fechar) */
    get personalizarVale() { return personalizarVale(); },
    /** O PRONTO do editor (a escalação provisória, {formacao, vagas, tatica}): vale no meu mundo do tick 0 e vai ao outro. */
    minhaEscalacao(esc) {
      if (!personalizarVale()) return false;
      const e = escalacaoNormal(esc, elencoDe(lado));
      if (!e) return false;
      porEscalacao(lado, e);
      acordo.velho = false;
      A.refazer();
      return definirEscalacao(e, false);
    },
    /** O meu Pronto (ou, sem a tela, o 3D pronto): a minha escalação FINAL e, com a do outro, o acordo fechado. */
    prontoAcordo() { if (definirEscalacao(acordo.minha.esc, true) || acordo.minha.final) fecharAcordo(); },
    /** A cada quadro antes do 1º passo (a tela, o pré-jogo, o jogo): a página do outro de antes e o acordo que já dá para fechar. */
    quadroAcordo(agora) {
      if (!acordo.ligado || acordo.volta || (acordo.fechado && conferirTick0(acordo.h0.meu, acordo.h0.dele) !== 'espera')) return;
      if (!acordo.antigo && outroSemAcordo(acordo.visto, acordo.prontoDesde, agora)) acordo.antigo = true;
      fecharAcordo();
    },
    /** O editor fechou: a escalação do outro que chegou com ele aberto vale agora (o mundo do tick 0 refeito). */
    refazerSeVelho() { if (acordo.velho && !A.editorAberto() && noTick0()) { acordo.velho = false; A.refazer(); } },
    /** As duas escalações finais no mundo do tick 0 e o meu hash mandado (sem o acordo, true: a saída da tela não espera nada). */
    get acordoFechado() { return !acordo.ligado || acordo.volta || acordo.fechado; },
    /**
     * O acordo: {ligado, volta, minha, dele, visto, antigo, h0: {meu, dele}, tick0: 'espera' | 'igual' | 'diferente', esc: as do mundo
     * do tick 0 por time, fechado, personalizar}.
     */
    get acordo() {
      return { ligado: acordo.ligado, volta: acordo.volta, minha: { ...acordo.minha }, dele: acordo.dele ? { ...acordo.dele } : null, visto: acordo.visto,
        antigo: acordo.antigo, h0: { ...acordo.h0 }, tick0: conferirTick0(acordo.h0.meu, acordo.h0.dele), esc: escalacoesDoAcordo(),
        fechado: acordo.fechado, espera: this.esperaTick0, personalizar: personalizarVale() };
    },
    /**
     * O 1º passo espera o acordo: o hash do tick 0 dos dois, igual (com o acordo, fora da volta e sem a página de antes do outro). Com
     * os dois diferentes a dessincronia já foi marcada (a página encerra).
     */
    get esperaTick0() { return acordo.ligado && !acordo.volta && !acordo.antigo && conferirTick0(acordo.h0.meu, acordo.h0.dele) !== 'igual'; },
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
    /** (item 98, testes) o texto do Sair armado por um meio (sem armar: nada sai no 2º toque); null volta ao de sempre. */
    sairArmadoDeTeste(meio) { sairArmado = 0; pintarSair(meio && TEXTO_SAIR[meio] ? meio : null); return bSair?.dataset.armado ?? null; },
    /** (item 98) a pausa combinada da vez: 'minha' | 'dele' | null e o texto do tempo à vista. */
    get pausaCombinada() { return { de: pausa ? 'minha' : pausaDele ? 'dele' : null, contagem: !!pausa && pausa.volta != null, tempo: tempoTxt || null }; },
    get encerrado() { return encerrado; },
    get estadoLigacao() { return estadoLig; },
    /** (item 42) o sinal à vista: {estado, barras, mediana, p95 (da última leitura; null sem ela), escritas (no DOM)}. */
    get sinal() {
      const v = medidor.sinal, l = medidor.leitura;
      return { estado: v.estado, barras: v.barras, mediana: l?.mediana ?? null, p95: l?.p95 ?? null, leituras: medidor.leituras, escritas: sinalEscritas,
        aVista: { estado: sinalEl.dataset.estado, barras: +sinalEl.dataset.barras }, forcado: !!sinalForcado };
    },
    /** (item 42, testes) força o sinal à vista ({estado, barras}) até sinalDeTeste(null). */
    sinalDeTeste(v) { sinalForcado = v ? { estado: String(v.estado ?? 'ok'), barras: v.barras | 0 } : null; pintarSinal(sinalForcado ?? medidor.sinal); return true; },
    /** (item 42, só nos testes: o BroadcastChannel) a rede de mentira deste lado: {atraso (ms, tudo o que sai), corte (os pacotes do jogo)}. */
    /** (item 98, só nos testes: o BroadcastChannel) as pausas combinadas deste lado de volta a n (0–3): o teste-pausa-tela mede 9 telas
     *  com a MINHA pausa correndo, e com a máquina carregada as 3 de 60 s acabavam antes da 9ª. Devolve as que restam (false fora dos testes). */
    pausasDeTeste(n) { if (!bc) return false; pausasRestam = Math.max(0, Math.min(PAUSAS, n | 0)); marcarMenu(); return pausasRestam; },
    redeTeste(v = {}) { if (!bc) return false; if (v.atraso != null) rede.atraso = Math.max(0, +v.atraso || 0); if (v.corte != null) rede.corte = !!v.corte; return { atraso: rede.atraso, corte: rede.corte }; },
  };
}
