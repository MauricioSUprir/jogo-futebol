/* Teste de ponta a ponta das partidas em 3D (Total Match → GOLAÇO novo → Total Match).
   O site precisa estar montado como no GitHub Pages: o TM na raiz e o 3D em /golaco/. Ex.:
     mkdir -p /tmp/site && cp -r legacy-total-match/. /tmp/site/ && ln -sfn "$PWD/golaco" /tmp/site/golaco
     (cd /tmp/site && python3 -m http.server 8207)
     node legacy-total-match/ferramentas/testar-3d.mjs [http://localhost:8207] [pasta-dos-prints] [--publica]
   Passa por: Ultimate (Rivais), carreira de técnico (escalação, escudo e estádio do clube, resultado registrado) e Rumo ao
   Estrelato ("só o meu jogador": controle travado, nota/gols do 3D). A carreira e o Rumo ao Estrelato entram pelo "Jogar
   partida" da tela antes do jogo, abrem a pausa do 3D (cara do TM: Simular o resto, sem Reiniciar nem Modo de jogo), usam
   "Simular o resto" e "Voltar ao Total Match", e conferem que o placar do 3D é o que o TM registrou. Reprova com erro de
   página (no TM ou dentro do 3D) ou regra quebrada. --publica roda na edição pública (escudos gerados) em vez da pro.
   Item 124 (dono, 05/11: "essa tela pré jogo é no lugar daqueles dois botões de jogar 3d ou simular; quando clica em jogar,
   já entra essa tela, e é em todos os modos"): o "Jogar" do TM abre o quadro do 3D SEM a janela .tm3d-escolha e o 3D abre na
   tela antes do jogo (TM.tm3d.PARAMS = "&prepartida=1": com o webdriver a tela fica desligada sem o parâmetro); o "Simular
   partida" dela (2 toques) fecha o 3D com 'tm3d:sair' {motivo: 'simular'} e nenhum 'tm3d:fim', e o TM simula lance a lance o
   result de sempre (o placar de antes, sem em3d, sem o aviso "Partida simulada."); a migração única (o partidas3d antigo —
   perguntar, 3d, simular — vira a tela; a Config nova "Tela antes do jogo | Sempre simular" em partidasTela); "Sempre simular"
   pula o 3D; sem WebGL 2 simula com um aviso só; e, com uma página de ensaio no lugar do 3D (TM.tm3d.PASTA), um caso por modo
   (Partida rápida, Arena · Chefão, Batalha do Ultimate, Partida de Base com ≥ 11 — e < 11 no 2D —, Rumo ao Estrelato), o
   'tm3d:sair' {motivo: 'erro'} com o aviso de falha e o X "Voltar e simular" com a confirmação POR CIMA do quadro.
   Revisão do item 124: o "Simular partida" leva os titulares da tela e o TM simula com eles (A2: o Personalizar com 7 trocas na
   Partida rápida — o result simulado de novo, nenhum gol/cartão de quem foi para o banco sem entrar de volta, o elenco do TM.data
   intacto; no Ultimate os titulares do TM = os da tela); o "Abrindo o estádio 3D…" some quando a tela de carregar do 3D aparece
   (A7); o título vai ao 3D sem emoji (Chefão das Lendas; A3); o Rumo ao
   Estrelato com "Sempre simular", sem WebGL 2 (o aviso da sessão) e com a falha do 3D (A2); a confirmação do TM fora do 3D no
   meio da tela abaixo do PC (960×540; A8).
   Item 31 (a foto do autor na comemoração): na pro o pedido leva `foto` (as fotos reais do TM em endereço absoluto ou a importada
   em data:image) — a carreira com ≥ 9/11 titulares do meu clube com foto (o adversário depende do calendário: no Brasileirão,
   6–11), todas carregadas pelo 3D em ≤ 10 s (prontas = pedidas ≥ 12, 0 erros), o Ultimate com fotos, o "rae-me" sem foto e os
   outros com; na pública nenhum campo `foto` em pedido nenhum.
   Item 33 (o tempo de jogo e a dificuldade): o pedido leva partida.minutosPorTempo (a Config "Duração em 3D") e partida.dificuldade
   (a Config "Dificuldade"; nas Batalhas, a delas com ajustesFixos) e o 3D joga com eles (ticksPorTempo, mundo.dificuldade); o
   resultado volta com os dois; a pausa do 3D diz "Partida e cenas". O Ultimate com o padrão (4 min, Normal) e a carreira e o
   Rumo ao Estrelato com 6 min e Difícil.
   Item 106 (a tela cedo: a tela antes do jogo à vista enquanto o 3D monta), com o golaco de verdade na Partida rápida: o recado
   tm3d:tela antes do tm3d:pronto e a tela pintada (um quadro inteiro) antes de a cena 3D nascer — a ordem, não quanto o 3D demora
   (revisão do item 106: o "≥ 1 s antes" media a lentidão do 3D); nele o aviso "Abrindo o estádio 3D…" e o X do TM saem; o "Simular partida" feito antes
   do tm3d:pronto fecha com tm3d:sair "simular" no próprio toque, sem tm3d:pronto nem tm3d:fim (a carga do 3D para), o quadro some
   da vista ≤ 0,5 s depois de o tm3d:sair chegar ao TM (o remove() do quadro, o desmonte do WebGL, depois; o 3D divide o fio com o TM
   e, sob carga, a mensagem pode esperar as tarefas da carga dele — item 45, C15) e ≤ 1,5 s depois do toque (o total, um teto de
   guarda: a main sob carga 0,946 s; as correções do fechamento do item 45) e o TM simula o result de sempre.
   Modo Leilão (PR 4; seção 7): o Jogar do jogo contra um bot de um treino abre o GOLAÇO com o time do leilão — 11 SEM banco
   (o pedido 11 + 11 e o mundo 11 × 11) —, a duração e a dificuldade da sala travadas e os escudos desenhados; o "Simular o resto"
   grava o feito '3d' antes de o 2D mostrar o placar, sem pausa. A página de ensaio da seção 6 mora em ferramentas/lib/ensaio-3d.mjs.
   Notas escondidas do Modo Leilão (PR 6; seção 8): o treino com o Overall escondido leva partida.notasOcultas ao GOLAÇO e o 3D
   mostra a tela antes do jogo, o Editar time e a pausa sem nota (o pedido do treino à mostra, seção 7, sem o campo).
   O Rumo ao Estrelato no BANCO (item 38 da FILA do GOLAÇO; seção 9): "Você começa no banco" abre o 3D com controle {tmId, entraMin};
   a faixa e a pausa com o "Avançar até entrar"; ele entra na parada depois do minuto e o Estrelato conta os minutos desde a entrada.
   O Palpite ASSISTIDO (item 39; seção 10): o "Apostar e ver o jogo" abre o 3D com controle {assistir: true}; a tela com o "Assistir
   partida", sem Personalizar; ninguém é da pessoa no jogo; o placar do 3D é o que o Palpite paga.
   Itens 36 e 37 do GOLAÇO (seção 11): o mata-mata no mesmo jogo — o pedido com partida.mataMata nas Competições (jogo único, a ida,
   a volta pelo agregado) e na Intercontinental da carreira (direto aos pênaltis); o GOLAÇO de verdade com o empate forçado: o
   "Simular o resto" pela prorrogação e pelos pênaltis e o TM registrando o vencedor do 3D sem a prorrogação e os pênaltis dele.
   O Chromium headless não passa pelo proxy: o three.js (jsdelivr) vem do cache de golaco/tools/lib/navegador.mjs. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { abrir } = await import(path.join(AQUI, "../../golaco/tools/lib/navegador.mjs"));
const args = process.argv.slice(2);
const PUBLICA = args.includes("--publica");
const pos = args.filter(a => !a.startsWith("--"));
const BASE = pos[0] || "http://localhost:8207";
const PASTA = pos[1] || "/tmp/testar-3d";
fs.mkdirSync(PASTA, { recursive: true });

const { navegador: b, contexto: cx, pagina: p } = await abrir({ largura: 960, altura: 540 });
const erros = [];
p.on("pageerror", e => erros.push(String(e).slice(0, 300)));
// erros dentro do quadro do 3D (o pageerror do Playwright é só da página de cima)
await cx.addInitScript(() => {
  window.__errosPagina = [];
  addEventListener("error", e => window.__errosPagina.push(String(e.message || e).slice(0, 300)));
  addEventListener("unhandledrejection", e => window.__errosPagina.push("promessa: " + String(e.reason).slice(0, 300)));
});
await p.addInitScript((pub) => {
  if (pub) localStorage.removeItem("totalmatch:__edition");
  else { localStorage.setItem("totalmatch:__edition", "pro"); localStorage.setItem("totalmatch:su_unlocked", "1"); }
  // 3D leve para o teste: qualidade baixa e sem replays automáticos
  localStorage.setItem("golaco.prefs.v1", JSON.stringify({ qualidade: "baixa", replay: false }));
}, PUBLICA);
// item 124: as mensagens do quadro do 3D (tm3d:*) que a página do TM recebe
await p.addInitScript(() => {
  if (window !== window.top) return;
  window.__msgs3d = [];
  addEventListener("message", e => { const d = e.data; if (d && typeof d.tipo === "string" && d.tipo.indexOf("tm3d:") === 0) window.__msgs3d.push({ tipo: d.tipo, motivo: d.motivo || null, t: Date.now() }); });
});
// item 106 (a tela cedo): no 'tm3d:tela' o aviso "Abrindo o estádio 3D…" e o X do TM já saíram? (lido numa tarefa depois do recado:
// o ouvinte do tm3d.js roda depois deste)
await p.addInitScript(() => {
  if (window !== window.top) return;
  window.__naTela = null;
  addEventListener("message", e => {
    const d = e.data;
    if (!d || d.tipo !== "tm3d:tela" || window.__naTela) return;
    setTimeout(() => { const a = document.querySelector(".tm3d-aviso"), x = document.querySelector(".tm3d-sair"); window.__naTela = { aviso: a ? getComputedStyle(a).display : null, x: x ? getComputedStyle(x).display : null }; }, 0);
  });
});
// item 106: dentro do quadro do 3D, os quadros do navegador contados desde o começo — o quadro em que a tela antes do jogo fica à vista e o
// quadro em que a cena 3D nasce (o 1º contexto WebGL do #tela): qGL − qTela ≥ 2 = um quadro inteiro pintado com a tela antes da cena
await p.addInitScript(() => {
  if (window === window.top || !/[?&]tm=/.test(location.search)) return;
  const M = window.__ordem106 = { nq: 0, qTela: null, qGL: null };
  const raf = window.requestAnimationFrame.bind(window);
  const conta = () => { M.nq++; raf(conta); };
  raf(conta);
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...r) { if (M.qGL == null && this.id === "tela" && /webgl/.test(String(t))) M.qGL = M.nq; return gc.call(this, t, ...r); };
  const ob = new MutationObserver(() => {
    if (M.qTela != null) return;
    const pp = document.getElementById("prepartida"), c = document.getElementById("carregando");
    if (!pp || pp.hidden || !c || !(c.hidden || c.classList.contains("sumir"))) return;
    M.qTela = M.nq; ob.disconnect();
  });
  const liga = () => ob.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class"] });
  if (document.documentElement) liga(); else document.addEventListener("readystatechange", liga, { once: true });
});
// item 106: o "Simular partida" (2 toques) DENTRO do quadro do 3D logo que a tela antes do jogo aparece — antes do 3D pronto —, pedido
// pela página do TM (localStorage "teste106:simular"); o que viu vai para o localStorage "teste106:toques" (o quadro sai depois). O
// evaluate do Playwright espera o fio, que a carga do 3D ocupa: chegava só com o 3D pronto
await p.addInitScript(() => {
  if (window === window.top || !/[?&]tm=/.test(location.search)) return;
  let feito = false;
  const ob = new MutationObserver(() => {
    if (feito || localStorage.getItem("teste106:simular") !== "1") return;
    const pp = document.getElementById("prepartida"), c = document.getElementById("carregando");
    if (!pp || pp.hidden || !c || !(c.hidden || c.classList.contains("sumir"))) return;
    feito = true; ob.disconnect();
    localStorage.removeItem("teste106:simular");
    setTimeout(() => {
      const g = window.__golaco, b = () => document.querySelector('#prepartida [data-aba="simular"]');
      const r = { tela: !!(g && g.prepartida && g.prepartida.aberta && b()), antes: !(g && g.pronto) };
      if (r.tela) {
        b().click(); r.armado = g.prepartida.estado.armado; r.t = Date.now();
        // (item 45, C15) a hora em que o 3D manda o tm3d:sair: o postMessage do pai trocado SÓ durante o 2º toque e devolvido (o
        // método é da própria janela — [Global] —: um delete o apagaria)
        const P = window.parent, pm = P.postMessage;
        try { P.postMessage = function (d, ...x) { if (d && d.tipo === "tm3d:sair" && r.postou == null) r.postou = Date.now(); return pm.call(P, d, ...x); }; } catch (e) {}
        try { b().click(); } finally { try { P.postMessage = pm; } catch (e) {} }
        r.tick = g.mundo.tick;
      }
      localStorage.setItem("teste106:toques", JSON.stringify(r));
    }, 30);
  });
  const liga = () => ob.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class"] });
  if (document.documentElement) liga(); else document.addEventListener("readystatechange", liga, { once: true });
});
await p.goto(BASE + "/index.html", { waitUntil: "networkidle" });
await p.waitForFunction(() => window.TM && TM.tm3d && TM.ut && TM.rae && TM.comp, { timeout: 60000 });
// (item 124) os avisos (TM.ui.toast) e o cfg de cada partida da tela de jogo do TM (com o placar de antes do 3D); a tela antes do
// jogo ligada no 3D aberto pelo TM (com o webdriver ela fica desligada sem o parâmetro); a Config ANTIGA com "Sempre simular"
// (partidas3d: "simular", sem a chave nova): a migração única leva à tela
await p.evaluate(() => {
  window.__toasts = [];
  const t = TM.ui.toast; TM.ui.toast = function (m) { window.__toasts.push(String(m)); return t.apply(this, arguments); };
  window.__cfgs = [];
  const o = TM.matchview.play;
  TM.matchview.play = function (screen, cfg) { window.__cfgs.push({ cfg, placar: cfg && cfg.result && cfg.result.score ? cfg.result.score.slice() : null }); return o.apply(this, arguments); };
  TM.tm3d.PARAMS = "&prepartida=1";
  const s = TM.storage.settings(); delete s.partidasTela; s.partidas3d = "simular"; s.matchSpeed = "instantaneo"; TM.storage.saveSettings(s);
});

const falhas = [], ok = [];
function confere(nome, cond, info) { (cond ? ok : falhas).push(nome + (info != null ? " — " + JSON.stringify(info) : "")); }
async function print(nome) { await p.screenshot({ path: path.join(PASTA, nome + ".png") }); }
// o 3D que o "Jogar" do TM abriu (item 124: direto, sem a janela): null se nenhum quadro aparece em ~3 s
async function espera3d() {
  for (let i = 0; i < 6 && !(await p.evaluate(() => !!document.querySelector(".tm3d-tela iframe"))); i++) await p.waitForTimeout(500);
  if (!(await p.evaluate(() => !!document.querySelector(".tm3d-tela iframe")))) return null;
  for (let i = 0; i < 240; i++) {
    await p.waitForTimeout(500);
    const fr = p.frames().find(f => /golaco\/index\.html\?tm=/.test(f.url()));
    if (fr && await fr.evaluate(() => !!(window.__golaco && window.__golaco.pronto && window.__golaco.tm)).catch(() => false)) {
      await p.waitForTimeout(1500);
      return fr;
    }
  }
  return null;
}
// espera a condição; com o 3D já fechado, avança a tela de jogo do TM ("Ver resultado"/"Pular"...)
async function ate(fn, clica, n = 400) {
  for (let i = 0; i < n; i++) {
    await p.waitForTimeout(500);
    if (await p.evaluate(fn)) return true;
    if (clica) await p.evaluate((rx) => { if (document.querySelector(".tm3d-tela")) return; const b = [...document.querySelectorAll("button")].find(x => new RegExp(rx).test(x.textContent.trim())); b && b.click(); }, clica);
  }
  return false;
}
// o que o 3D montou: times, goleiros, uniformes e o escudo do placar (o <symbol> com a imagem do TM)
const timesDo3d = (fr) => fr.evaluate(() => {
  const g = window.__golaco, m = g.mundo, I = g.identidade;
  return [0, 1].map(t => {
    const use = document.getElementById("escudo-" + t), ref = use && use.getAttribute("href");
    const sim = ref && document.querySelector(ref), img = sim && sim.querySelector("image");
    return { nome: I && I.times[t].nome, n: m.jogadores.filter(j => j.time === t).length,
      gols: m.jogadores.filter(j => j.time === t && j.posicao === "GOL").length,
      camisa: I && I.kits["linha" + t].camisa, escudo: ref || null, escudoImg: !!(img && img.getAttribute("href")),
      tipo: I && I.times[t].escudo.tipo };
  });
});
// as fotos do pedido (item 31): por lado, quantos titulares e quantos no total têm `foto`, as inválidas (nem absoluta da origem em
// /assets/jogadores/ nem data:image/), a edição, e o estado das fotos no 3D (golaco: __golaco.tm.fotos)
const fotosDoPedido = (fr) => fr.evaluate(() => {
  const T = window.__golaco.tm, P = T.pedido, o = location.origin;
  const ok = u => typeof u === "string" && (u.startsWith(o + "/assets/jogadores/") || /^data:image\/(jpeg|png|webp);base64,/.test(u));
  const lados = [P.home, P.away].map(t => ({ tit: t.players.slice(0, 11).filter(p => p.foto).length, total: t.players.filter(p => p.foto).length, ruins: t.players.filter(p => p.foto && !ok(p.foto)).map(p => String(p.foto).slice(0, 60)) }));
  const rae = [P.home, P.away].flatMap(t => t.players).find(p => p.tmId === "rae-me");
  const f = T.fotos;
  return { edicao: P.edicao, lados, raeFoto: rae ? !!rae.foto : null, fotos: f ? { n: f.n, pedidas: f.pedidas, prontas: f.prontas, erros: f.erros } : null };
});
const esperaFotos = (fr) => fr.waitForFunction(() => { const f = window.__golaco.tm.fotos; return !!f && f.pedidas > 0 && f.prontas + f.erros >= f.pedidas; }, null, { timeout: 10000 }).then(() => true).catch(() => false);
// a pausa do 3D: os botões que aparecem
const pausaDo3d = (fr) => fr.evaluate(() => {
  window.__golaco.abrirMenu();
  const v = [...document.querySelectorAll("#menu-acoes button")].filter(x => !x.hidden && x.offsetParent !== null).map(x => x.textContent.trim().replace(/\s+/g, " "));
  const c = document.querySelector('#menu [data-cmd="continuar"]'); if (c) c.click();
  return v;
});
// "Simular o resto" e "Voltar ao Total Match": devolve o resultado que o 3D mandou e o placar do mundo
async function simulaEVolta(fr) {
  const r = await fr.evaluate(async () => {
    const res = await window.__golaco.tm.simularResto();
    const pl = window.__golaco.mundo.placar;
    const faixa = document.getElementById("faixa-botao");
    return { res, placar: [pl[0], pl[1]], botao: faixa && !faixa.hidden ? faixa.textContent.trim() : null, erros: window.__errosPagina.slice() };
  });
  erros.push(...r.erros.map(e => "3D: " + e));
  await print("_fim-3d-" + Date.now());
  await fr.evaluate(() => document.getElementById("faixa-botao").click());
  return r;
}
// (item 124) a tela antes do jogo no 3D: aberta, as abas, as fichas "VOCÊ" e o tick do mundo
const telaDo3d = (fr) => fr.evaluate(() => {
  const g = window.__golaco, pp = g.prepartida;
  return { aberta: !!(pp && pp.aberta), abas: pp && pp.estado ? pp.estado.abas : null, voce: document.querySelectorAll("#prepartida .pp-ficha.voce").length, tick: g.mundo.tick };
}).catch(e => ({ aberta: false, abas: null, erro: String(e).slice(0, 120) }));
// o "Jogar" do TM: a janela antiga (.tm3d-escolha) e o quadro do 3D
const janelaOuQuadro = () => p.evaluate(() => ({ janela: !!document.querySelector(".tm3d-escolha, .tm3d-op"), quadro: !!document.querySelector(".tm3d-tela iframe") }));
// a aba da tela (o toque do dedo: click no botão)
const abaDaTela = (fr, id) => fr.evaluate((id) => { const b = document.querySelector('#prepartida [data-aba="' + id + '"]'); if (b) b.click(); return !!b; }, id).catch(() => false);
// "Simular partida" (2 toques): o armado no 1º (a tela e o quadro ficam), no 2º o quadro fecha. msg / s = do toque (o relógio do
// quadro, no clique) até o 'tm3d:sair' chegar à página do TM / o quadro sair dela (um MutationObserver, depois da tarefa que tira o
// quadro e monta a tela de jogo do TM); remocao = só o remove() do quadro (desmontar a página do 3D). A meta é a da mensagem (≤ 2 s;
// medido 0,001 s): o resto é o Chromium sem GPU desmontando o WebGL — o quadro fechado de 1,1 s a 9 s depois do toque (o remove()
// sozinho até 6,5 s) conforme a carga da máquina (até 17) —, informativo. O que separa do caminho antigo (o motor 3D simulando ~11 s e mandando tm3d:fim) são as mensagens e o tick 0
async function simularNaTela(fr) {
  await p.evaluate(() => {
    window.__msgs3d.length = 0; window.__toasts.length = 0; window.__fechouEm = null;
    const ob = new MutationObserver(() => { if (!document.querySelector(".tm3d-tela")) { window.__fechouEm = Date.now(); ob.disconnect(); } });
    ob.observe(document.body, { childList: true });
  });
  const t1 = await abaDaTela(fr, "simular");
  await p.waitForTimeout(300);
  const arm = await fr.evaluate(() => ({ armado: window.__golaco.prepartida.estado.armado, aberta: !!window.__golaco.prepartida.aberta, tick: window.__golaco.mundo.tick })).catch(() => null);
  const quadro1 = await p.evaluate(() => !!document.querySelector(".tm3d-tela"));
  await p.evaluate(() => {
    window.__rem = null;
    const t = document.querySelector(".tm3d-tela"); if (!t) return;
    const orig = t.remove.bind(t);
    t.remove = () => { const a = Date.now(); orig(); window.__rem = (Date.now() - a) / 1000; };
  });
  const tToque = await fr.evaluate(() => { const b = document.querySelector('#prepartida [data-aba="simular"]'); const t = Date.now(); if (b) b.click(); return t; }).catch(() => null);
  let fechou = false;
  for (let i = 0; i < 100 && !fechou; i++) { await p.waitForTimeout(100); fechou = await p.evaluate(() => !document.querySelector(".tm3d-tela")); }
  const tFim = await p.evaluate(() => window.__fechouEm);
  const tMsg = await p.evaluate(() => { const m = window.__msgs3d.find(x => x.tipo === "tm3d:sair"); return m ? m.t : null; });
  const dt = t => tToque && t ? +((t - tToque) / 1000).toFixed(3) : null;
  const remocao = await p.evaluate(() => window.__rem);
  return { t1, arm, quadro1, fechou, msg: dt(tMsg), s: dt(tFim), remocao };
}
// a última partida da tela de jogo do TM: o result (o mesmo objeto), o placar de antes, as mensagens do quadro e os avisos
const ultimaPartida = () => p.evaluate(() => {
  const c = window.__cfgs[window.__cfgs.length - 1] || null;
  return { msgs: window.__msgs3d.map(m => m.tipo + (m.motivo ? "/" + m.motivo : "")), toasts: window.__toasts.slice(),
    em3d: !!(c && c.cfg.result && c.cfg.result.em3d), placar: c && c.cfg.result ? c.cfg.result.score.slice() : null, antes: c ? c.placar : null, titulo: c ? c.cfg.title || null : null };
});
// (resimulou: a tela mostrou outros titulares — o TM simula de novo com eles; revisão A2 — e o placar pode mudar)
const simulouNoTM = (u, resimulou = false) => !!u && u.msgs.includes("tm3d:sair/simular") && !u.msgs.some(m => m.indexOf("tm3d:fim") === 0) && !u.em3d && !!u.placar && !!u.antes
  && (resimulou || u.placar.join() === u.antes.join()) && !u.toasts.some(t => /Partida simulada/.test(t));
// (revisão A2) os titulares que a tela do 3D mostra agora, por tmId ([casa, fora]), e os do TM (os 11 primeiros de cada time do cfg)
const xiDaTela = (fr) => fr.evaluate(() => { const g = window.__golaco, M = g.tm.mapa; return [0, 1].map(t => Object.values(g.estadoTime(t).vagas).map(id => M[id] && M[id].tmId)); });
const xiDoTM = () => p.evaluate(() => { const c = window.__cfgs[window.__cfgs.length - 1].cfg; return [c.teamA, c.teamB].map(t => t.players.slice(0, 11).map(x => x.id)); });
const mesmos = (a, b) => !!a && !!b && a.length === b.length && a.every(x => b.map(String).includes(String(x)));

// 0) item 124: a migração única e a Config nova (antes de abrir o 3D). O partidas3d antigo (perguntar, 3d, simular — a janela e o
// "Lembrar minha escolha" que gravava "simular"), sem a chave nova, vira a tela; a Config mostra "Tela antes do jogo | Sempre
// simular" com a tela marcada
{
  const mig = await p.evaluate(() => ["perguntar", "3d", "simular", null].map(v => {
    const s = TM.storage.settings(); delete s.partidasTela; if (v == null) delete s.partidas3d; else s.partidas3d = v;
    TM.storage.saveSettings(s);
    return (v || "nada") + "→" + (TM.tm3d.preferencia ? TM.tm3d.preferencia() : "?");
  }));
  confere("item 124: a migração — o partidas3d antigo (perguntar, 3d, simular; e nada salvo) vira a tela", mig.every(x => /→tela$/.test(x)), mig);
  await p.evaluate(() => { const s = TM.storage.settings(); delete s.partidasTela; s.partidas3d = "simular"; TM.storage.saveSettings(s); TM.ui.go("settings"); });
  await p.waitForTimeout(500);
  const cf = await p.evaluate(() => {
    const st = [...document.querySelectorAll(".setting")].find(x => /Partidas do seu time/.test(x.textContent));
    return st ? { ops: [...st.querySelectorAll(".seg-btn")].map(b => b.textContent.trim()), ativo: (st.querySelector(".seg-btn.active") || {}).textContent || null } : null;
  });
  confere("item 124: Config \"Partidas do seu time\" = Tela antes do jogo | Sempre simular, a tela marcada (o \"simular\" antigo migrado)", !!cf && cf.ops.join("|") === "Tela antes do jogo|Sempre simular" && cf.ativo === "Tela antes do jogo", cf);
  await print("00-config");
}

// 1) Ultimate · Rivais (com o "simular" ANTIGO salvo: item 124): o Jogar abre o 3D direto, na tela antes do jogo, com os dois times e o
// escudo desenhado; o "Simular partida" da tela (2 toques) volta ao TM sem resultado 3D e o TM simula o result de sempre
await p.evaluate(() => { const s = TM.ut._new("Teste 3D"); TM.ut.openPack(s, { n: 26, lo: 70, hi: 84, rare: .4 }); TM.ut.autoFill(s); TM.ut.save(); TM.ui.go("ut-rivals"); });
await p.waitForTimeout(800);
await p.evaluate(() => [...document.querySelectorAll("button")].find(x => /^Jogar partida$/.test(x.textContent)).click());
await p.waitForTimeout(600);
const jq = await janelaOuQuadro();
confere("Ultimate: o Jogar abre o quadro do 3D direto, sem a janela Jogar em 3D / Simular (com o \"simular\" antigo salvo; item 124)", !jq.janela && jq.quadro, jq);
await print("01-jogar");
let fr = await espera3d();
confere("Ultimate: o GOLAÇO novo abre no quadro e avisa o TM (pronto)", !!fr && await p.evaluate(() => { const a = document.querySelector(".tm3d-aviso"); return !!a && getComputedStyle(a).display === "none"; }));
if (fr) {
  const tu = await telaDo3d(fr);
  confere("Ultimate: o 3D abre na tela antes do jogo (Jogar partida · Visão tática · Personalizar · Simular partida), parado no tick 0 (item 124)", tu.aberta && (tu.abas || []).join() === "jogar,visao,personalizar,simular" && tu.tick === 0, tu);
  const ts = await timesDo3d(fr);
  confere("Ultimate: 11 por time e 1 goleiro em cada", ts.every(t => t.n === 11 && t.gols === 1), ts);
  confere("Ultimate: uniformes diferentes", ts[0].camisa !== ts[1].camisa, ts.map(t => t.camisa));
  confere("Ultimate: escudo desenhado do Ultimate no placar (imagem)", ts.every(t => t.escudoImg) && ts.some(t => t.tipo === "ultimate"), ts.map(t => [t.escudo, t.tipo]));
  const ped = await fr.evaluate(() => ({ v: window.__golaco.tm.pedido.v, neutro: window.__golaco.tm.pedido.partida && window.__golaco.tm.pedido.partida.neutro, empCont: (window.__golaco.tm.pedido.partida || {}).empateContinua }));
  confere("Ultimate: pedido v2 com jogo neutro", ped.v === 2 && ped.neutro === true, ped);
  // (Rivais não é mata-mata: o empate é o resultado — a cena do pós-jogo inteira no 3D)
  confere("Ultimate: o pedido diz que o empate não continua (partida.empateContinua false)", ped.empCont === false, ped);
  // (na pro, espera o 3D carregar as fotos de quem está em campo antes de ler: a pré-carga sai com o navegador ocioso, até 1,5 s
  // depois do pronto — lido antes, o estado das fotos dependia do momento; revisão O1)
  if (!PUBLICA) await esperaFotos(fr);
  const fu = await fotosDoPedido(fr);
  confere("Ultimate: as fotos no pedido (item 31) — " + (PUBLICA ? "nenhuma na pública" : "as cartas com foto real na pro, todas válidas e as de quem está em campo carregadas pelo 3D"),
    PUBLICA ? fu.lados.every(l => l.total === 0) : fu.lados[0].total + fu.lados[1].total >= 1 && fu.lados.every(l => l.ruins.length === 0)
      && (fu.lados[0].tit + fu.lados[1].tit === 0 || (!!fu.fotos && fu.fotos.pedidas >= 1 && fu.fotos.prontas === fu.fotos.pedidas && fu.fotos.erros === 0)), fu);
  await print("02-ultimate-tela");
  // item 33: a duração e a dificuldade da Config (o padrão: 4 min, Normal) no pedido e no mundo
  const aj = await fr.evaluate(() => { const g = window.__golaco, pt = g.tm.pedido.partida || {}; return { min: pt.minutosPorTempo, dif: pt.dificuldade, fixos: !!pt.ajustesFixos, ticks: g.mundo.partida.ticksPorTempo, mundo: g.ajustes ? g.ajustes.estado.dificuldadeMundo : null }; });
  confere("Ultimate: o pedido com a Config (4 min, Normal) e o 3D com eles (item 33)", aj.min === 4 && aj.dif === "normal" && !aj.fixos && aj.ticks === 14400 && aj.mundo === "normal", aj);
  const jogos0 = await p.evaluate(() => TM.ut.state().stats.jogos || 0);
  const xiTela = await xiDaTela(fr), xiAntes = await xiDoTM();
  const mudouXi = [0, 1].some(t => !mesmos(xiTela[t], xiAntes[t]));
  const sm = await simularNaTela(fr);
  confere("Ultimate: \"Simular partida\" arma no 1º toque (a tela e o quadro ficam, tick 0) e no 2º o tm3d:sair chega ao TM em ≤ 2 s e o quadro fecha (item 124)", sm.t1 && !!sm.arm && sm.arm.armado === "simular" && sm.arm.aberta && sm.arm.tick === 0 && sm.quadro1 && sm.fechou && sm.msg != null && sm.msg <= 2, sm);
  const chegou = await ate(() => !!document.querySelector(".utm-res") && !document.querySelector(".tm3d-tela"), "^(Ver resultado|Pular)", 120);
  const u = await ultimaPartida();
  const jogos1 = await p.evaluate(() => TM.ut.state().stats.jogos || 0);
  confere("Ultimate: o Simular volta ao TM SEM resultado 3D (tm3d:sair \"simular\", nenhum tm3d:fim) e o TM simula o result de sempre (o placar de antes — ou simulado de novo se a tela mostrou outros titulares —, sem em3d, sem \"Partida simulada.\"), registrado", chegou && simulouNoTM(u, mudouXi) && jogos1 === jogos0 + 1, { chegou, mudouXi, ...u, jogos0, jogos1 });
  const xiDepois = await xiDoTM();
  confere("Ultimate: o TM simulou com os titulares que a tela mostrou (os 11 de cada time; revisão A2)", [0, 1].every(t => mesmos(xiDepois[t], xiTela[t])), { xiTela, xiDepois });
  await print("03-ultimate-resultado-simulado");
}

// 1b) revisão do item 124 (A2 e A7), com o golaco de verdade na Partida rápida: o Personalizar troca 7 titulares de linha por reservas e
// o "Simular partida" (2 toques) leva a escalação nova ao TM — o result é simulado DE NOVO com ela (os titulares do TM = os da tela;
// nenhum gol nem cartão de quem foi para o banco sem ter entrado de volta; o elenco do TM.data intacto). Na base o TM animava o result
// calculado antes com o XI antigo. E o "Abrindo o estádio 3D…" do TM não fica escrito por cima da tela de carregar do 3D (amostras a
// cada 50 ms com os dois à vista: ≤ 4; na base, o carregamento inteiro)
{
  await p.evaluate(() => {
    window.__sobre = 0; window.__amostras = 0;
    window.__olho = setInterval(() => {
      const a = document.querySelector(".tm3d-aviso"), f = document.querySelector(".tm3d-quadro");
      if (!a || !f) return;
      let c = null; try { c = f.contentDocument && f.contentDocument.getElementById("carregando"); } catch (e) { c = null; }
      window.__amostras++;
      if (c && getComputedStyle(a).display !== "none" && getComputedStyle(c).display !== "none" && !c.hidden) window.__sobre++;
    }, 50);
    const ids = TM.data.world().leagues[0].clubIds;
    window.__msgs3d.length = 0;
    window.__dadosAntes = TM.data.clubPlayers(ids[3]).slice(0, 11).map(x => x.id);
    TM.ui.go("quick-match", { a: TM.engine.teamFromClub(ids[3]), b: TM.engine.teamFromClub(ids[4]) });
  });
  fr = await espera3d();
  const sob = await p.evaluate(() => { clearInterval(window.__olho); return { sobre: window.__sobre, amostras: window.__amostras }; });
  confere("revisão A7: o \"Abrindo o estádio 3D…\" do TM some quando a tela de carregar do 3D aparece (≤ 4 amostras de 50 ms com os dois à vista)", !!fr && sob.amostras >= 4 && sob.sobre <= 4, sob);
  // item 106: a tela antes do jogo à vista ANTES do 3D — o recado tm3d:tela chega antes do tm3d:pronto (na base não há tm3d:tela) e, no
  // quadro, a tela pintou antes de a cena 3D nascer (a ordem; quanto antes do pronto é informativo)
  const mt = await p.evaluate(() => { const t = window.__msgs3d.find(m => m.tipo === "tm3d:tela"), r = window.__msgs3d.find(m => m.tipo === "tm3d:pronto"); return { tela: t ? t.t : null, pronto: r ? r.t : null, ordem: window.__msgs3d.map(m => m.tipo) }; });
  const ord = fr ? await fr.evaluate(() => window.__ordem106 || null).catch(() => null) : null;
  confere("item 106 · Partida rápida: o tm3d:tela (a tela antes do jogo à vista) chega antes do tm3d:pronto e a tela pinta (um quadro inteiro) antes de a cena 3D nascer",
    mt.tela != null && mt.pronto != null && mt.tela < mt.pronto && !!ord && ord.qTela != null && ord.qGL != null && ord.qGL - ord.qTela >= 2,
    { antesDoPronto: mt.tela != null && mt.pronto != null ? (mt.pronto - mt.tela) / 1000 : null, quadros: ord, ordem: mt.ordem });
  if (fr) {
    const xiAntes = await xiDoTM();
    const ed = await fr.evaluate(() => {
      const g = window.__golaco, t = g.estadoTime(0), M = g.tm.mapa, vagas = { ...t.vagas };
      const tit = new Set(Object.values(vagas));
      const reservas = Object.keys(M).map(Number).filter(id => M[id].lado === 0 && !tit.has(id));
      let k = 0; const saiu = [], entrou = [];
      for (const v of Object.keys(vagas)) { if (v === "GOL" || k >= 7 || k >= reservas.length) continue; saiu.push(M[vagas[v]].tmId); vagas[v] = reservas[k]; entrou.push(M[reservas[k]].tmId); k++; }
      const ok = g.prepartida.escalar({ formacao: t.formacao, vagas, tatica: t.tatica });
      return { ok, saiu, entrou };
    });
    const xiTela = await xiDaTela(fr);
    const sm = await simularNaTela(fr);
    const chegou = await ate(() => TM.ui.current() === "quick-result" && !document.querySelector(".tm3d-tela"), "^(Ver resultado|Pular)", 120);
    const u = await ultimaPartida();
    const xiDepois = await xiDoTM();
    const ev = await p.evaluate(() => { const c = window.__cfgs[window.__cfgs.length - 1].cfg; return c.result.events.filter(e => e.team === 0).map(e => ({ t: e.type, id: e.playerId, entra: e.inId, m: e.minute })); });
    const dados = await p.evaluate(() => { const ids = TM.data.world().leagues[0].clubIds; return TM.data.clubPlayers(ids[3]).slice(0, 11).map(x => x.id).join() === window.__dadosAntes.join(); });
    const entrouDeNovo = new Set(ev.filter(e => e.t === "sub" && e.entra != null).map(e => String(e.entra)));
    const deQuemSaiu = ev.filter(e => /^(goal|pengoal|yellow|red)$/.test(e.t) && e.id != null && ed.saiu.map(String).includes(String(e.id)) && !entrouDeNovo.has(String(e.id)));
    confere("revisão A2: Personalizar (7 titulares → reservas) e \"Simular partida\" — o TM simula com os titulares da tela (o meu time e o adversário), o result simulado de novo sem em3d, nenhum gol/cartão de quem foi para o banco",
      ed.ok && ed.saiu.length === 7 && sm.fechou && chegou && simulouNoTM(u, true) && mesmos(xiDepois[0], xiTela[0]) && mesmos(xiDepois[1], xiTela[1])
        && ed.entrou.every(id => xiDepois[0].map(String).includes(String(id))) && !xiAntes[0].every(id => xiDepois[0].map(String).includes(String(id))) && deQuemSaiu.length === 0,
      { ed, xiTela0: xiTela[0], xiDepois0: xiDepois[0], deQuemSaiu, msgs: u.msgs, em3d: u.em3d });
    confere("revisão A2: o elenco do clube no TM.data não muda (o time da partida leva outro array)", dados, dados);
  }
}

// 1c) item 106 (a tela cedo), com o golaco de verdade na Partida rápida: a tela antes do jogo do 3D aparece ANTES do 3D pronto — o
// recado tm3d:tela tira o aviso "Abrindo o estádio 3D…" e o X do TM — e o "Simular partida" (2 toques) feito antes do tm3d:pronto
// fecha com tm3d:sair 'simular', sem tm3d:fim e sem tm3d:pronto (a carga do 3D para: a página do quadro é da mesma origem e as
// tarefas longas dela travariam o TM); o quadro some da vista (o quadro seguinte da página do TM já sem ele) ≤ 0,5 s depois de o
// tm3d:sair chegar ao TM e ≤ 1,5 s depois do 2º toque — o remove(), o desmonte do WebGL, fica para depois — e o TM simula (com os
// titulares da tela: o placar pode ser outro, como no 1b). Na base não há tm3d:tela: reprova
{
  await p.evaluate(() => {
    window.__msgs3d.length = 0; window.__toasts.length = 0; window.__naTela = null; window.__someEm = null;
    localStorage.removeItem("teste106:toques"); localStorage.setItem("teste106:simular", "1");
    // a página do TM marca o quadro em que a tela do 3D já saiu da vista depois de aparecer (o MutationObserver pega o display none ou
    // a saída do quadro; o requestAnimationFrame seguinte é o quadro pintado sem ele)
    let viuTela = false;
    const ob = new MutationObserver(() => {
      const t = document.querySelector(".tm3d-tela");
      if (t && getComputedStyle(t).display !== "none") { viuTela = true; return; }
      if (!viuTela) return;
      ob.disconnect();
      requestAnimationFrame(() => { window.__someEm = Date.now(); });
    });
    ob.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden"] });
    const ids = TM.data.world().leagues[0].clubIds;
    TM.ui.go("quick-match", { a: TM.engine.teamFromClub(ids[5]), b: TM.engine.teamFromClub(ids[6]) });
  });
  // os toques do quadro (até 90 s)
  let toques = null;
  for (let i = 0; i < 1800 && !toques; i++) { await p.waitForTimeout(50); toques = await p.evaluate(() => JSON.parse(localStorage.getItem("teste106:toques") || "null")); }
  await p.evaluate(() => localStorage.removeItem("teste106:simular"));
  const naTela = await p.evaluate(() => window.__naTela);
  for (let i = 0; i < 100 && !(await p.evaluate(() => window.__someEm != null)); i++) await p.waitForTimeout(100);
  const someEm = await p.evaluate(() => window.__someEm);
  const ate106 = await ate(() => TM.ui.current() === "quick-result" && !document.querySelector(".tm3d-tela"), "^(Ver resultado|Pular)", 120);
  await p.waitForTimeout(1500);
  const u = await ultimaPartida();
  const some = toques && toques.t && someEm ? (someEm - toques.t) / 1000 : null;
  // (item 45, C15) o "some" em três partes: o 3D manda o tm3d:sair no próprio toque (postou), a mensagem chega à página do TM
  // (chegou: o 3D é da mesma origem e divide o fio com o TM — com a carga do 3D no meio, ela espera as tarefas dele; 0,883 s numa
  // rodada da main sob carga) e o TM tira o quadro da vista (someTM, o que o item 106 guarda)
  const chegouEm = await p.evaluate(() => (window.__msgs3d.find(m => m.tipo === "tm3d:sair") || {}).t || null);
  const postou = toques && toques.t && toques.postou ? (toques.postou - toques.t) / 1000 : null;
  const chegou = toques && toques.postou && chegouEm ? (chegouEm - toques.postou) / 1000 : null;
  const someTM = chegouEm && someEm ? (someEm - chegouEm) / 1000 : null;
  confere("item 106 · Partida rápida: o tm3d:tela tira o aviso \"Abrindo o estádio 3D…\" e o X do TM", !!naTela && naTela.aviso === "none" && naTela.x === "none", naTela);
  // (as correções do fechamento do item 45) o total, do toque até sumir, com um teto de guarda: 1,5 s (a main sob carga 7,7 deu
  // 0,946 s; o item 45, 0,021–0,200 s) — uma tarefa longa do 3D logo depois do postMessage atrasaria a chegada sem o postou nem o
  // someTM verem
  confere("item 106 · Partida rápida: o \"Simular partida\" (2 toques) ANTES do tm3d:pronto → tm3d:sair \"simular\" no próprio toque (≤ 0,1 s), sem tm3d:pronto nem tm3d:fim; o quadro some da vista ≤ 0,5 s depois de o tm3d:sair chegar ao TM e ≤ 1,5 s depois do toque (o total); o TM simula o result de sempre",
    !!toques && toques.tela && toques.antes && toques.armado === "simular" && toques.tick === 0 && u.msgs[0] === "tm3d:tela" && !u.msgs.includes("tm3d:pronto") && postou != null && postou <= 0.1 && someTM != null && someTM <= 0.5 && some != null && some <= 1.5 && ate106 && simulouNoTM(u, true),
    { toques, some, postou, chegou, someTM, chegouResultado: ate106, msgs: u.msgs, em3d: u.em3d, placar: u.placar, antes: u.antes, toasts: u.toasts });
}

// 2) Carreira de técnico: o clube com o escudo e o estádio do TM, adversário escalado direito e resultado registrado
// (item 33: a Config com 6 min e Difícil daqui em diante)
await p.evaluate(() => TM.storage.saveSettings(Object.assign(TM.storage.settings(), { tempo3d: 6, difficulty: "dificil" })));
await p.evaluate(() => {
  const w = TM.data.world(), clubId = w.leagues[0].clubIds[0];
  const c = TM.comp.newClubCareer(clubId, { clubId, currency: "eur", injection: 0, coachName: "Teste", coachMode: "create", board: "intermediaria", role: "treinador", allowRestart: false, noSack: false, sackMode: "propostas" });
  TM.storage.saveCoachCareer(c); TM.ui.go("coach-play");
});
await p.waitForTimeout(900);
{ const j = await janelaOuQuadro(); confere("Carreira: o Jogar abre o quadro do 3D direto, sem a janela (item 124)", j.quadro && !j.janela, j); }
fr = await espera3d();
confere("Carreira: o 3D abre", !!fr);
if (fr) {
  const tc = await telaDo3d(fr);
  confere("Carreira: a tela antes do jogo com as 4 abas (item 124)", tc.aberta && (tc.abas || []).join() === "jogar,visao,personalizar,simular", tc);
  const ts = await timesDo3d(fr);
  confere("Carreira: 11 por time e 1 goleiro em cada", ts.every(t => t.n === 11 && t.gols === 1), ts.map(t => t.nome + " " + t.n + "/" + t.gols));
  confere("Carreira: escudos do TM no placar (" + (PUBLICA ? "gerados" : "reais") + ")", ts.every(t => t.escudoImg && t.tipo === (PUBLICA ? "gerado" : "real")), ts.map(t => [t.nome, t.tipo]));
  const est = await fr.evaluate(() => ({ nome: window.__golaco.identidade.estadio.nome, tm: (window.__golaco.tm.pedido.home.identidade.estadio || {}).nome, humano: window.__golaco.tm.humano, lado: window.__golaco.tm.pedido.userSide }));
  // (na edição pública o 3D usa o Estádio Total Match de propósito — o estádio real do mandante só na pro: golaco/CONTRATOS.md
  // "Estádio de cada clube no pré-jogo"; antes este teste esperava o nome do TM também na pública e reprovava desde então)
  confere("Carreira: estádio do mandante (" + (PUBLICA ? "o Estádio Total Match na pública" : "o do TM") + ") e o meu time no lado certo", !!est.nome && (PUBLICA ? est.nome === "Estádio Total Match" : (!est.tm || est.nome === est.tm)) && est.humano === (est.lado === "away" ? 1 : 0), est);
  // (o 1º jogo da carreira é de liga: o empate não vai a pênaltis — a cena do pós-jogo inteira)
  const ecC = await fr.evaluate(() => (window.__golaco.tm.pedido.partida || {}).empateContinua);
  confere("Carreira: jogo de liga = o empate não continua (partida.empateContinua false)", ecC === false, ecC);
  if (!PUBLICA) await esperaFotos(fr);
  const fc = await fotosDoPedido(fr);
  if (PUBLICA) confere("Carreira: nenhuma foto no pedido da pública (item 31)", fc.edicao !== "pro" && fc.lados.every(l => l.total === 0) && (!fc.fotos || fc.fotos.pedidas === 0), fc);
  else {
    const meu = fc.lados[est.humano === 1 ? 1 : 0];
    confere("Carreira: ≥ 9/11 titulares do meu clube com foto no pedido; todas as fotos válidas (item 31)", fc.edicao === "pro" && meu.tit >= 9 && fc.lados.every(l => l.ruins.length === 0), fc);
    confere("Carreira: as fotos dos que estão em campo carregadas pelo 3D em ≤ 10 s (prontas = pedidas ≥ 12, 0 erros)", !!fc.fotos && fc.fotos.pedidas >= 12 && fc.fotos.prontas === fc.fotos.pedidas && fc.fotos.erros === 0, fc.fotos);
  }
  const ajC = await fr.evaluate(() => { const g = window.__golaco, pt = g.tm.pedido.partida || {}; return { min: pt.minutosPorTempo, dif: pt.dificuldade, ticks: g.mundo.partida.ticksPorTempo, mundo: g.mundo.dificuldade || "normal" }; });
  confere("Carreira: o pedido com a Config (6 min, Difícil) e o 3D com eles (item 33)", ajC.min === 6 && ajC.dif === "dificil" && ajC.ticks === 21600 && ajC.mundo === "dificil", ajC);
  await print("04-carreira-3d");
  // "Jogar partida" segue como antes: a tela fecha e o jogo anda (com o webdriver o pré-jogo fica desligado: o apito)
  await abaDaTela(fr, "jogar");
  await fr.waitForFunction(() => !window.__golaco.prepartida.aberta && window.__golaco.mundo.tick > 0, null, { timeout: 20000 }).catch(() => {});
  const jg = await fr.evaluate(() => ({ aberta: !!window.__golaco.prepartida.aberta, tick: window.__golaco.mundo.tick }));
  confere("Carreira: \"Jogar partida\" fecha a tela e o jogo anda (como antes)", !jg.aberta && jg.tick > 0, jg);
  const pausa = await pausaDo3d(fr);
  confere("Carreira: pausa com Simular o resto e \"Partida e cenas\" (sem Reiniciar nem Modo de jogo)", pausa.some(x => /^Simular o resto/.test(x)) && pausa.some(x => /^Partida e cenas/.test(x)) && !pausa.some(x => /Reiniciar|Modo de jogo/.test(x)), pausa);
  await p.evaluate(() => { window.__msgs3d.length = 0; });
  const r = await simulaEVolta(fr);
  confere("Carreira: resultado do 3D = placar do jogo e botão Voltar ao Total Match", r.res && r.res.homeGoals === r.placar[0] && r.res.awayGoals === r.placar[1] && r.botao === "Voltar ao Total Match", { res: r.res && [r.res.homeGoals, r.res.awayGoals], placar: r.placar, botao: r.botao });
  confere("Carreira: o resultado volta com a duração e a dificuldade (item 33)", !!r.res && r.res.minutosPorTempo === 6 && r.res.dificuldade === "dificil", r.res && { min: r.res.minutosPorTempo, dif: r.res.dificuldade });
  const fim = await ate(() => TM.ui.current() === "coach-match", "^(Ver resultado|Pular|Avançar)");
  const reg = await p.evaluate(() => { const c = TM.storage.coachCareer() || {}; return { jogos: c.matchNo }; });
  confere("Carreira: partida registrada (tela de resultado e rodada nova)", fim && reg.jogos === 1, { fim, reg, placar3d: r.placar });
  const uc = await ultimaPartida();
  confere("Carreira: o result do TM é o do 3D (tm3d:fim, em3d, o placar do jogo)", uc.msgs.includes("tm3d:fim") && uc.em3d && !!uc.placar && uc.placar.join() === r.placar.join(), uc);
  await print("05-carreira-resultado");
}

// 3) Rumo ao Estrelato: só o meu jogador
await p.evaluate(() => {
  const w = TM.data.world();
  TM.rae.cria({ nome: "Caio Teste", pos: "FW", idade: 18, clubId: w.leagues[0].clubIds[2] });
  const c = TM.rae.carreira(); c.status = "intocavel"; c.semana.plano = new Array(c.semana.dias).fill("descanso"); c.semana.fechada = true; TM.rae.salva(c);
  TM.ui.go("rae-jogo");
});
await p.waitForTimeout(900);
await p.evaluate(() => [...document.querySelectorAll("button")].find(x => /Jogar a partida/.test(x.textContent)).click());
await p.waitForTimeout(600);
{ const j = await janelaOuQuadro(); confere("Estrelato: o Jogar a partida abre o quadro do 3D direto, sem a janela (item 124)", j.quadro && !j.janela, j); }
fr = await espera3d();
confere("Estrelato: o 3D abre", !!fr);
if (fr) {
  const tr0 = await telaDo3d(fr);
  confere("Estrelato: a tela antes do jogo sem Personalizar (Jogar partida · Visão tática · Simular partida) e a ficha VOCÊ (item 124)", tr0.aberta && (tr0.abas || []).join() === "jogar,visao,simular" && tr0.voce === 1, tr0);
  await abaDaTela(fr, "jogar");
  await fr.waitForFunction(() => !window.__golaco.prepartida.aberta, null, { timeout: 20000 }).catch(() => {});
  const tr = await fr.evaluate(() => {
    const T = window.__golaco.tm, id = T.trava;
    return { trava: id, controlado: T.controlado, tmId: id != null && T.mapa[id] ? T.mapa[id].tmId : null, humano: T.humano };
  });
  confere("Estrelato: controle travado no meu jogador", tr.trava != null && tr.controlado === tr.trava && tr.tmId === "rae-me", tr);
  const ajR = await fr.evaluate(() => { const g = window.__golaco, pt = g.tm.pedido.partida || {}; return { min: pt.minutosPorTempo, dif: pt.dificuldade, ticks: g.mundo.partida.ticksPorTempo, mundo: g.mundo.dificuldade || "normal" }; });
  confere("Estrelato: a duração e a dificuldade da Config também (6 min, Difícil; item 33)", ajR.min === 6 && ajR.dif === "dificil" && ajR.ticks === 21600 && ajR.mundo === "dificil", ajR);
  if (!PUBLICA) await esperaFotos(fr);
  const fr2 = await fotosDoPedido(fr);
  const fotoTrava = !PUBLICA ? await fr.evaluate(() => { const T = window.__golaco.tm; return T.fotos ? T.fotos.de(T.trava) : null; }) : null;
  // (item 45, C15) as fotos que o 3D pede são as dos titulares com foto dos dois lados, e o adversário é o do calendário (sorteado):
  // 2 a 9 titulares com foto nas rodadas medidas (o meu clube, 5) — o "prontas ≥ 9" de antes reprovava com 7 pedidas e 7 prontas.
  // Vale: o pedido com ≥ 9 fotos (o meu elenco tem 10), as pedidas = os titulares com foto do pedido (≥ 1) e todas carregadas
  confere("Estrelato: o meu jogador (rae-me) sem foto; " + (PUBLICA ? "nenhuma foto na pública" : "os outros com foto na pro, carregadas pelo 3D (as dos titulares, todas)") + " (item 31)",
    fr2.raeFoto === false && (PUBLICA ? fr2.lados.every(l => l.total === 0) : fr2.lados[0].total + fr2.lados[1].total >= 9 && fr2.lados.every(l => l.ruins.length === 0) && !!fr2.fotos && fr2.fotos.pedidas >= 1 && fr2.fotos.pedidas === fr2.lados[0].tit + fr2.lados[1].tit && fr2.fotos.prontas === fr2.fotos.pedidas && fr2.fotos.erros === 0 && fotoTrava && fotoTrava.url === null), { ...fr2, fotoTrava });
  const ecR = await fr.evaluate(() => (window.__golaco.tm.pedido.partida || {}).empateContinua);
  confere("Estrelato: jogo da liga = o empate não continua (partida.empateContinua false)", ecR === false, ecR);
  const pausa = await pausaDo3d(fr);
  confere("Estrelato: pausa sem Editar time", pausa.some(x => /^Simular o resto/.test(x)) && !pausa.some(x => /Editar time/.test(x)), pausa);
  // o jogo anda (passos de verdade) e o controle não sai do meu jogador
  const anda = await fr.evaluate(() => { window.__golaco.rodarPassos(600, "demo"); const T = window.__golaco.tm; return { tick: window.__golaco.mundo.tick, controlado: T.controlado, trava: T.trava }; });
  confere("Estrelato: 10 s de jogo e o controle continua no meu jogador", anda.tick >= 600 && anda.controlado === anda.trava, anda);
  await print("06-estrelato-3d");
  const r = await simulaEVolta(fr);
  confere("Estrelato: o resultado leva a nota do meu jogador", !!(r.res && r.res.jogador && r.res.jogador.tmId === "rae-me" && r.res.jogador.nota >= 4.5), r.res && r.res.jogador);
  await ate(() => !!document.querySelector(".rae-res"));
  const res = await p.evaluate(() => ({ sub: [...document.querySelectorAll(".rae-res-s")].map(x => x.textContent), nota: (document.querySelector(".rae-minha .tile-val") || {}).textContent }));
  confere("Estrelato: súmula diz 'Partida jogada em 3D' e traz a nota", res.sub.includes("Partida jogada em 3D") && +res.nota >= 3, res);
  // item 118: o nível e a duração que o 3D devolveu, numa linha à parte (a Config: Difícil, 6 min)
  confere("item 118 · Estrelato: a súmula mostra o nível e a duração que o 3D devolveu (\"Difícil, 2 × 6 min\")", res.sub.includes("Difícil, 2 × 6 min"), res);
  await print("07-estrelato-resultado");
}

// 4) o empate que continua (golaco/PLANO-CENAS.md §5.2): a conta do pedido e o mata-mata da carreira (a mesma função do
// coach-play — TM.comp.userPenContext — com a partida pendente de mata-mata: o empate vai a pênaltis = a versão curta)
{
  const ec = await p.evaluate(() => {
    const f = TM.tm3d.empateContinuaDe;
    const conta = { t: f(true), f: f(false), u: f(undefined), fnT: f(() => true), fnF: f(() => false), fnV: f(h => h === 1), err: f(() => { throw new Error("x"); }) };
    const w = TM.data.world(), ids = w.leagues[0].clubIds, c = TM.storage.coachCareer();
    const pend = c.pending;
    const pedido = mata => {
      c.pending = mata ? { key: "inter", homeId: ids[0], awayId: ids[1], ko: true, name: "Teste" } : { key: "league", homeId: ids[0], awayId: ids[1], name: "Teste" };
      const fn = (hs, as) => !!TM.comp.userPenContext(c, hs, as);
      const ped = TM.tm3d.novoPedido({ teamA: TM.engine.teamFromClub(ids[0]), teamB: TM.engine.teamFromClub(ids[1]), userSide: 0, title: "Teste", simOpts: {}, empateContinua: fn });
      return JSON.parse(JSON.stringify(ped)).partida.empateContinua;
    };
    const r = { conta, mata: pedido(true), liga: pedido(false) };
    c.pending = pend;
    return r;
  });
  const k = ec.conta;
  confere("empateContinua: true/false, a função constante e a que depende do placar (sem o campo)", k.t === true && k.f === false && k.u === undefined && k.fnT === true && k.fnF === false && k.fnV === undefined && k.err === undefined, k);
  confere("empateContinua: o mata-mata da carreira = true, a liga = false (no pedido gravado)", ec.mata === true && ec.liga === false, { mata: ec.mata, liga: ec.liga });
}

// 5) item 33: a Batalha de Elenco manda a dificuldade DELA, travada (o "Craque Mundial" = Difícil), e a duração da Config — o
// pedido montado como o do 3D (TM.tm3d.novoPedido com o cfg que a tela de jogo do Ultimate passa), sem abrir o quadro
{
  await p.evaluate(() => {
    window.__pedBatalha = null;
    window.__playOrig = TM.matchview.play;
    TM.matchview.play = (screen, cfg) => {
      window.__pedBatalha = TM.tm3d.novoPedido({ teamA: cfg.teamA, teamB: cfg.teamB, formation: cfg.formation, formationB: cfg.formationB,
        userSide: cfg.pauseSide === 1 ? 1 : 0, controle: cfg.controle, title: cfg.title, simOpts: cfg.simOpts, empateContinua: cfg.empateContinua });
    };
    const adv = TM.utModos.elencoCPU(12345, 80, { reforco: 2 });
    TM.utModos.jogar({ modo: "batalha", titulo: "Batalhas · teste", adv, voltar: "ut-batalhas", dif: "mundial", onFim: () => ({}) });
  });
  await p.waitForFunction(() => !!window.__pedBatalha, null, { timeout: 15000 }).catch(() => {});
  const bt = await p.evaluate(() => { TM.matchview.play = window.__playOrig; const pd = window.__pedBatalha; return pd ? JSON.parse(JSON.stringify(pd.partida)) : null; });
  confere("Batalha (Craque Mundial): o pedido com a dificuldade dela (Difícil) travada e a duração da Config (item 33)", !!bt && bt.dificuldade === "dificil" && bt.ajustesFixos === true && bt.minutosPorTempo === 6, bt);
}

// 6) item 124 — um caso por modo com uma página de ENSAIO no lugar do 3D (TM.tm3d.PASTA; debaixo de golaco/, que o service worker do
// TM deixa ir pela rede — fora dela o sw.js buscava a página sem passar pela rota do Playwright): ela grava o que o pedido trouxe e responde
// como o golaco ('tm3d:pronto' e, 250 ms depois, 'tm3d:sair' {motivo: 'simular'} — o "Simular partida" da tela; 'erro' = a falha do
// 3D; 'parado' = não responde: o X do TM fica à vista). O golaco de verdade, com a tela, está nas seções 1–3 (e no
// golaco/tools/teste-prepartida-tela.mjs E14)
{
  // (a página de ensaio mora em ferramentas/lib/ensaio-3d.mjs: o testar-leilao.mjs --tela e o testar-leilao-online.mjs usam a mesma)
  const { ENSAIO_3D, ROTA_ENSAIO_3D: ROTA_ENSAIO } = await import(path.join(AQUI, "lib/ensaio-3d.mjs"));
  await cx.route(ROTA_ENSAIO, r => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: ENSAIO_3D }));
  const pastaReal = await p.evaluate(() => { const v = TM.tm3d.PASTA; TM.tm3d.PASTA = "golaco/ensaio-3d.html"; return v; });
  await p.evaluate(() => { const s = TM.storage.settings(); s.partidasTela = "tela"; TM.storage.saveSettings(s); });
  // (um quadro que sobrou de um caso que não voltou sai antes do próximo: senão o próximo caso o via como "o quadro abriu")
  const limpa = () => p.evaluate(() => { document.querySelectorAll(".sheet-overlay").forEach(x => x.remove()); if (TM.tm3d.fechar) TM.tm3d.fechar(); });
  // um modo: o início (no TM), o quadro (ou a falta dele), a volta e a tela final do modo
  async function modoEnsaio(nome, { inicia, final, modo = "simular", arg = null, clica = "^(Ver resultado|Pular|Avançar)" }) {
    await limpa();
    await p.evaluate((m) => { localStorage.setItem("ensaio3d:modo", m); localStorage.removeItem("ensaio3d:ultimo"); window.__msgs3d.length = 0; window.__toasts.length = 0; }, modo);
    const n0 = await p.evaluate(() => window.__cfgs.length);
    await p.evaluate(inicia, arg);
    let quadro = false, janela = false;
    for (let i = 0; i < 16 && !quadro; i++) { await p.waitForTimeout(150); const j = await janelaOuQuadro(); quadro = j.quadro; janela = janela || j.janela; }
    const chegou = await ate(final, clica, 80);
    const u = await ultimaPartida();
    const ped = await p.evaluate(() => JSON.parse(localStorage.getItem("ensaio3d:ultimo") || "null"));
    const n1 = await p.evaluate(() => window.__cfgs.length);
    return { nome, quadro, janela, chegou, ped, novaPartida: n1 > n0, ...u };
  }
  const rapida = (k) => { const ids = TM.data.world().leagues[0].clubIds; TM.ui.go("quick-match", { a: TM.engine.teamFromClub(ids[k % ids.length]), b: TM.engine.teamFromClub(ids[(k + 1) % ids.length]) }); };
  const naRapida = () => TM.ui.current() === "quick-result";
  const resumo = e => ({ quadro: e.quadro, janela: e.janela, chegou: e.chegou, msgs: e.msgs, toasts: e.toasts, em3d: e.em3d, placar: e.placar, antes: e.antes, ped: e.ped && { titulo: e.ped.titulo, casa: e.ped.casa, n: [e.ped.nCasa, e.ped.nFora], url: e.ped.url } });

  let e = await modoEnsaio("Partida rápida", { inicia: rapida, arg: 3, final: naRapida });
  confere("item 124 · Partida rápida: o Jogar abre o 3D (sem a janela) e o Simular volta ao lance a lance do TM com o result de sempre", e.quadro && !e.janela && e.chegou && e.novaPartida && simulouNoTM(e), resumo(e));
  confere("item 124: o quadro leva os parâmetros dos testes (TM.tm3d.PARAMS) depois do ?tm=", !!e.ped && /^\?tm=[^&]+&prepartida=1$/.test(e.ped.url || ""), e.ped && e.ped.url);

  e = await modoEnsaio("Arena · Chefão", { inicia: (id) => TM.ui.go("arena-boss", { clubId: id }), arg: await p.evaluate(() => TM.data.world().leagues[0].clubIds[5]),
    final: () => [...document.querySelectorAll(".sheet-title")].some(x => /LENDAS|empate|Lendas venceram/i.test(x.textContent)) });
  confere("item 124 · Arena (Chefão das Lendas): o Jogar abre o 3D e o Simular volta ao TM, que simula o result de sempre", e.quadro && !e.janela && e.chegou && simulouNoTM(e), resumo(e));
  confere("revisão A3: o título vai ao 3D sem o emoji do TM (\"👑 Chefão das Lendas\" → \"Chefão das Lendas\"; o conversor de ícones não alcança o quadro)", !!e.ped && e.ped.titulo === "Chefão das Lendas", e.ped && e.ped.titulo);

  e = await modoEnsaio("Ultimate · Batalha", {
    inicia: () => { const adv = TM.utModos.elencoCPU(777, 78, { reforco: 1 }); TM.utModos.jogar({ modo: "batalha", titulo: "Batalhas · ensaio", adv, voltar: "ut-batalhas", dif: "pro", onFim: () => ({}) }); },
    final: () => !!document.querySelector(".utm-res") });
  confere("item 124 · Ultimate (Batalha de Elenco): o Jogar abre o 3D e o Simular volta ao TM, que simula o result de sempre", e.quadro && !e.janela && e.chegou && simulouNoTM(e), resumo(e));

  e = await modoEnsaio("Partida de Base (14)", {
    inicia: () => { const c = TM.storage.coachCareer(); c.youth = TM.comp.generateYouth(c.teamId); TM.storage.saveCoachCareer(c); TM.ui.go("coach-youth-match"); },
    final: () => TM.ui.current() === "coach-match" });
  confere("item 124 · Partida de Base com ≥ 11 (FILA 39): agora abre o 3D (o time Sub-19 no pedido) e o Simular volta ao TM", e.quadro && !e.janela && e.chegou && simulouNoTM(e) && !!e.ped && /Sub-19/.test(e.ped.casa || "") && e.ped.nCasa >= 11, resumo(e));
  e = await modoEnsaio("Partida de Base (8)", {
    inicia: () => { const c = TM.storage.coachCareer(); c.youth = TM.comp.generateYouth(c.teamId).slice(0, 8); TM.storage.saveCoachCareer(c); TM.ui.go("coach-youth-match"); },
    final: () => TM.ui.current() === "coach-match" });
  confere("item 124 · Partida de Base com < 11 (a tela permite 7): sem 3D, o 2D de sempre", !e.quadro && !e.janela && e.chegou && !e.em3d, resumo(e));

  e = await modoEnsaio("Rumo ao Estrelato (Simular)", {
    inicia: () => {
      const c = TM.rae.carreira(); c.status = "intocavel";
      if (c.semana) { c.semana.plano = new Array(c.semana.dias).fill("descanso"); c.semana.fechada = true; }
      TM.rae.salva(c); TM.ui.go("rae-jogo");
      const b = [...document.querySelectorAll("button")].find(x => /Jogar a partida/.test(x.textContent)); if (b) b.click();
    },
    final: () => !!document.querySelector(".rae-res"), clica: "^(Ver resultado|Pular)" });
  const raeSub = await p.evaluate(() => [...document.querySelectorAll(".rae-res-s")].map(x => x.textContent));
  confere("item 124 · Rumo ao Estrelato titular: o Jogar a partida abre o 3D (o meu jogador no pedido) e o Simular volta à simulação do Estrelato (sem \"Partida jogada em 3D\")",
    e.quadro && !e.janela && e.chegou && e.msgs.includes("tm3d:sair/simular") && !e.msgs.some(m => m.indexOf("tm3d:fim") === 0) && !!e.ped && !!e.ped.controle && e.ped.controle.tmId === "rae-me"
      && !raeSub.includes("Partida jogada em 3D") && !e.toasts.some(t => /Partida simulada/.test(t)), { ...resumo(e), controle: e.ped && e.ped.controle, raeSub });

  // revisão A2: o Rumo ao Estrelato titular com a falha do 3D ('erro': o aviso e a simulação dele, sem "Partida jogada em 3D"; o quadro
  // pelo tm3d:pronto — a página de ensaio responde em 250 ms e a sondagem do quadro a cada 150 ms às vezes não o via) e com
  // "Sempre simular" na Config (sem quadro). O sem WebGL 2 dele vem logo antes dos da Partida rápida (o aviso é UM por sessão)
  const estrelato = () => {
    const c = TM.rae.carreira(); c.status = "intocavel";
    if (c.semana) { c.semana.plano = new Array(c.semana.dias).fill("descanso"); c.semana.fechada = true; }
    TM.rae.salva(c); TM.ui.go("rae-jogo");
    const b = [...document.querySelectorAll("button")].find(x => /Jogar a partida/.test(x.textContent)); if (b) b.click();
  };
  const raeRes = () => !!document.querySelector(".rae-res");
  const subRae = () => p.evaluate(() => [...document.querySelectorAll(".rae-res-s")].map(x => x.textContent));
  e = await modoEnsaio("Rumo ao Estrelato (falha)", { inicia: estrelato, final: raeRes, modo: "erro", clica: "^(Ver resultado|Pular)" });
  const subErro = await subRae();
  confere("revisão A2 · Rumo ao Estrelato: a falha do 3D (tm3d:sair \"erro\") avisa \"O 3D não abriu: partida simulada.\" e o Estrelato simula (sem \"Partida jogada em 3D\")",
    e.msgs.includes("tm3d:pronto") && e.chegou && e.msgs.includes("tm3d:sair/erro") && e.toasts.some(t => /O 3D não abriu/.test(t)) && !subErro.includes("Partida jogada em 3D"), { ...resumo(e), subErro });
  await p.evaluate(() => { const s = TM.storage.settings(); s.partidasTela = "simular"; TM.storage.saveSettings(s); });
  e = await modoEnsaio("Rumo ao Estrelato (Sempre simular)", { inicia: estrelato, final: raeRes, clica: "^(Ver resultado|Pular)" });
  await p.evaluate(() => { const s = TM.storage.settings(); s.partidasTela = "tela"; TM.storage.saveSettings(s); });
  confere("revisão A2 · Rumo ao Estrelato: com \"Sempre simular\" o titular não abre o 3D (a simulação dele)", !e.quadro && !e.janela && e.chegou && !e.msgs.length, resumo(e));

  // a Partida rápida (dono, 10/11: "não aparece a opção de jogar"; o "Simular direto" simulava sem a tela): escolhidos os dois
  // times, o "Jogar" abre a tela antes do jogo do 3D (o Simular dela volta ao lance a lance do TM) e o "Simular direto" saiu
  const pelaEscolha = async (k) => {
    const ids = TM.data.world().leagues[0].clubIds, fila = [ids[k], ids[k + 1]], orig = TM.ui.pickTeam;
    TM.ui.pickTeam = (o) => o.onPick(fila.shift());
    TM.ui.go("quick");
    await new Promise(r => setTimeout(r, 300));
    document.querySelector(".chosen-team").click();
    await new Promise(r => setTimeout(r, 300));
    [...document.querySelectorAll(".chosen-team")][1].click();
    await new Promise(r => setTimeout(r, 300));
    TM.ui.pickTeam = orig;
    const txt = [...document.querySelectorAll(".actions button")].map(x => x.textContent.trim().replace(/^▶\s*/, ""));
    window.__botoesRapida = txt;
    const b = [...document.querySelectorAll(".actions button")].find(x => x.textContent.trim().replace(/^▶\s*/, "") === "Jogar");
    if (b) b.click();
  };
  e = await modoEnsaio("Partida rápida (a escolha dos times)", { inicia: pelaEscolha, arg: 6, final: naRapida });
  const botoesRapida = await p.evaluate(() => window.__botoesRapida || []);
  const semEsc = await p.evaluate(() => { const c = (window.__cfgs[window.__cfgs.length - 1] || {}).cfg || {}; return !c.sem3d; });
  confere("Partida rápida (10/11): escolhidos os times, o \"Jogar\" abre a tela antes do jogo do 3D (sem a janela) e o Simular dela volta ao lance a lance do TM; o \"Simular direto\" saiu",
    e.quadro && !e.janela && e.chegou && e.novaPartida && semEsc && simulouNoTM(e) && botoesRapida.includes("Jogar") && !botoesRapida.some(t => /Simular direto/.test(t)),
    { ...resumo(e), botoesRapida, semEsc });

  // a falha do 3D ('tm3d:sair' {motivo: 'erro'}): o aviso e a simulação de sempre; o "Simular" da tela fica calado (acima)
  e = await modoEnsaio("Falha do 3D", { inicia: rapida, arg: 5, final: naRapida, modo: "erro" });
  confere("item 124: a falha do 3D (tm3d:sair \"erro\") avisa \"O 3D não abriu: partida simulada.\" e o TM simula o result de sempre",
    e.quadro && e.chegou && e.msgs.includes("tm3d:sair/erro") && e.toasts.some(t => /O 3D não abriu/.test(t)) && !e.em3d && !!e.placar && e.placar.join() === (e.antes || []).join(), resumo(e));

  // o X "Voltar e simular" do TM com o 3D ainda abrindo: a confirmação POR CIMA do quadro (o ponto do meio dela e o do botão são dela)
  // e o "Simular" dela volta ao lance a lance sem resultado 3D
  await limpa();
  await p.evaluate(() => { localStorage.setItem("ensaio3d:modo", "parado"); window.__msgs3d.length = 0; window.__toasts.length = 0; });
  await p.evaluate(rapida, 7);
  await p.waitForTimeout(800);
  const x0 = await p.evaluate(() => { const b = document.querySelector(".tm3d-sair"); return { x: !!b && getComputedStyle(b).display !== "none", titulo: b ? b.title : null, aviso: ((document.querySelector(".tm3d-aviso") || {}).textContent || "").trim() }; });
  await p.evaluate(() => { const b = document.querySelector(".tm3d-sair"); if (b) b.click(); });
  await p.waitForTimeout(400);
  const xs = await p.evaluate(() => {
    const sh = document.querySelector(".sheet-overlay .sheet"); if (!sh) return null;
    const r = sh.getBoundingClientRect(), no = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const bt = [...sh.querySelectorAll("button")].find(b => !b.classList.contains("cancel"));
    const rb = bt.getBoundingClientRect(), cx = rb.left + rb.width / 2, cy = rb.top + rb.height / 2, nb = document.elementFromPoint(cx, cy);
    return { titulo: (sh.querySelector(".sheet-title") || {}).textContent, msg: (sh.querySelector(".sheet-msg") || {}).textContent, botao: bt.textContent,
      porCima: !!no && sh.contains(no), noBotao: !!nb && (nb === bt || bt.contains(nb)), cx, cy, noMeio: no ? (no.className || no.tagName) : null };
  });
  await print("06-x-confirmacao");
  if (xs) await p.mouse.click(xs.cx, xs.cy);
  const xFim = await ate(naRapida, "^(Ver resultado|Pular|Avançar)", 80);
  const ux = await ultimaPartida();
  confere("item 124 (E5): o X \"Voltar e simular\" com o 3D abrindo — a confirmação \"Sair do 3D?\" POR CIMA do quadro (o toque chega ao botão \"Simular\")",
    x0.x && x0.titulo === "Voltar e simular" && /Abrindo o estádio 3D/.test(x0.aviso) && !!xs && xs.titulo === "Sair do 3D?" && xs.porCima && xs.noBotao && xs.botao === "Simular" && /lance a lance/.test(xs.msg || ""), { x0, xs });
  confere("item 124 (E5): o \"Simular\" da confirmação fecha o 3D e o TM simula o result de sempre, calado", !!xs && xs.noBotao && xFim && !ux.em3d && !!ux.placar && ux.placar.join() === (ux.antes || []).join() && !ux.toasts.some(t => /Partida simulada|O 3D não abriu/.test(t)) && !ux.msgs.some(m => m.indexOf("tm3d:fim") === 0), ux);

  // "Sempre simular" escolhido NA Config (depois da migração) vale: o Jogar não abre o 3D
  await limpa();
  await p.evaluate(() => TM.ui.go("settings"));
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const st = [...document.querySelectorAll(".setting")].find(x => /Partidas do seu time/.test(x.textContent));
    const b = st && [...st.querySelectorAll(".seg-btn")].find(x => /Sempre simular/.test(x.textContent)); if (b) b.click();
    const sv = [...document.querySelectorAll("button")].find(x => /^Salvar$/.test(x.textContent.trim())); if (sv) sv.click();
  });
  const pref = await p.evaluate(() => ({ pref: TM.tm3d.preferencia ? TM.tm3d.preferencia() : null, salvo: TM.storage.settings().partidasTela || null }));
  e = await modoEnsaio("Sempre simular", { inicia: rapida, arg: 9, final: naRapida });
  confere("item 124: \"Sempre simular\" escolhido na Config (partidasTela) vale — o Jogar não abre o 3D e o TM simula o result de sempre", pref.pref === "simular" && pref.salvo === "simular" && !e.quadro && !e.janela && e.chegou && !e.em3d && !!e.placar && e.placar.join() === (e.antes || []).join(), { pref, ...resumo(e) });
  await p.evaluate(() => { const s = TM.storage.settings(); s.partidasTela = "tela"; TM.storage.saveSettings(s); });

  // sem WebGL 2: simula como hoje, com UM aviso por sessão
  await p.evaluate(() => { window.__gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { if (t === "webgl2") return null; return window.__gc.apply(this, arguments); }; });
  const w0 = await modoEnsaio("Sem WebGL 2 (Estrelato)", { inicia: estrelato, final: raeRes, clica: "^(Ver resultado|Pular)" });
  const w1 = await modoEnsaio("Sem WebGL 2", { inicia: rapida, arg: 11, final: naRapida });
  const w2 = await modoEnsaio("Sem WebGL 2 (2ª)", { inicia: rapida, arg: 13, final: naRapida });
  await p.evaluate(() => { HTMLCanvasElement.prototype.getContext = window.__gc; });
  const av = [w0, w1, w2].map(w => w.toasts.filter(t => /WebGL 2/.test(t)));
  confere("item 124: sem WebGL 2 o Jogar simula (sem quadro nem janela) e avisa uma vez só por sessão — o Estrelato titular também passa pelo aviso (revisão A2)",
    [w0, w1, w2].every(w => !w.quadro && !w.janela && w.chegou && !w.em3d) && av[0].length === 1 && av[1].length === 0 && av[2].length === 0, { av, w0: resumo(w0), w1: resumo(w1), w2: resumo(w2) });

  // revisão A8: a confirmação do TM FORA do 3D abaixo do PC (960×540, deitado): o fundo na tela toda e a folha no meio — a regra .modal
  // (o cartão de 380 px) a prendia no canto esquerdo
  await limpa();
  await p.evaluate(() => TM.ui.confirm("Confirmação de teste", "Texto da confirmação.", "Ok", () => {}));
  await p.waitForTimeout(300);
  const cf = await p.evaluate(() => {
    const o = document.querySelector(".sheet-overlay.modal"), sh = o && o.querySelector(".sheet");
    if (!o || !sh) return null;
    // (a entrada dela é animada — sheetUp, 30 px —: mede o lugar final; o relógio das animações do Chromium sem GPU atrasa com a máquina carregada)
    for (const a of document.getAnimations ? document.getAnimations() : []) { try { if (o.contains(a.effect && a.effect.target)) a.finish(); } catch (e) { /* infinita */ } }
    const ro = o.getBoundingClientRect(), rs = sh.getBoundingClientRect();
    const r = { w: innerWidth, h: innerHeight, fundo: [Math.round(ro.left), Math.round(ro.width)], folha: [Math.round(rs.left), Math.round(rs.top), Math.round(rs.width), Math.round(rs.height)] };
    o.remove();
    return r;
  });
  confere("revisão A8: a confirmação fora do 3D em 960×540 — o fundo na largura toda e a folha no meio (± 2 px)", !!cf && cf.fundo[0] === 0 && cf.fundo[1] === cf.w
    && Math.abs(cf.folha[0] + cf.folha[2] / 2 - cf.w / 2) <= 2 && Math.abs(cf.folha[1] + cf.folha[3] / 2 - cf.h / 2) <= 2, cf);

  // item 118 do GOLAÇO: o TM lê a dificuldade e a duração que o 3D devolve. A página de ensaio termina com o resultado ('fim', 2 × 1
  // para a casa) e, com localStorage["ensaio3d:ajustes"], devolve o nível e a duração: "pedido" = os do pedido (como o golaco quando a
  // pessoa joga o jogo inteiro no nível dele) ou um objeto (um 3D que devolvesse outro). Rivais com a Config no Lenda (5 min) e no
  // Fácil (3 min): as moedas da partida × 1,5 e × 0,75 e o XP da temporada também (310 → 465 e 233), o result com dificuldade3d e
  // minutos3d e a última linha da partida com o nível e a duração. A Batalha Lendário: com o 3D no Lendário, as moedas dele (400 ×
  // 3,2); com o 3D devolvendo o Fácil (um 3D sem a trava), as do Amador (400 × 1,0). Na base as moedas e o XP não mudam e a linha não
  // diz o nível
  {
    const notasUt = () => p.evaluate(() => [...document.querySelectorAll(".utm-nota")].map(x => x.textContent.trim()));
    const num = t => { const m = /\+([\d.]+)/.exec(t || ""); return m ? +m[1].replace(/\./g, "") : null; };
    const doResult = () => p.evaluate(() => { const c = (window.__cfgs[window.__cfgs.length - 1] || {}).cfg || {}, r = c.result || {}; return { d: r.dificuldade3d || null, m: r.minutos3d || null, fim: ((r.events || []).find(x => x.type === "full") || {}).text || "" }; });
    const cfg3d = (dif, min, aj) => p.evaluate(([d, mm, a]) => { const s = TM.storage.settings(); s.difficulty = d; s.tempo3d = mm; TM.storage.saveSettings(s); localStorage.setItem("ensaio3d:ajustes", a); localStorage.setItem("ensaio3d:placar", "2-1"); }, [dif, min, aj]);
    const rivais = async (dif, min) => {
      await cfg3d(dif, min, "pedido");
      const win = await p.evaluate(() => TM.ut._i.divInfo(TM.ut.state().riv.div).win);
      const e = await modoEnsaio("Ultimate · Rivais (" + dif + ")", { modo: "fim", clica: "^(Ver resultado|Pular|Avançar)",
        inicia: () => { TM.ui.go("ut-rivals"); setTimeout(() => { const b = [...document.querySelectorAll("button")].find(x => /^Jogar partida$/.test(x.textContent)); if (b) b.click(); }, 400); },
        final: () => !!document.querySelector(".utm-res") });
      const ns = await notasUt(), u = await doResult();
      return { chegou: e.chegou, em3d: e.em3d, msgs: e.msgs, win, ns, u, moedas: num(ns.find(t => / moedas$/.test(t))), xp: num(ns.find(t => /XP da temporada/.test(t))) };
    };
    const rL = await rivais("lenda", 5);
    confere("item 118 · Rivais jogada em 3D no Lenda (5 min): o result com dificuldade3d \"lenda\" e minutos3d 5, a última linha \"(partida jogada em 3D: Lenda, 2 × 5 min)\", as moedas da partida × 1,5 e o XP da temporada × 1,5 (465)",
      rL.chegou && rL.em3d && rL.u.d === "lenda" && rL.u.m === 5 && /\(partida jogada em 3D: Lenda, 2 × 5 min\)$/.test(rL.u.fim) && rL.moedas === Math.round(rL.win * 1.5) && rL.xp === 465
        && rL.ns.some(t => /Jogada em 3D no Lenda/.test(t)), rL);
    const rF = await rivais("facil", 3);
    confere("item 118 · Rivais jogada em 3D no Fácil (3 min): as moedas × 0,75 e o XP × 0,75 (233), o result com \"facil\" e 3",
      rF.chegou && rF.em3d && rF.u.d === "facil" && rF.u.m === 3 && rF.moedas === Math.round(rF.win * 0.75) && rF.xp === 233, rF);
    const batalha = async (aj) => {
      await cfg3d("normal", 4, aj);
      await p.evaluate(() => { const s = TM.ut.state(); s.batDif = "lenda"; TM.ut.save(); });
      const e = await modoEnsaio("Ultimate · Batalha (Lendário)", { modo: "fim", clica: "^(Ver resultado|Pular|Avançar)",
        inicia: () => { TM.ui.go("ut-batalhas"); setTimeout(() => { const b = [...document.querySelectorAll("button")].find(x => /^Jogar$/.test(x.textContent.trim())); if (b) b.click(); }, 400); },
        final: () => !!document.querySelector(".utm-res") });
      const ns = await notasUt(), u = await doResult();
      const ped = await p.evaluate(() => JSON.parse(localStorage.getItem("ensaio3d:ultimo") || "null"));
      return { chegou: e.chegou, em3d: e.em3d, ns, u, moedas: num(ns.find(t => / moedas$/.test(t))), pts: ns.find(t => /pontos nas Batalhas/.test(t)) || null, pedido: ped && ped.partida };
    };
    const bL = await batalha("pedido");
    confere("item 118 · Batalha Lendário jogada em 3D no Lendário (o pedido travado no Lenda): as moedas do Lendário (400 × 3,2 = 1 280)",
      bL.chegou && bL.em3d && !!bL.pedido && bL.pedido.dificuldade === "lenda" && bL.pedido.ajustesFixos && bL.u.d === "lenda" && bL.moedas === 1280, bL);
    const bF = await batalha(JSON.stringify({ dificuldade: "facil", minutosPorTempo: 4 }));
    confere("item 118 · Batalha Lendário com o 3D devolvendo o Fácil (um 3D sem a trava): os pontos e as moedas pelo Amador (400 × 1,0), o registro \"(Amador)\"",
      bF.chegou && bF.em3d && bF.u.d === "facil" && bF.moedas === 400 && !!bF.pts && await p.evaluate(() => { const b = TM.ut.state().bat; return Object.values(b.feitos).concat(Object.values(b.dia)).some(x => /\(Amador\)/.test(x.r)); }), bF);
    await p.evaluate(() => { const s = TM.storage.settings(); s.difficulty = "normal"; s.tempo3d = 4; TM.storage.saveSettings(s); localStorage.removeItem("ensaio3d:ajustes"); localStorage.removeItem("ensaio3d:placar"); });
  }

  await limpa();
  await p.evaluate((v) => { TM.tm3d.PASTA = v; localStorage.removeItem("ensaio3d:modo"); localStorage.removeItem("ensaio3d:ultimo"); }, pastaReal);
  await cx.unroute(ROTA_ENSAIO);
}

