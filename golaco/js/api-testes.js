// A interface dos TESTES (window.__golaco inteiro): só com o teste automatizado (navigator.webdriver), os prints (?prints=1) ou ?api=1 —
// quem joga nunca a baixa (item 152: eram 74 KB do main.js na carga de todo mundo). O main.js deixa sempre o núcleo (versao, pronto,
// carga, soltar3d, perf()) e __golaco.completar(), que a traz pelo console. Aqui NADA é da página: tudo o que é lido ou mudado dela vem
// pelo `P` (main.js pontesDaApi: um getter por estado, um setter só no que um teste muda), e os módulos, pelo import de sempre (já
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

let P = null;

/** Resumo de uma série de medidas (ms): média, p95 e máximo. */
function resumo(arr, n, ini) {
  if (!n) return { media: 0, p95: 0, max: 0 };
  const v = new Float64Array(n);
  for (let k = 0; k < n; k++) v[k] = arr[(ini + k) % P.MQ];
  let soma = 0, max = 0;
  for (let k = 0; k < n; k++) { soma += v[k]; if (v[k] > max) max = v[k]; }
  v.sort();
  return { media: soma / n, p95: v[Math.min(n - 1, Math.floor(0.95 * n))], max };
}
function resumoTime(t) {
  return { elenco: t.elenco, formacao: t.formacao, vagas: { ...t.vagas }, tatica: { ...t.tatica }, pendente: t.pendente ? structuredClone(t.pendente) : null, saiu: [...t.saiu], subs: { ...t.subs }, versao: t.versao };
}
/** Os lances guardados (cópias, na ordem em que entraram: lances-guarda.js listar); [] sem o guardador. */
function lancesGuardados() { return P.guarda ? P.MOD_CEN.lg.listar(P.guarda) : []; }

