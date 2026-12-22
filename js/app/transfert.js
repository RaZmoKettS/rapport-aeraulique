/* ==========================================================================
   TRANSFERT TABLETTE ↔ PC
   --------------------------------------------------------------------------
   Bouton « 📤 » (en haut) et « Transférer un rapport » (accueil). Il ouvre une
   fenêtre avec deux parties :

   ENVOYER : un appui sur le rapport à envoyer. Le brouillon (mise en service
   ou intervention) + la Base de données partent dans UN fichier « .aai », à
   enregistrer où l'on veut : dossier réseau ou OneDrive de l'entreprise
   (« Enregistrer dans Fichiers » sur iPad), mail, clé USB…

   RECEVOIR : on ouvre ce fichier sur l'autre appareil (bouton, ou glisser le
   fichier sur la page) et le brouillon est repris tel quel, photos comprises.
   Le brouillon déjà présent du même type est d'abord rangé dans l'historique :
   rien n'est perdu.

   PC (Edge / Chrome) : l'appli peut retenir un dossier (par ex. le dossier
   réseau). L'envoi y écrit le fichier directement, et « Reprendre le dernier
   rapport » ouvre le fichier .aai le plus récent en un clic.

   ⚠ Le fichier n'est PAS chiffré (choix de l'utilisateur : pas de mot de passe).
   Il contient le rapport en clair, comme le Word exporté : le ranger dans un
   dossier dont l'accès est limité. Le nom du fichier ne contient ni client
   ni site.

   CONTENU DU FICHIER (texte JSON) :
   {app:"aai-transfert", v:1, saveV, t, m, state, bdd}
   ========================================================================== */