// 7) o Modo Leilão (PR 4; PLANO-LEILAO.md §3.6): o "Jogar" do jogo contra um bot abre o GOLAÇO de verdade com o time do leilão — 11
// SEM banco — (o pedido 11 + 11 e o mundo 11 × 11), a duração e a dificuldade da SALA (3 min, Difícil) travadas, mando neutro, o
// empate que continua (o mata-mata) e os escudos desenhados do leilão; o 3D aberto marca o abriu; "Simular o resto" leva ao tm3d:fim
// e o resultado do 3D fica gravado (feito '3d') ANTES de o 2D mostrar o placar, sem o botão de pausa. Pela sessão do leilão (o leilão
// do treino com 1 bot passa sozinho, a ×40; as telas dele estão no testar-leilao.mjs --tela)
{
  await p.evaluate(async () => {
    const s = TM.storage.settings(); s.partidasTela = "tela"; TM.storage.saveSettings(s);
    TM.leilaoSessao.acelerar(40);
    window.__SL = await TM.leilaoSessao.criarTreino({ liga: "br", bots: 1, formato: "mata", tempo: 10, duracao3d: 3, dificuldade3d: "dificil", mundo: TM.data.mundoBase() });
    TM.ui.go("leilao-lote");
  });
  const esc = await ate(() => !!(window.__SL.sala && window.__SL.sala.meta.estado === "escalacao"), null, 240);
  await p.evaluate(() => { window.__SL.acelerar(1); return window.__SL.prontoEscalacao(true); });
  await p.evaluate(() => TM.ui.go("leilao-camp"));
  const podeJ = await ate(() => { const c = window.__SL.ver().camp; return !!(c && c.meuJogo && c.meuJogo.podeJogar && document.querySelector(".lei-jogar:not([disabled])")); }, null, 60);
  // o que a página vê: o gravar3d (quando respondeu) e a 1ª vez que o placar do 2D aparece
  const id = await p.evaluate(() => {
    const S = window.__SL, W = window.__lei3d = { gravados: [], vista: null };
    const g3 = S.gravar3d;
    S.gravar3d = function () { const a = arguments; return g3.apply(S, a).then(r => { W.gravados.push({ t: performance.now(), origem: a[2], e: r && r.jogo ? r.jogo.e : null }); return r; }); };
    new MutationObserver(() => { const sc = document.querySelector(".screen.is-active .live-score"); if (sc && !W.vista) W.vista = { t: performance.now(), rota: TM.ui.current(), pausa: [...document.querySelectorAll(".screen.is-active button")].some(b => /Pausar/.test(b.textContent)) }; })
      .observe(document.body, { subtree: true, childList: true });
    // (a hora do tm3d:fim — o "Voltar ao Total Match" do 3D: o resultado já tem de estar gravado desde o apito)
    addEventListener("message", e => { if (e.data && e.data.tipo === "tm3d:fim" && W.fim == null) W.fim = performance.now(); });
    const id = window.__leiId = S.ver().camp.meuJogo.id, b = document.querySelector(".lei-jogar");
    if (b) b.click();
    return id;
  });
  const fr = podeJ ? await espera3d() : null;
  let ped = null, abriu = null, r = null;
  if (fr) {
    ped = await fr.evaluate(() => {
      const g = window.__golaco, P = g.tm.pedido, m = g.mundo;
      return { n: [P.home.players.length, P.away.players.length], jogadores: [0, 1].map(t => m.jogadores.filter(j => j.time === t).length), partida: P.partida,
        escudos: [P.home.identidade.escudoTipo, P.away.identidade.escudoTipo], ticks: m.partida.ticksPorTempo, dif: m.dificuldade || "normal" };
    });
    abriu = await p.evaluate(i => { const j = window.__SL.jogos[i]; return !!(j && j.e === "reservado" && j.modo === "3d" && j.abriu != null); }, id);
    await abaDaTela(fr, "jogar");
    await fr.waitForFunction(() => !window.__golaco.prepartida.aberta && window.__golaco.mundo.tick > 0, null, { timeout: 30000 }).catch(() => {});
    r = await simulaEVolta(fr);
  }
  const feito = await ate(() => { const j = window.__SL.jogos[window.__leiId]; return !!(j && j.e === "feito") && !!window.__lei3d.vista; }, null, 60);
  const g = await p.evaluate(i => { const j = window.__SL.jogos[i]; return j ? { e: j.e, fim: j.fim, em3d: !!(j.res && j.res.em3d), score: j.res && j.res.score, alterada: !!window.__SL.ver().alterada } : null; }, id);
  const W = await p.evaluate(() => window.__lei3d);
  await print("07-leilao-2d");
  confere("Leilão (PR 4): o Jogar abre o GOLAÇO com o time de 11 sem banco — o pedido 11 + 11 e o mundo 11 × 11 —, 3 min por tempo (10 800 ticks) e Difícil travados, mando neutro, o empate que continua no mata-mata, os escudos desenhados; o 3D aberto marca o abriu",
    esc && podeJ && !!ped && ped.n.join() === "11,11" && ped.jogadores.join() === "11,11" && ped.ticks === 10800 && ped.dif === "dificil" && ped.partida.minutosPorTempo === 3 && ped.partida.dificuldade === "dificil"
    && ped.partida.ajustesFixos === true && ped.partida.neutro === true && ped.partida.empateContinua === true && ped.escudos.every(t => t === "ultimate") && abriu
    // (o Overall à mostra: o pedido sem o campo das notas escondidas — PR 6)
    && ped.partida.notasOcultas === undefined, { esc, podeJ, ped, abriu });
  confere("Leilão (PR 4): \"Simular o resto\" → o apito → o resultado do 3D gravado JÁ NO APITO (antes do tm3d:fim do \"Voltar ao Total Match\"; feito '3d', o placar do 3D) e antes de o 2D mostrar o placar, sem o botão de pausa; a sala confere (não congela)",
    !!r && feito && !!g && g.fim === "3d" && g.em3d && g.score[0] === r.res.homeGoals && g.score[1] === r.res.awayGoals && !g.alterada
    && W.gravados.length >= 1 && W.gravados.every(x => x.origem === "3d" && x.e === "feito") && W.fim != null && W.gravados[0].t < W.fim && W.gravados[0].t <= W.vista.t && !W.vista.pausa, { feito, g, res3d: r && { h: r.res.homeGoals, a: r.res.awayGoals }, W });
  await p.evaluate(() => { const S = TM.leilaoSessao.atual(); if (S) S.parar(); TM.ui.go("modes"); });
}

