/* ================= TOTAL MATCH — visão imersiva da partida ================= */
/* Reproduz a partida como uma transmissão: o relógio corre minuto a minuto e
   os lances vão surgindo embaixo em tempo real. Usada na Partida Rápida e nas
   carreiras. Chama onDone() ao terminar. */
(function (global) {
  "use strict";
  var TM = (global.TM = global.TM || {});
  var el = null;
  function E() { el = TM.ui.el; }

  var SPEED = { instantaneo: 0, rapido: 60, normal: 150, lento: 420 };
  // falas de ambiente: preenchem minutos sem lance p/ dar fluidez à transmissão
  var AMBIENT = [
    "Muita marcação no meio-campo.", "O time troca passes na saída de bola.",
    "A torcida empurra o time.", "Boa triangulação, mas falta o passe final.",
    "O jogo ganha intensidade agora.", "Zaga bem postada, sem sustos.",
    "Disputa acirrada no meio-campo.", "Time busca espaço pelas laterais.",
    "Ritmo mais cadenciado neste trecho.", "Pressão alta força o erro adversário.",
    "Bola rolando de pé em pé no meio.", "Goleiro sai jogando com calma."
  ];

  function play(screen, cfg) {
    E();
    var a = cfg.teamA, b = cfg.teamB, result = cfg.result;
    var settings = cfg.settings || TM.storage.settings();
    var onDone = cfg.onDone || function () {};
    var delay = SPEED[settings.matchSpeed] != null ? SPEED[settings.matchSpeed] : 62;

    screen.appendChild(TM.ui.topbar(cfg.title || "Ao vivo", cfg.onBack || null));

    var score = [0, 0];
    var scoreEl = el("div", { class: "live-score", text: "0 - 0" });
    var clockEl = el("div", { class: "live-min", text: "0'" });
    var progressFill = el("div", { class: "bc-progress-fill" });
    function coachOf(t) { return (t.club && t.club.coach) || (t.nation && t.nation.coach) || null; }
    function crestOf(t) {
      if (t.club) return TM.img.clubImg(t.club, "bc-crest");
      if (t.nation) return TM.img.nationImg(t.nation, "bc-crest");
      // o escudo desenhado (o do Ultimate e o do Modo Leilão); sem o escudoUT, nada (como antes)
      return (TM.ui.escudoUT && TM.ui.escudoUT(t, "bc-crest")) || null;
    }
    function teamCol(t) {
      var kids = [];
      var cr = crestOf(t);
      if (cr) kids.push(cr);
      kids.push(el("div", { class: "bc-team-name", text: t.name }));
      var co = coachOf(t);
      if (co) kids.push(el("div", { class: "bc-coach", text: "Téc. " + co }));
      return el("div", { class: "bc-team" }, kids);
    }
    var broadcastEl = el("div", { class: "broadcast" }, [
      el("div", { class: "bc-top" }, [
        teamCol(a),
        el("div", { class: "bc-center" }, [ scoreEl, clockEl ]),
        teamCol(b)
      ]),
      el("div", { class: "bc-progress" }, [ progressFill ])
    ]);
    screen.appendChild(broadcastEl);
    // confronto de ida e volta: resultado da ida e agregado ao vivo
    var aggEl = null;
    if (cfg.leg) {
      var meSide = cfg.pauseSide != null ? cfg.pauseSide : 0;
      aggEl = el("div", { class: "agg-live" });
      screen.appendChild(aggEl);
      var updAgg = function () {
        var meu = cfg.leg.meuGol + score[meSide], deles = cfg.leg.delesGol + score[1 - meSide];
        TM.ui.clear(aggEl);
        aggEl.className = "agg-live " + (meu > deles ? "up" : meu < deles ? "down" : "even");
        aggEl.appendChild(el("span", { class: "agg-live-l", text: "🔁 IDA " + cfg.leg.firstHs + " x " + cfg.leg.firstAs }));
        aggEl.appendChild(el("span", { class: "agg-live-v", text: "AGREGADO " + meu + " x " + deles }));
        aggEl.appendChild(el("span", { class: "agg-live-s", text: meu > deles ? "classificando" : meu < deles ? "eliminado" : "empatado" }));
      };
      updAgg();
      cfg._updAgg = updAgg;
    }

    // estádio do jogo (foto + nome) — mandante = time A; em jogo neutro, mostra como sede
    var stadBannerEl = null;
    var homeClub = a.club || null;
    if (homeClub && TM.ui.stadiumBanner) {
      var neutral = cfg.simOpts && cfg.simOpts.neutral;
      var sb = TM.ui.stadiumBanner(homeClub, { compact: true, label: neutral ? "Sede da partida" : (TM.data.stadium(homeClub).capacity ? Math.round(TM.data.stadium(homeClub).capacity / 1000) + " mil lugares · casa do " + a.name : "casa do " + a.name) });
      if (sb) { screen.appendChild(sb); stadBannerEl = sb; }
    }

    var feed = el("div", { class: "broadcast-feed" });
    screen.appendChild(feed);

    // ---- Campo 2D (alterna com o tradicional a qualquer momento) ----
    var pitch = null, pitchOn = false, liveMult = 1;
    var pitchHost = el("div", { class: "p2d-host", style: "display:none" });
    screen.appendChild(pitchHost);
    if (TM.pitch2d && delay > 0) {
      try {
        pitch = TM.pitch2d.create({ a: a, b: b, formationA: cfg.formation || a.formation || "4-4-2", formationB: cfg.formationB || b.formation || "4-4-2" });
        pitchHost.appendChild(pitch.el);
        pitch.onSpeed = function (m) { liveMult = m; };
      } catch (e) { pitch = null; }
    }
    function toggleView() {
      if (!pitch) { TM.ui.toast("Campo 2D indisponível nesta partida"); return; }
      pitchOn = !pitchOn;
      pitchHost.style.display = pitchOn ? "" : "none";
      broadcastEl.style.display = pitchOn ? "none" : "";
      feed.style.display = pitchOn ? "none" : "";
      if (stadBannerEl) stadBannerEl.style.display = pitchOn ? "none" : "";
      viewBtn.textContent = pitchOn ? "📋 Tradicional" : "🎥 Campo 2D";
      if (pitchOn) { pitch.start(); pitch.setScore(score); pitch.setClock(minute); pitch.tick(minute, byMin[minute] || []); }
      else { pitch.stop(); liveMult = 1; }
    }

    var actions = el("div", { class: "actions" });
    // botão de pausa (só quando há um lado controlável e a partida está animada)
    var canPause = cfg.pauseSide != null && delay > 0;
    var userTactic = (cfg.simOpts && cfg.simOpts.tactic) || "equilibrado";
    var subsUsed = 0;
    if (canPause) actions.appendChild(TM.ui.button("⏸ Pausar", function () { openPause(); }, "btn"));
    // alternar visão Tradicional <-> Campo 2D
    var viewBtn = TM.ui.button("🎥 Campo 2D", function () { toggleView(); }, "btn");
    actions.appendChild(viewBtn);
    // um único handler: durante o jogo "Pular" encerra; depois "Ver resultado" avança (uma vez só)
    var skipBtn = TM.ui.button("Pular ⏭", function () { onSkip(); }, "btn ghost");
    actions.appendChild(skipBtn);
    screen.appendChild(actions);
    var proceeded = false, paused = false, flashing = false, animating = true;

    // ---- flash de cartão / vermelho / lesão (pausa a partida, mostra o jogador) ----
    function playerOfEvent(ev) {
      var team = ev.team === 0 ? a : b, found = null;
      (team.players || []).forEach(function (p) { if (!found && (p.id === ev.playerId || p.name === ev.player)) found = p; });
      return found;
    }
    function showCardFlash(ev) {
      var pl = playerOfEvent(ev), kind = ev.type;
      var label = kind === "red" ? "CARTÃO VERMELHO" : kind === "yellow" ? "CARTÃO AMARELO" : "LESÃO";
      var mark = kind === "injury" ? el("div", { class: "cf-injury", text: "🚑" }) : el("div", { class: "cf-card cf-" + kind });
      var overlay = el("div", { class: "card-flash cf-bg-" + kind }, [
        el("div", { class: "cf-inner" }, [
          mark,
          (pl ? TM.img.playerImg(pl, "cf-face") : el("div", { class: "cf-face cf-noface" })),
          el("div", { class: "cf-min", text: ev.minute + "'" }),
          el("div", { class: "cf-label", text: label }),
          el("div", { class: "cf-name", text: (pl && pl.name) || ev.player || "" }),
          el("div", { class: "cf-team", text: (ev.team === 0 ? a.name : b.name) })
        ])
      ]);
      document.body.appendChild(overlay);
      flashing = true;
      var dismissed = false;
      function dismiss() { if (dismissed) return; dismissed = true; overlay.classList.add("out"); setTimeout(function () { overlay.remove(); }, 220); flashing = false; if (!done && !paused && !proceeded) step(); }
      overlay.addEventListener("click", dismiss);
      setTimeout(dismiss, 2000);
    }
    // ---- cutscene de GOL (igual ao flash de cartão, mas comemorativo) ----
    function showGoalFlash(ev) {
      var pl = playerOfEvent(ev);
      var team = ev.team === 0 ? a : b;
      // cor do time que fez o gol (com uma versão clara p/ texto/brilho ficar sempre visível)
      var gc = teamColor(team), gcl = lightenHex(gc, 0.5);
      var overlay = el("div", { class: "card-flash goal-flash" }, [
        el("div", { class: "gf-rays" }),
        el("div", { class: "cf-inner" }, [
          el("div", { class: "gf-ball", text: "⚽" }),
          (pl ? TM.img.playerImg(pl, "cf-face gf-face") : el("div", { class: "cf-face cf-noface" })),
          el("div", { class: "cf-min", text: ev.minute + "'" }),
          el("div", { class: "gf-goool", text: "G O O O L !" }),
          el("div", { class: "cf-name", text: (pl && pl.name) || ev.player || "" }),
          el("div", { class: "cf-team", text: team.name }),
          el("div", { class: "gf-score", text: (ev.score ? ev.score[0] + " - " + ev.score[1] : "") })
        ])
      ]);
      overlay.style.setProperty("--gc", gc);
      overlay.style.setProperty("--gcl", gcl);
      document.body.appendChild(overlay);
      flashing = true;
      var dismissed = false;
      function dismiss() { if (dismissed) return; dismissed = true; overlay.classList.add("out"); setTimeout(function () { overlay.remove(); }, 240); flashing = false; if (pitch && pitchOn && !paused) pitch.resume(); if (!done && !paused && !proceeded) step(); }
      overlay.addEventListener("click", dismiss);
      setTimeout(dismiss, 2400);
    }
    function teamColor(t) {
      // usa a cor do uniforme escolhido (1/2/3) quando for um clube
      if (t && t.club && t.kitVariant != null && TM.img && TM.img.kitColor) { try { return TM.img.kitColor(t.club, t.kitVariant); } catch (e) {} }
      var c = (t && t.club && t.club.colors) || (t && t.nation && t.nation.colors) || (t && t.colors) || null; return (c && c.primary) || "#3b82f6";
    }
    // clareia uma cor hex em direção ao branco (amt 0..1) — garante texto/brilho visível em cores escuras
    function lightenHex(hex, amt) {
      var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
      if (!m) return "#7ee39a";
      var n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      r = Math.round(r + (255 - r) * amt); g = Math.round(g + (255 - g) * amt); b = Math.round(b + (255 - b) * amt);
      return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }
    // SÓ o impedimento tem quadro gráfico; falta/mão/linha ficam só com "Revisando…".
    function buildVarScene(kind, annulled, atkCol, defCol, side) {
      if (kind !== "offside") return null;
      var attacksRight = side !== 1;   // time 0 ataca p/ direita; time 1 p/ esquerda (espelha)
      var mini = el("div", { class: "var-mini vk-offside " + (attacksRight ? "atk-right" : "atk-left") });
      // REGRA: no gol VALIDADO o atacante fica ATRÁS/na linha da última defesa;
      // no gol ANULADO o atacante está À FRENTE (mais perto do gol) = impedido.
      var dir = attacksRight ? 1 : -1;                 // gol à direita (dir=1) ou esquerda (dir=-1)
      var defX = 50;                                   // última linha de defesa no centro
      var gap = annulled ? 4 : 3;                      // apertado, mas claro de que lado está
      var atkX = annulled ? defX + dir * gap           // impedido: atacante à frente rumo ao gol
                          : defX - dir * gap;           // legal: atacante atrás da última linha
      mini.appendChild(el("div", { class: "off-arrow", text: attacksRight ? "ataque →" : "← ataque" }));
      mini.appendChild(el("div", { class: "off-line blue", style: "left:" + defX + "%" }, [ el("span", { class: "off-dot", style: "background:" + defCol }) ]));
      mini.appendChild(el("div", { class: "off-line red", style: "left:" + atkX + "%" }, [ el("span", { class: "off-dot", style: "background:" + atkCol }) ]));
      mini.appendChild(el("div", { class: "off-gap" + (annulled ? " off" : " on"), style: "left:" + Math.min(defX, atkX) + "%;width:" + Math.abs(atkX - defX) + "%" }));
      mini.appendChild(el("div", { class: "var-scan" }));
      return mini;
    }
    // VAR imersivo e interativo: pausa a partida, "revisando…" e revela o veredito.
    function showVarReview(ev, after) {
      var kind = ev.kind || "offside";
      var annulled = ev.decision === "annulled";
      flashing = true;
      var atkTeam = ev.team === 0 ? a : b, defTeam = ev.team === 0 ? b : a;
      var atkCol = teamColor(atkTeam), defCol = teamColor(defTeam);
      var TITLE = kind === "goalline" ? "TECNOLOGIA DE LINHA" : kind === "foul" ? "REVISÃO DE FALTA" : kind === "handball" ? "REVISÃO — MÃO NA BOLA" : "REVISÃO DE IMPEDIMENTO";
      var overlay = el("div", { class: "var-review" });
      var stage = el("div", { class: "var-stage" });
      var scene = buildVarScene(kind, annulled, atkCol, defCol, ev.team);
      var head = el("div", { class: "var-title" }, [ el("span", { class: "var-tv", text: "📺" }), el("span", { text: TITLE }) ]);
      var legend = kind === "offside" ? el("div", { class: "var-legend" }, [
        el("span", {}, [ el("i", { class: "lg blue" }), document.createTextNode(" Última linha da defesa") ]),
        el("span", {}, [ el("i", { class: "lg red" }), document.createTextNode(" Atacante") ])
      ]) : null;
      var sub = el("div", { class: "var-sub revisando" }, [ el("span", { class: "var-spin" }), el("span", { class: "vs-txt", text: "Revisando o lance…" }) ]);
      var bar = el("div", { class: "var-bar" }, [ el("i") ]);
      stage.appendChild(head);
      if (scene) stage.appendChild(scene);       // só impedimento tem gráfico
      else stage.appendChild(el("div", { class: "var-textonly", text: "📺" }));
      if (legend) stage.appendChild(legend);
      stage.appendChild(sub); stage.appendChild(bar);
      var actionWrap = el("div", { class: "var-action" });
      stage.appendChild(actionWrap);
      overlay.appendChild(stage);
      document.body.appendChild(overlay);

      var done2 = false;
      function finishVar() {
        if (done2) return; done2 = true;
        overlay.classList.add("out");
        setTimeout(function () { overlay.remove(); }, 260);
        flashing = false;
        after && after();
        if (!done && !paused && !proceeded) step();
      }
      function reveal() {
        if (scene) scene.classList.add("resolved");      // para o "revisando" e mostra a marcação final
        sub.classList.remove("revisando");
        sub.innerHTML = ""; sub.appendChild(el("span", { class: "vs-txt", text: ev.reason }));
        var stampTxt = kind === "goalline" ? (annulled ? "NÃO FOI GOL" : "GOL CONFIRMADO") : (annulled ? "GOL ANULADO" : "GOL VALIDADO");
        var verdict = el("div", { class: "var-verdict " + (annulled ? "no" : "ok") }, [
          el("div", { class: "var-stamp", text: stampTxt }),
          el("div", { class: "var-reason", text: ev.reason })
        ]);
        stage.insertBefore(verdict, actionWrap);
        actionWrap.innerHTML = "";
        actionWrap.appendChild(TM.ui.button("Continuar ▶", finishVar, "btn primary"));
        // AUTO-AVANÇA sozinho (não trava a partida se ninguém clicar)
        setTimeout(function () { if (!done2) finishVar(); }, 1900);
      }
      actionWrap.appendChild(TM.ui.button("🔍 Ver decisão do VAR", function () { bar.classList.add("full"); reveal(); }, "btn"));
      // impedimento é apertado: a análise demora mais, com etapas ("traçando linhas…")
      var vsTxt = sub.querySelector(".vs-txt");
      var steps = kind === "offside"
        ? ["Revisando o lance…", "Congelando o frame…", "Traçando as linhas…", "Calibrando o impedimento…"]
        : kind === "goalline" ? ["Revisando o lance…", "Checando a linha do gol…"]
        : ["Revisando o lance…", "Analisando o contato…"];
      var si = 0;
      var stepTimer = setInterval(function () {
        if (done2 || stage.querySelector(".var-verdict")) { clearInterval(stepTimer); return; }
        si = (si + 1) % steps.length; if (vsTxt) vsTxt.textContent = steps[si];
      }, 1100);
      var waitMs = kind === "offside" ? 4000 : 2600;
      setTimeout(function () { clearInterval(stepTimer); if (!done2 && !stage.querySelector(".var-verdict")) { bar.classList.add("full"); reveal(); } }, waitMs);
    }
    function onSkip() {
      if (proceeded) return;                 // ignora cliques repetidos
      if (!done) finishNow();                // ainda rolando -> encerra a animação na hora
      proceeded = true; onDone();            // e já avança para o resultado (um clique só)
    }

    /* ---- pausa: táticas + substituições, re-simula o restante ---- */
    function myTeam() { return cfg.pauseSide === 0 ? a : b; }
    function openPause() {
      if (done || paused) return;
      paused = true;
      if (pitch && pitchOn) pitch.pause();   // congela o Campo 2D enquanto pausado
      var team = myTeam();
      var overlay = el("div", { class: "pause-overlay" });
      var box = el("div", { class: "pause-box" });
      overlay.appendChild(box);
      box.appendChild(el("div", { class: "pause-head", text: "⏸ " + minute + "'  ·  " + a.name + " " + score[0] + " x " + score[1] + " " + b.name }));
      box.appendChild(el("div", { class: "pause-sub-team", text: "Ajustes de " + team.name }));

      // tática (dropdown compacto)
      box.appendChild(el("div", { class: "pause-field" }, [ TM.ui.dropdown("Tática", TM.engine.TACTICS, userTactic, function (v) { userTactic = v; }) ]));

      // substituições — campinho (igual à tela de elenco)
      var counterLabel = el("label", { text: "Substituições (" + subsUsed + "/3)" });
      box.appendChild(el("div", { class: "pause-field" }, [ counterLabel ]));
      var subArea = el("div", { class: "pause-lineup" });
      box.appendChild(subArea);
      var selOut = { idx: null };
      var FORMS = (TM.comp && TM.comp.FORMATIONS) || {};
      var formation = cfg.formation || "4-4-2";
      function renderSubs() {
        TM.ui.clear(subArea);
        var slots = FORMS[formation] || FORMS["4-4-2"] || [];
        var pitch = el("div", { class: "pitch" });
        pitch.appendChild(el("div", { class: "pitch-mark center-circle" }));
        pitch.appendChild(el("div", { class: "pitch-mark mid-line" }));
        team.players.slice(0, 11).forEach(function (pl, i) {
          var slot = slots[i] || [null, 50, 50];
          var isOff = !!sentOffIds()[pl.id];
          pitch.appendChild(el("button", { class: "pl-chip" + (selOut.idx === i ? " picked" : "") + (isOff ? " sent-off" : ""), style: "left:" + slot[1] + "%;top:" + slot[2] + "%",
            on: { click: function () {
              if (isOff) { TM.ui.toast("🟥 " + pl.name + " foi expulso: não pode ser substituído (o time segue com um a menos)."); return; }
              // dois titulares selecionados = TROCA DE POSIÇÃO. Não gasta substituição:
              // ninguém sai do jogo, eles só trocam de lugar em campo.
              if (selOut.idx != null && selOut.idx !== i) {
                var j = selOut.idx;
                var tmp = team.players[j]; team.players[j] = team.players[i]; team.players[i] = tmp;
                selOut.idx = null; renderSubs();
                TM.ui.toast("↔ " + shortP(team.players[i].name) + " e " + shortP(team.players[j].name) + " trocaram de posição");
                return;
              }
              selOut.idx = (selOut.idx === i ? null : i); renderSubs();
            } } },
            TM.ui.chipKids(pl, slot, { name: shortP(pl.name) + (isOff ? " 🟥" : ""), age: pl.age ? true : false })
          ));
        });
        subArea.appendChild(pitch);
        subArea.appendChild(el("div", { class: "lineup-hint", text: selOut.idx != null
          ? "Toque em OUTRO titular para trocarem de posição (não gasta substituição), ou num reserva para substituir."
          : "Toque num titular. Depois: outro titular troca de posição com ele; um reserva entra no lugar dele." }));
        var benchWrap = el("div", { class: "pause-bench" }, [ el("div", { class: "sub-col-h", text: "Reservas" }) ]);
        team.players.slice(11, 24).forEach(function (pl, bi) {
          var row = TM.ui.playerRow(pl, {});
          row.classList.add("clickable");
          row.addEventListener("click", function () {
            if (selOut.idx == null) { TM.ui.toast("Selecione um titular primeiro"); return; }
            if (subsUsed >= 3) { TM.ui.toast("Você já fez 3 substituições"); return; }
            var oi = selOut.idx, bidx = 11 + bi;
            var tmp = team.players[oi]; team.players[oi] = team.players[bidx]; team.players[bidx] = tmp;
            subsUsed++; selOut.idx = null;
            counterLabel.textContent = "Substituições (" + subsUsed + "/3)";
            renderSubs();
          });
          benchWrap.appendChild(row);
        });
        subArea.appendChild(benchWrap);
      }
      renderSubs();
      box.appendChild(TM.ui.button("▶ Retomar partida", function () {
        overlay.remove();
        resimRest();
        paused = false;
        if (pitch && pitchOn) pitch.resume();   // volta a animar o Campo 2D
        step();
      }, "btn primary"));
      document.body.appendChild(overlay);
    }
    function shortP(n) { var p = n.split(" "); return p.length > 1 ? p[0][0] + ". " + p[p.length - 1] : n; }

    function resimRest() {
      var o = {};
      if (cfg.simOpts) Object.keys(cfg.simOpts).forEach(function (k) { o[k] = cfg.simOpts[k]; });
      o.startMinute = minute; o.startScore = score.slice();
      o.tacticSide = cfg.pauseSide; o.tactic = userTactic;
      // quem já saiu do jogo antes da pausa (expulsos, lesionados, substituídos) continua fora; amarelos contam para o 2º
      var before = result.events.filter(function (e) { return e.minute < minute; });
      var offIds = [], yel = [], subsUsed = [0, 0];
      before.forEach(function (e) {
        if ((e.type === "red" || e.type === "injury") && e.playerId) offIds.push(e.playerId);
        if (e.type === "yellow" && e.playerId) yel.push(e.playerId);
        if (e.type === "sub") { if (e.outId) offIds.push(e.outId); if (e.team != null) subsUsed[e.team]++; }
      });
      o.excludeIds = offIds; o.yellowIds = yel; o.subsUsed = subsUsed;
      var partial = TM.engine.simulate(a, b, o);
      Object.keys(byMin).forEach(function (k) { if (+k >= minute) delete byMin[k]; });
      partial.events.forEach(function (ev) { if (ev.minute >= minute) (byMin[ev.minute] = byMin[ev.minute] || []).push(ev); });
      result.events = before.concat(partial.events);
      result.score = partial.score; result.stats = partial.stats;
      result.injuries = (result.injuries || []).filter(function (x) { return (x.minute || 0) < minute; }).concat(partial.injuries);
      result.sentOff = (result.sentOff || []).filter(function (x) { return (x.minute || 0) < minute; }).concat(partial.sentOff);
      if (result.focus && partial.focus) result.focus = partial.focus;
    }
    // ids expulsos até o minuto atual (não podem ser substituídos: o time fica com um a menos)
    function sentOffIds() { var s = {}; result.events.forEach(function (e) { if (e.type === "red" && e.minute <= minute && e.playerId) s[e.playerId] = true; }); return s; }

    // indexa eventos por minuto
    var byMin = {};
    result.events.forEach(function (ev) { (byMin[ev.minute] = byMin[ev.minute] || []).push(ev); });
    // o fim da reprodução: os 90 minutos; o resultado do 3D com a prorrogação (itens 36 e 37 do GOLAÇO: cfg.ja3d e um lance depois
    // dos 90), até os 120 — sem isso o placar parava no dos 90
    var FIM = 90;
    if (cfg.ja3d) result.events.forEach(function (ev) { if (ev.minute > FIM && ev.minute <= 120) FIM = ev.minute; });

    var minute = 0, done = false;

    function addLine(ev) {
      var cls = "bc-line bc-" + ev.type;
      var node;
      if (ev.type === "goal" || ev.type === "pengoal") {
        node = el("div", { class: cls }, [
          el("span", { class: "bc-badge goal", text: "⚽ GOL" }),
          el("div", { class: "bc-line-body" }, [
            el("div", { class: "bc-scorer", text: ev.player }),
            el("div", { class: "bc-detail", text: (ev.minute) + "' · " + a.name + " " + ev.score[0] + " x " + ev.score[1] + " " + b.name })
          ])
        ]);
      } else if (ev.type === "penalty") {
        node = lineWith("🎯 PÊNALTI", ev.text, "pen");
      } else if (ev.type === "penmiss") {
        node = lineWith("❌ PERDEU", ev.text, "miss");
      } else if (ev.type === "red") {
        node = lineWith("🟥 VERMELHO", ev.text.replace("🟥 ", ""), "red");
      } else if (ev.type === "injury") {
        node = lineWith("🚑 LESÃO", ev.text.replace("🚑 ", ""), "injury");
      } else if (ev.type === "yellow") {
        node = lineWith("🟨", ev.text, "yellow");
      } else if (ev.type === "sub") {
        node = lineWith("🔄 SUBSTITUIÇÃO", (ev["in"] + " ⬆  " + ev.out + " ⬇"), "sub");
      } else if (ev.type === "var") {
        node = lineWith(ev.decision === "annulled" ? "📺 VAR — GOL ANULADO" : "📺 VAR — GOL CONFIRMADO",
          ev.reason + (ev.player ? " · " + ev.player : ""), ev.decision === "annulled" ? "red" : "sub");
      } else if (ev.type === "half") {
        node = el("div", { class: "bc-line bc-sep", text: "⏸️ Intervalo — " + ev.score[0] + " x " + ev.score[1] });
      } else if (ev.type === "kickoff") {
        node = el("div", { class: "bc-line bc-sep", text: "🟢 Bola rolando!" });
      } else if (ev.type === "full") {
        node = el("div", { class: "bc-line bc-sep", text: "🔚 Fim de jogo — " + ev.score[0] + " x " + ev.score[1] });
      } else {
        node = el("div", { class: "bc-line bc-chance", text: ev.minute + "' " + ev.text });
      }
      feed.appendChild(node);
      feed.scrollTop = feed.scrollHeight;
    }
    function lineWith(badge, text, kind) {
      return el("div", { class: "bc-line bc-evt " + kind }, [
        el("span", { class: "bc-badge " + kind, text: badge }),
        el("div", { class: "bc-line-body" }, [ el("div", { class: "bc-detail strong", text: text }) ])
      ]);
    }

    function processEvents(evs) {
      evs.forEach(function (ev) {
        if ((ev.type === "goal" || ev.type === "pengoal") && ev.team != null) {
          score = ev.score.slice(); scoreEl.textContent = score[0] + " - " + score[1];
          scoreEl.classList.remove("flash"); void scoreEl.offsetWidth; scoreEl.classList.add("flash");
        }
        addLine(ev);
      });
    }
    var lastAmbient = -8;
    function renderMinute(mm) {
      clockEl.textContent = mm + "'";
      if (progressFill && !animating) progressFill.style.width = Math.min(100, mm / FIM * 100) + "%";
      if (pitch && pitchOn) pitch.tick(mm, byMin[mm] || []);
      if (cfg._updAgg) cfg._updAgg();
      var evs = byMin[mm] || [];
      if (animating && delay > 0) {
        var fev = null, varEv = null, gev = null;
        for (var _i = 0; _i < evs.length; _i++) {
          var _e = evs[_i];
          if (!fev && (_e.type === "yellow" || _e.type === "red" || _e.type === "injury")) fev = _e;
          if (!varEv && _e.type === "var") varEv = _e;
          if (!gev && (_e.type === "goal" || _e.type === "pengoal")) gev = _e;
        }
        // VAR imersivo: pausa, revisa e só então mostra o resto do lance (o gol, se confirmado)
        if (varEv) { showVarReview(varEv, function () { processEvents(evs); }); return; }
        // cutscene de GOL (igual ao flash de cartão) — nos DOIS modos
        if (gev) { processEvents(evs); if (pitch && pitchOn) pitch.pause(); showGoalFlash(gev); return; }
        if (fev) showCardFlash(fev);
        // fala de ambiente em minutos "parados" (dá fluidez, sem poluir)
        if (!evs.length && !(pitch && pitchOn) && mm > 1 && mm - lastAmbient >= 9 && Math.random() < 0.55) {
          lastAmbient = mm; addAmbient(mm);
        }
      }
      processEvents(evs);
    }

    function step() {
      if (done) return;
      if (paused) return; // retoma via openPause -> step()
      if (flashing) return; // retoma via dismiss do flash de cartão
      if (!screen.isConnected) { done = true; return; } // usuário saiu da tela
      if (minute > FIM) { end(); return; }
      var hasGoal = (byMin[minute] || []).some(function (e) { return e.type === "goal" || e.type === "pengoal" || e.type === "penalty"; });
      renderMinute(minute);
      minute++;
      if (flashing) return; // um cartão/lesão pausou: retoma depois
      // no Campo 2D o ritmo é bem mais lento (assistível); no PC é ainda mais lento
      // para dar pra acompanhar táticas e posições. Botões 1x/2x/4x aceleram.
      var wideScreen = (window.innerWidth || 0) >= 820;
      var base = (pitch && pitchOn) ? (wideScreen ? 1150 : 760) : delay;
      var d = (hasGoal ? base * (pitch && pitchOn ? 3 : 7) : base) / (liveMult || 1);
      // barra de progresso desliza suavemente até o próximo minuto (fluidez)
      if (progressFill && animating && delay > 0 && !(pitch && pitchOn)) {
        progressFill.style.transitionDuration = Math.max(80, d) + "ms";
        progressFill.style.width = Math.min(100, minute / FIM * 100) + "%";
      }
      setTimeout(step, d);
    }
    function addAmbient(mm) {
      var txt = AMBIENT[Math.floor(Math.random() * AMBIENT.length)];
      var node = el("div", { class: "bc-line bc-ambient", text: mm + "' " + txt });
      feed.appendChild(node); feed.scrollTop = feed.scrollHeight;
    }

    function end() {
      if (done) return; done = true;
      if (pitch) pitch.tick(FIM, [{ type: "full", score: score }]);
      skipBtn.textContent = "Ver resultado ▶";
      skipBtn.className = "btn primary";
    }
    function finishNow() {
      if (!done) { animating = false; if (progressFill) progressFill.style.transitionDuration = "0ms"; for (var mm = minute; mm <= FIM; mm++) renderMinute(mm); end(); }
    }

    if (delay === 0) { animating = false; for (var mm = 0; mm <= FIM; mm++) renderMinute(mm); end(); }
    else { setTimeout(step, 400); }
  }

  /* ---------- disputa de pênaltis (visual) ----------
     cfg: { teamA, teamB, shoot (resultado de TM.engine.shootout), title, onDone(winnerSide) } */
  function crestOf(t, cls) {
    if (t.club) return TM.img.clubImg(t.club, cls);
    if (t.nation) return TM.img.nationImg(t.nation, cls);
    return (TM.ui.escudoUT && TM.ui.escudoUT(t, cls)) || el("span", { class: cls });
  }
  function playShootout(screen, cfg) {
    E();
    var a = cfg.teamA, b = cfg.teamB, shoot = cfg.shoot;
    var onDone = cfg.onDone || function () {};
    screen.appendChild(TM.ui.topbar(cfg.title || "Disputa de pênaltis", null));

    var scoreA = el("span", { class: "pk-score-num", text: "0" });
    var scoreB = el("span", { class: "pk-score-num", text: "0" });
    screen.appendChild(el("div", { class: "pk-head" }, [
      el("div", { class: "pk-team" }, [ crestOf(a, "pk-crest"), el("div", { class: "pk-team-name", text: a.name }) ]),
      el("div", { class: "pk-score" }, [ scoreA, el("span", { class: "pk-score-x", text: "×" }), scoreB ]),
      el("div", { class: "pk-team" }, [ crestOf(b, "pk-crest"), el("div", { class: "pk-team-name", text: b.name }) ])
    ]));

    var colA = el("div", { class: "pk-col" }), colB = el("div", { class: "pk-col" });
    screen.appendChild(el("div", { class: "pk-grid" }, [ colA, colB ]));
    var statusLine = el("div", { class: "pk-status", text: "Batendo..." });
    screen.appendChild(statusLine);
    var actions = el("div", { class: "actions" });
    screen.appendChild(actions);

    var run = [0, 0]; // placar corrente
    var i = 0;
    function step() {
      if (i >= shoot.kicks.length) { finish(); return; }
      var k = shoot.kicks[i]; i++;
      var col = k.side === 0 ? colA : colB;
      if (k.scored) run[k.side]++;
      scoreA.textContent = run[0]; scoreB.textContent = run[1];
      var row = el("div", { class: "pk-kick" }, [
        (k.player ? TM.img.playerImg(k.player, "pk-face") : el("span", { class: "pk-face" })),
        el("span", { class: "pk-dot " + (k.scored ? "ok" : "miss") }),
        el("span", { class: "pk-kicker", text: k.name }),
        el("span", { class: "pk-mark", text: k.scored ? "⚽" : "✖" })
      ]);
      col.appendChild(row);
      // efeito de entrada
      row.style.opacity = "0"; row.style.transform = "translateY(6px)";
      requestAnimationFrame(function () { row.style.transition = "all .25s ease"; row.style.opacity = "1"; row.style.transform = "none"; });
      setTimeout(step, 780);
    }
    function finish() {
      var winner = shoot.winner === 0 ? a : b;
      statusLine.className = "pk-status done";
      statusLine.textContent = "🏆 " + winner.name + " venceu nos pênaltis (" + shoot.score[0] + "–" + shoot.score[1] + ")";
      actions.appendChild(TM.ui.button("Continuar", function () { onDone(shoot.winner); }, "btn primary"));
    }
    setTimeout(step, 500);
  }

  TM.ui.register("pen-shootout", function (screen, params) {
    if (!params || !params.shoot) { TM.ui.go((params && params.back) || "modes"); return; }
    if (params.compId) TM.ui.applyCompTheme(screen, params.compId);
    playShootout(screen, params);
  });

  /* ---- PRORROGAÇÃO: os 30 minutos a mais, antes dos pênaltis ----
     params.golDeOuro (o Modo Leilão): a prorrogação acaba no 1º gol (os lances já vêm cortados nele); sem ele, igual */
  TM.ui.register("prorrogacao", function (screen, params) {
    if (!params) { TM.ui.go("modes"); return; }
    E();
    var p = params, de = p.de || [0, 0], para = p.para || de, ouro = !!p.golDeOuro;
    var golsNovos = (p.ev || []).filter(function (e) { return (e.type === "goal" || (ouro && e.type === "pengoal")) && e.minute > 90; });
    screen.appendChild(el("div", { class: "pror-wrap" }, [
      el("div", { class: "pror-t", text: ouro ? "⏱ PRORROGAÇÃO · GOL DE OURO" : "⏱ PRORROGAÇÃO" }),
      el("div", { class: "pror-s", text: ouro ? "Empate no tempo normal — até 30 minutos a mais: o 1º gol acaba o jogo." : "Empate no tempo normal — mais 30 minutos." }),
      el("div", { class: "pror-placar" }, [
        el("span", { class: "pror-time", text: p.a }),
        el("span", { class: "pror-num", text: para[0] + " × " + para[1] }),
        el("span", { class: "pror-time", text: p.b })
      ]),
      el("div", { class: "pror-antes", text: "no fim dos 90: " + de[0] + " × " + de[1]
        + (p.agg ? "  ·  agregado " + p.agg[0] + " × " + p.agg[1] : "") }),
      golsNovos.length
        ? el("div", { class: "pror-lances" }, golsNovos.map(function (e) {
            return el("div", { class: "pror-lance" + (ouro ? " ouro" : "") }, [
              el("span", { class: "pror-min", text: e.minute + "'" }),
              ouro ? el("span", { class: "pror-ouro", text: "Gol de ouro" }) : null,
              el("span", { class: "pror-txt", text: e.text || "Gol!" })
            ]);
          }))
        : el("div", { class: "pror-vazio", text: "Ninguém balançou a rede nos 30 minutos." })
    ]));
    screen.appendChild(el("div", { class: "actions" }, [
      TM.ui.button(p.pen ? "Ir para os pênaltis →" : "Continuar", function () {
        if (p.onDone) p.onDone();
      }, "btn primary big")
    ]));
  });

  TM.matchview = { play: play, playShootout: playShootout };
})(window);
