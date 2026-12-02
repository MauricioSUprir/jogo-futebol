/* ================= TOTAL MATCH — Camada de rede (Firebase) ================= */
/* Contas anônimas + número único, amigos, presença online, chat, convites e
   partida online sincronizada. Tudo opcional: se o Firebase não carregar
   (offline ou SDK indisponível), TM.net.available fica false e o resto do
   jogo continua funcionando normalmente. */
(function (global) {
  "use strict";
  var TM = global.TM;

  // Config pública do projeto (essas chaves são públicas por design).
  var CONFIG = {
    apiKey: "AIzaSyB_v-lSVrc5Jq4KTWxn-WPM5_OH7JXM780",
    authDomain: "total-match-af5e1.firebaseapp.com",
    databaseURL: "https://total-match-af5e1-default-rtdb.firebaseio.com",
    projectId: "total-match-af5e1",
    storageBucket: "total-match-af5e1.firebasestorage.app",
    messagingSenderId: "593024311369",
    appId: "1:593024311369:web:eff64ffea6b97b18469f98"
  };

  var net = {
    available: false, ready: false, me: null, error: null,
    _db: null, _auth: null, _cbReady: [], _invite: null, _onInvite: null
  };

  // === E-mail de segurança (EmailJS) — avisa a pessoa quando cadastra/entra ===
  // Preencha os 3 códigos abaixo com os da sua conta EmailJS (emailjs.com):
  //  1) crie conta grátis  2) conecte um serviço de e-mail (ex.: Gmail)
  //  3) crie um Template com as variáveis {{to_email}} {{to_name}} {{action}} {{when}}
  // Depois cole: Service ID, Template ID e Public Key. Vazio = desligado (não envia nada).
  var EMAILJS = { serviceId: "", templateId: "", publicKey: "" };
  net.emailConfigured = function () { return !!(EMAILJS.serviceId && EMAILJS.templateId && EMAILJS.publicKey); };
  // envia um aviso "foi você?" para o e-mail informado (silencioso; nunca quebra o fluxo)
  net.sendAuthEmail = function (email, name, action) {
    if (!net.emailConfigured() || !email) return;
    try {
      var when = new Date().toLocaleString("pt-BR");
      global.fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: EMAILJS.serviceId, template_id: EMAILJS.templateId, user_id: EMAILJS.publicKey,
          template_params: {
            to_email: email, to_name: name || email,
            action: action === "signup" ? "criou uma conta" : "entrou na conta",
            action_short: action === "signup" ? "cadastro" : "login",
            when: when, app_name: "Total Match",
            // imagens da marca (hospedadas no GitHub Pages) p/ usar no template do e-mail
            logo_url: "https://mauriciosuprir.github.io/jogo-futebol/assets/logo.png",
            banner_url: "https://mauriciosuprir.github.io/jogo-futebol/assets/og-image.png",
            game_url: "https://mauriciosuprir.github.io/jogo-futebol/"
          }
        })
      }).catch(function () {});
    } catch (e) {}
  };

  function hasSDK() { return typeof global.firebase !== "undefined" && global.firebase.initializeApp; }

  function genNumber() {
    var a = Math.floor(1000 + Math.random() * 9000);
    var b = Math.floor(1000 + Math.random() * 9000);
    return a + "-" + b;
  }
  function localName() { try { return localStorage.getItem("tm_online_name") || ""; } catch (e) { return ""; } }
  function saveLocalName(n) { try { localStorage.setItem("tm_online_name", n); } catch (e) {} }
  // identidade online vinculada a uma conta (mesmo nº/amigos em qualquer aparelho)
  function linkedIdentity() { try { var s = localStorage.getItem("tm_link"); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function saveLink(obj) { try { if (obj) localStorage.setItem("tm_link", JSON.stringify(obj)); else localStorage.removeItem("tm_link"); } catch (e) {} }

  // ---- inicialização ----
  net.init = function () {
    if (net._inited) return;
    net._inited = true;
    if (!hasSDK()) { net.available = false; net.error = "SDK do Firebase não carregou (sem internet?)."; return; }
    try {
      global.firebase.initializeApp(CONFIG);
      net._auth = global.firebase.auth();
      net._db = global.firebase.database();
      net.available = true;
      net._auth.onAuthStateChanged(function (user) {
        if (user) { onSignedIn(user.uid); }
      });
      net._auth.signInAnonymously().catch(function (e) { net.error = e.message; });
    } catch (e) { net.available = false; net.error = e.message; }
  };

  // Ao abrir o jogo NADA é escrito antes de saber se a identidade foi excluída.
  // Escrever primeiro ressuscitava a conta apagada: o aparelho recriava
  // users/<uid> com nome e número, e ela voltava a aparecer na lista do admin.
  function onSignedIn(uid) {
    var link = linkedIdentity();
    var alvo = (link && link.uid) ? link.uid : uid;
    checaBanido(alvo, function (ban) {
      if (!ban) { adotaIdentidade(link, uid); return; }
      esqueceConta();
      avisaExcluida();
      limpaRastro(alvo);
      if (alvo === uid) return;            // o próprio aparelho foi excluído: fica sem identidade online
      checaBanido(uid, function (ban2) {
        if (ban2) { limpaRastro(uid); return; }
        adotaIdentidade(null, uid);
      });
    });
  }

  function adotaIdentidade(link, uid) {
    var db = net._db;
    // se há uma conta vinculada, adota a identidade dela (número/amigos portáteis)
    if (link && link.uid) {
      var lname = link.name || localName() || "Jogador";
      db.ref("users/" + link.uid).update({ name: lname, number: link.number || null });
      finishReady(link.uid, link.number, lname);
      return;
    }
    var uref = db.ref("users/" + uid);
    uref.once("value").then(function (snap) {
      var v = snap.val() || {};
      var name = v.name || localName() || "Jogador";
      if (!v.number) {
        claimNumber(uid, function (number) {
          uref.update({ number: number, name: name, createdAt: firebaseNow() });
          finishReady(uid, number, name);
        });
      } else {
        uref.update({ name: name });
        finishReady(uid, v.number, name);
      }
    });
  }

  function claimNumber(uid, cb, tries) {
    tries = tries || 0;
    if (tries > 8) { cb(genNumber()); return; }
    var number = genNumber();
    // número de conta excluída não volta a circular
    net._db.ref("bannedNumbers/" + number).once("value").then(function (bs) {
      if (bs.val()) { claimNumber(uid, cb, tries + 1); return; }
      reservaNumero(uid, number, cb, tries);
    }).catch(function () { reservaNumero(uid, number, cb, tries); });
  }
  function reservaNumero(uid, number, cb, tries) {
    var nref = net._db.ref("numbers/" + number);
    nref.transaction(function (cur) {
      if (cur === null) return uid;
      return; // abortar (já existe)
    }, function (err, committed) {
      if (!err && committed) cb(number);
      else claimNumber(uid, cb, tries + 1);
    });
  }

  function firebaseNow() { return global.firebase.database.ServerValue.TIMESTAMP; }

  /* ---- conta excluída pelo administrador ("excluir para sempre") ----
     O administrador apaga os dados no banco, mas quem manda no aparelho é o
     próprio aparelho: sem estas travas ele reescrevia users/<uid> na abertura
     seguinte (e a presença reescrevia online/lastSeen ao desconectar), e a
     conta voltava do zero. Aqui a identidade excluída é checada ANTES de
     qualquer escrita, vigiada enquanto o jogo está aberto e, quando cai,
     o aparelho apaga o próprio rastro e volta a ser um aparelho sem conta. */
  function checaBanido(uid, cb) {
    if (!uid || !net._db) { cb(false); return; }
    try {
      net._db.ref("bannedUids/" + uid).once("value")
        .then(function (s) { cb(!!s.val()); })
        .catch(function () { cb(false); });
    } catch (e) { cb(false); }
  }
  // esquece a conta neste aparelho (vínculo online + perfil das DUAS edições)
  function esqueceConta() {
    saveLink(null);
    try { TM.storage.saveAccountProfile(null); } catch (e) {}
    try { TM.storage.removeRaw("public", "profile"); TM.storage.removeRaw("pro", "profile"); } catch (e) {}
  }
  // apaga o que este aparelho pode ter recriado da identidade excluída
  function limpaRastro(uid) {
    if (!uid || !net._db) return;
    pararPresenca();
    try { net._db.ref("users/" + uid).remove(); } catch (e) {}
    try { net._db.ref("utsquads/" + uid).remove(); } catch (e) {}
    try { net._db.ref("matchmaking/assign/" + uid).remove(); } catch (e) {}
  }
  var _avisou = false;
  function avisaExcluida() {
    net.banned = true;
    net.me = null; net.ready = false;
    if (_avisou) return;
    _avisou = true;
    try { TM.ui.toast("Esta conta foi excluída pelo administrador."); } catch (e) {}
    try { var tela = TM.ui.current && TM.ui.current(); if (tela === "profile" || tela === "coins") TM.ui.go(tela); } catch (e) {}
  }
  // enquanto o jogo está aberto: se a conta for excluída agora, cai na hora
  function vigiaBanimento(uid) {
    if (!uid || !net._db) return;
    pararVigia();
    try {
      var r = net._db.ref("bannedUids/" + uid);
      var h = r.on("value", function (s) {
        if (!s.val()) return;
        pararVigia();
        esqueceConta();
        avisaExcluida();
        limpaRastro(uid);
      });
      net._banRef = { ref: r, h: h };
    } catch (e) {}
  }
  function pararVigia() {
    if (!net._banRef) return;
    try { net._banRef.ref.off("value", net._banRef.h); } catch (e) {}
    net._banRef = null;
  }

  function finishReady(uid, number, name) {
    net.me = { uid: uid, number: number, name: name, photo: null, favClub: null, bio: null };
    net.ready = true;
    vigiaBanimento(uid);
    setupPresence(uid);
    listenInvites(uid);
    // carrega extras do perfil (foto/clube favorito/bio) sem bloquear o ready
    try { net._db.ref("users/" + uid).once("value").then(function (s) { var v = s.val() || {}; net.me.photo = v.photo || null; net.me.favClub = v.favClub || null; net.me.bio = v.bio || null; }); } catch (e) {}
    var cbs = net._cbReady.slice(); net._cbReady = [];
    cbs.forEach(function (cb) { try { cb(net.me); } catch (e) {} });
  }

  net.onReady = function (cb) {
    if (net.ready) { cb(net.me); return; }
    net._cbReady.push(cb);
    net.init();
  };

  // ---- presença online ----
  var _pres = null;
  function setupPresence(uid) {
    var db = net._db;
    var st = db.ref("users/" + uid + "/online");
    var last = db.ref("users/" + uid + "/lastSeen");
    var conn = db.ref(".info/connected");
    var h = function (snap) {
      if (snap.val() === true) {
        st.onDisconnect().set(false);
        last.onDisconnect().set(firebaseNow());
        st.set(true);
      }
    };
    conn.on("value", h);
    _pres = { st: st, last: last, conn: conn, h: h };
  }
  // sem isto, o onDisconnect recriava users/<uid> depois da exclusão
  function pararPresenca() {
    if (!_pres) return;
    try { _pres.conn.off("value", _pres.h); } catch (e) {}
    try { _pres.st.onDisconnect().cancel(); } catch (e) {}
    try { _pres.last.onDisconnect().cancel(); } catch (e) {}
    _pres = null;
  }

  // ---- perfil ----
  net.setName = function (name) {
    name = (name || "").trim().slice(0, 16) || "Jogador";
    saveLocalName(name);
    if (net.me) { net.me.name = name; net._db.ref("users/" + net.me.uid + "/name").set(name); }
  };
  // atualiza o perfil próprio (foto / clube favorito / bio / nome)
  net.updateProfile = function (data, cb) {
    if (!net.me) { cb && cb(false); return; }
    data = data || {};
    var upd = {};
    if (data.name != null) { var nm = (data.name || "").trim().slice(0, 16) || "Jogador"; upd.name = nm; net.me.name = nm; saveLocalName(nm); }
    if (data.photo !== undefined) { upd.photo = data.photo || null; net.me.photo = data.photo || null; }
    if (data.favClub !== undefined) { upd.favClub = data.favClub || null; net.me.favClub = data.favClub || null; }
    if (data.bio !== undefined) { upd.bio = (data.bio || "").slice(0, 140) || null; net.me.bio = upd.bio; }
    if (data.frame !== undefined) { upd.frame = data.frame || null; net.me.frame = upd.frame; }
    net._db.ref("users/" + net.me.uid).update(upd).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };

  // ---- vínculo de conta <-> identidade online ----
  // adota a identidade online da conta neste aparelho (mesmo número + amigos + chats)
  net.linkAccount = function (link) {
    if (!link || !link.uid) return;
    checaBanido(link.uid, function (ban) {
      if (ban) { esqueceConta(); avisaExcluida(); limpaRastro(link.uid); return; }
      saveLink(link);
      if (!net._db) return;
      var name = link.name || localName() || "Jogador";
      net._db.ref("users/" + link.uid).update({ name: name, number: link.number || null }).catch(function () {});
      net.me = { uid: link.uid, number: link.number, name: name };
      net.ready = true;
      setupPresence(link.uid);
      listenInvites(link.uid);
      vigiaBanimento(link.uid);
    });
  };
  // desvincula (logout) e volta à identidade anônima deste aparelho
  net.unlinkAccount = function () {
    saveLink(null);
    pararPresenca();
    pararVigia();
    if (net._auth && net._auth.currentUser) onSignedIn(net._auth.currentUser.uid);
  };
  net.contaExcluida = function () { return !!net.banned; };
  net.currentOnline = function () { return net.me ? { uid: net.me.uid, number: net.me.number, name: net.me.name } : null; };

  // ---- amigos ----
  net.findByNumber = function (number, cb) {
    number = (number || "").trim();
    net._db.ref("numbers/" + number).once("value").then(function (snap) {
      var uid = snap.val();
      if (!uid || uid === net.me.uid) { cb(null); return; }
      net._db.ref("users/" + uid).once("value").then(function (s2) {
        var v = s2.val(); cb(v ? { uid: uid, number: v.number, name: v.name, online: !!v.online } : null);
      });
    }).catch(function () { cb(null); });
  };
  net.addFriend = function (fuid, cb) {
    var me = net.me.uid;
    var updates = {};
    updates["users/" + me + "/friends/" + fuid] = true;
    updates["users/" + fuid + "/friends/" + me] = true;
    net._db.ref().update(updates).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };
  net.removeFriend = function (fuid, cb) {
    var me = net.me.uid, updates = {};
    updates["users/" + me + "/friends/" + fuid] = null;
    updates["users/" + fuid + "/friends/" + me] = null;
    net._db.ref().update(updates).then(function () { cb && cb(true); });
  };
  // observa a lista de amigos + estado (online/nome) de cada um
  net.listenFriends = function (cb) {
    var me = net.me.uid;
    var friendsRef = net._db.ref("users/" + me + "/friends");
    var perFriend = {};
    friendsRef.on("value", function (snap) {
      var ids = snap.val() ? Object.keys(snap.val()) : [];
      // desliga listeners antigos
      Object.keys(perFriend).forEach(function (id) { if (ids.indexOf(id) < 0) { net._db.ref("users/" + id).off("value", perFriend[id]); delete perFriend[id]; } });
      var state = {};
      function emit() { cb(Object.keys(state).map(function (k) { return state[k]; })); }
      if (!ids.length) { cb([]); return; }
      ids.forEach(function (id) {
        if (perFriend[id]) return;
        var h = net._db.ref("users/" + id).on("value", function (s) {
          var v = s.val() || {};
          state[id] = { uid: id, name: v.name || "Jogador", number: v.number, online: !!v.online, lastSeen: v.lastSeen || 0, photo: v.photo || null };
          emit();
        });
        perFriend[id] = h;
      });
    });
    return function stop() { friendsRef.off(); Object.keys(perFriend).forEach(function (id) { net._db.ref("users/" + id).off("value", perFriend[id]); }); };
  };
  // perfil público de um jogador (dados do usuário + estatísticas do ranking)
  net.getProfile = function (uid, cb) {
    var out = { uid: uid, name: "Jogador", number: null, online: false, lastSeen: 0, wins: 0, played: 0, photo: null, favClub: null, bio: null };
    net._db.ref("users/" + uid).once("value").then(function (s) {
      var v = s.val() || {};
      out.name = v.name || "Jogador"; out.number = v.number || null; out.online = !!v.online; out.lastSeen = v.lastSeen || 0;
      out.photo = v.photo || null; out.favClub = v.favClub || null; out.bio = v.bio || null; out.frame = v.frame || null;
      out.isFriend = !!(v.friends && net.me && v.friends[net.me.uid]);
      return net._db.ref("ranking/" + uid).once("value");
    }).then(function (s2) {
      var r = s2.val() || {}; out.wins = r.wins || 0; out.played = r.played || 0;
      cb(out);
    }).catch(function () { cb(out); });
  };
  // ---- solicitações de amizade ----
  // envia um PEDIDO (não adiciona direto); o outro precisa aceitar
  net.sendFriendRequest = function (fuid, cb) {
    if (!net.me || fuid === net.me.uid) { cb && cb(false, "inválido"); return; }
    net._db.ref("users/" + net.me.uid + "/friends/" + fuid).once("value").then(function (s) {
      if (s.val()) { cb && cb(false, "já é seu amigo"); return; }
      net._db.ref("users/" + fuid + "/requests/" + net.me.uid).set({ name: net.me.name, number: net.me.number || null, ts: firebaseNow() })
        .then(function () { cb && cb(true); }).catch(function () { cb && cb(false, "erro"); });
    }).catch(function () { cb && cb(false, "erro"); });
  };
  // observa os pedidos de amizade recebidos
  net.listenRequests = function (cb) {
    var ref = net._db.ref("users/" + net.me.uid + "/requests");
    var h = ref.on("value", function (snap) {
      var v = snap.val() || {}, arr = [];
      Object.keys(v).forEach(function (uid) { arr.push({ uid: uid, name: v[uid].name || "Jogador", number: v[uid].number, ts: v[uid].ts || 0 }); });
      arr.sort(function (a, b) { return b.ts - a.ts; });
      cb(arr);
    });
    return function stop() { ref.off("value", h); };
  };
  net.acceptRequest = function (fuid, cb) {
    var me = net.me.uid, updates = {};
    updates["users/" + me + "/friends/" + fuid] = true;
    updates["users/" + fuid + "/friends/" + me] = true;
    updates["users/" + me + "/requests/" + fuid] = null;
    updates["users/" + fuid + "/requests/" + me] = null; // caso haja pedido cruzado
    net._db.ref().update(updates).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };
  net.declineRequest = function (fuid, cb) {
    net._db.ref("users/" + net.me.uid + "/requests/" + fuid).remove().then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };

  // ---- chat ----
  function chatId(a, b) { return [a, b].sort().join("_"); }
  net.sendMessage = function (fuid, text, kind) {
    text = (text || "").trim().slice(0, 300);
    if (!text) return;
    net._db.ref("chats/" + chatId(net.me.uid, fuid) + "/messages").push({ from: net.me.uid, text: text, kind: kind || "text", ts: firebaseNow() });
  };
  net.listenChat = function (fuid, cb) {
    var ref = net._db.ref("chats/" + chatId(net.me.uid, fuid) + "/messages").limitToLast(80);
    var handler = ref.on("child_added", function (snap) { var v = snap.val(); cb({ from: v.from, text: v.text, kind: v.kind || "text", ts: v.ts, mine: v.from === net.me.uid }); });
    return function stop() { ref.off("child_added", handler); };
  };

  // ---- convites (só entre amigos; quem não é amigo entra pelo QR/código) ----
  net._inviteCbs = []; net._sentInvite = null;
  function listenInvites(uid) {
    var ref = net._db.ref("users/" + uid + "/invite"), ultimo = null;
    function entrega(v) {
      net._invite = v;
      if (v && net._onInvite) net._onInvite(v);
      net._inviteCbs.forEach(function (cb) { try { cb(v); } catch (e) {} });
    }
    ref.on("value", function (snap) {
      var v = snap.val() || null;
      ultimo = v;
      // (Online 3D, item 43 do GOLAÇO) o convite com tipo "online3d" só vale de um AMIGO e com um código de sala de verdade: as regras
      // do banco deixam qualquer um gravar aqui, e o dono é menor de idade ("sem estranhos"). Os outros tipos não mudam (a revanche
      // vai também a quem não é amigo). O de quem não é amigo some sem aparecer
      if (v && v.tipo === "online3d") {
        if (net._invite) entrega(null);
        if (!v.from || !/^[A-HJ-NP-Z2-9]{5}$/.test(v.code || "")) { ref.transaction(function (cur) { return cur && cur.from === v.from && cur.code === v.code && cur.ts === v.ts ? null : undefined; }); return; }
        net._db.ref("users/" + uid + "/friends/" + v.from).once("value").then(function (f) {
          if (ultimo !== v) return;
          if (f.val()) { entrega(v); return; }
          ref.transaction(function (cur) { return cur && cur.from === v.from && cur.code === v.code && cur.ts === v.ts ? null : undefined; });
        }).catch(function () {});
        return;
      }
      entrega(v);
    });
  }
  net.onInvite = function (cb) { net._onInvite = cb; if (net._invite) cb(net._invite); };
  // observador global (recebe null quando o convite some)
  net.watchInvites = function (cb) { net._inviteCbs.push(cb); if (net._invite) cb(net._invite); };
  net.clearInvite = function () { if (net.me) net._db.ref("users/" + net.me.uid + "/invite").remove(); };
  // envia convite para a sala `code` — exige amizade. extra.tipo: "online3d" = a sala do Online 3D (salas3d/{code}; item 43 do
  // GOLAÇO) — sem tipo, a sala de partida de sempre (matches/{code})
  net.sendInvite = function (fuid, code, cb, extra) {
    if (!net.me || !fuid || fuid === net.me.uid) { cb && cb(false, "Convite inválido."); return; }
    net._db.ref("users/" + net.me.uid + "/friends/" + fuid).once("value").then(function (s) {
      if (!s.val()) { cb && cb(false, "Só amigos podem ser chamados direto. Quem não é amigo entra pelo QR code ou código."); return; }
      var inv = { from: net.me.uid, fromName: net.me.name, fromNumber: net.me.number || null, fromPhoto: net.me.photo || null, code: code, ts: firebaseNow() };
      if (extra && extra.tipo === "online3d") inv.tipo = "online3d";
      return net._db.ref("users/" + fuid + "/invite").set(inv).then(function () { net._sentInvite = { fuid: fuid, code: code }; cb && cb(true); });
    }).catch(function () { cb && cb(false, "Não foi possível enviar o convite."); });
  };
  // recusa: limpa o convite e avisa a sala do anfitrião
  net.declineInvite = function (inv, cb) {
    if (!net.me) { cb && cb(false); return; }
    var mine = net._db.ref("users/" + net.me.uid + "/invite");
    if (!inv || !inv.code) { mine.remove(); cb && cb(true); return; }
    var mref = net._db.ref("matches/" + inv.code);
    mref.once("value").then(function (s) {
      var upd = {}; upd["users/" + net.me.uid + "/invite"] = null;
      if (s.val() && !s.val().guest) upd["matches/" + inv.code + "/declined"] = { uid: net.me.uid, name: net.me.name, ts: firebaseNow() };
      return net._db.ref().update(upd);
    }).then(function () { cb && cb(true); }).catch(function () { mine.remove(); cb && cb(false); });
  };
  // anfitrião desistiu: retira o convite pendente do amigo (se ainda for o mesmo)
  net.cancelInvite = function () {
    var sent = net._sentInvite; net._sentInvite = null;
    if (!sent) return;
    try {
      var ref = net._db.ref("users/" + sent.fuid + "/invite");
      ref.once("value").then(function (s) { var v = s.val(); if (v && v.code === sent.code) ref.remove(); });
    } catch (e) {}
  };

  // ---- sala de partida online ----
  function genCode() { var s = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", c = ""; for (var i = 0; i < 5; i++) c += s[Math.floor(Math.random() * s.length)]; return c; }
  net.createMatch = function (opts, cb, tries) {
    if (typeof opts === "string") opts = { source: opts };
    opts = opts || {};
    tries = tries || 0;
    var code = genCode();
    var ref = net._db.ref("matches/" + code);
    ref.transaction(function (cur) {
      if (cur === null) {
        var base = { host: net.me.uid, hostName: net.me.name, source: opts.source || "club", createdAt: firebaseNow(), status: "waiting" };
        if (opts.mode) base.mode = opts.mode;
        if (opts.league) base.league = opts.league;
        return base;
      }
      return;
    }, function (err, committed) {
      if (!err && committed) { ref.onDisconnect().remove(); cb(code); }
      else if (tries < 6) net.createMatch(opts, cb, tries + 1);
      else cb(null);
    });
  };
  net.setMatchDraft = function (code, side, ids) {
    var patch = {}; patch[side === "host" ? "hostDraft" : "guestDraft"] = ids;
    net._db.ref("matches/" + code).update(patch);
  };
  // retrospecto entre dois jogadores (placar histórico) — só o host grava
  function pairKey(a, b) { return [a, b].sort().join("_"); }
  net.recordResult = function (hostUid, guestUid, winnerUid) {
    var ref = net._db.ref("h2h/" + pairKey(hostUid, guestUid));
    var field = winnerUid ? ("wins/" + winnerUid) : "draws";
    ref.child(field).transaction(function (c) { return (c || 0) + 1; });
  };
  net.getH2H = function (fuid, cb) {
    net._db.ref("h2h/" + pairKey(net.me.uid, fuid)).once("value").then(function (snap) {
      var v = snap.val() || {}; var wins = v.wins || {};
      cb({ me: wins[net.me.uid] || 0, them: wins[fuid] || 0, draws: v.draws || 0 });
    }).catch(function () { cb({ me: 0, them: 0, draws: 0 }); });
  };

  // ---- ranking global (vitórias online) ----
  net.recordWin = function (winnerUid, winnerName, loserUid, loserName) {
    var db = net._db;
    if (winnerUid) { db.ref("ranking/" + winnerUid + "/name").set(winnerName || "Jogador"); db.ref("ranking/" + winnerUid + "/wins").transaction(function (c) { return (c || 0) + 1; }); db.ref("ranking/" + winnerUid + "/played").transaction(function (c) { return (c || 0) + 1; }); }
    if (loserUid) { db.ref("ranking/" + loserUid + "/name").set(loserName || "Jogador"); db.ref("ranking/" + loserUid + "/played").transaction(function (c) { return (c || 0) + 1; }); }
  };
  net.getRanking = function (cb) {
    net._db.ref("ranking").orderByChild("wins").limitToLast(30).once("value").then(function (snap) {
      var arr = [];
      snap.forEach(function (ch) { var v = ch.val(); arr.push({ uid: ch.key, name: v.name || "Jogador", wins: v.wins || 0, played: v.played || 0 }); });
      arr.sort(function (a, b) { return b.wins - a.wins || b.played - a.played; });
      cb(arr);
    }).catch(function () { cb([]); });
  };
  net.joinMatch = function (code, cb) {
    code = (code || "").trim().toUpperCase();
    var ref = net._db.ref("matches/" + code);
    ref.once("value").then(function (snap) {
      var v = snap.val();
      if (!v) { cb(null, "Código não encontrado."); return; }
      if (v.guest && v.guest !== net.me.uid) { cb(null, "Essa partida já está cheia."); return; }
      ref.update({ guest: net.me.uid, guestName: net.me.name }).then(function () { cb(code, null); });
    }).catch(function (e) { cb(null, e.message); });
  };
  net.listenMatch = function (code, cb) {
    var ref = net._db.ref("matches/" + code);
    var h = ref.on("value", function (snap) { cb(snap.val()); });
    return function stop() { ref.off("value", h); };
  };
  net.setMatchTeam = function (code, side, teamId) {
    var k = side === "host" ? "host" : "guest";
    var patch = {}; patch[k + "Team"] = teamId; patch[k + "Lineup"] = null; patch[k + "Ready"] = null; // trocou de time: escalação e "pronto" zeram
    net._db.ref("matches/" + code).update(patch);
  };
  // escalação pré-jogo de cada lado ({ formation, tactic, starters:[ids] }) e confirmação "pronto"
  net.setMatchLineup = function (code, side, lineup) {
    var k = side === "host" ? "host" : "guest";
    var patch = {}; patch[k + "Lineup"] = lineup || null; patch[k + "Ready"] = null;
    net._db.ref("matches/" + code).update(patch);
  };
  net.setMatchReady = function (code, side, ready) {
    var patch = {}; patch[(side === "host" ? "host" : "guest") + "Ready"] = ready ? true : null;
    net._db.ref("matches/" + code).update(patch);
  };
  net.setMatchResult = function (code, payload) {
    net._db.ref("matches/" + code + "/result").set(payload);
  };
  net.leaveMatch = function (code) {
    if (!net.me || !code) return;
    if (net._sentInvite && net._sentInvite.code === code) net.cancelInvite();
    var ref = net._db.ref("matches/" + code);
    ref.once("value").then(function (snap) { var v = snap.val(); if (v && v.host === net.me.uid) ref.remove(); });
  };
  // ---- emotes durante a partida (escreve no nó da partida; o outro lado escuta) ----
  net.sendEmote = function (code, side, emoji) {
    if (!net.available || !net._db || !code) return;
    try { net._db.ref("matches/" + code + "/emote").set({ from: side, emoji: emoji, ts: firebaseNow() }); } catch (e) {}
  };
  net.listenEmote = function (code, cb) {
    if (!net.available || !net._db || !code) return function () {};
    var ref = net._db.ref("matches/" + code + "/emote");
    var h = ref.on("value", function (snap) { var v = snap.val(); if (v && v.emoji) cb(v); });
    return function stop() { ref.off("value", h); };
  };
  // ---- ping / latência: mede o tempo de ida-e-volta de uma leitura no servidor ----
  net.measurePing = function (cb) {
    if (!net.available || !net._db) { cb(null); return; }
    var t0 = 0; try { t0 = Date.now(); } catch (e) {}
    try {
      net._db.ref(".info/serverTimeOffset").once("value").then(function () {
        var dt = 0; try { dt = Date.now() - t0; } catch (e) {}
        cb(dt);
      }).catch(function () { cb(null); });
    } catch (e) { cb(null); }
  };
  // ---- revanche: recria uma partida com o mesmo adversário (via convite) ----
  net.rematch = function (opponentUid, opts, cb) {
    if (!net.available || !net.me) { cb && cb(null); return; }
    net.createMatch(opts || { source: "club" }, function (code) {
      if (!code) { cb && cb(null); return; }
      try { net._db.ref("users/" + opponentUid + "/invite").set({ from: net.me.uid, fromName: net.me.name, code: code, ts: firebaseNow(), rematch: true }); } catch (e) {}
      cb && cb(code);
    });
  };

  // ---- Competição em Grupo (lobby: amigos entram e escolhem um time) ----
  net.createGroupComp = function (size, myTeamId, cb, tries) {
    tries = tries || 0;
    var code = genCode();
    var ref = net._db.ref("groupcomps/" + code);
    ref.transaction(function (cur) {
      if (cur === null) return { host: net.me.uid, hostName: net.me.name, size: size, status: "lobby", createdAt: firebaseNow(),
        players: { } };
      return;
    }, function (err, committed) {
      if (!err && committed) {
        var pref = ref.child("players/" + net.me.uid);
        pref.set({ name: net.me.name, teamId: myTeamId || null });
        ref.onDisconnect().remove();
        cb(code);
      } else if (tries < 6) net.createGroupComp(size, myTeamId, cb, tries + 1);
      else cb(null);
    });
  };
  net.joinGroupComp = function (code, cb) {
    code = (code || "").trim().toUpperCase();
    var ref = net._db.ref("groupcomps/" + code);
    ref.once("value").then(function (snap) {
      var v = snap.val();
      if (!v) { cb(null, "Competição não encontrada."); return; }
      if (v.status !== "lobby") { cb(null, "A competição já começou."); return; }
      var n = v.players ? Object.keys(v.players).length : 0;
      if (n >= v.size && !(v.players && v.players[net.me.uid])) { cb(null, "Sala cheia."); return; }
      ref.child("players/" + net.me.uid).update({ name: net.me.name }).then(function () { cb(code, null); });
    }).catch(function (e) { cb(null, e.message); });
  };
  net.setGroupTeam = function (code, teamId) { net._db.ref("groupcomps/" + code + "/players/" + net.me.uid + "/teamId").set(teamId); };
  net.listenGroupComp = function (code, cb) {
    var ref = net._db.ref("groupcomps/" + code);
    var h = ref.on("value", function (s) { cb(s.val()); });
    return function stop() { ref.off("value", h); };
  };
  net.startGroupComp = function (code, teamIds) { net._db.ref("groupcomps/" + code).update({ status: "started", teamIds: teamIds }); };
  net.leaveGroupComp = function (code) {
    if (!net.me || !code) return;
    var ref = net._db.ref("groupcomps/" + code);
    ref.once("value").then(function (s) { var v = s.val(); if (v && v.host === net.me.uid) ref.remove(); else ref.child("players/" + net.me.uid).remove(); });
  };

  /* ---- Copa Online: entra por código, sorteia o mata-mata, bot preenche vaga ---- */
  net.criarCopa = function (size, meuTimeId, cb, tries) {
    if (!net.me) { cb(null, "sem conexão"); return; }
    tries = tries || 0;
    var code = genCode();
    var ref = net._db.ref("copas/" + code);
    ref.transaction(function (cur) {
      if (cur === null) return { host: net.me.uid, hostName: net.me.name, size: size, status: "lobby", createdAt: firebaseNow() };
      return;
    }, function (err, committed) {
      if (!err && committed) {
        ref.child("players/" + net.me.uid).set({ name: net.me.name, num: net.me.number || null, teamId: meuTimeId || null })
          .then(function () { cb(code, null); });
      } else if (tries < 6) net.criarCopa(size, meuTimeId, cb, tries + 1);
      else cb(null, "não consegui criar a sala");
    });
  };
  net.entrarCopa = function (code, cb) {
    if (!net.me) { cb(null, "sem conexão"); return; }
    code = (code || "").trim().toUpperCase();
    var ref = net._db.ref("copas/" + code);
    ref.once("value").then(function (snap) {
      var v = snap.val();
      if (!v) { cb(null, "Competição não encontrada."); return; }
      var jaEstou = !!(v.players && v.players[net.me.uid]);
      if (v.status !== "lobby" && !jaEstou) { cb(null, "O sorteio já foi feito."); return; }
      var n = v.players ? Object.keys(v.players).length : 0;
      if (n >= v.size && !jaEstou) { cb(null, "Sala cheia (" + n + "/" + v.size + ")."); return; }
      ref.child("players/" + net.me.uid).update({ name: net.me.name, num: net.me.number || null })
        .then(function () { cb(code, null); }).catch(function (e) { cb(null, e.message); });
    }).catch(function (e) { cb(null, e.message); });
  };
  net.copaTime = function (code, teamId) {
    if (!net.me) return;
    net._db.ref("copas/" + code + "/players/" + net.me.uid + "/teamId").set(teamId || null);
  };
  net.ouvirCopa = function (code, cb) {
    var ref = net._db.ref("copas/" + code);
    var h = ref.on("value", function (s) { cb(s.val()); });
    return function parar() { ref.off("value", h); };
  };
  net.sortearCopa = function (code, chave, cb) {
    net._db.ref("copas/" + code).update({ status: "sorteado", chave: chave, sorteioAt: firebaseNow() })
      .then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };
  // resultado de um confronto: o primeiro a gravar manda (evita dois donos do mesmo jogo)
  net.gravarResultadoCopa = function (code, chaveId, res, cb) {
    var ref = net._db.ref("copas/" + code + "/res/" + chaveId);
    ref.transaction(function (cur) { return cur === null ? res : undefined; }, function (err, committed, snap) {
      cb && cb(!err && committed, snap ? snap.val() : null);
    });
  };
  net.sairCopa = function (code) {
    if (!net.me || !code) return;
    var ref = net._db.ref("copas/" + code);
    ref.once("value").then(function (s) {
      var v = s.val(); if (!v) return;
      if (v.host === net.me.uid && v.status === "lobby") ref.remove();
      else if (v.status === "lobby") ref.child("players/" + net.me.uid).remove();
    });
  };

  // ---- Partida Aleatória (matchmaking): acha um oponente na fila ----
  // fila de 1 vaga: quem chega e acha alguém esperando, "pega" e cria a sala;
  // quem chega e a vaga está vazia, espera até ser pego.
  net.findMatch = function (cbMatched, cbWaiting) {
    var db = net._db, wref = db.ref("matchmaking/waiting"), taken = null;
    wref.transaction(function (cur) {
      if (cur === null || cur.uid === net.me.uid) return { uid: net.me.uid, name: net.me.name, ts: firebaseNow() };
      taken = cur; return null; // pega o oponente e esvazia a vaga
    }, function (err, committed) {
      if (err) { cbMatched(null, null, err.message); return; }
      if (taken && taken.uid !== net.me.uid) {
        // peguei alguém -> crio a sala e aviso ele pela "assign"
        net.createMatch({ source: "club", mode: "random" }, function (code) {
          if (!code) { cbMatched(null, null, "erro ao criar sala"); return; }
          db.ref("matchmaking/assign/" + taken.uid).set({ code: code, ts: firebaseNow() });
          cbMatched(code, "host", null);
        });
      } else {
        // fiquei esperando -> escuto minha atribuição
        wref.onDisconnect().remove();
        var aref = db.ref("matchmaking/assign/" + net.me.uid);
        cbWaiting && cbWaiting();
        var h = aref.on("value", function (s) {
          var v = s.val();
          if (v && v.code) { aref.off("value", h); aref.remove(); wref.onDisconnect().cancel(); net._mmA = null; cbMatched(v.code, "guest", null); }
        });
        net._mmA = { ref: aref, h: h };
      }
    });
  };
  net.cancelFind = function () {
    var db = net._db;
    db.ref("matchmaking/waiting").transaction(function (cur) { if (cur && cur.uid === net.me.uid) return null; return cur; });
    if (net._mmA) { net._mmA.ref.off("value", net._mmA.h); net._mmA = null; }
    if (net.me) db.ref("matchmaking/assign/" + net.me.uid).remove();
    db.ref("matchmaking/waiting").onDisconnect().cancel();
  };

  // ---- Contas (login em qualquer aparelho para sincronizar as carreiras) ----
  function sha256hex(str) {
    try {
      var enc = new global.TextEncoder().encode(str);
      return global.crypto.subtle.digest("SHA-256", enc).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      });
    } catch (e) {
      // fallback simples (não-ideal, mas evita quebrar se subtle indisponível)
      var h = 0; for (var i = 0; i < str.length; i++) { h = (h * 31 + str.charCodeAt(i)) | 0; }
      return global.Promise.resolve("f" + (h >>> 0).toString(16));
    }
  }
  net.acctKey = function (email) { return acctKey(email); };
  function acctKey(email) { return String(email || "").trim().toLowerCase().replace(/[.#$\[\]\/]/g, ","); }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || "").trim()); }
  net.createAccount = function (email, pass, name, cb) {
    var e = String(email || "").trim().toLowerCase();
    if (!validEmail(e)) { cb(null, "Digite um e-mail válido."); return; }
    if ((pass || "").length < 4) { cb(null, "Senha: use ao menos 4 caracteres."); return; }
    var dn = (name || "").trim() || e.split("@")[0];
    var onUid = net.me ? net.me.uid : null, onNum = net.me ? net.me.number : null;
    sha256hex(e + ":" + pass + ":totalmatch").then(function (hash) {
      return net._db.ref("banned/" + acctKey(e)).once("value").then(function (bs) {
        if (bs.val()) { cb(null, "Este e-mail foi bloqueado pelo administrador e não pode criar conta."); return; }
        return hash;
      });
    }).then(function (hash) {
      if (!hash) return;
      var ref = net._db.ref("accounts/" + acctKey(e));
      ref.transaction(function (cur) { if (cur) return; return { pass: hash, email: e, name: dn, photo: null, onlineUid: onUid, onlineNumber: onNum, createdAt: firebaseNow() }; },
        function (err, committed) {
          if (err) { cb(null, err.message); return; }
          if (!committed) { cb(null, "Já existe uma conta com esse e-mail."); return; }
          // este aparelho passa a ser a identidade online da conta
          if (onUid) net.linkAccount({ uid: onUid, number: onNum, name: dn });
          net.sendAuthEmail(e, dn, "signup"); // aviso de segurança por e-mail
          cb({ email: e, name: dn, photo: null, onlineUid: onUid, onlineNumber: onNum }, null);
        });
    });
  };
  net.login = function (email, pass, cb) {
    var e = String(email || "").trim().toLowerCase();
    sha256hex(e + ":" + pass + ":totalmatch").then(function (hash) {
      net._db.ref("accounts/" + acctKey(e)).once("value").then(function (s) {
        var v = s.val();
        if (!v) { net._db.ref("banned/" + acctKey(e)).once("value").then(function (bs) { cb(null, bs.val() ? "Esta conta foi excluída pelo administrador." : "Conta não encontrada."); }).catch(function () { cb(null, "Conta não encontrada."); }); return; }
        if (v.pass !== hash) { cb(null, "Senha incorreta."); return; }
        var name = v.name || e.split("@")[0];
        // vincula a identidade online: se a conta já tem, adota-a; senão, adota a atual e grava
        if (v.onlineUid) {
          net.linkAccount({ uid: v.onlineUid, number: v.onlineNumber, name: name });
        } else if (net.me) {
          net.linkAccount({ uid: net.me.uid, number: net.me.number, name: name });
          net._db.ref("accounts/" + acctKey(e)).update({ onlineUid: net.me.uid, onlineNumber: net.me.number });
        }
        net.sendAuthEmail(e, name, "login"); // aviso de segurança por e-mail
        cb({ email: e, name: name, photo: v.photo || null, saves: v.saves || null, onlineUid: v.onlineUid || null }, null);
      }).catch(function (er) { cb(null, er.message); });
    });
  };
  net.cloudSaveProfile = function (email, prof, cb) {
    net._db.ref("accounts/" + acctKey(email)).update({ name: prof.name || "", photo: prof.photo || null, frame: prof.frame || null }).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };
  net.cloudSave = function (email, data, cb) {
    net._db.ref("accounts/" + acctKey(email) + "/saves").set(data).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };
  // sincronização v2: por edição e por chave (accounts/<conta>/sync/<edição>/<chave> = { t, v })
  net.syncRef = function (email, ed) { return net._db.ref("accounts/" + acctKey(email) + "/sync" + (ed ? "/" + ed : "")); };
  net.cloudPatch = function (email, patch, cb) {
    net._db.ref("accounts/" + acctKey(email)).update(patch).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };
  net.cloudLoad = function (email, cb) {
    net._db.ref("accounts/" + acctKey(email) + "/saves").once("value").then(function (s) { cb(s.val()); }).catch(function () { cb(null); });
  };

  /* ---- Total Ultimate online: elencos publicados, duelos e ranking ---- */
  // cada jogador publica o seu elenco; os outros podem enfrentá-lo mesmo offline
  net.utPublish = function (payload, cb) {
    if (!net.available || !net._db || !net.me) { cb && cb(false, "sem conexão"); return; }
    payload = payload || {};
    payload.uid = net.me.uid; payload.owner = net.me.name; payload.num = net.me.number;
    payload.ts = firebaseNow();
    net._db.ref("utsquads/" + net.me.uid).set(payload)
      .then(function () { cb && cb(true); })
      .catch(function (e) { cb && cb(false, e.message); });
  };
  net.utUnpublish = function (cb) {
    if (!net.available || !net._db || !net.me) { cb && cb(false); return; }
    net._db.ref("utsquads/" + net.me.uid).remove().then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  };
  net.utMine = function (cb) {
    if (!net.available || !net._db || !net.me) { cb(null); return; }
    net._db.ref("utsquads/" + net.me.uid).once("value").then(function (s) { cb(s.val()); }).catch(function () { cb(null); });
  };
  net.utList = function (limit, cb) {
    if (!net.available || !net._db) { cb([]); return; }
    net._db.ref("utsquads").limitToLast(limit || 60).once("value").then(function (snap) {
      var arr = [];
      snap.forEach(function (ch) { var v = ch.val(); if (v && v.xi) { v.uid = v.uid || ch.key; arr.push(v); } });
      cb(arr);
    }).catch(function () { cb([]); });
  };
  // ranking próprio do modo (vitórias no Ultimate online)
  net.utRecord = function (winnerUid, winnerName, loserUid, loserName) {
    if (!net.available || !net._db) return;
    var db = net._db;
    if (winnerUid) { db.ref("utrank/" + winnerUid + "/name").set(winnerName || "Jogador"); db.ref("utrank/" + winnerUid + "/wins").transaction(function (c) { return (c || 0) + 1; }); db.ref("utrank/" + winnerUid + "/played").transaction(function (c) { return (c || 0) + 1; }); }
    if (loserUid) { db.ref("utrank/" + loserUid + "/name").set(loserName || "Jogador"); db.ref("utrank/" + loserUid + "/played").transaction(function (c) { return (c || 0) + 1; }); }
  };
  net.utRanking = function (cb) {
    if (!net.available || !net._db) { cb([]); return; }
    net._db.ref("utrank").orderByChild("wins").limitToLast(30).once("value").then(function (snap) {
      var arr = [];
      snap.forEach(function (ch) { var v = ch.val(); arr.push({ uid: ch.key, name: v.name || "Jogador", wins: v.wins || 0, played: v.played || 0 }); });
      arr.sort(function (a, b) { return b.wins - a.wins || b.played - a.played; });
      cb(arr);
    }).catch(function () { cb([]); });
  };
  // duelo ao vivo: cada lado grava o seu elenco no nó da partida
  net.setMatchUt = function (code, side, payload) {
    if (!net.available || !net._db || !code) return;
    var patch = {}; patch[(side === "host" ? "host" : "guest") + "Ut"] = payload || null;
    net._db.ref("matches/" + code).update(patch);
  };

  TM.net = net;
})(window);
