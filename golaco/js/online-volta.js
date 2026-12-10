// Online 1×1 — a VOLTA depois de recarregar a página (item 44; contrato "Online 1×1", parte "A volta depois de recarregar"): o
// lado da página que VOLTA. Carregado por import dinâmico só no online (junto com online.js e online-pagina.js): fora do download
// inicial.
//
// ESTE aparelho volta a uma partida online em andamento (o main.js RETOMAR_ON: a página recarregada): o mundo nasce do pedido no
// tick 0, como no começo, sem a tela antes do jogo nem o pré-jogo; a tela de carregar fica por cima ("Voltando à partida…"); a
// página do online pede o log ao outro ('retomar') e, com ele, a sessão vira a da partida (online.js retomarSessao) e os passos
// são REFEITOS sem desenhar, em pedaços de FATIA_MS — como o "Simular o resto": o mundo, a súmula e o autor do gol (o
// c.passoRefeito do main.js), nada de pose, anel, torcida, som nem cenas —, com o hash conferido a cada 60 passos contra os do
// outro. No fim, as minhas entradas até n + D (neutras), os meus hashes e o 'retomado' ao outro, e o desenho volta do estado do
// mundo (c.aoTerminar: os replays e as cenas do que passou não existem).

/** Os passos refeitos andam em pedaços deste tamanho (ms), um por tarefa: entre eles o navegador desenha a tela de carregar. */
export const FATIA_MS = 40;

/**
 * c: {ON (online.js), PAG (online-pagina.js), pagina() (a página do online criada), hud, tm (com o Total Match), sairTM(extra),
 * passoRefeito(s) (um passo da partida pela sessão + o que a página guarda dele), aoTerminar() (o desenho do estado do mundo)}.
 * Devolve {iniciar(), quadro(agoraMs) (a cada quadro do laço com a volta), log(texto) (o log chegou), falhou(fase), ativo, estado,
 * feita}.
 */
export function criarVoltaPagina(c) {
  // fase: 'pedindo' | 'refazendo' | 'erro'
  let v = null, feita = null;
  const canal = typeof MessageChannel === 'function' ? new MessageChannel() : null;
  /** O próximo pedaço — um MessageChannel, não o requestAnimationFrame: com a aba escondida o rAF para. */
  function proxima(fn) {
    if (canal) { canal.port1.onmessage = () => fn(); canal.port2.postMessage(0); } else setTimeout(fn, 0);
  }
  const texto = (fase, p) => c.PAG.textoQuemVolta(fase, p, c.pagina()?.nomeOutro ?? 'o outro aparelho');
  function iniciar() {
    if (!c.pagina()) return;
    v = { fase: 'pedindo', alvo: 0, p: 0, desde: performance.now(), t0: null };
    c.hud.ocupado(texto('pedindo', 0));
  }
  function log(txt) {
    if (!v || v.fase !== 'pedindo') return;
    const pg = c.pagina(), s = pg.s, lg = c.ON.logDoTexto(txt);
    if (!lg || !c.ON.retomarSessao(s, lg)) { pg.falhaVolta('log-ruim'); falhou('log-ruim'); return; }
    v.fase = 'refazendo'; v.alvo = s.voltaAlvo; v.t0 = performance.now();
    proxima(fatia);
  }
  function fatia() {
    if (!v || v.fase !== 'refazendo') return;
    const pg = c.pagina(), s = pg.s, t0 = performance.now();
    while (performance.now() - t0 < FATIA_MS && !s.dessinc && c.ON.podePassar(s)) c.passoRefeito(s);
    v.p = v.alvo ? s.n / v.alvo : 1;
    pg.progressoVolta(performance.now(), v.p);
    c.hud.progresso(texto('refazendo', v.p));
    if (!s.dessinc && c.ON.podePassar(s)) proxima(fatia);
    else terminar();
  }
  function terminar() {
    const pg = c.pagina(), s = pg.s;
    c.ON.completarVolta(s);
    // os meus hashes desses marcos (o outro ainda guarda os dele: confere de lá também) e o aviso de que voltei
    for (const [n, h] of s.hashesLoc) pg.enviarControle({ tipo: 'hash', n, h });
    pg.voltaPronta();
    const agora = performance.now();
    feita = { refeitos: s.n, ms: Math.round(agora - (v.t0 ?? agora)), esperaMs: Math.round(agora - v.desde) };
    v = null;
    c.hud.livre();
    c.aoTerminar();
  }
  /** A volta não deu (o outro não respondeu, a partida acabou, o log com erro): o aviso e, no TM, a volta a ele. */
  function falhou(fase) {
    if (!v) return;
    v = { ...v, fase: 'erro', motivo: fase };
    c.hud.livre();
    c.pagina()?.mostrarAviso('volta-erro', texto(fase, 0), '',
      c.tm ? [{ texto: 'Voltar ao Total Match', primario: true, fn: () => c.sairTM({ motivo: 'volta', online: { volta: fase } }) }] : []);
  }
  /** Um quadro com a volta: o laço não anda (o main.js); a página do online pede o log (e desiste no prazo). */
  function quadro(agoraMs) {
    if (v && v.fase === 'pedindo') c.pagina().quadroVolta(agoraMs);
  }
  return {
    iniciar, quadro, log, falhou,
    get ativo() { return !!v; },
    get estado() { return v ? { fase: v.fase, alvo: v.alvo, p: v.p, motivo: v.motivo ?? null } : null; },
    get feita() { return feita; },
  };
}
