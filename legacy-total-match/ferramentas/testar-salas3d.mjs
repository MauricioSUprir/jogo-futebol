/* Teste de ponta a ponta das salas antigas JOGADAS em 3D (item 40 da FILA do GOLAÇO; js/sala3d.js): o Online de salas (js/online.js:
   a sala por código com os amigos) e o Duelo por código do Ultimate (js/utonline.js). Com os DOIS aparelhos podendo abrir o 3D, a
   partida é jogada no GOLAÇO, cada um no seu aparelho, pela sessão de partida do Online 3D (TM.online3d.confronto); sem os dois, a
   simulação de sempre. Dois aparelhos = dois contextos do Chromium (Ana, a anfitriã, na edição pro no PC; Bruno, o convidado, na
   pública no celular em pé), o WebRTC DE VERDADE entre eles no loopback. O Firebase NUNCA é o de verdade: o banco falso
   (ferramentas/lib/banco-falso.mjs, o mesmo do testar-online3d e do Modo Leilão) com o js/net.js do TM por cima. O quadro do 3D é
   uma página de ensaio (__eco3d.html: lê o pedido, recebe a porta e manda o fim que o teste pede).
     node legacy-total-match/ferramentas/testar-salas3d.mjs [http://127.0.0.1:8283] [pasta-dos-prints]
   (o site montado como no GitHub Pages: o TM na raiz e o 3D em /golaco/ — veja o topo do testar-online3d.mjs)
   Confere:
     S1 a sala de sempre (clube × clube) com os dois podendo: cada aparelho marca hostP3d/guestP3d; com os dois prontos o anfitrião
        decide o 3D (modo3d) NO LUGAR de simular — nenhum resultado antes do jogo; os dois quadros abrem com o pedido do online
        (modo, a sala "sala:<código>", a mesma semente, os dois times certos, o mando neutro, o "Simular partida" e o empate que
        continua) e a porta aberta; o nó rtc (com os IPs) sai do banco depois de ligar; o fim do 3D (2 × 1) é gravado UMA vez pelo
        anfitrião (em3d) e os dois mostram 2 × 1 com "Partida jogada em 3D"; o retrospecto e o ranking contam UMA vez;
     S2 um aparelho com "Sempre simular" (guestP3d false): a simulação de sempre (o resultado do anfitrião, sem em3d), nenhum quadro;
     S3 a ligação que não dá (o prazo de 1 ms nos dois): o aviso e o simulado do anfitrião nos dois (a reserva);
     S4 o W.O.: o convidado toca em "Sair da partida" no 3D — ele fica com a derrota (o fair play), a anfitriã com "Vitória por W.O."
        (3 × 0) e o retrospecto conta UMA vez (por quem saiu, como o abandono do 2D);
     S5 o "Simular partida" da tela antes do jogo do 3D (nos dois): o simulado do anfitrião nos dois;
     S6 o Duelo do Ultimate: os dois elencos, o 3D no lugar de simular, o fim do 3D gravado uma vez, as moedas de cada lado (12000 a
        quem venceu, 1500 a quem perdeu) e o ranking do Ultimate uma vez;
     S7 nada sobre nada na sala (360, 390, 844 × 390, 1280) com a linha nova; nenhum erro de página;
     S8 (itens 36 e 37 do GOLAÇO) o empate jogado no 3D vai aos pênaltis no mesmo jogo: o pedido com partida.mataMata {0, direto aos
        pênaltis}; o fim 1 × 1 com os pênaltis do 3D gravado uma vez (shootout em3d, nenhum sorteado), sem a "pen-shootout" do 2D.
   Na versão sem js/sala3d.js (a main de 01/12) REPROVA: a sala simula com os dois prontos e nenhum quadro abre. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { playwright } = await import(path.join(AQUI, "../../golaco/tools/lib/navegador.mjs"));
const args = process.argv.slice(2).filter(a => !a.startsWith("--"));
const BASE = (args[0] || "http://127.0.0.1:8283").replace(/\/$/, "");
const PASTA = args[1] || "/tmp/testar-salas3d";
fs.mkdirSync(PASTA, { recursive: true });

const { BancoFalso } = await import(path.join(AQUI, "lib/banco-falso.mjs"));
const banco = new BancoFalso();

/* o quadro de ensaio do 3D: guarda o pedido, recebe a porta e manda o fim que a página do teste pede */
const ECO_HTML = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Ensaio do 3D</title>
<body style="margin:0;background:#0b2a1a;color:#fff;font:16px sans-serif"><p style="padding:20px">Quadro de ensaio das salas em 3D</p>
<script>
(function () {
  var id = new URLSearchParams(location.search).get("tm"), ped = null;
  try { ped = JSON.parse(localStorage.getItem("tm3d:pedido:" + id)); } catch (e) {}
  var E = window.__eco = { id: id, pedido: ped, porta: null, portas: 0, estados: [] };
  addEventListener("message", function (e) {
    var d = e.data;
    if (!d || d.tipo !== "tm3d:porta" || d.id !== id) return;
    var p = (e.ports && e.ports[0]) || d.porta;
    E.portas++; E.porta = p;
    p.onmessage = function (ev) { var m = ev.data; if (m && m.t === "estado") E.estados.push(m.estado); };
  });
  E.fim = function (resultado, online) { parent.postMessage({ tipo: "tm3d:fim", id: id, resultado: resultado, online: online }, location.origin); };
  E.sair = function (extra) { parent.postMessage(Object.assign({ tipo: "tm3d:sair", id: id }, extra || {}), location.origin); };
  parent.postMessage({ tipo: "tm3d:tela", id: id }, location.origin);
  parent.postMessage({ tipo: "tm3d:pronto", id: id }, location.origin);
})();
</script></body></html>`;

const { chromium } = playwright();
const nav = await chromium.launch({ headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
const erros = [];
async function aparelho(nome, uid, viewport, opc) {
  const cx = await nav.newContext({ viewport, deviceScaleFactor: 1, hasTouch: !!opc.toque, isMobile: !!opc.toque, serviceWorkers: "block" });
  await banco.instalar(cx);
  await cx.route(/__eco3d\.html/, r => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: ECO_HTML }));
  await cx.addInitScript(([uid, nome, pro]) => {
    window.__fbUid = uid;
    try {
      localStorage.setItem("tm_online_name", nome);
      if (pro) { localStorage.setItem("totalmatch:__edition", "pro"); localStorage.setItem("totalmatch:su_unlocked", "1"); }
    } catch (e) {}
    window.__errosPagina = [];
    addEventListener("error", e => window.__errosPagina.push(String(e.message || e).slice(0, 300)));
    addEventListener("unhandledrejection", e => window.__errosPagina.push("promessa: " + String(e.reason).slice(0, 300)));
  }, [uid, nome, !!opc.pro]);
  const p = await cx.newPage();
  p.on("pageerror", e => erros.push(nome + ": " + String(e).slice(0, 300)));
  p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text())) erros.push(nome + " (console): " + m.text().slice(0, 300)); });
  return { nome, uid, cx, p, vp: viewport };
}
const A = await aparelho("Ana", "uidAna", { width: 1280, height: 800 }, { toque: false, pro: true });
const B = await aparelho("Bruno", "uidBruno", { width: 390, height: 844 }, { toque: true, pro: false });
for (const cl of [A, B]) {
  await cl.p.goto(BASE + "/index.html", { waitUntil: "load" });
  await cl.p.waitForFunction(() => window.TM && TM.online3d && TM.tm3d && TM.ui && TM.data && TM.net, null, { timeout: 60000 });
  await cl.p.evaluate(() => {
    TM.tm3d.PASTA = "__eco3d.html";
    // (o 3D "pode" neste aparelho de teste: o WebGL 2 do Chromium daqui e a Config na tela antes do jogo)
    const s = TM.storage.settings(); s.partidasTela = "tela"; s.matchSpeed = "instantaneo"; TM.storage.saveSettings(s);
    window.__toasts = [];
    const t = TM.ui.toast; TM.ui.toast = function (m) { window.__toasts.push(String(m)); return t.apply(this, arguments); };
    TM.net.init();
  });
  await cl.p.waitForFunction(() => TM.net.ready && TM.net.me && TM.net.me.uid, null, { timeout: 30000 });
}

const falhas = [], ok = [];
function confere(nome, cond, info) { (cond ? ok : falhas).push(nome + (info != null ? " — " + JSON.stringify(info).slice(0, 900) : "")); console.log((cond ? "ok    " : "FALHA ") + nome); }
const espera = ms => new Promise(r => setTimeout(r, ms));
async function ate(cl, fn, arg, ms = 15000) { try { await cl.p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }); return true; } catch (e) { return false; } }
async function ateNo(fn, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await espera(100); } return false; }
async function print(cl, nome) { await cl.p.screenshot({ path: path.join(PASTA, nome + ".png"), fullPage: true }).catch(() => {}); }
async function quadroDe(cl, ms = 25000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const fr = cl.p.frames().find(f => /__eco3d\.html\?tm=/.test(f.url()));
    if (fr && await fr.evaluate(() => !!(window.__eco && window.__eco.portas > 0)).catch(() => false)) return fr;
    await espera(150);
  }
  return null;
}
const temQuadro = cl => cl.p.evaluate(() => !!document.querySelector(".tm3d-tela iframe"));
// espera a tela `rota`, passando pela tela de jogo do TM ("Ver resultado", "Pular"…: a reprodução no 2D)
async function ateRota(cl, rota, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await cl.p.evaluate(r => TM.ui.current() === r, rota)) return true;
    await cl.p.evaluate(() => { if (document.querySelector(".tm3d-tela")) return; const b = [...document.querySelectorAll("button")].find(x => /^(Ver resultado|Pular|Avançar|Continuar)/.test(x.textContent.trim()) && x.offsetParent !== null); if (b) b.click(); });
    await espera(250);
  }
  return false;
}
const h2h = () => banco.ler("h2h/uidAna_uidBruno") || {};
const vitoriasAna = () => (h2h().wins || {}).uidAna || 0;
const totalH2h = () => { const v = h2h(); return Object.values(v.wins || {}).reduce((a, x) => a + x, 0) + (v.draws || 0); };
const resultadoNaTela = cl => cl.p.evaluate(() => {
  if (TM.ui.current() !== "online-result") return null;
  const s = document.querySelector(".screen.is-active") || document.body;
  return { placar: (s.querySelector(".mdp-placar") || {}).textContent || null, res: (s.querySelector(".mdp-res") || {}).textContent || null, texto: s.innerText.replace(/\s+/g, " ") };
});
// a sala de sempre, criada pela Ana e com o Bruno dentro (as duas telas da sala abertas)
async function novaSala(opc = {}) {
  const code = await A.p.evaluate(() => new Promise(ok => TM.net.createMatch({ source: "club" }, c => { TM.ui.go("online-room", { code: c, side: "host" }); ok(c); })));
  await B.p.evaluate(c => new Promise(ok => TM.net.joinMatch(c, (cc, err) => { TM.ui.go("online-room", { code: cc, side: "guest" }); ok(cc); })), code);
  await ateNo(() => { const m = banco.ler("matches/" + code); return !!m && m.guest === "uidBruno" && m.hostP3d != null && m.guestP3d != null; }, 15000);
  const ids = await A.p.evaluate(() => TM.data.world().leagues[0].clubIds.slice(0, 2));
  await A.p.evaluate(([c, id]) => TM.net.setMatchTeam(c, "host", id), [code, ids[0]]);
  await B.p.evaluate(([c, id]) => TM.net.setMatchTeam(c, "guest", id), [code, ids[1]]);
  await ateNo(() => { const m = banco.ler("matches/" + code); return !!m && m.hostTeam && m.guestTeam; }, 8000);
  if (opc.antesDoPronto) await opc.antesDoPronto(code);
  await A.p.evaluate(c => TM.net.setMatchReady(c, "host", true), code);
  await B.p.evaluate(c => TM.net.setMatchReady(c, "guest", true), code);
  return { code, ids };
}
const R3 = (hs, as, minuto = 30) => ({ homeGoals: hs, awayGoals: as, gols: [], cartoes: [], stats: { possession: [55, 45], shots: [hs + 5, as + 4], onTarget: [hs + 2, as + 1] }, ...(minuto ? {} : {}) });
async function limpaTela(cl) { await cl.p.evaluate(() => { document.querySelectorAll(".sheet-overlay").forEach(x => x.remove()); if (TM.tm3d.fechar) TM.tm3d.fechar(); TM.ui.go("online"); }); await espera(300); }

try {
  /* S1 a sala de sempre, jogada em 3D */
  const s1 = await novaSala();
  const marcas = banco.ler("matches/" + s1.code) || {};
  confere("S1 cada aparelho marca na sala que joga em 3D (hostP3d e guestP3d)", marcas.hostP3d === true && marcas.guestP3d === true, { hostP3d: marcas.hostP3d, guestP3d: marcas.guestP3d });
  const decidiu = await ateNo(() => { const m = banco.ler("matches/" + s1.code); return !!m && !!m.modo3d; }, 10000);
  const semRes = !(banco.ler("matches/" + s1.code) || {}).result;
  confere("S1 com os dois prontos, o anfitrião decide o 3D (modo3d) no lugar de simular — nenhum resultado antes do jogo", decidiu && semRes, { decidiu, semRes });
  const qA = await quadroDe(A), qB = await quadroDe(B);
  const pedA = qA ? await qA.evaluate(() => window.__eco.pedido) : null, pedB = qB ? await qB.evaluate(() => window.__eco.pedido) : null;
  // (cada aparelho manda o SEU time, montado na edição dele: a Ana na pro, o Bruno na pública — os nomes de cada um)
  const nomes = [await A.p.evaluate(id => TM.data.club(id).name, s1.ids[0]), await B.p.evaluate(id => TM.data.club(id).name, s1.ids[1])];
  const okPed = !!pedA && !!pedB && pedA.modo === "online" && pedB.modo === "online" && pedA.online.sala === "sala:" + s1.code && pedB.online.sala === pedA.online.sala
    && pedA.online.semente === pedB.online.semente && pedA.online.lado === 0 && pedB.online.lado === 1 && pedA.userSide === "home" && pedB.userSide === "away"
    && pedA.home.name === nomes[0] && pedA.away.name === nomes[1] && pedB.home.name === nomes[0] && pedB.away.name === nomes[1]
    && pedA.partida.neutro === true && pedA.partida.empateContinua === true && pedA.online.simular === true && pedA.origem === "online";
  confere("S1 os dois quadros abrem com o pedido do online (a sala, a mesma semente, os lados, os dois times, o mando neutro, o Simular e o empate que continua)", okPed,
    { pedA: pedA && { modo: pedA.modo, online: pedA.online, home: pedA.home.name, away: pedA.away.name, partida: pedA.partida, origem: pedA.origem }, nomes, ladoB: pedB && pedB.online.lado });
  const porta = qA && qB ? await ate(A, () => true) && await qA.evaluate(() => window.__eco.estados.includes("aberto")) && await qB.evaluate(() => window.__eco.estados.includes("aberto")) : false;
  await espera(500);
  const rtc = banco.ler("matches/" + s1.code + "/rtc");
  confere("S1 a porta aberta nos dois (estado 'aberto') e o nó rtc (com os IPs) fora do banco depois de ligar", porta && rtc == null, { porta, rtc: rtc ? Object.keys(rtc) : null });
  await print(A, "s1-quadro-ana"); await print(B, "s1-quadro-bruno");
  const h0 = totalH2h();
  if (qA && qB) {
    await qA.evaluate(r => window.__eco.fim(r, { hashFinal: 7 }), R3(2, 1));
    await qB.evaluate(r => window.__eco.fim(r, { hashFinal: 7 }), R3(2, 1));
  }
  await ateRota(A, "online-result", 20000);
  await ateRota(B, "online-result", 20000);
  const resS1 = banco.ler("matches/" + s1.code + "/result") || {};
  const tA = await resultadoNaTela(A), tB = await resultadoNaTela(B);
  confere("S1 o fim do 3D (2 × 1) gravado UMA vez pelo anfitrião (em3d) e os dois mostram 2 × 1 com \"Partida jogada em 3D\"",
    resS1.em3d === true && (resS1.score || []).join() === "2,1" && !!tA && !!tB && tA.placar === "2 × 1" && tB.placar === "2 × 1" && /Partida jogada em 3D/.test(tA.texto) && /Partida jogada em 3D/.test(tB.texto)
      && /Vitória/.test(tA.res || "") && /Derrota/.test(tB.res || ""), { res: { em3d: resS1.em3d, score: resS1.score }, tA: tA && { placar: tA.placar, res: tA.res }, tB: tB && { placar: tB.placar, res: tB.res } });
  await espera(600);
  const rk = banco.ler("ranking/uidAna") || {};
  confere("S1 o retrospecto e o ranking contam UMA vez (a vitória da Ana)", totalH2h() - h0 === 1 && vitoriasAna() === 1 && rk.wins === 1, { h2h: h2h(), ranking: rk });
  await print(A, "s1-resultado-ana"); await print(B, "s1-resultado-bruno");
  await limpaTela(A); await limpaTela(B);

  /* S2 um aparelho com "Sempre simular": a simulação de sempre */
  await B.p.evaluate(() => { const s = TM.storage.settings(); s.partidasTela = "simular"; TM.storage.saveSettings(s); });
  const s2 = await novaSala();
  await ateRota(A, "online-result", 30000);
  await ateRota(B, "online-result", 30000);
  const m2 = banco.ler("matches/" + s2.code) || {};
  const q2 = (await temQuadro(A)) || (await temQuadro(B));
  confere("S2 com \"Sempre simular\" num aparelho (guestP3d false): a simulação de sempre (o resultado do anfitrião, sem em3d), nenhum quadro, os dois no resultado",
    m2.guestP3d === false && !m2.modo3d && !!m2.result && !m2.result.em3d && !q2 && (await resultadoNaTela(A)) != null && (await resultadoNaTela(B)) != null, { guestP3d: m2.guestP3d, modo3d: m2.modo3d, em3d: m2.result && m2.result.em3d, q2 });
  await B.p.evaluate(() => { const s = TM.storage.settings(); s.partidasTela = "tela"; TM.storage.saveSettings(s); });
  await limpaTela(A); await limpaTela(B);

  /* S3 a ligação que não dá: o simulado */
  await A.p.evaluate(() => { TM.online3d.api.PRAZO_MS = 1; });
  await B.p.evaluate(() => { TM.online3d.api.PRAZO_MS = 1; });
  const s3 = await novaSala();
  await ateRota(A, "online-result", 40000);
  await ateRota(B, "online-result", 40000);
  const m3 = banco.ler("matches/" + s3.code) || {};
  const avisos3 = [await A.p.evaluate(() => window.__toasts.slice(-4)), await B.p.evaluate(() => window.__toasts.slice(-4))];
  confere("S3 a ligação que não dá (o prazo de 1 ms): o aviso e o simulado do anfitrião nos dois (a reserva)",
    !!m3.modo3d && !!m3.result && !m3.result.em3d && (await resultadoNaTela(A)) != null && (await resultadoNaTela(B)) != null && avisos3[0].some(x => /não deu para ligar/i.test(x)) && avisos3[1].some(x => /simulada/i.test(x)), { modo3d: !!m3.modo3d, em3d: m3.result && m3.result.em3d, avisos3 });
  await A.p.evaluate(() => { TM.online3d.api.PRAZO_MS = 15000; });
  await B.p.evaluate(() => { TM.online3d.api.PRAZO_MS = 15000; });
  await limpaTela(A); await limpaTela(B);

  /* S4 o W.O.: o Bruno sai da partida no 3D */
  const fp0 = await B.p.evaluate(() => (TM.fairplay.status().abandons || 0));
  const h4 = totalH2h(), v4 = vitoriasAna();
  const s4 = await novaSala();
  const q4A = await quadroDe(A), q4B = await quadroDe(B);
  if (q4A && q4B) {
    await q4B.evaluate(() => window.__eco.sair({ abandono: true }));
    await q4A.evaluate(r => window.__eco.fim(r, { hashFinal: 3, wo: { vencedor: 0, motivo: "saiu" } }), R3(1, 1));
  }
  await ateRota(A, "online-result", 20000);
  await ate(B, () => TM.ui.current() === "online", null, 20000);
  await espera(600);
  const t4 = await resultadoNaTela(A);
  const fp1 = await B.p.evaluate(() => (TM.fairplay.status().abandons || 0));
  const av4 = await B.p.evaluate(() => window.__toasts.slice(-3));
  confere("S4 o W.O.: a Ana com \"Vitória por W.O.\" (3 × 0), o Bruno com a derrota (o fair play: +1 abandono) e o retrospecto UMA vez (por quem saiu)",
    !!q4A && !!q4B && !!t4 && t4.placar === "3 × 0" && /Vitória por W\.O\./.test(t4.res || "") && fp1 === fp0 + 1 && totalH2h() - h4 === 1 && vitoriasAna() === v4 + 1 && av4.some(x => /W\.O\./.test(x)),
    { t4: t4 && { placar: t4.placar, res: t4.res }, fp0, fp1, h2h: h2h(), av4 });
  await print(A, "s4-wo-ana");
  await limpaTela(A); await limpaTela(B);

  /* S5 o "Simular partida" da tela antes do jogo do 3D (os dois saem com o simulado) */
  const s5 = await novaSala();
  const q5A = await quadroDe(A), q5B = await quadroDe(B);
  if (q5A && q5B) {
    await q5A.evaluate(() => window.__eco.sair({ motivo: "simular" }));
    await q5B.evaluate(() => window.__eco.sair({ motivo: "simular" }));
  }
  await ateRota(A, "online-result", 30000);
  await ateRota(B, "online-result", 30000);
  const m5 = banco.ler("matches/" + s5.code) || {};
  confere("S5 o \"Simular partida\" da tela antes do jogo do 3D: o simulado do anfitrião nos dois",
    !!q5A && !!q5B && !!m5.result && !m5.result.em3d && (await resultadoNaTela(A)) != null && (await resultadoNaTela(B)) != null, { em3d: m5.result && m5.result.em3d });
  await limpaTela(A); await limpaTela(B);

  /* S8 o empate JOGADO no 3D vai aos pênaltis no mesmo jogo (itens 36 e 37 do GOLAÇO) */
  {
    await A.p.evaluate(() => { window.__rotas8 = []; if (!window.__go8) { window.__go8 = TM.ui.go; TM.ui.go = function (r) { window.__rotas8.push(r); return window.__go8.apply(this, arguments); }; } });
    await B.p.evaluate(() => { window.__rotas8 = []; if (!window.__go8) { window.__go8 = TM.ui.go; TM.ui.go = function (r) { window.__rotas8.push(r); return window.__go8.apply(this, arguments); }; } });
    const s8 = await novaSala();
    const q8A = await quadroDe(A), q8B = await quadroDe(B);
    const ped8 = q8A ? await q8A.evaluate(() => window.__eco.pedido) : null, ped8B = q8B ? await q8B.evaluate(() => window.__eco.pedido) : null;
    // o fim do 3D: 1 × 1 e os pênaltis do mesmo jogo (o convidado vence por 4 × 3) — o resultado do GOLAÇO (sumula.js resultadoTM)
    const r8 = Object.assign(R3(1, 1), { penaltis: { vencedor: 1, placar: [3, 4], cobrancas: [{ lado: 0, tmId: null, nome: "Cobrador A", resultado: "defesa" }, { lado: 1, tmId: null, nome: "Cobrador B", resultado: "gol" }] } });
    if (q8A && q8B) {
      await q8A.evaluate(r => window.__eco.fim(r, { hashFinal: 11 }), r8);
      await q8B.evaluate(r => window.__eco.fim(r, { hashFinal: 11 }), r8);
    }
    await ateRota(A, "online-result", 20000);
    await ateRota(B, "online-result", 20000);
    const res8 = banco.ler("matches/" + s8.code + "/result") || {};
    const t8A = await resultadoNaTela(A), t8B = await resultadoNaTela(B);
    const rot8 = [await A.p.evaluate(() => window.__rotas8.slice()), await B.p.evaluate(() => window.__rotas8.slice())];
    const sh = res8.shootout || {};
    confere("S8 o empate jogado no 3D vai aos pênaltis no mesmo jogo (itens 36 e 37): o pedido com partida.mataMata {0, direto aos pênaltis} nos dois; o 1 × 1 gravado UMA vez com os pênaltis DO 3D (shootout em3d, o vencedor e o placar dele, nenhum sorteado); os dois no resultado com o convidado vencedor nos pênaltis, sem a tela 'pen-shootout'",
      !!ped8 && !!ped8B && JSON.stringify(ped8.partida.mataMata) === JSON.stringify({ diferenca: 0, prorrogacao: false }) && JSON.stringify(ped8B.partida.mataMata) === JSON.stringify(ped8.partida.mataMata)
        && res8.em3d === true && (res8.score || []).join() === "1,1" && sh.em3d === true && sh.winner === 1 && (sh.score || []).join() === "3,4"
        && !!t8A && !!t8B && /venceu nos pênaltis/.test(t8A.texto) && /venceu nos pênaltis/.test(t8B.texto) && /Derrota/.test(t8A.res || "") && /Vitória/.test(t8B.res || "")
        && rot8.every(r => !r.includes("pen-shootout")),
      { mataMata: ped8 && ped8.partida.mataMata, res: { em3d: res8.em3d, score: res8.score, shootout: { em3d: sh.em3d, winner: sh.winner, score: sh.score } }, tA: t8A && t8A.res, tB: t8B && t8B.res, rotas: rot8 });
    await print(A, "s8-penaltis-ana");
    await limpaTela(A); await limpaTela(B);
  }

  /* S6 o Duelo do Ultimate */
  for (const cl of [A, B]) await cl.p.evaluate(n => { const s = TM.ut._new(n); TM.ut.openPack(s, { n: 26, lo: 70, hi: 84, rare: .4 }); TM.ut.autoFill(s); TM.ut.save(); }, cl.nome + " FC");
  const moedas0 = [await A.p.evaluate(() => TM.ut.state().coins), await B.p.evaluate(() => TM.ut.state().coins)];
  const cod6 = await A.p.evaluate(() => new Promise(ok => TM.net.createMatch({ mode: "ut", source: "ut" }, c => { TM.ui.go("ut-duel-room", { code: c, side: "host" }); ok(c); })));
  await B.p.evaluate(c => new Promise(ok => TM.net.joinMatch(c, (cc) => { TM.ui.go("ut-duel-room", { code: cc, side: "guest" }); ok(cc); })), cod6);
  const dec6 = await ateNo(() => { const m = banco.ler("matches/" + cod6); return !!m && !!m.modo3d; }, 15000);
  const semRes6 = !(banco.ler("matches/" + cod6) || {}).result;
  const q6A = await quadroDe(A), q6B = await quadroDe(B);
  const ped6 = q6A ? await q6A.evaluate(() => window.__eco.pedido) : null;
  confere("S6 Duelo: os dois elencos na sala e o 3D decidido no lugar de simular; o pedido com os dois clubes do Ultimate (\"Ana FC\" × \"Bruno FC\") e o empate que não continua",
    dec6 && !!q6A && !!q6B && !!ped6 && ped6.home.name === "Ana FC" && ped6.away.name === "Bruno FC" && ped6.partida.empateContinua === false && semRes6,
    { dec6, home: ped6 && ped6.home.name, away: ped6 && ped6.away.name, emp: ped6 && ped6.partida.empateContinua });
  if (q6A && q6B) {
    await q6A.evaluate(r => window.__eco.fim(r, { hashFinal: 9 }), R3(2, 0));
    await q6B.evaluate(r => window.__eco.fim(r, { hashFinal: 9 }), R3(2, 0));
  }
  const folha = async (cl, rx, ms = 25000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (await cl.p.evaluate(r => [...document.querySelectorAll(".sheet-title")].some(x => new RegExp(r).test(x.textContent)), rx)) return true;
      await cl.p.evaluate(() => { if (document.querySelector(".tm3d-tela")) return; const b = [...document.querySelectorAll("button")].find(x => /^(Ver resultado|Pular|Avançar)/.test(x.textContent.trim()) && x.offsetParent !== null); if (b) b.click(); });
      await espera(250);
    }
    return false;
  };
  const fimA6 = await folha(A, "Vitória"), fimB6 = await folha(B, "Derrota");
  await espera(600);
  const m6 = banco.ler("matches/" + cod6) || {};
  const moedas1 = [await A.p.evaluate(() => TM.ut.state().coins), await B.p.evaluate(() => TM.ut.state().coins)];
  const ur = banco.ler("utrank/uidAna") || {};
  confere("S6 Duelo: o fim do 3D (2 × 0) gravado uma vez (em3d); a Ana +12000 moedas e \"Vitória!\", o Bruno +1500 e \"Derrota\"; o ranking do Ultimate uma vez",
    fimA6 && fimB6 && !!m6.result && m6.result.em3d === true && (m6.result.score || []).join() === "2,0" && moedas1[0] - moedas0[0] === 12000 && moedas1[1] - moedas0[1] === 1500 && ur.wins === 1,
    { fimA6, fimB6, res: m6.result && { em3d: m6.result.em3d, score: m6.result.score }, moedas0, moedas1, ur });
  await print(A, "s6-duelo-ana");
  await A.p.evaluate(() => document.querySelectorAll(".sheet-overlay").forEach(x => x.remove()));
  await B.p.evaluate(() => document.querySelectorAll(".sheet-overlay").forEach(x => x.remove()));

  /* S7 nada sobre nada na sala com a linha nova (a sala parada no 3D decidido: os dois prontos, sem quadro) */
  const nada = [];
  // (a sessão do 3D trocada por uma que nunca acaba: a sala fica na linha "Ligando os dois aparelhos…")
  const parado = () => { window.__jogarOrig = TM.sala3d.jogar; TM.sala3d.jogar = () => ({ fechar() {}, estado() { return null; } }); };
  const s7 = await novaSala({ antesDoPronto: async () => { await A.p.evaluate(parado); await B.p.evaluate(parado); } });
  await ate(A, () => /a partida é em 3D/.test(document.body.innerText), null, 10000);
  for (const [w, h] of [[360, 740], [390, 844], [844, 390], [1280, 800]]) {
    await A.p.setViewportSize({ width: w, height: h });
    await espera(300);
    nada.push(await A.p.evaluate(rt => {
      const sel = "button, a[href], [role=button], input, select, .chosen-team, .team-preview-row";
      const els = [...document.querySelectorAll(".screen.is-active " + sel.split(", ").join(", .screen.is-active "))].filter(e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== "hidden"; });
      const pares = [];
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
        const X = els[i], Y = els[j]; if (X.contains(Y) || Y.contains(X)) continue;
        const a = X.getBoundingClientRect(), b = Y.getBoundingClientRect();
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) pares.push((X.textContent || "").trim().slice(0, 16) + " X " + (Y.textContent || "").trim().slice(0, 16));
      }
      const larg = document.documentElement.clientWidth;
      const linha = [...document.querySelectorAll(".waiting-line")].find(x => /a partida é em 3D/.test(x.textContent));
      const lr = linha ? linha.getBoundingClientRect() : null;
      return { tela: rt, sobre: pares.slice(0, 4), rola: document.documentElement.scrollWidth > larg + 1, linha: !!linha, linhaFora: !!lr && (lr.right > larg + 1 || lr.left < -1) };
    }, w + "x" + h));
  }
  await A.p.setViewportSize(A.vp);
  await print(A, "s7-sala-3d");
  confere("S7 nada sobre nada na sala com a linha \"a partida é em 3D\" (360, 390, 844 × 390, 1280)", nada.every(x => x.linha && !x.sobre.length && !x.rola && !x.linhaFora), nada);
  for (const cl of [A, B]) await cl.p.evaluate(() => { TM.sala3d.jogar = window.__jogarOrig; });
  void s7;
} catch (e) {
  confere("o roteiro inteiro sem exceção", false, String(e && e.stack || e).slice(0, 600));
}
for (const cl of [A, B]) { const ep = await cl.p.evaluate(() => window.__errosPagina || []).catch(() => []); erros.push(...ep.map(x => cl.nome + ": " + x)); }
confere("nenhum erro de página", erros.length === 0, erros);
console.log("\nOK: " + ok.length + "  FALHAS: " + falhas.length);
if (falhas.length) console.log("FALHOU:\n  " + falhas.join("\n  "));
await nav.close();
process.exit(falhas.length ? 1 : 0);
