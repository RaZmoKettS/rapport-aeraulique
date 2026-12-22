/* ==========================================================================
   TRANSFERT TABLETTE ↔ PC (fichier chiffré par mot de passe)
   --------------------------------------------------------------------------
   Bouton « 📤 Transférer » (en haut et sur l'accueil). Il ouvre une fenêtre
   avec deux parties :

   ENVOYER : un brouillon (mise en service ou intervention) + la Base de données
   sont rangés dans UN fichier « .aai », chiffré avec un mot de passe choisi au
   moment de l'envoi. On l'enregistre ensuite où l'on veut : OneDrive / Teams de
   l'entreprise, mail, dossier réseau (app Fichiers de l'iPad), clé USB…

   RECEVOIR : on ouvre ce fichier sur l'autre appareil (bouton, ou glisser le
   fichier sur la page), on tape le mot de passe, et le brouillon est repris
   tel quel, photos comprises. Le brouillon déjà présent du même type est
   d'abord rangé dans l'historique : rien n'est perdu.

   PC (Edge / Chrome) : l'appli peut retenir un dossier (par ex. le dossier
   réseau). « Enregistrer dans le dossier » y écrit le fichier directement, et
   « Reprendre le dernier rapport » ouvre le fichier .aai le plus récent.

   SÉCURITÉ
   - Chiffrement AES-GCM 256 bits, clé tirée du mot de passe par PBKDF2-SHA256
     (600 000 tours, sel aléatoire). Tout se fait dans le navigateur (WebCrypto).
   - Le mot de passe n'est enregistré nulle part (ni sur l'appareil, ni dans le
     code, ni sur GitHub). Mot de passe perdu = fichier illisible pour toujours ;
     le rapport reste sur l'appareil qui l'a envoyé, il suffit de le renvoyer.
   - Le nom du fichier ne contient ni client ni site.

   FORMAT DU FICHIER
   1re ligne : en-tête JSON en clair {app, v, iter, sel, iv, gz} puis « \n »,
   puis les données chiffrées. L'en-tête est authentifié (données associées
   AES-GCM) : le modifier rend le fichier illisible.
   Contenu déchiffré : {app:"aai-transfert", v:1, saveV, t, m, state, bdd}.
   ========================================================================== */
(function () {
"use strict";

var APP = "aai-transfert", VERSION = 1, ITER = 600000, MDP_MIN = 6;
var CLE_DOSSIER = "aai-transfert-dossier";   // dossier retenu (PC), rangé dans IndexedDB
var NOMS = { mesure: "Mise en service", interv: "Intervention" };

var fenetre = null;   // la fenêtre (créée à la première ouverture)
var pret = null;      // fichier prêt à enregistrer : {blob, nom}
var recu = null;      // fichier choisi, en attente du mot de passe : File
var dossier = null;   // FileSystemDirectoryHandle retenu, ou null
var peutDossier = typeof window.showDirectoryPicker === "function";

function say(m) { if (typeof toast === "function") toast(m); else alert(m); }
function html(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}
function deux(n) { return ("0" + n).slice(-2); }
function poids(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round(n / 1024)) + " ko"; }


/* --------------------------------------------------------------------------
   1. CHIFFREMENT
   -------------------------------------------------------------------------- */
function versB64(u8) { var s = ""; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
function deB64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }

async function cle(mdp, sel, iter) {
  var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(mdp), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sel, iterations: iter },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/* gzip si le navigateur sait le faire (les photos en base64 se compressent un peu) */
async function passer(octets, flux) {
  return new Uint8Array(await new Response(new Blob([octets]).stream().pipeThrough(flux)).arrayBuffer());
}

async function chiffrer(objet, mdp) {
  var octets = new TextEncoder().encode(JSON.stringify(objet));
  var gz = typeof CompressionStream === "function";
  if (gz) octets = await passer(octets, new CompressionStream("gzip"));
  var sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  var tete = new TextEncoder().encode(JSON.stringify({ app: APP, v: VERSION, iter: ITER, sel: versB64(sel), iv: versB64(iv), gz: gz }));
  var k = await cle(mdp, sel, ITER);
  var chiffre = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: tete }, k, octets);
  return new Blob([tete, new Uint8Array([10]), chiffre], { type: "application/octet-stream" });
}

