/* ================= TOTAL MATCH 3D — partidas em 3D =================
   O jogo é um só: o Total Match. O motor 3D (pasta golaco/, no mesmo site — o GOLAÇO novo) abre em TODA partida do seu time
   (item 124; dono, 05/11: "essa tela pré jogo é no lugar daqueles dois botões de jogar 3d ou simular; quando clica em jogar, já
   entra essa tela, e é em todos os modos"): o "Jogar" do modo abre o 3D na tela antes do jogo — "Jogar partida" (no estádio) ou
   "Simular partida" (o 3D fecha com 'tm3d:sair' {motivo: 'simular'} e o TM simula lance a lance, como a janela antiga fazia).
   A Config "Partidas do seu time" (settings.partidasTela): "tela" (padrão) | "simular" (não abre o 3D). O partidas3d antigo
   (perguntar | 3d | simular, da janela "Jogar em 3D / Simular" que saiu) é ignorado: a migração para a tela é única por
   construção (a chave é nova). Sem WebGL 2, a partida é simulada (um aviso por sessão). O motor antigo (futebol3d/) continua
   publicado como reserva e lê os mesmos campos da versão 1 do pedido.

   Como os dois conversam (mesmo endereço = mesmo armazenamento do navegador):
     TM → localStorage["tm3d:pedido:<id>"] = { v, id, titulo, home, away, userSide, controle, partida }
          e abre o 3D num quadro (iframe) por cima do TM: golaco/index.html?tm=<id>
     3D → window.parent.postMessage({ tipo: "tm3d:tela" | "tm3d:pronto" | "tm3d:fim" | "tm3d:sair", id, resultado, motivo? })
          (o resultado também fica em localStorage["tm3d:resultado:<id>"], se a mensagem se perder; o 'tm3d:sair' diz o motivo:
          "simular" = o "Simular partida" da tela, calado; "erro" = o 3D não subiu — sem WebGL 2, pedido sumido —, com o aviso)
          'tm3d:tela' (v380, item 106 do GOLAÇO — a tela cedo): a tela antes do jogo do 3D já está à vista, ENQUANTO o 3D monta (ela tem o
          "Simular partida" e o [<]): o TM tira o aviso "Abrindo o estádio 3D…" e o X e para o aviso de demora; a porta do Online 3D
          continua no 'tm3d:pronto' (o 3D pronto). O motor antigo (futebol3d/) não manda o 'tm3d:tela': o 'tm3d:pronto' faz o de sempre.
          Ao sair ('tm3d:sair' / 'tm3d:fim'), o quadro some da vista NA HORA e o remove() — o desmonte da página do 3D, da mesma origem
          e no mesmo fio do TM: 1–9 s no Chromium sem GPU — fica para depois de o TM pintar a tela dele
   Cada time leva nome, sigla, cores, uniformes, os jogadores (11 titulares na ordem da prancheta
   + reservas) com atributos, posição e aparência, e a identidade (v2): o MESMO escudo que o TM
   mostra (TM.img.clubImg/nationImg; Ultimate: o escudo desenhado), bandeira, liga, técnico e o
   estádio (nome, capacidade, foto). A partida leva mando neutro, público e clássico (simOpts).
   Cada jogador leva o tmId: o resultado volta com quem marcou de verdade.
   controle (o lado do usuário): null (o time todo, a troca livre) | { tmId } (só o meu jogador: o Rumo ao Estrelato titular) |
   { tmId, entraMin } (o Rumo ao Estrelato no BANCO, item 38 do GOLAÇO: a IA joga pelos dois até a parada depois do minuto
   entraMin; ele entra pela substituição e só então é controlado — o resultado traz jogador.entrou, o minuto da entrada, ou, sem
   ele entrar, banco: { entrou: false } e nenhum jogador) | { assistir: true } (o Palpite da Arena, item 39: ninguém joga; o
   cfg do TM.matchview.play com assistir3d: true, sem pauseSide).
   O 3D cuida dos 90 minutos; a prorrogação e os pênaltis continuam com o Total Match — menos no modo que manda cfg.mataMata
   (itens 36 e 37 do GOLAÇO): o pedido leva partida.mataMata {diferenca, prorrogacao, fora?} e o 3D joga a prorrogação (2 × 15 min de
   jogo) e a disputa de pênaltis no MESMO jogo; o resultado volta com prorrogacao (true) e penaltis {vencedor, placar,
   cobrancas} e o aplicaResultado põe no result score (o final, com a prorrogação), score90, prorrogacao, shootout (o formato do
   TM.engine.shootout) e mata3d (true: o 3D decidiu o confronto — o modo pula a prorrogação e os pênaltis dele).
   O tempo de jogo e a dificuldade (item 33; dono, 17/10): partida.minutosPorTempo (3 | 4 | 5 | 6 | 8 | 10: os minutos reais de
   cada tempo, da Config "Duração em 3D"), partida.dificuldade ("facil" | "normal" | "dificil" | "lenda": a IA adversária no 3D;
   a do simOpts.dificuldade3d — as Batalhas do Ultimate — senão a Config "Dificuldade") e partida.ajustesFixos (true: a pausa do
   3D não muda nenhum dos dois — as Batalhas). O 3D ignora os dois nos Pênaltis e no Livre (sem relógio) e a dificuldade no online.
   resultado = { homeGoals, awayGoals, gols: [{ lado: 0|1, tmId, nome, minuto, penalti, contra, assist }],
                 cartoes: [{ lado, tmId, nome, minuto, cor }], stats: { possession, shots, onTarget },
                 jogador?: { tmId, nota, gols, assist },
                 dificuldade?: a MAIS FÁCIL usada na partida (a pausa do 3D pode mudar no meio), minutosPorTempo?: a duração no apito }
   (o lado do 3D está em golaco/js/ponte-tm.js e golaco/js/ajustes-partida.js)
   O TM LÊ os dois (item 118 do GOLAÇO; contrato "Tempo de jogo e dificuldade", parte "O Total Match lê o que o 3D devolve"): o
   aplicaResultado põe no result dificuldade3d (a dos 4 níveis) e minutos3d (a das 6 durações) — sem eles, ou fora da lista, o
   campo sai — e a última linha da partida diz "(partida jogada em 3D: Difícil, 2 × 6 min)". A regra de cada modo (como as Squad
   Battles do FC, que pagam pelo nível jogado): no Ultimate (ut-modos.js) as moedas da partida de Rivais e da Champions e o XP da
   temporada × RECOMPENSA_NIVEL do nível jogado em 3D (Fácil ×0,75, Normal ×1, Difícil ×1,25, Lenda ×1,5; simulada, ×1); as
   Batalhas pagam pelo nível delas (DIFS, travado no 3D) e o do 3D só pode baixar (o mais fácil dos dois). A duração não muda
   recompensa nenhuma (o FC paga por partida); os outros modos (carreira, Estrelato, Competições, Partida rápida, Arena, online)
   mostram o nível e a duração e não pagam diferente (o Modo Leilão grava o resultado dele sem os dois: leilao-camp.js
   resDo3d). api.ajustesDo3d(r3) → { nivel, minutos } (null o que não vale),
   api.textoAjustes(nivel, minutos) → "Difícil, 2 × 6 min", api.fatorRecompensa(nivel), api.maisFacil(a, b).
   Se o 3D não abrir (sem WebGL 2, sem internet para o three.js), a partida é simulada.
   Pênaltis 3D (dono, 15/10: "modo de pênaltis 3d igual ao golaço, só que versão de pênaltis"; js/penaltis3d.js): o mesmo
   pedido com modo: "penaltis" abre só a DISPUTA de pênaltis (Regra 10 da IFAB) com os dois times; o usuário bate com os
   cobradores do time dele e defende com o goleiro dele. Resultado (sem homeGoals):
   { penaltis: { vencedor: 0|1, placar: [casa, fora], cobrancas: [{ lado, tmId, nome, resultado: "gol"|"defesa"|"fora" }] } }
   Modo Livre 3D (dono, 16/10: "um modo livre, como no fifa, um modo de treino ... a quantidade de jogadores que eu escolher";
   js/livre3d.js): o mesmo pedido com modo: "livre" abre o treino livre (sem relógio, quantos jogadores em cada time e a
   câmera escolhidos na pausa do 3D), sem trava ("só o meu jogador") e, se vier, com a escolha inicial
   livre: { linha: [casa, fora] (0–10; o time do usuário ≥ 1), goleiro: [bool, bool] }. Não tem resultado: tanto
   'tm3d:sair' quanto 'tm3d:fim' ({ livre: { placar } }) só voltam à tela do modo — nada conta.
   Online 3D (dono, 16/10: "duas pessoas consigam jogar uma contra a outra"; js/online3d.js): o pedido pronto, montado pelo
   anfitrião da sala, com modo: "online" e online: { sala, semente, nomes, D0, proto, lado } (TM.tm3d.jogarOnline). A
   ligação entre os aparelhos fica na página do TM: a cada 'tm3d:pronto' (ou 'tm3d:pedePorta') o quadro recebe uma
   MessagePort ('tm3d:porta'; o protocolo está no topo de js/online3d.js). O fim volta com os dados da mensagem
   (fns.fim(resultado, dados) / fns.sair(dados): dados.abandono, dados.online).
   Modo Leilão (PR 4; PLANO-LEILAO.md §3.6): o cfg do TM.matchview.play pode trazer o gancho gravar(origem, dados) → Promise(o
   resultado GRAVADO) e o aoAbrir(tipo) (a 1ª 'tm3d:tela' ou 'tm3d:pronto'). Com o gancho, o fim do 3D grava ANTES de mostrar
   (gravar('3d', r3)), o "Simular partida" da tela e o 3D que nem abriu gravam o simulado (gravar('simulado', titulares | null)), o
   3D aberto e fechado sem resultado não grava nada, e o 2D mostra só o gravado, SEM pausa; "Sempre simular" e sem WebGL 2 também
   (gravar('simulado', null)). simOpts.duracao3d (a sala) vale no lugar da Config "Duração em 3D". Com o gancho, também: o
   aoAbrir recebe o id do pedido (aoAbrir(tipo, pedidoId)); o aoResultado(r3) recebe o resultado que o 3D grava no APITO (o TM
   olha o localStorage enquanto o quadro está aberto: a cena do pós-jogo e o "Voltar ao Total Match" vêm depois); o resultado
   fica com a guarda (localStorage["tm3d:guarda:<id>"]) até o modo o soltar (api.soltaResultado(id)) ou passar 1 h; o X e o
   "Simular a partida" da demora pedem o simulado (dados.doTM) mesmo que o 3D abra com a confirmação na tela. api.aberto() diz
   se há um quadro do 3D aberto. Sem o gancho, nada muda. simOpts.notasOcultas (o Modo Leilão com o Overall escondido, PR 6) vira
   partida.notasOcultas: o 3D não mostra a nota de ninguém (a tela antes do jogo, o Editar time e a pausa). */