/** A interface inteira (menos o núcleo do main.js), com os estados da página por `ponte` (main.js pontesDaApi). */
export function criarApi(ponte) {
  P = ponte;
  return {
    get mundo() { return P.mundo; },
    hash() { return hashMundo(P.mundo); },
    get passos() { return P.contPassos; },
    get alfa() { return P.alfa; },
    render: P.render,
    get qualidade() { return P.qAtual; },
    get hora() { return P.hora; },
    get camera() { return P.cam ? P.cam.modo : P.camInicial; },
    /** Para o laço automático da simulação (o desenho continua). */
    pausar(v = true) { P.pausaTeste = !!v; if (!v) P.laco.ultimo = null; },
    /**
     * Roda n passos já (síncrono). roteiro: [{x, z, botoes, acoes?}] (um por passo),
     * {x, z, botoes} fixo, 'demo' ou nada (parado). Devolve o hash do mundo.
     */
    rodarPassos(n, roteiro) {
      // (a cena de substituição nunca abre por aqui: só a faixa)
      P.emRodarPassos = true;
      try {
        for (let i = 0; i < n; i++) {
          let e, ac = null;
          if (Array.isArray(roteiro)) { e = roteiro[Math.min(i, roteiro.length - 1)]; ac = e.acoes ?? null; }
          else if (roteiro === 'demo') e = P.entradaDemoDoMundo(P.mundo);
          else e = roteiro;
          e = e ?? { x: 0, z: 0, botoes: 0 };
          // a edição na fila (Editar time / editarTime) entra no 1º passo, como no laço da página (e a do Livre)
          if (P.edicaoNaFila) { ac = ac ? [P.edicaoNaFila, ...ac] : [P.edicaoNaFila]; P.edicaoNaFila = null; }
          { const al = P.PAG_LIVRE?.tirarDaFila(); if (al) ac = ac ? [al, ...ac] : [al]; }
          P.rodarPasso({ x: e.x ?? 0, z: e.z ?? 0, mx: e.mx, mz: e.mz, botoes: e.botoes ?? 0, iaCobra: !!(e.ia || e.iaCobra) }, ac);
        }
      } finally { P.emRodarPassos = false; }
      return hashMundo(P.mundo);
    },
    /**
     * Mundo novo: {modo: 'partida' | 'ataque' | 'conducao', semente, minutosPorTempo (partida), ...as
     * opções de criarTreino}. Sem modo, o da página (partida, ou o do ?modo=). Devolve o hash.
     */
    reiniciar(opc = {}) {
      return P.trocarMundo(P.criarMundoTreino(opc));
    },
    /**
     * O tempo de jogo e a dificuldade (item 33): o estado da página e do mundo, e as mudanças pelo mesmo caminho da pausa
     * (duracao(min), dificuldade(nivel): true se valeu; recusa com o pedido travando e no online).
     */
    ajustes: {
      get estado() {
        return { ...P.ajustes, duracaoMundo: P.mundo?.partida && P.mundo.modo === 'partida' ? P.mundo.partida.ticksPorTempo * P.PASSO / 60 : null,
          ticksPorTempo: P.mundo?.partida?.ticksPorTempo ?? null, dificuldadeMundo: P.mundo?.modo === 'partida' ? (P.mundo.dificuldade ?? 'normal') : null,
          temCampo: !!P.mundo && 'dificuldade' in P.mundo, prefs: { minutosPorTempo: P.lerPrefs().minutosPorTempo ?? null, dificuldade: P.lerPrefs().dificuldade ?? null } };
      },
      duracao(min) { return P.mudarAjuste('duracao', min); },
      dificuldade(n) { return P.mudarAjuste('dificuldade', n); },
    },
    /** As notas escondidas (o Overall escondido do Modo Leilão do TM, PR 6; ?notasOcultas=1 nos testes): só a tela. */
    get notasOcultas() { return P.NOTAS_OCULTAS; },
    /** O mata-mata da página (itens 36 e 37: o pedido do TM ou o ?mataMata=1|pen; null sem ele) — {diferenca, prorrogacao}. */
    get mataMata() { return P.MATA_MATA ? { ...P.MATA_MATA } : null; },
    /** Põe uma edição do time na fila (entra no próximo passo, como a do "Editar time"). */
    editarTime(ed) { P.edicaoNaFila = ed ?? null; },
    get edicaoNaFila() { return P.edicaoNaFila; },
    /**
     * Total Match (?tm; null sem ele): o pedido, o time do humano, o travado ("só o meu jogador"; id no mundo ou null), o
     * mapa id → {tmId, nome, lado}, a súmula (cópia), o resultado do contrato agora, o "Simular o resto" (Promise com o
     * resultado), as mensagens mandadas ao TM e o que está gravado em localStorage["tm3d:resultado:<id>"].
     */
    tm: P.TM ? {
      get id() { return ID_TM; },
      get pedido() { return PEDIDO_TM; },
      get humano() { return P.TIME_HUMANO; },
      get trava() { return P.TRAVA_TM; },
      get mapa() { return P.TM.mapa; },
      get controlado() { return P.mundo.controlado?.[P.TIME_HUMANO] ?? null; },
      get simulando() { return !!P.simulandoTM; },
      /** O Rumo ao Estrelato no banco (item 38; null sem ele): {id, minuto, fase, sai, entrouMin, entrouTick} do mundo de agora. */
      get banco() { const b = P.mundo.bancoTM; return b ? { id: b.id, minuto: b.minuto, fase: b.fase, sai: b.sai, entrouMin: b.entrouMin, entrouTick: b.entrouTick } : null; },
      /** "Avançar até entrar" (Promise: true = chegou ao minuto). */
      avancarBanco() { return P.avancarBanco(); },
      /** O Palpite assistido (item 39): ninguém joga. */
      get assistir() { return P.ASSISTIR_TM; },
      get mensagens() { return MENSAGENS_TM.map(m => ({ ...m })); },
      sumula() { return P.sumula ? structuredClone({ ...P.sumula, autor: undefined }) : null; },
      resultado() { return P.resultadoAtualTM(); },
      simularResto() { return P.simularResto(); },
      /**
       * As fotos da edição pro (item 31; testes): n (endereços aceitos no pedido), pedidas, prontas (decodificadas), erros, os
       * instantes (performance.now) do pronto e da 1ª pedida, de(id) → {url, estado: 'pronta' | 'carregando' | 'erro' | null, quadro}
       * e (item 112) quadros e ligas.
       */
      get fotos() {
        return {
          n: P.FOTOS.url?.size ?? 0, pedidas: P.FOTOS.pedidas, prontas: P.FOTOS.ok.size, erros: P.FOTOS.erro.size, primeiraEm: P.FOTOS.primeiraEm, prontoEm: P.FOTOS.prontoEm,
          de(id) { const u = P.FOTOS.url?.get(id) ?? null; return { url: u, estado: P.FOTOS.ok.has(id) ? 'pronta' : P.FOTOS.erro.has(id) ? 'erro' : P.FOTOS.im.has(id) ? 'carregando' : null, quadro: P.FOTOS.quadros.get(id) ?? null }; },
          quadros: P.FOTOS.quadros.size, ligas: P.FOTOS.Q?.ligas() ?? [],
        };
      },
      resultadoGravado() { try { return JSON.parse(localStorage.getItem('tm3d:resultado:' + ID_TM) || 'null'); } catch (_) { return null; } },
    } : null,
    /**
     * Disputa de pênaltis (null fora dela): o resumo (disputa.js resumoDisputa), as bolinhas da tela (disputa-tela.js) e o
     * plano da câmera agora.
     */
    get disputa() { return P.mundo.disputa && P.MOD_DISP ? P.MOD_DISP.resumoDisputa(P.mundo) : null; },
    telaDisputa() { return P.telaDisp ? P.telaDisp.estado() : null; },
    get planoCamera() { return P.cam ? P.cam.cinema : null; },
    // bola parada (testes): o módulo sob demanda, o estado, a linha só no desenho, os pontos da linha
    // (item 65: arrasto = o arrasto da curva no toque agora, entrada.js arrastoCurva — {ativo, nivel, alvo, enviados} ou null)
    bolaParada: { carregar: P.carregarBP, get estado() { return P.bp.tela?.estado(P.mundo, P.cam, P.bp.plano) ?? null; }, get tv() { return P.cam ? { ...P.cam.enquadramento, cortou: P.cam.cortou } : null; }, linha(v) { P.bp.linha = !!v; }, pontos: () => P.bp.tela?.pontos(P.mundo) ?? [], get arrasto() { return P.entrada?.arrastoCurva ?? null; } },
    /** Modo Livre: escolha(), ajustar({linha, goleiro}), recomecar('meio' | 'pe'), naFila (livre-pagina.js api; null fora). */
    get livre() { return P.PAG_LIVRE ? P.PAG_LIVRE.api : { escolha: () => null, ajustar: () => null, recomecar: () => null, naFila: null }; },
    /** Online 1×1 (testes): o estado da sessão — passo, atraso, RTT, paradas, os hashes guardados ([n, h]) e o placar. */
    get online() {
      if (!P.PAG_ONLINE) return null;
      const s = P.PAG_ONLINE.s;
      return { lado: s.lado, n: s.n, D: s.D, rtt: s.rtt, paradas: s.paradas, dessinc: s.dessinc, hashes: [...s.hashesLoc.entries()],
        placar: [P.mundo.placar?.[0] ?? 0, P.mundo.placar?.[1] ?? 0], estado: P.mundo.partida?.estado ?? null, tick: P.mundo.tick,
        conexao: P.MOD_ON.estadoConexao(s, performance.now()).estado, pausado: P.PAG_ONLINE.pausado, pausasRestam: P.PAG_ONLINE.pausasRestam,
        // (item 64: as fases — 0 tela, 1 pronto, 2 pré-jogo, 3 jogo; -1 = nenhum pacote do outro — e o abandono)
        fase: P.faseOnlineLocal(), faseRemota: P.PAG_ONLINE.faseRemota, encerrado: P.PAG_ONLINE.encerrado,
        // (o par do Leilão: o "Simular partida" — 'eu' | 'outro' | null — e o que o outro mandou)
        simular: P.ppOnline.simular ?? null, simularRemoto: P.PAG_ONLINE.simularRemoto, simularPendente: P.PAG_ONLINE.simularPendente, comSimular: P.simularOnline(),
        aviso: (() => { const a = document.getElementById('online-aviso'); return a && !a.hidden ? a.textContent : ''; })(),
        // (item 44) a volta depois de recarregar: a da página do online (eu, outro, logs, pedidos), a desta página (fase, alvo, p) e a
        // última feita (passos refeitos, ms deles e da espera toda)
        volta: { ...P.PAG_ONLINE.volta, pagina: P.voltaPg?.estado ?? null, feita: P.voltaPg?.feita ?? null, retomar: P.RETOMAR_ON },
        // (item 42) o sinal à vista e a rede de mentira (só com o BroadcastChannel)
        sinal: P.PAG_ONLINE.sinal, redeTeste: v => P.PAG_ONLINE.redeTeste(v), sinalDeTeste: v => P.PAG_ONLINE.sinalDeTeste(v),
        pausaCombinada: P.PAG_ONLINE.pausaCombinada, sairArmadoDeTeste: m => P.PAG_ONLINE.sairArmadoDeTeste(m),
        pausasRestam: P.PAG_ONLINE.pausasRestam, pausasDeTeste: n => P.PAG_ONLINE.pausasDeTeste(n),
        pausar: () => P.PAG_ONLINE.pausar(performance.now()), retomar: () => P.PAG_ONLINE.retomar(performance.now()),
        acordo: P.PAG_ONLINE.acordo }; // (item 107)
    },
    /** Carrega o Livre (livre.js + livre-pagina.js) antes de um reiniciar({modo: 'livre'}) — o trocarModo já carrega. */
    carregarLivre() { return P.carregarLivre().then(() => true); },
    /** Cópia de m.times[t] (partida) ou null. */
    estadoTime(t = P.TIME_HUMANO) { return P.mundo.times?.[t] ? structuredClone(P.mundo.times[t]) : null; },
    /**
     * Módulos sob demanda (config.js SOB_DEMANDA): ja() pede todos já (sem esperar a pré-carga) e devolve true quando
     * chegaram — os testes de navegador esperam por ele depois do pronto (waitForFunction); estado = {replay, editor, cenas}.
     */
    sobDemanda: {
      ja() { if (!this.carregado) P.carregarSobDemanda().catch(() => {}); return this.carregado; },
      get carregado() { return Object.values(P.SOB).every(s => s.ok); },
      get estado() { return { gol: P.SOB.gol.ok, subst: P.SOB.subst.ok, prejogo: P.SOB.prejogo.ok, replay: P.SOB.replay.ok, editor: P.SOB.editor.ok, cenas: P.SOB.cenas.ok, cadeiras: P.SOB.cadeiras.ok, pausa: P.SOB.pausa.ok, mocap: P.SOB.mocap.ok && !!P.MOC_D, fisico: P.SOB.fisico.ok && !!P.MOD_FIS, fotografos: P.SOB.fotografos.ok && !!P.fotografos, prepartida: !!P.MOD_PP }; },
    },
    /** A tela "Editar time" (aberto, abrir, voltar = PRONTO, esc, aba, rascunho). */
    editor: {
      get aberto() { return !!P.editor?.aberto; },
      abrir() { return P.abrirEditor(); },
      voltar() { return P.editor?.voltar(); },
      esc() { return P.editor?.esc(); },
      get aba() { return P.editor?.aba ?? null; },
      get modo() { return P.editor?.modo ?? null; },
      get rascunho() { return P.editor?.rascunho ?? null; },
    },
    /**
     * Tempos por quadro (ms) desde a última vez que foi zerado: sim (simulação), pose, jogadores
     * (atualização das matrizes de todos), desenho (render; GPU por software no headless) e cpu (o
     * quadro inteiro SEM o desenho: sim + pose + jogadores + câmera/HUD). opc.zerar recomeça.
     */
    medirQuadro(opc = {}) {
      const n = P.mq.n, ini = (P.mq.i - n + P.MQ) % P.MQ;
      let passos = 0;
      for (let k = 0; k < n; k++) passos += P.mq.passos[(ini + k) % P.MQ];
      const r = {
        quadros: n, passos,
        sim: resumo(P.mq.sim, n, ini), pose: resumo(P.mq.pose, n, ini), jogadores: resumo(P.mq.jog, n, ini),
        desenho: resumo(P.mq.des, n, ini), cpu: resumo(P.mq.cpu, n, ini),
      };
      if (opc.zerar) { P.mq.n = 0; P.mq.i = 0; P.mq.aSim = 0; P.mq.aPose = 0; P.mq.aPassos = 0; P.mq.aCena = 0; }
      return r;
    },
    /** Troca o mundo inteiro (testes e prints de conferência montam um mundo à parte). */
    trocarMundo(m) { return P.trocarMundo(m); },
    /** Ataque × defesa (estado do mundo, com a espera de 0,25 s para a defesa). */
    get fase() { return P.fase.atual; },
    /** Botões de toque: reaplica a fase visível e muda o tamanho (testes de layout). */
    sincronizarFase() { P.entrada.definirFase(P.fase.atual, P.fase.agora, P.fase.posseRival, P.lancaNaDefesa(P.mundo)); P.entrada.sincronizarFase(); },
    toqueTamanho(v) { P.comando('toqueTamanho', v); },
    relogio: {
      /** Relógio manual: o laço usa um tempo controlado (testes a 60/120/144 Hz). */
      usarManual(v = true) {
        P.relogioManual = !!v;
        // nunca volta no tempo (o HUD e os avisos comparam com o último instante visto)
        P.tempoManual = Math.max(P.tempoManual, performance.now());
        P.laco.ultimo = null; P.ultimoQuadro = null;
      },
      /** Avança o relógio manual em ms e roda um quadro já (simulação, câmera e desenho).
       *  opc.desenhar = false atualiza tudo mas pula só o render (prints mais rápidos). */
      avancar(ms, opc = {}) {
        P.tempoManual += ms;
        P.quadro(P.tempoManual, opc.desenhar !== false);
        return { passos: P.contPassos, alfa: P.alfa, bola: { ...P.render.bola } };
      },
      get agora() { return P.tempoManual; },
    },
    forcarEntrada(e) { P.entrada.forcar(e); },
    /**
     * Prints e testes de navegador: o adversário mais perto faz falta no controlado (time 0), como se fosse no último
     * passo — opc = {area: true → quem sofre é levado para dentro da área (pênalti); cartao: 'amarelo' | 'vermelho' |
     * null; segundo: true → quem faz a falta já tinha um amarelo (o 2º amarelo: o vermelho com `segundo`); doMeu: a falta é
     * do controlado}. Passa pelas regras e pelos eventos da página (apito, cartão, câmera) e pela decisão da cena do cartão
     * (como o fim do passo: decidirCartao). Devolve {parada, def, cond, cartao, cena (a cena do cartão começou ou está na
     * fila)}.
     */
    faltaDeTeste(opc = {}) {
      const m = P.mundo;
      if (!m.partida) return null;
      // doMeu: quem faz a falta é o controlado (time 0) e quem sofre, o adversário mais perto
      const meu = jogadorPorId(m, m.controlado[P.TIME_HUMANO]);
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
      P.estadioPasso(m.eventos);
      for (const ev of m.eventos) P.tratarEvento(ev);
      // a cena do cartão (como no fim do passo) e a faixa do expulso pendente
      P.decidirCartao(m.eventos);
      P.talvezFaixaExpulso();
      return { parada: m.parada?.tipo ?? null, def: d.id, cond: c.id, cartao: f.cartao, cena: !!P.cenaCartao || P.filaCenas.some(it => it && it.tipo === 'cartao') };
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
      const m = P.mundo;
      if (!m.partida) return null;
      const lado = m.ataca[P.TIME_HUMANO], gx = -lado * CFG.CAMPO.meioX;
      // a parada em andamento acaba (o cobrador, parado nela, volta a se mexer — como partida.js encerrarParada)
      const pr = m.parada;
      if (pr && pr.cobrador != null && pr.papel != null) { const c0 = jogadorPorId(m, pr.cobrador); if (c0 && c0.papel === 'parado') c0.papel = pr.papel; }
      m.parada = null; m.partida.estado = 'jogo'; m.golTick = null; m.foraDesde = null; m.voo = null; m.naMao = null; m.posse = null;
      if (m.regraMao) { m.regraMao.semMao = -1; m.regraMao.soltou = -1; }
      for (const j of m.jogadores) { j.pedido = null; j.carga = null; j.recebe = null; j.segura = null; j.defesa = null; j.mergulho = null; }
      const g = m.jogadores.find(o => o.time === P.TIME_HUMANO && o.posicao === 'GOL');
      if (nome === 'pressao') {
        let c = null;
        for (const o of m.jogadores) if (o.time !== P.TIME_HUMANO && o.posicao !== 'GOL' && (!c || o.vagaIdx > c.vagaIdx)) c = o;
        const cx = gx + lado * 32, cz = 4;
        teleportar(c, cx, cz, lado > 0 ? Math.PI : 0);
        m.bola.p.x = cx - lado * 0.34; m.bola.p.y = CFG.BOLA.raio; m.bola.p.z = cz; m.bola.v.x = 0; m.bola.v.y = 0; m.bola.v.z = 0; m.bola.rolando = true;
        m.posse = c.id;
        P.corteCamera = true;
        return { condutor: c.id };
      }
      if (!g) return null;
      teleportar(g, gx + lado * 9, 3, lado > 0 ? 0 : Math.PI);
      for (const o of m.jogadores) if (o.time !== P.TIME_HUMANO && o.posicao !== 'GOL' && Math.abs(o.x - gx) < 30) teleportar(o, gx + lado * (32 + (o.vagaIdx % 4) * 3), o.z, o.rumo);
      if (nome === 'goleiroMao') {
        // a bola já nas mãos (sem a junção de goleiro.js bolaNaMao, que a traria voando do meio-campo)
        m.naMao = g.id; m.posse = g.id; g.segura = { desde: m.tick, off: { x: 0, y: 0, z: 0 } };
      } else {
        m.bola.p.x = g.x + lado * 0.34; m.bola.p.y = CFG.BOLA.raio; m.bola.p.z = g.z; m.bola.v.x = 0; m.bola.v.y = 0; m.bola.v.z = 0; m.bola.rolando = true;
        m.posse = g.id;
        if (nome === 'goleiroPeRecuo') (m.regraMao ??= { semMao: -1, soltou: -1 }).semMao = g.time;
      }
      if (m.controlado[P.TIME_HUMANO] !== g.id) assumirControle(m, P.TIME_HUMANO, g);
      P.corteCamera = true;
      return { goleiro: g.id };
    },
    /**
     * Testes: a bola no pé do adversário de linha mais perto do controlado (a defesa de verdade). Devolve o id dele ou null.
     * (A máquina de passes manda a bola PARA o meu jogador — desde a auditoria dos botões isso é ataque: ele chega antes.)
     */
    bolaComAdversario() {
      const m = P.mundo, c = P.controlado();
      if (!c) return null;
      let o = null, dm = Infinity;
      for (const j of m.jogadores) {
        if (j.time === P.TIME_HUMANO || j.posicao === 'GOL' || j.papel === 'marcador' || j.papel === 'parado') continue;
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
    get indicadores() { return P.jog3d ? P.jog3d.indicadores : null; },
    /**
     * Bola parada de teste (prints): a bola sai com o último toque certo e a partida monta o recomeço como no jogo.
     * tipo: 'lateral' | 'escanteio' (do time do humano, que cobra) | 'tiroDeMeta' (do time do humano: o goleiro dele).
     * opc (item 66, teste-camera-tela): time = o time que cobra (padrão o do humano; o outro = a IA cobrando, vista na TV) e
     * lado = 'ca' (z +, o lado da câmera) | 'la' (z −) — sem ele, os lados de sempre.
     */
    bolaParadaDeTeste(tipo, opc = {}) {
      const m = P.mundo;
      if (!m.partida) return null;
      const t = opc.time ?? P.TIME_HUMANO, lado = m.ataca[t], C = CFG.CAMPO;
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
    acao(a) { P.tratarAcao(a); },
    /** A qualidade já (a troca IMEDIATA: recria, os ganchos e compila no mesmo evaluate; a pausa usa a tela "Ajustando…"). */
    definirQualidade(nome) { P.comando('qualidade', nome, { imediato: true }); },
    /**
     * A queda automática de propósito (testes; item 45, C12): o nível de baixo SEM recriar o contexto (o MSAA fica), gravada nas
     * preferências como a natural (também com webdriver) e dita na pausa. Devolve {de, para, gravada} ou null (já na Baixa).
     */
    quedaDeTeste() {
      const de = P.qAtual, para = QUEDA.abaixo[de];
      if (!para || !P.cena3d) return null;
      P.cairQualidade({ de, para });
      P.RITMO.marcarTroca(performance.now());
      P.gravarQueda({ de, para });
      return { de, para, gravada: { ...P.prefs.qualidadeQueda } };
    },
    /** A qualidade (testes): escolha, nível, a queda da sessão e a gravada, se a troca pela pausa está em andamento. */
    get qualidadeEstado() { return { escolha: P.escolhaQ, atual: P.qAtual, sessao: P.quedaSessao, gravada: P.quedaGravada, agora: P.quedaAgora(), trocando: P.trocandoQ }; },
    /** O teto de quadros (item 45, C13; testes): {ligado (só no celular), hz (o refresh medido), n, periodo}. */
    get teto() { return P.TETO_QUADROS.estado(); },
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
        P.api.desenhar();
        const gl = P.cena3d.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        const kx = W / window.innerWidth, ky = H / window.innerHeight, px = new Uint8Array(4 * (2 * r + 1) ** 2);
        return pontos.map(([x, y, z]) => {
          const p = P.projetar(x, y, z, { x: 0, y: 0, atras: false });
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
      fisico(v) { P.campo?.graficos.fisico(v); P.torcida?.fisico(v); P.prejogo?.fisicoGraficos(v); },
      get finos() { return P.campo?.graficos.finos ?? null; },
      get ganchos() { return P.cena3d?.nGanchos ?? null; },
    },
    definirHora(h) { P.comando('hora', h); },
    definirCamera(m) { P.comando('camera', m); },
    abrirMenu() { P.hud.abrirMenu(true); },
    fecharMenu() { P.hud.fecharMenu(); },
    /**
     * A pausa do item 58 (testes): aberta, o nível ('acoes', 'opcoes', 'modos', 'estatisticas', 'livre', 'camera-livre'), sub(nome)
     * abre um submenu (null volta), tela = o que o cartão e a tabela desenham (js/pausa-tela.js estado), pronta = o módulo chegou,
     * carregar() (Promise), dados() = os do cartão agora; desenhos3d e parada (item 96: o 3D parado com a pausa aberta).
     */
    pausa: {
      get aberta() { return P.hud.menuAberto; },
      get nivel() { return P.hud.nivelMenu; },
      sub(nome) { P.hud.submenu(nome ?? null); if (nome === 'estatisticas') P.abrirEstatisticas(); return P.hud.nivelMenu; },
      get tela() { return P.pausaTela ? P.pausaTela.estado : null; },
      get pronta() { return P.SOB.pausa.ok; },
      carregar() { return P.carregarSobDemanda('pausa').then(() => true); },
      dados() { return P.dadosPausaTime(); },
      competicao: () => P.textoCompeticao(),
      /** (item 96) os desenhos do 3D até agora (o quadro e o replay; a tela antes do jogo conta à parte) e se o quadro está parado */
      get desenhos3d() { return P.desenhos3d; },
      get parada() { return P.pausaVista && P.pausaQuadros === 0; },
      /** (item 95) Os bastidores: o último plano, ligar/desligar e a caixa do assunto projetada (px; bastidores.js caixaNaTela). */
      get bastidores() { return { ...P.bastInfo, ativo: P.bastAtivo && P.bastInfo.ativo, ligado: P.bastLigado, carregado: !!P.MOD_BAST }; },
      ligarBastidores(v) { P.bastLigado = !!v; P.redesenharPausa(); },
      bastidoresTela() {
        const p = P.bastInfo.id != null && P.jog3d.poseDesenhada(P.bastInfo.id, new Float32Array(NJX * 3));
        if (!p) return null;
        P.cam.camera.updateMatrixWorld();
        const v = new THREE.Vector3();
        return P.MOD_BAST.caixaNaTela(p, JUNTA, window.innerWidth, window.innerHeight, (x, y, z) => v.set(x, y, z).project(P.cam.camera));
      },
    },
    /** Os comandos que chegaram ao comando() ([c, v]; os últimos 200–400) e os "secos" (só registrados: null = todos executam). */
    get comandosVistos() { return P.comandosVistos.map(x => x.slice()); },
    limparComandosVistos() { P.comandosVistos.length = 0; },
    secarComandos(lista) { P.comandosSecos = lista ? new Set(lista) : null; },
    /** Faixa do intervalo/fim por cima dos prints (conferência do HUD). */
    mostrarFaixa(f) { P.hud.faixa(f, true); },
    /** A entrada já tem os botões da defesa da Etapa 3 e o bloquear() do editor? */
    get entradaEtapa3() { return typeof P.entrada?.bloquear === 'function'; },
    /** Modo da página (partida, ataque, conducao), como o menu "Modo de jogo". */
    trocarModo(v) { P.comando('modo', v); },
    get modoPagina() { return P.modoPagina; },
    abrirAjuda() { P.hud.abrirAjuda(true); },
    fecharAjuda() { P.hud.fecharAjuda(); },
    estado() {
      const h = P.controlado();
      const [modo] = P.modoDoJogador(h);
      return {
        tick: P.mundo.tick, posse: P.mundo.posse, modo, kmh: h ? Math.hypot(h.vx, h.vz) * 3.6 : 0,
        jogador: h ? { id: h.id, x: h.x, z: h.z, rumo: h.rumo, botoes: h.botoes | 0, posicao: h.posicao ?? null, carga: h.carga ? { ...h.carga } : null } : null,
        bola: { ...P.mundo.bola.p },
        controlado: P.idControlado(), proximaTroca: P.mundo.proximaTroca?.[P.TIME_HUMANO] ?? null, fase: P.fase.atual,
        placar: [P.mundo.placar?.[0] ?? 0, P.mundo.placar?.[1] ?? 0], voo: P.mundo.voo ? { ...P.mundo.voo } : null,
        jogadores: P.mundo.jogadores.length, modoTreino: P.mundo.modo ?? null, logicaEtapa2: 'controlado' in P.mundo,
        // partida (Etapa 3)
        times: P.mundo.times ? { 0: resumoTime(P.mundo.times[0]), 1: resumoTime(P.mundo.times[1]) } : null,
        relogio: P.mundo.partida ? { tempo: P.mundo.partida.tempo, minuto: minutoDeJogo(P.mundo), segundo: segundoDeJogo(P.mundo), estado: P.mundo.partida.estado, acrescimo: acrescimoDeJogo(P.mundo) } : null,
        parada: P.mundo.parada ? { ...P.mundo.parada } : null,
        edicaoNaFila: !!P.edicaoNaFila, editorAberto: !!P.editor?.aberto, menuAberto: P.hud.menuAberto,
        marcador: P.marcadorLigado(P.mundo), qualidade: P.qAtual, escolhaQualidade: P.escolhaQ, hora: P.hora, camera: P.cam ? P.cam.modo : P.camInicial,
        desenhoChamadas: P.cena3d ? P.cena3d.info().render.calls : 0,
        desenhoTriangulos: P.cena3d ? P.cena3d.info().render.triangles : 0,
        // memória na GPU (vazamento = número que cresce com o tempo)
        geometrias: P.cena3d ? P.cena3d.info().memory.geometries : 0,
        texturas: P.cena3d ? P.cena3d.info().memory.textures : 0,
        // programas de shader compilados (uma cena nova não pode compilar nada no meio: a pré-carga compila antes)
        programas: P.cena3d ? (P.cena3d.info().programs?.length ?? 0) : 0,
      };
    },
    /**
     * Placar de teste (layout do placar no teste-hud-minimo H1/H10, com o relógio manual parado): gols [a, b] e o relógio
     * como o laço passa ao HUD ({segundo, tempo, estado, acrescimo: {anunciado, decorrido} | null}; o {minuto} de antes
     * continua aceito: segundo = (minuto + decorrido)·60). O próximo quadro do laço escreve o de verdade de novo.
     */
    placarDeTeste(gols, rel) { if (gols) P.hud.placar(gols[0], gols[1]); if (rel !== undefined) P.hud.relogio(rel); },
    /**
     * O nome do jogador com a bola nos cantos de baixo, forçado (testes de layout, itens 59 e 60): spec = {time: 0|1, num,
     * nome, apagado?} mostra esse (por cima do que o jogo mostraria), 'nenhum' esconde e null devolve ao jogo. Escreve já.
     */
    nomeCantoDeTeste(spec) {
      P.nomeForcado = spec ?? null;
      if (P.nomeForcado) P.hud.nomeCanto(P.nomeForcado === 'nenhum' ? null : P.nomeForcado);
      else { P.nomeVisto = null; P.nomeOculto = -Infinity; P.nomeNaTela = false; P.hud.nomeCanto(null); }
    },
    /** O nome dos cantos agora (testes): {visivel, lado: 'esq' | 'dir' | null, texto, apagado}. */
    get nomeCantoEstado() { return P.hud.nomeCantoEstado; },
    /** Escreve um modo/posição no painel do HUD já (testes de layout com o texto mais longo). */
    hudModo(texto, posicao = null) { P.hud.atualizar(performance.now(), 0, texto, false, posicao); },
    /** Mostra o aviso de um evento ({tipo, ...}) mesmo no modo de prints (conferência do HUD). */
    mostrarEvento(ev, opc = {}) { P.hud.evento(ev, ev?.tipo === 'gol' ? { fixo: !!opc.fixo } : {}, true); },
    /** Desenha um quadro sem avançar nada (prints). */
    desenhar() {
      const t = P.relogioManual ? P.tempoManual : performance.now();
      if (P.prejogo && P.prejogo.ativo) P.prejogo.quadro(0, t, true); else if (P.diretor && P.diretor.ativo) P.desenharReplay(0, t); else P.desenharQuadro(0, t);
    },
    /**
     * Pré-jogo (testes e prints): {ativo, fase, bloco, plano, indice, tempo, total, planos, pular(), pularTudo(), irPara(t),
     * comecar(), iniciar(modo, {abertura}), andantesNaTela(), escalacao: {visivel, time, cheia, cartas(t)}, ...}.
     */
    get prejogo() {
      if (!P.prejogo) return null;
      const a = P.prejogo.api;
      if (!a.iniciar) a.iniciar = (modo, opc = {}) => P.comecarPrejogo(modo, !!opc.abertura);
      return a;
    },
    /**
     * A tela antes do jogo (item 64; testes): ligada (pelas regras da página), carregada, aberta, estado (o modo, o fundo, o regime,
     * as abas, o foco, o time mostrado, a vista, o armado), dados() (os da tela agora), layout() (as contas da tela aberta),
     * visao() (a Visão tática à vista) e as ações: jogar(), personalizar(), adversario(t), vista(), simular(), abrir(), carregar().
     */
    prepartida: {
      get ligada() { return P.prepartidaLigada(); },
      get carregada() { return !!P.MOD_PP; },
      get aberta() { return !!P.pp?.aberta; },
      get estado() { return P.pp ? { ...P.pp.estado, fundo: P.ppFundo } : null; },
      dados: () => (P.PP_PURO ? P.dadosPrepartida() : null),
      layout: () => P.pp?.layoutAtual ?? null,
      visao: () => P.pp?.visaoAtual ?? null,
      jogar() { if (P.pp?.aberta) P.jogarPrepartida(); },
      personalizar() { if (P.pp?.aberta) P.acaoPrepartida('personalizar'); },
      adversario: t => P.pp?.trocarTime(t),
      vista: () => P.pp?.proximaVista(),
      simular() { if (P.pp?.aberta) P.acaoPrepartida('simular'); },
      abrir: () => P.abrirPrepartida(),
      carregar: () => P.carregarPrepartida().then(() => true),
      get timesAntes() { return P.timesAntes ? structuredClone(P.timesAntes) : null; },
      /** Quantos desenhos do 3D atrás da tela até agora (a régua dos 30 qps). */
      get desenhos() { return P.ppDesenhos; },
      /** (item 102) O buffer do 3D: {teto (o do fundo da tela; null), pr (o pixel ratio de agora), w, h (px do buffer), alvo (PP_PIXEL)}. */
      get pixel() {
        const r = P.cena3d?.renderer;
        return r ? { teto: P.cena3d.tetoPixel, pr: r.getPixelRatio(), w: r.domElement.width, h: r.domElement.height, alvo: P.PP_PIXEL } : null;
      },
      /** Date.now() de quando a tela fechou pela última vez (a saída conjunta do online: duas abas, o mesmo relógio). */
      get fechadaEm() { return P.ppFechadaEm; },
      /** O PRONTO do editor aberto pelo Personalizar, com a edição `ed` (escalacao.js edicaoDe) — o mesmo caminho do aoPronto. */
      escalar(ed) { if (!P.pp?.aberta) return false; P.ppPersonalizar = true; P.aoPronto(ed ?? null); return true; },
    },
    /** Câmera livre para prints de conferência ({de:[x,y,z], para:[x,y,z], fov?}) ou null. */
    cameraLivre(l) { P.cam.definirLivre(l); },
    /**
     * Estádio (testes): a torcida (quantos, qualidade, animada, visível), a rede (batidas, se ainda mexe, o
     * deslocamento de um ponto agora), o ânimo e o som (estado do AudioContext, camadas, quantas vezes cada
     * som tocou, ganho que sai). A bola DESENHADA (com o bojo da rede) em bolaDesenhada.
     */
    /** Linha de impedimento desenhada (testes): {visivel, x, lance, opacidade}. */
    get linhaImpedimento() { return P.linhaImped?.estado ?? null; },
    /** Marcadores das 3 opções do lateral (testes): {visivel, ids, mirada}. */
    get marcasLateral() { return P.marcasLat?.estado ?? null; },
    /** Identidade visual da partida (identidade.js): null sem ?tm; com ?tm, a dos times do Total Match (testes). */
    get identidade() { return P.IDENT; },
    /**
     * Replay (testes e prints): estado do diretor ({ativo, tipo, plano, planos, cam, tick, vel, congelado, duracao, ...}),
     * o anel ({primeiro, ultimo, bytes}), custos (gravar por passo, quadro do replay sem o desenho), o ajuste automático,
     * pular, o "Replay" da pausa e o replay do último gol (golaco = true força o plano lateral).
     */
    replay: {
      get estado() { return P.diretor ? P.diretor.estado : null; },
      get anel() { return { primeiro: P.anel.primeiro, ultimo: P.anel.ultimo, bytes: P.anel.bytes }; },
      get custo() {
        // p95 do quadro do replay (CPU, sem o desenho) nos últimos ≤ 4096 quadros
        const k = Math.min(P.custoReplay.n, 4096), v = Array.from(P.custoReplay.v.subarray(0, k)).sort((a, b) => a - b);
        return { gravarMsPorPasso: P.custoGravar.ms / Math.max(1, P.custoGravar.n), passos: P.custoGravar.n, quadroReplayMs: P.custoReplay.ms / Math.max(1, P.custoReplay.n), quadroReplayP95: k ? v[Math.min(k - 1, Math.floor(0.95 * k))] : 0, quadros: P.custoReplay.n };
      },
      zerarCusto() { P.custoGravar.n = 0; P.custoGravar.ms = 0; P.custoReplay.n = 0; P.custoReplay.ms = 0; },
      /**
       * Custo de gravar um passo (ms), medido em lotes: `lotes` × `n` gravações do estado atual num anel de rascunho, um
       * par de relógios por lote (o performance.now() do navegador é grosso para medir ~10 µs de uma vez); devolve a
       * mediana dos lotes (uma preempção da máquina carregada não estraga a medida).
       */
      medirGravacao(n = 120, lotes = 7) {
        const a = criarAnel({ ticks: P.anel.ticks, vagas: P.anel.vagas, nj: NJ });
        const ms = [];
        for (let l = 0; l < lotes; l++) {
          const t0 = performance.now();
          for (let k = 0; k < n; k++) {
            a.inicio(l * n + k + 1, 0, false);
            let v = 0;
            for (const j of P.mundo.jogadores) { const e = P.estJ.get(j.id); if (e) a.jogador(v++, j.id, j.time, j.posicao === 'GOL', e.x1, e.z1, e.r1, e.atu); }
            a.fim(P.bolaAtu.p, P.bolaAtu.q);
          }
          ms.push((performance.now() - t0) / n);
        }
        ms.sort((x, y) => x - y);
        return ms[ms.length >> 1];
      },
      // (testes: não salva a escolha, ao contrário do ajuste da pausa)
      automatico(v) { if (v !== undefined) { P.replayAuto = !!v; P.hud.definirEstado({ replayAuto: P.replayAuto }); } return P.replayAuto; },
      get golPendente() { return P.diretor?.golPendente ? { ...P.diretor.golPendente } : null; },
      pular() { if (P.diretor?.ativo) P.fimReplay(true); },
      menu() { return P.iniciarReplay(P.diretor?.menu()); },
      gol(golaco) { return P.iniciarReplay(P.diretor?.reverGol(golaco)); },
      /**
       * Análise semiautomática (testes e prints): 'impedimento' = o último impedimento de novo (P1 + análise); 'legal' = a
       * checagem de posição legal mais apertada do anel, sem exigir chute nem gol (opc.limite: outro teto, m). false se não há.
       */
      saotDeTeste(tipo, opc) { return P.iniciarReplay(P.diretor?.saotDeTeste(tipo, opc)); },
      /** A margem (m) da posição legal mais apertada no anel agora (até `limite` m; testes e prints), ou null. */
      legalMaisApertada(limite) { return P.diretor ? P.diretor.legalMaisApertada(limite) : null; },
      /** Jogadores desenhados no último quadro do replay (a análise mostra só os do lance). */
      get desenhados() { return P.desenhadosReplay; },
      /**
       * O último quadro do replay desenhado (12/10, 1ª pessoa e treinador): os ids da lista do desenho, quem foi oculto (id,
       * bits de jogador3d OCULTA) e a bola (some perto da lente da 1ª pessoa).
       */
      get desenho() {
        const L = P.ultimaListaReplay, d = P.ultimoDesenhoReplay;
        return L ? { ids: L.map(it => it.id), ocultos: L.filter(it => it.ocultar).map(it => ({ id: it.id, ocultar: it.ocultar })), semBola: !!d?.semBola, bola: P.bola3d.mesh.visible } : null;
      },
      /** A câmera da 1ª pessoa / do treinador agora (o diretor: posição, alvo, campo de visão, parte), ou null. */
      get cameraExtra() { return P.diretor?.ativo ? P.diretor.cameraExtra() : null; },
      /** Os planos da análise desenhados agora (linha-impedimento.js estadoSaot) e o selo do terço de baixo. */
      get planos() { return P.linhaImped ? { ...P.linhaImped.estadoSaot, selo: P.hud.tercoTipo } : null; },
      /** "Reduzir movimento" na análise (true/false força; null segue o sistema). */
      reduzirMovimento(v) { if (P.diretor) P.diretor.reduzirMovimento = v; },
      /** O jogador `id` gravado no anel no passo `tick` ({x, z, time, goleiro} ou null): conferir a parede e o plano. */
      noAnel(tick, id) { const j = jogadorNoTick(P.anel, tick, id); return j ? { ...j } : null; },
      /** O passo `tick` do anel é um corte (o replay não interpola até ele nem um plano o atravessa)? null fora do anel. */
      corteNoAnel(tick) { const s = P.anel.slot(tick); return s < 0 ? null : !!P.anel.corte[s]; },
      /** Testes de layout: o selo no terço de baixo sem a análise (tipo ou null; o próximo quadro de replay o refaz). */
      selo(tipo) { P.hud.terco(tipo ? { tipo } : null); },
      /**
       * Testes (tools/lib/gol-roteirizado.mjs {marcarChute}): o chute que a física do teste deu conta para o autor do gol como
       * um chute de verdade (render/autor-gol.js: o autor, o tick do chute e o tipo), só no desenho — a simulação não muda.
       */
      chuteDeTeste(id, tipo = 'chute') { autorEventos(P.autorGol, [{ tipo, id }], P.mundo.tick, P.timeDe); },
      /**
       * Replays nas paradas (22/10; lances.js): ligado (o padrão da página E "Replays: Ligado"), o lance armado (cópia ou
       * null), a contagem por tempo, o último replay automático ({tick, tipo}), o histórico dos que tocaram ({tick, morta,
       * chave, classe, tipo, dur, cams}), o último lance classificado e forcar(lance): arma um lance de teste (toca no passo
       * antes da montagem da parada em andamento, com `morta` = o início dela).
       */
      paradas: {
        get ligado() { return P.replayParadaLigado(); },
        get armado() { return P.replayParada ? { ...P.replayParada, ids: [...P.replayParada.ids] } : null; },
        get contagem() { return P.lances ? [...P.lances.porTempo] : null; },
        get ultimoTick() { return P.lances ? P.lances.ultimoTick : null; },
        get ultimoTipo() { return P.lances ? P.lances.ultimoTipo : null; },
        get historico() { return P.histParadas.map(h => ({ ...h, cams: [...(h.cams ?? [])] })); },
        forcar(l) { P.replayParada = l ? { classe: 'A', ids: [], ateMax: null, morta: P.mundo.parada?.inicio ?? -1, ...l } : null; return !!P.replayParada; },
        /** O ponto (x, y, z) na câmera do replay agora, em coordenadas normalizadas ({x, y} em −1…1; atras = atrás dela), ou null. */
        ndc(x, y, z) { if (!P.diretor?.ativo) return null; P._proj.set(x, y, z).project(P.diretor.camera); return { x: P._proj.x, y: P._proj.y, atras: P._proj.z > 1 }; },
      },
    },
    /**
     * Comemoração do gol (testes e prints): estado da cena ({fase, t, duracao, autor, alvo, variante, corrida, curta, plano,
     * golTick, estado, colegas, reacao}), os atores (comemoracao.js infoAtores), a caixa do ator na tela (px CSS: a pose
     * desenhada), pular, ligar/desligar (sem salvar), a finalização do próximo gol e o custo (ms por tick).
     */
    comemoracao: {
      get ativa() { return !!P.cenaGol; },
      get estado() {
        const c = P.cenaGol;
        if (!c) return null;
        return {
          fase: P.faseCena(c), t: P.tempoCena(c), duracao: P.duracaoCena(c), k: c.k, estado: P.cenaEstado, rapida: P.cenaRapida,
          autor: c.plano.autorId, alvo: { ...c.alvo }, variante: c.variante, corrida: c.corrida, curta: c.curta, time: c.time,
          golTick: c.plano.golTick, colegas: [...c.plano.colegas], reacao: c.plano.reacaoId, contra: c.plano.contra,
          // o cartão do autor (item 31): {id, entra, sai (s da cena), fase, mostrado, foto} ou null (gol contra, sem autor, ?autorGol=0)
          cartao: P.cartaoAutor ? { id: P.cartaoAutor.id, entra: P.cartaoAutor.janela.entra, sai: P.cartaoAutor.janela.sai, fase: P.cartaoAutor.fase, mostrado: P.cartaoAutor.mostrado, foto: P.cartaoAutor.foto } : null,
          plano: P.cam?.cinema ?? (P.cam?.planoGol === 'fechado' ? 'rede' : null),
          kFinal: c.kFinal, kFimFinal: c.kFimFinal, kFimAbraco: c.kFimAbraco, kFim: c.kFim, kPulo: c.kPulo,
          // os cortes do gol (pedido de 12/10): pedidos no plano, o enquadramento da torcida (no tick do corte), os ticks do
          // corte da torcida (−1 = sem), do 1º corte para longe do autor e da reação, e o treinador da cena (infoTreinador)
          cortes: !!c.plano.cortes, torcidas: c.plano.torcidas ? c.plano.torcidas.map(q => q.nome) : null,
          torcida: c.torcida ? c.torcida.nome : null, kTorcida: c.kTorcida, kCorte: c.kCorte, kReacao: c.kReacao,
          treinador: P.infoTreinador(c), camTreinador: c.camTr ? { de: [...c.camTr.de] } : null,
        };
      },
      atores() { return P.cenaGol ? P.infoAtores(P.cenaGol) : null; },
      /** Os treinadores desenhados no último quadro da cena: [{id, time, daCena (a cópia do plano do treinador), x, z}]. */
      get tecnicosDesenhados() { const o = []; for (let i = 0; i < P.tecDesenhados.length; i += 5) o.push({ id: P.tecDesenhados[i], time: P.tecDesenhados[i + 1], daCena: !!P.tecDesenhados[i + 2], x: P.tecDesenhados[i + 3], z: P.tecDesenhados[i + 4] }); return o; },
      /** O plano de câmera do último quadro (comemoracao.js planoCamera) e a câmera de verdade (posição e fov do three). */
      get camera() { return P.cenaGol ? { nome: P.planoCam.nome, fase: P.planoCam.fase, torcida: P.planoCam.torcida, de: [...P.planoCam.de], para: [...P.planoCam.para], fov: P.planoCam.fov, posicao: P.cam ? { x: P.cam.camera.position.x, y: P.cam.camera.position.y, z: P.cam.camera.position.z } : null, fovReal: P.cam ? P.cam.camera.fov : null } : null; },
      /** O cartão do autor na tela (hud.js autorGolEstado: visível, saindo, foto, número, nome, caixas, letras). */
      get cartaoTela() { return P.hud.autorGolEstado; },
      /** Caixa (px CSS) da pose DESENHADA de um ator (o autor, por padrão): {x0, y0, x1, y1, altura, dentro, atras}. */
      naTela(id) {
        if (!P.cenaGol || !P.cam) return null;
        // (o treinador da cena: o id dele, 210 | 211, no plano dele)
        const a = P.cenaGol.tr && id === P.cenaGol.tr.id ? P.cenaGol.tr : P.cenaGol.atores.find(q => q.id === (id ?? P.cenaGol.plano.autorId));
        if (!a || !a.des) return null;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, atras = false;
        for (let i = 0; i < NJ; i++) {
          P._proj.set(a.des[i * 3], a.des[i * 3 + 1], a.des[i * 3 + 2]).project(P.cam.camera);
          if (P._proj.z > 1) atras = true;
          const x = (P._proj.x + 1) / 2 * window.innerWidth, y = (1 - P._proj.y) / 2 * window.innerHeight;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        const W = window.innerWidth, H = window.innerHeight, fw = 0.15 * (x1 - x0), fh = 0.15 * (y1 - y0);
        const dentro = !atras && x0 >= -fw && x1 <= W + fw && y0 >= -fh && y1 <= H + fh;
        return { x0, y0, x1, y1, altura: y1 - y0, dentro, atras };
      },
      pular() { P.pularComemoracao(); },
      ligada(v) { if (v !== undefined) P.comemoracaoLigada = !!v; return P.comemoracaoLigada; },
      forcarFinal(v) { P.forcarFinal = v ?? null; },
      get custo() { return { msPorTick: P.custoCena.ms / Math.max(1, P.custoCena.n), ticks: P.custoCena.n }; },
      zerarCusto() { P.custoCena.n = 0; P.custoCena.ms = 0; },
    },
    /**
     * Cena de substituição (testes e prints): {ativo, estado ({plano, tempo, total, k, pares, planos, camera}), atores(),
     * camera (o plano de cinema do quadro), naTela(id) (caixa px da pose desenhada; padrão: o ator principal do plano),
     * placa ({estado, naTela()}), pular(), ligada(v) (sem salvar), custo, zerarCusto(), fila, faixa()}.
     */
    cenaSubst: {
      get ativo() { return !!P.cenaSub; },
      get estado() {
        const c = P.cenaSub;
        if (!c) return null;
        const t = P.tempoCenaSubst(c), ip = P.planoEm(c, t);
        return {
          plano: c.plano.planos[ip]?.nome ?? 'fim', tempo: t, total: P.duracaoCenaSubst(c), k: c.k, tick: c.plano.tick,
          pares: c.plano.pares.map(p => ({ time: p.time, sai: p.sai, entra: p.entra, goleiro: p.goleiro, saida: { ...p.saida }, vaga: { ...p.vaga }, numSai: p.numSai, numEntra: p.numEntra })),
          planos: c.plano.planos.map(p => ({ ...p })), camera: P.cam?.cinema ?? null,
        };
      },
      atores() { return P.cenaSub ? P.infoAtoresSubst(P.cenaSub) : null; },
      get camera() { return { nome: P.planoCamSub.nome, de: [...P.planoCamSub.de], para: [...P.planoCamSub.para], fov: P.planoCamSub.fov, posicao: P.cam ? { x: P.cam.camera.position.x, y: P.cam.camera.position.y, z: P.cam.camera.position.z } : null, fovReal: P.cam ? P.cam.camera.fov : null }; },
      /** Caixa (px CSS) da pose DESENHADA de um ator (padrão: o principal do plano): {x0, y0, x1, y1, altura, dentro, atras}. */
      naTela(id) {
        const c = P.cenaSub;
        if (!c || !P.cam) return null;
        let a = null;
        if (id != null) a = c.atores.find(q => q.id === id);
        else { const pl = c.plano.planos[P.planoEm(c, P.tempoCenaSubst(c))]; a = !pl || pl.nome === 'entra' ? c.entra[0] : c.sai.find(q => q.par === pl.par); }
        if (!a || !a.des) return null;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, atras = false;
        for (let i = 0; i < NJ; i++) {
          P._proj.set(a.des[i * 3], a.des[i * 3 + 1], a.des[i * 3 + 2]).project(P.cam.camera);
          if (P._proj.z > 1) atras = true;
          const x = (P._proj.x + 1) / 2 * window.innerWidth, y = (1 - P._proj.y) / 2 * window.innerHeight;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        const W = window.innerWidth, H = window.innerHeight;
        return { id: a.id, x0, y0, x1, y1, altura: y1 - y0, dentro: !atras && x0 >= 0 && x1 <= W && y0 >= 0 && y1 <= H, atras };
      },
      placa: {
        get estado() { return P.placaSub ? { ...P.placaSub.estado } : null; },
        /** Caixa (px CSS) da placa na tela: {x0, y0, x1, y1, largura, altura, atras}. */
        naTela() {
          if (!P.placaSub || !P.placaSub.estado.visivel || !P.cam) return null;
          const m = P.placaSub.mesh;
          m.updateMatrixWorld();
          const P = 0.29, Q = 0.19;
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, atras = false;
          for (const [u, v] of [[-P, -Q], [P, -Q], [P, Q], [-P, Q]]) {
            P._proj.set(u, v, 0).applyMatrix4(m.matrixWorld).project(P.cam.camera);
            if (P._proj.z > 1) atras = true;
            const x = (P._proj.x + 1) / 2 * window.innerWidth, y = (1 - P._proj.y) / 2 * window.innerHeight;
            x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
          }
          return { x0, y0, x1, y1, largura: x1 - x0, altura: y1 - y0, atras };
        },
      },
      pular() { P.pularSubst(); },
      // (testes: não salva a escolha, ao contrário da opção da pausa)
      ligada(v) { if (v !== undefined) { P.substLigada = !!v; P.marcarSubst(); } return P.substLigada; },
      get custo() { return { msPorTick: P.custoSub.ms / Math.max(1, P.custoSub.n), ticks: P.custoSub.n }; },
      zerarCusto() { P.custoSub.n = 0; P.custoSub.ms = 0; },
      get fila() { return P.filaCenas.map(it => (typeof it === 'function' ? 'faixa' : it.tipo)); },
      faixa() { return P.hud.faixaSubstEstado(P.ultimoAgora); },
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
      get carregado() { return !!P.MOD_CEN; },
      get ligado() { return P.cenasLigadas(); },
      ligar(b) { P.cenasPref = b == null ? (typeof P.prefs.cenas === 'boolean' ? P.prefs.cenas : null) : !!b; P.marcarCenas(); return P.cenasLigadas(); },
      get ativo() { return !!P.cenaCartao || !!P.cenaFim; },
      get tipo() { return P.cenaCartao ? 'cartao' : P.cenaFim ? P.cenaFim.tipo : null; },
      get fila() { return P.filaCenas.map(it => (typeof it === 'function' ? 'faixa' : it.tipo)); },
      get estado() {
        const F = P.cenaFim;
        if (F) {
          const c = F.c, P = c.plano, M = P.MOD_CEN.cf;
          const o = {
            tipo: F.tipo, fase: M.faseFim(c), plano: P.planoCamFim?.nome ?? null, tempo: M.tempoCenaFim(c), duracao: M.duracaoCenaFim(c), k: c.k,
            tick: P.tick, planos: P.planos.map(p => ({ ...p })), geral: F.geral, rapido: F.rapido, emLances: c.emLances,
            lances: [...F.lances], iLance: F.iLance, tocando: F.tocando, tLances: P.tLances, tarjaDe: P.tarja ? { ...P.tarja } : null,
            placarCena: { ...P.placar }, vencedor: P.vencedor, bolaVisivel: c.bolaVisivel, vazio: !!c.vazio, camera: P.cam?.cinema ?? null,
            tarjaPlacar: M.tarjaPlacarVisivel(c), atoresAtivos: c.atores.filter(a => a.ativo).length,
          };
          // o pós-jogo: o resultado, a versão curta, se segura o laço, o melhor em campo (o do plano e a tarja), o par da troca
          // de camisa (os ids e o kit misto desenhado de cada um), o aperto dos treinadores, a faixa final e os melhores momentos
          if (F.tipo === 'fim') {
            const kt = id => { const a = c.porId.get(id); return a ? P.kitTrocaDe(F, a) : null; };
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
        const C = P.cenaCartao;
        if (!C) return null;
        const c = C.c, P = c.plano, M = P.MOD_CEN.cc;
        return {
          tipo: 'cartao', fase: M.faseCartao(c), plano: P.planoCamCartao?.nome ?? null, tempo: M.tempoCenaCartao(c), duracao: M.duracaoCenaCartao(c), k: c.k,
          tick: P.tick, id: P.id, time: P.time, cor: P.cor, segundo: P.segundo, variante: P.variante, apoio: P.apoio, motivo: P.motivo,
          planos: P.planos.map(p => ({ ...p })), tempos: { ...P.tempos }, camera: P.cam?.cinema ?? null,
          tarja: P.telaCenas ? P.telaCenas.estado().visivel : false,
        };
      },
      atores() { return P.cenaCartao ? P.MOD_CEN.cc.infoAtoresCartao(P.cenaCartao.c) : P.cenaFim ? P.MOD_CEN.cf.infoAtoresFim(P.cenaFim.c) : null; },
      /**
       * Pula a cena: o cartão acaba; o intervalo vai à saída do 2º tempo (o geral e os passos correndo atrás da cortina); o
       * pós-jogo vai ao plano geral com a faixa final.
       */
      pular() { if (P.cenaFim) P.pularFim(); else P.pularCartao(); },
      /**
       * O próximo bloco (o toque/Enter): no intervalo campo → lances → estatísticas → geral → saída; no pós-jogo os planos de
       * campo → melhor → placar → estatísticas → geral (a faixa final).
       */
      proximo() { if (P.cenaFim) P.proximoBlocoFim(); },
      /**
       * PÓS-JOGO (testes; PLANO-CENAS.md §5.6): leva a partida de agora até `antes` passos (padrão 30) do apito final pelos
       * passos da demo SEM abrir cena nenhuma no caminho (como rodarPassos), com o placar forçado se `placar` vier ([casa,
       * fora]: escrito no MUNDO — só testes; a súmula não ganha os gols). Depois, quadros (relogio.avancar) até a cena começar
       * (a cena só abre pelo laço da página). Devolve {tick, fim (o tick previsto do apito, sem um gol no caminho), placar} ou
       * null fora da partida. Os três desfechos: placar [2, 1] (vitória da casa), [0, 1] (derrota) e [1, 1] (empate).
       */
      fimDeTeste(o = {}) {
        const m = P.mundo, p = m.partida;
        if (!p || P.mundo.disputa || P.mundo.livre) return null;
        const antes = o.antes ?? 30;
        const um = () => { P.emRodarPassos = true; try { P.rodarPasso(P.entradaDemoDoMundo(P.mundo) ?? { x: 0, z: 0, botoes: 0 }, null); } finally { P.emRodarPassos = false; } };
        for (let n = 0; n < 500000 && p.estado !== 'fim' && !(p.tempo === 2 && p.acrescimo != null); n++) um();
        if (p.estado === 'fim') return { tick: m.tick, fim: m.tick, placar: [m.placar[0], m.placar[1]] };
        const fim = () => p.tick0Tempo + p.ticksPorTempo + Math.round(p.acrescimo * p.ticksPorTempo / 45);
        for (let n = 0; n < 500000 && p.estado !== 'fim' && m.tick < fim() - antes; n++) um();
        if (Array.isArray(o.placar)) { m.placar[0] = o.placar[0] | 0; m.placar[1] = o.placar[1] | 0; P.hud.placar(m.placar[0], m.placar[1]); }
        return { tick: m.tick, fim: fim(), placar: [m.placar[0], m.placar[1]] };
      },
      /** "Melhores momentos" da faixa final do pós-jogo (o mesmo do botão); false se não deu (sem faixa, sem lances). */
      melhoresMomentos() { return P.iniciarMelhores(); },
      /**
       * As cenas do pós-jogo desta página: {tick, inicio, geral ({tick, quando} | null), pulou, planos, curto, melhor, troca,
       * segura, mm ({lances, vistos, pulou, fim} | null)}.
       */
      get historicoPosJogo() { return P.histPos.map(h => structuredClone(h)); },
      /** A faixa final agora: {visivel, titulo, placar, botoes: [{texto, cmd, visivel}]}. */
      get faixaFinal() {
        const fx = document.getElementById('faixa');
        if (!fx) return null;
        const b = id => { const e = document.getElementById(id); return e ? { texto: e.textContent.trim(), cmd: e.dataset.cmd, visivel: !e.hidden && !fx.hidden && getComputedStyle(fx).display !== 'none' } : null; };
        return { visivel: !fx.hidden && getComputedStyle(fx).display !== 'none', titulo: document.getElementById('faixa-titulo')?.textContent ?? '',
          placar: document.getElementById('faixa-placar')?.textContent ?? '', botoes: [b('faixa-botao'), b('faixa-botao2')] };
      },
      get custoPosJogo() { return { msPorTick: P.custoFim.ms / Math.max(1, P.custoFim.n), ticks: P.custoFim.n }; },
      /**
       * As tarjas e o painel agora (cenas-tela.js estado + as caixas px CSS de cada peça: tarja, placar, estatisticas), com o
       * placar e o "Pular" e o botão da pausa da camada (as caixas, para nada encostar).
       */
      get tarjas() {
        if (!P.telaCenas) return null;
        const cx = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : null; };
        return { ...P.telaCenas.estado(), caixas: { ...P.telaCenas.caixas(), placarHud: cx('[data-caixa="placar"]'), pular: cx('#cena-pular'), menu: cx('#cena-menu') } };
      },
      /** As cenas do intervalo desta página ({tick, lances, inicio, geral: {tick, quando}, fim: {tick, quando, rapido}, pulou}). */
      get historicoIntervalo() { return P.histFim.map(h => ({ ...h, lances: [...h.lances] })); },
      get custoIntervalo() { return { msPorTick: P.custoFim.ms / Math.max(1, P.custoFim.n), ticks: P.custoFim.n }; },
      /** A tarja do placar do online (nos 3 s da faixa) ou null. */
      get tarjaOnline() { return P.tarjaOnline ? structuredClone(P.tarjaOnline) : null; },
      /** A súmula da partida agora (escanteios, faltas e porTempo inclusive; sem o autor-gol interno). */
      sumula() { return P.sumula ? structuredClone({ ...P.sumula, autor: undefined }) : null; },
      forcarVariante(cor, v) { if (cor === 'amarelo' || cor === 'vermelho') P.forcarVariante[cor] = v ?? null; },
      cartaoDeTeste(o = {}) {
        if (!P.MOD_CEN || !P.mundo.partida || P.cenaCartao) return false;
        const j = (o.id != null ? P.mundo.jogadores.find(q => q.id === o.id) : null) ?? P.mundo.jogadores.find(q => q.time !== P.TIME_HUMANO && q.posicao !== 'GOL');
        if (!j) return false;
        const seg = !!o.segundo;
        const cartao = { id: j.id, time: j.time, cor: seg || o.cor === 'vermelho' ? 'vermelho' : 'amarelo', segundo: seg, motivo: 'teste', outros: [] };
        P.cartaoComCena = { id: j.id, tick: P.mundo.tick };
        return P.iniciarCartao({ tipo: 'cartao', cartao, tickEvento: P.mundo.tick });
      },
      get cartao3d() { return P.cartao3d && P.cartao3d.visivel ? { visivel: true, cor: P.cartao3d.cor, x: P.cartao3d.mesh.position.x, y: P.cartao3d.mesh.position.y, z: P.cartao3d.mesh.position.z } : null; },
      get maoArbitro() {
        if (!P.cenaCartao || !P.jog3d) return null;
        const o = P.jog3d.poseDesenhada(P.cenaCartao.c.arbitro.id, new Float32Array(NJX * 3));
        if (!o) return null;
        const i = JUNTA.maoD * 3;
        return { x: o[i], y: o[i + 1], z: o[i + 2] };
      },
      naTela(id) {
        if ((!P.cenaCartao && !P.cenaFim) || !P.cam) return null;
        const W = window.innerWidth, H = window.innerHeight;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, atras = false;
        const ponto = (x, y, z) => {
          P._proj.set(x, y, z).project(P.cam.camera);
          if (P._proj.z > 1) atras = true;
          const px = (P._proj.x + 1) / 2 * W, py = (1 - P._proj.y) / 2 * H;
          x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
        };
        if (id === 'cartao') {
          if (!P.cartao3d || !P.cartao3d.visivel) return null;
          const m = P.cartao3d.mesh;
          m.updateMatrixWorld();
          const v = new THREE.Vector3();
          for (const [u, w] of [[-0.055, -0.08], [0.055, -0.08], [0.055, 0.08], [-0.055, 0.08]]) { v.set(u, w, 0).applyMatrix4(m.matrixWorld); ponto(v.x, v.y, v.z); }
        } else {
          const c = P.cenaCartao ? P.cenaCartao.c : P.cenaFim.c, a = c.atores.find(q => q.id === (id ?? (P.cenaCartao ? c.plano.id : c.arbitro.id)));
          if (!a || !a.des) return null;
          for (let i = 0; i < NJ; i++) ponto(a.des[i * 3], a.des[i * 3 + 1], a.des[i * 3 + 2]);
        }
        return { x0, y0, x1, y1, altura: y1 - y0, largura: x1 - x0, dentro: !atras && x0 >= 0 && x1 <= W && y0 >= 0 && y1 <= H, atras };
      },
      get tarja() { return P.telaCenas ? { ...P.telaCenas.estado(), caixa: P.telaCenas.caixa() } : null; },
      get cartaoGolPendente() { return P.cartaoGolPendente ? { id: P.cartaoGolPendente.cartao.id, cor: P.cartaoGolPendente.cartao.cor, desde: P.cartaoGolPendente.desde } : null; },
      get cartaoComCena() { return P.cartaoComCena ? { ...P.cartaoComCena } : null; },
      get relogioEstadio() { return { ...P.relEst }; },
      get vao() { return P.vaoCenas ? P.vaoCenas.info : null; },
      get expulsoPendente() { return P.expulsoPendente; },
      get custo() { return { msPorTick: P.custoCartao.ms / Math.max(1, P.custoCartao.n), ticks: P.custoCartao.n }; },
      zerarCusto() { P.custoCartao.n = 0; P.custoCartao.ms = 0; },
      /**
       * O guardador de lances (PR 3; render/lances-guarda.js): lances (os guardados, na ordem em que entraram: {k, tipo, classe,
       * peso, chave, fim, de, ate, lado, time, ids, x, z, tempo, quadros, batidas, segundos}), guarda ({bytes, mini, saturou} |
       * null: ainda não alocado), historicoGuarda ({tick, tipo, classe, chave, fim, k (−1: ficou de fora), ms, tarde}),
       * pendentes ({gol, parada}), tocarLance(k) (testes: tocarLanceGuardado — o lance k pelo diretor, com a fonte = o mini-anel
       * e o aoFim; a fila não anda; false se não deu), fimLance (o último aoFim: {k, pulou, tick, ms (descomprimir e começar)} |
       * null) e escolherLances(o).
       */
      get lances() { return lancesGuardados(); },
      get guarda() { return P.guarda ? { bytes: P.guarda.bytes, mini: P.miniLance ? P.miniLance.bytes : 0, saturou: P.guarda.saturou } : null; },
      get historicoGuarda() { return P.histGuarda.map(h => ({ ...h })); },
      get pendentes() { return { gol: !!P.golGuardar, parada: P.lanceGuardar ? P.lanceGuardar.tipo : null }; },
      tocarLance(k) {
        const t0 = P.agoraMs();
        let ms = 0;
        P.fimLanceTeste = null;
        const ok = P.tocarLanceGuardado(k, pulou => { P.fimLanceTeste = { k, pulou, tick: P.mundo.tick, ms }; });
        ms = P.agoraMs() - t0;
        return ok;
      },
      /** Os k escolhidos para uma cena (lances-guarda.js escolherLances: o = {tempo, max, maxSegundos, cronologica}). */
      escolherLances(o) { return P.guarda ? P.MOD_CEN.lg.escolherLances(P.guarda, o, []) : []; },
      get fimLance() { return P.fimLanceTeste ? { ...P.fimLanceTeste } : null; },
    },
    /**
     * Substituição de teste: põe a edição na fila (pares = [{sai, entra, time?}]; padrão 9 → 22 do time 0) e, com `parada`
     * ('lateral' | 'escanteio' | 'tiroDeMeta'; null = nenhuma: a próxima parada de verdade), força a parada como
     * bolaParadaDeTeste. As trocas passam pelo aplicarPendentes de verdade (≈ 1 s depois da bola fora).
     */
    substituicaoDeTeste(opc = {}) {
      const m = P.mundo;
      if (!m.partida || !m.times) return null;
      const pares = opc.pares ?? [{ sai: 9, entra: 22 }];
      const eds = [];
      for (const t of [0, 1]) {
        const ps = pares.filter(p => (p.time ?? opc.time ?? P.TIME_HUMANO) === t);
        if (!ps.length) continue;
        const s = m.times[t], vagas = { ...s.vagas };
        for (const p of ps) { const v = Object.keys(vagas).find(k => vagas[k] === p.sai); if (v) vagas[v] = p.entra; }
        eds.push({ tipo: 'editarTime', time: t, base: s.versao, formacao: s.formacao, vagas, substituicoes: ps.map(p => ({ sai: p.sai, entra: p.entra })), tatica: { ...s.tatica } });
      }
      if (!eds.length) return null;
      P.edicaoNaFila = eds[0];
      for (const e of eds.slice(1)) P.filaAcoes.push(e);
      const parada = opc.parada === undefined ? 'lateral' : opc.parada;
      const bp = parada ? P.api.bolaParadaDeTeste(parada) : null;
      return { edicoes: eds.length, parada: bp };
    },
    estadio: {
      get torcida() {
        if (!P.torcida) return null;
        return {
          n: P.torcida.n, qualidade: P.torcida.qualidade, animada: P.torcida.animada, visivel: !!P.torcida.mesh?.visible && !!P.torcida.mesh?.parent,
          // cada malha (grupo) neste quadro e a arquibancada do lado de cá (fora do desenho com a câmera dentro dela)
          grupos: (P.torcida.mesh?.children ?? []).map(m => ({ nome: m.name, visivel: m.visible, n: m.userData.k ?? m.geometry.instanceCount })),
          ladoDeCa: P.campo?.ladoDeCa ? P.campo.ladoDeCa.visible : null,
        };
      },
      /**
       * As cadeiras 3D de perto neste quadro (item 69): {carregado, blocos, instancias, teto, mascara, torcedores: {carregado,
       * torcedores, blocos, triangulos, lods} — o torcedor 3D (PR 2) — e quantos saíram do quadro (ocultos), orcamento: {alvo,
       * resto, orcamento, gasto: {total, cadeiras, torcedores}, corte, esperando, novo, medido} — o orçamento de triângulos do
       * quadro (render/cadeiras-dados.js criarOrcamento3D)}.
       */
      get cadeiras() { if (!P.campo) return null; const c = P.campo.cadeiras; if (c.torcedores) c.torcedores.ocultos = P.torcida?.nOcultos ?? 0; return c; },
      /** O torcedor 3D (testes: as malhas, o modelo e a VAT de render/torcedor3d.js) e a torcida (os dados do quadro). */
      get torcedor3d() { return P.campo?.torcedor3d ?? null; },
      get torcidaObj() { return P.torcida ?? null; },
      /**
       * Os fotógrafos atrás do gol (item 48; render/fotografos.js, sob demanda): null até chegarem; {info (n, perto, longe, fora,
       * triangulos, flashes, brilhos, ms, desenhados, niveis), lista, estado (a mira, a câmera erguida e o flash de cada um),
       * vertices (os da malha agora), malha, brilho, obj}.
       */
      get fotografos() { return P.fotografos ? { info: P.fotografos.info, lista: P.fotografos.lista, estado: P.fotografos.estado, vertices: P.fotografos.vertices, malha: P.fotografos.malha, brilho: P.fotografos.brilho, obj: P.fotografos } : null; },
      /**
       * O IMPOSTOR octaédrico da torcida (item 69, PR 3: render/impostor.js): {pronto, assando, falhou, ms, spec, blocos,
       * torcedores, mapeados} do impostor, a parte da torcida {ligado, falhou, torcedores, grupos, perto} e o objeto (testes).
       */
      get impostor() {
        if (!P.campo || !P.torcida) return null;
        const t = P.torcida.impostor;
        return { ...(P.campo.cadeiras.impostor ?? { pronto: false }), torcida: { ligado: t.ligado, falhou: t.falhou, torcedores: t.torcedores, grupos: t.grupos, perto: t.perto, precarga: t.precarga } };
      },
      get impostorObj() { return P.campo?.impostorObj ?? null; },
      /** As malhas das arquibancadas neste quadro: nome, visível, triângulos, em escada (item 69). */
      get arquibancadas() { return P.campo ? P.campo.arquibancadas : null; },
      /** Mostra/esconde as cadeiras 3D de perto (conferência nos testes: o mesmo quadro com e sem elas). */
      mostrarCadeiras(v) { P.campo?.mostrarCadeiras(v); },
      get rede() {
        const t = P.tempoEstadio();
        return { batidas: P.ondas.total, ativa: redeAtiva(P.ondas, t), tempo: t, impactos: P.ondas.imp.filter(i => i.ativo).map(i => ({ ...i })) };
      },
      /** Deslocamento (m, para fora do gol) do ponto do pano agora (com a fixação da armação). */
      deslocamentoRede(plano, x, y, z) { return deslocamento(P.ondas, plano, x, y, z, P.tempoEstadio()) * fixoRede(plano, x, y, z); },
      get emocao() { return { agito: P.emocao.agito, torcida: P.emocao.torcida.map(g => ({ ...g })), contagem: { ...P.emocao.contagem } }; },
      get som() { return P.som ? { ...P.som.info, tocados: P.som.tocados } : null; },
      /** Quantas vezes cada som foi pedido (tocado ou não: sem o 1º gesto o áudio não toca), na ordem do jogo. */
      get sonsPedidos() { return { ...P.sonsPedidos }; },
      /** Testes e prints: acende sinalizadores / abre o bandeirão / começa a ola agora ({sinalizadores, cor, bandeirao, ola}). */
      forcarFesta(o) { forcarFesta(P.emocao.festa, o); },
      /** Mostra/esconde a festa (faixas, bandeiras, bandeirões, sinalizadores) — conferência de pixels. */
      mostrarFesta(v) { P.torcida?.mostrarFesta(v); },
      /** Overdraw da fumaça dos sinalizadores nesta câmera (telas cheias; sinalizadores.js medirOverdraw). */
      overdrawFumaca() { return P.torcida ? P.torcida.sinalizadores.medirOverdraw(P.cena3d.renderer, P.cam.camera) : null; },
      /** Os bancos de reservas neste quadro (vão na malha do lado de cá: fora do desenho com a câmera de TV dentro dela). */
      get bancosVisiveis() { return P.campo?.ladoDeCa ? P.campo.ladoDeCa.visible : null; },
      /** Faixas, bandeiras e sinalizadores agora: visíveis, vértices desenhados, instâncias, abertura do bandeirão. */
      get festaVisual() { return P.torcida ? { bandeiras: P.torcida.bandeiras.mesh.visible, vertices: P.torcida.bandeiras.mesh.geometry.drawRange.count, sinalizadores: P.torcida.sinalizadores.mesh.visible && P.torcida.sinalizadores.quantas > 0, instancias: P.torcida.sinalizadores.quantas, abre: P.torcida.bandeiras.uniforms.uAbre.value.x, lente: P.torcida.bandeiras.uniforms.uLente.value.toArray() } : null; },
      /** A agenda da festa (festa.js): canto, batucada, vaia, sinalizadores, bandeirão e ola. */
      get festa() { const f = P.emocao.festa; return { canto: { ...f.canto, cantados: [...f.canto.cantados] }, batucada: f.batucada, vaia: { ...f.vaia }, acesos: f.acesos, flares: f.flares.filter(s => s.ativo).map(s => ({ ...s })), bandeirao: { ...f.bandeirao }, ola: { ...f.ola }, t: f.t }; },
      /** Liga/desliga a onda da rede SÓ no desenho (testes: o mesmo instante com e sem a deformação). */
      redeOnda(v) { P.redeLigada = !!v; },
      /** Só a troca de qualidade da torcida (ms): quantos desenhar e a animação, sem remontar nada. */
      trocarTorcida(q) { const t0 = performance.now(); P.torcida.definirQualidade(q); const ms = performance.now() - t0; P.torcida.definirQualidade(P.qAtual); return ms; },
      /** Mostra/esconde a torcida (conferência de pixels nos testes). */
      mostrarTorcida(v) { if (P.torcida?.mesh) P.torcida.mesh.visible = !!v; },
      /** Os 2 treinadores agora (tecnicos.js infoTecnicos: posição, estado, gesto) e o custo do passo deles; null sem eles. */
      get tecnicos() { return P.tecnicos ? { lista: infoTecnicos(P.tecnicos), msPorPasso: P.custoTec.ms / Math.max(1, P.custoTec.n), passos: P.custoTec.n, k: P.tecnicos.k } : null; },
      /** Mostra/esconde os treinadores SÓ no desenho (conferência de pixels nos testes; o passo deles continua). */
      mostrarTecnicos(v) { P.tecVisiveis = !!v; },
      /** Triângulos de um boneco do manequim (cápsulas, cabeça, cabelo e mancha): o teto do custo dos treinadores. */
      get triangulosBoneco() { return P.jog3d ? P.jog3d.triangulosPorBoneco : null; },
      get corpo() { return P.jog3d ? P.jog3d.humano : null; },
      /** O cabelo do corpo humano: lista() = o penteado de cada desenhado; forcar({id: {estilo, cor}}) (testes e folhas);
       *  pose(id) = a pose DESENHADA (com a postura do corpo humano: a cabeça onde ela aparece); ocultar({id: bits de OCULTA}). */
      cabelos: { lista: () => P.jog3d?.cabelosDaLista?.() ?? null, forcar: m => P.jog3d?.forcarCabelos?.(m),
        pose: id => P.jog3d?.poseDesenhada?.(id, new Float32Array(NJX * 3)) ?? null, ocultar: m => P.jog3d?.forcarOculta?.(m), OCULTA },
      /** O rosto vivo (render/humano3d.js vivo, vivoDe, forcarVivo). */
      vivo: { estado: () => P.jog3d?.humano?.vivo ?? null, de: id => P.jog3d?.vivoDe?.(id) ?? null, forcar: m => P.jog3d?.forcarVivo?.(m) },
      /** O físico de cada jogador (render/fisico.js): de(id) = {altura, imc, s, w, origem}; pose(id) = a pose no corpo dele (os dois
       *  corpos; sem a postura do corpo humano); forcar({id: {altura, imc}}) (testes e folhas; null volta ao look/sorteio). */
      fisico: { ligado: () => !!P.MOD_FIS, de: id => P.jog3d?.fisicoDe?.(id) ?? null, pose: id => P.jog3d?.poseFisico?.(id, new Float32Array(NJX * 3)) ?? null,
        forcar: m => P.jog3d?.forcarFisico?.(m) },
      /** As cores do manequim de um jogador desenhado no último quadro (render/jogador3d.js coresDe; o kit misto da troca). */
      coresJogador(id) { return P.jog3d?.coresDe ? P.jog3d.coresDe(id) : null; },
      get bolaDesenhada() { return { ...P._bpDes }; },
      get efeitoCamera() { return P.cam ? P.cam.efeitoAtivo : false; },
      /** 'fechado' (câmera do gol da partida), 'leve' (treino) ou null; e o plano geral (intervalo/fim). */
      get planoCamera() { return P.cam ? (P.cam.cinema ? 'comemoracao' : (P.cam.planoGol ?? (P.cam.geral ? 'geral' : 'jogo'))) : null; },
      /** O último autor de gol de verdade (autor-gol.js) e o que o "GOL!" mostrou. */
      get autorGol() { return P.autorGol.gol.ativo ? { ...P.autorGol.gol } : null; },
      /** O último toque de verdade (pelos eventos; o autor de um gol que saísse agora). */
      get ultimoToque() { return P.autorGol.ultimo.ativo ? { ...P.autorGol.ultimo } : null; },
      baixarSons() { return P.som ? P.som.baixar() : null; },
      /** Envelope de uma gravação decodificada (som.js analisar): o grito do gol sai na hora? */
      analisarSom(nome) { return P.som ? P.som.analisar(nome) : null; },
    },
    definirSom(v) { P.comando('som', v ? 'ligado' : 'desligado'); },
    definirVolume(v) { P.comando('volume', v); },
    /**
     * Ponto do mundo → pixel CSS na tela (testes: "direita no analógico = direita na tela"). `atras`: o ponto está atrás da
     * câmera (ou além do plano de fundo) — a projeção dele cai espelhada DENTRO da tela, mas ele não está no quadro (a câmera
     * do gol de costas para a área técnica; tools/teste-tecnicos-tela.mjs V1/V8).
     */
    naTela(x, y, z) {
      const v = new THREE.Vector3(x, y, z).project(P.cam.camera);
      return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight, atras: v.z > 1 };
    },
  };
}