/* Renvoie {o} ou {err: "format" | "mdp" | "navigateur" | "abime"} */
async function dechiffrer(fichier, mdp) {
  var tout = new Uint8Array(await fichier.arrayBuffer());
  var fin = tout.indexOf(10);
  if (fin < 0 || fin > 2000) return { err: "format" };
  var tete = tout.subarray(0, fin), h;
  try { h = JSON.parse(new TextDecoder().decode(tete)); } catch (e) { return { err: "format" }; }
  if (!h || h.app !== APP || !h.sel || !h.iv) return { err: "format" };
  if (h.v > VERSION) return { err: "version" };
  if (h.gz && typeof DecompressionStream !== "function") return { err: "navigateur" };
  var octets;
  try {
    var k = await cle(mdp, deB64(h.sel), h.iter || ITER);
    octets = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(h.iv), additionalData: tete }, k, tout.subarray(fin + 1)));
  } catch (e) { return { err: "mdp" }; }   // mauvais mot de passe (ou fichier modifié)
  try {
    if (h.gz) octets = await passer(octets, new DecompressionStream("gzip"));
    var o = JSON.parse(new TextDecoder().decode(octets));
    if (!o || o.app !== APP || !o.state || !okState(o.state)) return { err: "abime" };
    return { o: o };
  } catch (e) { return { err: "abime" }; }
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
    + "-" + deux(d.getHours()) + "h" + deux(d.getMinutes()) + ".aai";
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
      if (h.kind !== "file" || !/\.aai$/i.test(h.name)) continue;
      var f = await h.getFile();
      if (!mieux || f.lastModified > mieux.lastModified) mieux = f;
    }
  } catch (e) { say("Lecture du dossier impossible (réseau coupé ?)."); return; }
  if (!mieux) { say("Aucun fichier de transfert (.aai) dans « " + dossier.name + " »."); return; }
  demanderMdp(mieux);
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
   4. ENVOYER
   -------------------------------------------------------------------------- */
async function preparer(m) {
  var a = champ("trf-mdp1"), b = champ("trf-mdp2");
  if (a.length < MDP_MIN) { erreur("envoi", "Mot de passe trop court : " + MDP_MIN + " caractères minimum."); return; }
  if (a !== b) { erreur("envoi", "Les deux mots de passe ne sont pas identiques."); return; }
  if (typeof flushSave === "function") flushSave();
  var o = brouillon(m);
  if (!o) { erreur("envoi", "Aucun brouillon " + NOMS[m] + " sur cet appareil."); return; }
  attente(true, "Chiffrement…");
  try {
    var blob = await chiffrer({ app: APP, v: VERSION, saveV: SAVE_V, t: Date.now(), m: m, state: o.state, bdd: lireBdd() }, a);
    pret = { blob: blob, nom: nomFichier(m), m: m };
    vue("pret");
  } catch (e) {
    erreur("envoi", "Chiffrement impossible sur ce navigateur.");
  }
  attente(false);
}


/* --------------------------------------------------------------------------
   5. RECEVOIR
   -------------------------------------------------------------------------- */
function demanderMdp(fichier) {
  recu = fichier;
  ouvrir();
  vue("mdp");
}

async function recevoir() {
  if (!recu) return;
  var mdp = champ("trf-mdp3");
  if (!mdp) { erreur("mdp", "Tapez le mot de passe choisi à l'envoi."); return; }
  attente(true, "Déchiffrement…");
  var r;
  try { r = await dechiffrer(recu, mdp); } catch (e) { r = { err: "abime" }; }
  attente(false);
  var msg = {
    format: "Ce fichier n'est pas un fichier de transfert de l'appli.",
    version: "Ce fichier vient d'une version plus récente de l'appli : mettez l'appli à jour.",
    navigateur: "Ce navigateur est trop ancien pour lire ce fichier : mettez-le à jour.",
    mdp: "Mot de passe incorrect (ou fichier modifié).",
    abime: "Les données de ce fichier sont abîmées : ouverture impossible."
  };
  if (r.err) { erreur("mdp", msg[r.err]); return; }
  var o = r.o, m = slotOf(o.state.mode);
  if (o.saveV > SAVE_V) { erreur("mdp", msg.version); return; }

  var d = new Date(o.t);
  if (!confirm("Reprendre ce rapport ?\n\n" + NOMS[m] + " envoyé le " + deux(d.getDate()) + "/" + deux(d.getMonth() + 1) + " à " + deux(d.getHours()) + ":" + deux(d.getMinutes())
    + "\n\nLe brouillon " + NOMS[m] + " de cet appareil sera rangé dans l'historique (accueil), puis remplacé.")) return;

  /* Base de données : seulement si elle diffère, et avec accord */
  var bdd = o.bdd || {}, ici = lireBdd();
  var change = Object.keys(bdd).filter(function (nom) { return BDD_LISTES[nom] && JSON.stringify(bdd[nom]) !== JSON.stringify(ici[nom]); });
  if (change.length && confirm("La Base de données du fichier est différente de celle de cet appareil ("
    + change.map(function (n) { return BDD_LISTES[n].titre; }).join(", ") + ").\n\nLa remplacer par celle du fichier ?\n(Annuler = garder celle de cet appareil.)")) {
    change.forEach(function (nom) { bddEcrire(nom, bdd[nom]); });
  }

  if (typeof flushSave === "function") flushSave();
  NOSAVE = true;   // la page en cours ne doit plus écraser le brouillon qu'on va écrire
  histArchiverBrouillon(m, function () {
    var j = JSON.stringify({ v: SAVE_V, t: Date.now(), state: o.state });
    SLOTS[m] = j;
    kvSet(slotKey(m), j, function (ok) {
      if (!ok) { NOSAVE = false; alert("Mémoire pleine : le rapport n'a pas pu être enregistré sur cet appareil."); return; }
      try { sessionStorage.setItem("aai-trf-ok", "1"); } catch (e) {}
      location.hash = "#" + (m === "interv" ? "intervention" : "mesure");
      location.reload();
    });
  });
}