(function (global) {
  "use strict";
  var TM = global.TM;
  var el = TM.ui.el;

  var api = {
    PASTA: "golaco/index.html",            // os testes trocam por uma página de ensaio
    PARAMS: "",                               // parâmetros a mais depois do ?tm=<id> (os testes: "&prepartida=1" — com o
                                              // webdriver a tela antes do jogo fica desligada sem ele)
    ESPERA_MS: 30000                          // sem sinal do 3D nesse tempo: oferece simular
  };

  /* ---------- utilidades ---------- */
  // o motor 3D (golaco/) precisa de WebGL 2
  function webgl() {
    try { var c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch (e) { return false; }
  }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function sorteio(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function escolhe(arr, r) { return arr[Math.floor(r() * arr.length)]; }
  function rgb(h) { h = String(h || "#888888").replace("#", ""); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lum(h) { var c = rgb(h); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
  function dist(a, b) { var x = rgb(a), y = rgb(b); return Math.sqrt(Math.pow(x[0] - y[0], 2) + Math.pow(x[1] - y[1], 2) + Math.pow(x[2] - y[2], 2)); }
  function tom(h, f) { var c = rgb(h).map(function (v) { return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); }); return "#" + c.map(function (v) { return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
  function contraste(h) { return lum(h) > 0.55 ? "#111111" : "#ffffff"; }
  // mesmo clarear/escurecer dos uniformes do TM (placeholders.js)
  function soma(h, d) { var c = rgb(h).map(function (v) { v = Math.max(0, Math.min(255, Math.round(v + d))); return (v < 16 ? "0" : "") + v.toString(16); }); return "#" + c.join(""); }
  function clareia(h, pct) { return soma(h, Math.round(255 * pct / 100)); }
  function escurece(h, pct) { return soma(h, -Math.round(255 * pct / 100)); }

  /* ---------- preferência (Config "Partidas do seu time"; item 124) ----------
     "tela" (padrão: o 3D abre na tela antes do jogo — Jogar partida ou Simular partida) | "simular" (o 3D não abre). Lida a cada
     partida (nunca na carga: o teste-ponte-tm P11 carrega este arquivo sem o TM.storage). O partidas3d antigo não conta. */
  function preferencia() { try { return TM.storage.settings().partidasTela === "simular" ? "simular" : "tela"; } catch (e) { return "tela"; } }
  // sem WebGL 2 a partida é simulada como sempre; o aviso sai uma vez por sessão (em toda partida ele seria barulho)
  var avisouSemWebgl = false;
  function avisaSemWebgl() {
    if (avisouSemWebgl) return;
    avisouSemWebgl = true;
    try { TM.ui.toast("Este aparelho não tem WebGL 2, que o 3D precisa: as partidas do seu time são simuladas.", "alerta"); } catch (e) {}
  }

  /* ---------- time do TM → time do 3D ---------- */
  var POS_3D = { GOL: "GOL", ZAG: "ZAG", LD: "LD", LE: "LE", VOL: "VOL", MC: "MC", MEI: "MEI", MD: "MD", ME: "ME", CA: "CA", SA: "ATA", PD: "PD", PE: "PE" };
  var POS_SETOR = { GK: "GOL", DF: "ZAG", MF: "MC", FW: "CA" };
  // o 3D tem 4 desenhos táticos: cada formação do TM vai para o mais parecido
  var FORM_3D = { "4-3-3": "4-3-3", "4-2-3-1": "4-2-3-1", "4-4-2": "4-4-2", "3-5-2": "3-5-2",
    "4-1-4-1": "4-2-3-1", "4-5-1": "4-2-3-1", "4-4-1-1": "4-2-3-1", "4-1-2-1-2": "4-4-2", "4-2-2-2": "4-4-2", "4-2-4": "4-4-2",
    "3-4-3": "3-5-2", "3-4-1-2": "3-5-2", "3-4-2-1": "3-5-2", "5-3-2": "3-5-2", "5-4-1": "3-5-2", "5-2-3": "3-5-2" };
  var PELES = ["#f2d2bb", "#e8bf9f", "#dcaa85", "#c99169", "#b27a52", "#96603d", "#7a4a2d", "#5c3620", "#462817"];
  var CABELOS = ["#15110e", "#2e1f15", "#4d321e", "#79542f", "#b48d52", "#8f4a22"];
  var GOLEIRO = ["#c9e83a", "#2a9d5c", "#6b6f7a", "#d63b6a", "#f5a524", "#3a7bd5", "#9b5de5", "#ff7a00"];
  var FORMAS = ["heater", "badge", "clipped", "french", "hex", "oval", "roundel", "scallop"];
  var MOTIVOS = ["plain", "stripes", "halves", "hoops", "pales", "rays", "sash"];
  var EMBLEMAS = ["anchor", "falcon", "helm", "locomotive", "palm", "sun", "tower", "wolf"];

  function nomeCurto(n) {
    var a = String(n || "").trim().split(/\s+/);
    if (a.length < 2) return a[0] || "Jogador";
    return a[0][0] + ". " + a.slice(1).join(" ");
  }
  // as CORES REAIS das fotos (dono, 30/11: "as cores e rostos tem que ser iguais"): a pele e o cabelo de cada jogador com foto,
  // tirados da própria foto (golaco/tools/rostos-reais/cores_fotos.py, offline: a mesma conta do tom dos rostos reais) em
  // assets/cores-jogadores.json — {"clubes": {"<liga>-<clube>": {"<jogador>": "rrggbb" (a pele) | "rrggbbRRGGBB" (+ o cabelo) |
  // "-RRGGBB" (só o cabelo)}}}, pela foto "<liga>-<clube>__<jogador>.jpg". Só na edição pro (a das fotos), sob demanda: pedido no
  // tempo ocioso depois da abertura do TM (não atrasa a abertura) e de novo no 1º pedido de partida; antes de chegar, o sorteio
  var CORES = null, coresPedidas = false;
  function pedeCores() {
    if (coresPedidas || CORES) return;
    coresPedidas = true;
    try {
      fetch("assets/cores-jogadores.json?v=" + VERSAO_CORES).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && j.clubes) CORES = j.clubes; else coresPedidas = false; })
        .catch(function () { coresPedidas = false; });
    } catch (e) { coresPedidas = false; }
  }
  var VERSAO_CORES = 1;
  try {
    setTimeout(function () {
      if (!edicaoPro()) return;
      if (typeof global.requestIdleCallback === "function") global.requestIdleCallback(pedeCores, { timeout: 8000 }); else pedeCores();
    }, 4000);
  } catch (e) {}
  // {pele, cabelo} da foto REAL do jogador (assets/jogadores; a importada da carreira própria não tem), ou null
  function coresReais(p) {
    if (!CORES) { pedeCores(); return null; }
    var u = null;
    try { u = TM.img && TM.img.playerPhotoUrl ? TM.img.playerPhotoUrl(p) : null; } catch (e) { u = null; }
    var m = typeof u === "string" ? /(?:^|\/)assets\/jogadores\/([^/?#]+)\.jpg(?:[?#]|$)/.exec(u) : null;
    var partes = m ? m[1].split("__") : null, cl = partes && partes.length === 2 ? CORES[partes[0]] : null;
    var c = cl ? cl[partes[1]] : null;
    if (!c || typeof c !== "string") return null;
    var pele = /^[0-9a-f]{6}/i.test(c) ? "#" + c.slice(0, 6).toLowerCase() : null;
    var cab = c.charAt(0) === "-" ? c.slice(1, 7) : c.slice(6, 12);
    return { pele: pele, cabelo: /^[0-9a-f]{6}$/i.test(cab) ? "#" + cab.toLowerCase() : null };
  }
  // aparência fixa por jogador (mesma em todo jogo): o 3D escolhe o rosto por ela. Na edição pro, a pele e a cor do cabelo de
  // quem tem foto vêm dela (skinFoto/hairFoto: o 3D usa a pele no corpo e na cabeça de quem não tem o rosto real); o resto
  // (o penteado, a altura, o físico, a barba) segue o mesmo sorteio — o MESMO número de chamadas ao r() com ou sem as cores
  function aparencia(p, pro) {
    var r = sorteio(hash("look" + p.id));
    var si = Math.floor(r() * PELES.length), escura = si >= 5;
    var real = pro ? coresReais(p) : null;
    if (real && real.pele) escura = lum(real.pele) < 0.46;   // (a pele da foto escolhe a lista de penteados: PELES[5] tem 0,41)
    var hc = escura ? (r() < 0.9 ? CABELOS[0] : CABELOS[1]) : CABELOS[Math.min(CABELOS.length - 1, Math.floor(Math.pow(r(), 1.4) * CABELOS.length))];
    var estilos = escura ? ["short", "buzz", "curly", "afro", "bald", "short", "buzz", "bun"] : ["short", "short", "buzz", "curly", "long", "bald", "bun", "short"];
    var alt = p.height ? p.height / 100 : 1.70 + r() * 0.2;
    var imc = (p.weight && p.height) ? p.weight / Math.pow(p.height / 100, 2) : 21.5 + r() * 3;
    var o = { skin: PELES[si], hair: escolhe(estilos, r), hairColor: hc, height: Math.round(alt * 100) / 100,
             build: Math.max(0, Math.min(1, (imc - 20) / 6)), beard: r() < 0.3 };
    if (real && real.pele) { o.skin = real.pele; o.skinFoto = true; }
    if (real && real.cabelo) { o.hairColor = real.cabelo; o.hairFoto = true; }
    return o;
  }
  // a FOTO do jogador no 3D (item 31: a cena da comemoração mostra o autor com a foto, o número e o nome; a tela antes do
  // jogo, as fichas). Só na edição pro: as fotos REAIS de licença livre (assets/jogadores, as mesmas do TM) e a importada
  // pela carreira própria (player.photo). O playerPhotoUrl não confere a edição (devolve o player.photo também na pública):
  // a conta é daqui. Endereço absoluto (o 3D roda em /golaco/: sem o abs, 404). A importada (data:) só JPEG/PNG/WebP, até
  // FOTO_MAX caracteres cada e FOTOS_DATA_TIME por time (o pedido vai para o localStorage — "Sem espaço para preparar a
  // partida 3D" — e, no online, pelo canal ctrl); acima, a foto fica de fora (não o jogo)
  var FOTO_MAX = 48000, FOTOS_DATA_TIME = 240000;
  function edicaoPro() { try { return !!(TM.storage && TM.storage.edition && TM.storage.edition() === "pro"); } catch (e) { return false; } }
  function fotoDe(p, orc) {
    if (!orc || !orc.pro || !p) return null;
    var u = null;
    try { u = TM.img && TM.img.playerPhotoUrl ? TM.img.playerPhotoUrl(p) : null; } catch (e) { u = null; }
    if (!u || typeof u !== "string") return null;
    if (/^data:/i.test(u)) {
      if (!/^data:image\/(jpeg|png|webp);base64,/i.test(u) || u.length > FOTO_MAX || orc.data + u.length > FOTOS_DATA_TIME) return null;
      orc.data += u.length;
      return u;
    }
    return abs(u);
  }
  function jogador3d(p, i, vaga, orc) {
    var r = sorteio(hash("pe" + p.id)), a = p.attrs || {};
    var pos = POS_3D[p.pos2] || POS_SETOR[p.pos] || "MC", gol = p.pos === "GK";
    var esq = /^(LE|PE|ME)$/.test(pos) ? r() < 0.75 : r() < 0.2;
    var nota = p.overall || 60;
    var j = {
      tmId: p.id, name: nomeCurto(p.name), nomeCompleto: p.name, num: p.number || (i + 1), pos: pos,
      attrs: { pac: a.pac || nota, sho: a.sho || nota, pas: a.pas || nota, dri: a.dri || nota, def: a.def || nota, phy: a.phy || nota,
               gk: gol ? nota : 8 + Math.floor(r() * 14) },
      overall: nota, foot: esq ? "E" : "D", look: aparencia(p, !!(orc && orc.pro))
    };
    if (vaga) j.slot = [vaga[0], vaga[1], vaga[2]];   // vaga na prancheta do TM: o 3D põe cada um no lugar mais parecido
    var foto = fotoDe(p, orc);
    if (foto) j.foto = foto;                           // só na pro (o 3D lê pelo lado + tmId: golaco/js/tm-fotos.js)
    return j;
  }
  // 11 titulares (na ordem das vagas da formação) + reservas. Time sem escalação montada
  // (adversário da carreira vem ordenado por nota) passa pelo montador de escalação do TM.
  function escalacao(time, formacao) {
    var ps = (time.players || []).filter(Boolean);
    var F = (TM.comp && TM.comp.FORMATIONS) || {};
    var xi = ps.slice(0, 11);
    var gols = xi.filter(function (p) { return p.pos === "GK"; }).length;
    // escalação montada pelo usuário (formação ou posições do time): vale como está, sem o montador
    var doUsuario = !!(time.formation || time.posicoes);
    var pronta = !!F[formacao] && xi.length === 11 && (doUsuario || (gols === 1 && xi[0].pos === "GK"));
    var remontada = false;
    if (!pronta && TM.comp && TM.comp.buildBestLineup && ps.length >= 11) {
      var lu = TM.comp.buildBestLineup(ps, F[formacao] ? formacao : "auto");
      var porId = {}; ps.forEach(function (p) { porId[p.id] = p; });
      var tit = lu.starters.map(function (id) { return porId[id]; }).filter(Boolean), usado = {};
      tit.forEach(function (p) { usado[p.id] = 1; });
      ps = tit.concat(ps.filter(function (p) { return !usado[p.id]; }));
      formacao = lu.formation; remontada = true;
    }
    if (!F[formacao]) formacao = "4-4-2";
    var vagas = (F[formacao] || []).slice();
    // posição LIVRE arrastada no campinho do TM: a vaga do titular é a dela (TM.comp.fieldSlot)
    if (!remontada && time.posicoes && TM.comp && TM.comp.fieldSlot) {
      for (var i = 0; i < 11; i++) { var cp = time.posicoes[i]; if (cp && isFinite(cp[0]) && isFinite(cp[1])) vagas[i] = TM.comp.fieldSlot(cp[0], cp[1]); }
    }
    return { players: ps, formacao: formacao, vagas: vagas };
  }
  function kit(shirt, sleeves, shorts, socks, pattern, second, trim, number, collar) {
    return { shirt: shirt, sleeves: sleeves, shorts: shorts, socks: socks, pattern: pattern, second: second, trim: trim, number: number,
             collar: collar || "crew", sponsor: "TOTAL MATCH", sponsorColor: number };
  }
  // os mesmos 3 uniformes que o TM desenha (placeholders.js kit): cores, padrão e gola pelo clube
  var PADRAO_TM = ["plain", "stripes", "halves", "sash", "hoops", "plain"];
  function uniformeTM(chave, p1, p2, v) {
    var p, s, semente;
    if (v === 1) { p = p2; s = p1; semente = "away"; }
    else if (v === 2) { p = lum(p1) < 0.28 ? clareia(p2, 26) : escurece(p1, 48); s = lum(p) < 0.32 ? clareia(p2, 22) : escurece(p1, 24); semente = "third"; }
    else { p = p1; s = p2; semente = "home"; }
    var h = hash(chave + semente);
    var calcao = dist(s, p) > 70 ? s : contraste(p);
    return kit(p, s, calcao, p, PADRAO_TM[h % 6], s, s, contraste(p), ((h >>> 4) % 2 === 0) ? "v" : "crew");
  }
  function goleiroLonge(cores, r) {
    var ops = GOLEIRO.filter(function (c) { return cores.every(function (x) { return dist(c, x) > 120; }); });
    return escolhe(ops.length ? ops : GOLEIRO, r);
  }
  /* ---------- identidade do time (v2): a MESMA imagem que o TM mostra ---------- */
  // caminho do site (assets/...) vira endereço absoluto: o 3D roda em outra pasta do mesmo site
  function abs(s) {
    if (!s) return null;
    if (/^(data:|blob:|https?:)/i.test(s)) return s;
    try { return new URL(s, global.location.href).href; } catch (e) { return s; }
  }
  function srcDe(fn, x) { try { var im = fn(x, ""); return (im && im.getAttribute && im.getAttribute("src")) || null; } catch (e) { return null; } }
  function nomeDe(v) { return typeof v === "string" ? v : (v && v.name) || ""; }
  // escudo grande demais (PNG importado em data URL) não cabe no pedido: o 3D desenha a sigla
  var ESCUDO_MAX = 220000;
  function identidade(time, clube, nac, p1, sigla) {
    var I = TM.img || {}, D = TM.data || {}, esc = null, tipo = null, st = null, lg = null, paisN = null, foto = null;
    if (clube && I.clubImg) { esc = srcDe(I.clubImg, clube); tipo = clube.crestData ? "importado" : /^data:/i.test(esc || "") ? "gerado" : "real"; }
    else if (nac && I.nationImg) { esc = srcDe(I.nationImg, nac); tipo = "selecao"; }
    else if (time.escudoUT && TM.ut && TM.ut._i && TM.ut._i.escudoSvg) {
      // o do Ultimate ({ forma, simb, cor }) ou o do Modo Leilão ({ escudo: "forma|simb", cor, sigla }: pelo escudoCfg, como o
      // TM.ui.escudoUT do 2D)
      var eu = time.escudoUT, u = TM.ut._i;
      var ecfg = eu.forma || !u.escudoCfg ? eu : u.escudoCfg({ escudo: eu.escudo });
      try { esc = u.escudoSvg(ecfg, eu.cor || p1, sigla); tipo = "ultimate"; } catch (e) { esc = null; }
    }
    if (esc && esc.length > ESCUDO_MAX) { esc = null; tipo = null; }
    try { if (clube && D.stadium) st = D.stadium(clube); } catch (e) {}
    try { if (clube && D.league) lg = D.league(clube.homeLeagueId || clube.leagueId); } catch (e) {}
    try { paisN = nac || (lg && lg.nation && D.nationByName ? D.nationByName(lg.nation) : null); } catch (e) {}
    if (clube && I.stadiumImg) foto = srcDe(I.stadiumImg, clube);
    return {
      escudo: abs(esc), escudoTipo: esc ? tipo : null,
      bandeira: paisN && I.flagImg ? abs(srcDe(I.flagImg, paisN)) : null,
      pais: paisN ? (paisN.name || "") : "", liga: lg ? (lg.name || "") : "", tecnico: nomeDe((clube || nac || {}).coach),
      estadio: st && st.name ? { nome: st.name, capacidade: st.capacity || 0, foto: abs(foto) } : null
    };
  }
  // o título da partida vai ao 3D sem emoji ("⚡ Relâmpago", "👑 Chefão das Lendas", "🏖️ ..."; revisão A3): o js/icones.js limpa o
  // DOM do TM, não o do quadro, e o TM não usa emoji (só o critério dele: TM.icones.semEmoji)
  function tituloSemEmoji(t) {
    try { return TM.icones && TM.icones.semEmoji ? TM.icones.semEmoji(t) : t; } catch (e) { return t; }
  }
  // o empate desta partida CONTINUA no TM (prorrogação ou pênaltis)? o.empateContinua do modo: true/false, ou uma função
  // (gols da casa, gols de fora) → o modo iria a prorrogação/pênaltis com esse empate (a ida e volta depende do placar). Com a
  // função: true/false quando todo empate de 0×0 a 6×6 dá a mesma resposta; senão (ou sem o campo) undefined — o 3D usa a
  // versão curta da cena do pós-jogo no empate, que serve nos dois casos (golaco/PLANO-CENAS.md §5.2)
  function empateContinuaDe(v) {
    if (typeof v === "boolean") return v;
    if (typeof v !== "function") return undefined;
    var r = null;
    for (var g = 0; g <= 6; g++) {
      var x;
      try { x = !!v(g, g); } catch (e) { return undefined; }
      if (r === null) r = x; else if (r !== x) return undefined;
    }
    return r;
  }
  /* O mata-mata no 3D (itens 36 e 37 do GOLAÇO): o modo manda cfg.mataMata = { prorrogacao: true | false } (a prorrogação dele
     antes dos pênaltis, ou direto aos pênaltis, como o modo faz no 2D) e o empate que continua sai do empateContinua(casa, fora)
     dele, sondado de 0×0 a 9×9 (formaDoEmpate): vai ao 3D quando os placares que continuam são exatamente os de casa − fora = d
     (o jogo único: d = 0; a volta: o agregado) ou um placar só (a volta com o gol fora da carreira: o mesmo placar da ida
     invertido — { diferenca: d, fora: os gols do visitante }). Outra forma, ou nenhum empate que continua: null — o 3D cuida dos
     90 minutos e o modo faz a prorrogação e os pênaltis no 2D, como antes. */
  function formaDoEmpate(v) {
    if (v === true) return { diferenca: 0 };
    if (typeof v !== "function") return null;
    var d = null, pts = [];
    try {
      for (var a = 0; a <= 9; a++) for (var b = 0; b <= 9; b++) {
        if (!v(a, b)) continue;
        if (d === null) d = a - b; else if (d !== a - b) return null;
        pts.push(b);
      }
      if (d === null) return null;
      var linha = true;
      for (var c = 0; c <= 9; c++) { var h = c + d; if (h >= 0 && h <= 9 && !v(h, c)) { linha = false; break; } }
      if (linha) return { diferenca: d };
      // (o gol fora: um placar só continua)
      return pts.length === 1 ? { diferenca: d, fora: pts[0] } : null;
    } catch (e) { return null; }
  }
  /* A diferença do empate que continua (a forma da linha casa − fora = d; o gol fora não entra): d ou null. */
  function diferencaDoEmpate(v) {
    var f = formaDoEmpate(v);
    return f && f.fora == null ? f.diferenca : null;
  }
  function mataMataDe(mm, empate) {
    if (!mm || typeof mm !== "object") return null;
    var f = formaDoEmpate(empate);
    if (!f) return null;
    var r = { diferenca: f.diferenca, prorrogacao: mm.prorrogacao !== false };
    if (f.fora != null) r.fora = f.fora;
    return r;
  }
  // contexto da partida (v2): mando neutro, público (0,1–1) e clássico, pelo simOpts do modo; empateContinua (o empate vai a
  // prorrogação/pênaltis no TM: a cena do pós-jogo curta) só quando o modo sabe
  function partidaDe(o, home, away) {
    var so = o.simOpts || {}, a = o.teamA || {}, b = o.teamB || {}, ca = a.club || null, cb = b.club || null, D = TM.data || {};
    var classico = so.derby != null ? !!so.derby : false;
    try { if (so.derby == null && ca && cb && D.areRivals) classico = !!D.areRivals(ca.id, cb.id); } catch (e) {}
    var nomeCl = null;
    try { if (classico && ca && cb && D.derbyName) nomeCl = D.derbyName(ca.id, cb.id) || null; } catch (e) {}
    var pub = typeof so.crowd === "number" && isFinite(so.crowd) ? Math.max(0.1, Math.min(1, so.crowd)) : 0.75;
    var r = { neutro: !!so.neutral, publico: Math.round(pub * 100) / 100, classico: classico, nomeClassico: nomeCl,
             competicao: tituloSemEmoji(o.title || ""), estadio: so.neutral ? null : (home.identidade && home.identidade.estadio) || null };
    var ec = empateContinuaDe(o.empateContinua);
    if (ec !== undefined) r.empateContinua = ec;
    // o tempo de jogo e a dificuldade (item 33): a Config (Duração em 3D, Dificuldade) ou o que o modo manda (as Batalhas)
    var cfg = (TM.storage && TM.storage.settings) ? TM.storage.settings() : {};
    var DUR = [3, 4, 5, 6, 8, 10], NIV = ["facil", "normal", "dificil", "lenda"];
    // (a do modo primeiro: simOpts.duracao3d — o Modo Leilão, fixa para a sala inteira)
    var min = so.duracao3d != null ? +so.duracao3d : +cfg.tempo3d;
    r.minutosPorTempo = DUR.indexOf(min) >= 0 ? min : 4;
    var dif = so.dificuldade3d || so.difficulty || cfg.difficulty;
    r.dificuldade = NIV.indexOf(dif) >= 0 ? dif : "normal";
    if (so.ajustesFixos3d) r.ajustesFixos = true;
    // as notas escondidas do Modo Leilão (PR 6): o 3D mostra os jogadores sem a nota, os números da carta e o GERAL (só a tela;
    // sem o campo, nada muda)
    if (so.notasOcultas) r.notasOcultas = true;
    // o mata-mata no 3D (itens 36 e 37): só com o cfg.mataMata do modo e o empate que continua na forma da diferença
    var mm = mataMataDe(o.mataMata, o.empateContinua);
    if (mm) r.mataMata = mm;
    return r;
  }
  /* time = time do motor do TM ({ id, name, short?, players, club?, nation?, colors?, kitVariant? }) */
  function time3d(time, formacao) {
    var clube = time.club || null, nac = time.nation || null;
    var base = clube || nac || {};
    var chave = base.id || base.name || time.id || time.name;
    var r = sorteio(hash("time" + chave));
    var cores = time.colors || base.colors || null;      // times do Ultimate trazem a cor do escudo
    var p1 = (cores && cores.primary) || escolhe(["#1e6fd9", "#d62828", "#2a9d5c", "#f5a524", "#6a4c93"], r);
    var p2 = (cores && cores.secondary) || "#ffffff";
    if (dist(p1, p2) < 60) p2 = lum(p1) > 0.5 ? "#111111" : "#ffffff";
    var casa = uniformeTM(chave, p1, p2, 0), fora = uniformeTM(chave, p1, p2, 1), terceiro = uniformeTM(chave, p1, p2, 2);
    var gk1 = goleiroLonge([p1, p2, terceiro.shirt], r), gk2 = goleiroLonge([p1, p2, terceiro.shirt, gk1], r);
    var sigla = (base.short || time.short || String(time.name || "TME").replace(/[^A-Za-zÀ-ú]/g, "").slice(0, 3)).toUpperCase().slice(0, 3);
    var esc = escalacao(time, time.formation || formacao);
    // (o teto das fotos importadas é por TIME: no online cada aparelho monta o seu)
    var orc = { pro: edicaoPro(), data: 0 };
    var jogs = esc.players.slice(0, 18).map(function (p, i) { return jogador3d(p, i, i < 11 ? esc.vagas[i] : null, orc); });
    var xi = jogs.slice(0, 11), nota = xi.length ? Math.round(xi.reduce(function (s, p) { return s + p.overall; }, 0) / xi.length) : 70;
    var estadio = null; try { estadio = clube && TM.data.stadium ? TM.data.stadium(clube).name : null; } catch (e) {}
    var id = "tm_" + String(chave || hash(time.name)).replace(/[^a-zA-Z0-9_-]/g, "");
    var kv = time.kitVariant;
    return {
      id: id, name: time.name, short: sigla, city: "", nickname: "", stadium: estadio || ("Arena " + time.name),
      formation: FORM_3D[esc.formacao] || "4-4-2", formacaoTM: esc.formacao,
      rating: nota, style: { press: 0.5, width: 0.5, tempo: 0.5, directness: 0.5 },
      colors: { primary: p1, secondary: p2 }, collar: casa.collar, sponsor: "TOTAL MATCH",
      crest: { shape: escolhe(FORMAS, r), motif: escolhe(MOTIVOS, r), emblem: escolhe(EMBLEMAS, r), metal: r() < 0.5 ? "gold" : "silver",
               stars: 0, initials: sigla, field: p1, motifColor: p2, disc: tom(p1, -0.45), ink: contraste(p1), accent: p2,
               chief: tom(p1, -0.45), chiefText: "#ffffff", ribbon: tom(p1, -0.45), ribbonText: "#ffffff" },
      kits: {
        home: casa, away: fora, third: terceiro,
        gk: kit(gk1, gk1, gk1, gk1, "plain", contraste(gk1), contraste(gk1), contraste(gk1)),
        gkAway: kit(gk2, gk2, gk2, gk2, "plain", contraste(gk2), contraste(gk2), contraste(gk2))
      },
      kitEscolhido: (kv === 0 || kv === 1 || kv === 2) ? kv : null,
      identidade: identidade(time, clube, nac, p1, sigla),
      players: jogs, tm: true
    };
  }

  /* ---------- resultado do 3D → resultado do TM (no mesmo objeto) ---------- */
  function achaJogador(t, g) {
    var ps = (t && t.players) || [];
    for (var i = 0; i < ps.length; i++) if (ps[i].id === g.tmId) return ps[i];
    for (var j = 0; j < ps.length; j++) if (nomeCurto(ps[j].name) === g.nome || ps[j].name === g.nome) return ps[j];
    return null;
  }
  // (a prorrogação do 3D, item 36: os minutos 91–120)
  function minuto(m) { return Math.max(1, Math.min(120, Math.round(m || 1))); }
  /* O tempo de jogo e a dificuldade que o 3D DEVOLVE (item 118): { nivel, minutos } — nivel = a dificuldade mais fácil em que a
     pessoa jogou (um dos 4 níveis do TM) e minutos = a duração de cada tempo no apito (uma das 6 da Config "Duração em 3D"); o que
     faltar ou vier fora da lista é null (o online não traz a dificuldade, nem a partida em que a pessoa não jogou nenhum passo — o
     "Simular o resto" logo no começo: aí vale o nível do modo; os testes do golaço com ?min trazem outras durações) */
  var NIVEIS_3D = ["facil", "normal", "dificil", "lenda"], DURACOES_3D = [3, 4, 5, 6, 8, 10];
  var NOME_NIVEL_3D = { facil: "Fácil", normal: "Normal", dificil: "Difícil", lenda: "Lenda" };
  // as recompensas por dificuldade do Ultimate (Rivais, Champions e o XP da temporada), como as Squad Battles do FC — que pagam
  // pelo nível jogado: × o que o modo paga por partida (golaco/PESQUISA-DIFICULDADE.md §12)
  var RECOMPENSA_NIVEL = { facil: 0.75, normal: 1, dificil: 1.25, lenda: 1.5 };
  function ajustesDo3d(r3) {
    var n = r3 && typeof r3.dificuldade === "string" && NIVEIS_3D.indexOf(r3.dificuldade) >= 0 ? r3.dificuldade : null;
    var m = r3 && typeof r3.minutosPorTempo === "number" && DURACOES_3D.indexOf(r3.minutosPorTempo) >= 0 ? r3.minutosPorTempo : null;
    return { nivel: n, minutos: m };
  }
  function textoAjustes(nivel, minutos) {
    var p = [];
    if (NOME_NIVEL_3D[nivel]) p.push(NOME_NIVEL_3D[nivel]);
    if (DURACOES_3D.indexOf(minutos) >= 0) p.push("2 × " + minutos + " min");
    return p.join(", ");
  }
  function fatorRecompensa(nivel) { return RECOMPENSA_NIVEL[nivel] || 1; }
  function maisFacil(a, b) {
    var ka = NIVEIS_3D.indexOf(a), kb = NIVEIS_3D.indexOf(b);
    if (ka < 0) return kb < 0 ? null : b;
    if (kb < 0) return a;
    return ka <= kb ? a : b;
  }
  function aplicaResultado(result, r3, teamA, teamB) {
    var gols = (r3.gols || []).slice().sort(function (a, b) { return (a.minuto || 0) - (b.minuto || 0); });
    var placar = [0, 0], ev = [], expulsos = [];
    gols.forEach(function (g) {
      var lado = g.lado === 1 ? 1 : 0, t = lado === 0 ? teamA : teamB;
      // gol contra: o autor é do outro time e não conta como gol dele
      var pl = g.contra ? null : achaJogador(t, g);
      var autor = g.contra ? achaJogador(lado === 0 ? teamB : teamA, g) : null;
      placar[lado]++;
      var quem = pl ? pl.name : g.contra ? (autor ? autor.name : (g.nome || "Jogador")) + " (contra)" : (g.nome || "Jogador");
      ev.push({ minute: minuto(g.minuto), type: g.penalti ? "pengoal" : "goal", team: lado,
                player: quem, playerId: pl ? pl.id : null, score: placar.slice(),
                text: g.contra ? "GOL CONTRA! " + quem.replace(" (contra)", "") + " desvia para o próprio gol. Ponto para o " + t.name + "."
                  : (g.penalti ? "PÊNALTI CONVERTIDO! " : "GOL! ") + quem + " marca para o " + t.name + "." });
    });
    (r3.cartoes || []).forEach(function (c) {
      var lado = c.lado === 1 ? 1 : 0, t = lado === 0 ? teamA : teamB, pl = achaJogador(t, c);
      var quem = pl ? pl.name : (c.nome || "Jogador"), verm = c.cor === "red";
      ev.push({ minute: minuto(c.minuto), type: verm ? "red" : "yellow", team: lado, player: quem, playerId: pl ? pl.id : null,
                text: (verm ? "Expulso: " : "Amarelo para ") + quem + " (" + t.name + ")" });
      if (verm) expulsos.push({ id: pl ? pl.id : null, name: quem, side: lado, minute: minuto(c.minuto) });
    });
    var h = r3.homeGoals != null ? r3.homeGoals : placar[0], a = r3.awayGoals != null ? r3.awayGoals : placar[1];
    function placarAte(min) {
      var gs = ev.filter(function (e) { return e.minute <= min && (e.type === "goal" || e.type === "pengoal"); });
      return [gs.filter(function (e) { return e.team === 0; }).length, gs.filter(function (e) { return e.team === 1; }).length];
    }
    var pror = !!r3.prorrogacao;
    ev.push({ minute: 45, type: "half", score: placarAte(45), text: "Fim do 1º tempo" });
    // a prorrogação do 3D (item 36): o fim do tempo normal, o intervalo dela e o fim aos 120'
    if (pror) {
      ev.push({ minute: 90, type: "et", score: placarAte(90), text: "Fim do tempo normal: prorrogação" });
      ev.push({ minute: 105, type: "half", score: placarAte(105), text: "Fim do 1º tempo da prorrogação" });
    }
    ev.sort(function (x, y) { return x.minute - y.minute || (x.type === "half" || x.type === "et" ? 1 : 0) - (y.type === "half" || y.type === "et" ? 1 : 0); });
    // (item 118: o nível e a duração que o 3D devolveu, na última linha e no result — dificuldade3d e minutos3d)
    var aj = ajustesDo3d(r3), ajTx = textoAjustes(aj.nivel, aj.minutos);
    var em3dTx = "(partida jogada em 3D" + (ajTx ? ": " + ajTx : "") + ")";
    ev.push({ minute: pror ? 120 : 90, type: "full", score: [h, a], text: pror ? "Fim da prorrogação! " + em3dTx : "Fim de jogo! " + em3dTx });
    if (aj.nivel) result.dificuldade3d = aj.nivel; else delete result.dificuldade3d;
    if (aj.minutos) result.minutos3d = aj.minutos; else delete result.minutos3d;
    result.score = [h, a];
    // o mata-mata do 3D (itens 36 e 37): o placar dos 90, a prorrogação e a disputa no formato do TM.engine.shootout
    if (pror) { result.prorrogacao = true; result.score90 = placarAte(90); } else { delete result.prorrogacao; delete result.score90; }
    var P3 = r3.penaltis;
    if (P3 && (P3.vencedor === 0 || P3.vencedor === 1) && P3.placar) {
      result.shootout = { winner: P3.vencedor, score: [P3.placar[0] | 0, P3.placar[1] | 0], em3d: true,
        kicks: (P3.cobrancas || []).map(function (k) {
          var lado = k.lado === 1 ? 1 : 0, pl = achaJogador(lado === 0 ? teamA : teamB, k);
          return { side: lado, name: pl ? pl.name : (k.nome || "Jogador"), scored: k.resultado === "gol", player: pl || null };
        }) };
    } else delete result.shootout;
    result.events = ev;
    var st = r3.stats || {};
    result.stats = {
      possession: st.possession || (result.stats && result.stats.possession) || [50, 50],
      shots: st.shots || [Math.max(h, 1) + 4, Math.max(a, 1) + 4],
      onTarget: st.onTarget || [h + 1, a + 1]
    };
    result.injuries = []; result.sentOff = expulsos;
    result.em3d = true;
    if (result.focus && r3.jogador) {
      result.focus = { goals: r3.jogador.gols || 0, rating: r3.jogador.nota || result.focus.rating, injured: false, assists: r3.jogador.assist || 0 };
    }
    return result;
  }

  /* ---------- quadro do 3D por cima do TM ---------- */
  var ativo = null;
  // pedidos/resultados que sobraram (TM fechado com o 3D aberto, aba solta): só existe um 3D aberto por vez. O resultado com a
  // GUARDA (localStorage["tm3d:guarda:<id>"] = a hora: o Modo Leilão, enquanto o jogo dele não fica gravado — o app fechado no
  // pós-jogo do 3D) fica até a guarda sair (soltaResultado) ou passar de 1 h
  var GUARDA_MS = 3600000;
  function guardaViva(id, agora) { var g = +localStorage.getItem("tm3d:guarda:" + id) || 0; return g > 0 && agora - g < GUARDA_MS; }
  function limpaSobras() {
    try {
      var velhas = [], agora = Date.now();
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), m;
        if (!k) continue;
        if ((m = /^tm3d:resultado:(.+)$/.exec(k))) { if (!guardaViva(m[1], agora)) velhas.push(k); }
        else if (/^tm3d:pedido:/.test(k)) velhas.push(k);
        else if ((m = /^tm3d:guarda:(.+)$/.exec(k)) && !guardaViva(m[1], agora)) velhas.push(k);
      }
      velhas.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
  }
  function soltaResultado(id) { try { localStorage.removeItem("tm3d:guarda:" + id); localStorage.removeItem("tm3d:resultado:" + id); } catch (e) {} }
  // textos do quadro (o X, a confirmação e o aviso de demora): a partida é simulada quando o 3D não vem; os Pênaltis 3D
  // (jogarPenaltis) não simulam nada — só voltam à escolha dos times (fns.textos)
  var TEXTOS_PARTIDA = { quadro: "Partida em 3D", sair: "Voltar e simular", confirma: "Sair do 3D?",
    confirmaTexto: "A partida é simulada lance a lance, sem o 3D.", confirmaBotao: "Simular", demora: "Simular a partida" };
  // grava o pedido para o 3D. Sem espaço (os saves do TM moram no MESMO localStorage): de novo sem as fotos importadas (data:, as
  // grandes — item 31) e, se ainda faltar, sem foto nenhuma — a foto sai, o jogo 3D não (antes das fotos o pedido tinha ~18 KB;
  // com as importadas pode passar de 400 KB). true = gravado.
  function gravaPedido(pedido) {
    var chave = "tm3d:pedido:" + pedido.id;
    var tenta = function (txt) { try { localStorage.setItem(chave, txt); return true; } catch (e) { return false; } };
    if (tenta(JSON.stringify(pedido))) return true;
    for (var passo = 0; passo < 2; passo++) {
      var tirou = 0;
      [pedido.home, pedido.away].forEach(function (t) {
        (t && t.players || []).forEach(function (p) {
          if (p && typeof p.foto === "string" && (passo === 1 || /^data:/i.test(p.foto))) { delete p.foto; tirou++; }
        });
      });
      if (tirou && tenta(JSON.stringify(pedido))) return true;
    }
    return false;
  }
  function abre3d(pedido, fns) {
    if (ativo) fecha3d();
    limpaSobras();
    var T = Object.assign({}, TEXTOS_PARTIDA, fns.textos || {});
    if (!gravaPedido(pedido)) { fns.falhou("Sem espaço para preparar a partida 3D."); return; }
    var aviso = el("div", { class: "tm3d-aviso", text: "Abrindo o estádio 3D…" });
    var quadro = el("iframe", { class: "tm3d-quadro", src: api.PASTA + "?tm=" + encodeURIComponent(pedido.id) + (api.PARAMS || ""), allow: "fullscreen; autoplay; gamepad", title: T.quadro });
    // (o X e o botão da demora são pedidos EXPLÍCITOS de sair pelo TM — dados.doTM: a confirmação aberta pode durar até depois
    // de o 3D abrir, e quem a confirma pediu o que ela promete; o modo Leilão grava o simulado com eles)
    var sair = el("button", { class: "tm3d-sair", type: "button", title: T.sair, on: { click: function () {
      TM.ui.confirm(T.confirma, T.confirmaTexto, T.confirmaBotao, function () { termina("sair", null, Object.assign({ doTM: "x" }, T.sairDados || {})); });
    } } }, [TM.ic("x")]);
    var tela = el("div", { class: "tm3d-tela" }, [aviso, quadro, sair]);
    document.body.appendChild(tela);
    document.body.classList.add("tm3d-aberto");
    // tela = o 3D mandou o 'tm3d:tela' (a tela antes do jogo à vista antes do 3D pronto — item 106): o aviso, o X e a demora saem
    var pronto = false, acabou = false, tela3d = false;
    // o "Abrindo o estádio 3D…" some quando a página do 3D já mostra a tela de carregar DELA (a marca do TM no meio da tela: o
    // texto ficava escrito por cima da logo — revisão A7 do item 124, agora em toda partida); o X fica até o 'tm3d:pronto'. Mesmo
    // site: o TM lê o documento do quadro (a página de ensaio dos testes não tem a tela de carregar: o aviso fica)
    var olhaCarga = setInterval(function () {
      if (pronto || acabou || tela3d || !quadro.isConnected) { clearInterval(olhaCarga); return; }
      try {
        var d = quadro.contentDocument;
        if (d && d.getElementById("carregando")) { aviso.style.display = "none"; clearInterval(olhaCarga); }
      } catch (e) { clearInterval(olhaCarga); }
    }, 100);
    var espera = setTimeout(function () {
      if (pronto || acabou || tela3d) return;
      // (a oferta de simular volta à vista, embaixo — no meio fica a tela de carregar do 3D)
      aviso.textContent = "O 3D está demorando para abrir.";
      aviso.classList.add("demora");
      aviso.style.display = "";
      aviso.appendChild(el("button", { class: "btn small", text: T.demora, on: { click: function () { termina("sair", null, Object.assign({ doTM: "demora" }, T.sairDados || {})); } } }));
    }, api.ESPERA_MS);
    function lerResultado() { try { var t = localStorage.getItem("tm3d:resultado:" + pedido.id); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
    // fns.resultado(r3): o resultado que o 3D grava em localStorage já no APITO (antes da cena do pós-jogo, dos melhores momentos
    // e do "Voltar ao Total Match"), uma vez — o Modo Leilão grava já ali (fechar o app no pós-jogo não perde o 3D)
    var olhaRes = fns.resultado ? setInterval(function () {
      if (acabou || !quadro.isConnected) { clearInterval(olhaRes); return; }
      var r = lerResultado();
      if (!r) return;
      clearInterval(olhaRes);
      try { fns.resultado(r); } catch (e) { if (global.console) console.error(e); }
    }, 400) : null;
    function ouvir(e) {
      if (e.origin !== global.location.origin || !e.data || e.data.id !== pedido.id) return;
      if (e.source && quadro.contentWindow && e.source !== quadro.contentWindow) return;
      // a tela antes do jogo do 3D já está à vista (o 3D ainda monta; item 106): ela tem o "Simular partida" e o [<] — o aviso, o X e
      // o aviso de demora saem; a porta do Online 3D NÃO (ela vem com o 'tm3d:pronto')
      if (e.data.tipo === "tm3d:tela") {
        tela3d = true; aviso.style.display = "none"; sair.style.display = "none";
        clearTimeout(espera); clearInterval(olhaCarga);
        abriu("tela");
      }
      // com o 3D no ar, o botão de sair é o do próprio 3D (pausa): o X do TM some para não ficar por cima do placar
      else if (e.data.tipo === "tm3d:pronto") {
        pronto = true; aviso.style.display = "none"; sair.style.display = "none";
        abriu("pronto");
        if (fns.pronto) fns.pronto(quadro.contentWindow, pedido.id);
      }
      // o quadro pede a porta de novo (Online 3D: recarregou ou perdeu a dela)
      else if (e.data.tipo === "tm3d:pedePorta") { if (fns.pronto) fns.pronto(quadro.contentWindow, pedido.id); }
      else if (e.data.tipo === "tm3d:fim") termina("fim", e.data.resultado || lerResultado(), e.data);
      else if (e.data.tipo === "tm3d:sair") termina("sair", null, e.data);
    }
    // o 3D chegou a abrir (a tela antes do jogo à vista ou o 3D pronto): fns.abriu(tipo), uma vez (o Modo Leilão separa "não
    // começou" = simulado de "começou e não gravou" = W.O.)
    var abriuJa = false;
    function abriu(tipo) { if (abriuJa || acabou) return; abriuJa = true; if (fns.abriu) { try { fns.abriu(tipo); } catch (e) { if (global.console) console.error(e); } } }
    // dados = a mensagem do 3D (o Online 3D lê dados.abandono e dados.online); os outros modos ignoram
    function termina(como, res, dados) {
      if (acabou) return;
      acabou = true;
      clearTimeout(espera); clearInterval(olhaCarga); if (olhaRes) clearInterval(olhaRes);
      // o quadro some da vista já; o desmonte depois (fecha3d) — a tela do TM que o fns monta pinta antes
      fecha3d(true);
      // (o resultado com a guarda fica: o modo o solta quando ele estiver gravado)
      try { localStorage.removeItem("tm3d:pedido:" + pedido.id); if (!guardaViva(pedido.id, Date.now())) localStorage.removeItem("tm3d:resultado:" + pedido.id); } catch (e) {}
      if (como === "fim" && res) fns.fim(res, dados || null); else fns.sair(dados || null, abriuJa);
    }
    global.addEventListener("message", ouvir);
    ativo = { tela: tela, ouvir: ouvir };
  }
  /* fecha o quadro do 3D. depois (o fim normal: 'tm3d:sair' / 'tm3d:fim' / o X): a tela some da vista NA HORA (display none, sem
     toque) e o remove() vem depois de o TM pintar — o remove() desmonta a página do 3D (o WebGL), que é da MESMA origem e roda no
     mesmo fio do TM: no Chromium sem GPU leva de 1 a 9 s, e com ele síncrono o quadro do 3D ficava à vista esse tempo todo depois
     do "Simular partida" (item 106). Sem depois (o abre3d com um quadro aberto, o api.fechar): sai na hora, como antes. */
  function fecha3d(depois) {
    if (!ativo) return;
    var tela = ativo.tela;
    global.removeEventListener("message", ativo.ouvir);
    document.body.classList.remove("tm3d-aberto");
    ativo = null;
    if (!depois) { try { tela.remove(); } catch (e) {} return; }
    tela.style.display = "none"; tela.style.pointerEvents = "none";
    var feito = false;
    var tira = function () { if (feito) return; feito = true; try { tela.remove(); } catch (e) {} };
    // (o quadro seguinte da página já sem o 3D e, numa tarefa depois dele, o desmonte; com a aba escondida o requestAnimationFrame
    // não vem: o relógio garante)
    if (global.requestAnimationFrame) global.requestAnimationFrame(function () { setTimeout(tira, 0); });
    setTimeout(tira, 1000);
  }

  /* ---------- jogar uma partida do TM em 3D ----------
     cfg = o mesmo cfg do TM.matchview.play (teamA, teamB, result, pauseSide, formation,
     formationB, title, controle?). Ao fim, o result vira o do 3D e a tela de jogo do TM
     mostra o placar na hora (velocidade instantânea), seguindo o fluxo normal do modo.
     "Simular partida" na tela antes do jogo (ou o X do TM): o result de sempre, lance a lance. */
  // v2 = v1 + identidade de cada time + partida (o motor antigo ignora os campos novos)
  function novoPedido(o) {
    // o cfg.formation do TM é a do time do usuário: jogando fora, ela é a do time B
    var fA = o.formation, fB = o.formationB;
    if (o.userSide === 1 && fB == null) { fB = fA; fA = null; }
    var home = time3d(o.teamA, fA), away = time3d(o.teamB, fB);
    var p = {
      v: 2, id: "j" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
      titulo: tituloSemEmoji(o.title || "") || "Partida", origem: (TM.ui.current && TM.ui.current()) || "",
      home: home, away: away, partida: partidaDe(o, home, away),
      // edição do TM: na pro (licenciada) o 3D desenha o estádio real do mandante; na pública, o Estádio Total Match
      edicao: (function () { try { return TM.storage.edition() === "pro" ? "pro" : "public"; } catch (e) { return "public"; } })(),
      userSide: o.userSide === 1 ? "away" : "home", controle: o.controle || null
    };
    // Pênaltis 3D: só a disputa (o golaco abre direto nela); sem o campo, a partida de sempre
    if (o.modo === "penaltis") { p.modo = "penaltis"; p.controle = null; }
    // Modo Livre 3D: o treino livre (o golaco abre na escolha de jogadores); a escolha inicial é opcional
    else if (o.modo === "livre") {
      p.modo = "livre"; p.controle = null;
      var lv = livreDe(o.livre, o.userSide === 1 ? 1 : 0);
      if (lv) p.livre = lv;
    }
    return p;
  }
  /* Modo Livre: a escolha inicial de jogadores, conferida (o 3D confere de novo): de linha 0–10 em cada time, o time do
     usuário com ≥ 1 de linha (o humano precisa de alguém para controlar) e o goleiro de cada um ligado ou desligado.
     Sem a escolha (ou sem linha): null — o 3D começa com a última que ele guardou (5 contra 5 na primeira vez). */
  function livreDe(l, humano) {
    if (!l || !l.linha || typeof l.linha.length !== "number") return null;
    var linha = [0, 1].map(function (t) {
      var n = Math.round(Number(l.linha[t]));
      if (!isFinite(n)) n = 4;
      return Math.max(t === humano ? 1 : 0, Math.min(10, n));
    });
    var goleiro = [0, 1].map(function (t) { return !l.goleiro || l.goleiro[t] == null ? true : !!l.goleiro[t]; });
    return { linha: linha, goleiro: goleiro };
  }
  // o 3D falhou depois de abrir ('tm3d:sair' com motivo "erro": sem WebGL 2 no quadro, pedido sumido, erro no início): o aviso
  // que a página do 3D mostrava some com o quadro — o TM avisa. O "Simular partida" e o X ficam calados
  function avisoDeSaida(dados) { if (dados && dados.motivo === "erro") TM.ui.toast("O 3D não abriu: partida simulada.", "alerta"); }
  /* partida 3D fora da tela de jogo do TM (ex.: Rumo ao Estrelato, que tem a própria súmula):
     o = { teamA, teamB, formation?, formationB?, userSide: 0|1, controle?: { tmId }, title, simOpts? }
     fns.fim(resultado3d) | fns.sair() (voltou sem jogar — o "Simular partida" da tela, o X do TM — ou o 3D falhou: o modo
     simula como sempre) */
  function jogar3d(o, fns) {
    abre3d(novoPedido(o), { fim: fns.fim, sair: function (dados) { avisoDeSaida(dados); fns.sair(); },
      falhou: function (msg) { TM.ui.toast(msg || "O 3D não abriu: partida simulada.", "alerta"); fns.sair(); } });
  }
  /* Pênaltis 3D: o = { teamA, teamB, userSide: 0|1, title?, simOpts? }; fns.fim(resultado3d) com resultado3d.penaltis |
     fns.sair() (o 3D não abriu ou o usuário saiu) */
  function jogarPenaltis(o, fns) {
    if (!webgl()) { TM.ui.toast("Este aparelho não tem WebGL 2, que os pênaltis em 3D precisam.", "alerta"); if (fns.sair) fns.sair(); return false; }
    abre3d(novoPedido(Object.assign({}, o, { modo: "penaltis", title: o.title || "Disputa de pênaltis" })), {
      fim: function (r3) { if (r3 && r3.penaltis) fns.fim(r3); else if (fns.sair) fns.sair(); },
      sair: function () { if (fns.sair) fns.sair(); },
      falhou: function (msg) { TM.ui.toast(msg || "O 3D não abriu.", "alerta"); if (fns.sair) fns.sair(); },
      // nada é simulado: sair volta à escolha dos times, sem resultado
      textos: { quadro: "Pênaltis em 3D", sair: "Sair dos pênaltis", confirma: "Sair dos pênaltis 3D?",
        confirmaTexto: "A disputa não conta e você volta à escolha dos times.", confirmaBotao: "Sair", demora: "Voltar" }
    });
    return true;
  }
  /* Modo Livre 3D: o = { teamA, teamB, userSide: 0|1, title?, simOpts?, livre?: { linha: [a, b], goleiro: [g0, g1] } };
     fns.sair() quando o usuário sai do treino (ou o 3D não abre) e fns.fim(resultado3d) com resultado3d.livre (o placar do
     treino, só informativo) — sem fns.fim, o fim também chama fns.sair. Nada é simulado nem registrado. */
  function jogarLivre(o, fns) {
    if (!webgl()) { TM.ui.toast("Este aparelho não tem WebGL 2, que o Modo Livre 3D precisa.", "alerta"); if (fns.sair) fns.sair(); return false; }
    abre3d(novoPedido(Object.assign({}, o, { modo: "livre", title: o.title || "Modo Livre" })), {
      fim: function (r3) { if (fns.fim) fns.fim(r3 || null); else if (fns.sair) fns.sair(); },
      sair: function () { if (fns.sair) fns.sair(); },
      falhou: function (msg) { TM.ui.toast(msg || "O 3D não abriu.", "alerta"); if (fns.sair) fns.sair(); },
      // nada é simulado: sair volta à escolha dos times, sem resultado
      textos: { quadro: "Modo Livre em 3D", sair: "Sair do Modo Livre", confirma: "Sair do Modo Livre 3D?",
        confirmaTexto: "O treino não conta e você volta à escolha dos times.", confirmaBotao: "Sair", demora: "Voltar" }
    });
    return true;
  }
  /* Online 3D (js/online3d.js): o pedido já vem pronto (o anfitrião monta e manda ao convidado; cada aparelho põe o
     próprio id, userSide e online.lado). fns.pronto(janelaDoQuadro, id) a cada 'tm3d:pronto'/'tm3d:pedePorta' (entrega
     a MessagePort); fns.fim(resultado3d, dados) | fns.sair(dados) — dados = a mensagem do 3D (abandono, online);
     o X do quadro antes do 3D ficar pronto também é abandono ({ abandono: true }). Opcionais (o par do Modo Leilão, PR 5):
     fns.abriu(tipo) (a 1ª 'tm3d:tela' ou 'tm3d:pronto') e fns.resultado(r3) (o resultado que o 3D grava no apito). */
  function jogarOnline(pedido, fns) {
    if (!webgl()) { TM.ui.toast("Este aparelho não tem WebGL 2, que o Online 3D precisa.", "alerta"); if (fns.sair) fns.sair(null); return false; }
    if (!pedido || pedido.modo !== "online" || !pedido.online || !pedido.home || !pedido.away || !pedido.id) { if (fns.sair) fns.sair(null); return false; }
    abre3d(pedido, {
      pronto: fns.pronto,
      // (o par do Modo Leilão, PR 5: a 1ª tela do 3D à vista e o resultado gravado no apito; o Online 3D da sala não usa)
      abriu: fns.abriu || null,
      resultado: fns.resultado || null,
      fim: function (r3, dados) { if (fns.fim) fns.fim(r3, dados); },
      sair: function (dados) { if (fns.sair) fns.sair(dados); },
      falhou: function (msg) { TM.ui.toast(msg || "O 3D não abriu.", "alerta"); if (fns.sair) fns.sair(null); },
      textos: { quadro: "Partida online em 3D", sair: "Sair da partida", confirma: "Sair da partida online?",
        confirmaTexto: "Conta como derrota por W.O.", confirmaBotao: "Sair", demora: "Sair", sairDados: { abandono: true } }
    });
    return true;
  }
  /* item 124 (revisão A2): o "Simular partida" da tela traz os titulares que ela mostrou (tit = { home: [tmId × 11], away }): a
     escalação montada aqui (escalacao(): o time que não vem pronto é remontado) e a do Personalizar. O result calculado antes de o
     3D abrir usou players.slice(0, 11) — se um lado mudou, os 11 da tela passam à frente (quem fica no XI não muda de índice; quem
     entra ocupa o lugar de quem saiu; quem saiu vira o 1º do banco) e o MESMO result é simulado de novo (Object.assign, como o
     aplicaResultado) com o simOpts do modo. O array de jogadores é trocado, não mexido (o teamFromClub passa o do TM.data). Sem
     mudança (o time pronto e nada personalizado), nada muda: o result de sempre. true = simulou de novo. */
  function ordemDaTela(time, ids) {
    var ps = (time && time.players) || [];
    if (!ids || ids.length !== 11 || ps.length < 11) return null;
    var porId = {}, quer = {};
    ps.forEach(function (p) { if (p) porId[String(p.id)] = p; });
    for (var i = 0; i < 11; i++) { var k = String(ids[i]); if (!porId[k] || quer[k]) return null; quer[k] = 1; }
    var xi = ps.slice(0, 11), fica = {};
    xi.forEach(function (p) { if (p && quer[String(p.id)]) fica[String(p.id)] = 1; });
    if (Object.keys(fica).length === 11) return null;
    var entram = ids.filter(function (id) { return !fica[String(id)]; }).map(function (id) { return porId[String(id)]; });
    var novo = xi.map(function (p) { return p && fica[String(p.id)] ? p : entram.shift(); });
    var saem = xi.filter(function (p) { return p && !fica[String(p.id)]; });
    var noXi = {}; novo.forEach(function (p) { noXi[String(p.id)] = 1; });
    return novo.concat(saem, ps.slice(11).filter(function (p) { return p && !noXi[String(p.id)]; }));
  }
  function escalacaoDaTela(cfg, tit) {
    if (!tit || !cfg || !cfg.result || !TM.engine || !TM.engine.simulate) return false;
    var mudou = false;
    [[cfg.teamA, tit.home], [cfg.teamB, tit.away]].forEach(function (par) {
      var novo = ordemDaTela(par[0], par[1]);
      if (novo) { par[0].players = novo; mudou = true; }
    });
    if (!mudou) return false;
    var so = cfg.simOpts || { realism: (cfg.settings || TM.storage.settings()).realism };
    try { Object.assign(cfg.result, TM.engine.simulate(cfg.teamA, cfg.teamB, so)); } catch (e) { return false; }
    return true;
  }
  /* O gancho do resultado GRAVADO (Modo Leilão, PR 4; PLANO-LEILAO.md §3.6): cfg.gravar(origem, dados) → Promise(o resultado que
     ficou gravado, no formato do motor — { score, events, stats, sentOff } — ou null: nada gravado). origem "3d" (dados = o resultado
     do 3D, no fim da partida, ANTES de qualquer reprodução) | "simulado" (dados = os titulares da tela do 3D no "Simular partida", ou
     null: o 3D que nem chegou a abrir, sem WebGL 2, "Sempre simular"). O TM mostra só o que voltou gravado (nunca o que calculou aqui)
     e no 2D SEM pausa (a pausa sorteia o resto de novo: matchview resimRest); o 3D já visto vai na velocidade instantânea, como sem o
     gancho. Sem nada gravado: cfg.onBack (o modo avisa). Sem o gancho, nada muda. */
  function gravarEMostra(screen, cfg, playOrig, origem, dados) {
    var aviso = el("div", { class: "tm3d-gravando", role: "status" }, [el("span", { class: "tm3d-gravando-t", text: "Gravando o resultado…" })]);
    try { screen.appendChild(aviso); } catch (e) {}
    var feito = false;
    function mostra(r) {
      if (feito) return;
      feito = true;
      try { aviso.remove(); } catch (e) {}
      if (!screen.isConnected) return;               // a pessoa já saiu daquela tela
      if (!r || !r.score) { (cfg.onBack || cfg.onDone || function () {})(); return; }
      Object.assign(cfg.result, r);
      var s = cfg.settings || TM.storage.settings();
      if (origem === "3d") s = Object.assign({}, s, { matchSpeed: "instantaneo" });
      playOrig(screen, Object.assign({}, cfg, { settings: s, pauseSide: null, ja3d: true }));
    }
    var p;
    try { p = Promise.resolve(cfg.gravar(origem, dados)); } catch (e) { p = Promise.reject(e); }
    p.then(mostra, function (e) { if (global.console) console.error(e); mostra(null); });
  }
  function jogarCfg(screen, cfg, playOrig) {
    // (assistir3d — o Palpite da Arena, item 39 do GOLAÇO: quem aposta não joga — o pedido com controle {assistir: true})
    // (o gancho gravar — o Modo Leilão — não leva o mata-mata: o gol de ouro e os pênaltis dele são simulados com a semente, e o
    // resultado gravado é conferido por todos os aparelhos)
    var pedido = novoPedido({ teamA: cfg.teamA, teamB: cfg.teamB, formation: cfg.formation, formationB: cfg.formationB,
      userSide: cfg.pauseSide === 1 ? 1 : 0, controle: cfg.assistir3d ? { assistir: true } : cfg.controle, title: cfg.title, simOpts: cfg.simOpts, empateContinua: cfg.empateContinua,
      mataMata: typeof cfg.gravar === "function" ? null : cfg.mataMata });
    if (typeof cfg.gravar === "function") {
      abre3d(pedido, {
        // (com o 3D aberto, a guarda do resultado: o limpaSobras do próximo 3D não o apaga enquanto o modo não o soltar —
        // soltaResultado; o 3D que nem abriu não tem resultado nem guarda)
        abriu: function (tipo) {
          try { localStorage.setItem("tm3d:guarda:" + pedido.id, String(Date.now())); } catch (e) {}
          if (cfg.aoAbrir) cfg.aoAbrir(tipo, pedido.id);
        },
        // o resultado já no apito (o 3D ainda no pós-jogo): o modo grava sem mostrar nada
        resultado: cfg.aoResultado ? function (r3) { cfg.aoResultado(r3); } : null,
        // o fim do 3D: grava ANTES de mostrar (fechar o app na reprodução não perde o 3D)
        fim: function (r3) { gravarEMostra(screen, cfg, playOrig, "3d", r3); },
        // o "Simular partida" da tela: o simulado com a semente do modo (e os titulares da tela); o 3D que nem chegou a abrir (o X
        // "Voltar e simular", o "Simular a partida" da demora, o erro): o simulado. Aberto e fechado sem resultado: nada é gravado
        // (o modo decide: no Leilão, o W.O. pelo prazo)
        sair: function (dados, abriu) {
          avisoDeSaida(dados);
          if (dados && dados.motivo === "simular") gravarEMostra(screen, cfg, playOrig, "simulado", dados.titulares || null);
          // (o X e o "Simular a partida" da demora pediram o simulado — também quando o 3D abriu com a confirmação na tela)
          else if (!abriu || (dados && (dados.motivo === "erro" || dados.doTM))) gravarEMostra(screen, cfg, playOrig, "simulado", null);
          else (cfg.onBack || cfg.onDone || function () {})();
        },
        falhou: function (msg) { TM.ui.toast(msg || "O 3D não abriu: partida simulada.", "alerta"); gravarEMostra(screen, cfg, playOrig, "simulado", null); }
      });
      return;
    }
    abre3d(pedido, {
      fim: function (r3) {
        aplicaResultado(cfg.result, r3, cfg.teamA, cfg.teamB);
        // o mata-mata (itens 36 e 37): o 3D decidiu o confronto (no tempo normal, na prorrogação ou nos pênaltis) — o modo pula a
        // prorrogação e os pênaltis dele (cfg.result.prorrogacao / shootout)
        if (pedido.partida && pedido.partida.mataMata) cfg.result.mata3d = true; else delete cfg.result.mata3d;
        var s2 = Object.assign({}, cfg.settings || TM.storage.settings(), { matchSpeed: "instantaneo" });
        playOrig(screen, Object.assign({}, cfg, { settings: s2, ja3d: true }));
      },
      // o "Simular partida" da tela (ou o X do TM): a tela de jogo do TM simula lance a lance o result de sempre, na velocidade da
      // Config (o toast "Partida simulada." saiu: ele vinha antes da simulação — item 124), com os titulares que a tela mostrou
      sair: function (dados) {
        avisoDeSaida(dados);
        if (dados && dados.motivo === "simular") escalacaoDaTela(cfg, dados.titulares);
        playOrig(screen, Object.assign({}, cfg, { ja3d: true }));
      },
      falhou: function (msg) { TM.ui.toast(msg || "O 3D não abriu: partida simulada.", "alerta"); playOrig(screen, Object.assign({}, cfg, { ja3d: true })); }
    });
  }
  // o 3D entra em toda partida que tem um lado do jogador (pauseSide) e não é online contra outra pessoa (o resultado
  // compartilhado do Online de salas e do Duelo do Ultimate: pauseSide null), nem só a disputa de pênaltis do TM (penaltyOnly),
  // nem a que o modo marca sem3d (a Partida de Base com menos de 11). O WebGL 2 é conferido à parte (o aviso)
  // assistir3d (o Palpite da Arena, item 39 do GOLAÇO): sem lado do jogador (pauseSide null: o 2D sem pausa — a pausa simularia o
  // resto de novo), mas o 3D abre para ASSISTIR: a IA joga pelos dois times, sem o "Jogar partida" (é o "Assistir partida")
  function ofereceEm(cfg) {
    if (!cfg || cfg.ja3d || cfg.sem3d || (cfg.pauseSide == null && !cfg.assistir3d) || !cfg.teamA || !cfg.teamB || !cfg.result) return false;
    return !cfg.result.penaltyOnly;
  }

  if (TM.matchview && TM.matchview.play) {
    var playOrig = TM.matchview.play;
    // o "Jogar" de todo modo com o seu time: o 3D direto, na tela antes do jogo (item 124; a janela "Jogar em 3D / Simular" saiu)
    TM.matchview.play = function (screen, cfg) {
      if (!ofereceEm(cfg)) return playOrig(screen, cfg);
      // (com o gancho gravar — o Modo Leilão —, também sem o 3D o resultado mostrado é o gravado, no 2D sem pausa)
      var semTresD = cfg.gravar ? function () { gravarEMostra(screen, cfg, playOrig, "simulado", null); } : function () { return playOrig(screen, cfg); };
      if (preferencia() === "simular") return semTresD();
      if (!webgl()) { avisaSemWebgl(); return semTresD(); }
      return jogarCfg(screen, cfg, playOrig);
    };
  }

  api.disponivel = webgl;
  api.preferencia = preferencia;
  api.avisaSemWebgl = avisaSemWebgl;
  api.time3d = time3d;
  api.novoPedido = novoPedido;
  api.aplicaResultado = aplicaResultado;
  api.ajustesDo3d = ajustesDo3d;          // (item 118: o nível e a duração que o 3D devolve; ut-modos.js, rae.js)
  api.textoAjustes = textoAjustes;
  api.fatorRecompensa = fatorRecompensa;
  api.maisFacil = maisFacil;
  api.RECOMPENSA_NIVEL = RECOMPENSA_NIVEL;
  api.empateContinuaDe = empateContinuaDe;
  api.diferencaDoEmpate = diferencaDoEmpate;   // (testes: golaco/tools/teste-ponte-tm.mjs P18 — o mata-mata no pedido)
  api.formaDoEmpate = formaDoEmpate;
  api.jogarCfg = jogarCfg;
  api.jogar3d = jogar3d;
  api.jogarPenaltis = jogarPenaltis;
  api.jogarLivre = jogarLivre;
  api.jogarOnline = jogarOnline;
  api.fechar = function () { fecha3d(false); };
  api.aberto = function () { return !!ativo; };
  api.soltaResultado = soltaResultado;
  api._gravaPedido = gravaPedido;   // (testes: golaco/tools/teste-ponte-tm.mjs P11)
  api._abre3d = abre3d;             // (testes: golaco/tools/teste-ponte-tm.mjs P14 — o recado tm3d:tela e o quadro que some já)
  api._partidaDe = partidaDe;       // (testes: golaco/tools/teste-ponte-tm.mjs P15 — as notas escondidas do Modo Leilão no pedido)
  api._aparencia = aparencia;       // (testes: golaco/tools/teste-ponte-tm.mjs P16 — as cores reais das fotos)
  api._usarCores = function (c) { CORES = c; };
  TM.tm3d = api;
})(window);
