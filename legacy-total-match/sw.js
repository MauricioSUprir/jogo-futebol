/* Total Match — service worker (app instalável + offline) */
var CACHE = "total-match-v405";
/* Concha do app: caminhos base (sem ?v=) — combinados por ignoreSearch. */
var SHELL = [
  "./", "./index.html", "./manifest.webmanifest",
  "assets/logo.png",
  "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon-maskable-512.png",
  "css/styles.css",
  "assets/fontes/inter-400.woff2", "assets/fontes/inter-500.woff2", "assets/fontes/inter-600.woff2",
  "assets/fontes/inter-700.woff2", "assets/fontes/inter-800.woff2", "assets/fontes/inter-900.woff2",
  "js/vendor/qrcode.js",
  "js/icones.js", "js/cenas.js", "js/rng.js", "js/data.js", "assets/fisico.js", "js/placeholders.js", "js/storage.js", "js/notify.js",
  "js/engine.js", "js/ui.js", "js/settings.js", "js/saves.js", "js/quick.js", "js/penaltis3d.js", "js/livre3d.js",
  "js/competitions.js", "js/coach.js", "js/carreira.js", "js/desempregado.js", "js/selecao.js", "js/rae.js", "js/rae-mercado.js", "js/director.js", "js/saf.js", "js/finance.js", "js/preseason.js", "js/disputa.js", "js/offers.js", "js/worldleagues.js", "js/build.js", "js/ultimate.js", "js/ut-modos.js", "js/ut-evolucoes.js", "js/ut-temporada.js", "js/ut-dme.js", "js/ut-draft.js", "js/ut-mercado.js", "js/utonline.js", "js/arena.js",
  "js/compmode.js", "js/tournament.js", "js/groupcomp.js", "js/matchview.js", "js/tm3d.js", "js/pitch2d.js", "js/scout.js",
  "js/net.js", "js/fairplay.js", "js/online.js", "js/online3d.js", "js/sala3d.js", "js/copa.js", "js/leilao.js", "js/leilao-camp.js", "js/leilao-rede.js", "js/leilao-sessao.js", "js/leilao-tela.js", "js/account.js", "js/coins.js", "js/news.js", "js/newsroom.js", "js/messenger.js", "js/social.js", "js/editor.js", "js/app.js",
  "assets/estadios/st-10287243.jpg", "assets/estadios/st-10463656.jpg", "assets/estadios/st-1171084.jpg",
  "assets/estadios/st-17071576.jpg", "assets/estadios/st-17779076.jpg", "assets/estadios/st-270085.jpg",
  "assets/estadios/st-30651230.jpg", "assets/estadios/st-399187.jpg", "assets/estadios/st-6295431.jpg",
  "assets/estadios/st-34304582.jpg"
];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    // adiciona um a um p/ não falhar tudo se um recurso faltar
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // só cuidamos do próprio site; Firebase/CDNs seguem direto pela rede
  if (url.origin !== self.location.origin) return;
  // o motor 3D (golaco/; o antigo futebol3d/ de reserva) vai direto pela rede: arquivos grandes (corpo, rostos, captura de
  // movimento) que não cabem no cache e que, sem internet, não servem (o three.js vem de CDN)
  if (url.pathname.indexOf("/futebol3d/") >= 0 || url.pathname.indexOf("/golaco/") >= 0) return;

  // Rede primeiro (fresco quando online); cache como reserva offline.
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200 && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        // navegação offline sem cache exato -> devolve o index em cache
        if (req.mode === "navigate") return caches.match("./index.html", { ignoreSearch: true });
        return Response.error();
      });
    })
  );
});
