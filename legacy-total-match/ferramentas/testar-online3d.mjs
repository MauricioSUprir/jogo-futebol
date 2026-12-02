/* Teste de ponta a ponta do Online 3D no Total Match (pedido do dono de 16/10: "duas pessoas consigam jogar uma contra a
   outra"; js/online3d.js). Dois aparelhos = dois contextos do Chromium (armazenamento separado: Ana na edição pro, celular
   em pé; Bruno na pública, PC), com o WebRTC DE VERDADE entre eles no loopback (--disable-features=
   WebRtcHideLocalIpsWithMdns). O Firebase NUNCA é o de verdade: o SDK do gstatic é trocado por um falso que fala com um
   banco em memória aqui no Node (ferramentas/lib/banco-falso.mjs, que se comporta como o SDK compat: o mesmo js/net.js do
   TM roda por cima dele — login anônimo, número, presença…), com cache, transação, ouvintes e onDisconnect (rodam quando a
   página recarrega ou fecha). O quadro do 3D é uma página de ensaio
   (__eco3d.html, servida aqui) que lê o pedido, recebe a porta e ecoa. Com --golaco, o GOLAÇO de verdade no lugar dele: a
   partida online entre os dois aparelhos (a IA joga pelos dois pelo bit IA do menu aberto) com o mesmo jogo nos dois —
   itens G1–G3 (G1c: a cena de substituição do ANFITRIÃO vale nos dois — item 30), e o teste acaba ali.
   O site precisa estar montado como no GitHub Pages: o TM na raiz e o 3D em /golaco/. Ex.:
     mkdir -p /tmp/site && for f in legacy-total-match/*; do ln -sfn "$PWD/$f" /tmp/site/; done && ln -sfn "$PWD/golaco" /tmp/site/golaco
     (cd /tmp/site && python3 -m http.server 8283)
     TM_SENHA_VIVERDE=... node legacy-total-match/ferramentas/testar-online3d.mjs [http://127.0.0.1:8283] [pasta-dos-prints]
   A senha do Viverde FC vem SÓ da variável TM_SENHA_VIVERDE (nunca no código nem em arquivo); sem ela, o item 9 sai como
   "pulado" e a Ana joga com um clube comum.
   Confere:
     1 "Online 3D" em "Mais modos" (ícone Lucide + nome, sem emoji) e a grade com 13 atalhos (o Leilão é o 13º: PC e tablet
       7 + 6; celular 3 + 3 + 3 + 3 + 1);
     2 criar sala: código de 5 letras, link ?online3d=, QR; o nó salas3d/{código} no banco com a versão e o anfitrião;
     3 código inexistente, sala cheia e versão diferente: a mensagem certa na tela;
     4 entrar pelo código e o anfitrião RECUSAR: o convidado sai com o aviso e não entra de novo; o anfitrião volta a esperar;
     5 fechar a sala apaga o nó; entrar pelo LINK (?online3d=) e o anfitrião ACEITAR; a ligação que não dá (prazo forçado):
       a mensagem da seção 4.2 nos dois;
     6 "Tentar de novo" pelo convidado: os dois aparelhos ligam por WebRTC em ≤ 20 s, os dois canais abertos, o nó rtc (com
       os IPs) apagado;
     7 10 pings: a linha "Conexão boa (N ms)" nos dois e o D0 entre 3 e 10;
     8 times: cada um escolhe o SEU (a Ana com o Viverde FC e a senha; o Bruno um clube da edição pública) e vê o do outro;
     9 Pronto nos dois → os dois quadros abrem com o pedido online (modo, sala, semente igual, nomes, D0 igual, proto 1, lado
       0/1, userSide, os mesmos times, uniformes escolhidos pelo anfitrião) e a porta (estado 'aberto');
    10 a porta nos dois sentidos: pacotes binários (canal 'jogo') e controle (canal 'ctrl', inclusive um de 40 KB em pedaços);
    11 fim igual nas duas telas (os dois nomes, vitória × derrota, o placar) e o h2h/ranking gravados UMA vez (anfitrião);
    12 "Jogar de novo": a mesma sala liga de novo e abre outra partida; o Bruno SAI no meio (abandono: fair play no aparelho
       dele), a porta da Ana recebe 'fechado' e o W.O. dela conta (h2h 2);
    13 Sair apaga a sala; nada sobre nada nas telas do Online 3D (360, 390, 844×390, 1280); nenhum erro de página.
   --caso convite (item 43 do GOLAÇO: o convite pela lista de amigos; só ele, e o teste acaba ali) — Ana amiga de Bruno e de Dani
   (offline), Carla de ninguém:
     V1 a sala esperando mostra "Chamar um amigo" com os amigos da Ana — o Bruno online com "Chamar", a Dani offline sem botão —
        e nunca a Carla;
     V2 "Chamar" no Bruno: users/uidBruno/invite com tipo online3d, o código e o from; convites/uidBruno na sala; a linha diz
        "Convite enviado";
     V3 o Bruno, noutra tela, vê a janela "Convite para o Online 3D" com Aceitar e Recusar — sem campo de texto (sem chat) e sem
        emoji;
     V4 o Bruno recusa: o convite some, a sala marca convites/uidBruno/recusou e a Ana vê "Bruno recusou o convite." e
        "Chamar de novo";
     V5 o convite FORJADO pela Carla (não é amiga: gravado direto no banco, as regras deixam) não aparece no Bruno e some do banco;
        o sendInvite da Ana para a Carla é recusado ("Só amigos…") e nada é gravado;
     V6 a Dani fica online (a lista muda ao vivo) e a Ana chama a Dani e o Bruno de novo; o Bruno ACEITA: vai ao Online 3D e entra
        na sala esperando o aceite; a Ana vê "Bruno entrou na sala" com Aceitar e Recusar (nada aceito sozinho: a sala continua
        privada); o convite do Bruno some;
     V7 a Ana aceita o Bruno: o convite que ainda esperava na Dani é apagado (o do mesmo código), e os dois começam a ligar;
     V8 nada sobre nada na sala esperando com a lista (360, 390, 844×390, 1280) e nenhum erro de página. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const { playwright, rotearCdn } = await import(path.join(AQUI, "../../golaco/tools/lib/navegador.mjs"));
const CASO = (() => { const i = process.argv.indexOf("--caso"); return i >= 0 ? process.argv[i + 1] : null; })();
const args = process.argv.slice(2).filter((a, i, l) => !a.startsWith("--") && l[i - 1] !== "--caso");
const BASE = (args[0] || "http://127.0.0.1:8283").replace(/\/$/, "");
const PASTA = args[1] || "/tmp/testar-online3d";
const SENHA = process.env.TM_SENHA_VIVERDE || "";
// --golaco: no lugar do quadro de ensaio, o GOLAÇO de verdade (a partida online entre os dois aparelhos, a IA jogando pelos
// dois pelo bit IA do menu aberto): o mesmo jogo nos dois (os hashes a cada 60 passos), e o teste acaba ali (itens G)
const GOLACO = process.argv.includes("--golaco");
fs.mkdirSync(PASTA, { recursive: true });

/* ---------------- o banco falso (Firebase Realtime Database em memória) e o SDK falso na página ---------------- */
// ferramentas/lib/banco-falso.mjs: o servidor aqui no Node e, na página, o SDK compat falso (cache, transação pelo cache,
// TIMESTAMP no servidor, .info, onDisconnect) — banco.instalar(contexto) troca o SDK do gstatic e liga a página ao banco
const { BancoFalso } = await import(path.join(AQUI, "lib/banco-falso.mjs"));
const banco = new BancoFalso();