(function () {
"use strict";

var APP = "aai-transfert", VERSION = 1;
var CLE_DOSSIER = "aai-transfert-dossier";   // dossier retenu (PC), rangé dans IndexedDB
var EST_TRANSFERT = /\.aai(\.txt)?$/i;      // noms acceptés : .aai (PC) et .aai.txt (tablette)
var NOMS = { mesure: "Mise en service", interv: "Intervention" };

var fenetre = null;   // la fenêtre (créée à la première ouverture)
var pret = null;      // fichier prêt à enregistrer : {blob, nom}
var dossier = null;   // FileSystemDirectoryHandle retenu, ou null
var peutDossier = typeof window.showDirectoryPicker === "function";

function say(m) { if (typeof toast === "function") toast(m); else alert(m); }
function html(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}
function deux(n) { return ("0" + n).slice(-2); }

/* Lit un fichier .aai : renvoie {o} ou {err: "format" | "version" | "abime"} */
async function lireFichier(fichier) {
  var o;
  try { o = JSON.parse(await fichier.text()); } catch (e) { return { err: "format" }; }
  if (!o || o.app !== APP) return { err: "format" };
  if (o.v > VERSION || o.saveV > SAVE_V) return { err: "version" };
  if (!o.state || !okState(o.state)) return { err: "abime" };
  return { o: o };
}


/* --------------------------------------------------------------------------
   2. CONTENU DU FICHIER
   -------------------------------------------------------------------------- */
function brouillon(m) {
  try { var o = JSON.parse(SLOTS[m]); return o && o.v === SAVE_V && okState(o.state) && slotOf(o.state.mode) === m ? o : null; } catch (e) { return null; }
}

/* Les listes de la Base de données réellement enregistrées sur cet appareil */
function lireBdd() {
  var b = {};
  Object.keys(BDD_LISTES).forEach(function (nom) {
    try { var t = localStorage.getItem(BDD_LISTES[nom].cle); if (t) b[nom] = JSON.parse(t); } catch (e) {}
  });
  return b;
}

function nomFichier(m) {
  var d = new Date();
  return "transfert-AAI-" + (m === "interv" ? "intervention" : "mise-en-service") + "-" + d.getFullYear() + "-" + deux(d.getMonth() + 1) + "-" + deux(d.getDate())
    + "-" + deux(d.getHours()) + "h" + deux(d.getMinutes()) + (NEEDTAP ? ".aai.txt" : ".aai");
}

function etiquette(m) {
  var o = brouillon(m), I = (o && o.state.info) || {};
  var qui = [I.client, I.site].map(function (x) { return String(x || "").trim(); }).filter(Boolean).join(" · ");
  return NOMS[m] + (qui ? " · " + qui : "");
}


/* --------------------------------------------------------------------------
   3. DOSSIER RETENU (PC : Edge / Chrome seulement)
   -------------------------------------------------------------------------- */
function lireDossier(cb) {
  if (!peutDossier) { cb(null); return; }
  kvGet(CLE_DOSSIER, function (h) { dossier = h && typeof h === "object" && h.kind === "directory" ? h : null; cb(dossier); });
}

async function autorise(h) {
  var opt = { mode: "readwrite" };
  try {
    if ((await h.queryPermission(opt)) === "granted") return true;
    return (await h.requestPermission(opt)) === "granted";
  } catch (e) { return false; }
}

async function choisirDossier() {
  try {
    var h = await window.showDirectoryPicker({ id: "aai-transfert", mode: "readwrite" });
    dossier = h;
    kvSet(CLE_DOSSIER, h, function () {});
    dessiner();
    say("Dossier retenu : « " + h.name + " »");
  } catch (e) { /* annulé */ }
}

async function dernierDuDossier() {
  if (!dossier) return;
  if (!(await autorise(dossier))) { say("Accès au dossier refusé."); return; }
  var mieux = null;
  try {
    for await (var h of dossier.values()) {
      if (h.kind !== "file" || !EST_TRANSFERT.test(h.name)) continue;
      var f = await h.getFile();
      if (!mieux || f.lastModified > mieux.lastModified) mieux = f;
    }
  } catch (e) { say("Lecture du dossier impossible (réseau coupé ?)."); return; }
  if (!mieux) { say("Aucun fichier de transfert (.aai) dans « " + dossier.name + " »."); return; }
  fermer();
  recevoir(mieux);
}

async function ecrireDansDossier() {
  if (!dossier || !pret) return;
  if (!(await autorise(dossier))) { say("Accès au dossier refusé."); return; }
  try {
    var fh = await dossier.getFileHandle(pret.nom, { create: true });
    var w = await fh.createWritable();
    await w.write(pret.blob); await w.close();
    say("Enregistré dans « " + dossier.name + " »");
    fermer();
  } catch (e) { say("Écriture impossible dans le dossier (réseau coupé ?)."); }
}


/* --------------------------------------------------------------------------
   4. ENVOYER (un appui : le fichier est fabriqué tout de suite, sans attente,
   pour que la feuille de partage de l'iPad s'ouvre dans le même geste)
   -------------------------------------------------------------------------- */
function envoyer(m) {
  if (typeof flushSave === "function") flushSave();
  var o = brouillon(m);
  if (!o) { say("Aucun brouillon " + NOMS[m] + " sur cet appareil."); return; }
  var texte = JSON.stringify({ app: APP, v: VERSION, saveV: SAVE_V, t: Date.now(), m: m, state: o.state, bdd: lireBdd() });
  /* Tablette / téléphone : fichier texte (.aai.txt, text/plain). Android ne propose
     Outlook, Gmail… dans le partage que pour des types connus : avec un type
     inconnu, il n'affichait que Google Wallet, Samsung Health… */
  pret = { blob: new Blob([texte], { type: NEEDTAP ? "text/plain" : "application/octet-stream" }), nom: nomFichier(m) };
  if (dossier) { ecrireDansDossier(); return; }   // PC : directement dans le dossier retenu
  partager(pret, m);
  fermer();
}

/* Tablette / téléphone : feuille de partage (Mail, Fichiers, OneDrive, Teams…).
   Le titre devient l'objet du mail. Sinon (ordinateur) : téléchargement. */
function partager(f, m) {
  if (navigator.canShare && navigator.share) {
    try {
      var fi = new File([f.blob], f.nom, { type: f.blob.type });
      if (navigator.canShare({ files: [fi] })) {
        navigator.share({ files: [fi], title: "Rapport AAI · " + etiquette(m), text: "Rapport à reprendre dans l'appli AAI (📤 > Ouvrir un fichier de transfert)." })
          .catch(function (e) { if (!e || e.name !== "AbortError") saveBlob(f.blob, f.nom, false); });
        return;
      }
    } catch (e) {}
  }
  saveBlob(f.blob, f.nom, false);
}


/* --------------------------------------------------------------------------
   5. RECEVOIR
   -------------------------------------------------------------------------- */
async function recevoir(fichier) {
  var r;
  try { r = await lireFichier(fichier); } catch (e) { r = { err: "abime" }; }
  var msg = {
    format: "« " + fichier.name + " » n'est pas un fichier de transfert de l'appli.",
    version: "Ce fichier vient d'une version plus récente de l'appli : mettez l'appli à jour (fermer et rouvrir avec du réseau).",
    abime: "Les données de ce fichier sont abîmées : ouverture impossible."
  };
  if (r.err) { alert(msg[r.err]); return; }
  var o = r.o, m = slotOf(o.state.mode);

  /* Base de données : seulement si elle diffère, et avec accord */
  var bdd = o.bdd || {}, ici = lireBdd();
  var change = Object.keys(bdd).filter(function (nom) { return BDD_LISTES[nom] && JSON.stringify(bdd[nom]) !== JSON.stringify(ici[nom]); });
  if (change.length && confirm("La Base de données de la tablette est différente de celle de cet appareil ("
    + change.map(function (n) { return BDD_LISTES[n].titre; }).join(", ") + ").\n\nLa remplacer par celle du fichier ?\n(Annuler = garder celle de cet appareil.)")) {
    change.forEach(function (nom) { bddEcrire(nom, bdd[nom]); });
  }

  if (typeof flushSave === "function") flushSave();
  NOSAVE = true;   // la page en cours ne doit plus écraser le brouillon qu'on va écrire
  /* le brouillon déjà présent est rangé dans l'historique (js/app/historique.js) : rien n'est perdu */
  histArchiverBrouillon(m, function () {
    var j = JSON.stringify({ v: SAVE_V, t: Date.now(), state: o.state });
    SLOTS[m] = j;
    kvSet(slotKey(m), j, function (ok) {
      if (!ok) { NOSAVE = false; alert("Mémoire pleine : le rapport n'a pas pu être enregistré sur cet appareil."); return; }
      var d = new Date(o.t);
      try { sessionStorage.setItem("aai-trf-ok", "✓ " + NOMS[m] + " repris (envoyé le " + deux(d.getDate()) + "/" + deux(d.getMonth() + 1) + " à " + deux(d.getHours()) + ":" + deux(d.getMinutes()) + ")"); } catch (e) {}
      location.hash = "#" + (m === "interv" ? "intervention" : "mesure");
      location.reload();
    });
  });
}

/* Message après rechargement */
try { var okMsg = sessionStorage.getItem("aai-trf-ok"); if (okMsg) { sessionStorage.removeItem("aai-trf-ok"); setTimeout(function () { say(okMsg); }, 1500); } } catch (e) {}


/* --------------------------------------------------------------------------
   6. LA FENÊTRE
   -------------------------------------------------------------------------- */
function creer() {
  fenetre = document.createElement("div");
  fenetre.id = "transfert";
  fenetre.innerHTML = '<div class="trf-box" role="dialog" aria-label="Transférer un rapport"></div>';
  document.body.appendChild(fenetre);
  fenetre.addEventListener("click", function (e) {
    if (e.target === fenetre) { fermer(); return; }
    var b = e.target.closest("[data-trf]");
    if (!b) return;
    var a = b.getAttribute("data-trf");
    if (a === "fermer") fermer();
    else if (a === "envoyer") envoyer(b.getAttribute("data-m"));
    else if (a === "fichier") choisirFichier();
    else if (a === "dossier-choisir") choisirDossier();
    else if (a === "dossier-oublier") { kvDel(CLE_DOSSIER, function () {}); dossier = null; dessiner(); }
    else if (a === "dossier-dernier") dernierDuDossier();
  });
  fenetre.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });
}

