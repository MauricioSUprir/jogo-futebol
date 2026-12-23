// A interface dos TESTES (window.__golaco inteiro): só com o teste automatizado (navigator.webdriver), os prints (?prints=1) ou ?api=1 —
// quem joga nunca a baixa (item 152: eram 74 KB do main.js na carga de todo mundo). O main.js deixa sempre o núcleo (versao, pronto,
// carga, soltar3d, perf()) e __golaco.completar(), que a traz pelo console. Aqui NADA é da página: tudo o que é lido ou mudado dela vem
// pelo `PAG` (main.js pontesDaApi: um getter por estado, um setter só no que um teste muda), e os módulos, pelo import de sempre (já
// baixados pela página, menos o que ela pede sob demanda). Peça nova da página que um teste precisa ver entra nos dois lugares.
import { assumirControle } from './acoes.js';
import { J as JUNTA, NJ } from './anim.js';
import * as CFG from './config.js';
import { montarFalta } from './faltas.js';
import { teleportar, regrasPartida, minutoDeJogo, acrescimoDeJogo } from './partida.js';
import { ID_TM, PEDIDO_TM, MENSAGENS as MENSAGENS_TM } from './ponte-tm.js';
import { NJX } from './pose-estendida.js';
import { segundoDeJogo } from './relogio-placar.js';
import { autorEventos } from './render/autor-gol.js';
import { forcarFesta } from './render/festa.js';
import { OCULTA } from './render/jogador3d.js';
import { redeAtiva, deslocamento, fixo as fixoRede } from './render/rede-onda.js';
import { criarAnel, jogadorNoTick } from './render/replay-anel.js';
import { QUEDA } from './render/ritmo-desenho.js';
import { estadoSombra, esperarSombra, forcaTesteSombra } from './render/sombra-estadio-gpu.js';
import { hashMundo, jogadorPorId } from './sim.js';
import { infoTecnicos } from './tecnicos.js';
import * as THREE from 'three';

let PAG = null;

/** Resumo de uma série de medidas (ms): média, p95 e máximo. */
function resumo(arr, n, ini) {
  if (!n) return { media: 0, p95: 0, max: 0 };
  const v = new Float64Array(n);
  for (let k = 0; k < n; k++) v[k] = arr[(ini + k) % PAG.MQ];
  let soma = 0, max = 0;
  for (let k = 0; k < n; k++) { soma += v[k]; if (v[k] > max) max = v[k]; }
  v.sort();
  return { media: soma / n, p95: v[Math.min(n - 1, Math.floor(0.95 * n))], max };
}
function resumoTime(t) {
  return { elenco: t.elenco, formacao: t.formacao, vagas: { ...t.vagas }, tatica: { ...t.tatica }, pendente: t.pendente ? structuredClone(t.pendente) : null, saiu: [...t.saiu], subs: { ...t.subs }, versao: t.versao };
}
/** Os lances guardados (cópias, na ordem em que entraram: lances-guarda.js listar); [] sem o guardador. */
function lancesGuardados() { return PAG.guarda ? PAG.MOD_CEN.lg.listar(PAG.guarda) : []; }