// 8) as notas escondidas do Modo Leilão (PR 6; PLANO-LEILAO.md §3.6): um treino com o Overall escondido; o Jogar abre o GOLAÇO de
// verdade com partida.notasOcultas no pedido e o 3D esconde as notas SÓ na tela — a tela antes do jogo (as fichas com "?" e a
// raridade neutra, o canto sem o GERAL, a lista do leitor de tela sem nota nem geral), o Editar time do Personalizar (as cartas com
// "?", sem a nota do time nem os números da carta) e a pausa (nada de nota) —; o resultado volta e é gravado como sempre (com 1 bot
// o jogo é a final: no fim dele o campeonato acaba e as notas aparecem — a revelação da decisão 13)
{
  await p.evaluate(async () => {
    TM.leilaoSessao.acelerar(40);
    window.__SL = await TM.leilaoSessao.criarTreino({ liga: "it", bots: 1, formato: "mata", tempo: 10, duracao3d: 3, overall: "escondido", mundo: TM.data.mundoBase() });
    TM.ui.go("leilao-lote");
  });
  const esc = await ate(() => !!(window.__SL.sala && window.__SL.sala.meta.estado === "escalacao"), null, 240);
  await p.evaluate(() => { window.__SL.acelerar(1); return window.__SL.prontoEscalacao(true); });
  await p.evaluate(() => TM.ui.go("leilao-camp"));
  const podeJ = await ate(() => { const c = window.__SL.ver().camp; return !!(c && c.meuJogo && c.meuJogo.podeJogar && document.querySelector(".lei-jogar:not([disabled])")); }, null, 60);
  const id = await p.evaluate(() => { const id = window.__leiId = window.__SL.ver().camp.meuJogo.id, b = document.querySelector(".lei-jogar"); if (b) b.click(); return id; });
  const fr = podeJ ? await espera3d() : null;
  let tela = null, ed = null, pausa = null, r = null;
  // o texto que entrega a nota: "nota 78", "geral 81", "GERAL 81", "Nota do time" com número
  const VAZA = "/\\b(nota|geral)\\s*\\d/i";
  if (fr) {
    await fr.waitForFunction(() => window.__golaco.prepartida && window.__golaco.prepartida.aberta && document.querySelectorAll("#prepartida .pp-ficha").length >= 11, null, { timeout: 30000 }).catch(() => {});
    tela = await fr.evaluate(vz => {
      const rx = new Function("return " + vz)(), g = window.__golaco, fs = [...document.querySelectorAll("#prepartida .pp-ficha")];
      return { pedido: g.tm.pedido.partida.notasOcultas, pagina: g.notasOcultas, fichas: fs.length, notas: [...new Set(fs.map(f => f.querySelector(".pp-nota").textContent))], raridades: [...new Set(fs.map(f => [...f.classList].find(c => /^r-/.test(c))))],
        geral: document.querySelectorAll("#prepartida .pp-geral, #prepartida .pp-est").length, lista: rx.test((document.querySelector("#prepartida .pp-lista") || {}).textContent || ""),
        texto: rx.test(document.getElementById("prepartida").innerText) };
    }, VAZA);
    await print("08-leilao-oculto-tela");
    // o Personalizar abre o Editar time (antes do jogo)
    await abaDaTela(fr, "personalizar");
    await fr.waitForFunction(() => document.querySelectorAll("#editar-time .carta").length >= 11, null, { timeout: 30000 }).catch(() => {});
    await fr.waitForTimeout(400);
    ed = await fr.evaluate(vz => {
      const rx = new Function("return " + vz)(), raiz = document.getElementById("editar-time"), cs = [...raiz.querySelectorAll(".carta")];
      const c0 = raiz.querySelector(".carta.no-campo"); if (c0) c0.click();
      const info = (raiz.querySelector(".ed-info") || raiz).innerText;
      const aria = cs.map(c => c.getAttribute("aria-label") || "").join(" | ");
      return { cartas: cs.length, notas: [...new Set(cs.map(c => (c.querySelector(".c-nota") || {}).textContent.replace(/[°]/g, "")))], cab: (raiz.querySelector("[data-ed-nota]") || {}).innerHTML,
        numeros: raiz.querySelectorAll(".ed-numeros").length, texto: rx.test(raiz.innerText) || rx.test(info), aria: rx.test(aria) };
    }, VAZA);
    await print("08-leilao-oculto-editor");
    await fr.evaluate(() => { const b = document.querySelector('#editar-time [data-ed="voltar"]'); if (b) b.click(); });
    await fr.waitForTimeout(600);
    await abaDaTela(fr, "jogar");
    await fr.waitForFunction(() => !window.__golaco.prepartida.aberta && window.__golaco.mundo.tick > 0, null, { timeout: 30000 }).catch(() => {});
    await fr.waitForTimeout(500);
    pausa = await fr.evaluate(vz => {
      const rx = new Function("return " + vz)();
      window.__golaco.abrirMenu();
      const m = document.getElementById("menu"), txt = m ? m.innerText : "";
      const c = document.querySelector('#menu [data-cmd="continuar"]'); if (c) c.click();
      return { aberto: !!txt, texto: rx.test(txt), notas: document.querySelectorAll("#menu .pp-nota, #menu .c-nota").length };
    }, VAZA);
    r = await simulaEVolta(fr);
  }
  const feito = await ate(() => { const j = window.__SL.jogos[window.__leiId]; return !!(j && j.e === "feito"); }, null, 60);
  const g = await p.evaluate(i => { const j = window.__SL.jogos[i], V = window.__SL.ver(); return j ? { e: j.e, fim: j.fim, alterada: !!V.alterada, oc: V.notasOcultas, campFim: !!(V.camp && V.camp.fim), rev: V.revelados } : null; }, id);
  confere("Leilão (PR 6): o Overall escondido vai ao GOLAÇO (partida.notasOcultas) e a tela antes do jogo mostra as 11 fichas com '?' e a raridade neutra, sem o GERAL nem as estrelas e sem nota na lista do leitor de tela",
    esc && podeJ && !!tela && tela.pedido === true && tela.pagina === true && tela.fichas === 11 && tela.notas.join() === "?" && tela.raridades.join() === "r-n" && tela.geral === 0 && !tela.lista && !tela.texto, { esc, podeJ, tela });
  confere("Leilão (PR 6): o Editar time (o Personalizar) com as cartas em '?', sem a nota do time, os números da carta e nota nenhuma no texto e nos rótulos; a pausa sem nota",
    !!ed && ed.cartas >= 11 && ed.notas.join() === "?" && !ed.cab && !ed.numeros && !ed.texto && !ed.aria && !!pausa && pausa.aberto && !pausa.texto && !pausa.notas, { ed, pausa });
  confere("Leilão (PR 6): o jogo do 3D com as notas escondidas volta e é gravado como sempre (feito '3d'); era a final: o campeonato acabou e as notas aparecem",
    !!r && feito && !!g && g.fim === "3d" && !g.alterada && g.campFim && g.oc === false && Array.isArray(g.rev) && g.rev.every(Boolean), { g, res: r && r.res && [r.res.homeGoals, r.res.awayGoals] });
  await p.evaluate(() => { const S = TM.leilaoSessao.atual(); if (S) S.parar(); TM.ui.go("modes"); });
}

