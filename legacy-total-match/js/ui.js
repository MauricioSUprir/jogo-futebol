/* ================= TOTAL MATCH — interface e roteador ================= */
(function (global) {
  "use strict";
  var TM = (global.TM = global.TM || {});
  var app = null;
  var routes = {};

  /* ---------- helpers de criação de elementos ---------- */
  function el(tag, opts, children) {
    var e = document.createElement(tag);
    opts = opts || {};
    Object.keys(opts).forEach(function (k) {
      if (k === "class") e.className = opts[k];
      else if (k === "html") e.innerHTML = opts[k];
      else if (k === "text") e.textContent = opts[k];
      else if (k === "on") Object.keys(opts.on).forEach(function (ev) { e.addEventListener(ev, opts.on[ev]); });
      else if (k === "style") e.setAttribute("style", opts[k]);
      else if (k === "data") Object.keys(opts.data).forEach(function (d) { e.dataset[d] = opts.data[d]; });
      else e.setAttribute(k, opts[k]);
    });
    (children || []).forEach(function (c) {
      if (c == null) return;
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  /* ---------- roteador ---------- */
  function register(name, renderFn) { routes[name] = renderFn; }
  var current = null;
  function go(name, params) {
    if (!routes[name]) { console.warn("rota inexistente:", name); return; }
    current = name;
    try { TM.comp.mundoDaRota(name); } catch (e) {}   // (o mundo que a carreira envelheceu não vale nos outros modos)
    clear(app);
    var screen = el("section", { class: "screen is-active" });
    app.appendChild(screen);
    try {
      routes[name](screen, params || {});
    } catch (err) {
      // evita "tela preta": qualquer erro ao renderizar vira uma tela de
      // recuperação que DIZ O MOTIVO e o que fazer, em vez de só mostrar a
      // mensagem técnica do navegador
      console.error("Erro ao abrir a tela '" + name + "':", err);
      clear(screen);
      var isCoach = name.indexOf("coach") === 0, isPlayer = name.indexOf("player") === 0;
      var msg = (err && err.message) ? String(err.message) : String(err || "");
      var online = true; try { online = navigator.onLine !== false; } catch (e) {}
      var ver = ""; try { ver = (TM.versao && TM.versao()) || ""; } catch (e) {}

      // ---- diagnóstico: qual dos casos é ----
      var dg;
      if (!online) {
        dg = { ic: "📶", tit: "Você está sem internet",
               causa: "A tela tentou carregar algo da rede e não conseguiu.",
               fazer: "Conecte no Wi-Fi ou nos dados e toque em Tentar de novo. O jogo funciona offline, mas algumas partes (conta, online, fotos novas) precisam de rede." };
      } else if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
        dg = { ic: "🌐", tit: "A conexão falhou no meio do caminho",
               causa: "A internet está ligada, mas alguma coisa não chegou.",
               fazer: "Toque em Tentar de novo. Se insistir, troque de rede (Wi-Fi ↔ dados) e tente outra vez." };
      } else if (/quota|storage|exceeded/i.test(msg)) {
        dg = { ic: "💾", tit: "O armazenamento do aparelho encheu",
               causa: "Não coube salvar mais nada, e o jogo não conseguiu ler a carreira.",
               fazer: "Libere espaço no celular (fotos, apps) e abra o jogo de novo. Se tiver carreiras antigas que não usa, apague em Minhas Carreiras." };
      } else if (/can't find variable|is not defined|is not a function|cannot read propert|undefined is not|null is not/i.test(msg)) {
        dg = { ic: "🐞", tit: "Isso é um bug do jogo",
               causa: "Uma parte do código tentou usar algo que não existe. Não é culpa do seu aparelho nem da sua carreira.",
               fazer: "Primeiro toque em Atualizar o jogo: muitas vezes o aparelho está com uma versão antiga em cache. Se continuar, copie os detalhes e me manda — com esse texto eu acho o problema direto." };
      } else {
        dg = { ic: "🗂️", tit: "A carreira salva está fora de forma",
               causa: "O jogo salvo veio de uma versão anterior e falta alguma coisa nova nele.",
               fazer: "Toque em Reparar carreira: ele completa o que falta sem apagar seu progresso." };
      }

      var detalhe = "Total Match " + ver + " · tela: " + name + "\n" + msg;
      var box = el("div", { class: "route-error" }, [
        el("div", { class: "re-emoji", text: dg.ic }),
        el("h2", { text: dg.tit }),
        el("p", { class: "re-causa", text: dg.causa }),
        el("p", { class: "re-fazer", text: "👉 " + dg.fazer }),
        el("details", { class: "re-det" }, [
          el("summary", { text: "Detalhes técnicos" }),
          el("pre", { class: "re-detail", text: detalhe })
        ])
      ]);

      var acts = el("div", { class: "re-acts" });
      acts.appendChild(el("button", { class: "btn primary big", text: "🔄 Tentar de novo", on: { click: function () { go(name, params || {}); } } }));
      if (isCoach) acts.appendChild(el("button", { class: "btn big", text: "🛠️ Reparar carreira", on: { click: function () {
        try {
          var cc = TM.storage.coachCareer();
          if (cc) { TM.comp.repairShapes(cc); TM.comp.ensureSeason(cc); TM.storage.saveCoachCareer(cc); }
          go("coach-hub");
        } catch (e) { go("modes"); }
      } } }));
      acts.appendChild(el("button", { class: "btn big", text: "⬇️ Atualizar o jogo", on: { click: function () {
        // limpa o cache do service worker e recarrega: resolve versão presa
        try {
          if (window.caches && caches.keys) caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).then(rec).catch(rec);
          else rec();
        } catch (e) { rec(); }
        function rec() { try { location.reload(); } catch (e) {} }
      } } }));
      acts.appendChild(el("button", { class: "btn big", text: "📋 Copiar detalhes", on: { click: function (ev) {
        try { navigator.clipboard.writeText(detalhe); toast("Detalhes copiados — cola na conversa comigo."); }
        catch (e) { toast(detalhe); }
      } } }));
      acts.appendChild(el("button", { class: "btn big", text: "🏠 Voltar ao menu", on: { click: function () { go("modes"); } } }));
      if (isCoach) acts.appendChild(el("button", { class: "btn danger big", text: "🗑️ Reiniciar carreira de treinador", on: { click: function () { try { TM.storage.clearCoachCareer(); } catch (e) {} go("modes"); } } }));
      if (isPlayer) acts.appendChild(el("button", { class: "btn danger big", text: "🗑️ Reiniciar carreira de jogador", on: { click: function () { try { TM.storage.clearPlayerCareer && TM.storage.clearPlayerCareer(); } catch (e) {} go("modes"); } } }));
      box.appendChild(acts);
      screen.appendChild(box);
    }
    window.scrollTo(0, 0);
  }

  /* ---------- componentes reutilizáveis ---------- */
  // barra de topo com título e botão voltar
  function topbar(title, onBack, right) {
    var voltar = onBack ? el("button", { class: "tb-back", "aria-label": "Voltar", on: { click: onBack } }, [ TM.ic ? TM.ic("chevron-left") : "←" ]) : el("span", { class: "tb-back-spacer" });
    var direita = right || el("span", { class: "tb-right" });
    // telas principais: o topo vira uma CENA (recorte das capas dos modos), com o
    // sobretítulo em verde espaçado e o título grande — a mesma linguagem das capas
    var cena = (TM.cenas && TM.cenas.topo) ? TM.cenas.topo(current) : null;
    if (cena) {
      return el("header", { class: "topbar cena" }, [
        el("span", { class: "cena-img", style: "background-image:url('" + cena.img + "')" }),
        el("span", { class: "cena-veu" }),
        el("span", { class: "cena-faixas" }),
        el("div", { class: "cena-barra" }, [ voltar, direita ]),
        el("div", { class: "cena-txt" }, [
          el("span", { class: "cena-sobre", text: cena.sobre }),
          el("h2", { class: "tb-title", text: title })
        ])
      ]);
    }
    return el("header", { class: "topbar" }, [ voltar, el("h2", { class: "tb-title", text: title }), direita ]);
  }

  // ----- pôster de FIM DE JOGO (telas de resultado) -----
  // Mesma linguagem do pôster do próximo jogo: foto do estádio do mandante em verde
  // e preto, faixas das capas, escudos grandes, placar no meio e os autores dos gols.
  // o: { a, b (times com club/nation), hs, as, events?, titulo?, res?: {cls: "v"|"d"|"e", txt}, nota?, neutro? }
  // o escudo DESENHADO (o do Ultimate) de um time sem clube nem seleção: o time do Ultimate e os dele ({ forma, simb, cor }) e
  // o do Modo Leilão ({ escudo: "forma|simb", cor, sigla }); null sem o escudoUT (aí nada muda)
  function escudoUT(t, cls) {
    var e = t && t.escudoUT, u = TM.ut && TM.ut._i;
    if (!e || !u || !u.escudoEl) return null;
    var cfg = e.forma ? { forma: e.forma, simb: e.simb } : (u.escudoCfg ? u.escudoCfg({ escudo: e.escudo }) : { forma: "classico", simb: "star" });
    try { return u.escudoEl(cfg, e.cor || (t.colors && t.colors.primary) || "#22c55e", e.sigla != null ? e.sigla : (t.short || ""), cls); } catch (x) { return null; }
  }
  function escudoDe(t, cls) {
    t = t || {};
    if (t.club) return TM.img.clubImg(t.club, cls);
    if (t.nation) return TM.img.nationImg(t.nation, cls);
    var eu = escudoUT(t, cls); if (eu) return eu;
    var c = null, n = null;
    try { c = t.id ? TM.data.club(t.id) : null; } catch (e) {}
    if (c) return TM.img.clubImg(c, cls);
    try { n = t.id ? TM.data.nation(t.id) : null; } catch (e) {}
    return n ? TM.img.nationImg(n, cls) : el("span", { class: cls });
  }
  function posterFim(o) {
    var a = o.a || {}, b = o.b || {};
    // autores dos gols por lado ("Fulano 23', 67'"); só aparecem se baterem com o placar
    // (prorrogação vem em outro resultado, e aí a lista ficaria pela metade)
    var nomes = [[], []], mins = [{}, {}], qtd = [0, 0];
    (o.events || []).forEach(function (e) {
      if ((e.type !== "goal" && e.type !== "pengoal") || (e.team !== 0 && e.team !== 1)) return;
      var n = e.player || "Gol", m = mins[e.team];
      if (!m[n]) { m[n] = []; nomes[e.team].push(n); }
      m[n].push(e.minute + "'" + (e.type === "pengoal" ? " (pên.)" : ""));
      qtd[e.team]++;
    });
    var comGols = qtd[0] === o.hs && qtd[1] === o.as && (qtd[0] + qtd[1]) > 0;
    function lado(t) {
      return el("div", { class: "mdp-time" }, [ escudoDe(t, "mdp-escudo"), el("span", { class: "mdp-nome", text: t.name || "" }) ]);
    }
    // como na TV: autores do mandante à esquerda, do visitante à direita (minutos não quebram)
    function gols(i) {
      return el("div", { class: "mdp-gols " + (i ? "b" : "a") }, nomes[i].map(function (n) {
        return el("span", { class: "mdp-gol" }, [ n + " ", el("b", { text: mins[i][n].join(", ") }) ]);
      }));
    }
    var foto = !o.neutro && a.club ? TM.img.stadiumImg(a.club, "mdp-foto") : el("span", { class: "mdp-foto mdp-neutro" });
    return el("div", { class: "md-poster fim" + (o.res ? " res-" + o.res.cls : "") }, [
      foto, el("span", { class: "mdp-tinta" }), el("span", { class: "mdp-veu" }), el("span", { class: "mdp-faixas" }),
      el("div", { class: "mdp-topo" }, [ el("span", { class: "mdp-sobre", text: "Fim de jogo" }), o.titulo ? el("span", { class: "mdp-data", text: o.titulo }) : null ]),
      el("div", { class: "mdp-versus" }, [ lado(a), el("div", { class: "mdp-placar", text: o.hs + " × " + o.as }), lado(b) ]),
      comGols ? el("div", { class: "mdp-autores" }, [ gols(0), gols(1) ]) : null,
      o.res ? el("div", { class: "mdp-res " + o.res.cls, text: o.res.txt }) : null,
      o.nota ? el("div", { class: "mdp-local", text: o.nota }) : null
    ]);
  }
  // resultado do ponto de vista de quem joga: lado 0/1 (null = sem lado), vencedor nos pênaltis 0/1
  function resultadoDe(hs, as, lado, penLado) {
    if (lado !== 0 && lado !== 1) return null;
    var meu = lado === 0 ? hs : as, deles = lado === 0 ? as : hs;
    if (meu > deles) return { cls: "v", txt: "Vitória" };
    if (meu < deles) return { cls: "d", txt: "Derrota" };
    if (penLado === 0 || penLado === 1) return penLado === lado ? { cls: "v", txt: "Vitória nos pênaltis" } : { cls: "d", txt: "Derrota nos pênaltis" };
    return { cls: "e", txt: "Empate" };
  }

  // ----- barra de SETORES (abas deslizáveis: emoji + nome) -----
  // items: [{ic, label, route, badge}], active = route atual.
  // Rola horizontalmente, destaca o setor ativo e centraliza-o.
  function sectorBar(items, active) {
    var bar = el("div", { class: "sector-bar" });
    var track = el("div", { class: "sector-track" });
    var activeNode = null;
    items.forEach(function (it) {
      var on = it.route === active;
      var tab = el("button", { class: "sector-tab" + (on ? " on" : ""), on: { click: function () { if (!on) go(it.route, it.params || {}); } } }, [
        el("span", { class: "st-ic", text: it.ic }),
        el("span", { class: "st-lb", text: it.label }),
        it.badge ? el("span", { class: "st-badge", text: it.badge > 9 ? "9+" : it.badge }) : null
      ]);
      if (on) activeNode = tab;
      track.appendChild(tab);
    });
    bar.appendChild(track);
    // centraliza o setor ativo após render
    if (activeNode) requestAnimationFrame(function () {
      try { track.scrollLeft = activeNode.offsetLeft - (bar.clientWidth - activeNode.clientWidth) / 2; } catch (e) {}
    });
    return bar;
  }

  function ovBadge(overall) {
    var cls = overall >= 85 ? "ov-elite" : overall >= 78 ? "ov-high" : overall >= 68 ? "ov-mid" : "ov-low";
    return el("span", { class: "ov " + cls, text: overall });
  }

  // linha de jogador reutilizável (com bandeira placeholder da nacionalidade)
  function playerRow(player, opts) {
    opts = opts || {};
    var nation = player.nationId ? TM.data.nation(player.nationId) : null;
    var subKids = [
      el("span", { class: "prow-pos pos-" + (player.pos || "MF"), text: TM.data.posLabel(player) }),
      document.createTextNode(" · " + player.age + " anos")
    ];
    var natEl = el("span", { class: "prow-nat" }, [
      el("span", { text: player.nationName || (nation && nation.name) || "" })
    ]);
    var kids = [
      TM.img.playerImg(player, "prow-face"),
      el("div", { class: "prow-info" }, [
        el("div", { class: "prow-name" }, [
          (player.number > 0 ? el("span", { class: "prow-num", text: player.number }) : null),
          document.createTextNode(player.name)
        ].filter(Boolean)),
        el("div", { class: "prow-sub" }, subKids),
        natEl
      ])
    ];
    // escudo do clube atual (mercado, central de transferências, etc.)
    if (opts.showClub && player.clubId) {
      var club = TM.data.club(player.clubId);
      if (club) kids.push(el("div", { class: "prow-club" }, [ TM.img.clubImg(club, "prow-club-crest") ]));
    }
    kids.push(ovBadge(player.overall));
    var row = el("div", { class: "player-row" + (opts.compact ? " compact" : "") }, kids);
    if (opts.onClick) { row.classList.add("clickable"); row.addEventListener("click", function () { opts.onClick(player); }); }
    return row;
  }

  function button(label, onClick, cls) {
    return el("button", { class: cls || "btn", text: label, on: { click: onClick } });
  }

  // pequeno toast
  // AVISO no meio da tela, com destaque (pedido do dono — antes caía solto no fim da
  // página, lá embaixo, e empilhava). Um por vez e sem repetir; o selo de cima diz o
  // tipo: ok, erro, alerta (ou nenhum, se é só informação). O tipo pode vir no 2º
  // parâmetro; sem ele, sai do emoji do começo da frase ou das palavras.
  var avisoAtual = null, avisoTimer = null;
  var AVISO_IC = { ok: "check", erro: "x", alerta: "triangle-alert" };
  var AVISO_EMOJI = /^\s*(\u2705|\u2714\uFE0F?|\u2713|\u2611\uFE0F?|\u274C|\u26D4|\uD83D\uDEAB|\u2716\uFE0F?|\u26A0\uFE0F?)\s*/;
  function tipoDoAviso(m) {
    if (/^\s*(\u274C|\u26D4|\uD83D\uDEAB|\u2716)/.test(m) || /n[ãa]o foi poss[íi]vel|erro|inv[áa]lid|insuficiente|n[ãa]o pode|falhou|sem saldo|bloquead|recusad/i.test(m)) return "erro";
    if (/^\s*\u26A0/.test(m) || /aten[çc][ãa]o|cuidado/i.test(m)) return "alerta";
    if (/^\s*(\u2705|\u2714|\u2713|\u2611)/.test(m) || /salv|conclu[íi]d|confirmad|registrad|adicionad|enviad|criad|atualizad|comprad|vendid|contratad|sucesso|aceit|renovad|pronto/i.test(m)) return "ok";
    return "info";
  }
  function toast(msg, tipo) {
    var bruto = String(msg == null ? "" : msg);
    tipo = AVISO_IC[tipo] || tipo === "info" ? tipo : tipoDoAviso(bruto);
    var texto = bruto.replace(AVISO_EMOJI, "");          // o emoji de estado vira o selo de cima
    function some(t) { t.classList.remove("show"); setTimeout(function () { t.remove(); if (avisoAtual === t) avisoAtual = null; }, 260); }
    var dur = Math.min(3800, 1600 + texto.length * 30);
    if (avisoAtual && avisoAtual._texto === texto) {     // o mesmo aviso de novo: só fica mais um pouco
      clearTimeout(avisoTimer); var mesmo = avisoAtual; avisoTimer = setTimeout(function () { some(mesmo); }, dur); return;
    }
    if (avisoAtual) avisoAtual.remove();
    var t = el("div", { class: "toast t-" + tipo, role: "status", "aria-live": "polite" }, [
      AVISO_IC[tipo] ? el("span", { class: "toast-selo " + tipo }, [ TM.ic ? TM.ic(AVISO_IC[tipo]) : "" ]) : null,
      el("div", { class: "toast-tx", text: texto })
    ]);
    t._texto = texto; avisoAtual = t;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    clearTimeout(avisoTimer); avisoTimer = setTimeout(function () { some(t); }, dur);
  }

  // modal de detalhes do jogador (qualidades, potencial, valor, desenvolvimento)
  function showPlayer(p, opts) {
    opts = opts || {};
    var sym = opts.moneySym || "€";
    var mult = opts.moneyMult || 1;
    function fmtVal(m) { var n = Math.abs(m); if (n >= 1) return sym + " " + (n < 10 ? Math.round(n * 10) / 10 : Math.round(n)) + "M"; var k = Math.round(n * 1000); return k <= 0 ? sym + " 0" : sym + " " + k + " mil"; }
    var overlay = el("div", { class: "modal-overlay", on: { click: function (e) { if (e.target === overlay) overlay.remove(); } } });
    var a = p.attrs || {};
    var PR = TM.profile || null;
    var potential = p.potential || p.overall;
    var value = TM.data.marketValue ? TM.data.marketValue(p) : p.overall;
    var dev = TM.data.devRate ? TM.data.devRate(p) : "—";
    var club = (p.clubId && p.clubId !== "free" && TM.data.club) ? TM.data.club(p.clubId) : null;
    var pc1 = (club && club.colors && club.colors.primary) || "#1e9e4a", pc2 = (club && club.colors && club.colors.secondary) || "#0b2a1a";
    var nationName = p.nationName || (p.nationId && TM.data.nation ? (TM.data.nation(p.nationId) || {}).name : "") || "";
    function col(v) { return PR ? PR.attrColor(v) : "#22c55e"; }
    function bar(k) {
      var v = a[k[0]] || 50;
      return el("div", { class: "attr attr-x" }, [
        el("span", { class: "attr-label", text: k[2] }),
        el("div", { class: "attr-bar" }, [ el("div", { class: "attr-fill", style: "width:" + v + "%; background: linear-gradient(90deg, " + col(v) + "88, " + col(v) + ")" }) ]),
        el("span", { class: "attr-val", style: "color:" + col(v), text: v })
      ]);
    }
    function info(label, val, cls) { return el("div", { class: "pd-item" }, [ el("div", { class: "pd-val " + (cls || ""), text: val }), el("div", { class: "pd-lbl", text: label }) ]); }
    var ATTR6 = PR ? PR.ATTR6 : [["pac","VEL","Velocidade"],["sho","FIN","Finalização"],["pas","PAS","Passe"],["dri","DRI","Drible"],["def","DEF","Defesa"],["phy","FÍS","Físico"]];

    // cabeçalho com degradê nas cores do clube + medidores de OVR/POT
    var head = el("div", { class: "prof-head prof-head-grad pm-head", style: "background: linear-gradient(135deg, " + pc1 + "cc 0%, " + pc2 + "cc 55%, var(--panel) 100%)" }, [
      (p.photo ? el("img", { src: p.photo, class: "prof-face" }) : TM.img.playerImg(p, "prof-face")),
      el("div", { class: "prof-id" }, [
        el("div", { class: "prof-name" }, [ (p.number > 0 ? el("span", { class: "prof-num", text: "#" + p.number }) : null), document.createTextNode(p.name) ].filter(Boolean)),
        el("div", { class: "prof-meta" }, [
          nationName ? el("span", { class: "prof-nat", text: nationName }) : null,
          el("span", { text: p.age + " anos" }),
          el("span", { class: "prof-pos pos-" + (p.pos || "MF"), text: TM.data.posLabel(p) }),
          club ? el("span", { class: "prof-club", text: club.name }) : null
        ].filter(Boolean))
      ]),
      PR ? el("div", { class: "prof-gauges" }, [
        PR.gaugeSVG(p.overall, 99, "OVR", "#22c55e"),
        PR.gaugeSVG(potential, 99, "POT", potential > p.overall ? "#4ade80" : "#8aa0b2")
      ]) : ovBadge(p.overall)
    ]);
    var traits = PR ? PR.traitsOf(p) : [];
    var mainPos = p.pos2 || (p.pos === "GK" ? "GOL" : p.pos === "DF" ? "ZAG" : p.pos === "FW" ? "CA" : "MC");
    var alts = PR ? (PR.POS_ALT[mainPos] || []) : [];

    var modal = el("div", { class: "modal player-modal" }, [
      el("button", { class: "modal-close", text: "×", on: { click: function () { overlay.remove(); } } }),
      head,
      traits.length ? el("div", { class: "trait-row" }, traits.map(function (t) { return el("span", { class: "trait-chip", text: t[0] + " " + t[1] }); })) : null,
      el("div", { class: "player-detail-grid" }, [
        info("Overall", p.overall),
        info("Potencial", potential, potential > p.overall ? "up" : ""),
        info("Valor", fmtVal(value * mult)),
        info("Evolução", dev)
      ]),
      PR ? el("div", { class: "pm-two" }, [
        el("div", { class: "prof-card radar-card pblock" }, [ el("div", { class: "prof-card-h", text: "RADAR" }), el("div", { class: "radar-wrap", html: PR.radarSVG(a, null, pc1) }) ]),
        el("div", { class: "prof-card tat-card pblock" }, [
          el("div", { class: "prof-card-h", text: "POSIÇÕES" }),
          el("div", { class: "pitch-wrap", html: PR.pitchSVG(p) }),
          el("div", { class: "tat-mini", text: "Principal: " + mainPos + (alts.length ? " · também: " + alts.join(", ") : "") })
        ])
      ]) : null,
      el("div", { class: "attrs" }, ATTR6.map(bar)),
      PR ? el("div", { class: "prof-card pblock" }, [ el("div", { class: "prof-card-h", text: "PROJEÇÃO" }), el("div", { class: "proj-wrap", html: PR.projectionSVG(p) }) ]) : null,
      el("div", { class: "setting-hint", text: (p.height || "?") + " cm · " + (p.weight || "?") + " kg" + (PR && PR.ROLE_TXT[mainPos] ? " · " + PR.ROLE_TXT[mainPos] : "") })
    ].filter(Boolean));
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
  }

  // menu de opções (bottom sheet) — usado nos três-pontinhos das carreiras
  function optionsMenu(title, items) {
    var overlay = el("div", { class: "sheet-overlay modal show", on: { click: function (e) { if (e.target === overlay) overlay.remove(); } } });
    var sheet = el("div", { class: "sheet" }, [ el("div", { class: "sheet-title", text: title }) ]);
    items.forEach(function (it) {
      sheet.appendChild(el("button", { class: "sheet-item" + (it.danger ? " danger" : ""), text: it.label, on: { click: function () { overlay.remove(); it.fn(); } } }));
    });
    sheet.appendChild(el("button", { class: "sheet-item cancel", text: "Cancelar", on: { click: function () { overlay.remove(); } } }));
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
  }

  // confirmação própria (window.confirm costuma ser bloqueado em páginas publicadas)
  function confirmSheet(title, message, confirmLabel, onYes, danger) {
    var overlay = el("div", { class: "sheet-overlay modal show", on: { click: function (e) { if (e.target === overlay) overlay.remove(); } } });
    var sheet = el("div", { class: "sheet" }, [
      el("div", { class: "sheet-title", text: title }),
      message ? el("div", { class: "sheet-msg", text: message }) : null,
      el("button", { class: "sheet-item" + (danger ? " danger" : ""), text: confirmLabel, on: { click: function () { overlay.remove(); onYes(); } } }),
      el("button", { class: "sheet-item cancel", text: "Cancelar", on: { click: function () { overlay.remove(); } } })
    ]);
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
  }

  function applyTheme(theme) {
    if (!theme) { try { theme = TM.storage.settings().theme; } catch (e) { theme = "dark"; } }
    document.body.classList.toggle("theme-light", theme === "light");
  }

  /* ---------- tema por competição (cor de destaque + logo) ---------- */
  var COMP_ACCENT = {
    "lg-br": "#2fe86b", "lg-en": "#b14bff", "lg-es": "#ff5a3c", "lg-it": "#3aa0ff", "lg-de": "#ff3b3b", "lg-fr": "#dfe600",
    "lg-pt": "#2ee6a0", "lg-nl": "#ff7a1a", "lg-ar": "#7ec8ff", "lg-us": "#d6b24a", "lg-mx": "#2ee66b", "lg-sa": "#20c98a",
    "lg-tr": "#ff4d4d", "lg-ec": "#ffd21a", "lg-uy": "#7ec8ff", "lg-ru": "#5a86ff",
    "cont-sa": "#f2c21a", "cont-eu": "#2f8bff", "cont-na": "#00c2b8", "cont-as": "#00d4c2",
    "cwc-world": "#e8c65a", "cwc-inter": "#c9a24a",
    "nat-world": "#e8c65a", "nat-america": "#2fe86b", "nat-euro": "#2f8bff", "nat-africa": "#2ee66b"
  };
  function compAccent(compId) {
    if (!compId) return null;
    if (COMP_ACCENT[compId]) return COMP_ACCENT[compId];
    if (compId.indexOf("cup-") === 0 && COMP_ACCENT["lg-" + compId.slice(4)]) return COMP_ACCENT["lg-" + compId.slice(4)];
    var comp = TM.data.competition(compId);
    return comp && comp.colors ? comp.colors.primary : null;
  }
  function shade(hex, p) { // p<0 escurece, p>0 clareia
    hex = String(hex).replace("#", "");
    if (hex.length === 3) hex = hex.split("").map(function (x) { return x + x; }).join("");
    var n = parseInt(hex, 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function f(v) { return Math.max(0, Math.min(255, Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p))); }
    return "#" + [f(r), f(g), f(b)].map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join("");
  }
  function applyCompTheme(elm, compId) {
    var col = compAccent(compId);
    if (!col || !elm) return null;
    elm.style.setProperty("--gold", col);
    elm.style.setProperty("--gold-light", shade(col, 0.22));
    elm.style.setProperty("--gold-dark", shade(col, -0.28));
    return col;
  }
  function compBanner(compId, subtitle) {
    var comp = TM.data.competition(compId);
    if (!comp) return null;
    var banner = el("div", { class: "comp-banner" }, [
      TM.img.compImg(comp, "comp-banner-logo"),
      el("div", { class: "comp-banner-txt" }, [
        el("div", { class: "comp-banner-name", text: comp.name }),
        subtitle ? el("div", { class: "comp-banner-sub", text: subtitle }) : null
      ])
    ]);
    applyCompTheme(banner, compId);
    return banner;
  }

  // banner do estádio (foto + nome + capacidade). opts.label sobrescreve o subtítulo.
  function stadiumBanner(club, opts) {
    if (!club) return null;
    opts = opts || {};
    var st = TM.data.stadium(club);
    var cap = st.capacity ? (Math.round(st.capacity / 1000) + " mil lugares") : "";
    var sub = opts.label || (club.name + (cap ? " · " + cap : ""));
    return el("div", { class: "stadium-banner" + (opts.compact ? " compact" : "") }, [
      TM.img.stadiumImg(club, "stadium-photo"),
      el("div", { class: "stadium-cap" }, [
        el("div", { class: "stadium-name", text: "🏟️ " + st.name }),
        el("div", { class: "stadium-sub", text: sub })
      ])
    ]);
  }

  /* ---------- seletor de time visual (escudos + nome + overall, por liga) ---------- */
  function teamPickerEl(opts) {
    // opts: { source:"club"|"nation", onPick(id), current, leagues? (lista de ids p/ filtrar) }
    var source = opts.source || "club";
    var wrap = el("div", { class: "team-picker" });
    var search = el("input", { class: "select tp-search", type: "text", placeholder: "🔎 buscar time…" });
    var listWrap = el("div", { class: "tp-list" });
    wrap.appendChild(search); wrap.appendChild(listWrap);
    function row(imgEl, name, rating, id) {
      var r = el("button", { class: "tp-row" + (opts.current === id ? " sel" : ""), on: { click: function () { opts.onPick(id); } } }, [
        imgEl, el("span", { class: "tp-name", text: name }), ovBadge(rating)
      ]);
      return r;
    }
    function render() {
      listWrap.innerHTML = "";
      var q = (search.value || "").trim().toLowerCase();
      if (source === "nation") {
        var nats = TM.comp.selecoes().filter(function (n) { return !q || n.name.toLowerCase().indexOf(q) >= 0; })
          .sort(function (a, b) { return TM.comp.natRating(b.id) - TM.comp.natRating(a.id); });
        nats.forEach(function (n) { listWrap.appendChild(row(TM.img.nationImg(n, "tp-crest"), n.name, TM.comp.natRating(n.id), n.id)); });
        if (!nats.length) listWrap.appendChild(el("p", { class: "intro-text", text: "Nenhuma seleção encontrada." }));
        return;
      }
      var leagues = TM.data.world().leagues;
      if (opts.leagues) leagues = leagues.filter(function (lg) { return opts.leagues.indexOf(lg.id) >= 0; });
      var any = false;
      // times especiais (Viverde FC: senha antes de escolher; js/viverde.js)
      var vv = opts.especiais && TM.viverde ? TM.data.club(TM.viverde.ID) : null;
      if (vv && (!q || vv.name.toLowerCase().indexOf(q) >= 0)) {
        any = true;
        listWrap.appendChild(el("div", { class: "tp-league" }, [el("span", { class: "tp-lg-ic" }, [TM.ic("star")]), el("span", { class: "tp-lg-name", text: "Especiais" })]));
        var rv = el("button", { class: "tp-row" + (opts.current === vv.id ? " sel" : ""), on: { click: function () { TM.viverde.pedirSenha(function () { opts.onPick(vv.id); }); } } }, [
          TM.img.clubImg(vv, "tp-crest"), el("span", { class: "tp-name", text: vv.name }),
          TM.viverde.liberado() ? ovBadge(TM.data.clubRating(vv.id)) : el("span", { class: "vv-cadeado" }, [TM.ic("lock")])
        ]);
        listWrap.appendChild(rv);
      }
      leagues.forEach(function (lg) {
        var clubs = lg.clubIds.map(function (id) { return TM.data.club(id); })
          .filter(function (c) { return c && (!q || c.name.toLowerCase().indexOf(q) >= 0); })
          .sort(function (a, b) { return TM.data.clubRating(b.id) - TM.data.clubRating(a.id); });
        if (!clubs.length) return;
        any = true;
        var comp = TM.data.competition("lg-" + lg.id);
        listWrap.appendChild(el("div", { class: "tp-league" }, [
          comp ? TM.img.compImg(comp, "tp-lg-logo") : el("span", {}),
          el("span", { class: "tp-lg-name", text: lg.name })
        ]));
        clubs.forEach(function (c) { listWrap.appendChild(row(TM.img.clubImg(c, "tp-crest"), c.name, TM.data.clubRating(c.id), c.id)); });
      });
      if (!any) listWrap.appendChild(el("p", { class: "intro-text", text: "Nenhum time encontrado." }));
    }
    search.addEventListener("input", render);
    render();
    return wrap;
  }
  // rota de tela cheia para escolher um time (usa um callback guardado)
  var _pickCb = null;
  function pickTeam(o) { _pickCb = o.onPick; go("pick-team", { source: o.source, title: o.title, current: o.current, back: o.back, leagues: o.leagues, especiais: o.especiais }); }
  register("pick-team", function (screen, params) {
    screen.appendChild(topbar(params.title || "Escolha o time", function () { if (params.back) params.back(); else go("modes"); }));
    screen.appendChild(teamPickerEl({
      source: params.source, current: params.current, leagues: params.leagues, especiais: params.especiais,
      onPick: function (id) { var cb = _pickCb; _pickCb = null; if (cb) cb(id); }
    }));
  });

  // versão que está realmente rodando, lida do ?v= dos scripts. Serve para
  // saber na hora se o aparelho pegou a atualização ou ficou no cache antigo.
  function versaoAtual() {
    try {
      var sc = document.querySelector('script[src*="app.js"]');
      var m = sc && sc.getAttribute("src").match(/v=(\d+)/);
      return m ? "v" + m[1] : "";
    } catch (e) { return ""; }
  }
  TM.versao = versaoAtual;

  // botão do administrador: só existe na conta de admin, ao lado das coins.
  // Fica no escopo do módulo porque as duas telas de menu o usam.
  function adminBtn() {
    var eh = false; try { eh = !!(TM.coins && TM.coins.isAdmin && TM.coins.isAdmin()); } catch (e) {}
    if (!eh) return el("span");
    return el("button", { class: "fc-admin", title: "Administração", on: { click: function () { go("admin"); } } }, [ el("span", { text: "👑" }) ]);
  }

  /* ---- aviso de versão nova ----
     Já aconteceu de alguém olhar uma tela antiga achando que era a de agora.
     O aparelho pergunta ao servidor qual é a versão publicada e, se estiver
     atrás, mostra uma faixa que limpa o cache e recarrega de verdade. */
  function barraVersao(noAr) {
    if (document.querySelector(".ver-bar")) return;
    var bar = el("div", { class: "ver-bar" }, [
      el("span", { class: "ver-bar-tx", text: "Tem versão nova (v" + noAr + "). Você está na " + (TM.versao() || "antiga") + "." }),
      el("button", { class: "ver-bar-bt", text: "Atualizar", on: { click: function () {
        bar.querySelector(".ver-bar-bt").textContent = "Atualizando…";
        var fim = function () { location.reload(true); };
        var tarefas = [];
        try { if (global.caches) tarefas.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) {}
        try { if (navigator.serviceWorker) tarefas.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) {}
        (tarefas.length ? Promise.all(tarefas) : Promise.resolve()).then(fim, fim);
      } } }),
      el("button", { class: "ver-bar-x", text: "✕", title: "Agora não", on: { click: function () { bar.remove(); } } })
    ]);
    document.body.appendChild(bar);
  }
  // compara a versão que está rodando com a que está publicada no servidor
  function conferirVersao() {
    var aqui = parseInt((versaoAtual() || "v0").slice(1), 10);
    if (!aqui) return;
    try {
      global.fetch("sw.js?cb=" + Date.now(), { cache: "no-store" })
        .then(function (r) { return r.ok ? r.text() : ""; })
        .then(function (t) {
          var m = String(t).match(/total-match-v(\d+)/);
          if (m && parseInt(m[1], 10) > aqui) barraVersao(parseInt(m[1], 10));
        }).catch(function () {});
    } catch (e) {}
  }

  TM.ui = {
    init: function () { app = document.getElementById("app"); applyTheme(); },
    conferirVersao: conferirVersao,
    el: el, clear: clear, register: register, go: go,
    topbar: topbar, sectorBar: sectorBar, playerRow: playerRow, ovBadge: ovBadge, button: button, toast: toast,
    showPlayer: showPlayer, optionsMenu: optionsMenu, confirm: confirmSheet,
    applyTheme: applyTheme, compAccent: compAccent, applyCompTheme: applyCompTheme, compBanner: compBanner,
    stadiumBanner: stadiumBanner, posterFim: posterFim, resultadoDe: resultadoDe, escudoUT: escudoUT, teamPickerEl: teamPickerEl, pickTeam: pickTeam, chipKids: chipKids, posPanel: posPanel, dropdown: dropdown, arrivalCutscene: arrivalCutscene,
    current: function () { return current; }
  };

  /* emblema/logo — escudo moderno com bola e estrela */
  var EMBLEM =
    '<svg viewBox="0 0 200 210" role="img" aria-label="Total Match">' +
    '<defs>' +
    '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#86efac"/><stop offset="0.5" stop-color="#22c55e"/><stop offset="1" stop-color="#12a150"/></linearGradient>' +
    '<linearGradient id="inner" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1a1a"/><stop offset="1" stop-color="#0a0a0a"/></linearGradient>' +
    '<radialGradient id="glow" cx="0.5" cy="0.35" r="0.7"><stop offset="0" stop-color="rgba(34,197,94,0.35)"/><stop offset="1" stop-color="rgba(34,197,94,0)"/></radialGradient>' +
    '</defs>' +
    '<ellipse cx="100" cy="112" rx="86" ry="92" fill="url(#glow)"/>' +
    // estrela no topo
    '<path d="M100 8 l5 11 12 1.6 -8.8 8.4 2.2 12 -10.6-5.8 -10.6 5.8 2.2-12 -8.8-8.4 12-1.6 z" fill="url(#gold)"/>' +
    // escudo externo (borda verde)
    '<path d="M100 26 L170 46 V106 C170 152 138 180 100 194 C62 180 30 152 30 106 V46 Z" fill="url(#gold)"/>' +
    // escudo interno (fundo escuro)
    '<path d="M100 37 L159 54 V106 C159 145 132 169 100 181 C68 169 41 145 41 106 V54 Z" fill="url(#inner)"/>' +
    // faixa superior
    '<path d="M100 37 L159 54 V70 H41 V54 Z" fill="#22c55e" opacity="0.22"/>' +
    // arco de gramado sutil
    '<path d="M55 150 A 55 44 0 0 1 145 150" fill="none" stroke="#22c55e" stroke-width="1.5" opacity="0.25"/>' +
    // bola
    '<g transform="translate(100 108)"><circle r="30" fill="#0a0a0a" stroke="url(#gold)" stroke-width="3"/>' +
    '<path d="M0,-20 L13,-6.2 L7.6,11 L-7.6,11 L-13,-6.2 Z" fill="url(#gold)"/>' +
    '<path d="M0,-30 L0,-20 M13,-6.2 L24,-14 M7.6,11 L18,20 M-7.6,11 L-18,20 M-13,-6.2 L-24,-14" stroke="url(#gold)" stroke-width="2" fill="none"/>' +
    '<circle cx="0" cy="-25" r="2.2" fill="url(#gold)"/><circle cx="22" cy="-8" r="2.2" fill="url(#gold)"/><circle cx="14" cy="17" r="2.2" fill="url(#gold)"/><circle cx="-14" cy="17" r="2.2" fill="url(#gold)"/><circle cx="-22" cy="-8" r="2.2" fill="url(#gold)"/></g>' +
    // sigla
    '<text x="100" y="168" font-family="Arial" font-size="15" font-weight="800" fill="#22c55e" text-anchor="middle" letter-spacing="1">TM</text>' +
    '</svg>';

  function statChip(icon, text) {
    return el("div", { class: "stat-chip" }, [ el("span", { class: "chip-ic", text: icon }), el("span", { text: text }) ]);
  }

  // conteúdo padrão de um chip do campinho: rosto + overall (efetivo) + posição do slot + alerta se fora de posição
  // opts: { flag: elemento extra (lesão/susp), name: nome custom, age: false p/ ocultar idade }
  function chipKids(player, slot, opts) {
    opts = opts || {};
    var C = window.TM.comp;
    var eff = (slot && C && C.effOverall) ? C.effOverall(player, slot) : { ov: player.overall, off: false };
    // mostra a POSIÇÃO DE ORIGEM do jogador; fora da função aparece "origem→função" em amarelo
    var natural = window.TM.data.posLabel(player);
    var misfit = !!(eff.off || eff.light);
    var yellow = misfit && (eff.drop || 0) >= 2;               // adaptação leve (ex.: MEI de MC) não pinta de amarelo
    var posTxt = misfit && eff.slotLbl ? natural + "→" + eff.slotLbl : natural;
    var dyn = opts.dyn;
    var ovShown = eff.ov + ((dyn && dyn.on && dyn.delta) ? dyn.delta : 0);
    var faceKids = [
      window.TM.img.playerImg(player, "chip-face"),
      el("span", { class: "chip-ov" + (eff.off ? " low" : "") + (dyn && dyn.on && dyn.delta > 0 ? " up" : dyn && dyn.on && dyn.delta < 0 ? " down" : ""), text: ovShown })
    ];
    if (dyn && dyn.on) faceKids.push(el("span", { class: "chip-dyn " + (dyn.dir > 0 ? "up" : dyn.dir < 0 ? "down" : "steady"), title: "Overall dinâmico", text: dyn.dir > 0 ? "▲" : dyn.dir < 0 ? "▼" : "=" }));
    if (eff.off) faceKids.push(el("span", { class: "chip-warn", title: "Fora de posição (−" + eff.drop + ")", text: "!" }));
    if (opts.flag) faceKids.push(opts.flag);
    if (opts.captain) faceKids.push(el("span", { class: "chip-cap", title: "Capitão", text: "C" }));
    if (player.number > 0) faceKids.push(el("span", { class: "chip-num", title: "Camisa " + player.number, text: player.number }));
    // barra de estamina (condição física) — aparece em todos os modos
    var stam = chipStamina(player, opts);
    return [
      el("div", { class: "chip-face-wrap" + (yellow ? " off" : "") }, faceKids),
      el("span", { class: "chip-pos" + (yellow ? " off" : misfit ? " near" : ""), title: misfit ? "Fora de posição: é " + natural + ", está jogando de " + eff.slotLbl + " (−" + eff.drop + " de overall)" : "Posição de origem: " + natural, text: posTxt }),
      el("span", { class: "chip-name", text: opts.name || player.name }),
      el("div", { class: "chip-stam", title: "Estamina " + stam + "%" }, [ el("i", { class: "chip-stam-fill " + (stam >= 66 ? "ok" : stam >= 33 ? "mid" : "low"), style: "width:" + stam + "%" }) ]),
      (opts.age !== false && player.age) ? el("span", { class: "chip-age", text: player.age + " anos" }) : null
    ];
  }
  // condição física 0-100: usa a da carreira (opts/player.stamina) ou deriva algo estável
  function chipStamina(player, opts) {
    var s = (opts && opts.stamina != null) ? opts.stamina : (player.stamina != null ? player.stamina : null);
    if (s == null) {
      var id = String(player.id || player.name || "x"), h = 0;
      for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1000;
      s = 74 + (h % 27); // 74..100, estável por jogador
    }
    return Math.max(0, Math.min(100, Math.round(s)));
  }

  // ceninha de apresentação de reforço (chegada ao clube)
  function arrivalCutscene(player, club, onDone) {
    var TM = window.TM;
    var overlay = el("div", { class: "arrival" });
    function close() { overlay.classList.add("out"); setTimeout(function () { overlay.remove(); if (onDone) onDone(); }, 280); }
    var stage = el("div", { class: "arrival-stage" }, [
      el("div", { class: "arrival-flash" }),
      el("div", { class: "arrival-eyebrow", text: "✍️ REFORÇO CONFIRMADO" }),
      el("div", { class: "arrival-crestwrap" }, [ TM.img.clubImg(club, "arrival-crest") ]),
      el("div", { class: "arrival-facewrap" }, [ TM.img.playerImg(player, "arrival-face") ]),
      el("div", { class: "arrival-name", text: player.name }),
      el("div", { class: "arrival-meta", text: TM.data.posLabel(player) + "  ·  " + player.overall + " OVR  ·  " + (player.age || "?") + " anos" }),
      el("div", { class: "arrival-welcome", text: "Bem-vindo ao " + club.name + "!" }),
      el("div", { class: "arrival-actions" }, [ button("Continuar ▶", close, "btn primary") ])
    ]);
    overlay.appendChild(stage);
    document.body.appendChild(overlay);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
  }

  // seletor compacto (dropdown) no estilo dos cobradores. options: [[valor, texto], ...] ou [valor, ...]
  function dropdown(label, options, current, onChange) {
    var sel = el("select", { class: "select" });
    (options || []).forEach(function (o) {
      var val = Array.isArray(o) ? o[0] : o, txt = Array.isArray(o) ? o[1] : o;
      var op = el("option", { value: val, text: txt });
      if (val === current) op.selected = true;
      sel.appendChild(op);
    });
    sel.addEventListener("change", function () { onChange(sel.value); });
    return el("div", { class: "setting" }, [ el("div", { class: "setting-label", text: label }), sel ]);
  }

  // painel compacto "🧭 Posições" (estilo do bloco de cobradores) — lista quem está fora de posição
  // entries: [{ player, slot }]
  function posPanel(entries) {
    var C = window.TM.comp;
    var off = (entries || []).filter(function (e) { return e.player && e.slot && C.slotPenalty(e.player, e.slot) > 0; });
    var body = el("div", { class: "panel-narrow pos-panel" }, [ el("h3", { class: "block-title", text: "🧭 Posições" }) ]);
    if (!off.length) { body.appendChild(el("div", { class: "setting-hint", text: "✅ Todos os titulares estão na posição." })); return body; }
    off.forEach(function (e) {
      var eff = C.effOverall(e.player, e.slot);
      body.appendChild(el("div", { class: "pos-row" }, [
        window.TM.img.playerImg(e.player, "pos-face"),
        el("div", { class: "pos-info" }, [
          el("div", { class: "pos-name", text: e.player.name }),
          el("div", { class: "pos-sub", text: window.TM.data.posLabel(e.player) + " jogando de " + C.slotPos(e.slot) })
        ]),
        el("div", { class: "pos-drop", text: "−" + eff.drop })
      ]));
    });
    body.appendChild(el("div", { class: "setting-hint", text: "Fora de posição o overall cai (mais quanto mais distante). Reposicione ou use quem tem versatilidade." }));
    return body;
  }

  // anima um número de 0 até o alvo (easeOutCubic), com separador de milhar pt-BR
  function animateCount(node, target, dur) {
    var start = null;
    function fmt(v) { return Math.round(v).toLocaleString("pt-BR"); }
    function step(ts) {
      if (start == null) start = ts;
      var t = Math.min(1, (ts - start) / dur), e = 1 - Math.pow(1 - t, 3);
      node.textContent = fmt(target * e);
      if (t < 1) requestAnimationFrame(step); else node.textContent = fmt(target);
    }
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(step);
    else node.textContent = fmt(target);
  }

  // grade de contadores com os números reais do jogo
  function splashCounters() {
    var W = TM.data.world();
    var real = 0; for (var k in W.playersById) { if (W.playersById[k].ph) real++; }
    var comps = 49; try { if (TM.data.competitions) comps = TM.data.competitions().length; } catch (e) {}
    var items = [
      { ic: "🛡️", n: W.clubs.length, lab: "Clubes" },
      { ic: "👥", n: real, lab: "Jogadores reais" },
      { ic: "🏟️", n: 361, lab: "Estádios" },
      { ic: "🏆", n: W.leagues.length, lab: "Ligas e divisões" },
      { ic: "🌍", n: W.nations.length, lab: "Seleções" },
      { ic: "🎖️", n: comps, lab: "Competições" }
    ];
    var grid = el("div", { class: "splash-counters" });
    items.forEach(function (it, i) {
      var num = el("div", { class: "sc-num", text: "0" });
      grid.appendChild(el("div", { class: "sc-item" }, [
        el("div", { class: "sc-ic", text: it.ic }), num, el("div", { class: "sc-lab", text: it.lab })
      ]));
      animateCount(num, it.n, 1300 + i * 90);
    });
    return grid;
  }

  /* =================== TELA: SPLASH =================== */
  register("splash", function (screen) {
    screen.id = "screen-splash";
    // atmosfera imersiva (só a logo protagoniza)
    screen.appendChild(el("div", { class: "pitch-lines", "aria-hidden": "true" }));
    screen.appendChild(el("div", { class: "splash-glow", "aria-hidden": "true" }));
    screen.appendChild(el("div", { class: "splash-vignette", "aria-hidden": "true" }));

    var ed = "public"; try { ed = TM.storage.edition(); } catch (e) {}
    var isPro = ed === "pro";
    var content = el("div", { class: "splash-content" }, [
      el("img", { class: "splash-logo", src: (global.TM_LOGO || "assets/logo.png"), alt: "Total Match" }),
      el("div", { class: "splash-title", text: isPro ? "ATUALIZADO" : "TOTAL MATCH" }),
      isPro ? el("div", { class: "splash-edition", text: "🔒 Edição pessoal · times licenciados" }) : null,
      el("div", { class: "splash-tap", text: "toque para começar" })
    ]);
    screen.appendChild(content);

    // alternar entre as duas edições (não inicia o jogo — para o clique de propagar)
    // Season Update é fechada: precisa de chave de acesso (lembrada neste aparelho)
    function suUnlocked() { return TM.storage.suUnlocked(); }
    if (isPro && !suUnlocked()) { TM.storage.switchEdition("public"); go("splash"); return; }
    function askKey() {
      var overlay = el("div", { class: "sheet-overlay modal show", on: { click: function (e) { if (e.target === overlay) overlay.remove(); } } });
      var input = el("input", { class: "select", type: "password", inputmode: "numeric", maxlength: "16", placeholder: "chave de acesso", autocomplete: "off" });
      var msg = el("div", { class: "setting-hint", text: "A versão Season Update é fechada. Digite a chave de acesso." });
      var sheet = el("div", { class: "sheet" }, [
        el("div", { class: "sheet-title", text: "🔒 Season Update" }),
        msg, input,
        el("button", { class: "sheet-item", text: "Entrar", on: { click: function () {
          if (TM.storage.unlockSU(input.value)) {
            overlay.remove(); TM.storage.switchEdition("pro"); go("splash");
          } else { msg.textContent = "Chave inválida. Tente de novo."; msg.style.color = "#ff7b6b"; input.value = ""; input.focus(); }
        } } }),
        el("button", { class: "sheet-item cancel", text: "Cancelar", on: { click: function () { overlay.remove(); } } })
      ]);
      input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") sheet.querySelector(".sheet-item").click(); });
      overlay.appendChild(sheet); document.body.appendChild(overlay); setTimeout(function () { try { input.focus(); } catch (e) {} }, 50);
    }
    var switchBtn = el("button", { class: "splash-switch" + (isPro ? " pro" : ""), text: isPro ? "↩ Voltar à versão padrão" : "🔒 Abrir versão Season Update", on: { click: function (e) {
      e.stopPropagation();
      if (isPro) { TM.storage.switchEdition("public"); go("splash"); return; }
      if (suUnlocked()) { TM.storage.switchEdition("pro"); go("splash"); return; }
      askKey();
    } } });
    screen.appendChild(switchBtn);

    screen.appendChild(el("div", { class: "splash-ver", text: (isPro ? "Season Update · " : "") + "v0.3" }));

    // a tela inteira inicia o jogo (mais imersivo)
    var started = false;
    screen.addEventListener("click", function () { if (started) return; started = true; go("modes"); });
  });

  /* curiosidades de futebol + dicas do jogo (rotativas no menu) */
  var FACTS = [
    { t: "⚽ Total Match", d: "Um simulador de futebol com foco em gestão e carreira — do banco de reservas ao título continental." },
    { t: "🏆 Champions League", d: "O Real Madrid é o maior campeão da história, com 15 títulos." },
    { t: "🌎 Copa do Mundo", d: "O Brasil é o único país pentacampeão mundial (1958, 62, 70, 94 e 2002)." },
    { t: "🥇 Bola de Ouro", d: "Lionel Messi é o maior vencedor da história, com 8 troféus." },
    { t: "🇧🇷 Libertadores", d: "O Flamengo é tricampeão da Libertadores: 1981, 2019 e 2022." },
    { t: "👑 Rei Pelé", d: "Pelé é o único jogador tricampeão do mundo por uma seleção." },
    { t: "🔥 Artilharia", d: "Cristiano Ronaldo é o maior goleador da história do futebol." },
    { t: "💡 Dica do jogo", d: "No Realismo baixo, rolam mais gols e zebras. No alto, os melhores vencem mais." },
    { t: "💡 Dica de mercado", d: "Na carreira, negocie primeiro com o clube e depois acerte com o jogador." },
    { t: "🇮🇹 Milan & Liverpool", d: "Milan (7) e Liverpool (6) estão entre os maiores campeões europeus." },
    { t: "⭐ Seleções", d: "A cada 4 anos rola a Copa do Mundo — fique de olho na convocação!" }
  ];

  // ripple tátil de toque nos elementos do menu
  function attachRipple(node) {
    node.addEventListener("pointerdown", function (e) {
      var r = node.getBoundingClientRect();
      var ink = el("span", { class: "ripple-ink" });
      var size = Math.max(r.width, r.height);
      ink.style.width = ink.style.height = size + "px";
      ink.style.left = (e.clientX - r.left - size / 2) + "px";
      ink.style.top = (e.clientY - r.top - size / 2) + "px";
      node.appendChild(ink);
      setTimeout(function () { if (ink.parentNode) ink.parentNode.removeChild(ink); }, 620);
    });
  }

  // ===== MENU estilo FC: um card compacto por vez; avança só pela seta =====
  /* ---------- MENU INICIAL: vitrine ----------
     Carrossel circular: sempre tem carta dos dois lados, a do meio em
     destaque. Arrasta com o dedo ou toca nas laterais. */
  register("modes", function (screen) {
    screen.id = "screen-modes";
    screen.classList.add("vit");
    var MB = "assets/menu/";
    var hasCoachSave = false; try { hasCoachSave = !!TM.storage.coachCareer(); } catch (e) {}
    var saveName = ""; try { var _cc = TM.storage.coachCareer(); if (_cc && _cc.teamName) saveName = _cc.teamName; } catch (e) {}

    // capa = arte 9:16 de cada modo, com o nome ja desenhado nela. bg/pos/cor
    // ficam como reserva: se a capa nao carregar, a carta volta a ser a foto
    // com o nome escrito por cima.
    var MODOS = [
      { cat: "CARREIRA", nome: "Carreira de Treinador", tag: "Do banco ao topo do mundo. Comande o clube e a seleção.", rota: "coach",    capa: MB + "capa-treinador.jpg",   bg: MB + "coach.jpg",    pos: "76% 50%", cor: "34,197,94" },
      { cat: "CARREIRA", nome: "Rumo ao Estrelato",     tag: "A semana é o jogo: energia, concorrente e um técnico de opinião.", rota: "rae", capa: MB + "capa-estrelato.jpg", bg: MB + "trophy.jpg", pos: "48% 50%", cor: "250,204,21" },
      { cat: "JOGAR",    nome: "Partida Rápida",        tag: "Escolha dois times e jogue agora, sem compromisso.", rota: "quick",    capa: MB + "capa-rapida.jpg",      bg: MB + "match.jpg",    pos: "70% 50%", cor: "34,197,94" },
      { cat: "JOGAR",    nome: "Competições",           tag: "Dispute ligas, copas e torneios de seleções.",       rota: "compmode", capa: MB + "capa-competicoes.jpg", bg: MB + "match.jpg",    pos: "16% 50%", cor: "56,189,248" },
      { cat: "CARTAS",   nome: "Total Ultimate",        tag: "Abra pacotes, monte a química e suba da Divisão 10 à 1.", rota: "ut",  capa: MB + "capa-ultimate.jpg", bg: MB + "director.jpg", pos: "52% 50%", cor: "168,85,247" },
      { cat: "ONLINE",   nome: "Online",                tag: "Desafie amigos em tempo real pelo seu número.",      rota: "online",   capa: MB + "capa-online.jpg",      bg: MB + "online.jpg",   pos: "24% 50%", cor: "56,189,248" },
      { cat: "ONLINE",   nome: "Copa Online",           tag: "Todos entram com o código, o mata-mata é sorteado e bot completa.", rota: "copa", capa: MB + "capa-copa.jpg", bg: MB + "online.jpg", pos: "74% 50%", cor: "244,114,182" }
    ];
    var MAIS = [
      { ic: "🥅", nome: "Pênaltis 3D", rota: "penaltis3d" }, { ic: "🏋️", nome: "Modo Livre 3D", rota: "livre3d" },
      { icone: "wifi", nome: "Online 3D", rota: "online3d" },   // ícone direto (Lucide), sem emoji
      { icone: "gavel", nome: "Leilão", rota: "leilao" },       // Modo Leilão (js/leilao-tela.js)
      { ic: "💎", nome: "Dream Team", rota: "dream" }, { ic: "🎲", nome: "Draft", rota: "draft" },
      { ic: "🪙", nome: "Arena", rota: "arena" },      { ic: "🏟️", nome: "Grupo", rota: "groupcomp" },
      { ic: "✏️", nome: "Editor", rota: "editor" },    { ic: "💾", nome: "Carreiras", rota: "saves" },
      { ic: "🎖️", nome: "Info", rota: "competicoes" }, { ic: "⚙️", nome: "Config", rota: "settings" },
      { ic: "👤", nome: "Perfil", rota: "profile" }
    ];
    function entrar(rota) { return function () { if (TM.license && TM.license.enter) TM.license.enter(rota); else go(rota); }; }

    // ---- topo ----
    var prof = (TM.account && TM.account.profile) ? TM.account.profile() : null;
    var profBtn = prof
      ? el("button", { class: "vit-prof", title: "Perfil", on: { click: function () { go("profile"); } } }, [
          (TM.account.avatar ? TM.account.avatar(prof, "vit-prof-ava") : el("span", { class: "vit-ic-tx", text: "👤" }))
        ])
      : el("button", { class: "vit-ic", title: "Entrar", text: "👤", on: { click: function () { go("profile"); } } });
    var wInfo = { clubs: 0, leagues: 0 };   // so o que a linha do topo mostra
    try { var W = TM.data.world(); wInfo.clubs = (W.clubs || []).length; wInfo.leagues = (W.leagues || []).length; } catch (e) {}
    screen.appendChild(el("div", { class: "vit-topo" }, [
      el("div", { class: "vit-marca" }, [
        el("img", { class: "vit-logo", src: (global.TM_LOGO || "assets/logo.png"), alt: "Total Match" }),
        el("div", { class: "vit-marca-tx" }, [
          el("div", { class: "vit-nome", text: "TOTAL MATCH" }),
          el("div", { class: "vit-sub", text: versaoAtual() })
        ])
      ]),
      el("div", { class: "vit-acoes" }, [
        (TM.coins ? TM.coins.badge("vit-coins") : el("span")),
        (TM.coins && TM.coins.msgBadge ? TM.coins.msgBadge("vit-msgs") : el("span")),
        adminBtn(),
        profBtn
      ])
    ]));

    // ---- retomar a carreira ----
    if (hasCoachSave) {
      screen.appendChild(el("button", { class: "vit-retomar", on: { click: function () { go("coach-hub"); } } }, [
        el("span", { class: "vit-ret-ic", text: "▶" }),
        el("span", { class: "vit-ret-tx" }, [
          el("span", { class: "vit-ret-t", text: "Continuar carreira" }),
          el("span", { class: "vit-ret-s", text: saveName || "de onde você parou" })
        ]),
        el("span", { class: "vit-ret-ar", text: "›" })
      ]));
    }

    // ---- vitrine ----
    // As cartas sao criadas UMA vez e so mudam de transform. Antes a tela era
    // apagada e redesenhada a cada troca, e por isso a transition do CSS nunca
    // disparava: a carta pulava de uma posicao para a outra sem animacao.
    var i = 0, N = MODOS.length;
    var palco = el("div", { class: "vit-palco" });
    var trilho = el("div", { class: "vit-trilho" });
    palco.appendChild(trilho);
    var legenda = el("div", { class: "vit-legenda" });
    screen.appendChild(palco);
    screen.appendChild(legenda);

    var menosMovimento = false;
    try { menosMovimento = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}

    var cartas = MODOS.map(function (m, k) {
      var foto = el("span", { class: "vit-foto", style: m.capa
        ? "background-image:url('" + m.capa + "');background-position:center"
        : "background-image:url('" + m.bg + "');background-position:" + m.pos });
      var c = el("button", { class: "vit-carta" + (m.capa ? " com-capa" : ""), type: "button", "aria-label": m.cat + ": " + m.nome,
        on: { click: function () { toca(k); } } }, [
        foto,
        el("span", { class: "vit-veu", style: "background:linear-gradient(to top, rgba(0,0,0,.93) 2%, rgba(" + m.cor + ",.2) 58%, rgba(0,0,0,.5) 100%)" }),
        el("span", { class: "vit-sombra" }),
        el("span", { class: "vit-faixa" }, [
          el("span", { class: "vit-f-cat", text: m.cat, style: "color:rgb(" + m.cor + ")" }),
          el("span", { class: "vit-f-nome", text: m.nome })
        ])
      ]);
      c._faixa = c.lastChild;
      c._sombra = c.lastChild.previousSibling;
      if (m.capa) {
        // se a capa falhar (arquivo fora do ar, cache velho), devolve o nome escrito
        var teste = new Image();
        teste.onerror = function () {
          c.classList.remove("com-capa");
          foto.style.backgroundImage = "url('" + m.bg + "')";
          foto.style.backgroundPosition = m.pos;
        };
        teste.src = m.capa;
      }
      trilho.appendChild(c);
      return c;
    });

    // ---- legenda (tambem persistente, senao os pontinhos nao animam) ----
    var tag = el("div", { class: "vit-tag" });
    var cta = el("button", { class: "vit-cta", type: "button", text: "ENTRAR",
      on: { click: function () { entrar(MODOS[i].rota)(); } } });
    var pontos = MODOS.map(function (m, k) {
      return el("button", { class: "vit-ponto", type: "button", title: m.nome,
        "aria-label": "Ir para " + m.nome,
        on: { click: function () { vaiPara(k); } } });
    });
    // quem usa leitor de tela nao ve a carta mudar: o nome do modo e anunciado aqui
    var aviso = el("div", { class: "vit-aviso", "aria-live": "polite", "aria-atomic": "true" });
    legenda.appendChild(tag);
    legenda.appendChild(cta);
    legenda.appendChild(el("div", { class: "vit-pontos" }, pontos));
    legenda.appendChild(aviso);
    palco.setAttribute("role", "group");
    palco.setAttribute("aria-roledescription", "carrossel de modos de jogo");

    // ---- geometria ----
    // distancia circular de k ate a referencia, no intervalo [-N/2, +N/2]
    function dist(k, ref) {
      var d = ((k - ref) % N + N) % N;
      return d > N / 2 ? d - N : d;
    }
    // o passo do arraste (px por carta) fica guardado: ler offsetWidth a cada
    // quadro obriga o navegador a recalcular o layout toda hora. É a distância
    // REAL na tela entre a carta do meio e a vizinha (medida depois de posicionar).
    var passo = 111;
    function medePasso() {
      var c0 = null, c1 = null;
      for (var k = 0; k < N; k++) {
        if (cartas[k]._d === 0) c0 = cartas[k];
        else if (cartas[k]._d === 1) c1 = cartas[k];
      }
      if (c0 && c1) {
        var r0 = c0.getBoundingClientRect(), r1 = c1.getBoundingClientRect();
        var med = (r1.left + r1.width / 2) - (r0.left + r0.width / 2);
        if (med > 40) { passo = med; return; }
      }
      passo = Math.max(60, desloc || 120);
    }
    function aoRedimensionar() {
      // a tela e remontada a cada visita ao menu: quando a antiga sai do
      // documento, o ouvinte dela se desliga sozinho (senao vaza)
      if (!trilho.isConnected) {
        global.removeEventListener("resize", aoRedimensionar);
        global.removeEventListener("orientationchange", aoRedimensionar);
        return;
      }
      geo(); posiciona(0, false); medePasso();
    }
    global.addEventListener("resize", aoRedimensionar);
    global.addEventListener("orientationchange", aoRedimensionar);

    /* ---- geometria SEM sobreposição (pedido do dono: "nada sobre nada") ----
       No celular: a carta do meio inteira e as vizinhas menores, sempre com um vão
       entre elas. A posição é contínua em d e o vão continua o mesmo no meio do
       arraste: do centro à vizinha anda W/2 + VAO + lado/2; da vizinha à próxima
       anda lado + VAO (a conta fecha e as bordas nunca se encostam).
       No PC/tablet (>= 760 px) não há carrossel: as 7 cartas ficam lado a lado
       numa grade (classe .grade) e o transform é limpo. */
    var ESC_LADO = 0.48, VAO = 10, W = 180, desloc = 0, desloc2 = 0, grade = false;
    function ehGrade() { try { return !!(global.matchMedia && global.matchMedia("(min-width: 760px)").matches); } catch (e) { return false; } }
    function geo() {
      grade = ehGrade();
      palco.classList.toggle("grade", grade);
      if (grade) { palco.style.removeProperty("--vit-w"); return; }
      // a carta encolhe até caber: meio + 2 vizinhas + 2 vãos + margem nas bordas
      var larg = palco.clientWidth || (global.innerWidth || 390);
      W = Math.max(96, Math.min(180, Math.floor((larg - 16 - 2 * VAO) / (1 + 2 * ESC_LADO))));
      // celular deitado: a carta também não pode passar da metade da altura (o ENTRAR tem que aparecer)
      W = Math.min(W, Math.max(96, Math.floor((global.innerHeight || 800) * 0.5 * 9 / 16)));
      palco.style.setProperty("--vit-w", W + "px");
      var lado = W * ESC_LADO;
      desloc = W / 2 + VAO + lado / 2;
      desloc2 = lado + VAO;
    }
    // aplica a posicao de UMA carta a partir do deslocamento continuo d
    function poe(c, d) {
      var ad = Math.abs(d), lim = Math.min(ad, 1), sinal = d < 0 ? -1 : 1;
      if (grade) {
        if (c._grade !== true) {
          c._grade = true; c.style.transform = ""; c.style.opacity = ""; c.style.zIndex = ""; c._z = null;
          c.style.pointerEvents = ""; c._toca = true; c._sombra.style.opacity = "0"; c._faixa.style.opacity = "1";
          c.setAttribute("aria-hidden", "false"); c.tabIndex = 0; c._oculto = false;
        }
        var sel = c === cartas[i];
        if (sel !== c._centro) { c._centro = sel; c.classList.toggle("centro", sel); }
        return;
      }
      c._grade = false;
      var x = sinal * (lim * desloc + Math.max(0, ad - 1) * desloc2);
      var esc = 1 - (1 - ESC_LADO) * lim;
      // além da vizinha a carta já está saindo da tela: some rápido
      var op = ad <= 1 ? 1 : Math.max(0, 1 - (ad - 1) / 0.45);
      c.style.transform = "translateX(" + x.toFixed(1) + "px) scale(" + esc.toFixed(3) + ")";
      c.style.opacity = op.toFixed(3);
      var z = 20 - Math.round(lim);
      if (z !== c._z) { c._z = z; c.style.zIndex = String(z); }
      // alternar visibility custa repintura; opacidade 0 + sem toque ja basta
      var toca_ = op > 0.02;
      if (toca_ !== c._toca) { c._toca = toca_; c.style.pointerEvents = toca_ ? "" : "none"; }
      // escurecer as laterais por opacidade (roda no compositor; filter nao roda)
      c._sombra.style.opacity = (lim * 0.38).toFixed(3);
      c._faixa.style.opacity = Math.max(0, Math.min(1, (1.3 - ad) / 0.3)).toFixed(3);
      var centro = ad < 0.5;
      if (centro !== c._centro) { c._centro = centro; c.classList.toggle("centro", centro); }
      var oculto = ad > 1.5;
      if (oculto !== c._oculto) {
        c._oculto = oculto;
        c.setAttribute("aria-hidden", oculto ? "true" : "false");
        c.tabIndex = oculto ? -1 : 0;
        // se o foco estava nesta carta e ela saiu de cena, traz o foco de volta
        if (oculto && global.document.activeElement === c) {
          try { cartas[i].focus({ preventScroll: true }); } catch (e) {}
        }
      }
    }

    // desvio em cartas: 0 = encaixado, 0,5 = meio caminho para a carta da esquerda
    function posiciona(desvio, anima) {
      var base = Math.round(desvio), resto = desvio - base;
      var ref = ((i - base) % N + N) % N;
      var pulou = null;
      for (var k = 0; k < N; k++) {
        var c = cartas[k], d = dist(k, ref) + resto;
        // quem deu a volta na lista vai de uma ponta a outra do anel. Se isso
        // animar, a carta atravessa a tela inteira na frente de tudo. A classe
        // .pula desliga a transition ANTES de o estilo novo ser calculado, entao
        // ela so reaparece do outro lado. (Dois requestAnimationFrame para tirar:
        // o primeiro ainda roda antes do navegador calcular o estilo.)
        if (anima && c._d != null && Math.abs(d - c._d) > N / 2) {
          c.classList.add("pula");
          (pulou || (pulou = [])).push(c);
        }
        poe(c, d);
        c._d = d;
      }
      if (pulou) {
        var lista = pulou;
        global.requestAnimationFrame(function () {
          global.requestAnimationFrame(function () {
            for (var j = 0; j < lista.length; j++) lista[j].classList.remove("pula");
          });
        });
      }
    }

    // ---- ritmo da animacao ----
    // A duracao vai numa custom property do trilho e desce por heranca para as
    // 7 cartas (e para as sombras e faixas): uma escrita no lugar de 21. Tem que
    // ser escrita ANTES do transform — a duracao e lida quando a transicao comeca.
    var CURVA_SOLTA = "cubic-bezier(.05,.7,.1,1)";   // chega desacelerando (M3 emphasized decelerate)
    var CURVA_TOQUE = "cubic-bezier(.2,0,0,1)";      // sai e chega (M3 standard)
    function ritmo(ms, curva) {
      trilho.style.setProperty("--vit-dur", ms + "ms");
      trilho.style.setProperty("--vit-curva", curva || CURVA_SOLTA);
    }
    // quanto falta percorrer manda na duracao: encaixe curto e rapido, viagem
    // longa e mais demorada. Peteleco forte encurta — mas so se for para o lado
    // em que a carta ja esta indo.
    function duracaoEncaixe(falta, vel, salto) {
      var ms = 220 + 200 * Math.min(1, Math.abs(falta) * 2);
      if (salto && vel && (vel > 0) === (salto > 0) && Math.abs(vel) > LIMITE_FLICK) {
        ms -= 110 * Math.min(1, Math.abs(vel));
      }
      return Math.round(Math.max(200, Math.min(520, ms)));
    }

    // ---- legenda / botao / pontinhos ----
    function pintaLegenda() {
      var m = MODOS[i];
      tag.textContent = m.tag;
      cta.setAttribute("aria-label", "Entrar em " + m.nome);
      for (var k = 0; k < N; k++) {
        pontos[k].classList.toggle("on", k === i);
        pontos[k].setAttribute("aria-current", k === i ? "true" : "false");
      }
      aviso.textContent = m.nome + ", " + (i + 1) + " de " + N;
      if (!menosMovimento) {   // reinicia a animacao de entrada do texto
        tag.classList.remove("troca"); void tag.offsetWidth; tag.classList.add("troca");
      }
    }

    function vaiPara(k, semAnimar) {
      k = ((k % N) + N) % N;
      if (k === i) return;
      var passos = Math.abs(dist(k, i));
      ritmo(passos >= 2 ? 500 : 400, CURVA_TOQUE);
      i = k;
      posiciona(0, !semAnimar && !menosMovimento);
      pintaLegenda();
    }
    function anda(p) { vaiPara(i + p); }
    function toca(k) {
      if (k === i) entrar(MODOS[k].rota)();
      else if (grade) { i = k; posiciona(0, false); pintaLegenda(); }
      else vaiPara(i + dist(k, i));
    }

    geo();
    posiciona(0, false);   // precisa estar posicionado para medir o passo real
    medePasso();
    pintaLegenda();
    // a largura do palco só existe depois que a tela entra no documento
    global.requestAnimationFrame(function () { if (trilho.isConnected) { geo(); posiciona(0, false); medePasso(); } });

    // ---- arrastar com o dedo ----
    // A carta acompanha o dedo (1:1). Ao soltar: encaixa na mais proxima, e um
    // peteleco curto e rapido ja troca de carta mesmo sem percorrer meia carta.
    var LIMITE_EIXO = 6;      // px ate decidir se o gesto e horizontal ou vertical
    var LIMITE_FLICK = 0.22;  // px/ms: acima disso, troca mesmo com arraste curto
    var MIN_FLICK_PX = 10;    // abaixo disso e toque tremido, nao peteleco
    var JANELA_VEL = 170;     // ms: so o fim do gesto conta para a velocidade
    var MAX_ARRASTO = 2;      // nao deixa arrastar mais do que duas cartas de uma vez
    var pid = null, pidLargado = null, xIni = 0, yIni = 0, xUlt = 0;
    var vxIni = 0, vtIni = 0, tUltMove = 0;
    var arrastando = false, decidiu = false, bloqueiaClique = false, pedido = 0, xAtual = 0, travaTempo = 0;

    // Velocidade medida so nos ultimos 170ms do gesto. O detalhe que importa:
    // se o dedo PAROU antes de levantar, a velocidade zera — senao fica guardada
    // e o carrossel dispara um peteleco fantasma ao soltar.
    function velocidade(t) {
      var dt = t - vtIni;
      if (dt <= 0 || t - tUltMove > JANELA_VEL) return 0;
      return (xUlt - vxIni) / dt;
    }

    function limpa() {
      if (pid !== null) { try { palco.releasePointerCapture(pid); } catch (e) {} }
      pid = null; arrastando = false; decidiu = false;
      trilho.classList.remove("arrastando");
      if (pedido) { cancelAnimationFrame(pedido); pedido = 0; }
    }

    function quadro() {
      pedido = 0;
      if (!arrastando) return;
      var f = (xAtual - xIni) / passo;
      posiciona(Math.max(-MAX_ARRASTO, Math.min(MAX_ARRASTO, f)), false);
    }

    palco.addEventListener("pointerdown", function (e) {
      if (grade || pid !== null || e.button > 0 || e.isPrimary === false) return;
      pid = e.pointerId;
      xIni = xUlt = xAtual = vxIni = e.clientX; yIni = e.clientY;
      vtIni = tUltMove = e.timeStamp;
      arrastando = false; decidiu = false; bloqueiaClique = false;
    });

    palco.addEventListener("pointermove", function (e) {
      if (e.pointerId !== pid) return;
      var dx = e.clientX - xIni, dy = e.clientY - yIni;
      if (!decidiu) {
        if (Math.abs(dx) < LIMITE_EIXO && Math.abs(dy) < LIMITE_EIXO) return;
        decidiu = true;
        // gesto mais vertical do que horizontal: deixa a pagina rolar.
        // O dedo fica marcado ate levantar: zerar pid aqui deixava um segundo
        // dedo (pinca de zoom, por exemplo) virar arraste no meio da rolagem.
        if (Math.abs(dx) <= Math.abs(dy)) { pidLargado = pid; pid = null; return; }
        arrastando = true;
        trilho.classList.add("arrastando");
        try { palco.setPointerCapture(pid); } catch (err) {}
      }
      if (!arrastando) return;
      if (e.timeStamp - vtIni > JANELA_VEL) { vxIni = xUlt; vtIni = tUltMove; }
      xUlt = xAtual = e.clientX; tUltMove = e.timeStamp;
      if (!pedido) pedido = requestAnimationFrame(quadro);   // no maximo um calculo por quadro
    }, { passive: true });

    function solta(e) {
      if (e.pointerId !== pid) return;
      if (!arrastando) { limpa(); return; }
      var dx = e.clientX - xIni;
      var f = Math.max(-MAX_ARRASTO, Math.min(MAX_ARRASTO, dx / passo));
      var salto = Math.round(f);
      var vel = velocidade(e.timeStamp);
      // peteleco: andou pouco mas rapido
      if (salto === 0 && Math.abs(vel) >= LIMITE_FLICK && Math.abs(dx) >= MIN_FLICK_PX) salto = vel > 0 ? 1 : -1;
      if (Math.abs(dx) > 8) {
        bloqueiaClique = true;
        if (travaTempo) clearTimeout(travaTempo);
        travaTempo = setTimeout(function () { bloqueiaClique = false; travaTempo = 0; }, 400);
      }
      limpa();
      ritmo(duracaoEncaixe(f - salto, vel, salto), CURVA_SOLTA);
      // arrastar para a direita traz a carta da esquerda para o meio
      i = ((i - salto) % N + N) % N;
      posiciona(0, !menosMovimento);
      if (salto) pintaLegenda();
    }
    // o clique que o navegador dispara logo depois de um arraste nao pode virar
    // "entrei no modo". Engole na captura e ja libera a trava.
    palco.addEventListener("click", function (e) {
      if (!bloqueiaClique) return;
      bloqueiaClique = false;
      if (travaTempo) { clearTimeout(travaTempo); travaTempo = 0; }
      e.stopPropagation(); e.preventDefault();
    }, true);

    function largou(e) { if (e.pointerId === pidLargado) pidLargado = null; }
    palco.addEventListener("pointerup", function (e) { largou(e); solta(e); });
    palco.addEventListener("pointercancel", function (e) {
      largou(e);
      if (e.pointerId !== pid) return;
      limpa();
      ritmo(320);
      posiciona(0, !menosMovimento);
    });

    // teclado: setas andam no carrossel
    palco.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { anda(1); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { anda(-1); e.preventDefault(); }
    });
    // ---- mais modos ----
    screen.appendChild(el("div", { class: "vit-mais-h", text: "Mais modos" }));
    screen.appendChild(el("div", { class: "vit-mais" }, MAIS.map(function (x) {
      return el("button", { class: "vit-mais-b", on: { click: entrar(x.rota) } }, [
        x.icone ? el("span", { class: "vit-mais-ic" }, [TM.ic(x.icone)]) : el("span", { class: "vit-mais-ic", text: x.ic }), el("span", { text: x.nome })
      ]);
    })));
    // rodape: o tamanho do mundo do jogo e a versao (para conferir se o aparelho atualizou)
    screen.appendChild(el("div", { class: "vit-rodape" }, [
      el("span", { class: "vit-rod-marca", text: "TOTAL MATCH" }),
      el("span", { text: wInfo.leagues + " ligas · " + wInfo.clubs + " clubes · " + versaoAtual() })
    ]));
  });

  register("modes-min-unused", function (screen) {
    screen.id = "screen-modes";
    screen.classList.add("modes-min");
    // fundo escuro com textura de estádio (bem sutil, só ambientação)
    screen.appendChild(el("div", { class: "m2-bg", "aria-hidden": "true" }));
    screen.appendChild(el("div", { class: "m2-vignette", "aria-hidden": "true" }));

    var inner = el("div", { class: "m2-inner" });
    screen.appendChild(inner);

    inner.appendChild(el("img", { class: "m2-logo", src: (global.TM_LOGO || "assets/logo.png"), alt: "Total Match" }));

    var MODES = [
      { ic: "🎯", name: "Carreira", sub: "Master League — treinador e gestor do clube", route: "coach" },
      { ic: "⚡", name: "Partida Rápida", sub: "Um jogo avulso, na hora", route: "quick" },
      { ic: "🏆", name: "Competições", sub: "Ligas, copas e seleções", route: "compmode" },
      { ic: "🌐", name: "Online", sub: "Jogue com amigos", route: "online" }
    ];
    var list = el("div", { class: "m2-modes" });
    MODES.forEach(function (m) {
      list.appendChild(el("button", { class: "m2-btn", on: { click: function () { go(m.route); } } }, [
        el("span", { class: "m2-ic", text: m.ic }),
        el("span", { class: "m2-txt" }, [ el("span", { class: "m2-name", text: m.name }), el("span", { class: "m2-sub", text: m.sub }) ]),
        el("span", { class: "m2-arrow", text: "▶" })
      ]));
    });
    inner.appendChild(list);

    // links secundários (tudo acessível, sem poluir)
    var SEC = [
      { name: "Minhas Carreiras", route: "saves" }, { name: "Dream Team", route: "dream" },
      { name: "Draft", route: "draft" }, { name: "Grupo", route: "groupcomp" },
      { name: "Informações", route: "competicoes" }, { name: "Editor", route: "editor" },
      { name: "Configurações", route: "settings" }, { name: "Perfil", route: "profile" }
    ];
    var sec = el("div", { class: "m2-secondary" });
    SEC.forEach(function (s, i) {
      if (i) sec.appendChild(el("span", { class: "m2-dot", text: "·" }));
      sec.appendChild(el("button", { class: "m2-link", text: s.name, on: { click: function () { go(s.route); } } }));
    });
    inner.appendChild(sec);

    screen.appendChild(el("div", { class: "m2-footer", text: "TOTAL MATCH • v1.0" }));
  });

  register("modes-rich-unused", function (screen) {
    screen.id = "screen-modes";
    screen.appendChild(el("div", { class: "pitch-lines", "aria-hidden": "true" }));
    screen.appendChild(el("div", { class: "modes-glow", "aria-hidden": "true" }));

    var hasCoachSave = false; try { hasCoachSave = !!TM.storage.coachCareer(); } catch (e) {}
    var carItems = [];
    if (hasCoachSave) carItems.push({ icon: "▶️", name: "Continuar carreira", desc: "Retome de onde você parou", route: "coach-hub", big: true });
    carItems.push({ icon: "🎯", name: "Carreira de Treinador", desc: "Comande o clube, a gestão (patrocínios, SAF, estádio, CT) e a seleção — Master League", route: "coach", big: !hasCoachSave });
    carItems.push({ icon: "🌟", name: "Rumo ao Estrelato", desc: "Carreira de jogador: a semana é o jogo, e o técnico tem uma opinião sua que sobe e desce", route: "rae" });
    carItems.push({ icon: "💾", name: "Minhas carreiras", desc: "Continue outros saves", route: "saves" });
    var CATS = [
      { key: "car", tab: "Carreiras", ic: "⭐", items: carItems },
      { key: "play", tab: "Jogar", ic: "⚡", items: [
        { icon: "⚡", name: "Partida Rápida", desc: "Um jogo avulso, na hora", route: "quick" },
        { icon: "🏆", name: "Competição", desc: "Ligas, copas e seleções", route: "compmode" },
        { icon: "💎", name: "Dream Team", desc: "Monte seu time dos sonhos", route: "dream" },
        { icon: "🎲", name: "Draft", desc: "Sorteie e escale", route: "draft" }
      ] },
      { key: "net", tab: "Online", ic: "🌐", items: [
        { icon: "🌐", name: "Online", desc: "Jogue com amigos", route: "online" },
        { icon: "🏟️", name: "Grupo", desc: "Torneio entre amigos", route: "groupcomp" }
      ] },
      { key: "more", tab: "Mais", ic: "⋯", items: [
        { icon: "🎖️", name: "Informações", desc: "Competições e times", route: "competicoes" },
        { icon: "✏️", name: "Editor", desc: "Edite, crie e transfira jogadores", route: "editor" },
        { icon: "💾", name: "Minhas Carreiras", desc: "Continue de onde parou", route: "saves" },
        { icon: "⚙️", name: "Configurações", desc: "Ajuste o jogo", route: "settings" },
        { icon: "👤", name: "Perfil", desc: "Conta e sincronização", route: "profile" }
      ] }
    ];
    // destaques do carrossel (topo)
    var SB = "assets/estadios/";
    var FEATURED = [
      { icon: "🎯", name: "Master League", tag: "Do banco de reservas ao topo do mundo", route: "coach", acc: "car", bg: SB + "st-270085.jpg" },
      { icon: "🌟", name: "Rumo ao Estrelato", tag: "A semana é o jogo. Brigue pela vaga.", route: "rae", acc: "car", bg: SB + "st-30651230.jpg" },
      { icon: "🌍", name: "Carreira de Jogador", tag: "Viva a vida de um craque", route: "player", acc: "car", bg: SB + "st-10287243.jpg" },
      { icon: "⚡", name: "Partida Rápida", tag: "Escolha dois times e jogue agora", route: "quick", acc: "play", bg: SB + "st-17779076.jpg" },
      { icon: "🌐", name: "Jogue Online", tag: "Desafie amigos em tempo real", route: "online", acc: "net", bg: SB + "st-399187.jpg" }
    ];

    // ---- header ----
    var prof = (TM.account && TM.account.profile) ? TM.account.profile() : null;
    var right = prof
      ? el("button", { class: "modes-prof", on: { click: function () { go("profile"); } } }, [
          (TM.account.avatar ? TM.account.avatar(prof, "modes-prof-ava") : el("span")),
          el("span", { class: "modes-prof-name", text: prof.name })
        ])
      : el("button", { class: "modes-prof ghost", on: { click: function () { go("profile"); } } }, [ el("span", { text: "Entrar" }) ]);
    var gearBtn = el("button", { class: "modes-gear", title: "Configurações", on: { click: function () { go("settings"); } } }, [ el("span", { text: "⚙️" }) ]);
    screen.appendChild(el("header", { class: "modes-head" }, [
      el("img", { class: "modes-logo", src: (global.TM_LOGO || "assets/logo.png"), alt: "Total Match" }),
      el("div", { class: "modes-head-sp" }),
      gearBtn,
      right
    ]));

    var wrap = el("div", { class: "modes-wrap" });
    screen.appendChild(wrap);

    // ---- carrossel de destaque (interativo: dots + auto-rotate + swipe) ----
    var hero = el("button", { class: "hero-card" });
    var dotsWrap = el("div", { class: "hero-dots" });
    var hIdx = 0, hTimer = null;
    function renderHero(i) {
      hIdx = (i + FEATURED.length) % FEATURED.length;
      var f = FEATURED[hIdx];
      hero.className = "hero-card cinema acc-" + f.acc;
      hero.innerHTML = "";
      var bg = el("span", { class: "hero-bg" }); if (f.bg) bg.style.backgroundImage = "url('" + f.bg + "')";
      hero.appendChild(bg);
      hero.appendChild(el("span", { class: "hero-shade" }));
      hero.appendChild(el("div", { class: "hero-body" }, [
        el("span", { class: "hero-eyebrow" }, [ el("span", { class: "he-ic", text: f.icon }), el("span", { text: "EM DESTAQUE" }) ]),
        el("span", { class: "hero-name", text: f.name }),
        el("span", { class: "hero-tag", text: f.tag }),
        el("span", { class: "hero-cta", text: "JOGAR ▶" })
      ]));
      hero.onclick = function () { go(f.route); };
      dotsWrap.querySelectorAll(".hero-dot").forEach(function (d, di) { d.classList.toggle("on", di === hIdx); });
    }
    FEATURED.forEach(function (f, di) {
      dotsWrap.appendChild(el("button", { class: "hero-dot", on: { click: function () { renderHero(di); restartHero(); } } }));
    });
    function restartHero() { if (hTimer) clearInterval(hTimer); hTimer = setInterval(function () {
      if (!screen.isConnected) { clearInterval(hTimer); return; } renderHero(hIdx + 1);
    }, 4200); }
    // swipe no hero
    var sx = 0;
    hero.addEventListener("pointerdown", function (e) { sx = e.clientX; });
    hero.addEventListener("pointerup", function (e) { var dx = e.clientX - sx; if (Math.abs(dx) > 45) { renderHero(hIdx + (dx < 0 ? 1 : -1)); restartHero(); } });
    wrap.appendChild(hero);
    wrap.appendChild(dotsWrap);
    renderHero(0); restartHero();

    // ---- abas de categoria (sincronizadas com o pager) ----
    var tabsEl = el("div", { class: "cat-tabs" });
    CATS.forEach(function (c, ci) {
      tabsEl.appendChild(el("button", { class: "cat-tab acc-" + c.key, on: { click: function () { goCat(ci); } } }, [
        el("span", { class: "ct-ic", text: c.ic }), el("span", { class: "ct-lbl", text: c.tab })
      ]));
    });
    wrap.appendChild(tabsEl);

    // ---- pager deslizável: arrasta pros lados para trocar de categoria ----
    var pager = el("div", { class: "cat-pager" });
    var track = el("div", { class: "cat-track" });
    pager.appendChild(track);
    CATS.forEach(function (c) {
      var grid = el("div", { class: "cat-grid" });
      c.items.forEach(function (m, mi) {
        var card = el("button", { class: "mode-tile" + (m.big ? " big" : ""), style: "animation-delay:" + (mi * 55) + "ms", on: { click: function () {
          if (justDragged) return; go(m.route);
        } } }, [
          el("span", { class: "mt-orb", text: m.icon }),
          el("span", { class: "mt-info" }, [
            el("span", { class: "mt-name", text: m.name }),
            el("span", { class: "mt-desc", text: m.desc })
          ]),
          el("span", { class: "mt-go", text: "›" })
        ]);
        attachRipple(card);
        grid.appendChild(card);
      });
      track.appendChild(el("div", { class: "cat-page acc-" + c.key }, [ grid ]));
    });
    wrap.appendChild(pager);

    var curCat = 0, justDragged = false;
    function goCat(ci, noAnim) {
      curCat = Math.max(0, Math.min(CATS.length - 1, ci));
      track.style.transition = noAnim ? "none" : "transform .42s cubic-bezier(.22,.61,.36,1)";
      track.style.transform = "translateX(" + (-curCat * 100) + "%)";
      tabsEl.querySelectorAll(".cat-tab").forEach(function (t, ti) { t.classList.toggle("on", ti === curCat); });
      var at = tabsEl.querySelectorAll(".cat-tab")[curCat];
      if (at && at.scrollIntoView) { try { at.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); } catch (e) {} }
      var page = track.children[curCat];
      if (page) { page.classList.remove("in"); void page.offsetWidth; page.classList.add("in"); }
    }

    // gesto de arrastar (pointer). IMPORTANTE: só captura o ponteiro DEPOIS que
    // o arrasto começa — senão um clique simples num tile é "roubado" pelo pager
    // e o botão não abre (bug que travava tudo no PC/mobile).
    var dsx = 0, dsy = 0, dragging = false, moved = false, captured = false, pw = 0, pid = null;
    pager.addEventListener("pointerdown", function (e) {
      dsx = e.clientX; dsy = e.clientY; dragging = true; moved = false; captured = false; pid = e.pointerId; pw = pager.clientWidth || 1;
    });
    pager.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - dsx, dy = e.clientY - dsy;
      if (!moved && Math.abs(dx) < 8) return;                 // ainda pode ser um clique
      if (!moved && Math.abs(dx) < Math.abs(dy)) { dragging = false; return; } // scroll vertical
      moved = true;
      if (!captured) { captured = true; track.style.transition = "none"; try { pager.setPointerCapture(pid); } catch (er) {} }
      var edge = (curCat === 0 && dx > 0) || (curCat === CATS.length - 1 && dx < 0);
      var eff = edge ? dx * 0.35 : dx;
      track.style.transform = "translateX(" + (-curCat * pw + eff) + "px)";
    });
    function endDrag(e) {
      if (!dragging) return; dragging = false;
      if (!moved) return;                                     // clique puro: deixa o tile abrir
      var dx = (e.clientX || dsx) - dsx;
      if (Math.abs(dx) > pw * 0.16) goCat(curCat + (dx < 0 ? 1 : -1)); else goCat(curCat);
      justDragged = true; setTimeout(function () { justDragged = false; }, 80);
    }
    pager.addEventListener("pointerup", endDrag);
    pager.addEventListener("pointercancel", endDrag);
    goCat(0, true);

    // ---- ticker de curiosidades (rodapé slim) ----
    var ticker = el("div", { class: "modes-ticker" }, [ el("span", { class: "mt-eye", text: "VOCÊ SABIA?" }), el("span", { class: "mt-txt" }) ]);
    var mtTxt = ticker.querySelector(".mt-txt");
    var idx = 0;
    function showFact(i) { var f = FACTS[i]; ticker.classList.remove("fade"); void ticker.offsetWidth; ticker.classList.add("fade"); mtTxt.textContent = f.t + " — " + f.d; }
    showFact(0);
    var timer = setInterval(function () { if (!screen.isConnected) { clearInterval(timer); return; } idx = (idx + 1) % FACTS.length; showFact(idx); }, 5000);
    wrap.appendChild(ticker);
  });

  /* ---------- Galeria de Competições (espaço para os logos) ---------- */
  register("competicoes", function (screen) {
    screen.appendChild(topbar("🎖️ Informações", function () { go("modes"); }));
    screen.appendChild(el("p", { class: "intro-text", style: "text-align:center", text: "Todas as competições do jogo. Clique numa competição e depois num time para ver o elenco." }));
    var groups = [
      ["liga", "🏟️ Ligas Nacionais"],
      ["copa", "🏆 Copas Nacionais"],
      ["continental", "🌍 Continentais de Clubes"],
      ["mundial", "🌎 Mundiais de Clubes"],
      ["selecao", "🏳️ Copas de Seleções"]
    ];
    var comps = TM.data.competitions();
    groups.forEach(function (g) {
      var list = comps.filter(function (c) { return c.type === g[0]; });
      if (!list.length) return;
      screen.appendChild(el("h3", { class: "block-title comp-group", text: g[1] }));
      var grid = el("div", { class: "comp-grid" });
      list.forEach(function (c) {
        grid.appendChild(el("div", { class: "comp-card", on: { click: function () { go("competicao-times", { id: c.id }); } } }, [
          TM.img.compImg(c, "comp-logo"),
          el("div", { class: "comp-name", text: c.name })
        ]));
      });
      screen.appendChild(grid);
    });
  });

  // times que disputam uma competição
  register("competicao-times", function (screen, params) {
    var comp = TM.data.competition(params.id);
    if (!comp) { go("competicoes"); return; }
    screen.appendChild(topbar(comp.name, function () { go("competicoes"); }));
    var body = el("div", { class: "panel-narrow" });
    screen.appendChild(body);
    body.appendChild(el("div", { class: "comp-head", style: "justify-content:center" }, [ TM.img.compImg(comp, "comp-head-logo") ]));
    var info = TM.data.competitionTeams(comp.id);
    if (info.dynamic || (!info.teamIds.length)) {
      body.appendChild(el("p", { class: "intro-text", style: "text-align:center", text: comp.id === "cwc-inter"
        ? "Sem clubes fixos. É disputado no fim da temporada, em jogo único, entre o campeão da Libertadores e o campeão da Champions League — jogável nos modos Carreira."
        : "Nenhum clube nesta competição ainda." }));
      return;
    }
    var teams = info.teamIds.map(function (id) {
      return info.isNation
        ? { id: id, name: TM.data.nation(id).name, img: TM.img.nationImg(TM.data.nation(id), "cp-crest"), rating: null }
        : { id: id, name: TM.data.club(id).name, img: TM.img.clubImg(TM.data.club(id), "cp-crest"), rating: TM.data.clubRating(id) };
    });
    if (!info.isNation) teams.sort(function (a, b) { return b.rating - a.rating; });
    else teams.sort(function (a, b) { return a.name.localeCompare(b.name); });
    body.appendChild(el("p", { class: "intro-text", style: "text-align:center", text: teams.length + (info.isNation ? " seleções" : " clubes") + " nesta competição." }));
    var grid = el("div", { class: "club-grid" });
    teams.forEach(function (t) {
      var kids = [ t.img, el("div", { class: "cp-name", text: t.name }) ];
      if (t.rating != null) kids.push(TM.ui.ovBadge(t.rating));
      grid.appendChild(el("div", { class: "club-pick clickable", on: { click: function () { go("competicao-elenco", { comp: params.id, teamId: t.id, isNation: info.isNation }); } } }, kids));
    });
    body.appendChild(grid);
  });

  // elenco de um time dentro da competição (clube ou seleção)
  register("competicao-elenco", function (screen, params) {
    var isNation = params.isNation;
    var team = isNation ? TM.data.nation(params.teamId) : TM.data.club(params.teamId);
    if (!team) { go("competicao-times", { id: params.comp }); return; }
    screen.appendChild(topbar(team.name, function () { go("competicao-times", { id: params.comp }); }));
    screen.appendChild(el("div", { class: "club-header" }, [
      isNation ? TM.img.nationImg(team, "ch-crest") : TM.img.clubImg(team, "ch-crest"),
      el("div", {}, [ el("div", { class: "ch-name", text: team.name }) ])
    ]));
    if (!isNation) {
      var sb = stadiumBanner(team);
      if (sb) screen.appendChild(el("div", { class: "panel-narrow", style: "padding-top:0" }, [ sb ]));
    }
    var ids = isNation ? (team.players || []) : team.playerIds;
    var players = ids.map(function (id) { return TM.data.player(id); }).filter(Boolean);
    if (!players.length) { screen.appendChild(el("p", { class: "intro-text", style: "text-align:center", text: "Elenco não disponível." })); return; }
    var order = { GK: 0, DF: 1, MF: 2, FW: 3 };
    players.sort(function (a, b) { return (order[a.pos] - order[b.pos]) || (b.overall - a.overall); });
    var list = el("div", { class: "panel-narrow squad-list" });
    var lastPos = null;
    players.forEach(function (p) {
      if (p.pos !== lastPos) { list.appendChild(el("div", { class: "pos-header", text: ({ GK: "Goleiros", DF: "Defensores", MF: "Meio-campistas", FW: "Atacantes" })[p.pos] })); lastPos = p.pos; }
      list.appendChild(playerRow(p, { onClick: function (pl) { showPlayer(pl, { moneySym: "€", moneyMult: 1 }); } }));
    });
    screen.appendChild(list);
  });
})(window);