/** A interface inteira (menos o núcleo do main.js), com os estados da página por `ponte` (main.js pontesDaApi). */
export function criarApi(ponte) {
  PAG = ponte;
  return {
    get mundo() { return PAG.mundo; },
    hash() { return hashMundo(PAG.mundo); },
    get passos() { return PAG.contPassos; },
    get alfa() { return PAG.alfa; },
    render: PAG.render,
    get qualidade() { return PAG.qAtual; },
    get hora() { return PAG.hora; },
    get camera() { return PAG.cam ? PAG.cam.modo : PAG.camInicial; },
    /** Para o laço automático da simulação (o desenho continua). */
    pausar(v = true) { PAG.pausaTeste = !!v; if (!v) PAG.laco.ultimo = null; },
    /**
     * Roda n passos já (síncrono). roteiro: [{x, z, botoes, acoes?}] (um por passo),
     * {x, z, botoes} fixo, 'demo' ou nada (parado). Devolve o hash do mundo.
     */
    rodarPassos(n, roteiro) {
      // (a cena de substituição nunca abre por aqui: só a faixa)
      PAG.emRodarPassos = true;
      try {
        for (let i = 0; i < n; i++) {
          let e, ac = null;
          if (Array.isArray(roteiro)) { e = roteiro[Math.min(i, roteiro.length - 1)]; ac = e.acoes ?? null; }
          else if (roteiro === 'demo') e = PAG.entradaDemoDoMundo(PAG.mundo);
          else e = roteiro;
          e = e ?? { x: 0, z: 0, botoes: 0 };
          // a edição na fila (Editar time / editarTime) entra no 1º passo, como no laço da página (e a do Livre)
          if (PAG.edicaoNaFila) { ac = ac ? [PAG.edicaoNaFila, ...ac] : [PAG.edicaoNaFila]; PAG.edicaoNaFila = null; }
          { const al = PAG.PAG_LIVRE?.tirarDaFila(); if (al) ac = ac ? [al, ...ac] : [al]; }
          PAG.rodarPasso({ x: e.x ?? 0, z: e.z ?? 0, mx: e.mx, mz: e.mz, botoes: e.botoes ?? 0, iaCobra: !!(e.ia || e.iaCobra) }, ac);
        }
      } finally { PAG.emRodarPassos = false; }
      return hashMundo(PAG.mundo);
    },
    /**
     * Mundo novo: {modo: 'partida' | 'ataque' | 'conducao', semente, minutosPorTempo (partida), ...as
     * opções de criarTreino}. Sem modo, o da página (partida, ou o do ?modo=). Devolve o hash.
     */
    reiniciar(opc = {}) {
      return PAG.trocarMundo(PAG.criarMundoTreino(opc));
    },
    /**
     * O tempo de jogo e a dificuldade (item 33): o estado da página e do mundo, e as mudanças pelo mesmo caminho da pausa
     * (duracao(min), dificuldade(nivel): true se valeu; recusa com o pedido travando e no online).
     */
    ajustes: {
      get estado() {
        return { ...PAG.ajustes, duracaoMundo: PAG.mundo?.partida && PAG.mundo.modo === 'partida' ? PAG.mundo.partida.ticksPorTempo * PAG.PASSO / 60 : null,
          ticksPorTempo: PAG.mundo?.partida?.ticksPorTempo ?? null, dificuldadeMundo: PAG.mundo?.modo === 'partida' ? (PAG.mundo.dificuldade ?? 'normal') : null,
          temCampo: !!PAG.mundo && 'dificuldade' in PAG.mundo, prefs: { minutosPorTempo: PAG.lerPrefs().minutosPorTempo ?? null, dificuldade: PAG.lerPrefs().dificuldade ?? null } };
      },
      duracao(min) { return PAG.mudarAjuste('duracao', min); },
      dificuldade(n) { return PAG.mudarAjuste('dificuldade', n); },
    },
    /** As notas escondidas (o Overall escondido do Modo Leilão do TM, PR 6; ?notasOcultas=1 nos testes): só a tela. */
    get notasOcultas() { return PAG.NOTAS_OCULTAS; },
    /** O mata-mata da página (itens 36 e 37: o pedido do TM ou o ?mataMata=1|pen; null sem ele) — {diferenca, prorrogacao}. */
    get mataMata() { return PAG.MATA_MATA ? { ...PAG.MATA_MATA } : null; },
    /** Põe uma edição do time na fila (entra no próximo passo, como a do "Editar time"). */
    editarTime(ed) { PAG.edicaoNaFila = ed ?? null; },
    get edicaoNaFila() { return PAG.edicaoNaFila; },
    /**
     * Total Match (?tm; null sem ele): o pedido, o time do humano, o travado ("só o meu jogador"; id no mundo ou null), o
     * mapa id → {tmId, nome, lado}, a súmula (cópia), o resultado do contrato agora, o "Simular o resto" (Promise com o
     * resultado), as mensagens mandadas ao TM e o que está gravado em localStorage["tm3d:resultado:<id>"].
     */
    tm: PAG.TM ? {
      get id() { return ID_TM; },
      get pedido() { return PEDIDO_TM; },
      get humano() { return PAG.TIME_HUMANO; },
      get trava() { return PAG.TRAVA_TM; },
      get mapa() { return PAG.TM.mapa; },
      get controlado() { return PAG.mundo.controlado?.[PAG.TIME_HUMANO] ?? null; },
      get simulando() { return !!PAG.simulandoTM; },
      /** O Rumo ao Estrelato no banco (item 38; null sem ele): {id, minuto, fase, sai, entrouMin, entrouTick} do mundo de agora. */
      get banco() { const b = PAG.mundo.bancoTM; return b ? { id: b.id, minuto: b.minuto, fase: b.fase, sai: b.sai, entrouMin: b.entrouMin, entrouTick: b.entrouTick } : null; },
      /** "Avançar até entrar" (Promise: true = chegou ao minuto). */
      avancarBanco() { return PAG.avancarBanco(); },
      /** O Palpite assistido (item 39): ninguém joga. */
      get assistir() { return PAG.ASSISTIR_TM; },
      get mensagens() { return MENSAGENS_TM.map(m => ({ ...m })); },
      sumula() { return PAG.sumula ? structuredClone({ ...PAG.sumula, autor: undefined }) : null; },
      resultado() { return PAG.resultadoAtualTM(); },
      simularResto() { return PAG.simularResto(); },
      /**
       * As fotos da edição pro (item 31; testes): n (endereços aceitos no pedido), pedidas, prontas (decodificadas), erros, os
       * instantes (performance.now) do pronto e da 1ª pedida, de(id) → {url, estado: 'pronta' | 'carregando' | 'erro' | null, quadro}
       * e (item 112) quadros e ligas.
       */
      get fotos() {
        return {
          n: PAG.FOTOS.url?.size ?? 0, pedidas: PAG.FOTOS.pedidas, prontas: PAG.FOTOS.ok.size, erros: PAG.FOTOS.erro.size, primeiraEm: PAG.FOTOS.primeiraEm, prontoEm: PAG.FOTOS.prontoEm,
          de(id) { const u = PAG.FOTOS.url?.get(id) ?? null; return { url: u, estado: PAG.FOTOS.ok.has(id) ? 'pronta' : PAG.FOTOS.erro.has(id) ? 'erro' : PAG.FOTOS.im.has(id) ? 'carregando' : null, quadro: PAG.FOTOS.quadros.get(id) ?? null }; },
          quadros: PAG.FOTOS.quadros.size, ligas: PAG.FOTOS.Q?.ligas() ?? [],
        };
      },
      resultadoGravado() { try { return JSON.parse(localStorage.getItem('tm3d:resultado:' + ID_TM) || 'null'); } catch (_) { return null; } },
    } : null,
    /**
     * Disputa de pênaltis (null fora dela): o resumo (disputa.js resumoDisputa), as bolinhas da tela (disputa-tela.js) e o
     * plano da câmera agora.
     */
    get disputa() { return PAG.mundo.disputa && PAG.MOD_DISP ? PAG.MOD_DISP.resumoDisputa(PAG.mundo) : null; },
    telaDisputa() { return PAG.telaDisp ? PAG.telaDisp.estado() : null; },
    get planoCamera() { return PAG.cam ? PAG.cam.cinema : null; },
    // bola parada (testes): o módulo sob demanda, o estado, a linha só no desenho, os pontos da linha
    // (item 65: arrasto = o arrasto da curva no toque agora, entrada.js arrastoCurva — {ativo, nivel, alvo, enviados} ou null)
    bolaParada: { carregar: PAG.carregarBP, get estado() { return PAG.bp.tela?.estado(PAG.mundo, PAG.cam, PAG.bp.plano) ?? null; }, get tv() { return PAG.cam ? { ...PAG.cam.enquadramento, cortou: PAG.cam.cortou } : null; }, linha(v) { PAG.bp.linha = !!v; }, pontos: () => PAG.bp.tela?.pontos(PAG.mundo) ?? [], get arrasto() { return PAG.entrada?.arrastoCurva ?? null; } },
    /** Modo Livre: escolha(), ajustar({linha, goleiro}), recomecar('meio' | 'pe'), naFila (livre-pagina.js api; null fora). */
    get livre() { return PAG.PAG_LIVRE ? PAG.PAG_LIVRE.api : { escolha: () => null, ajustar: () => null, recomecar: () => null, naFila: null }; },
    /** Online 1×1 (testes): o estado da sessão — passo, atraso, RTT, paradas, os hashes guardados ([n, h]) e o placar. */
    get online() {
      if (!PAG.PAG_ONLINE) return null;
      const s = PAG.PAG_ONLINE.s;
      return { lado: s.lado, n: s.n, D: s.D, rtt: s.rtt, paradas: s.paradas, dessinc: s.dessinc, hashes: [...s.hashesLoc.entries()],
        placar: [PAG.mundo.placar?.[0] ?? 0, PAG.mundo.placar?.[1] ?? 0], estado: PAG.mundo.partida?.estado ?? null, tick: PAG.mundo.tick,
        conexao: PAG.MOD_ON.estadoConexao(s, performance.now()).estado, pausado: PAG.PAG_ONLINE.pausado, pausasRestam: PAG.PAG_ONLINE.pausasRestam,
        // (item 64: as fases — 0 tela, 1 pronto, 2 pré-jogo, 3 jogo; -1 = nenhum pacote do outro — e o abandono)
        fase: PAG.faseOnlineLocal(), faseRemota: PAG.PAG_ONLINE.faseRemota, encerrado: PAG.PAG_ONLINE.encerrado,
        // (o par do Leilão: o "Simular partida" — 'eu' | 'outro' | null — e o que o outro mandou)
        simular: PAG.ppOnline.simular ?? null, simularRemoto: PAG.PAG_ONLINE.simularRemoto, simularPendente: PAG.PAG_ONLINE.simularPendente, comSimular: PAG.simularOnline(),
        aviso: (() => { const a = document.getElementById('online-aviso'); return a && !a.hidden ? a.textContent : ''; })(),
        // (item 44) a volta depois de recarregar: a da página do online (eu, outro, logs, pedidos), a desta página (fase, alvo, p) e a
        // última feita (passos refeitos, ms deles e da espera toda)
        volta: { ...PAG.PAG_ONLINE.volta, pagina: PAG.voltaPg?.estado ?? null, feita: PAG.voltaPg?.feita ?? null, retomar: PAG.RETOMAR_ON },
        // (item 42) o sinal à vista e a rede de mentira (só com o BroadcastChannel)
        sinal: PAG.PAG_ONLINE.sinal, redeTeste: v => PAG.PAG_ONLINE.redeTeste(v), sinalDeTeste: v => PAG.PAG_ONLINE.sinalDeTeste(v),
        pausaCombinada: PAG.PAG_ONLINE.pausaCombinada, sairArmadoDeTeste: m => PAG.PAG_ONLINE.sairArmadoDeTeste(m),
        pausasRestam: PAG.PAG_ONLINE.pausasRestam, pausasDeTeste: n => PAG.PAG_ONLINE.pausasDeTeste(n),
        pausar: () => PAG.PAG_ONLINE.pausar(performance.now()), retomar: () => PAG.PAG_ONLINE.retomar(performance.now()),
        acordo: PAG.PAG_ONLINE.acordo }; // (item 107)
    },
    /** Carrega o Livre (livre.js + livre-pagina.js) antes de um reiniciar({modo: 'livre'}) — o trocarModo já carrega. */
    carregarLivre() { return PAG.carregarLivre().then(() => true); },
    /** Cópia de m.times[t] (partida) ou null. */
    estadoTime(t = PAG.TIME_HUMANO) { return PAG.mundo.times?.[t] ? structuredClone(PAG.mundo.times[t]) : null; },
    /**
     * Módulos sob demanda (config.js SOB_DEMANDA): ja() pede todos já (sem esperar a pré-carga) e devolve true quando
     * chegaram — os testes de navegador esperam por ele depois do pronto (waitForFunction); estado = {replay, editor, cenas}.
     */
    sobDemanda: {
      // (todos de uma vez, sem a ordem da pré-carga — SOB_ANTES: o teste espera pelo último)
      ja() { if (!this.carregado) for (const n of Object.keys(PAG.SOB)) PAG.carregarSobDemanda(n).catch(() => {}); return this.carregado; },
      get carregado() { return Object.values(PAG.SOB).every(s => s.ok); },
      get estado() { return { gol: PAG.SOB.gol.ok, subst: PAG.SOB.subst.ok, prejogo: PAG.SOB.prejogo.ok, replay: PAG.SOB.replay.ok, editor: PAG.SOB.editor.ok, cenas: PAG.SOB.cenas.ok, cadeiras: PAG.SOB.cadeiras.ok, pausa: PAG.SOB.pausa.ok, mocap: PAG.SOB.mocap.ok && !!PAG.MOC_D, fisico: PAG.SOB.fisico.ok && !!PAG.MOD_FIS, fotografos: PAG.SOB.fotografos.ok && !!PAG.fotografos, prepartida: !!PAG.MOD_PP }; },
    },
    /** A tela "Editar time" (aberto, abrir, voltar = PRONTO, esc, aba, rascunho). */
    editor: {
      get aberto() { return !!PAG.editor?.aberto; },
      abrir() { return PAG.abrirEditor(); },
      voltar() { return PAG.editor?.voltar(); },
      esc() { return PAG.editor?.esc(); },
      get aba() { return PAG.editor?.aba ?? null; },
      get modo() { return PAG.editor?.modo ?? null; },
      get rascunho() { return PAG.editor?.rascunho ?? null; },
    },
    /**
     * Tempos por quadro (ms) desde a última vez que foi zerado: sim (simulação), pose, jogadores
     * (atualização das matrizes de todos), desenho (render; GPU por software no headless) e cpu (o
     * quadro inteiro SEM o desenho: sim + pose + jogadores + câmera/HUD). opc.zerar recomeça.
     */
    medirQuadro(opc = {}) {
      const n = PAG.mq.n, ini = (PAG.mq.i - n + PAG.MQ) % PAG.MQ;
      let passos = 0;
      for (let k = 0; k < n; k++) passos += PAG.mq.passos[(ini + k) % PAG.MQ];
      const r = {
        quadros: n, passos,
        sim: resumo(PAG.mq.sim, n, ini), pose: resumo(PAG.mq.pose, n, ini), jogadores: resumo(PAG.mq.jog, n, ini),
        desenho: resumo(PAG.mq.des, n, ini), cpu: resumo(PAG.mq.cpu, n, ini),
      };
      if (opc.zerar) { PAG.mq.n = 0; PAG.mq.i = 0; PAG.mq.aSim = 0; PAG.mq.aPose = 0; PAG.mq.aPassos = 0; PAG.mq.aCena = 0; }
      return r;
    },
    /** Troca o mundo inteiro (testes e prints de conferência montam um mundo à parte). */
    trocarMundo(m) { return PAG.trocarMundo(m); },
    /** Ataque × defesa (estado do mundo, com a espera de 0,25 s para a defesa). */
    get fase() { return PAG.fase.atual; },
    /** Botões de toque: reaplica a fase visível e muda o tamanho (testes de layout). */
    sincronizarFase() { PAG.entrada.definirFase(PAG.fase.atual, PAG.fase.agora, PAG.fase.posseRival, PAG.lancaNaDefesa(PAG.mundo)); PAG.entrada.sincronizarFase(); },
    toqueTamanho(v) { PAG.comando('toqueTamanho', v); },
    relogio: {
      /** Relógio manual: o laço usa um tempo controlado (testes a 60/120/144 Hz). */
      usarManual(v = true) {
        PAG.relogioManual = !!v;
        // nunca volta no tempo (o HUD e os avisos comparam com o último instante visto)
        PAG.tempoManual = Math.max(PAG.tempoManual, performance.now());
        PAG.laco.ultimo = null; PAG.ultimoQuadro = null;
      },
      /** Avança o relógio manual em ms e roda um quadro já (simulação, câmera e desenho).
       *  opc.desenhar = false atualiza tudo mas pula só o render (prints mais rápidos). */
      avancar(ms, opc = {}) {
        PAG.tempoManual += ms;
        PAG.quadro(PAG.tempoManual, opc.desenhar !== false);
        return { passos: PAG.contPassos, alfa: PAG.alfa, bola: { ...PAG.render.bola } };
      },
      get agora() { return PAG.tempoManual; },
    },
    forcarEntrada(e) { PAG.entrada.forcar(e); },
    /**
     * Prints e testes de navegador: o adversário mais perto faz falta no controlado (time 0), como se fosse no último
     * passo — opc = {area: true → quem sofre é levado para dentro da área (pênalti); cartao: 'amarelo' | 'vermelho' |
     * null; segundo: true → quem faz a falta já tinha um amarelo (o 2º amarelo: o vermelho com `segundo`); doMeu: a falta é
     * do controlado}. Passa pelas regras e pelos eventos da página (apito, cartão, câmera) e pela decisão da cena do cartão
     * (como o fim do passo: decidirCartao). Devolve {parada, def, cond, cartao, cena (a cena do cartão começou ou está na
     * fila)}.
     */
    faltaDeTeste(opc = {}) {
      const m = PAG.mundo;
      if (!m.partida) return null;
      // doMeu: quem faz a falta é o controlado (time 0) e quem sofre, o adversário mais perto
      const meu = jogadorPorId(m, m.controlado[PAG.TIME_HUMANO]);
      if (!meu) return null;
      let outro = null, dm = Infinity;
      for (const o of m.jogadores) { if (o.time === meu.time || o.posicao === 'GOL') continue; const q = Math.hypot(o.x - meu.x, o.z - meu.z); if (q < dm) { dm = q; outro = o; } }
      if (!outro) return null;
      const c = opc.doMeu ? outro : meu, d = opc.doMeu ? meu : outro;
      const lado = m.ataca[c.time];
      if (opc.area) teleportar(c, lado * (CFG.CAMPO.meioX - 9), 3, lado > 0 ? 0 : Math.PI);
      // u, w: a falta a u m da linha de fundo atacada, w m do meio (o tiro livre direto com barreira dos prints)
      if (opc.u != null) teleportar(c, lado * (CFG.CAMPO.meioX - opc.u), opc.w ?? 0, lado > 0 ? 0 : Math.PI);
      teleportar(d, c.x - lado * 1.1, c.z + 0.3, lado > 0 ? 0 : Math.PI);
      c.vx = 0; c.vz = 0;
      m.bola.p.x = c.x + lado * 0.4; m.bola.p.z = c.z; m.bola.p.y = CFG.BOLA.raio;
      m.posse = c.id; m.naMao = null; m.voo = null; m.parada = null; m.partida.estado = 'jogo'; m.golTick = null; m.foraDesde = null;
      if (opc.segundo) m.partida.cartoes[d.id] = 1;
      const f = montarFalta(m, d, c, 'bote', true);
      if ('cartao' in opc) f.cartao = opc.cartao;
      else if (opc.segundo) f.cartao = 'amarelo';
      m.eventos = []; m.faltaPendente = f;
      regrasPartida(m);
      PAG.estadioPasso(m.eventos);
      for (const ev of m.eventos) PAG.tratarEvento(ev);
      // a cena do cartão (como no fim do passo) e a faixa do expulso pendente
      PAG.decidirCartao(m.eventos);
      PAG.talvezFaixaExpulso();
      return { parada: m.parada?.tipo ?? null, def: d.id, cond: c.id, cartao: f.cartao, cena: !!PAG.cenaCartao || PAG.filaCenas.some(it => it && it.tipo === 'cartao') };
    },
    /**
     * Cenas de teste e de prints da partida (pedidos do dono de 11/10): monta o lance e devolve os ids. Mexe no mundo —
     * só para testes de navegador e prints (o jogo nunca chama).
     *  'pressao': um adversário de linha com a bola no meu campo, parado, o meu time em volta (para segurar o PRESSÃO);
     *  'goleiroMao': o meu goleiro com a bola nas mãos, controlado, perto da marca do pênalti;
     *  'goleiroPe': o meu goleiro com a bola no pé, controlado, na área, com a mão valendo (o PEGAR aparece e pega);
     *  'goleiroPeRecuo': o mesmo, com o recuo valendo (Regra 12.2: o PEGAR não aparece; a tecla O marca a infração).
     */
    cenaDeTeste(nome) {
      const m = PAG.mundo;
      if (!m.partida) return null;
      const lado = m.ataca[PAG.TIME_HUMANO], gx = -lado * CFG.CAMPO.meioX;
      // a parada em andamento acaba (o cobrador, parado nela, volta a se mexer — como partida.js encerrarParada)
      const pr = m.parada;
      if (pr && pr.cobrador != null && pr.papel != null) { const c0 = jogadorPorId(m, pr.cobrador); if (c0 && c0.papel === 'parado') c0.papel = pr.papel; }
      m.parada = null; m.partida.estado = 'jogo'; m.golTick = null; m.foraDesde = null; m.voo = null; m.naMao = null; m.posse = null;
      if (m.regraMao) { m.regraMao.semMao = -1; m.regraMao.soltou = -1; }
      for (const j of m.jogadores) { j.pedido = null; j.carga = null; j.recebe = null; j.segura = null; j.defesa = null; j.mergulho = null; }
      const g = m.jogadores.find(o => o.time === PAG.TIME_HUMANO && o.posicao === 'GOL');
      if (nome === 'pressao') {
        let c = null;
        for (const o of m.jogadores) if (o.time !== PAG.TIME_HUMANO && o.posicao !== 'GOL' && (!c || o.vagaIdx > c.vagaIdx)) c = o;
        const cx = gx + lado * 32, cz = 4;
        teleportar(c, cx, cz, lado > 0 ? Math.PI : 0);
        m.bola.p.x = cx - lado * 0.34; m.bola.p.y = CFG.BOLA.raio; m.bola.p.z = cz; m.bola.v.x = 0; m.bola.v.y = 0; m.bola.v.z = 0; m.bola.rolando = true;
        m.posse = c.id;
        PAG.corteCamera = true;
        return { condutor: c.id };
      }
      if (!g) return null;
      teleportar(g, gx + lado * 9, 3, lado > 0 ? 0 : Math.PI);
      for (const o of m.jogadores) if (o.time !== PAG.TIME_HUMANO && o.posicao !== 'GOL' && Math.abs(o.x - gx) < 30) teleportar(o, gx + lado * (32 + (o.vagaIdx % 4) * 3), o.z, o.rumo);
      if (nome === 'goleiroMao') {
        // a bola já nas mãos (sem a junção de goleiro.js bolaNaMao, que a traria voando do meio-campo)
        m.naMao = g.id; m.posse = g.id; g.segura = { desde: m.tick, off: { x: 0, y: 0, z: 0 } };
      } else {
        m.bola.p.x = g.x + lado * 0.34; m.bola.p.y = CFG.BOLA.raio; m.bola.p.z = g.z; m.bola.v.x = 0; m.bola.v.y = 0; m.bola.v.z = 0; m.bola.rolando = true;
        m.posse = g.id;
        if (nome === 'goleiroPeRecuo') (m.regraMao ??= { semMao: -1, soltou: -1 }).semMao = g.time;
      }
      if (m.controlado[PAG.TIME_HUMANO] !== g.id) assumirControle(m, PAG.TIME_HUMANO, g);
      PAG.corteCamera = true;
      return { goleiro: g.id };
    },
    /**
     * Testes: a bola no pé do adversário de linha mais perto do controlado (a defesa de verdade). Devolve o id dele ou null.
     * (A máquina de passes manda a bola PARA o meu jogador — desde a auditoria dos botões isso é ataque: ele chega antes.)
     */
    bolaComAdversario() {
      const m = PAG.mundo, c = PAG.controlado();
      if (!c) return null;
      let o = null, dm = Infinity;
      for (const j of m.jogadores) {
        if (j.time === PAG.TIME_HUMANO || j.posicao === 'GOL' || j.papel === 'marcador' || j.papel === 'parado') continue;
        const d = Math.hypot(j.x - c.x, j.z - c.z);
        if (d < dm) { dm = d; o = j; }
      }
      if (!o) return null;
      const dono = m.posse != null ? jogadorPorId(m, m.posse) : null;
      if (dono && dono.cond) { dono.cond.toque = null; dono.cond.busca = false; }
      const b = m.bola;
      b.p.x = o.x + Math.cos(o.rumo) * 0.4; b.p.y = CFG.BOLA.raio; b.p.z = o.z + Math.sin(o.rumo) * 0.4;
      b.v.x = 0; b.v.y = 0; b.v.z = 0; b.rolando = true;
      m.posse = o.id; m.voo = null; m.naMao = null;
      return o.id;
    },
    /** Marcas da partida desenhadas (PRESSÃO e o anel dos 8 s): render/jogador3d.js indicadores. */
    get indicadores() { return PAG.jog3d ? PAG.jog3d.indicadores : null; },
    /**
     * Bola parada de teste (prints): a bola sai com o último toque certo e a partida monta o recomeço como no jogo.
     * tipo: 'lateral' | 'escanteio' (do time do humano, que cobra) | 'tiroDeMeta' (do time do humano: o goleiro dele).
     * opc (item 66, teste-camera-tela): time = o time que cobra (padrão o do humano; o outro = a IA cobrando, vista na TV) e
     * lado = 'ca' (z +, o lado da câmera) | 'la' (z −) — sem ele, os lados de sempre.
     */
    bolaParadaDeTeste(tipo, opc = {}) {
      const m = PAG.mundo;
      if (!m.partida) return null;
      const t = opc.time ?? PAG.TIME_HUMANO, lado = m.ataca[t], C = CFG.CAMPO;
      const sz = opc.lado === 'la' ? -1 : opc.lado === 'ca' ? 1 : 0;
      let x, z, ult;
      if (tipo === 'lateral') { x = lado * 14; z = (sz || 1) * (C.meioZ + 0.5); ult = 1 - t; }
      else if (tipo === 'escanteio') { x = lado * (C.meioX + 0.6); z = (sz || 1) * 10; ult = 1 - t; }
      else { x = -lado * (C.meioX + 0.6); z = (sz || -1) * 9; ult = 1 - t; }
      const j = m.jogadores.find(o => o.time === ult && o.posicao !== 'GOL');
      m.posse = null; m.naMao = null; m.voo = null; m.parada = null; m.partida.estado = 'jogo'; m.golTick = null; m.foraDesde = null;
      Object.assign(m.bola.p, { x, y: CFG.BOLA.raio, z }); Object.assign(m.bola.v, { x: 0, y: 0, z: 0 });
      m.partida.ultimoTime = ult; m.partida.ultimoId = j.id; m.partida.ultimoTick = m.tick;
      m.ultimoToque = { id: j.id, time: ult, tick: m.tick };
      return { tipo, x, z };
    },
    acao(a) { PAG.tratarAcao(a); },
    /** A qualidade já (a troca IMEDIATA: recria, os ganchos e compila no mesmo evaluate; a pausa usa a tela "Ajustando…"). */
    definirQualidade(nome) { PAG.comando('qualidade', nome, { imediato: true }); },
    /**
     * A queda automática de propósito (testes; item 45, C12): o nível de baixo SEM recriar o contexto (o MSAA fica), gravada nas
     * preferências como a natural (também com webdriver) e dita na pausa. Devolve {de, para, gravada} ou null (já na Baixa).
     */
    quedaDeTeste() {
      const de = PAG.qAtual, para = QUEDA.abaixo[de];
      if (!para || !PAG.cena3d) return null;
      PAG.cairQualidade({ de, para });
      PAG.RITMO.marcarTroca(performance.now());
      PAG.gravarQueda({ de, para });
      return { de, para, gravada: { ...PAG.prefs.qualidadeQueda } };
    },
    /** A qualidade (testes): escolha, nível, a queda da sessão e a gravada, se a troca pela pausa está em andamento. */
    get qualidadeEstado() { return { escolha: PAG.escolhaQ, atual: PAG.qAtual, sessao: PAG.quedaSessao, gravada: PAG.quedaGravada, agora: PAG.quedaAgora(), trocando: PAG.trocandoQ }; },
    /** O teto de quadros (item 45, C13; testes): {ligado (só no celular), hz (o refresh medido), n, periodo}. */
    get teto() { return PAG.TETO_QUADROS.estado(); },
    /** A sombra do estádio (item 46; testes): estado = {ligada, pronta, hora, ms, sombra, npecas, fatias, maiorFatia, forca,
     *  mascara}; esperar() = a promessa da máscara pedida por último; forcar(0 | 1 | null). */
    sombraEstadio: {
      get estado() { return estadoSombra(); },
      esperar() { return esperarSombra(); },
      /** A força forçada (0 ou 1) para comparar os pixels no mesmo quadro; null volta à regra. */
      forcar(v) { forcaTesteSombra(v); },
      /**
       * Desenha UM quadro (a câmera e o mundo de agora) e, no mesmo evaluate, lê a média RGB (0–255) de cada ponto do mundo
       * [x, y, z] projetado na tela, numa caixa de (2·r + 1)² px do buffer: [{x, y (px CSS), atras, rgb}]. Testes.
       */
      lerPontos(pontos, r = 1) {
        PAG.api.desenhar();
        const gl = PAG.cena3d.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        const kx = W / window.innerWidth, ky = H / window.innerHeight, px = new Uint8Array(4 * (2 * r + 1) ** 2);
        return pontos.map(([x, y, z]) => {
          const p = PAG.projetar(x, y, z, { x: 0, y: 0, atras: false });
          const bx = Math.round(p.x * kx) - r, by = H - 1 - Math.round(p.y * ky) - r;
          if (p.atras || bx < 0 || by < 0 || bx + 2 * r >= W || by + 2 * r >= H) return { ...p, rgb: null };
          gl.readPixels(bx, by, 2 * r + 1, 2 * r + 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          const m = [0, 0, 0];
          for (let i = 0; i < px.length; i += 4) for (let c = 0; c < 3; c++) m[c] += px[i + c];
          return { ...p, rgb: m.map(v => v / (px.length / 4)) };
        });
      },
    },
    /**
     * Os gráficos do item 45 (testes): fisico(bool) = os desenhos seguintes sem os truques (a referência SSAA e a máscara
     * geométrica dos testes de gráficos): os dos finos (render/campo.js graficos.fisico), a A2C da torcida e a compensação de alfa
     * das bandeiras (render/torcida.js fisico) e a A2C dos letreiros do pré-jogo (render/prejogo.js fisicoGraficos; C10); finos = o estado
     * deles agora; ganchos = quantos ganchos do contexto novo estão registrados (cena.aoRecriar: nenhum vaza por pré-jogo).
     */
    graficos: {
      fisico(v) { PAG.campo?.graficos.fisico(v); PAG.torcida?.fisico(v); PAG.prejogo?.fisicoGraficos(v); },
      get finos() { return PAG.campo?.graficos.finos ?? null; },
      get ganchos() { return PAG.cena3d?.nGanchos ?? null; },
    },
    definirHora(h) { PAG.comando('hora', h); },
    definirCamera(m) { PAG.comando('camera', m); },
    abrirMenu() { PAG.hud.abrirMenu(true); },
    fecharMenu() { PAG.hud.fecharMenu(); },
    /**
     * A pausa do item 58 (testes): aberta, o nível ('acoes', 'opcoes', 'modos', 'estatisticas', 'livre', 'camera-livre'), sub(nome)
     * abre um submenu (null volta), tela = o que o cartão e a tabela desenham (js/pausa-tela.js estado), pronta = o módulo chegou,
     * carregar() (Promise), dados() = os do cartão agora; desenhos3d e parada (item 96: o 3D parado com a pausa aberta).
     */
    pausa: {
      get aberta() { return PAG.hud.menuAberto; },
      get nivel() { return PAG.hud.nivelMenu; },
      sub(nome) { PAG.hud.submenu(nome ?? null); if (nome === 'estatisticas') PAG.abrirEstatisticas(); return PAG.hud.nivelMenu; },
      get tela() { return PAG.pausaTela ? PAG.pausaTela.estado : null; },
      get pronta() { return PAG.SOB.pausa.ok; },
      carregar() { return PAG.carregarSobDemanda('pausa').then(() => true); },
      dados() { return PAG.dadosPausaTime(); },
      competicao: () => PAG.textoCompeticao(),
      /** (item 96) os desenhos do 3D até agora (o quadro e o replay; a tela antes do jogo conta à parte) e se o quadro está parado */
      get desenhos3d() { return PAG.desenhos3d; },
      get parada() { return PAG.pausaVista && PAG.pausaQuadros === 0; },
      /** (item 95) Os bastidores: o último plano, ligar/desligar e a caixa do assunto projetada (px; bastidores.js caixaNaTela). */
      get bastidores() { return { ...PAG.bastInfo, ativo: PAG.bastAtivo && PAG.bastInfo.ativo, ligado: PAG.bastLigado, carregado: !!PAG.MOD_BAST }; },
      ligarBastidores(v) { PAG.bastLigado = !!v; PAG.redesenharPausa(); },
      bastidoresTela() {
        const p = PAG.bastInfo.id != null && PAG.jog3d.poseDesenhada(PAG.bastInfo.id, new Float32Array(NJX * 3));
        if (!p) return null;
        PAG.cam.camera.updateMatrixWorld();
        const v = new THREE.Vector3();
        return PAG.MOD_BAST.caixaNaTela(p, JUNTA, window.innerWidth, window.innerHeight, (x, y, z) => v.set(x, y, z).project(PAG.cam.camera));
      },
    },
    /** Os comandos que chegaram ao comando() ([c, v]; os últimos 200–400) e os "secos" (só registrados: null = todos executam). */
    get comandosVistos() { return PAG.comandosVistos.map(x => x.slice()); },
    limparComandosVistos() { PAG.comandosVistos.length = 0; },
    secarComandos(lista) { PAG.comandosSecos = lista ? new Set(lista) : null; },
    /** Faixa do intervalo/fim por cima dos prints (conferência do HUD). */
    mostrarFaixa(f) { PAG.hud.faixa(f, true); },
    /** A entrada já tem os botões da defesa da Etapa 3 e o bloquear() do editor? */
    get entradaEtapa3() { return typeof PAG.entrada?.bloquear === 'function'; },
    /** Modo da página (partida, ataque, conducao), como o menu "Modo de jogo". */
    trocarModo(v) { PAG.comando('modo', v); },
    get modoPagina() { return PAG.modoPagina; },
    abrirAjuda() { PAG.hud.abrirAjuda(true); },
    fecharAjuda() { PAG.hud.fecharAjuda(); },
    estado() {
      const h = PAG.controlado();
      const [modo] = PAG.modoDoJogador(h);
      return {
        tick: PAG.mundo.tick, posse: PAG.mundo.posse, modo, kmh: h ? Math.hypot(h.vx, h.vz) * 3.6 : 0,
        jogador: h ? { id: h.id, x: h.x, z: h.z, rumo: h.rumo, botoes: h.botoes | 0, posicao: h.posicao ?? null, carga: h.carga ? { ...h.carga } : null } : null,
        bola: { ...PAG.mundo.bola.p },
        controlado: PAG.idControlado(), proximaTroca: PAG.mundo.proximaTroca?.[PAG.TIME_HUMANO] ?? null, fase: PAG.fase.atual,
        placar: [PAG.mundo.placar?.[0] ?? 0, PAG.mundo.placar?.[1] ?? 0], voo: PAG.mundo.voo ? { ...PAG.mundo.voo } : null,
        jogadores: PAG.mundo.jogadores.length, modoTreino: PAG.mundo.modo ?? null, logicaEtapa2: 'controlado' in PAG.mundo,
        // partida (Etapa 3)
        times: PAG.mundo.times ? { 0: resumoTime(PAG.mundo.times[0]), 1: resumoTime(PAG.mundo.times[1]) } : null,
        relogio: PAG.mundo.partida ? { tempo: PAG.mundo.partida.tempo, minuto: minutoDeJogo(PAG.mundo), segundo: segundoDeJogo(PAG.mundo), estado: PAG.mundo.partida.estado, acrescimo: acrescimoDeJogo(PAG.mundo) } : null,
        parada: PAG.mundo.parada ? { ...PAG.mundo.parada } : null,
        edicaoNaFila: !!PAG.edicaoNaFila, editorAberto: !!PAG.editor?.aberto, menuAberto: PAG.hud.menuAberto,
        marcador: PAG.marcadorLigado(PAG.mundo), qualidade: PAG.qAtual, escolhaQualidade: PAG.escolhaQ, hora: PAG.hora, camera: PAG.cam ? PAG.cam.modo : PAG.camInicial,
        desenhoChamadas: PAG.cena3d ? PAG.cena3d.info().render.calls : 0,
        desenhoTriangulos: PAG.cena3d ? PAG.cena3d.info().render.triangles : 0,
        // memória na GPU (vazamento = número que cresce com o tempo)
        geometrias: PAG.cena3d ? PAG.cena3d.info().memory.geometries : 0,
        texturas: PAG.cena3d ? PAG.cena3d.info().memory.textures : 0,
        // programas de shader compilados (uma cena nova não pode compilar nada no meio: a pré-carga compila antes)
        programas: PAG.cena3d ? (PAG.cena3d.info().programs?.length ?? 0) : 0,
      };
    },
    /**
     * Placar de teste (layout do placar no teste-hud-minimo H1/H10, com o relógio manual parado): gols [a, b] e o relógio
     * como o laço passa ao HUD ({segundo, tempo, estado, acrescimo: {anunciado, decorrido} | null}; o {minuto} de antes
     * continua aceito: segundo = (minuto + decorrido)·60). O próximo quadro do laço escreve o de verdade de novo.
     */
    placarDeTeste(gols, rel) { if (gols) PAG.hud.placar(gols[0], gols[1]); if (rel !== undefined) PAG.hud.relogio(rel); },
    /**
     * O nome do jogador com a bola nos cantos de baixo, forçado (testes de layout, itens 59 e 60): spec = {time: 0|1, num,
     * nome, apagado?} mostra esse (por cima do que o jogo mostraria), 'nenhum' esconde e null devolve ao jogo. Escreve já.
     */
    nomeCantoDeTeste(spec) {
      PAG.nomeForcado = spec ?? null;
      if (PAG.nomeForcado) PAG.hud.nomeCanto(PAG.nomeForcado === 'nenhum' ? null : PAG.nomeForcado);
      else { PAG.nomeVisto = null; PAG.nomeOculto = -Infinity; PAG.nomeNaTela = false; PAG.hud.nomeCanto(null); }
    },
    /** O nome dos cantos agora (testes): {visivel, lado: 'esq' | 'dir' | null, texto, apagado}. */
    get nomeCantoEstado() { return PAG.hud.nomeCantoEstado; },
    /** Escreve um modo/posição no painel do HUD já (testes de layout com o texto mais longo). */
    hudModo(texto, posicao = null) { PAG.hud.atualizar(performance.now(), 0, texto, false, posicao); },
    /** Mostra o aviso de um evento ({tipo, ...}) mesmo no modo de prints (conferência do HUD). */
    mostrarEvento(ev, opc = {}) { PAG.hud.evento(ev, ev?.tipo === 'gol' ? { fixo: !!opc.fixo } : {}, true); },
    /** Desenha um quadro sem avançar nada (prints). */
    desenhar() {
      const t = PAG.relogioManual ? PAG.tempoManual : performance.now();
      if (PAG.prejogo && PAG.prejogo.ativo) PAG.prejogo.quadro(0, t, true); else if (PAG.diretor && PAG.diretor.ativo) PAG.desenharReplay(0, t); else PAG.desenharQuadro(0, t);
    },
    /**
     * Pré-jogo (testes e prints): {ativo, fase, bloco, plano, indice, tempo, total, planos, pular(), pularTudo(), irPara(t),
     * comecar(), iniciar(modo, {abertura}), andantesNaTela(), escalacao: {visivel, time, cheia, cartas(t)}, ...}.
     */
    get prejogo() {
      if (!PAG.prejogo) return null;
      const a = PAG.prejogo.api;
      if (!a.iniciar) a.iniciar = (modo, opc = {}) => PAG.comecarPrejogo(modo, !!opc.abertura);
      return a;
    },
    /**
     * A tela antes do jogo (item 64; testes): ligada (pelas regras da página), carregada, aberta, estado (o modo, o fundo, o regime,
     * as abas, o foco, o time mostrado, a vista, o armado), dados() (os da tela agora), layout() (as contas da tela aberta),
     * visao() (a Visão tática à vista) e as ações: jogar(), personalizar(), adversario(t), vista(), simular(), abrir(), carregar().
     */
    prepartida: {
      get ligada() { return PAG.prepartidaLigada(); },
      get carregada() { return !!PAG.MOD_PP; },
      get aberta() { return !!PAG.pp?.aberta; },
      get estado() { return PAG.pp ? { ...PAG.pp.estado, fundo: PAG.ppFundo } : null; },
      dados: () => (PAG.PP_PURO ? PAG.dadosPrepartida() : null),
      layout: () => PAG.pp?.layoutAtual ?? null,
      visao: () => PAG.pp?.visaoAtual ?? null,
      jogar() { if (PAG.pp?.aberta) PAG.jogarPrepartida(); },
      personalizar() { if (PAG.pp?.aberta) PAG.acaoPrepartida('personalizar'); },
      adversario: t => PAG.pp?.trocarTime(t),
      vista: () => PAG.pp?.proximaVista(),
      simular() { if (PAG.pp?.aberta) PAG.acaoPrepartida('simular'); },
      abrir: () => PAG.abrirPrepartida(),
      carregar: () => PAG.carregarPrepartida().then(() => true),
      get timesAntes() { return PAG.timesAntes ? structuredClone(PAG.timesAntes) : null; },
      /** Quantos desenhos do 3D atrás da tela até agora (a régua dos 30 qps). */
      get desenhos() { return PAG.ppDesenhos; },
      /** (item 102) O buffer do 3D: {teto (o do fundo da tela; null), pr (o pixel ratio de agora), w, h (px do buffer), alvo (PP_PIXEL)}. */
      get pixel() {
        const r = PAG.cena3d?.renderer;
        return r ? { teto: PAG.cena3d.tetoPixel, pr: r.getPixelRatio(), w: r.domElement.width, h: r.domElement.height, alvo: PAG.PP_PIXEL } : null;
      },
      /** Date.now() de quando a tela fechou pela última vez (a saída conjunta do online: duas abas, o mesmo relógio). */
      get fechadaEm() { return PAG.ppFechadaEm; },
      /** O PRONTO do editor aberto pelo Personalizar, com a edição `ed` (escalacao.js edicaoDe) — o mesmo caminho do aoPronto. */
      escalar(ed) { if (!PAG.pp?.aberta) return false; PAG.ppPersonalizar = true; PAG.aoPronto(ed ?? null); return true; },
    },
    /** Câmera livre para prints de conferência ({de:[x,y,z], para:[x,y,z], fov?}) ou null. */
    cameraLivre(l) { PAG.cam.definirLivre(l); },
    /**
     * Estádio (testes): a torcida (quantos, qualidade, animada, visível), a rede (batidas, se ainda mexe, o
     * deslocamento de um ponto agora), o ânimo e o som (estado do AudioContext, camadas, quantas vezes cada
     * som tocou, ganho que sai). A bola DESENHADA (com o bojo da rede) em bolaDesenhada.
     */
    /** Linha de impedimento desenhada (testes): {visivel, x, lance, opacidade}. */
    get linhaImpedimento() { return PAG.linhaImped?.estado ?? null; },
    /** Marcadores das 3 opções do lateral (testes): {visivel, ids, mirada}. */
    get marcasLateral() { return PAG.marcasLat?.estado ?? null; },
    /** Identidade visual da partida (identidade.js): null sem ?tm; com ?tm, a dos times do Total Match (testes). */
    get identidade() { return PAG.IDENT; },
    /**
     * Replay (testes e prints): estado do diretor ({ativo, tipo, plano, planos, cam, tick, vel, congelado, duracao, ...}),
     * o anel ({primeiro, ultimo, bytes}), custos (gravar por passo, quadro do replay sem o desenho), o ajuste automático,
     * pular, o "Replay" da pausa e o replay do último gol (golaco = true força o plano lateral).
     */
    replay: {
      get estado() { return PAG.diretor ? PAG.diretor.estado : null; },
      get anel() { return { primeiro: PAG.anel.primeiro, ultimo: PAG.anel.ultimo, bytes: PAG.anel.bytes }; },
      get custo() {
        // p95 do quadro do replay (CPU, sem o desenho) nos últimos ≤ 4096 quadros
        const k = Math.min(PAG.custoReplay.n, 4096), v = Array.from(PAG.custoReplay.v.subarray(0, k)).sort((a, b) => a - b);
        return { gravarMsPorPasso: PAG.custoGravar.ms / Math.max(1, PAG.custoGravar.n), passos: PAG.custoGravar.n, quadroReplayMs: PAG.custoReplay.ms / Math.max(1, PAG.custoReplay.n), quadroReplayP95: k ? v[Math.min(k - 1, Math.floor(0.95 * k))] : 0, quadros: PAG.custoReplay.n };
      },
      zerarCusto() { PAG.custoGravar.n = 0; PAG.custoGravar.ms = 0; PAG.custoReplay.n = 0; PAG.custoReplay.ms = 0; },
      /**
       * Custo de gravar um passo (ms), medido em lotes: `lotes` × `n` gravações do estado atual num anel de rascunho, um
       * par de relógios por lote (o performance.now() do navegador é grosso para medir ~10 µs de uma vez); devolve a
       * mediana dos lotes (uma preempção da máquina carregada não estraga a medida).
       */
      medirGravacao(n = 120, lotes = 7) {
        const a = criarAnel({ ticks: PAG.anel.ticks, vagas: PAG.anel.vagas, nj: NJ });
        const ms = [];
        for (let l = 0; l < lotes; l++) {
          const t0 = performance.now();
          for (let k = 0; k < n; k++) {
            a.inicio(l * n + k + 1, 0, false);
            let v = 0;
            for (const j of PAG.mundo.jogadores) { const e = PAG.estJ.get(j.id); if (e) a.jogador(v++, j.id, j.time, j.posicao === 'GOL', e.x1, e.z1, e.r1, e.atu); }
            a.fim(PAG.bolaAtu.p, PAG.bolaAtu.q);
          }
          ms.push((performance.now() - t0) / n);
        }
        ms.sort((x, y) => x - y);
        return ms[ms.length >> 1];
      },
      // (testes: não salva a escolha, ao contrário do ajuste da pausa)
      automatico(v) { if (v !== undefined) { PAG.replayAuto = !!v; PAG.hud.definirEstado({ replayAuto: PAG.replayAuto }); } return PAG.replayAuto; },
      get golPendente() { return PAG.diretor?.golPendente ? { ...PAG.diretor.golPendente } : null; },
      pular() { if (PAG.diretor?.ativo) PAG.fimReplay(true); },
      menu() { return PAG.iniciarReplay(PAG.diretor?.menu()); },
      gol(golaco) { return PAG.iniciarReplay(PAG.diretor?.reverGol(golaco)); },
      /**
       * Análise semiautomática (testes e prints): 'impedimento' = o último impedimento de novo (P1 + análise); 'legal' = a
       * checagem de posição legal mais apertada do anel, sem exigir chute nem gol (opc.limite: outro teto, m). false se não há.
       */
      saotDeTeste(tipo, opc) { return PAG.iniciarReplay(PAG.diretor?.saotDeTeste(tipo, opc)); },
      /** A margem (m) da posição legal mais apertada no anel agora (até `limite` m; testes e prints), ou null. */
      legalMaisApertada(limite) { return PAG.diretor ? PAG.diretor.legalMaisApertada(limite) : null; },
      /** Jogadores desenhados no último quadro do replay (a análise mostra só os do lance). */
      get desenhados() { return PAG.desenhadosReplay; },
      /**
       * O último quadro do replay desenhado (12/10, 1ª pessoa e treinador): os ids da lista do desenho, quem foi oculto (id,
       * bits de jogador3d OCULTA) e a bola (some perto da lente da 1ª pessoa).
       */
      get desenho() {
        const L = PAG.ultimaListaReplay, d = PAG.ultimoDesenhoReplay;
        return L ? { ids: L.map(it => it.id), ocultos: L.filter(it => it.ocultar).map(it => ({ id: it.id, ocultar: it.ocultar })), semBola: !!d?.semBola, bola: PAG.bola3d.mesh.visible } : null;
      },
      /** A câmera da 1ª pessoa / do treinador agora (o diretor: posição, alvo, campo de visão, parte), ou null. */
      get cameraExtra() { return PAG.diretor?.ativo ? PAG.diretor.cameraExtra() : null; },
      /** Os planos da análise desenhados agora (linha-impedimento.js estadoSaot) e o selo do terço de baixo. */
      get planos() { return PAG.linhaImped ? { ...PAG.linhaImped.estadoSaot, selo: PAG.hud.tercoTipo } : null; },
      /** "Reduzir movimento" na análise (true/false força; null segue o sistema). */
      reduzirMovimento(v) { if (PAG.diretor) PAG.diretor.reduzirMovimento = v; },
      /** O jogador `id` gravado no anel no passo `tick` ({x, z, time, goleiro} ou null): conferir a parede e o plano. */
      noAnel(tick, id) { const j = jogadorNoTick(PAG.anel, tick, id); return j ? { ...j } : null; },
      /** O passo `tick` do anel é um corte (o replay não interpola até ele nem um plano o atravessa)? null fora do anel. */
      corteNoAnel(tick) { const s = PAG.anel.slot(tick); return s < 0 ? null : !!PAG.anel.corte[s]; },
      /** Testes de layout: o selo no terço de baixo sem a análise (tipo ou null; o próximo quadro de replay o refaz). */
      selo(tipo) { PAG.hud.terco(tipo ? { tipo } : null); },
      /**
       * Testes (tools/lib/gol-roteirizado.mjs {marcarChute}): o chute que a física do teste deu conta para o autor do gol como
       * um chute de verdade (render/autor-gol.js: o autor, o tick do chute e o tipo), só no desenho — a simulação não muda.
       */
      chuteDeTeste(id, tipo = 'chute') { autorEventos(PAG.autorGol, [{ tipo, id }], PAG.mundo.tick, PAG.timeDe); },
      /**
       * Replays nas paradas (22/10; lances.js): ligado (o padrão da página E "Replays: Ligado"), o lance armado (cópia ou
       * null), a contagem por tempo, o último replay automático ({tick, tipo}), o histórico dos que tocaram ({tick, morta,
       * chave, classe, tipo, dur, cams}), o último lance classificado e forcar(lance): arma um lance de teste (toca no passo
       * antes da montagem da parada em andamento, com `morta` = o início dela).
       */
      paradas: {
        get ligado() { return PAG.replayParadaLigado(); },
        get armado() { return PAG.replayParada ? { ...PAG.replayParada, ids: [...PAG.replayParada.ids] } : null; },
        get contagem() { return PAG.lances ? [...PAG.lances.porTempo] : null; },
        get ultimoTick() { return PAG.lances ? PAG.lances.ultimoTick : null; },
        get ultimoTipo() { return PAG.lances ? PAG.lances.ultimoTipo : null; },
        get historico() { return PAG.histParadas.map(h => ({ ...h, cams: [...(h.cams ?? [])] })); },
        forcar(l) { PAG.replayParada = l ? { classe: 'A', ids: [], ateMax: null, morta: PAG.mundo.parada?.inicio ?? -1, ...l } : null; return !!PAG.replayParada; },
        /** O ponto (x, y, z) na câmera do replay agora, em coordenadas normalizadas ({x, y} em −1…1; atras = atrás dela), ou null. */
        ndc(x, y, z) { if (!PAG.diretor?.ativo) return null; PAG._proj.set(x, y, z).project(PAG.diretor.camera); return { x: PAG._proj.x, y: PAG._proj.y, atras: PAG._proj.z > 1 }; },
      },
    },
    /**
     * Comemoração do gol (testes e prints): estado da cena ({fase, t, duracao, autor, alvo, variante, corrida, curta, plano,
     * golTick, estado, colegas, reacao}), os atores (comemoracao.js infoAtores), a caixa do ator na tela (px CSS: a pose
     * desenhada), pular, ligar/desligar (sem salvar), a finalização do próximo gol e o custo (ms por tick).
     */
    comemoracao: {
      get ativa() { return !!PAG.cenaGol; },
      get estado() {
        const c = PAG.cenaGol;
        if (!c) return null;
        return {
          fase: PAG.faseCena(c), t: PAG.tempoCena(c), duracao: PAG.duracaoCena(c), k: c.k, estado: PAG.cenaEstado, rapida: PAG.cenaRapida,
          autor: c.plano.autorId, alvo: { ...c.alvo }, variante: c.variante, corrida: c.corrida, curta: c.curta, time: c.time,
          golTick: c.plano.golTick, colegas: [...c.plano.colegas], reacao: c.plano.reacaoId, contra: c.plano.contra,
          // o cartão do autor (item 31): {id, entra, sai (s da cena), fase, mostrado, foto} ou null (gol contra, sem autor, ?autorGol=0)
          cartao: PAG.cartaoAutor ? { id: PAG.cartaoAutor.id, entra: PAG.cartaoAutor.janela.entra, sai: PAG.cartaoAutor.janela.sai, fase: PAG.cartaoAutor.fase, mostrado: PAG.cartaoAutor.mostrado, foto: PAG.cartaoAutor.foto } : null,
          plano: PAG.cam?.cinema ?? (PAG.cam?.planoGol === 'fechado' ? 'rede' : null),
          kFinal: c.kFinal, kFimFinal: c.kFimFinal, kFimAbraco: c.kFimAbraco, kFim: c.kFim, kPulo: c.kPulo,
          // os cortes do gol (pedido de 12/10): pedidos no plano, o enquadramento da torcida (no tick do corte), os ticks do
          // corte da torcida (−1 = sem), do 1º corte para longe do autor e da reação, e o treinador da cena (infoTreinador)
          cortes: !!c.plano.cortes, torcidas: c.plano.torcidas ? c.plano.torcidas.map(q => q.nome) : null,
          torcida: c.torcida ? c.torcida.nome : null, kTorcida: c.kTorcida, kCorte: c.kCorte, kReacao: c.kReacao,
          treinador: PAG.infoTreinador(c), camTreinador: c.camTr ? { de: [...c.camTr.de] } : null,
        };
      },
      atores() { return PAG.cenaGol ? PAG.infoAtores(PAG.cenaGol) : null; },
      /** Os treinadores desenhados no último quadro da cena: [{id, time, daCena (a cópia do plano do treinador), x, z}]. */
      get tecnicosDesenhados() { const o = []; for (let i = 0; i < PAG.tecDesenhados.length; i += 5) o.push({ id: PAG.tecDesenhados[i], time: PAG.tecDesenhados[i + 1], daCena: !!PAG.tecDesenhados[i + 2], x: PAG.tecDesenhados[i + 3], z: PAG.tecDesenhados[i + 4] }); return o; },
      /** O plano de câmera do último quadro (comemoracao.js planoCamera) e a câmera de verdade (posição e fov do three). */
      get camera() { return PAG.cenaGol ? { nome: PAG.planoCam.nome, fase: PAG.planoCam.fase, torcida: PAG.planoCam.torcida, de: [...PAG.planoCam.de], para: [...PAG.planoCam.para], fov: PAG.planoCam.fov, posicao: PAG.cam ? { x: PAG.cam.camera.position.x, y: PAG.cam.camera.position.y, z: PAG.cam.camera.position.z } : null, fovReal: PAG.cam ? PAG.cam.camera.fov : null } : null; },
      /** O cartão do autor na tela (hud.js autorGolEstado: visível, saindo, foto, número, nome, caixas, letras). */
      get cartaoTela() { return PAG.hud.autorGolEstado; },
      /** Caixa (px CSS) da pose DESENHADA de um ator (o autor, por padrão): {x0, y0, x1, y1, altura, dentro, atras}. */
      naTela(id) {
        if (!PAG.cenaGol || !PAG.cam) return null;
        // (o treinador da cena: o id dele, 210 | 211, no plano dele)
        const a = PAG.cenaGol.tr && id === PAG.cenaGol.tr.id ? PAG.cenaGol.tr : PAG.cenaGol.atores.find(q => q.id === (id ?? PAG.cenaGol.plano.autorId));
        if (!a || !a.des) return null;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, atras = false;
        for (let i = 0; i < NJ; i++) {
          PAG._proj.set(a.des[i * 3], a.des[i * 3 + 1], a.des[i * 3 + 2]).project(PAG.cam.camera);
          if (PAG._proj.z > 1) atras = true;
          const x = (PAG._proj.x + 1) / 2 * window.innerWidth, y = (1 - PAG._proj.y) / 2 * window.innerHeight;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        const W = window.innerWidth, H = window.innerHeight, fw = 0.15 * (x1 - x0), fh = 0.15 * (y1 - y0);
        const dentro = !atras && x0 >= -fw && x1 <= W + fw && y0 >= -fh && y1 <= H + fh;
        return { x0, y0, x1, y1, altura: y1 - y0, dentro, atras };
      },
      pular() { PAG.pularComemoracao(); },
      ligada(v) { if (v !== undefined) PAG.comemoracaoLigada = !!v; return PAG.comemoracaoLigada; },
      forcarFinal(v) { PAG.forcarFinal = v ?? null; },
      get custo() { return { msPorTick: PAG.custoCena.ms / Math.max(1, PAG.custoCena.n), ticks: PAG.custoCena.n }; },
      zerarCusto() { PAG.custoCena.n = 0; PAG.custoCena.ms = 0; },
    },
    /**
     * Cena de substituição (testes e prints): {ativo, estado ({plano, tempo, total, k, pares, planos, camera}), atores(),
     * camera (o plano de cinema do quadro), naTela(id) (caixa px da pose desenhada; padrão: o ator principal do plano),
     * placa ({estado, naTela()}), pular(), ligada(v) (sem salvar), custo, zerarCusto(), fila, faixa()}.
     */
    cenaSubst: {
      get ativo() { return !!PAG.cenaSub; },
      get estado() {
        const c = PAG.cenaSub;
        if (!c) return null;
        const t = PAG.tempoCenaSubst(c), ip = PAG.planoEm(c, t);
        return {
          plano: c.plano.planos[ip]?.nome ?? 'fim', tempo: t, total: PAG.duracaoCenaSubst(c), k: c.k, tick: c.plano.tick,
          pares: c.plano.pares.map(p => ({ time: p.time, sai: p.sai, entra: p.entra, goleiro: p.goleiro, saida: { ...p.saida }, vaga: { ...p.vaga }, numSai: p.numSai, numEntra: p.numEntra })),
          planos: c.plano.planos.map(p => ({ ...p })), camera: PAG.cam?.cinema ?? null,
        };
      },
      atores() { return PAG.cenaSub ? PAG.infoAtoresSubst(PAG.cenaSub) : null; },
      get camera() { return { nome: PAG.planoCamSub.nome, de: [...PAG.planoCamSub.de], para: [...PAG.planoCamSub.para], fov: PAG.planoCamSub.fov, posicao: PAG.cam ? { x: PAG.cam.camera.position.x, y: PAG.cam.camera.position.y, z: PAG.cam.camera.position.z } : null, fovReal: PAG.cam ? PAG.cam.camera.fov : null }; },
      /** Caixa (px CSS) da pose DESENHADA de um ator (padrão: o principal do plano): {x0, y0, x1, y1, altura, dentro, atras}. */
      naTela(id) {
        const c = PAG.cenaSub;
        if (!c || !PAG.cam) return null;
        let a = null;
        if (id != null) a = c.atores.find(q => q.id === id);
        else { const pl = c.plano.planos[PAG.planoEm(c, PAG.tempoCenaSubst(c))]; a = !pl || pl.nome === 'entra' ? c.entra[0] : c.sai.find(q => q.par === pl.par); }
        if (!a || !a.des) return null;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, atras = false;
        for (let i = 0; i < NJ; i++) {
          PAG._proj.set(a.des[i * 3], a.des[i * 3 + 1], a.des[i * 3 + 2]).project(PAG.cam.camera);
          if (PAG._proj.z > 1) atras = true;
          const x = (PAG._proj.x + 1) / 2 * window.innerWidth, y = (1 - PAG._proj.y) / 2 * window.innerHeight;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        const W = window.innerWidth, H = window.innerHeight;
        return { id: a.id, x0, y0, x1, y1, altura: y1 - y0, dentro: !atras && x0 >= 0 && x1 <= W && y0 >= 0 && y1 <= H, atras };
      },
      placa: {
        get estado() { return PAG.placaSub ? { ...PAG.placaSub.estado } : null; },
        /** Caixa (px CSS) da placa na tela: {x0, y0, x1, y1, largura, altura, atras}. */
        naTela() {
          if (!PAG.placaSub || !PAG.placaSub.estado.visivel || !PAG.cam) return null;
          const m = PAG.placaSub.mesh;
          m.updateMatrixWorld();
          const P = 0.29, Q = 0.19;
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, atras = false;
          for (const [u, v] of [[-P, -Q], [P, -Q], [P, Q], [-P, Q]]) {
            PAG._proj.set(u, v, 0).applyMatrix4(m.matrixWorld).project(PAG.cam.camera);
            if (PAG._proj.z > 1) atras = true;
            const x = (PAG._proj.x + 1) / 2 * window.innerWidth, y = (1 - PAG._proj.y) / 2 * window.innerHeight;
            x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
          }
          return { x0, y0, x1, y1, largura: x1 - x0, altura: y1 - y0, atras };
        },
      },
      pular() { PAG.pularSubst(); },
      // (testes: não salva a escolha, ao contrário da opção da pausa)
      ligada(v) { if (v !== undefined) { PAG.substLigada = !!v; PAG.marcarSubst(); } return PAG.substLigada; },
      get custo() { return { msPorTick: PAG.custoSub.ms / Math.max(1, PAG.custoSub.n), ticks: PAG.custoSub.n }; },
      zerarCusto() { PAG.custoSub.n = 0; PAG.custoSub.ms = 0; },
      get fila() { return PAG.filaCenas.map(it => (typeof it === 'function' ? 'faixa' : it.tipo)); },
      faixa() { return PAG.hud.faixaSubstEstado(PAG.ultimoAgora); },
    },
    /**
     * Cenas das paradas — o cartão (testes de navegador e prints; PLANO-CENAS.md §3.3):
     *  carregado (o SOB.cenas chegou), ligado (o que vale agora), ligar(b) (sem salvar; null volta à preferência/padrão),
     *  ativo, tipo ('cartao' | null), fila (os tipos da fila de cenas), estado ({fase, plano, tempo, duracao, k, tick, id,
     *  time, cor, segundo, variante, apoio, planos, tempos, camera, tarja}), atores() (cena-cartao.js infoAtoresCartao),
     *  pular(), forcarVariante(cor, v) (a variação do próximo cartão daquela cor), cartaoDeTeste({id, cor, segundo}) (a cena
     *  num jogador do mundo agora, sem falta: só desenho), cartao3d ({visivel, cor, x, y, z} | null), maoArbitro ({x, y, z}:
     *  a mão direita DESENHADA do árbitro no último quadro, com a postura do corpo novo | null), naTela(id | 'cartao') (caixa
     *  px CSS da pose desenhada de um ator — padrão: o punido — ou do cartão 3D), tarja ({visivel, texto, cartoes, cor,
     *  sigla, num, nome, caixa} | null), cartaoGolPendente, cartaoComCena, relogioEstadio ({tSim, tSegurado, t}), vao (o
     *  estado do vão das placas), expulsoPendente, custo ({msPorTick, ticks}), zerarCusto().
     */
    cenas: {
      get carregado() { return !!PAG.MOD_CEN; },
      get ligado() { return PAG.cenasLigadas(); },
      ligar(b) { PAG.cenasPref = b == null ? (typeof PAG.prefs.cenas === 'boolean' ? PAG.prefs.cenas : null) : !!b; PAG.marcarCenas(); return PAG.cenasLigadas(); },
      get ativo() { return !!PAG.cenaCartao || !!PAG.cenaFim; },
      get tipo() { return PAG.cenaCartao ? 'cartao' : PAG.cenaFim ? PAG.cenaFim.tipo : null; },
      get fila() { return PAG.filaCenas.map(it => (typeof it === 'function' ? 'faixa' : it.tipo)); },
      get estado() {
        const F = PAG.cenaFim;
        if (F) {
          const c = F.c, P = c.plano, M = PAG.MOD_CEN.cf;
          const o = {
            tipo: F.tipo, fase: M.faseFim(c), plano: PAG.planoCamFim?.nome ?? null, tempo: M.tempoCenaFim(c), duracao: M.duracaoCenaFim(c), k: c.k,
            tick: P.tick, planos: P.planos.map(p => ({ ...p })), geral: F.geral, rapido: F.rapido, emLances: c.emLances,
            lances: [...F.lances], iLance: F.iLance, tocando: F.tocando, tLances: P.tLances, tarjaDe: P.tarja ? { ...P.tarja } : null,
            placarCena: { ...P.placar }, vencedor: P.vencedor, bolaVisivel: c.bolaVisivel, vazio: !!c.vazio, camera: PAG.cam?.cinema ?? null,
            tarjaPlacar: M.tarjaPlacarVisivel(c), atoresAtivos: c.atores.filter(a => a.ativo).length,
          };
          // o pós-jogo: o resultado, a versão curta, se segura o laço, o melhor em campo (o do plano e a tarja), o par da troca
          // de camisa (os ids e o kit misto desenhado de cada um), o aperto dos treinadores, a faixa final e os melhores momentos
          if (F.tipo === 'fim') {
            const kt = id => { const a = c.porId.get(id); return a ? PAG.kitTrocaDe(F, a) : null; };
            Object.assign(o, {
              resultado: P.resultado, curto: !!P.curto, segura: F.segura, melhor: P.melhor ? { ...P.melhor } : null,
              tarjaMelhor: M.tarjaMelhorVisivel(c), trocou: !!c.trocou,
              troca: P.troca ? { ...P.troca, kitA: c.trocou ? kt(P.troca.a) : null, kitB: c.trocou ? kt(P.troca.b) : null } : null,
              treinadores: c.trPar ? { aperto: c.trPar.t0 >= 0, t0: c.trPar.t0 } : null, faixaFinal: F.geral,
              mm: F.mm ? { lances: [...F.mm.lances], i: F.mm.i, tocando: F.mm.tocando, vistos: F.mm.vistos } : null,
            });
          }
          return o;
        }
        const C = PAG.cenaCartao;
        if (!C) return null;
        const c = C.c, P = c.plano, M = PAG.MOD_CEN.cc;
        return {
          tipo: 'cartao', fase: M.faseCartao(c), plano: PAG.planoCamCartao?.nome ?? null, tempo: M.tempoCenaCartao(c), duracao: M.duracaoCenaCartao(c), k: c.k,
          tick: P.tick, id: P.id, time: P.time, cor: P.cor, segundo: P.segundo, variante: P.variante, apoio: P.apoio, motivo: P.motivo,
          planos: P.planos.map(p => ({ ...p })), tempos: { ...P.tempos }, camera: PAG.cam?.cinema ?? null,
          tarja: PAG.telaCenas ? PAG.telaCenas.estado().visivel : false,
        };
      },
      atores() { return PAG.cenaCartao ? PAG.MOD_CEN.cc.infoAtoresCartao(PAG.cenaCartao.c) : PAG.cenaFim ? PAG.MOD_CEN.cf.infoAtoresFim(PAG.cenaFim.c) : null; },
      /**
       * Pula a cena: o cartão acaba; o intervalo vai à saída do 2º tempo (o geral e os passos correndo atrás da cortina); o
       * pós-jogo vai ao plano geral com a faixa final.
       */
      pular() { if (PAG.cenaFim) PAG.pularFim(); else PAG.pularCartao(); },
      /**
       * O próximo bloco (o toque/Enter): no intervalo campo → lances → estatísticas → geral → saída; no pós-jogo os planos de
       * campo → melhor → placar → estatísticas → geral (a faixa final).
       */
      proximo() { if (PAG.cenaFim) PAG.proximoBlocoFim(); },
      /**
       * PÓS-JOGO (testes; PLANO-CENAS.md §5.6): leva a partida de agora até `antes` passos (padrão 30) do apito final pelos
       * passos da demo SEM abrir cena nenhuma no caminho (como rodarPassos), com o placar forçado se `placar` vier ([casa,
       * fora]: escrito no MUNDO — só testes; a súmula não ganha os gols). Depois, quadros (relogio.avancar) até a cena começar
       * (a cena só abre pelo laço da página). Devolve {tick, fim (o tick previsto do apito, sem um gol no caminho), placar} ou
       * null fora da partida. Os três desfechos: placar [2, 1] (vitória da casa), [0, 1] (derrota) e [1, 1] (empate).
       */
      fimDeTeste(o = {}) {
        const m = PAG.mundo, p = m.partida;
        if (!p || PAG.mundo.disputa || PAG.mundo.livre) return null;
        const antes = o.antes ?? 30;
        const um = () => { PAG.emRodarPassos = true; try { PAG.rodarPasso(PAG.entradaDemoDoMundo(PAG.mundo) ?? { x: 0, z: 0, botoes: 0 }, null); } finally { PAG.emRodarPassos = false; } };
        for (let n = 0; n < 500000 && p.estado !== 'fim' && !(p.tempo === 2 && p.acrescimo != null); n++) um();
        if (p.estado === 'fim') return { tick: m.tick, fim: m.tick, placar: [m.placar[0], m.placar[1]] };
        const fim = () => p.tick0Tempo + p.ticksPorTempo + Math.round(p.acrescimo * p.ticksPorTempo / 45);
        for (let n = 0; n < 500000 && p.estado !== 'fim' && m.tick < fim() - antes; n++) um();
        if (Array.isArray(o.placar)) { m.placar[0] = o.placar[0] | 0; m.placar[1] = o.placar[1] | 0; PAG.hud.placar(m.placar[0], m.placar[1]); }
        return { tick: m.tick, fim: fim(), placar: [m.placar[0], m.placar[1]] };
      },
      /** "Melhores momentos" da faixa final do pós-jogo (o mesmo do botão); false se não deu (sem faixa, sem lances). */
      melhoresMomentos() { return PAG.iniciarMelhores(); },
      /**
       * As cenas do pós-jogo desta página: {tick, inicio, geral ({tick, quando} | null), pulou, planos, curto, melhor, troca,
       * segura, mm ({lances, vistos, pulou, fim} | null)}.
       */
      get historicoPosJogo() { return PAG.histPos.map(h => structuredClone(h)); },
      /** A faixa final agora: {visivel, titulo, placar, botoes: [{texto, cmd, visivel}]}. */
      get faixaFinal() {
        const fx = document.getElementById('faixa');
        if (!fx) return null;
        const b = id => { const e = document.getElementById(id); return e ? { texto: e.textContent.trim(), cmd: e.dataset.cmd, visivel: !e.hidden && !fx.hidden && getComputedStyle(fx).display !== 'none' } : null; };
        return { visivel: !fx.hidden && getComputedStyle(fx).display !== 'none', titulo: document.getElementById('faixa-titulo')?.textContent ?? '',
          placar: document.getElementById('faixa-placar')?.textContent ?? '', botoes: [b('faixa-botao'), b('faixa-botao2')] };
      },
      get custoPosJogo() { return { msPorTick: PAG.custoFim.ms / Math.max(1, PAG.custoFim.n), ticks: PAG.custoFim.n }; },
      /**
       * As tarjas e o painel agora (cenas-tela.js estado + as caixas px CSS de cada peça: tarja, placar, estatisticas), com o
       * placar e o "Pular" e o botão da pausa da camada (as caixas, para nada encostar).
       */
      get tarjas() {
        if (!PAG.telaCenas) return null;
        const cx = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : null; };
        return { ...PAG.telaCenas.estado(), caixas: { ...PAG.telaCenas.caixas(), placarHud: cx('[data-caixa="placar"]'), pular: cx('#cena-pular'), menu: cx('#cena-menu') } };
      },
      /** As cenas do intervalo desta página ({tick, lances, inicio, geral: {tick, quando}, fim: {tick, quando, rapido}, pulou}). */
      get historicoIntervalo() { return PAG.histFim.map(h => ({ ...h, lances: [...h.lances] })); },
      get custoIntervalo() { return { msPorTick: PAG.custoFim.ms / Math.max(1, PAG.custoFim.n), ticks: PAG.custoFim.n }; },
      /** A tarja do placar do online (nos 3 s da faixa) ou null. */
      get tarjaOnline() { return PAG.tarjaOnline ? structuredClone(PAG.tarjaOnline) : null; },
      /** A súmula da partida agora (escanteios, faltas e porTempo inclusive; sem o autor-gol interno). */
      sumula() { return PAG.sumula ? structuredClone({ ...PAG.sumula, autor: undefined }) : null; },
      forcarVariante(cor, v) { if (cor === 'amarelo' || cor === 'vermelho') PAG.forcarVariante[cor] = v ?? null; },
      cartaoDeTeste(o = {}) {
        if (!PAG.MOD_CEN || !PAG.mundo.partida || PAG.cenaCartao) return false;
        const j = (o.id != null ? PAG.mundo.jogadores.find(q => q.id === o.id) : null) ?? PAG.mundo.jogadores.find(q => q.time !== PAG.TIME_HUMANO && q.posicao !== 'GOL');
        if (!j) return false;
        const seg = !!o.segundo;
        const cartao = { id: j.id, time: j.time, cor: seg || o.cor === 'vermelho' ? 'vermelho' : 'amarelo', segundo: seg, motivo: 'teste', outros: [] };
        PAG.cartaoComCena = { id: j.id, tick: PAG.mundo.tick };
        return PAG.iniciarCartao({ tipo: 'cartao', cartao, tickEvento: PAG.mundo.tick });
      },
      get cartao3d() { return PAG.cartao3d && PAG.cartao3d.visivel ? { visivel: true, cor: PAG.cartao3d.cor, x: PAG.cartao3d.mesh.position.x, y: PAG.cartao3d.mesh.position.y, z: PAG.cartao3d.mesh.position.z } : null; },
      get maoArbitro() {
        if (!PAG.cenaCartao || !PAG.jog3d) return null;
        const o = PAG.jog3d.poseDesenhada(PAG.cenaCartao.c.arbitro.id, new Float32Array(NJX * 3));
        if (!o) return null;
        const i = JUNTA.maoD * 3;
        return { x: o[i], y: o[i + 1], z: o[i + 2] };
      },
      naTela(id) {
        if ((!PAG.cenaCartao && !PAG.cenaFim) || !PAG.cam) return null;
        const W = window.innerWidth, H = window.innerHeight;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, atras = false;
        const ponto = (x, y, z) => {
          PAG._proj.set(x, y, z).project(PAG.cam.camera);
          if (PAG._proj.z > 1) atras = true;
          const px = (PAG._proj.x + 1) / 2 * W, py = (1 - PAG._proj.y) / 2 * H;
          x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
        };
        if (id === 'cartao') {
          if (!PAG.cartao3d || !PAG.cartao3d.visivel) return null;
          const m = PAG.cartao3d.mesh;
          m.updateMatrixWorld();
          const v = new THREE.Vector3();
          for (const [u, w] of [[-0.055, -0.08], [0.055, -0.08], [0.055, 0.08], [-0.055, 0.08]]) { v.set(u, w, 0).applyMatrix4(m.matrixWorld); ponto(v.x, v.y, v.z); }
        } else {
          const c = PAG.cenaCartao ? PAG.cenaCartao.c : PAG.cenaFim.c, a = c.atores.find(q => q.id === (id ?? (PAG.cenaCartao ? c.plano.id : c.arbitro.id)));
          if (!a || !a.des) return null;
          for (let i = 0; i < NJ; i++) ponto(a.des[i * 3], a.des[i * 3 + 1], a.des[i * 3 + 2]);
        }
        return { x0, y0, x1, y1, altura: y1 - y0, largura: x1 - x0, dentro: !atras && x0 >= 0 && x1 <= W && y0 >= 0 && y1 <= H, atras };
      },
      get tarja() { return PAG.telaCenas ? { ...PAG.telaCenas.estado(), caixa: PAG.telaCenas.caixa() } : null; },
      get cartaoGolPendente() { return PAG.cartaoGolPendente ? { id: PAG.cartaoGolPendente.cartao.id, cor: PAG.cartaoGolPendente.cartao.cor, desde: PAG.cartaoGolPendente.desde } : null; },
      get cartaoComCena() { return PAG.cartaoComCena ? { ...PAG.cartaoComCena } : null; },
      get relogioEstadio() { return { ...PAG.relEst }; },
      get vao() { return PAG.vaoCenas ? PAG.vaoCenas.info : null; },
      get expulsoPendente() { return PAG.expulsoPendente; },
      get custo() { return { msPorTick: PAG.custoCartao.ms / Math.max(1, PAG.custoCartao.n), ticks: PAG.custoCartao.n }; },
      zerarCusto() { PAG.custoCartao.n = 0; PAG.custoCartao.ms = 0; },
      /**
       * O guardador de lances (PR 3; render/lances-guarda.js): lances (os guardados, na ordem em que entraram: {k, tipo, classe,
       * peso, chave, fim, de, ate, lado, time, ids, x, z, tempo, quadros, batidas, segundos}), guarda ({bytes, mini, saturou} |
       * null: ainda não alocado), historicoGuarda ({tick, tipo, classe, chave, fim, k (−1: ficou de fora), ms, tarde}),
       * pendentes ({gol, parada}), tocarLance(k) (testes: tocarLanceGuardado — o lance k pelo diretor, com a fonte = o mini-anel
       * e o aoFim; a fila não anda; false se não deu), fimLance (o último aoFim: {k, pulou, tick, ms (descomprimir e começar)} |
       * null) e escolherLances(o).
       */
      get lances() { return lancesGuardados(); },
      get guarda() { return PAG.guarda ? { bytes: PAG.guarda.bytes, mini: PAG.miniLance ? PAG.miniLance.bytes : 0, saturou: PAG.guarda.saturou } : null; },
      get historicoGuarda() { return PAG.histGuarda.map(h => ({ ...h })); },
      get pendentes() { return { gol: !!PAG.golGuardar, parada: PAG.lanceGuardar ? PAG.lanceGuardar.tipo : null }; },
      tocarLance(k) {
        const t0 = PAG.agoraMs();
        let ms = 0;
        PAG.fimLanceTeste = null;
        const ok = PAG.tocarLanceGuardado(k, pulou => { PAG.fimLanceTeste = { k, pulou, tick: PAG.mundo.tick, ms }; });
        ms = PAG.agoraMs() - t0;
        return ok;
      },
      /** Os k escolhidos para uma cena (lances-guarda.js escolherLances: o = {tempo, max, maxSegundos, cronologica}). */
      escolherLances(o) { return PAG.guarda ? PAG.MOD_CEN.lg.escolherLances(PAG.guarda, o, []) : []; },
      get fimLance() { return PAG.fimLanceTeste ? { ...PAG.fimLanceTeste } : null; },
    },
    /**
     * Substituição de teste: põe a edição na fila (pares = [{sai, entra, time?}]; padrão 9 → 22 do time 0) e, com `parada`
     * ('lateral' | 'escanteio' | 'tiroDeMeta'; null = nenhuma: a próxima parada de verdade), força a parada como
     * bolaParadaDeTeste. As trocas passam pelo aplicarPendentes de verdade (≈ 1 s depois da bola fora).
     */
    substituicaoDeTeste(opc = {}) {
      const m = PAG.mundo;
      if (!m.partida || !m.times) return null;
      const pares = opc.pares ?? [{ sai: 9, entra: 22 }];
      const eds = [];
      for (const t of [0, 1]) {
        const ps = pares.filter(p => (p.time ?? opc.time ?? PAG.TIME_HUMANO) === t);
        if (!ps.length) continue;
        const s = m.times[t], vagas = { ...s.vagas };
        for (const p of ps) { const v = Object.keys(vagas).find(k => vagas[k] === p.sai); if (v) vagas[v] = p.entra; }
        eds.push({ tipo: 'editarTime', time: t, base: s.versao, formacao: s.formacao, vagas, substituicoes: ps.map(p => ({ sai: p.sai, entra: p.entra })), tatica: { ...s.tatica } });
      }
      if (!eds.length) return null;
      PAG.edicaoNaFila = eds[0];
      for (const e of eds.slice(1)) PAG.filaAcoes.push(e);
      const parada = opc.parada === undefined ? 'lateral' : opc.parada;
      const bp = parada ? PAG.api.bolaParadaDeTeste(parada) : null;
      return { edicoes: eds.length, parada: bp };
    },
    estadio: {
      get torcida() {
        if (!PAG.torcida) return null;
        return {
          n: PAG.torcida.n, qualidade: PAG.torcida.qualidade, animada: PAG.torcida.animada, visivel: !!PAG.torcida.mesh?.visible && !!PAG.torcida.mesh?.parent,
          // cada malha (grupo) neste quadro e a arquibancada do lado de cá (fora do desenho com a câmera dentro dela)
          grupos: (PAG.torcida.mesh?.children ?? []).map(m => ({ nome: m.name, visivel: m.visible, n: m.userData.k ?? m.geometry.instanceCount })),
          ladoDeCa: PAG.campo?.ladoDeCa ? PAG.campo.ladoDeCa.visible : null,
        };
      },
      /**
       * As cadeiras 3D de perto neste quadro (item 69): {carregado, blocos, instancias, teto, mascara, torcedores: {carregado,
       * torcedores, blocos, triangulos, lods} — o torcedor 3D (PR 2) — e quantos saíram do quadro (ocultos), orcamento: {alvo,
       * resto, orcamento, gasto: {total, cadeiras, torcedores}, corte, esperando, novo, medido} — o orçamento de triângulos do
       * quadro (render/cadeiras-dados.js criarOrcamento3D)}.
       */
      get cadeiras() { if (!PAG.campo) return null; const c = PAG.campo.cadeiras; if (c.torcedores) c.torcedores.ocultos = PAG.torcida?.nOcultos ?? 0; return c; },
      /** O torcedor 3D (testes: as malhas, o modelo e a VAT de render/torcedor3d.js) e a torcida (os dados do quadro). */
      get torcedor3d() { return PAG.campo?.torcedor3d ?? null; },
      get torcidaObj() { return PAG.torcida ?? null; },
      /**
       * Os fotógrafos atrás do gol (item 48; render/fotografos.js, sob demanda): null até chegarem; {info (n, perto, longe, fora,
       * triangulos, flashes, brilhos, ms, desenhados, niveis), lista, estado (a mira, a câmera erguida e o flash de cada um),
       * vertices (os da malha agora), malha, brilho, obj}.
       */
      get fotografos() { return PAG.fotografos ? { info: PAG.fotografos.info, lista: PAG.fotografos.lista, estado: PAG.fotografos.estado, vertices: PAG.fotografos.vertices, malha: PAG.fotografos.malha, brilho: PAG.fotografos.brilho, obj: PAG.fotografos } : null; },
      /**
       * O IMPOSTOR octaédrico da torcida (item 69, PR 3: render/impostor.js): {pronto, assando, falhou, ms, spec, blocos,
       * torcedores, mapeados} do impostor, a parte da torcida {ligado, falhou, torcedores, grupos, perto} e o objeto (testes).
       */
      get impostor() {
        if (!PAG.campo || !PAG.torcida) return null;
        const t = PAG.torcida.impostor;
        return { ...(PAG.campo.cadeiras.impostor ?? { pronto: false }), torcida: { ligado: t.ligado, falhou: t.falhou, torcedores: t.torcedores, grupos: t.grupos, perto: t.perto, precarga: t.precarga } };
      },
      get impostorObj() { return PAG.campo?.impostorObj ?? null; },
      /** As malhas das arquibancadas neste quadro: nome, visível, triângulos, em escada (item 69). */
      get arquibancadas() { return PAG.campo ? PAG.campo.arquibancadas : null; },
      /** Mostra/esconde as cadeiras 3D de perto (conferência nos testes: o mesmo quadro com e sem elas). */
      mostrarCadeiras(v) { PAG.campo?.mostrarCadeiras(v); },
      get rede() {
        const t = PAG.tempoEstadio();
        return { batidas: PAG.ondas.total, ativa: redeAtiva(PAG.ondas, t), tempo: t, impactos: PAG.ondas.imp.filter(i => i.ativo).map(i => ({ ...i })) };
      },
      /** Deslocamento (m, para fora do gol) do ponto do pano agora (com a fixação da armação). */
      deslocamentoRede(plano, x, y, z) { return deslocamento(PAG.ondas, plano, x, y, z, PAG.tempoEstadio()) * fixoRede(plano, x, y, z); },
      get emocao() { return { agito: PAG.emocao.agito, torcida: PAG.emocao.torcida.map(g => ({ ...g })), contagem: { ...PAG.emocao.contagem } }; },
      get som() { return PAG.som ? { ...PAG.som.info, tocados: PAG.som.tocados } : null; },
      /** Quantas vezes cada som foi pedido (tocado ou não: sem o 1º gesto o áudio não toca), na ordem do jogo. */
      get sonsPedidos() { return { ...PAG.sonsPedidos }; },
      /** Testes e prints: acende sinalizadores / abre o bandeirão / começa a ola agora ({sinalizadores, cor, bandeirao, ola}). */
      forcarFesta(o) { forcarFesta(PAG.emocao.festa, o); },
      /** Mostra/esconde a festa (faixas, bandeiras, bandeirões, sinalizadores) — conferência de pixels. */
      mostrarFesta(v) { PAG.torcida?.mostrarFesta(v); },
      /** Overdraw da fumaça dos sinalizadores nesta câmera (telas cheias; sinalizadores.js medirOverdraw). */
      overdrawFumaca() { return PAG.torcida ? PAG.torcida.sinalizadores.medirOverdraw(PAG.cena3d.renderer, PAG.cam.camera) : null; },
      /** Os bancos de reservas neste quadro (vão na malha do lado de cá: fora do desenho com a câmera de TV dentro dela). */
      get bancosVisiveis() { return PAG.campo?.ladoDeCa ? PAG.campo.ladoDeCa.visible : null; },
      /** Faixas, bandeiras e sinalizadores agora: visíveis, vértices desenhados, instâncias, abertura do bandeirão. */
      get festaVisual() { return PAG.torcida ? { bandeiras: PAG.torcida.bandeiras.mesh.visible, vertices: PAG.torcida.bandeiras.mesh.geometry.drawRange.count, sinalizadores: PAG.torcida.sinalizadores.mesh.visible && PAG.torcida.sinalizadores.quantas > 0, instancias: PAG.torcida.sinalizadores.quantas, abre: PAG.torcida.bandeiras.uniforms.uAbre.value.x, lente: PAG.torcida.bandeiras.uniforms.uLente.value.toArray() } : null; },
      /** A agenda da festa (festa.js): canto, batucada, vaia, sinalizadores, bandeirão e ola. */
      get festa() { const f = PAG.emocao.festa; return { canto: { ...f.canto, cantados: [...f.canto.cantados] }, batucada: f.batucada, vaia: { ...f.vaia }, acesos: f.acesos, flares: f.flares.filter(s => s.ativo).map(s => ({ ...s })), bandeirao: { ...f.bandeirao }, ola: { ...f.ola }, t: f.t }; },
      /** Liga/desliga a onda da rede SÓ no desenho (testes: o mesmo instante com e sem a deformação). */
      redeOnda(v) { PAG.redeLigada = !!v; },
      /** Só a troca de qualidade da torcida (ms): quantos desenhar e a animação, sem remontar nada. */
      trocarTorcida(q) { const t0 = performance.now(); PAG.torcida.definirQualidade(q); const ms = performance.now() - t0; PAG.torcida.definirQualidade(PAG.qAtual); return ms; },
      /** Mostra/esconde a torcida (conferência de pixels nos testes). */
      mostrarTorcida(v) { if (PAG.torcida?.mesh) PAG.torcida.mesh.visible = !!v; },
      /** Os 2 treinadores agora (tecnicos.js infoTecnicos: posição, estado, gesto) e o custo do passo deles; null sem eles. */
      get tecnicos() { return PAG.tecnicos ? { lista: infoTecnicos(PAG.tecnicos), msPorPasso: PAG.custoTec.ms / Math.max(1, PAG.custoTec.n), passos: PAG.custoTec.n, k: PAG.tecnicos.k } : null; },
      /** Mostra/esconde os treinadores SÓ no desenho (conferência de pixels nos testes; o passo deles continua). */
      mostrarTecnicos(v) { PAG.tecVisiveis = !!v; },
      /** Triângulos de um boneco do manequim (cápsulas, cabeça, cabelo e mancha): o teto do custo dos treinadores. */
      get triangulosBoneco() { return PAG.jog3d ? PAG.jog3d.triangulosPorBoneco : null; },
      get corpo() { return PAG.jog3d ? PAG.jog3d.humano : null; },
      /** O cabelo do corpo humano: lista() = o penteado de cada desenhado; forcar({id: {estilo, cor}}) (testes e folhas);
       *  pose(id) = a pose DESENHADA (com a postura do corpo humano: a cabeça onde ela aparece); ocultar({id: bits de OCULTA}). */
      cabelos: { lista: () => PAG.jog3d?.cabelosDaLista?.() ?? null, forcar: m => PAG.jog3d?.forcarCabelos?.(m),
        pose: id => PAG.jog3d?.poseDesenhada?.(id, new Float32Array(NJX * 3)) ?? null, ocultar: m => PAG.jog3d?.forcarOculta?.(m), OCULTA },
      /** O rosto vivo (render/humano3d.js vivo, vivoDe, forcarVivo). */
      vivo: { estado: () => PAG.jog3d?.humano?.vivo ?? null, de: id => PAG.jog3d?.vivoDe?.(id) ?? null, forcar: m => PAG.jog3d?.forcarVivo?.(m) },
      /** O físico de cada jogador (render/fisico.js): de(id) = {altura, imc, s, w, origem}; pose(id) = a pose no corpo dele (os dois
       *  corpos; sem a postura do corpo humano); forcar({id: {altura, imc}}) (testes e folhas; null volta ao look/sorteio). */
      fisico: { ligado: () => !!PAG.MOD_FIS, de: id => PAG.jog3d?.fisicoDe?.(id) ?? null, pose: id => PAG.jog3d?.poseFisico?.(id, new Float32Array(NJX * 3)) ?? null,
        forcar: m => PAG.jog3d?.forcarFisico?.(m) },
      /** As cores do manequim de um jogador desenhado no último quadro (render/jogador3d.js coresDe; o kit misto da troca). */
      coresJogador(id) { return PAG.jog3d?.coresDe ? PAG.jog3d.coresDe(id) : null; },
      get bolaDesenhada() { return { ...PAG._bpDes }; },
      get efeitoCamera() { return PAG.cam ? PAG.cam.efeitoAtivo : false; },
      /** 'fechado' (câmera do gol da partida), 'leve' (treino) ou null; e o plano geral (intervalo/fim). */
      get planoCamera() { return PAG.cam ? (PAG.cam.cinema ? 'comemoracao' : (PAG.cam.planoGol ?? (PAG.cam.geral ? 'geral' : 'jogo'))) : null; },
      /** O último autor de gol de verdade (autor-gol.js) e o que o "GOL!" mostrou. */
      get autorGol() { return PAG.autorGol.gol.ativo ? { ...PAG.autorGol.gol } : null; },
      /** O último toque de verdade (pelos eventos; o autor de um gol que saísse agora). */
      get ultimoToque() { return PAG.autorGol.ultimo.ativo ? { ...PAG.autorGol.ultimo } : null; },
      baixarSons() { return PAG.som ? PAG.som.baixar() : null; },
      /** Envelope de uma gravação decodificada (som.js analisar): o grito do gol sai na hora? */
      analisarSom(nome) { return PAG.som ? PAG.som.analisar(nome) : null; },
    },
    definirSom(v) { PAG.comando('som', v ? 'ligado' : 'desligado'); },
    definirVolume(v) { PAG.comando('volume', v); },
    /**
     * Ponto do mundo → pixel CSS na tela (testes: "direita no analógico = direita na tela"). `atras`: o ponto está atrás da
     * câmera (ou além do plano de fundo) — a projeção dele cai espelhada DENTRO da tela, mas ele não está no quadro (a câmera
     * do gol de costas para a área técnica; tools/teste-tecnicos-tela.mjs V1/V8).
     */
    naTela(x, y, z) {
      const v = new THREE.Vector3(x, y, z).project(PAG.cam.camera);
      return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight, atras: v.z > 1 };
    },
  };
}