// 9) o Rumo ao Estrelato no BANCO (item 38 da FILA do GOLAÇO; contrato "Ponte com o Total Match", "O Rumo ao Estrelato no banco"):
// "Você começa no banco" (o alternativo que entra: o sorteio do técnico preso em 0,9 — entra aos 90 − 37 = 53') abre o 3D com o
// pedido controle {tmId: "rae-me", entraMin: 53}; a tela antes do jogo sem Personalizar e sem a ficha VOCÊ (ele não está entre os
// 11); no jogo ele fica fora de campo com a trava e o controle já dele, a pausa troca o "Simular o resto" pelo "Avançar até entrar"
// (você entra aos 53') e a faixa "Você está no banco" aparece com a bola rolando; o "Avançar até entrar" anda sem desenhar até o
// minuto (a troca na fila) e ele entra na parada seguinte, controlado; o resultado volta com jogador.entrou e o Estrelato mostra os
// minutos jogados (90 − o minuto da entrada) e "Partida jogada em 3D". Na main o Jogar a partida do banco simula (sem quadro)
{
  await p.evaluate(() => {
    if (TM.tm3d.PASTA !== "golaco/index.html") TM.tm3d.PASTA = "golaco/index.html";
    const s = TM.storage.settings(); s.partidasTela = "tela"; s.tempo3d = 4; s.difficulty = "normal"; TM.storage.saveSettings(s);
    const w = TM.data.world();
    TM.rae.cria({ nome: "Caio Banco", pos: "FW", idade: 18, clubId: w.leagues[0].clubIds[3] });
    const c = TM.rae.carreira(); c.status = "alternativo"; c.semana.plano = new Array(c.semana.dias).fill("descanso"); c.semana.fechada = true; TM.rae.salva(c);
    window.__msgs3d.length = 0;
    // (o técnico sorteia: 0,9 = "começa no banco" e entra no 2º tempo com 18 + ⌊0,9 × 22⌋ = 37 minutos para jogar)
    const r = Math.random; Math.random = () => 0.9; try { TM.ui.go("rae-jogo"); } finally { Math.random = r; }
  });
  await p.waitForTimeout(800);
  const titulo = await p.evaluate(() => (document.querySelector(".rae-esc-t") || {}).textContent || "");
  await p.evaluate(() => [...document.querySelectorAll("button")].find(x => /Jogar a partida/.test(x.textContent)).click());
  await p.waitForTimeout(600);
  const jb = await janelaOuQuadro();
  confere("Estrelato no banco (item 38): \"Você começa no banco\" e o Jogar a partida abre o 3D (na main, a simulação)", /começa no banco/.test(titulo) && jb.quadro && !jb.janela, { titulo, ...jb });
  const fb = jb.quadro ? await espera3d() : null;
  if (fb) {
    const t0 = await fb.evaluate(() => {
      const g = window.__golaco, pp = g.prepartida;
      return { abas: pp && pp.estado ? pp.estado.abas : null, voce: document.querySelectorAll("#prepartida .pp-ficha.voce").length, ctl: g.tm.pedido.controle, banco: g.tm.banco,
        trava: g.tm.trava, emCampo: g.mundo.jogadores.some(j => j.id === g.tm.trava), tmId: g.tm.trava != null && g.tm.mapa[g.tm.trava] ? g.tm.mapa[g.tm.trava].tmId : null };
    });
    confere("Estrelato no banco: o pedido com controle {tmId: \"rae-me\", entraMin: 53}; a tela antes do jogo sem Personalizar e sem a ficha VOCÊ; ele no banco (fora de campo) com a trava",
      !!t0.ctl && t0.ctl.tmId === "rae-me" && t0.ctl.entraMin === 53 && (t0.abas || []).join() === "jogar,visao,simular" && t0.voce === 0 && !!t0.banco && t0.banco.minuto === 53
        && t0.banco.fase === "banco" && t0.tmId === "rae-me" && !t0.emCampo, t0);
    await abaDaTela(fb, "jogar");
    await fb.waitForFunction(() => !window.__golaco.prepartida.aberta && window.__golaco.mundo.tick > 0 && window.__golaco.mundo.partida.estado === "jogo", null, { timeout: 60000 }).catch(() => {});
    await fb.waitForFunction(() => { const f = document.getElementById("faixa"); return !!f && !f.hidden && /no banco/i.test(f.textContent); }, null, { timeout: 20000 }).catch(() => {});
    const t1 = await fb.evaluate(() => {
      const g = window.__golaco, f = document.getElementById("faixa"), fb = document.getElementById("faixa-botao");
      const faixa = f && !f.hidden ? { texto: f.innerText.replace(/\s+/g, " "), botao: fb && !fb.hidden ? fb.textContent.trim() : null, cmd: fb ? fb.dataset.cmd : null } : null;
      g.abrirMenu();
      const b = document.getElementById("btn-simular-resto");
      const item = b && !b.hidden ? { texto: b.textContent.trim().replace(/\s+/g, " "), cmd: b.dataset.cmd } : null;
      const edita = [...document.querySelectorAll('#menu [data-cmd="editar-time"]')].some(x => !x.hidden && x.offsetParent !== null);
      const c = document.querySelector('#menu [data-cmd="continuar"]'); if (c) c.click();
      return { faixa, item, edita, ctrl: g.tm.controlado, trava: g.tm.trava, emCampo: g.mundo.jogadores.some(j => j.id === g.tm.trava), ia: !!(g.mundo.iaNaEntrada && g.mundo.iaNaEntrada[g.tm.humano]) };
    });
    confere("Estrelato no banco: com a bola rolando, a faixa \"Você está no banco\" com o \"Avançar até entrar\"; a pausa com o \"Avançar até entrar\" (você entra aos 53') no lugar do Simular o resto e sem Editar time; ele fora de campo, controlado = ele, IA × IA",
      !!t1.faixa && /Você está no banco/i.test(t1.faixa.texto) && /53'/.test(t1.faixa.texto) && t1.faixa.botao === "Avançar até entrar" && t1.faixa.cmd === "avancar-banco"
        && !!t1.item && /^Avançar até entrar/.test(t1.item.texto) && /53'/.test(t1.item.texto) && t1.item.cmd === "avancar-banco" && !t1.edita && t1.ctrl === t1.trava && !t1.emCampo && t1.ia, t1);
    await print("09-estrelato-banco");
    const av = await fb.evaluate(async () => {
      const g = window.__golaco, ok = await g.tm.avancarBanco();
      return { ok, banco: g.tm.banco, minuto: g.estado ? null : null, tick: g.mundo.tick, emCampo: g.mundo.jogadores.some(j => j.id === g.tm.trava), simulando: g.tm.simulando };
    });
    // a parada seguinte: os passos de verdade (a página com a demo pelos dois até ele entrar)
    const ent = await fb.evaluate(() => {
      const g = window.__golaco;
      for (let k = 0; k < 40 && g.tm.banco.fase !== "campo" && g.mundo.partida.estado !== "fim"; k++) g.rodarPassos(300, "demo");
      const j = g.mundo.jogadores.find(x => x.id === g.tm.trava);
      g.abrirMenu();
      const b = document.getElementById("btn-simular-resto"), item = b ? b.textContent.trim().replace(/\s+/g, " ") : null, cmd = b ? b.dataset.cmd : null;
      const c = document.querySelector('#menu [data-cmd="continuar"]'); if (c) c.click();
      return { banco: g.tm.banco, emCampo: !!j, ctrl: g.tm.controlado, trava: g.tm.trava, item, cmd };
    });
    confere("Estrelato no banco: o \"Avançar até entrar\" chega ao minuto do roteiro (a troca na fila, sem desenhar) e ele entra na parada seguinte, controlado; a pausa volta ao Simular o resto",
      av.ok === true && !av.simulando && !!av.banco && (av.banco.fase === "fila" || av.banco.fase === "campo") && ent.banco.fase === "campo" && ent.emCampo && ent.ctrl === ent.trava
        && ent.banco.entrouMin >= 53 && /^Simular o resto/.test(ent.item || "") && ent.cmd === "simular-resto", { av, ent });
    const rb = await simulaEVolta(fb);
    confere("Estrelato no banco: o resultado leva jogador.entrou (o minuto da entrada) e a nota dele", !!(rb.res && rb.res.jogador && rb.res.jogador.tmId === "rae-me" && rb.res.jogador.entrou === ent.banco.entrouMin && rb.res.jogador.nota >= 4.5), rb.res && rb.res.jogador);
    await ate(() => !!document.querySelector(".rae-res"), "^(Ver resultado|Pular)");
    const rr = await p.evaluate(() => ({ sub: [...document.querySelectorAll(".rae-res-s")].map(x => x.textContent), tiles: [...document.querySelectorAll(".rae-minha .tile")].map(x => x.innerText.replace(/\s+/g, " ")) }));
    const mins = rb.res && rb.res.jogador ? 90 - rb.res.jogador.entrou : null;
    confere("Estrelato no banco: a súmula do Estrelato diz \"Partida jogada em 3D\" e os minutos = 90 − o minuto da entrada", rr.sub.includes("Partida jogada em 3D") && mins != null && rr.tiles.some(t => t === mins + "' Minutos"), { ...rr, mins });
    await print("09b-estrelato-banco-resultado");
  }
}

// 10) o Palpite da Arena ASSISTIDO em 3D (item 39 da FILA do GOLAÇO; contrato "Ponte com o Total Match", "O Palpite assistido"):
// quem aposta não joga a partida — o "Apostar e ver o jogo" abre o 3D com o pedido controle {assistir: true}; a tela antes do jogo
// com "Assistir partida · Visão tática · Simular partida" (sem Personalizar) e nenhum time com o ícone do controle; no jogo ninguém
// é da pessoa (IA × IA, sem os controles de toque nem o anel do controlado), a pausa sem Editar time; o placar do 3D é o que o
// Palpite paga. Na main o Palpite fica no 2D (sem quadro)
{
  await p.evaluate(() => {
    // (a conta das Total Coins é do Firebase: aqui, uma de mentira que sempre paga)
    window.__coinsOrig = TM.coins;
    TM.coins = { hasAccount: () => true, pay: (v, por, cb) => cb && cb(), earn: () => {}, badge: () => document.createElement("span") };
    window.__msgs3d.length = 0;
    TM.ui.go("arena-bet");
  });
  await p.waitForTimeout(600);
  await p.evaluate(() => { const b = document.querySelector(".bet-side"); if (b) b.click(); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /Apostar .* e ver o jogo/.test(x.textContent)); if (b) b.click(); });
  await p.waitForTimeout(600);
  const jp = await janelaOuQuadro();
  confere("Palpite (item 39): o \"Apostar e ver o jogo\" abre o 3D para assistir (na main, o 2D)", jp.quadro && !jp.janela, jp);
  const fp = jp.quadro ? await espera3d() : null;
  if (fp) {
    const a0 = await fp.evaluate(() => {
      const g = window.__golaco, pp = g.prepartida, j = document.querySelector('#prepartida [data-aba="jogar"] .pp-aba-txt');
      return { abas: pp && pp.estado ? pp.estado.abas : null, jogar: j ? j.textContent.trim() : null, ctl: g.tm.pedido.controle, assistir: g.tm.assistir, trava: g.tm.trava,
        controles: document.querySelectorAll("#prepartida .pp-ctl:not(.vazio)").length, dif: (document.getElementById("prepartida").innerText.match(/Fácil|Normal|Difícil|Lenda/) || [null])[0] };
    });
    confere("Palpite: o pedido com controle {assistir: true}; a tela antes do jogo \"Assistir partida · Visão tática · Simular partida\" (sem Personalizar), sem time com o controle e sem a dificuldade",
      !!a0.ctl && a0.ctl.assistir === true && a0.assistir === true && a0.trava == null && (a0.abas || []).join() === "jogar,visao,simular" && a0.jogar === "Assistir partida" && a0.controles === 0 && !a0.dif, a0);
    await abaDaTela(fp, "jogar");
    await fp.waitForFunction(() => !window.__golaco.prepartida.aberta && window.__golaco.mundo.tick > 120, null, { timeout: 60000 }).catch(() => {});
    const a1 = await fp.evaluate(() => {
      const g = window.__golaco, h = g.tm.humano;
      const toque = document.getElementById("toque"), vis = toque ? getComputedStyle(toque).display !== "none" : false;
      g.abrirMenu();
      const v = [...document.querySelectorAll("#menu-acoes button")].filter(x => !x.hidden && x.offsetParent !== null).map(x => x.textContent.trim().replace(/\s+/g, " "));
      const c = document.querySelector('#menu [data-cmd="continuar"]'); if (c) c.click();
      return { ia: !!(g.mundo.iaNaEntrada && g.mundo.iaNaEntrada[h]), toque: vis, classe: document.documentElement.classList.contains("assistir-tm"), pausa: v, tick: g.mundo.tick, dif: g.mundo.dificuldade || null };
    });
    confere("Palpite: no jogo ninguém é da pessoa (IA × IA pela entrada da demo, sem dificuldade), sem os controles de toque; a pausa sem Editar time, com o Simular o resto",
      a1.ia && !a1.toque && a1.classe && !a1.dif && !a1.pausa.some(x => /Editar time/.test(x)) && a1.pausa.some(x => /^Simular o resto/.test(x)), a1);
    await print("10-palpite-3d");
    const rp = await simulaEVolta(fp);
    await ate(() => [...document.querySelectorAll(".sheet-title")].some(x => /ACERTOU|Errou/i.test(x.textContent)), "^(Ver resultado|Pular|Avançar)", 120);
    const fimP = await p.evaluate(() => ({ titulo: ([...document.querySelectorAll(".sheet-title")].pop() || {}).textContent || null, texto: ([...document.querySelectorAll(".sheet-msg")].pop() || {}).textContent || "" }));
    const pl = rp.res ? rp.res.homeGoals + " × " + rp.res.awayGoals : null;
    confere("Palpite: o placar do 3D é o que o Palpite paga (a folha do fim com o mesmo placar)", !!pl && fimP.texto.indexOf(pl) >= 0, { pl, fimP });
    await p.evaluate(() => { document.querySelectorAll(".sheet-overlay").forEach(x => x.remove()); });
  }
  await p.evaluate(() => { TM.coins = window.__coinsOrig; TM.ui.go("modes"); });
}