/* Message après rechargement */
try { if (sessionStorage.getItem("aai-trf-ok")) { sessionStorage.removeItem("aai-trf-ok"); setTimeout(function () { say("✓ Rapport transféré repris"); }, 1500); } } catch (e) {}


/* --------------------------------------------------------------------------
   6. LA FENÊTRE
   -------------------------------------------------------------------------- */
function champ(id) { var e = document.getElementById(id); return e ? e.value : ""; }
function erreur(zone, t) { var e = fenetre && fenetre.querySelector('[data-trf-err="' + zone + '"]'); if (e) e.textContent = t || ""; }
function attente(on, t) {
  if (!fenetre) return;
  fenetre.classList.toggle("trf-occupe", !!on);
  var e = fenetre.querySelector(".trf-attente"); if (e) e.textContent = on ? t : "";
}
function vue(v) { if (fenetre) { fenetre.setAttribute("data-vue", v); dessiner(); } }

function creer() {
  fenetre = document.createElement("div");
  fenetre.id = "transfert";
  fenetre.setAttribute("data-vue", "menu");
  fenetre.innerHTML = '<div class="trf-box" role="dialog" aria-label="Transférer un rapport"></div>';
  document.body.appendChild(fenetre);
  fenetre.addEventListener("click", function (e) {
    if (e.target === fenetre) { fermer(); return; }
    var b = e.target.closest("[data-trf]");
    if (!b || fenetre.classList.contains("trf-occupe")) return;
    var a = b.getAttribute("data-trf");
    if (a === "fermer") fermer();
    else if (a === "retour") { recu = null; pret = null; vue("menu"); }
    else if (a === "envoyer") preparer(b.getAttribute("data-m"));
    else if (a === "partager") { if (pret) saveBlob(pret.blob, pret.nom, true); }
    else if (a === "dossier-ecrire") ecrireDansDossier();
    else if (a === "fichier") choisirFichier();
    else if (a === "dossier-choisir") choisirDossier();
    else if (a === "dossier-dernier") dernierDuDossier();
    else if (a === "ouvrir") recevoir();
  });
  fenetre.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { fermer(); return; }
    if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
    e.preventDefault();
    if (e.target.id === "trf-mdp3") recevoir();
    else if (e.target.id === "trf-mdp1") { var c = document.getElementById("trf-mdp2"); if (c) c.focus(); }
    else if (e.target.id === "trf-mdp2") { var p = fenetre.querySelector('[data-trf="envoyer"]'); if (p) p.click(); }
  });
}