/* ---------------- o quadro de ensaio do 3D (ecoa a porta) ---------------- */
const ECO_HTML = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Ensaio do 3D</title>
<body style="margin:0;background:#0b2a1a;color:#fff;font:16px sans-serif"><p style="padding:20px">Quadro de ensaio do Online 3D</p>
<script>
(function () {
  var id = new URLSearchParams(location.search).get("tm"), ped = null;
  try { ped = JSON.parse(localStorage.getItem("tm3d:pedido:" + id)); } catch (e) {}
  var E = window.__eco = { id: id, pedido: ped, porta: null, portas: 0, viaPorts: false, bin: [], ctrl: [], estados: [] };
  addEventListener("message", function (e) {
    var d = e.data;
    if (!d || d.tipo !== "tm3d:porta" || d.id !== id) return;
    var p = (e.ports && e.ports[0]) || d.porta;
    E.viaPorts = !!(e.ports && e.ports[0]); E.portas++; E.porta = p; E.protoPorta = d.proto;
    p.onmessage = function (ev) { var m = ev.data; if (!m) return;
      if (m.t === "j") E.bin.push(Array.from(new Uint8Array(m.b)));
      else if (m.t === "c") E.ctrl.push(m.m);
      else if (m.t === "estado") E.estados.push(m); };
  });
  E.manda = function (n, lado) { for (var i = 0; i < n; i++) { var b = new Uint8Array([lado, i, 7, 7]).buffer; E.porta.postMessage({ t: "j", b: b }, [b]); } };
  E.ctrlManda = function (m) { E.porta.postMessage({ t: "c", m: m }); };
  E.fim = function (resultado, online) { parent.postMessage({ tipo: "tm3d:fim", id: id, resultado: resultado, online: online }, location.origin); };
  E.sair = function (extra) { parent.postMessage(Object.assign({ tipo: "tm3d:sair", id: id }, extra || {}), location.origin); };
  parent.postMessage({ tipo: "tm3d:pronto", id: id }, location.origin);
})();
</script></body></html>`;

/* ---------------- os dois aparelhos ---------------- */
const { chromium } = playwright();
const nav = await chromium.launch({ headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
const erros = [];
async function aparelho(nome, uid, viewport, opc) {
  const cx = await nav.newContext({ viewport, deviceScaleFactor: 1, hasTouch: !!opc.toque, isMobile: !!opc.toque, serviceWorkers: "block" });
  await banco.instalar(cx);   // o SDK do gstatic vira o falso, ligado ao banco daqui
  await cx.route(/__eco3d\.html/, r => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: ECO_HTML }));
  if (GOLACO) await rotearCdn(cx);   // o three.js do GOLAÇO pelo cache local (o Chromium daqui não passa pelo proxy)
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
const A = await aparelho("Ana", "uidAna", { width: 390, height: 844 }, { toque: true, pro: true });
const B = await aparelho("Bruno", "uidBruno", { width: 1280, height: 800 }, { toque: false, pro: false });
for (const cl of [A, B]) {
  await cl.p.goto(BASE + "/index.html", { waitUntil: "load" });
  await cl.p.waitForFunction(() => window.TM && TM.online3d && TM.tm3d && TM.ui && TM.data, null, { timeout: 60000 });
  await cl.p.evaluate(g => { if (!g) TM.tm3d.PASTA = "__eco3d.html"; }, GOLACO);
}

const falhas = [], ok = [];
function confere(nome, cond, info) { (cond ? ok : falhas).push(nome + (info != null ? " — " + JSON.stringify(info).slice(0, 900) : "")); console.log((cond ? "ok    " : "FALHA ") + nome); }
const espera = ms => new Promise(r => setTimeout(r, ms));
const est = cl => cl.p.evaluate(() => TM.online3d.estado());
const tela = cl => cl.p.evaluate(() => (document.querySelector(".screen.is-active") || document.body).innerText.replace(/\s+/g, " "));
const clica = (cl, rx, sel = "button") => cl.p.evaluate(([rx, sel]) => { const x = [...document.querySelectorAll(sel)].find(e => new RegExp(rx).test(e.textContent.trim()) && e.offsetParent !== null); if (x) x.click(); return !!x; }, [rx, sel]);
async function ate(cl, fn, arg, ms = 15000) { try { await cl.p.waitForFunction(fn, arg, { timeout: ms, polling: 100 }); return true; } catch (e) { return false; } }
const fase = (cl, f, ms) => ate(cl, f => TM.online3d.estado().fase === f, f, ms);
async function print(cl, nome) { await cl.p.screenshot({ path: path.join(PASTA, nome + ".png"), fullPage: true }).catch(() => {}); }
async function confirmaSheet(cl, rotulo) { await espera(150); return cl.p.evaluate(r => { const b = [...document.querySelectorAll(".sheet-overlay .sheet-item")].find(x => x.textContent.trim() === r); if (b) b.click(); return !!b; }, rotulo); }
async function quadroDe(cl, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const fr = cl.p.frames().find(f => /__eco3d\.html\?tm=/.test(f.url()));
    if (fr && await fr.evaluate(() => !!(window.__eco && window.__eco.portas > 0)).catch(() => false)) return fr;
    await espera(150);
  }
  return null;
}

// nada sobre nada: os clicáveis visíveis da tela (o mesmo critério de ferramentas/testar-sobreposicao.mjs)
const sobreposicao = pg => pg.evaluate(() => {
  const sel = "button, a[href], [role=button], input, select, .chosen-team, .vit-mais-b, .o3d-con, .share-code, .o3d-link, .qr-box";
  const els = [...document.querySelectorAll(sel)].filter(e => {
    const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity < 0.05 || cs.pointerEvents === "none") return false;
    const rc = e.getBoundingClientRect(); if (rc.width < 4 || rc.height < 4) return false;
    let a = e.parentElement; while (a) { const c2 = getComputedStyle(a); if (c2.display === "none" || c2.visibility === "hidden" || +c2.opacity < 0.05) return false; a = a.parentElement; }
    return true;
  });
  const nome = e => (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : e.tagName) + (e.textContent ? ' "' + e.textContent.trim().slice(0, 18) + '"' : "");
  const pares = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const X = els[i], Y = els[j];
    if (X.contains(Y) || Y.contains(X)) continue;
    const a = X.getBoundingClientRect(), bb = Y.getBoundingClientRect();
    const ix = Math.min(a.right, bb.right) - Math.max(a.left, bb.left), iy = Math.min(a.bottom, bb.bottom) - Math.max(a.top, bb.top);
    if (ix > 1 && iy > 1) pares.push(nome(X) + " X " + nome(Y));
  }
  const larg = document.documentElement.clientWidth;
  const fora = els.filter(e => { const rc = e.getBoundingClientRect(); return rc.right > larg + 1 || rc.left < -1; }).map(nome);
  return { n: els.length, sobre: pares, fora, rolaLado: document.documentElement.scrollWidth > larg + 1 };
});
const nadaSobre = [];
async function nadaSobreNada(cl, rotulo) {
  for (const [w, h] of [[360, 740], [390, 844], [844, 390], [1280, 800]]) {
    await cl.p.setViewportSize({ width: w, height: h });
    await espera(350);
    await cl.p.evaluate(() => document.querySelectorAll(".toast").forEach(t => t.remove()));
    const s = await sobreposicao(cl.p);
    nadaSobre.push({ tela: rotulo + " " + w + "x" + h, n: s.n, sobre: s.sobre.slice(0, 4), fora: s.fora.slice(0, 4), rolaLado: s.rolaLado });
    await cl.p.screenshot({ path: path.join(PASTA, `nada-${rotulo}-${w}x${h}.png`), fullPage: true }).catch(() => {});
  }
  await cl.p.setViewportSize(cl.vp);
  await espera(200);
}

if (CASO === "convite") await casoConvite();

try {
  /* 1) Mais modos */
  await A.p.evaluate(() => TM.ui.go("modes"));
  await espera(600);
  const mais = await A.p.evaluate(() => {
    const b = [...document.querySelectorAll(".vit-mais-b")].find(x => /Online 3D/.test(x.textContent));
    return b ? { texto: b.textContent.trim(), icone: !!b.querySelector("svg.tm-ic"), emoji: /\p{Extended_Pictographic}/u.test(b.textContent) } : null;
  });
  confere("1 'Online 3D' em Mais modos (ícone Lucide + nome, sem emoji)", !!mais && mais.icone && !mais.emoji && mais.texto === "Online 3D", mais);
  const grade = [];
  for (const [w, h] of [[1280, 800], [1440, 900], [820, 1180], [360, 740]]) {
    await A.p.setViewportSize({ width: w, height: h });
    await A.p.evaluate(() => TM.ui.go("modes"));
    await espera(400);
    grade.push(await A.p.evaluate(w => {
      const bs = [...document.querySelectorAll(".vit-mais-b")].filter(b => b.offsetParent !== null);
      const tops = [...new Set(bs.map(b => Math.round(b.getBoundingClientRect().top)))].sort((a, b) => a - b);
      const quebra = bs.filter(b => b.lastElementChild && b.lastElementChild.getBoundingClientRect().height > 22).map(b => b.textContent.trim());
      return { tela: w, n: bs.length, linhas: tops.map(t => bs.filter(b => Math.round(b.getBoundingClientRect().top) === t).length), quebra };
    }, w));
  }
  await A.p.setViewportSize(A.vp);
  confere("1 grade de 13 atalhos (com o Leilão): PC 7 + 6 (1280 e 1440, sem nome quebrado), tablet 7 + 6, celular 3 + 3 + 3 + 3 + 1",
    grade.every(g => g.n === 13 && !g.quebra.length) && grade[0].linhas.join() === "7,6" && grade[1].linhas.join() === "7,6" && grade[2].linhas.join() === "7,6" && grade[3].linhas.join() === "3,3,3,3,1", grade);
  await A.p.evaluate(() => TM.ui.go("modes"));
  await espera(300);
  await A.p.evaluate(() => [...document.querySelectorAll(".vit-mais-b")].find(x => /Online 3D/.test(x.textContent)).click());
  const prontaA = await ate(A, () => TM.ui.current() === "online3d" && [...document.querySelectorAll("button")].some(b => b.textContent.trim() === "Criar sala"), null, 20000);
  confere("1 a tela do Online 3D abre pelo atalho, com a conta online (falsa) pronta e 'Criar sala'", prontaA);
  await print(A, "1-entrada");
  await nadaSobreNada(A, "entrada");

  /* 2) criar sala */
  // (a versão do TM vem da página: o teste esperava "v373" escrito à mão e reprovava a cada versão nova — v376 do item 31, v377)
  const VER = await A.p.evaluate(() => TM.versao());
  await clica(A, "^Criar sala$");
  await fase(A, "esperando");
  let eA = await est(A);
  const cod1 = eA.codigo;
  const t2 = await tela(A);
  const no = banco.ler("salas3d/" + cod1);
  const temQr = await A.p.evaluate(() => !!document.querySelector(".o3d-qr svg"));
  confere("2 criar sala: código de 5 letras na tela, link ?online3d=, QR e o nó no banco (anfitrião, versão, esperando)",
    /^[A-HJ-NP-Z2-9]{5}$/.test(cod1 || "") && t2.includes(cod1) && t2.includes("?online3d=" + cod1) && temQr && !!no && no.anfitriao === "uidAna" && no.versaoTM === VER && /^v\d+$/.test(VER) && no.estado === "esperando" && no.partidaN === 1 && no.nomeA === "Ana",
    { cod1, no });
  await print(A, "2-sala");
  await nadaSobreNada(A, "sala");

  /* 3) erros ao entrar */
  await B.p.evaluate(() => TM.ui.go("online3d"));
  await ate(B, () => !!document.querySelector(".o3d-codigo"), null, 20000);
  async function tentaEntrar(cl, codigo) {
    await cl.p.fill(".o3d-codigo", codigo);
    await cl.p.evaluate(() => { const e = document.querySelector(".o3d-erro"); if (e) { e.textContent = ""; e.hidden = true; } });
    await clica(cl, "^Entrar$");
    await ate(cl, () => { const e = document.querySelector(".o3d-erro"); return !!e && !e.hidden && e.textContent.length > 0; }, null, 8000);
    return cl.p.evaluate(() => document.querySelector(".o3d-erro")?.textContent || "");
  }
  const agora = Date.now();
  banco.gravar("salas3d/CHEAA", { anfitriao: "uidX", nomeA: "Xavier", criada: agora, versaoTM: VER, proto: 1, estado: "esperando", partidaN: 1, convidado: "uidY", nomeC: "Yara", naSalaC: 1 });
  banco.gravar("salas3d/VERSA", { anfitriao: "uidZ", nomeA: "Zeca", criada: agora, versaoTM: "v1", proto: 1, estado: "esperando", partidaN: 1 });
  const e1 = await tentaEntrar(B, "ZZZZZ"), e2 = await tentaEntrar(B, "cheaa"), e3 = await tentaEntrar(B, "VERSA");
  confere("3 código inexistente / sala cheia / versão diferente: as mensagens certas (minúscula vale)",
    e1 === "Código não encontrado." && e2 === "Essa sala já tem dois jogadores." && e3 === "Versões diferentes do Total Match: atualizem a página nos dois aparelhos (v1 × " + VER + ").", [e1, e2, e3]);
  await print(B, "3-erro");
  banco.gravar("salas3d/CHEAA", null); banco.gravar("salas3d/VERSA", null);

  /* 4) entrar pelo código e o anfitrião recusar */
  await B.p.fill(".o3d-codigo", cod1.toLowerCase());
  await clica(B, "^Entrar$");
  const bEsp = await fase(B, "aguardaAceite");
  const aEntrou = await fase(A, "entrou");
  const t4 = await tela(A);
  confere("4 entrar pelo código: o Bruno espera o aceite e a Ana vê 'Bruno entrou na sala' com Aceitar e Recusar",
    bEsp && aEntrou && /Bruno entrou na sala/i.test(t4) && /Aceitar/.test(t4) && /Recusar/.test(t4) && banco.ler("salas3d/" + cod1 + "/convidado") === "uidBruno", t4.slice(0, 200));
  await print(A, "4-entrou");
  await nadaSobreNada(A, "entrou");
  await clica(A, "^Recusar$");
  const bFora = await ate(B, () => TM.online3d.estado().fase === null && /recusou/.test(document.body.innerText), null, 10000);
  const aEsp = await fase(A, "esperando");
  const rec = banco.ler("salas3d/" + cod1);
  const e4 = await tentaEntrar(B, cod1);
  confere("4 recusar: o Bruno sai com 'O anfitrião recusou a sua entrada.', não entra de novo, e a Ana volta a esperar",
    bFora && aEsp && rec && !rec.convidado && rec.recusados && rec.recusados.uidBruno === true && e4 === "O anfitrião recusou a sua entrada nesta sala.", { e4, rec });
  await print(B, "4-recusado");

  /* 5) fechar a sala; entrar pelo link e aceitar */
  await clica(A, "^Fechar a sala$");
  await confirmaSheet(A, "Sair");
  const fechou = await ate(A, () => TM.online3d.estado().fase === null, null, 8000);
  await espera(300);
  confere("5 fechar a sala apaga o nó do banco", fechou && banco.ler("salas3d/" + cod1) == null, banco.ler("salas3d/" + cod1));
  await clica(A, "^Criar sala$");
  await fase(A, "esperando");
  const cod2 = (await est(A)).codigo;
  await B.p.goto(BASE + "/index.html?online3d=" + cod2, { waitUntil: "load" });
  await B.p.waitForFunction(() => window.TM && TM.online3d, null, { timeout: 60000 });
  await B.p.evaluate(g => { if (!g) TM.tm3d.PASTA = "__eco3d.html"; }, GOLACO);
  const bLink = await fase(B, "aguardaAceite", 20000);
  const aEntrou2 = await fase(A, "entrou");
  confere("5 entrar pelo LINK (?online3d=): o Bruno entra direto e a Ana vê o pedido", bLink && aEntrou2 && (await est(B)).codigo === cod2);
  // a ligação que não dá (prazo curtíssimo nos dois): a tela da seção 4.2 nos dois; "Tentar de novo" pelo convidado
  await A.p.evaluate(() => { TM.online3d.api.PRAZO_MS = 1; });
  await B.p.evaluate(() => { TM.online3d.api.PRAZO_MS = 1; });
  await clica(A, "^Aceitar$");
  const falhouA = await fase(A, "falhou", 10000), falhouB = await fase(B, "falhou", 10000);
  const TXT_FALHA = "Não deu para ligar os dois aparelhos direto. A rede de um de vocês bloqueia a conexão direta (comum no 4G). Tentem os dois no mesmo Wi-Fi, ou outro Wi-Fi.";
  const tfA = await tela(A), tfB = await tela(B);
  confere("5 ligação que não dá: a mensagem clara da seção 4.2 nos dois, com Tentar de novo e Sair",
    falhouA && falhouB && tfA.includes(TXT_FALHA) && tfB.includes(TXT_FALHA) && /Tentar de novo/.test(tfA) && /Tentar de novo/.test(tfB), { falhouA, falhouB, tfA: tfA.slice(0, 160) });
  await print(A, "5-falhou");
  await nadaSobreNada(A, "falhou");
  await A.p.evaluate(() => { TM.online3d.api.PRAZO_MS = 15000; });
  await B.p.evaluate(() => { TM.online3d.api.PRAZO_MS = 15000; });
  const t0lig = Date.now();
  await clica(B, "^Tentar de novo$");

  /* 6) ligando */
  const ligouA = await fase(A, "times", 22000), ligouB = await fase(B, "times", 22000);
  const tLig = Date.now() - t0lig;
  eA = await est(A); let eB = await est(B);
  await espera(400);
  const rtc = banco.ler("salas3d/" + cod2 + "/rtc");
  confere("6 'Tentar de novo' (pedido pelo convidado): os dois aparelhos ligam por WebRTC (≤ 20 s), canais abertos e o nó rtc apagado do banco",
    ligouA && ligouB && tLig <= 20000 && eA.lig?.estado === "aberto" && eB.lig?.estado === "aberto" && rtc == null, { tLig, ligA: eA.lig, ligB: eB.lig, rtc: rtc ? Object.keys(rtc) : null });

  /* 7) pings */
  const medido = await ate(A, () => { const e = TM.online3d.estado(); return e.D0 != null && e.rtt != null; }, null, 8000);
  await ate(B, () => TM.online3d.estado().rtt != null, null, 5000);
  eA = await est(A); eB = await est(B);
  const linhaA = await A.p.evaluate(() => document.querySelector(".o3d-con")?.textContent || ""), linhaB = await B.p.evaluate(() => document.querySelector(".o3d-con")?.textContent || "");
  confere("7 10 pings: 'Conexão boa (N ms)' nos dois e D0 entre 3 e 10", medido && eA.D0 >= 3 && eA.D0 <= 10 && /^Conexão boa \(\d+ ms\)$/.test(linhaA) && /^Conexão boa \(\d+ ms\)$/.test(linhaB), { D0: eA.D0, rttA: eA.rtt, rttB: eB.rtt, linhaA, linhaB, par: eA.lig?.par });

  /* 8) os times */
  async function escolhe(cl, regra) {
    await clica(cl, "^Escolher o meu time$", "button");
    await ate(cl, () => TM.ui.current() === "pick-team" && document.querySelectorAll(".tp-row").length > 5, null, 8000);
    return regra(cl);
  }
  let viverde = false;
  const nomeA = await escolhe(A, async cl => {
    const temEsp = await cl.p.evaluate(() => [...document.querySelectorAll(".tp-row")].some(x => /Viverde FC/.test(x.textContent)));
    if (SENHA && temEsp) {
      await cl.p.evaluate(() => [...document.querySelectorAll(".tp-row")].find(x => /Viverde FC/.test(x.textContent)).click());
      await cl.p.waitForSelector(".vv-senha", { timeout: 5000 });
      await cl.p.fill(".vv-senha", "senha-errada-de-teste");
      await clica(cl, "^Liberar$");
      await espera(600);
      const recusou = await cl.p.evaluate(() => !!document.querySelector(".vv-senha") && !TM.viverde.liberado());
      await cl.p.fill(".vv-senha", SENHA);
      await clica(cl, "^Liberar$");
      await ate(cl, () => TM.ui.current() === "online3d", null, 8000);
      viverde = recusou && (await est(cl)).meu?.id === "viverde";
    } else {
      await cl.p.evaluate(() => [...document.querySelectorAll(".tp-row")].filter(x => !/Viverde/.test(x.textContent))[2].click());
      await ate(cl, () => TM.ui.current() === "online3d", null, 8000);
    }
    return (await est(cl)).meu?.nome;
  });
  const nomeB = await escolhe(B, async cl => {
    await cl.p.evaluate(() => [...document.querySelectorAll(".tp-row")].filter(x => !/Viverde/.test(x.textContent))[5].click());
    await ate(cl, () => TM.ui.current() === "online3d", null, 8000);
    return (await est(cl)).meu?.nome;
  });
  const veA = await ate(A, n => document.body.innerText.includes(n), nomeB, 8000), veB = await ate(B, n => document.body.innerText.includes(n), nomeA, 8000);
  eA = await est(A); eB = await est(B);
  confere("8 cada um escolhe o SEU time e vê o do outro ao vivo" + (SENHA ? " (a Ana com o Viverde FC: a senha errada é recusada, a certa libera)" : " (Viverde pulado: sem TM_SENHA_VIVERDE)"),
    !!nomeA && !!nomeB && veA && veB && eA.dele?.nome === nomeB && eB.dele?.nome === nomeA && (!SENHA || viverde), { nomeA, nomeB, viverde, deleA: eA.dele, deleB: eB.dele });
  await print(A, "8-times-ana"); await print(B, "8-times-bruno");
  await nadaSobreNada(A, "times"); await nadaSobreNada(B, "times-pc");

  /* 9) pronto → os dois quadros abrem com o pedido e a porta */
  // (item 33: a duração do online é a do ANFITRIÃO — a Ana com 5 min, o Bruno com 8 e o Lenda — e nunca vai a dificuldade)
  await A.p.evaluate(() => TM.storage.saveSettings(Object.assign(TM.storage.settings(), { tempo3d: 5, difficulty: "facil" })));
  await B.p.evaluate(() => TM.storage.saveSettings(Object.assign(TM.storage.settings(), { tempo3d: 8, difficulty: "lenda" })));
  // (item 30: a "Cena de substituição" do GOLAÇO — golaco.prefs.v1, mesma origem — ligada na Ana e desligada no Bruno: no online
  // vale a do anfitrião nos dois, pelo controle que passa pela porta do TM)
  if (GOLACO) {
    await A.p.evaluate(() => { const k = "golaco.prefs.v1", p = JSON.parse(localStorage.getItem(k) || "{}"); p.substituicao = true; localStorage.setItem(k, JSON.stringify(p)); });
    await B.p.evaluate(() => { const k = "golaco.prefs.v1", p = JSON.parse(localStorage.getItem(k) || "{}"); p.substituicao = false; localStorage.setItem(k, JSON.stringify(p)); });
  }
  await clica(B, "^Pronto$");
  const aViu = await ate(A, () => /Bruno está pronto/.test(document.body.innerText), null, 6000);
  await clica(A, "^Pronto$");
  if (GOLACO) {
    const quadroG = async (cl, ms = 180000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        const fr = cl.p.frames().find(f => /golaco\/index\.html\?tm=/.test(f.url()));
        if (fr && await fr.evaluate(() => !!(window.__golaco && window.__golaco.pronto && window.__golaco.online)).catch(() => false)) return fr;
        await espera(300);
      }
      return null;
    };
    const [gA, gB] = await Promise.all([quadroG(A), quadroG(B)]);
    if (!gA || !gB) for (const cl of [A, B]) for (const f of cl.p.frames()) console.log("  quadro", cl.nome, f.url().slice(0, 140), JSON.stringify(await f.evaluate(() => ({ g: !!window.__golaco, pronto: window.__golaco?.pronto, online: !!window.__golaco?.online, erro: document.querySelector('#erro, .erro, #carregando')?.textContent?.slice(0, 200) ?? null, pedido: (() => { try { const id = new URLSearchParams(location.search).get('tm'); const p = JSON.parse(localStorage.getItem('tm3d:pedido:' + id)); return p ? { modo: p.modo, online: !!p.online, home: !!p.home } : null; } catch (e) { return String(e); } })() })).catch(e => String(e).slice(0, 200))));
    confere("G1 os dois GOLAÇOs abrem com o pedido online", !!gA && !!gB);
    if (gA && gB) {
      for (const g of [gA, gB]) await g.evaluate(() => window.__golaco.abrirMenu());   // a IA joga pelos dois (bit IA)
      const ateN = (g, n) => g.waitForFunction(k => (window.__golaco.online?.n ?? 0) >= k, n, { timeout: 360000 }).then(() => true, () => false);
      const [ra, rb] = await Promise.all([ateN(gA, 900), ateN(gB, 900)]);
      const ler = g => g.evaluate(() => { const o = window.__golaco.online; return { n: o.n, D: o.D, rtt: o.rtt, lado: o.lado, hashes: o.hashes, conexao: o.conexao, placar: o.placar }; });
      const oa = await ler(gA), ob = await ler(gB);
      const mh = new Map(oa.hashes), com = ob.hashes.filter(([n]) => mh.has(n)), dif = com.filter(([n, h]) => mh.get(n) !== h).length;
      // (item 33: os dois mundos com a duração da Ana — 5 min = 18 000 ticks — e sem dificuldade)
      const aj = await Promise.all([gA, gB].map(g => g.evaluate(() => ({ ticks: window.__golaco.mundo.partida.ticksPorTempo, dif: window.__golaco.mundo.dificuldade ?? null, ped: window.__golaco.tm.pedido.partida.minutosPorTempo, pedDif: window.__golaco.tm.pedido.partida.dificuldade ?? null }))));
      confere("G1b a duração do anfitrião (5 min) nos dois mundos, sem dificuldade (item 33)", aj.every(x => x.ticks === 18000 && x.dif === null && x.ped === 5 && x.pedDif === null), aj);
      // (item 30) a cena de substituição da Ana (ligada) também no Bruno (a dele desligada)
      const subst = await Promise.all([gA, gB].map(g => g.evaluate(() => window.__golaco.cenaSubst.ligada())));
      confere("G1c a cena de substituição do anfitrião (ligada na Ana) vale nos dois aparelhos (desligada no Bruno), pela porta do TM (item 30)", subst[0] === true && subst[1] === true, subst);
      // (item 113 da FILA do golaco: as fotos com a Ana pro de anfitriã e o Bruno na pública) o pedido é o MESMO nos dois aparelhos
      // e leva a edição da anfitriã: as fotos aceitas (o time dela, montado num aparelho pro) são as mesmas nos dois quadros e
      // pertencem só ao lado dela (o time do Bruno, montado na pública, não tem foto); o contrário — a anfitriã na pública — não
      // mostra foto nenhuma, nem a do convidado pro (o pedido público: golaco teste-ponte-tm P10b)
      const fotos = await Promise.all([gA, gB].map(g => g.evaluate(async () => {
        const G = window.__golaco, t0 = performance.now();
        while (performance.now() - t0 < 15000 && G.tm.fotos.n > 0 && G.tm.fotos.prontas + G.tm.fotos.erros < Math.min(4, G.tm.fotos.n)) await new Promise(r => setTimeout(r, 200));
        const ids = [...G.mundo.jogadores.map(j => j.id)].filter(id => G.tm.fotos.de(id).url).sort((a, b) => a - b);
        return { edicao: G.tm.pedido.edicao, n: G.tm.fotos.n, ids, prontas: G.tm.fotos.prontas, erros: G.tm.fotos.erros, lados: [...new Set(ids.map(id => (id >= 2001 ? 1 : 0)))] };
      })));
      confere("G1d as fotos com a anfitriã pro e o convidado na pública: o pedido pro nos dois; as mesmas fotos aceitas nos dois quadros, só do lado da anfitriã (0); nenhum erro ao carregar (item 113)",
        fotos.every(f => f.edicao === "pro" && f.n > 0 && f.erros === 0 && f.prontas > 0 && f.lados.length === 1 && f.lados[0] === 0) && fotos[0].ids.join() === fotos[1].ids.join(), fotos);
      confere("G2 a partida anda nos dois aparelhos (WebRTC de verdade pela porta do TM) com o mesmo jogo",
        ra && rb && com.length >= 5 && dif === 0 && oa.lado === 0 && ob.lado === 1,
        { n: [oa.n, ob.n], D: [oa.D, ob.D], rtt: [oa.rtt, ob.rtt], comuns: com.length, dif, conexao: [oa.conexao, ob.conexao], placar: [oa.placar, ob.placar] });
      await print(A, "G-ana"); await print(B, "G-bruno");
    }
    confere("G3 nenhum erro de página (nos dois aparelhos)", erros.length === 0, erros.slice(0, 4));
    console.log(`\nOK: ${ok.length}${falhas.length ? `  FALHAS: ${falhas.length}\n` + falhas.join("\n") : ""}`);
    console.log(`\ntestar-online3d --golaco: ${falhas.length ? "REPROVOU" : "PASSOU"} (${ok.length} ok, ${falhas.length} falhas)`);
    await nav.close();
    process.exit(falhas.length ? 1 : 0);
  }
  const [fA, fB] = await Promise.all([quadroDe(A), quadroDe(B)]);
  let pedA = null, pedB = null, portaA = null, portaB = null;
  if (fA && fB) {
    pedA = await fA.evaluate(() => window.__eco.pedido); pedB = await fB.evaluate(() => window.__eco.pedido);
    portaA = await fA.evaluate(() => ({ portas: __eco.portas, viaPorts: __eco.viaPorts, proto: __eco.protoPorta, estados: __eco.estados.map(e => e.estado), nome: __eco.estados[0]?.nome }));
    portaB = await fB.evaluate(() => ({ portas: __eco.portas, viaPorts: __eco.viaPorts, proto: __eco.protoPorta, estados: __eco.estados.map(e => e.estado), nome: __eco.estados[0]?.nome }));
  }
  const oA = pedA?.online, oB = pedB?.online;
  const pedidoOk = !!pedA && !!pedB && pedA.modo === "online" && pedB.modo === "online" && pedA.v === 2 && pedA.id !== pedB.id
    && oA.sala === cod2 && oB.sala === cod2 && Number.isInteger(oA.semente) && oA.semente > 0 && oA.semente <= 4294967295 && oA.semente === oB.semente
    && JSON.stringify(oA.nomes) === '["Ana","Bruno"]' && JSON.stringify(oB.nomes) === '["Ana","Bruno"]' && oA.D0 === oB.D0 && oA.D0 >= 3 && oA.D0 <= 10
    && oA.proto === 1 && oB.proto === 1 && oA.lado === 0 && oB.lado === 1 && pedA.userSide === "home" && pedB.userSide === "away"
    && pedA.controle == null && pedB.controle == null && pedA.home.name === nomeA && pedA.away.name === nomeB && pedB.home.name === nomeA && pedB.away.name === nomeB
    && JSON.stringify(pedA.home) === JSON.stringify(pedB.home) && JSON.stringify(pedA.away) === JSON.stringify(pedB.away)
    && [0, 1, 2].includes(pedA.home.kitEscolhido) && [0, 1, 2].includes(pedA.away.kitEscolhido) && pedA.home.players.length >= 11 && pedA.away.players.length >= 11
    && JSON.stringify(pedA.partida) === JSON.stringify(pedB.partida) && pedA.edicao === "pro"
    // (item 33: a duração da Config do anfitrião — 5; a do Bruno é 8 — e nenhuma dificuldade no pedido do online)
    && pedA.partida.minutosPorTempo === 5 && !("dificuldade" in pedA.partida);
  confere("9 Pronto nos dois: os dois quadros abrem com o MESMO pedido online (sala, semente u32, nomes, D0, proto 1, lado 0/1, userSide, times e uniformes; a duração do anfitrião, sem dificuldade)",
    aViu && pedidoOk, { aViu, A: pedA && { id: pedA.id, online: oA, userSide: pedA.userSide, home: pedA.home.name, away: pedA.away.name, kits: [pedA.home.kitEscolhido, pedA.away.kitEscolhido], edicao: pedA.edicao, partida: pedA.partida }, B: pedB && { id: pedB.id, online: oB, userSide: pedB.userSide } });
  confere("9 a porta chega nos dois quadros (tm3d:porta, e.ports[0], proto 1) com o estado 'aberto' e o nome do outro",
    !!portaA && !!portaB && portaA.portas >= 1 && portaB.portas >= 1 && portaA.viaPorts && portaB.viaPorts && portaA.proto === 1 && portaA.estados[0] === "aberto" && portaB.estados[0] === "aberto" && portaA.nome === "Bruno" && portaB.nome === "Ana", { portaA, portaB });
  await print(A, "9-quadro-ana");

  /* 10) a porta nos dois sentidos */
  if (fA && fB) {
    const grande = "x".repeat(40000);
    await fA.evaluate(g => { __eco.manda(50, 0); __eco.ctrlManda({ tipo: "teste", lado: 0, n: 1 }); __eco.ctrlManda({ tipo: "grande", lado: 0, s: g }); }, grande);
    await fB.evaluate(g => { __eco.manda(50, 1); __eco.ctrlManda({ tipo: "teste", lado: 1, n: 2 }); __eco.ctrlManda({ tipo: "grande", lado: 1, s: g }); }, grande);
    await espera(1500);
    const rA = await fA.evaluate(() => ({ bin: __eco.bin.filter(b => b[0] === 1 && b[2] === 7).length, ctrl: __eco.ctrl.map(m => m.tipo + ":" + m.lado + (m.s ? ":" + m.s.length : "")) }));
    const rB = await fB.evaluate(() => ({ bin: __eco.bin.filter(b => b[0] === 0 && b[2] === 7).length, ctrl: __eco.ctrl.map(m => m.tipo + ":" + m.lado + (m.s ? ":" + m.s.length : "")) }));
    confere("10 pela porta, nos dois sentidos: pacotes do canal 'jogo' (≥ 45 de 50 no loopback) e controle pelo 'ctrl' (o de 40 KB inteiro, em pedaços)",
      rA.bin >= 45 && rB.bin >= 45 && rA.ctrl.join() === "teste:1,grande:1:40000" && rB.ctrl.join() === "teste:0,grande:0:40000", { rA, rB });
  } else confere("10 pela porta, nos dois sentidos", false, "os quadros não abriram");

  /* 11) fim igual nas duas telas e o h2h uma vez */
  const R = pedA ? {
    homeGoals: 2, awayGoals: 1,
    gols: [{ lado: 0, tmId: pedA.home.players[9].tmId, nome: pedA.home.players[9].name, minuto: 12 }, { lado: 0, tmId: pedA.home.players[10].tmId, nome: pedA.home.players[10].name, minuto: 55 }, { lado: 1, tmId: pedA.away.players[9].tmId, nome: pedA.away.players[9].name, minuto: 70 }],
    cartoes: [], stats: { possession: [54, 46], shots: [9, 6], onTarget: [4, 2] }
  } : null;
  if (fA && fB) {
    await fA.evaluate(r => __eco.fim(r, { hashFinal: "abc123" }), R);
    await fB.evaluate(r => __eco.fim(r, { hashFinal: "abc123" }), R);
  }
  const resA = await fase(A, "resultado", 8000), resB = await fase(B, "resultado", 8000);
  await espera(2500);
  const tA = await tela(A), tB = await tela(B);
  const par = ["uidAna", "uidBruno"].sort().join("_");
  const h2h1 = banco.ler("h2h/" + par), rk1 = banco.ler("ranking/uidAna");
  confere("11 fim igual nas duas telas: os dois nomes, o placar 2 × 1, Vitória (Ana) × Derrota (Bruno)",
    resA && resB && /Ana × Bruno/.test(tA) && /Ana × Bruno/.test(tB) && /2 × 1/.test(tA) && /2 × 1/.test(tB) && /Vitória/i.test(tA) && /Derrota/i.test(tB) && tA.includes(nomeA) && tB.includes(nomeB), { tA: tA.slice(0, 300), tB: tB.slice(0, 300) });
  confere("11 o h2h e o ranking gravados UMA vez, pelo anfitrião; a ligação fecha depois do fim",
    h2h1?.wins?.uidAna === 1 && !h2h1?.draws && rk1?.wins === 1 && rk1?.played === 1 && banco.ler("ranking/uidBruno")?.played === 1 && (await est(A)).lig == null, { h2h1, rk1 });
  await print(A, "11-fim-ana"); await print(B, "11-fim-bruno");
  await nadaSobreNada(A, "fim");

  /* 12) jogar de novo; o Bruno sai no meio */
  await clica(A, "^Jogar de novo$");
  await espera(400);
  await clica(B, "^Jogar de novo$");
  const deNovoA = await fase(A, "times", 22000), deNovoB = await fase(B, "times", 22000);
  eA = await est(A); eB = await est(B);
  confere("12 'Jogar de novo': a mesma sala liga de novo (partida 2), os times escolhidos continuam, ninguém pronto",
    deNovoA && deNovoB && eA.partidaN === 2 && eB.partidaN === 2 && eA.codigo === cod2 && eA.meu?.nome === nomeA && !eA.prontoEu && !eB.prontoEu, { A: eA.fase, B: eB.fase, nA: eA.partidaN });
  await ate(A, () => TM.online3d.estado().dele != null, null, 6000);
  await ate(B, () => TM.online3d.estado().dele != null, null, 6000);
  await clica(A, "^Pronto$"); await espera(300); await clica(B, "^Pronto$");
  const [gA, gB] = await Promise.all([quadroDe(A), quadroDe(B)]);
  const fpAntes = await B.p.evaluate(() => TM.fairplay.status().abandons);
  if (gA && gB) {
    await gB.evaluate(() => __eco.sair({ abandono: true }));
    const bSaiu = await fase(B, "resultado", 8000);
    const fechadoA = await gA.evaluate(async () => { for (let i = 0; i < 60; i++) { if (__eco.estados.some(e => e.estado === "fechado")) return true; await new Promise(r => setTimeout(r, 100)); } return false; });
    const tB2 = await tela(B);
    const fpDepois = await B.p.evaluate(() => TM.fairplay.status().abandons);
    confere("12 o Bruno sai no meio: a tela dele diz derrota por W.O., o fair play conta o abandono e a porta da Ana recebe 'fechado'",
      bSaiu && /Você saiu da partida/i.test(tB2) && /derrota por W\.O\./i.test(tB2) && fpDepois === fpAntes + 1 && fechadoA, { fpAntes, fpDepois, fechadoA, tB2: tB2.slice(0, 200) });
    await gA.evaluate(() => __eco.fim({ homeGoals: 3, awayGoals: 0, gols: [], cartoes: [], stats: { possession: [50, 50], shots: [0, 0], onTarget: [0, 0] } }, { wo: { vencedor: 0, motivo: "abandono" } }));
    await fase(A, "resultado", 8000);
    await espera(800);
    const tA2 = await tela(A);
    const h2h2 = banco.ler("h2h/" + par);
    confere("12 a Ana fica com a vitória por W.O. (3 × 0) e o h2h vai a 2 (gravado pelo anfitrião)",
      /Vitória por W\.O\./i.test(tA2) && /3 × 0/.test(tA2) && h2h2?.wins?.uidAna === 2 && banco.ler("ranking/uidAna")?.wins === 2, { h2h2, tA2: tA2.slice(0, 200) });
    await print(A, "12-wo-ana"); await print(B, "12-saiu-bruno");
  } else confere("12 a 2ª partida abre", false, { gA: !!gA, gB: !!gB });

  /* 13) sair apaga a sala */
  await clica(B, "^Sair$");
  await clica(A, "^Sair$");
  const saiuA = await ate(A, () => TM.online3d.estado().fase === null, null, 6000);
  await espera(500);
  confere("13 Sair: a sala sai do banco e os dois voltam à entrada", saiuA && banco.ler("salas3d/" + cod2) == null && (await est(B)).fase === null, banco.ler("salas3d"));
} catch (e) {
  confere("o teste rodou até o fim", false, String(e && e.stack || e).slice(0, 600));
}

const ruins = nadaSobre.filter(x => x.sobre.length || x.fora.length || x.rolaLado);
confere("13 nada sobre nada nas telas do Online 3D (entrada, sala, entrou, falhou, times, fim × 360, 390, 844×390, 1280)", ruins.length === 0 && nadaSobre.length >= 20, ruins.length ? ruins : nadaSobre.length);
for (const cl of [A, B]) {
  const e = await cl.p.evaluate(() => window.__errosPagina.slice()).catch(() => []);
  erros.push(...e.map(x => cl.nome + ": " + x));
}
confere("13 nenhum erro de página (nos dois aparelhos)", erros.length === 0, erros);
console.log("\nOK: " + ok.length + "\n" + (falhas.length ? "FALHOU:\n  " + falhas.join("\n  ") + "\n" : ""));
console.log((falhas.length ? "testar-online3d: REPROVOU" : "testar-online3d: PASSOU") + " (" + ok.length + " ok, " + falhas.length + " falhas) · prints em " + PASTA);
await nav.close();
process.exit(falhas.length ? 1 : 0);

/* ---------------- --caso convite (item 43 do GOLAÇO): o convite pela lista de amigos ---------------- */
async function casoConvite() {
  const C = "uidCarla", D = "uidDani";
  banco.gravar("users/uidAna/friends", { uidBruno: true, [D]: true });
  banco.gravar("users/uidBruno/friends", { uidAna: true });
  banco.gravar("users/" + D, { name: "Dani", number: "2222-3333", online: false, friends: { uidAna: true } });
  banco.gravar("users/" + C, { name: "Carla", number: "4444-5555", online: true });
  const emoji = t => /\p{Extended_Pictographic}/u.test(t);
  for (const cl of [A, B]) await cl.p.evaluate(() => { const o = TM.ui.toast; window.__toasts = []; TM.ui.toast = function (m) { window.__toasts.push(String(m)); return o.apply(this, arguments); }; });
  const linhas = () => A.p.evaluate(() => [...document.querySelectorAll(".o3d-amigo")].map(r => ({
    nome: r.querySelector(".friend-name")?.textContent ?? "", sub: r.querySelector(".friend-sub")?.textContent ?? "",
    botao: r.querySelector("button")?.textContent.trim() ?? null, desl: r.querySelector("button")?.getAttribute("aria-disabled") === "true", on: !!r.querySelector(".online-dot.on") })));
  const linha = async nome => (await linhas()).find(x => x.nome === nome) ?? null;
  const clicaAmigo = (nome, rx) => A.p.evaluate(([n, rx]) => { const r = [...document.querySelectorAll(".o3d-amigo")].find(x => x.querySelector(".friend-name")?.textContent === n); const b = r && r.querySelector("button"); if (b && new RegExp(rx).test(b.textContent.trim())) { b.click(); return true; } return false; }, [nome, rx]);
  const pop = () => B.p.evaluate(() => { const p = document.querySelector(".invite-pop"); if (!p) return null; return { titulo: p.querySelector(".ip-title")?.textContent ?? "", sub: p.querySelector(".ip-sub")?.textContent ?? "", botoes: [...p.querySelectorAll("button")].map(b => b.textContent.trim()), campos: p.querySelectorAll("input, textarea").length }; });
  try {
    await A.p.evaluate(() => TM.ui.go("online3d"));
    await ate(A, () => [...document.querySelectorAll("button")].some(b => b.textContent.trim() === "Criar sala"), null, 20000);
    await clica(A, "^Criar sala$");
    await fase(A, "esperando");
    const cod = (await est(A)).codigo;
    await ate(A, () => { const e = TM.online3d.estado(); return !!e.amigos && e.amigos.length >= 2 && e.amigos.some(f => f.uid === "uidBruno" && f.online); }, null, 15000);
    const bru = await linha("Bruno"), dan = await linha("Dani"), todas = await linhas();
    confere("V1 a sala esperando mostra os amigos da Ana: o Bruno online com \"Chamar\", a Dani offline sem botão; a Carla (não é amiga) não aparece",
      !!bru && bru.on && bru.botao === "Chamar" && !!dan && !dan.on && dan.botao === null && /Offline/.test(dan.sub) && !todas.some(x => x.nome === "Carla") && todas.length === 2, todas);
    await print(A, "V1-amigos");
    await nadaSobreNada(A, "convite");
    await B.p.evaluate(() => TM.ui.go("modes"));
    // V2: chamar o Bruno
    await clicaAmigo("Bruno", "^Chamar$");
    const gravou = await ate(A, () => { const e = TM.online3d.estado(); return !!(e.convites && e.convites.uidBruno); }, null, 8000);
    const inv = banco.ler("users/uidBruno/invite");
    await ate(A, () => /Convite enviado/.test([...document.querySelectorAll(".o3d-amigo")].find(r => /Bruno/.test(r.textContent))?.textContent ?? ""), null, 5000);
    const bru2 = await linha("Bruno");
    confere("V2 \"Chamar\" no Bruno: o convite com tipo online3d, o código e o from no banco; convites/uidBruno na sala; a linha \"Convite enviado\"",
      gravou && !!inv && inv.tipo === "online3d" && inv.code === cod && inv.from === "uidAna" && inv.fromName === "Ana" && !!banco.ler("salas3d/" + cod + "/convites/uidBruno") && /Convite enviado/.test(bru2?.sub ?? "") && bru2?.desl === true, { inv, bru2 });
    // V3: a janela no Bruno
    await ate(B, () => !!document.querySelector(".invite-pop"), null, 10000);
    const p1 = await pop();
    confere("V3 o Bruno vê \"Convite para o Online 3D\" com Aceitar e Recusar, sem campo de texto (sem chat) e sem emoji",
      !!p1 && p1.titulo === "Convite para o Online 3D" && /Ana/.test(p1.sub) && p1.botoes.some(b => /Aceitar/.test(b)) && p1.botoes.some(b => /Recusar/.test(b)) && p1.campos === 0 && !emoji(p1.titulo + p1.sub + p1.botoes.join("")), p1);
    await print(B, "V3-convite-bruno");
    // V4: recusar
    await B.p.evaluate(() => [...document.querySelectorAll(".invite-pop button")].find(b => /Recusar/.test(b.textContent)).click());
    const marcou = await ate(A, () => { const e = TM.online3d.estado(); return !!(e.convites && e.convites.uidBruno && e.convites.uidBruno.recusou); }, null, 10000);
    await ate(A, () => (window.__toasts || []).some(t => /Bruno recusou o convite/.test(t)), null, 5000);
    const toastsA = await A.p.evaluate(() => window.__toasts.slice());
    const bru3 = await linha("Bruno");
    const semPop = await ate(B, () => !document.querySelector(".invite-pop"), null, 3000);
    confere("V4 o Bruno recusa: o convite some do banco, a sala marca a recusa e a Ana vê \"Bruno recusou o convite.\" e \"Chamar de novo\"",
      marcou && banco.ler("users/uidBruno/invite") == null && banco.ler("salas3d/" + cod + "/convites/uidBruno/recusou") === true && toastsA.some(t => t === "Bruno recusou o convite.") && bru3?.botao === "Chamar de novo" && semPop, { bru3, toastsA, semPop, inv: banco.ler("users/uidBruno/invite"), rec: banco.ler("salas3d/" + cod + "/convites/uidBruno") });
    // V5: o forjado e o de quem não é amigo
    banco.gravar("users/uidBruno/invite", { from: C, fromName: "Carla", code: cod, ts: Date.now(), tipo: "online3d" });
    await espera(2500);
    const p2 = await pop(), forj = banco.ler("users/uidBruno/invite");
    const envio = await A.p.evaluate(([c, cod]) => new Promise(ok => TM.net.sendInvite(c, cod, (r, e) => ok({ r, e }), { tipo: "online3d" })), [C, cod]);
    confere("V5 o convite forjado pela Carla (não é amiga) não aparece no Bruno e some do banco; o sendInvite da Ana para a Carla é recusado e nada é gravado",
      !p2 && forj == null && envio.r === false && /Só amigos/.test(envio.e || "") && banco.ler("users/" + C + "/invite") == null, { p2, forj, envio });
    // V6: a Dani online (ao vivo); a Ana chama a Dani e o Bruno de novo; o Bruno aceita
    banco.gravar("users/" + D + "/online", true);
    await ate(A, () => (TM.online3d.estado().amigos || []).some(f => f.uid === "uidDani" && f.online), null, 8000);
    await clicaAmigo("Dani", "^Chamar$");
    await ate(A, () => { const e = TM.online3d.estado(); return !!(e.convites && e.convites.uidDani); }, null, 8000);
    await clicaAmigo("Bruno", "^Chamar de novo$");
    await ate(B, () => !!document.querySelector(".invite-pop"), null, 10000);
    await B.p.evaluate(() => [...document.querySelectorAll(".invite-pop button")].find(b => /Aceitar/.test(b.textContent)).click());
    const bEntrou = await fase(B, "aguardaAceite", 20000), aViu = await fase(A, "entrou", 15000);
    await espera(600);
    const tA6 = await tela(A);
    confere("V6 o Bruno aceita: vai ao Online 3D e entra na sala esperando o aceite; a Ana vê \"Bruno entrou na sala\" com Aceitar e Recusar (nada aceito sozinho); o convite do Bruno some; o da Dani espera",
      bEntrou && aViu && (await est(B)).codigo === cod && /Bruno entrou na sala/i.test(tA6) && /Aceitar/.test(tA6) && /Recusar/.test(tA6) && banco.ler("salas3d/" + cod + "/aceito") == null
        && banco.ler("users/uidBruno/invite") == null && banco.ler("users/" + D + "/invite")?.code === cod, { bEntrou, aViu, tA6: tA6.slice(0, 160), dani: banco.ler("users/" + D + "/invite"), bru: banco.ler("users/uidBruno/invite"), aceito: banco.ler("salas3d/" + cod + "/aceito"), codB: (await est(B)).codigo, cod });
    await print(A, "V6-entrou");
    // V7: a Ana aceita
    await clica(A, "^Aceitar$");
    await espera(1500);
    const ligando = ["ligando", "times", "falhou"].includes((await est(A)).fase);
    confere("V7 a Ana aceita o Bruno: o convite que esperava na Dani é apagado (o do mesmo código) e os dois começam a ligar",
      banco.ler("users/" + D + "/invite") == null && banco.ler("salas3d/" + cod + "/aceito") === "uidBruno" && ligando, { dani: banco.ler("users/" + D + "/invite"), fase: (await est(A)).fase });
    await clica(B, "^Sair da sala$"); await confirmaSheet(B, "Sair");
    await A.p.evaluate(() => TM.online3d.sair());
  } catch (e) {
    confere("o caso convite rodou até o fim", false, String(e && e.stack || e).slice(0, 600));
  }
  const ruins = nadaSobre.filter(x => x.sobre.length || x.fora.length || x.rolaLado);
  confere("V8 nada sobre nada na sala esperando com a lista de amigos (360, 390, 844×390, 1280)", ruins.length === 0 && nadaSobre.length >= 4, ruins.length ? ruins : nadaSobre.length);
  for (const cl of [A, B]) {
    const e = await cl.p.evaluate(() => window.__errosPagina.slice()).catch(() => []);
    erros.push(...e.map(x => cl.nome + ": " + x));
  }
  confere("V8 nenhum erro de página (nos dois aparelhos)", erros.length === 0, erros);
  console.log("\nOK: " + ok.length + "\n" + (falhas.length ? "FALHOU:\n  " + falhas.join("\n  ") + "\n" : ""));
  console.log((falhas.length ? "testar-online3d --caso convite: REPROVOU" : "testar-online3d --caso convite: PASSOU") + " (" + ok.length + " ok, " + falhas.length + " falhas) · prints em " + PASTA);
  await nav.close();
  process.exit(falhas.length ? 1 : 0);
}
