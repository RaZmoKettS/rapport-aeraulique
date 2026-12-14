/* Service worker : fait fonctionner l'application sans réseau.
   POUR PUBLIER UNE MISE À JOUR : modifier index.html, puis CHANGER le numéro ci-dessous (v1 -> v2...). */
var V = "aai-rapport-v26";
var FILES = ["./", "index.html", "css/styles.css", "css/theme-pro.css", "css/accueil.css", "css/base-appareils.css", "css/historique.css", "css/animation-export.css", "css/controle.css", "img/peugeot-expert.png", "img/logo-aai.svg", "img/roue-av.png", "img/roue-ar.png", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-512-maskable.png", "apple-touch-icon.png", "js/vendor/jszip.min.js", "js/vendor/pdf.min.js", "js/vendor/pdf.worker.min.js", "js/donnees/ressources.js", "js/apercu/outils-pagination.js", "js/editeur/photos-legendes.js", "js/export/word-base.js", "js/donnees/rapport-mesure.js", "js/donnees/base-appareils.js", "js/apercu/rapport.js", "js/editeur/formulaire.js", "js/export/word-rapport.js", "js/donnees/rapport-intervention.js", "js/editeur/intervention.js", "js/editeur/controle-periodique.js", "js/editeur/base-appareils-ecran.js", "js/app/ambiance-mode.js", "js/export/word-import.js", "js/app/accueil.js", "js/app/sauvegarde-demarrage.js", "js/app/historique.js", "js/app/animation-export.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* Réponse immédiate depuis le cache (marche hors-ligne) ; en parallèle, mise à jour du cache si le réseau répond. */
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(r).then(function (res) { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(function () { return null; });
      if (hit) { e.waitUntil(net); return hit; }
      return net.then(function (res) {
        if (res) return res;
        return r.mode === "navigate" ? c.match("index.html") : Response.error();
      });
    });
  }));
});