function dessiner() {
  if (!fenetre) return;
  var ms = ["mesure", "interv"].filter(function (m) { return brouillon(m); });
  var cur = typeof state !== "undefined" && document.body.getAttribute("data-page") === "app" ? slotOf(state.mode) : null;
  if (cur) ms.sort(function (a, b) { return (b === cur) - (a === cur); });   // le rapport ouvert en premier
  var h = '<div class="trf-tete"><b>📤 Transférer un rapport</b><button class="sec" type="button" data-trf="fermer">Fermer</button></div>'
    + '<section><h4>Envoyer</h4>'
    + (ms.length
      ? '<div class="trf-btns">' + ms.map(function (m) {
          return '<button class="exp" type="button" data-trf="envoyer" data-m="' + m + '">📤 ' + (NEEDTAP ? "Partager : " : "Envoyer : ") + html(etiquette(m)) + "</button>";
        }).join("") + "</div>"
        + '<p class="hint">' + (dossier
          ? "Le fichier est enregistré directement dans « " + html(dossier.name) + " »."
          : (NEEDTAP ? "Choisissez Mail pour l'envoyer par mail, ou « Enregistrer dans Fichiers » pour le dossier réseau. " : "")
            + "Le rapport et la Base de données partent ensemble dans un fichier .aai.") + "</p>"
      : '<p class="hint">Aucun brouillon sur cet appareil.</p>')
    + "</section>"
    + '<section><h4>Reprendre un rapport envoyé</h4><div class="trf-btns">'
    + (peutDossier && dossier ? '<button class="exp" type="button" data-trf="dossier-dernier">⏱ Reprendre le dernier rapport de « ' + html(dossier.name) + " »</button>" : "")
    + '<button class="' + (dossier ? "sec" : "exp") + '" type="button" data-trf="fichier">📂 Ouvrir un fichier de transfert…</button>'
    + "</div>"
    + '<p class="hint">Vous pouvez aussi glisser le fichier .aai sur la page. Le brouillon déjà présent est rangé dans l\'historique avant d\'être remplacé.</p>'
    + (peutDossier
      ? '<p class="hint">' + (dossier
          ? 'Dossier retenu : « ' + html(dossier.name) + ' ». <button class="sec trf-lien" type="button" data-trf="dossier-choisir">Changer</button> <button class="sec trf-lien" type="button" data-trf="dossier-oublier">Oublier</button>'
          : '<button class="sec" type="button" data-trf="dossier-choisir">📁 Retenir un dossier (réseau, OneDrive…)</button> : ensuite, envoi et reprise en un clic.') + "</p>"
      : "")
    + "</section>";
  fenetre.querySelector(".trf-box").innerHTML = h;
}

