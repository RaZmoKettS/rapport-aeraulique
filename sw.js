/* Service worker : fait fonctionner l'application sans réseau.
   POUR PUBLIER UNE MISE À JOUR : modifier index.html, puis CHANGER le numéro ci-dessous (v1 -> v2...). */
var V = "aai-rapport-v52";
var FILES = ["./", "index.html", "css/styles.css", "css/theme-pro.css", "css/accueil.css", "css/base-donnees.css", "css/controle.css", "css/historique.css", "css/transfert.css", "css/animation-export.css", "css/palette.css", "css/en-tete.css", "css/transitions.css", "img/peugeot-expert.png", "img/logo-aai.svg", "img/roue-av.png", "img/roue-ar.png", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-512-maskable.png", "apple-touch-icon.png", "js/vendor/jszip.min.js", "js/vendor/pdf.min.js", "js/vendor/pdf.worker.min.js", "js/donnees/ressources.js", "js/apercu/outils-pagination.js", "js/editeur/photos-legendes.js", "js/export/word-base.js", "js/donnees/rapport-mesure.js", "js/donnees/base-donnees.js", "js/apercu/rapport.js", "js/editeur/formulaire.js", "js/export/word-rapport.js", "js/donnees/rapport-intervention.js", "js/editeur/intervention.js", "js/editeur/base-donnees-ecran.js", "js/editeur/controle-periodique.js", "js/editeur/filtres.js",
  "js/editeur/calcul-debit.js", "js/editeur/navigation-parties.js", "js/editeur/import-initial.js", "js/app/ambiance-mode.js", "js/export/word-import.js", "js/app/accueil.js", "js/app/sauvegarde-demarrage.js", "js/app/historique.js", "js/app/transfert.js", "js/app/animation-export.js", "js/app/transitions.js", "js/editeur/aide-saisie.js", "css/aide-saisie.css"];

/* Installation : on télécharge TOUS les fichiers depuis le serveur (cache: "reload"
   = sans passer par le cache du navigateur, qui pourrait rendre d'anciens fichiers). */
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* Réponse depuis le cache de CETTE version (marche hors-ligne). On ne met plus
   à jour les fichiers un par un en arrière-plan : sinon l'appli pouvait mélanger
   des fichiers de 2 versions. Une nouvelle version arrive d'un bloc, en changeant V. */
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(r).then(function (res) {
        if (res && res.ok) c.put(r, res.clone());
        return res;
      }).catch(function () {
        return r.mode === "navigate" ? c.match("index.html") : Response.error();
      });
    });
  }));
});

/* La page demande « version » : on répond avec le nom du cache (affiché sur l'accueil) */
self.addEventListener("message", function (e) {
  if (e.data === "version" && e.source) e.source.postMessage({ version: V });
});
