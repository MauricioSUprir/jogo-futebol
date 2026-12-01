/* ================= TOTAL MATCH — as salas antigas em 3D (o Online de salas e o Duelo do Ultimate) =================
   Item 40 da FILA do GOLAÇO (categoria G; dono, 16/10: "o modo jogável 3D substituirá todos os modos simulação, e o jogo será um
   jogo jogável"). O Online de salas (js/online.js: a sala por código com os amigos) e o Duelo por código do Ultimate (js/utonline.js)
   simulavam a partida no aparelho do anfitrião e os dois assistiam ao mesmo resultado no 2D. Agora, com os DOIS aparelhos podendo
   abrir o 3D, a partida é JOGADA no GOLAÇO, cada um no seu aparelho, pela MESMA sessão de partida do Online 3D
   (TM.online3d.confronto: o sinal, o WebRTC sem TURN, o lobby técnico, o pedido, o quadro e a porta) — o Modo Leilão (PR 5) já usa
   a mesma. Sem os dois (um aparelho sem WebGL 2, com "Sempre simular" na Config ou com um TM de antes), a simulação de sempre.

   Na sala (o nó matches/{CÓDIGO} de sempre; as regras do Firebase de hoje deixam):
     hostP3d / guestP3d  (boolean)  este aparelho joga em 3D? (TM.sala3d.pode(): WebGL 2, sem "Sempre simular", o Online 3D)
     modo3d              (número)   o anfitrião decidiu o 3D (os dois podem; no lugar de simular): cada aparelho abre o seu
     rtc                            o sinal da ligação (o mesmo formato de salas3d/{código}/rtc; apagado assim que liga e no fim)
     result              (de sempre) o resultado que os dois mostram, gravado UMA vez pelo anfitrião: o do 3D (em3d: true; o empate
                                    segue para os pênaltis do TM, como em todo jogo do 3D: o 3D cuida dos 90 minutos) ou, quando o 3D
                                    não deu, o simulado de sempre
   O fim (TM.sala3d.jogar → o.fim(f)):
     { tipo: '3d', r3 }             o resultado do 3D (o mesmo nos dois aparelhos: troca de entradas)
     { tipo: '3d', r3, wo }         o outro SAIU da partida ("Sair da partida": o W.O. de quem saiu; 3 × 0)
     { tipo: 'wo' }                 EU saí da partida (o abandono: o fair play e a derrota, como no 2D)
     { tipo: 'simular', motivo }    o 3D não deu: 'ligacao' (os aparelhos não ligaram — sem TURN, comum no 4G), 'simular' (um dos
                                    dois tocou no "Simular partida" da tela antes do jogo), 'dessinc' (os aparelhos ficaram
                                    diferentes), 'caiu' (a ligação caiu no meio: ninguém sabe de quem foi a culpa — o simulado, como
                                    no Leilão), 'semQuadro' (o 3D não abriu aqui)
   O retrospecto (h2h) e o ranking contam UMA vez: o resultado do 3D e o simulado pelo anfitrião; o W.O., por quem saiu (como o
   abandono do 2D). Sem chat, sem estranhos: a sala continua a de antes (privada por código, os amigos). */