function ouvrir() {
  if (!fenetre) creer();
  if (typeof flushSave === "function") flushSave();
  dessiner();
  lireDossier(dessiner);
  fenetre.classList.add("on");
}
function fermer() {
  if (fenetre) fenetre.classList.remove("on");
  pret = null;
}

/* Sélecteur de fichier (sans filtre : l'iPad grise les extensions qu'il ne connaît pas) */
var entree = document.createElement("input");
entree.type = "file"; entree.hidden = true;
document.body.appendChild(entree);
entree.addEventListener("change", function () {
  var f = entree.files && entree.files[0];
  if (f) window.ouvrirTransfert(f);
});
function choisirFichier() { entree.value = ""; entree.click(); }

/* Appelé aussi par le glisser-déposer (js/export/word-import.js) */
window.ouvrirTransfert = function (f) {
  if (!f) return;
  if (!EST_TRANSFERT.test(f.name)) { say("Choisissez un fichier de transfert (.aai)."); return; }
  fermer();
  recevoir(f);
};

document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-trf-ouvrir]");
  if (!b) return;
  e.preventDefault();
  /* Tablette, dans un rapport : le bouton « Partager » du haut partage directement ce rapport */
  if (b.id === "btrf" && NEEDTAP && document.body.getAttribute("data-page") === "app" && typeof state !== "undefined") { envoyer(slotOf(state.mode)); return; }
  ouvrir();
});

})();