// 11) itens 36 e 37 do GOLAÇO: o mata-mata no MESMO jogo do 3D. (a) o pedido: o modo que manda cfg.mataMata leva partida.mataMata
// com a forma do empate que continua — Competições num mata-mata de jogo único {0, prorrogação}, a volta de um confronto de ida e
// volta {o agregado, prorrogação}, a ida nada; a Intercontinental da carreira {0, direto aos pênaltis}; um jogo de liga nada;
// (b) o GOLAÇO de verdade nas Competições (jogo único): o "Jogar partida", o empate forçado no 3D (a diferença do mata-mata lida do
// placar: escrita só aqui), "Simular o resto" pela prorrogação e pelos pênaltis, "Voltar ao Total Match" — o TM registra o
// vencedor dos pênaltis do 3D sem a tela "prorrogacao" nem a "pen-shootout" dele; (c) a Intercontinental da carreira (direto aos
// pênaltis): o mesmo, com o campeão = o vencedor dos pênaltis do 3D e sem a "pen-shootout"; (d) a Partida rápida empatada no 3D: o
// "Disputar pênaltis" abre os Pênaltis 3D com os mesmos times. Na base: sem partida.mataMata (reprova)
{
  // guarda a sequência de telas do TM (TM.ui.go) a partir daqui
  await p.evaluate(() => {
    window.__rotas = [];
    if (!window.__goOrig) { window.__goOrig = TM.ui.go; TM.ui.go = function (r) { window.__rotas.push(r); return window.__goOrig.apply(this, arguments); }; }
    TM.storage.saveSettings(Object.assign(TM.storage.settings(), { tempo3d: 3, difficulty: "normal" }));
  });
  // (a) os pedidos (o cfg da tela de jogo; "Sempre simular" para não abrir o quadro)
  const ped = await p.evaluate(async () => {
    const s0 = TM.storage.settings(); const pt0 = s0.partidasTela;
    TM.storage.saveSettings(Object.assign(s0, { partidasTela: "simular" }));
    const w = TM.data.world(), ids = w.leagues[0].clubIds.slice(0, 16), user = ids[0];
    const pedidoDe = cfg => { const pd = TM.tm3d.novoPedido({ teamA: cfg.teamA, teamB: cfg.teamB, formation: cfg.formation, userSide: cfg.pauseSide === 1 ? 1 : 0, title: cfg.title, simOpts: cfg.simOpts, empateContinua: cfg.empateContinua, mataMata: cfg.mataMata }); return JSON.parse(JSON.stringify(pd.partida)).mataMata || null; };
    const abre = async (s) => { window.__cfgs.length = 0; TM.storage.write("compmode", s); TM.ui.go("compmode-play"); await new Promise(r => setTimeout(r, 400)); const c = window.__cfgs[window.__cfgs.length - 1]; return c ? pedidoDe(c.cfg) : "sem cfg"; };
    const base = { name: "Copa Teste", isNation: false, kind: "ko", userId: user, catKey: "domestic", compId: w.leagues[0].id, teamIds: ids.slice(), rounds: [], roundIndex: 0, aliveUser: true, championId: null };
    const unico = await abre(Object.assign({}, base, { twoLeg: false }));
    const r2 = ids.reduce((a, id, i) => (i % 2 ? a : a.concat([[id, ids[i + 1], null, null, null, null, null, null, null, 0]])), []);
    const ida = await abre(Object.assign({}, base, { twoLeg: true, rounds: [JSON.parse(JSON.stringify(r2))] }));
    r2[0][5] = 2; r2[0][6] = 1; r2[0][9] = 1;      // a ida 2×1 para o meu time (o mandante da ida): a volta empata no agregado com casa − fora = 1
    const volta = await abre(Object.assign({}, base, { twoLeg: true, rounds: [r2] }));
    TM.storage.remove("compmode");
    const c = TM.storage.coachCareer(), pend = c.pending, im = c.interMatch;
    const opp = TM.data.world().leagues[1].clubIds[0];
    c.interMatch = { oppId: opp, done: false };
    c.pending = { key: "inter", name: "Intercontinental", homeId: c.teamId, awayId: opp, ko: true, label: "Final · jogo único" };
    TM.storage.saveCoachCareer(c);
    window.__cfgs.length = 0; TM.ui.go("coach-play"); await new Promise(r => setTimeout(r, 400));
    const ci = window.__cfgs[window.__cfgs.length - 1];
    const inter = ci ? pedidoDe(ci.cfg) : "sem cfg";
    TM.storage.saveSettings(Object.assign(TM.storage.settings(), { partidasTela: pt0 || "tela" }));
    TM.ui.go("modes");
    return { unico, ida, volta, inter };
  });
  const J = x => JSON.stringify(x);
  confere("Mata-mata no 3D (itens 36 e 37): o pedido — Competições jogo único {0, prorrogação}, a ida nada, a volta {o agregado 1, prorrogação}, a Intercontinental {0, direto aos pênaltis}",
    J(ped.unico) === J({ diferenca: 0, prorrogacao: true }) && ped.ida === null && J(ped.volta) === J({ diferenca: 1, prorrogacao: true }) && J(ped.inter) === J({ diferenca: 0, prorrogacao: false }), ped);

  // (b) e (c): o GOLAÇO de verdade, o empate forçado e o "Simular o resto"
  async function jogaMataMata(inicia) {
    await p.evaluate(() => { window.__rotas.length = 0; window.__msgs3d.length = 0; });
    await p.evaluate(inicia);
    const fr = await espera3d();
    if (!fr) return { abriu: false };
    const pedido = await fr.evaluate(() => JSON.parse(JSON.stringify(window.__golaco.tm.pedido.partida.mataMata || null)));
    await abaDaTela(fr, "jogar");
    await fr.waitForFunction(() => !window.__golaco.prepartida.aberta && window.__golaco.mundo.tick > 0, null, { timeout: 30000 }).catch(() => {});
    // (só aqui, no teste: a diferença do mata-mata é sempre a do placar — todo empate continua até os pênaltis)
    await fr.evaluate(() => { const m = window.__golaco.mundo, mm = m.partida.mataMata; if (mm) Object.defineProperty(mm, "diferenca", { get() { return m.placar[0] - m.placar[1]; }, enumerable: true, configurable: true }); });
    const r = await simulaEVolta(fr);
    return { abriu: true, pedido, r };
  }
  const comp = await jogaMataMata(() => {
    const w = TM.data.world(), ids = w.leagues[0].clubIds.slice(0, 16);
    TM.storage.write("compmode", { name: "Copa Teste", isNation: false, kind: "ko", userId: ids[0], catKey: "domestic", compId: w.leagues[0].id, teamIds: ids, rounds: [], roundIndex: 0, aliveUser: true, championId: null, twoLeg: false });
    TM.ui.go("compmode-play");
  });
  let regC = null;
  if (comp.abriu) {
    await ate(() => TM.ui.current() === "compmode-result", "^(Ver resultado|Pular|Avançar)");
    regC = await p.evaluate(() => {
      const s = TM.storage.read("compmode", null), tie = s && s.rounds[0] && s.rounds[0].find(t => t[0] === s.userId || t[1] === s.userId);
      const c = window.__cfgs[window.__cfgs.length - 1] && window.__cfgs[window.__cfgs.length - 1].cfg;
      return { rotas: window.__rotas.slice(), vencedor: tie ? tie[4] : null, home: tie ? tie[0] : null, away: tie ? tie[1] : null,
        mata3d: !!(c && c.result.mata3d), prorrogacao: !!(c && c.result.prorrogacao), shootout: c && c.result.shootout ? { w: c.result.shootout.winner, s: c.result.shootout.score } : null,
        res: (document.querySelector(".mdp-res") || {}).textContent || null, msgs: window.__msgs3d.map(m => m.tipo) };
    });
  }
  // (o empate forçado pela diferença lida do placar leva todo jogo aos pênaltis, também o que não acabou empatado: aí o TM fica
  // com o vencedor do placar — a mesma conta do modo — e, empatado, com o dos pênaltis do 3D)
  const R = comp.r && comp.r.res, PEN = R && R.penaltis;
  const vencC = !R || !regC ? null : R.homeGoals > R.awayGoals ? regC.home : R.awayGoals > R.homeGoals ? regC.away : PEN ? (PEN.vencedor === 0 ? regC.home : regC.away) : null;
  confere("Mata-mata no 3D: Competições (jogo único) — o 3D joga a prorrogação e os pênaltis (o resultado com prorrogacao e penaltis); o TM registra o vencedor deles, sem as telas 'prorrogacao' e 'pen-shootout'",
    comp.abriu && J(comp.pedido) === J({ diferenca: 0, prorrogacao: true }) && !!R && R.prorrogacao === true && !!PEN && !!regC && regC.mata3d && regC.prorrogacao
      && !!regC.shootout && regC.shootout.w === PEN.vencedor && regC.vencedor === vencC && regC.rotas.includes("compmode-result") && !regC.rotas.includes("prorrogacao") && !regC.rotas.includes("pen-shootout")
      && (R.homeGoals !== R.awayGoals || /pênaltis/.test(regC.res || "")),
    { abriu: comp.abriu, pedido: comp.pedido, res: R && { h: R.homeGoals, a: R.awayGoals, pr: R.prorrogacao, pen: PEN && PEN.placar, v: PEN && PEN.vencedor }, regC });
  await p.evaluate(() => { TM.storage.remove("compmode"); TM.ui.go("modes"); });

  const inter = await jogaMataMata(() => {
    const c = TM.storage.coachCareer(), opp = TM.data.world().leagues[1].clubIds[0];
    c.interMatch = { oppId: opp, done: false };
    c.pending = { key: "inter", name: "Intercontinental", homeId: c.teamId, awayId: opp, ko: true, label: "Final · jogo único" };
    TM.storage.saveCoachCareer(c);
    TM.ui.go("coach-play");
  });
  let regI = null;
  if (inter.abriu) {
    await ate(() => TM.ui.current() === "coach-match", "^(Ver resultado|Pular|Avançar)");
    regI = await p.evaluate(() => { const c = TM.storage.coachCareer(); return { rotas: window.__rotas.slice(), campeao: c.interChampion, home: c.teamId, away: c.interMatch && c.interMatch.oppId, feito: !!(c.interMatch && c.interMatch.done) }; });
  }
  const RI = inter.r && inter.r.res, PI = RI && RI.penaltis;
  const vencI = !RI || !regI ? null : RI.homeGoals > RI.awayGoals ? regI.home : RI.awayGoals > RI.homeGoals ? regI.away : PI ? (PI.vencedor === 0 ? regI.home : regI.away) : null;
  confere("Mata-mata no 3D: a Intercontinental da carreira (direto aos pênaltis) — o 3D vai aos pênaltis sem prorrogação; o campeão é o vencedor deles, sem a 'pen-shootout' do TM",
    inter.abriu && J(inter.pedido) === J({ diferenca: 0, prorrogacao: false }) && !!RI && !RI.prorrogacao && !!PI && !!regI && regI.feito
      && regI.campeao === vencI && regI.rotas.includes("coach-match") && !regI.rotas.includes("pen-shootout"),
    { abriu: inter.abriu, pedido: inter.pedido, res: RI && { h: RI.homeGoals, a: RI.awayGoals, pr: RI.prorrogacao, pen: PI && PI.placar, v: PI && PI.vencedor }, regI });
  await p.evaluate(() => TM.ui.go("modes"));

  // (d) a Partida rápida (um amistoso: o empate não continua sozinho): o empate JOGADO no 3D (result.em3d) e o "Disputar
  // pênaltis" da tela do resultado — abre os Pênaltis 3D com os mesmos times (o pedido modo 'penaltis'); "Simular o resto" e
  // "Voltar ao Total Match" — a tela do resultado com o vencedor dos pênaltis do 3D, sem a "pen-shootout" do TM. Na base: a 2D
  await p.evaluate(() => {
    window.__rotas.length = 0; window.__msgs3d.length = 0;
    const ids = TM.data.world().leagues[0].clubIds, a = TM.engine.teamFromClub(ids[5]), b = TM.engine.teamFromClub(ids[6]);
    window.__qr = { a: a.name, b: b.name };
    TM.ui.go("quick-result", { a: a, b: b, result: { score: [1, 1], events: [], stats: { possession: [50, 50], shots: [5, 5], onTarget: [2, 2] }, em3d: true } });
    const bt = [...document.querySelectorAll("button")].find(x => /Disputar pênaltis/.test(x.textContent));
    window.__qr.botao = !!bt;
    if (bt) bt.click();
  });
  const frQ = await espera3d();
  let regQ = null, infoQ = null;
  if (frQ) {
    infoQ = await frQ.evaluate(() => { const g = window.__golaco, ped = g.tm.pedido; return { modo: ped.modo, casa: ped.home && ped.home.name, fora: ped.away && ped.away.name, mundo: g.mundo.modo }; });
    const rq = await frQ.evaluate(async () => {
      const g = window.__golaco, dorme = ms => new Promise(ok => setTimeout(ok, ms));
      g.prepartida?.jogar?.();
      for (let i = 0; i < 100 && g.prepartida?.aberta; i++) await dorme(100);
      const res = await g.tm.simularResto();
      return { res, erros: window.__errosPagina.slice() };
    });
    erros.push(...rq.erros.map(e => "3D: " + e));
    await frQ.evaluate(() => document.getElementById("faixa-botao").click());
    await ate(() => TM.ui.current() === "quick-result" && !document.querySelector(".tm3d-tela"), null, 60);
    regQ = await p.evaluate(() => ({ rotas: window.__rotas.slice(), res: (document.querySelector(".mdp-res") || {}).textContent || null, botoes: [...document.querySelectorAll("button")].map(x => x.textContent.trim()).filter(t => /pênaltis/i.test(t)) }));
    regQ.pen = rq.res && rq.res.penaltis ? { v: rq.res.penaltis.vencedor, s: rq.res.penaltis.placar } : null;
  }
  const qr = await p.evaluate(() => window.__qr);
  const vencQ = regQ && regQ.pen ? (regQ.pen.v === 0 ? qr.a : qr.b) : null;
  confere("Mata-mata no 3D: a Partida rápida empatada no 3D — o \"Disputar pênaltis\" abre os Pênaltis 3D com os mesmos times; o resultado com o vencedor deles, sem a 'pen-shootout' do TM",
    qr.botao && !!frQ && infoQ.modo === "penaltis" && infoQ.casa === qr.a && infoQ.fora === qr.b && !!regQ && !!regQ.pen && !regQ.rotas.includes("pen-shootout")
      && new RegExp(vencQ + " venceu nos pênaltis").test(regQ.res || "") && regQ.botoes.length === 0,
    { qr, infoQ, regQ });
  await p.evaluate(() => TM.ui.go("modes"));
}

confere("nenhum erro de página (TM e 3D)", erros.length === 0, erros);
console.log("OK:\n  " + ok.join("\n  "));
if (falhas.length) console.log("FALHOU:\n  " + falhas.join("\n  "));
console.log("prints em " + PASTA);
await b.close();
process.exit(falhas.length ? 1 : 0);
