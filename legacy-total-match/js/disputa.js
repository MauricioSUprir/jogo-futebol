/* ================= TOTAL MATCH — Disputa de mercado e rivalidade =================
   Quem mais está atrás do jogador. Vale para os DOIS lados:
   · vendendo: vários clubes entram na disputa pelo seu jogador, sobem o lance, observam, desistem ou avisam
     que NÃO entram em leilão (dão um ultimato);
   · comprando: clubes concorrem com você pelo alvo e podem fechar antes se você enrolar.
   Rivalidade: clube rival quase nunca negocia com você, e a torcida odeia reforçar o rival. */
(function (global) {
  "use strict";
  var TM = global.TM;
  var el = TM.ui.el;
  var C = function () { return TM.comp; };

  function R(n) { return Math.round(n * 100) / 100; }
  function mult(c) { return c.money ? c.money.mult : 1; }
  function cur(c, eur) { return R(eur * mult(c)); }
  function money(c, v) { try { return C().fmtMoney(c, v); } catch (e) { return v + "M"; } }
  function rating(id) { try { return TM.data.clubRating(id); } catch (e) { return 70; } }
  function rivalryOn() { try { return TM.storage.settings().rivalry !== false; } catch (e) { return true; } }
  function areRivals(a, b) { try { return rivalryOn() && !!TM.data.areRivals(a, b); } catch (e) { return false; } }
  function isRival(c, id) { return areRivals(c.teamId, id); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function budgetOf(id) { var r = rating(id); return r >= 87 ? 180 : r >= 84 ? 120 : r >= 81 ? 80 : r >= 78 ? 50 : r >= 75 ? 30 : r >= 72 ? 16 : r >= 68 ? 8 : 4; }
  // o "dado" de cada reação da disputa: 0–99, estável pela chave (jogador, clube, rodada, valor). Fica no TM.disp para os
  // testes trocarem (ferramentas/testar-negociacao.mjs); o jogo usa sempre este.
  function dado(chave) { return API.dado(chave); }
  // o menor valor que APARECE na tela acima de v: o dinheiro é arredondado na tela (mil abaixo de € 1M, 0,1M até € 10M,
  // 1M daí para cima), e um lance 4% maior podia aparecer igual ("Ofereço € 12M" e "cobriu a sua proposta: € 12M")
  function acimaNaTela(c, v) {
    var g = v >= 10 ? 1 : v >= 1 ? 0.1 : 0.01;
    var x = R(Math.floor(v / g + 1e-9) * g + g);
    for (var i = 0; i < 40 && money(c, x) === money(c, v); i++) x = R(x + g);
    return x;
  }
  function leagueOf(id) { var cl = TM.data.club(id); return cl ? cl.leagueId : null; }
  // o clube precisa MESMO de alguém nessa posição? Sem necessidade, ninguém
  // entra numa disputa só para atrapalhar.
  var ALVO_SETOR = { GK: 3, DF: 8, MF: 8, FW: 5 };
  function setorDe(p) { var g = p && p.pos; return (g === "GK" || g === "DF" || g === "MF" || g === "FW") ? g : "MF"; }
  function precisaDe(clubId, p) {
    try {
      var g = setorDe(p), elenco = TM.data.clubPlayers(clubId);
      var qtd = 0, melhor = 0;
      elenco.forEach(function (x) { if (setorDe(x) === g) { qtd++; if (x.overall > melhor) melhor = x.overall; } });
      if (qtd < ALVO_SETOR[g]) return true;                 // falta gente no setor
      return (p.overall || 0) > melhor + 1;                 // ou ele é melhor que o que eles têm
    } catch (e) { return false; }
  }

  /* ---------- quem se interessa por um jogador ---------- */
  // Lista estável (mesma semente por jogador+temporada). Rival do dono quase nunca aparece.
  function suitorsFor(c, p, opts) {
    opts = opts || {};
    var ownerId = opts.ownerId || p.clubId || null;
    var exclude = opts.exclude || [];
    var W = TM.data.world(), val = TM.data.marketValue(p), ov = p.overall || 70;
    // FAIXA REALISTA: cada clube contrata jogadores do seu nível. Gigante não se interessa por reserva de time médio.
    var jovemProm = (p.age || 25) <= 21 && (p.potential || ov) >= ov + 6;
    var lo = opts.minRating != null ? opts.minRating : ov - 6;
    var hi = opts.maxRating != null ? opts.maxRating : (jovemProm ? ov + 12 : ov + 6);
    var cands = W.clubs.filter(function (cl) {
      if (cl.id === ownerId || exclude.indexOf(cl.id) >= 0) return false;
      if (opts.excludeMine && cl.id === c.teamId) return false;
      var r = rating(cl.id);
      if (r < lo || r > hi) return false;                 // fora do nível do jogador: não tem interesse real
      if (budgetOf(cl.id) < val * 0.55) return false;     // precisa de caixa plausível
      return true;
    });
    var seed = "suit:" + p.id + ":" + (c.season || 1);
    var out = cands.map(function (cl) {
      var h = hash(seed + cl.id);
      var dist = Math.abs(rating(cl.id) - ov);
      var score = 26 - dist * 4 + (h % 30);                           // quanto mais parecido o nível, mais provável
      if (rating(cl.id) > ov) score += 6;                             // subir de patamar atrai o jogador
      if (leagueOf(cl.id) === leagueOf(ownerId)) score += 8;          // mesma liga se mexe mais
      if (areRivals(cl.id, ownerId)) score -= 70;                     // rival do dono: quase nunca
      if (budgetOf(cl.id) >= val * 2) score += 10;
      return { id: cl.id, name: cl.name, score: score, h: h };
    }).filter(function (x) { return x.score > 14; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, opts.max || 4);
    return out;
  }

  /* ---------- DISPUTA pelo SEU jogador (propostas recebidas) ---------- */
  // off.race = { suitors: [{id,name,bid,stance,ceil,mood}], round }
  function ensureRace(c, n, p) {
    var off = n.offer; if (!off) return null;
    if (off.race && off.race.suitors) return off.race;
    var val = cur(c, TM.data.marketValue(p));
    var list = suitorsFor(c, p, { ownerId: c.teamId, exclude: [off.buyerId], max: 3 });
    var suitors = list.map(function (s, i) {
      var h = s.h;
      var teto = R(val * (1.0 + ((h >>> 3) % 90) / 100));            // teto de cada clube
      var entra = (h % 100) < (i === 0 ? 72 : 48);                   // nem todo interessado entra de fato
      var semLeilao = ((h >>> 7) % 100) < 28;                        // alguns avisam que não entram em leilão
      return { id: s.id, name: s.name, ceil: teto, bid: entra ? R(Math.min(teto, off.fee * (0.9 + ((h >>> 11) % 25) / 100))) : 0,
        stance: entra ? "in" : "watch", noAuction: semLeilao, rival: isRival(c, s.id) };
    });
    off.race = { suitors: suitors, round: 0 };
    return off.race;
  }
  // avança a disputa depois de uma contraproposta sua (ask = valor pedido). As notícias também entram na conversa da
  // proposta (off.history), na ordem: a sua contraproposta, a resposta de quem está na mesa e então a disputa.
  function raceRound(c, n, p, ask) {
    var off = n.offer, race = ensureRace(c, n, p); if (!race) return [];
    race.round++;
    var news = [];
    var mesa = off.fee || 0, quem = (TM.data.club(off.buyerId) || {}).name;
    race.suitors.forEach(function (s) {
      if (s.stance === "out") return;
      var d = dado("rr" + p.id + s.id + race.round + Math.floor(ask * 100));
      if (s.stance === "watch") {
        // observando: pode entrar na disputa se o preço ainda couber
        if (ask <= s.ceil * 0.9 && d < 40) {
          s.stance = "in"; s.bid = R(Math.min(s.ceil, ask * 0.97));
          news.push({ kind: "entrou", s: s, text: s.name + " entrou na disputa por " + p.name + " e ofereceu " + money(c, s.bid) + "." });
        }
        return;
      }
      // oferta final: não sobe nem repete o aviso (antes a "oferta final" subia e voltava a ser anunciada a cada contraproposta)
      if (s.stance === "final") return;
      // na disputa
      if (ask > s.ceil) {
        s.stance = "out";
        news.push({ kind: "saiu", s: s, text: s.name + " desistiu de " + p.name + ": o pedido passou do teto do clube." });
        return;
      }
      if (s.noAuction) {
        s.stance = "final"; s.bid = R(Math.min(s.ceil, Math.max(s.bid, ask * 0.95)));
        news.push({ kind: "ultimato", s: s, text: s.name + " avisou que não entra em leilão: a oferta final é de " + money(c, s.bid) + " por " + p.name + "." });
        return;
      }
      if (d < 62) {
        var novo = R(Math.min(s.ceil, Math.max(s.bid * 1.08, ask * 0.98)));
        // "cobriu" só quando passa da proposta de quem está na mesa; abaixo dela, o clube só subiu a dele
        if (novo > s.bid) {
          s.bid = novo;
          news.push({ kind: "subiu", s: s, text: novo > mesa && quem
            ? s.name + " cobriu a proposta do " + quem + ": " + money(c, s.bid) + " por " + p.name + "."
            : s.name + " subiu a oferta por " + p.name + " para " + money(c, s.bid) + "." });
        }
      } else if (d > 92) {
        s.stance = "out";
        news.push({ kind: "saiu", s: s, text: s.name + " saiu da disputa por " + p.name + "." });
      }
    });
    if (news.length) {
      if (off.history) news.forEach(function (x) { off.history.push({ who: "info", text: x.text, tone: "" }); });
      while (off.history && off.history.length > 30) off.history.shift();
      var t = news.map(function (x) { return x.text; }).join(" ");
      TM.notify.push(c, { icon: "⚔️", title: "Disputa por " + p.name, news: true, text: t });
      try { if (TM.social && TM.social.marketPost) TM.social.marketPost(c, { name: p.name, ov: p.overall, toName: news[0].s.name, fromName: (TM.data.club(c.teamId) || {}).name, free: true, val: 0 }); } catch (e) {}
    }
    return news;
  }
  function bestSuitor(off) {
    if (!off.race) return null;
    var best = null;
    off.race.suitors.forEach(function (s) { if ((s.stance === "in" || s.stance === "final") && s.bid > 0 && (!best || s.bid > best.bid)) best = s; });
    return best;
  }

  /* ---------- CONCORRÊNCIA quando VOCÊ compra ---------- */
  // st.race = { suitors:[...], round, lost }
  function buyRace(c, p, sellClub) {
    var val = cur(c, TM.data.marketValue(p));
    var valEur = TM.data.marketValue(p);
    var list = suitorsFor(c, p, { ownerId: sellClub ? sellClub.id : p.clubId, exclude: [c.teamId], max: 3 });
    var suitors = list.map(function (s, i) {
      var h = s.h;
      // TETO: ninguém paga qualquer coisa. Quem tem caixa de sobra estica mais;
      // clube apertado para logo acima do valor de mercado.
      var folga = budgetOf(s.id) / Math.max(1, valEur / 1000000);
      var teto = R(val * (1.04 + Math.min(0.5, folga * 0.06) + ((h >>> 5) % 22) / 100));
      // QUEM ENTRA: a maioria só observa. Entra de cara quem precisa do setor
      // e tem dinheiro — e mesmo assim não é sempre.
      var precisa = precisaDe(s.id, p);
      var chance = (i === 0 ? 26 : 12) + (precisa ? 18 : 0) + (folga >= 3 ? 8 : 0);
      var ativo = (h % 100) < chance;
      return { id: s.id, name: s.name, ceil: teto, precisa: precisa,
        bid: ativo ? R(Math.min(teto, val * (0.85 + ((h >>> 9) % 30) / 100))) : 0,
        stance: ativo ? "in" : "watch", noAuction: ((h >>> 13) % 100) < 40, rival: isRival(c, s.id) };
    });
    return { suitors: suitors, round: 0, lost: null };
  }
  // reage à sua proposta (myBid); devolve as notícias, na ordem, e, se o alvo foi perdido, race.lost = o clube.
  // Como num leilão: quem já está ACIMA da sua proposta espera (ninguém cobre um lance menor que o próprio); quem está
  // abaixo pode cobrir, até o teto; quem avisou que não entra em leilão dá a oferta final uma vez e não sobe mais.
  function buyRound(c, p, race, myBid, sellClub) {
    race.round++;
    var news = [];
    var desafio = race.desafio; race.desafio = null;   // quem o vendedor mandou você cobrir na rodada de antes
    race.suitors.forEach(function (s) {
      if (s.stance === "out" || race.lost) return;
      var d = dado("br" + p.id + s.id + race.round + Math.floor(myBid * 100));
      if (s.stance === "watch") {
        // entrar no meio da disputa é raro: só quem precisa do setor e vê preço baixo
        var chEnt = (s.precisa ? 14 : 5);
        if (myBid <= s.ceil * 0.8 && d < chEnt) { s.stance = "in"; s.bid = R(Math.min(s.ceil, Math.max(myBid * 1.05, acimaNaTela(c, myBid)))); news.push(s.name + " entrou na disputa e ofereceu " + money(c, s.bid) + "."); }
        else if (d > 92) { s.stance = "out"; news.push(s.name + " avisou que não vai entrar na disputa."); }
        return;
      }
      // oferta final: fica como está e não repete o aviso (antes o aviso voltava a cada proposta sua)
      if (s.stance === "final") return;
      if (myBid > s.ceil) { s.stance = "out"; news.push(s.name + " desistiu: a disputa passou do teto deles."); return; }
      if (s.noAuction) { s.stance = "final"; news.push(s.name + " avisou que não entra em leilão: a oferta final é de " + money(c, s.bid) + "."); return; }
      if (s.bid > myBid) return;
      // cobrir custa caro: quanto mais perto do teto, menos vontade de subir
      var espaco = (s.ceil - s.bid) / Math.max(0.01, s.ceil);
      var chCob = Math.round(18 + espaco * 45) + (s.precisa ? 10 : 0);
      var subiu = false;
      if (d < chCob) {
        // o lance novo aparece ACIMA do seu na tela (ou igual, quando o teto não deixa passar)
        var novo = R(Math.min(s.ceil, Math.max(s.bid * 1.08, myBid * 1.04, acimaNaTela(c, myBid))));
        if (novo > s.bid) {
          s.bid = novo; subiu = true;
          news.push(s.name + (money(c, novo) === money(c, myBid) ? " igualou a sua proposta: " : " cobriu a sua proposta: ") + money(c, s.bid) + ".");
        }
      } else if (race.round >= 3 && d > 88) { s.stance = "out"; news.push(s.name + " saiu da disputa e foi atrás de outro nome."); return; }
      if (!subiu && desafio === s.id) news.push(s.name + " não cobriu a sua proposta.");
    });
    // o clube dono pode fechar com quem pagar bem mais que você
    var best = null;
    race.suitors.forEach(function (s) { if (s.stance !== "out" && s.bid > 0 && (!best || s.bid > best.bid)) best = s; });
    if (best && best.bid > myBid * 1.15 && race.round >= 2 && !race.lost) {
      race.lost = best;
      // quem ganhou a disputa LEVA o jogador de verdade: ele muda de clube no
      // mundo. Antes a notícia dizia que tinha perdido e o jogador continuava lá.
      var mudou = false;
      try { mudou = !!C().executeWorldTransfer(c, p.id, best.id); } catch (e) {}
      news.push("O " + (sellClub ? sellClub.name : "clube") + " fechou com o " + best.name + " por " + money(c, best.bid) + ".");
      TM.notify.push(c, { icon: "❌", title: "Alvo perdido", news: true,
        text: best.name + " levou " + p.name + " por " + money(c, best.bid) + ". Você ficou para trás na disputa" + (mudou ? " — ele já foi anunciado pelo novo clube." : ".") });
      try {
        if (mudou && TM.social && TM.social.marketPost) {
          TM.social.marketPost(c, { icon: "✍️", title: "Fechado", text: best.name + " anuncia " + p.name + " (" + (p.overall || "") + ") por " + money(c, best.bid) + "." });
        }
      } catch (e) {}
    }
    return news;
  }
  // a melhor proposta VIVA de um concorrente ("na disputa" ou "oferta final")
  function melhorProposta(race) {
    var best = null;
    ((race && race.suitors) || []).forEach(function (s) { if ((s.stance === "in" || s.stance === "final") && s.bid > 0 && (!best || s.bid > best.bid)) best = s; });
    return best;
  }
  // o pedido do vendedor para a proposta que você monta: o preço menos os adoçantes e o jogador incluído na troca
  function pedidoEfetivo(asking, o) {
    o = o || {};
    return Math.max(0.05, Math.round((asking * (1 - (o.desconto || 0)) - (o.troca || 0)) * 100) / 100);
  }
  // quanto você precisa oferecer para passar a proposta do concorrente s: o próximo valor acima do dele na tela
  function cobertura(c, s) { return acimaNaTela(c, s.bid); }

  /* A RESPOSTA do vendedor à sua proposta de compra, depois de a concorrência reagir (buyRound).
     Regra (dono, 20/12: "o clube fechou com quem ofereceu menos"): o vendedor nunca fecha com você por menos que a melhor
     proposta viva de um concorrente. Com um concorrente igual ou acima da sua proposta e no pedido (≥ 93% dele), o vendedor
     manda cobrir; cobrir NÃO gasta a paciência nem conta como rodada (o vendedor não se cansa de um leilão a favor dele).
     est = { asking, patience, rounds } muda aqui: a paciência, o pedido no "perto" e as rodadas.
     o = { bid, desconto (os adoçantes), troca (o valor do jogador incluído), race, adocantes (true = com adoçantes) }.
     Devolve { tipo: "fechado" | "cobrir" | "perto" | "encerra" | "baixo", texto, tom, valor (o botão), s (o concorrente) }. */
  function respostaCompra(c, p, sellClub, est, o) {
    var ea = pedidoEfetivo(est.asking, o), minimo = ea * 0.93;
    var top = melhorProposta(o.race);
    if (top && top.bid >= o.bid && top.bid >= minimo) {
      if (o.race) o.race.desafio = top.id;
      var v = money(c, top.bid), igual = v === money(c, o.bid);
      return { tipo: "cobrir", tom: "", valor: cobertura(c, top), s: top,
        texto: top.stance === "final"
          ? "O " + top.name + " fez uma oferta final de " + v + (igual ? ", o mesmo que você" : "") + ". Cubra e o jogador é seu."
          : "O " + top.name + " ofereceu " + (igual ? "o mesmo que você, " : "") + v + ". Quem pagar mais leva: cubra a proposta deles." };
    }
    if (o.bid >= minimo) {
      return { tipo: "fechado", tom: "happy",
        texto: "Fechado! " + p.name + " é seu por " + money(c, o.bid) + (o.adocantes ? " (com os adoçantes)" : "") + ". Agora acerte com o jogador." };
    }
    est.rounds = (est.rounds || 0) + 1;
    if (o.bid >= ea * 0.78 && est.patience > 0) {
      est.patience--;
      est.asking = R((est.asking + o.bid) / 2);
      // o novo pedido nunca fica abaixo do que passa o concorrente (senão "chegue a X" com outro clube pagando mais que X)
      if (top) {
        var piso = cobertura(c, top), sem = 1 - (o.desconto || 0);
        if (pedidoEfetivo(est.asking, o) < piso && sem > 0) est.asking = Math.ceil((piso + (o.troca || 0)) / sem * 100 - 1e-6) / 100;
      }
      var alvo = pedidoEfetivo(est.asking, o);
      // com um concorrente na disputa, "e fechamos" seria promessa: ele ainda pode cobrir
      var ativo = ((o.race && o.race.suitors) || []).some(function (s) { return s.stance === "in" && s.bid > 0; });
      return { tipo: "perto", tom: "", valor: alvo,
        texto: "Estamos perto... chegue a " + money(c, alvo) + (ativo ? "." : " e fechamos.") };
    }
    if (est.rounds >= 7 || est.patience <= 0) {
      return { tipo: "encerra", tom: "angry", texto: "Encerramos a conversa por ora. Volte com uma proposta melhor." };
    }
    est.patience--;
    return { tipo: "baixo", tom: "angry", texto: "Ainda está bem abaixo do que pedimos (" + money(c, ea) + ")." };
  }

  /* ---------- UI ---------- */
  var STANCE = {
    in: { lbl: "na disputa", cls: "in" }, watch: { lbl: "observando", cls: "watch" },
    final: { lbl: "oferta final", cls: "final" }, out: { lbl: "fora", cls: "out" }
  };
  function panel(c, title, suitors, opts) {
    opts = opts || {};
    if (!suitors || !suitors.length) return null;
    var box = el("div", { class: "disp-box" }, [ el("div", { class: "disp-h", text: title }) ]);
    suitors.forEach(function (s) {
      var cl = TM.data.club(s.id); if (!cl) return;
      var st = STANCE[s.stance] || STANCE.watch;
      var row = el("div", { class: "disp-row " + st.cls }, [
        TM.img.clubImg(cl, "disp-crest"),
        el("div", { class: "disp-mid" }, [
          el("div", { class: "disp-name", text: cl.name + (s.rival ? " 🔥" : "") }),
          el("div", { class: "disp-note", text: (s.noAuction && s.stance !== "out" ? "não entra em leilão · " : "") + st.lbl })
        ]),
        el("div", { class: "disp-bid", text: s.bid > 0 && s.stance !== "out" ? money(c, s.bid) : "—" })
      ]);
      if (opts.onPick && s.bid > 0 && (s.stance === "in" || s.stance === "final")) {
        row.classList.add("clickable");
        row.addEventListener("click", function () { opts.onPick(s); });
      }
      box.appendChild(row);
    });
    if (opts.hint) box.appendChild(el("div", { class: "disp-hint", text: opts.hint }));
    return box;
  }
  // painel passivo de interesse (perfil do jogador)
  function interestPanel(c, p) {
    if (!p || (c.roster || []).indexOf(p.id) < 0) return null;
    var list = suitorsFor(c, p, { ownerId: c.teamId, max: 4 });
    if (!list.length) return null;
    var suitors = list.map(function (s) { return { id: s.id, name: s.name, bid: 0, stance: (s.h % 100) < 45 ? "in" : "watch", rival: isRival(c, s.id), noAuction: false }; });
    return panel(c, "👀 Quem está de olho em " + p.name.split(" ")[0], suitors, { hint: "Clubes que acompanham o jogador. Se um deles fizer proposta, ela chega em Propostas." });
  }

  /* ---------- rivalidade nas negociações ---------- */
  // multiplicador de preço e chance de recusa quando você negocia com um RIVAL
  function rivalSellerInfo(c, sellClubId) {
    if (!sellClubId || !isRival(c, sellClubId)) return null;
    var cl = TM.data.club(sellClubId);
    return {
      club: cl, priceMult: 1.9,
      line: "O " + (cl ? cl.name : "clube") + " é seu maior rival. Vender para você é quase impossível: o preço sobe muito e a diretoria deles pode simplesmente encerrar a conversa.",
      refuseChance: 0.62
    };
  }
  function rivalBuyerInfo(c, buyerId) {
    if (!buyerId || !isRival(c, buyerId)) return null;
    var cl = TM.data.club(buyerId);
    return { club: cl, line: "Vender para o " + (cl ? cl.name : "rival") + " vai revoltar a torcida. Só aceite por um valor muito acima do normal." };
  }

  var API = TM.disp = {
    suitorsFor: suitorsFor, ensureRace: ensureRace, raceRound: raceRound, bestSuitor: bestSuitor,
    buyRace: buyRace, buyRound: buyRound, panel: panel, interestPanel: interestPanel,
    isRival: isRival, areRivals: areRivals, rivalSellerInfo: rivalSellerInfo, rivalBuyerInfo: rivalBuyerInfo,
    melhorProposta: melhorProposta, pedidoEfetivo: pedidoEfetivo, cobertura: cobertura, respostaCompra: respostaCompra,
    acimaNaTela: acimaNaTela,
    dado: function (chave) { return hash(chave) % 100; }
  };
})(window);