function dessiner() {
  if (!fenetre) return;
  var v = fenetre.getAttribute("data-vue"), h = "";
  var tete = function (t) { return '<div class="trf-tete"><b>' + t + '</b><button class="sec" type="button" data-trf="fermer">Fermer</button></div>'; };

  if (v === "pret") {
    h = tete("📤 Fichier prêt")
      + '<p class="trf-ok">✓ <b>' + html(pret.nom) + "</b> · " + poids(pret.blob.size) + ", chiffré</p>"
      + '<p class="hint">Enregistrez-le où l\'autre appareil pourra le retrouver : dossier réseau ou OneDrive de l\'entreprise (« Enregistrer dans Fichiers » sur iPad), mail pro, clé USB…</p>'
      + '<div class="trf-btns"><button class="exp" type="button" data-trf="partager">Enregistrer / partager le fichier</button>'
      + (dossier ? '<button class="exp" type="button" data-trf="dossier-ecrire">Enregistrer dans « ' + html(dossier.name) + " »</button>" : "")
      + '<button class="sec" type="button" data-trf="retour">Retour</button></div>';
  } else if (v === "mdp") {
    h = tete("📥 Ouvrir un transfert")
      + '<p>Fichier : <b>' + html(recu ? recu.name : "") + "</b></p>"
      + '<label class="trf-champ">Mot de passe choisi à l\'envoi<input type="password" id="trf-mdp3" autocomplete="off"></label>'
      + '<p class="trf-err" data-trf-err="mdp"></p>'
      + '<div class="trf-btns"><button class="exp" type="button" data-trf="ouvrir">Ouvrir le rapport</button><button class="sec" type="button" data-trf="retour">Retour</button></div>';
  } else {
    var ms = ["mesure", "interv"].filter(function (m) { return brouillon(m); });
    var cur = typeof state !== "undefined" && document.body.getAttribute("data-page") === "app" ? slotOf(state.mode) : null;
    if (cur) ms.sort(function (a, b) { return (b === cur) - (a === cur); });   // le rapport ouvert en premier
    h = tete("📤 Transférer un rapport")
      + '<section><h4>Envoyer vers un autre appareil</h4>'
      + (ms.length
        ? '<p class="hint">Le brouillon et la Base de données sont rangés dans un fichier chiffré. Choisissez un mot de passe : il sera demandé à l\'ouverture. Il n\'est enregistré nulle part : <b>s\'il est perdu, le fichier ne pourra plus être ouvert</b> (le rapport reste sur cet appareil, il suffira de le renvoyer).</p>'
          + '<div class="trf-mdp"><label class="trf-champ">Mot de passe<input type="password" id="trf-mdp1" autocomplete="new-password"></label>'
          + '<label class="trf-champ">Le retaper<input type="password" id="trf-mdp2" autocomplete="new-password"></label></div>'
          + '<p class="trf-err" data-trf-err="envoi"></p>'
          + '<div class="trf-btns">' + ms.map(function (m) {
              return '<button class="exp" type="button" data-trf="envoyer" data-m="' + m + '">📤 ' + html(etiquette(m)) + "</button>";
            }).join("") + "</div>"
        : '<p class="hint">Aucun brouillon sur cet appareil.</p>')
      + "</section>"
      + '<section><h4>Reprendre un rapport envoyé</h4><div class="trf-btns">'
      + '<button class="exp" type="button" data-trf="fichier">📂 Ouvrir un fichier de transfert…</button>'
      + (peutDossier && dossier ? '<button class="exp" type="button" data-trf="dossier-dernier">⏱ Reprendre le dernier rapport de « ' + html(dossier.name) + " »</button>" : "")
      + (peutDossier ? '<button class="sec" type="button" data-trf="dossier-choisir">' + (dossier ? "Changer de dossier…" : "📁 Retenir un dossier (réseau, OneDrive…)") + "</button>" : "")
      + "</div>"
      + '<p class="hint">Vous pouvez aussi glisser le fichier .aai sur la page.'
      + (peutDossier ? " Un dossier retenu sert aussi à l'envoi : le fichier y est enregistré directement." : "") + "</p>"
      + "</section>";
  }
  h += '<p class="trf-attente" aria-live="polite"></p>';
  fenetre.querySelector(".trf-box").innerHTML = h;
  var f = fenetre.querySelector("#trf-mdp3") || fenetre.querySelector("#trf-mdp1");
  if (f && !NEEDTAP) setTimeout(function () { f.focus(); }, 30);
}

function ouvrir() {
  if (!fenetre) creer();
  if (typeof flushSave === "function") flushSave();
  lireDossier(function () { if (!recu && !pret) fenetre.setAttribute("data-vue", "menu"); dessiner(); });
  fenetre.classList.add("on");
}
function fermer() {
  if (!fenetre) return;
  fenetre.classList.remove("on");
  recu = null; pret = null;
  fenetre.setAttribute("data-vue", "menu");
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
  if (!/\.aai$/i.test(f.name)) { say("Choisissez un fichier de transfert (.aai)."); return; }
  if (!(window.crypto && crypto.subtle)) { alert("Ce navigateur ne sait pas déchiffrer : ouvrez l'appli depuis son adresse https."); return; }
  pret = null;
  demanderMdp(f);
};

document.addEventListener("click", function (e) {
  if (e.target.closest("[data-trf-ouvrir]")) { e.preventDefault(); pret = null; recu = null; ouvrir(); }
});

})();