(function (global) {
  "use strict";
  var TM = global.TM;
  function N() { return TM.net; }
  function ref(code, filho) { return N()._db.ref("matches/" + code + (filho ? "/" + filho : "")); }

  /** Este aparelho joga a partida da sala em 3D? (WebGL 2, a Config "Partidas do seu time" sem "Sempre simular" e o Online 3D) */
  function pode() {
    try {
      return !!(TM.tm3d && TM.tm3d.jogarOnline && TM.tm3d.time3d && TM.tm3d.aplicaResultado && TM.online3d && TM.online3d.confronto
        && TM.tm3d.preferencia() !== "simular" && TM.tm3d.disponivel());
    } catch (e) { return false; }
  }
  /** Marca na sala se este aparelho joga em 3D (hostP3d | guestP3d). Devolve a Promise da gravação. */
  function marcar(code, lado) {
    var u = {}; u[(lado === "host" ? "host" : "guest") + "P3d"] = pode();
    try { return ref(code).update(u); } catch (e) { return Promise.resolve(); }
  }
  /** Os dois aparelhos da sala jogam em 3D? (a sala de um TM de antes, sem a marca, não) */
  function osDois(m) { return !!(m && m.hostP3d === true && m.guestP3d === true); }
  /** O anfitrião decide o 3D (no lugar de simular). */
  function decidir(code) { try { return ref(code).update({ modo3d: Date.now() }); } catch (e) { return Promise.resolve(); } }

  /** A duração de cada tempo do 3D (a Config "Duração em 3D" do ANFITRIÃO: o pedido é dele). */
  function duracao() { try { var d = +TM.storage.settings().tempo3d; return [3, 4, 5, 6, 8, 10].indexOf(d) >= 0 ? d : 4; } catch (e) { return 4; } }

  /**
   * Joga a partida da sala em 3D: o = { code, lado: 'host' | 'guest', eu: {uid, nome}, outro: {uid, nome}, meu: o MEU time do TM
   * (o do motor: { name, players, formation?, club?, nation?, colors? }), titulo, origem, empateContinua?, mataMata? (true: o empate
   * vai aos pênaltis no 3D — itens 36 e 37 do GOLAÇO), fim(f) }. Devolve { fechar(), estado() }.
   */
  function jogar(o) {
    var X = { fim: false, C: null, abriu: false };
    function acaba(f) {
      if (X.fim) return;
      X.fim = true;
      try { if (X.C) X.C.fechar(false); } catch (e) {}
      try { ref(o.code, "rtc").remove(); } catch (e) {}
      if (o.fim) { try { o.fim(f); } catch (e) { if (global.console) console.error(e); } }
    }
    var meia;
    try { meia = TM.tm3d.time3d(o.meu, o.meu.formation); } catch (e) { setTimeout(function () { acaba({ tipo: "simular", motivo: "semQuadro" }); }, 0); return { fechar: function () {}, estado: function () { return null; } }; }
    var titulo = o.titulo || "Partida online";
    X.C = TM.online3d.confronto({
      ref: ref(o.code, "rtc"), papel: o.lado === "host" ? "A" : "C",
      eu: o.eu || { uid: null, nome: "Jogador" }, outro: o.outro || { uid: null, nome: "Adversário" },
      meuTime3d: meia, info: { fonte: "sala", id: null, nome: meia.name, nota: meia.rating, escudo: (meia.identidade && meia.identidade.escudo) || null },
      duracao: duracao, sala: "sala:" + o.code, auto: true, titulo: titulo, origem: o.origem || "online",
      rodada0: Math.floor(Date.now() / 1000) % 1000000000,
      // (o mando neutro, como a simulação da sala sempre foi; o "Simular partida" ao lado do "Pronto" da tela antes do jogo do
      // GOLAÇO: qualquer um escolhe e os dois saem com o simulado)
      partida: Object.assign({ neutro: true, estadio: null, classico: false, nomeClassico: null, competicao: titulo, empateContinua: !!o.empateContinua },
        // (o mata-mata no 3D — itens 36 e 37 do GOLAÇO: o empate vai aos pênaltis no mesmo jogo, cada um bate e defende pelo seu
        // time no seu aparelho; o resultado volta com penaltis e o resultadoDe põe o shootout com em3d)
        o.mataMata ? { mataMata: { diferenca: 0, prorrogacao: false } } : {}),
      online: { simular: true },
      aoFase: function (f) { if (f === "falhou" || f === "erroPedido") acaba({ tipo: "simular", motivo: "ligacao" }); },
      aoAbrir: function () { X.abriu = true; },
      aoFim: function (r3, dados, fim) {
        var on = (fim && fim.online) || (r3 && r3.online) || {};
        if (on.dessinc) { acaba({ tipo: "simular", motivo: "dessinc" }); return; }
        if (on.wo && (on.wo.vencedor === 0 || on.wo.vencedor === 1)) {
          // (só o "Sair da partida" é W.O.: a ligação que caiu e os 90 s sem pacote são o simulado — ninguém sabe de quem foi a culpa)
          if (on.wo.motivo === "saiu") acaba({ tipo: "3d", r3: r3 || null, wo: { vencedor: on.wo.vencedor } });
          else acaba({ tipo: "simular", motivo: "caiu" });
          return;
        }
        if (r3 && r3.homeGoals != null && r3.awayGoals != null) { acaba({ tipo: "3d", r3: r3 }); return; }
        acaba({ tipo: "simular", motivo: "semResultado" });
      },
      aoSair: function (dados, fim) {
        if (fim && fim.abandono) { acaba({ tipo: "wo" }); return; }
        acaba({ tipo: "simular", motivo: dados && dados.motivo === "simular" ? "simular" : "semQuadro" });
      }
    });
    X.C.ligar();
    return {
      fechar: function () { if (X.fim) return; X.fim = true; try { X.C.fechar(true); } catch (e) {} try { ref(o.code, "rtc").remove(); } catch (e) {} },
      estado: function () { return X.C ? Object.assign(X.C.estado(), { acabou: X.fim, abriu: X.abriu }) : null; }
    };
  }

  /**
   * O resultado do TM (o formato do motor: score, events, stats, sentOff, em3d) a partir do fim do 3D: teamA = o do anfitrião,
   * teamB = o do convidado (os do motor: os nomes dos autores). W.O.: 3 × 0 para quem ficou, sem os lances.
   */
  function resultadoDe(f, teamA, teamB) {
    var r = { stats: null };
    if (f.wo) {
      var v = f.wo.vencedor === 1 ? 1 : 0;
      return { score: v === 0 ? [3, 0] : [0, 3], events: [], stats: { possession: [50, 50], shots: [0, 0], onTarget: [0, 0] }, injuries: [], sentOff: [], em3d: true, wo: { vencedor: v } };
    }
    TM.tm3d.aplicaResultado(r, f.r3, teamA, teamB);
    r.em3d = true;
    return r;
  }

  /** Os textos do aviso quando o 3D não deu (o simulado vale para os dois). */
  function textoSimulado(motivo) {
    return motivo === "ligacao" ? "Não deu para ligar os dois aparelhos direto (comum no 4G): a partida foi simulada."
      : motivo === "simular" ? "A partida foi simulada."
      : motivo === "dessinc" ? "Os dois aparelhos ficaram diferentes: a partida foi simulada."
      : motivo === "caiu" ? "A ligação entre os dois aparelhos caiu: a partida foi simulada."
      : motivo === "outro" ? "O 3D não deu no outro aparelho: a partida foi simulada."
      : "O 3D não abriu: a partida foi simulada.";
  }

  TM.sala3d = { pode: pode, marcar: marcar, osDois: osDois, decidir: decidir, jogar: jogar, resultadoDe: resultadoDe, textoSimulado: textoSimulado };
})(window);
