/* ==========================================================================
   BASE DE DONNÉES DES APPAREILS — ÉCRAN ET MENU DÉROULANT
   --------------------------------------------------------------------------
   1. L'écran « Appareils de mesure » (bouton 🗂 en haut de l'appli et sur
      l'accueil) : ajouter, modifier, supprimer un appareil ; exporter /
      importer la liste en fichier Excel (.csv).
   2. Le menu déroulant affiché sous les tableaux « Instruments de mesure » :
      on choisit un appareil, il remplit une ligne du tableau.

   Les données et la lecture / écriture sont dans js/donnees/base-appareils.js.
   ========================================================================== */
(function () {
"use strict";

/* Échappe un texte pour l'insérer sans risque dans du HTML (é, <, " …) */
function html(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}


/* ==========================================================================
   1. L'ÉCRAN DE LA BASE DE DONNÉES
   ========================================================================== */

var liste = [];        // copie de travail de la liste pendant que l'écran est ouvert
var fenetre = null;    // l'élément HTML de l'écran (créé à la première ouverture)

/* Ouvre l'écran */
function ouvrir() {
  liste = appLire();
  if (!fenetre) creerFenetre();
  dessinerLignes();
  fenetre.classList.add("on");
}

/* Ferme l'écran, et redessine le formulaire (le menu déroulant change peut-être) */
function fermer() {
  fenetre.classList.remove("on");
  if (typeof renderEditor === "function" && document.body.getAttribute("data-page") === "app") renderEditor();
}

/* Crée la structure de l'écran, une seule fois */
function creerFenetre() {
  fenetre = document.createElement("div");
  fenetre.id = "appbase";
  fenetre.innerHTML =
    '<div class="ab-box" role="dialog" aria-label="Appareils de mesure">'
  + '  <div class="ab-tete"><b>🗂 Appareils de mesure</b><button class="sec" data-ab="fermer">Fermer</button></div>'
  + '  <p class="hint">Cette liste alimente le menu déroulant des tableaux « Instruments de mesure ». '
  + '  Tout est enregistré automatiquement sur cet appareil. Pour donner la même liste aux collègues : '
  + '  <b>Exporter</b> ici, puis <b>Importer</b> le fichier sur leur tablette. Le fichier s\'ouvre aussi dans Excel.</p>'
  + '  <div class="ab-lignes"></div>'
  + '  <div class="ab-pied">'
  + '    <button class="exp" data-ab="ajouter">+ Ajouter un appareil</button>'
  + '    <button class="sec" data-ab="exporter">⬇ Exporter (Excel)</button>'
  + '    <label class="sec ab-imp">⬆ Importer<input type="file" accept=".csv,text/csv" hidden></label>'
  + '  </div>'
  + '</div>';
  document.body.appendChild(fenetre);

  /* Clic sur le fond gris = fermer */
  fenetre.addEventListener("click", function (e) {
    if (e.target === fenetre) { fermer(); return; }
    var b = e.target.closest("[data-ab]");
    if (!b) return;
    var action = b.getAttribute("data-ab");
    if (action === "fermer") fermer();
    else if (action === "ajouter") ajouter();
    else if (action === "exporter") exporter();
    else if (action === "suppr") supprimer(+b.getAttribute("data-n"));
  });

  /* Saisie dans un champ : on met à jour la liste et on enregistre tout de suite */
  fenetre.addEventListener("input", function (e) {
    var champ = e.target.getAttribute("data-champ");
    if (!champ) return;
    var n = +e.target.getAttribute("data-n");
    liste[n][champ] = e.target.value;
    enregistrer();
    if (champ === "date") marquerAncien(n);
  });

  /* Choix d'un fichier à importer */
  fenetre.querySelector(".ab-imp input").addEventListener("change", function (e) {
    var f = e.target.files[0];
    e.target.value = "";
    if (f) importer(f);
  });
}

/* Dessine une ligne de saisie par appareil */
function dessinerLignes() {
  var zone = fenetre.querySelector(".ab-lignes");
  if (!liste.length) {
    zone.innerHTML = '<p class="hint">Aucun appareil. Touchez « + Ajouter un appareil ».</p>';
    return;
  }
  zone.innerHTML = liste.map(function (a, n) {
    var champ = function (code, titre, type, exemple) {
      return '<label><span>' + titre + '</span><input type="' + type + '" data-champ="' + code + '" data-n="' + n
           + '" value="' + html(a[code]) + '" placeholder="' + exemple + '"></label>';
    };
    return '<div class="ab-ligne' + (appEtalonnageAncien(a) ? " vieux" : "") + '" data-ligne="' + n + '">'
      + champ("type", "Type d'appareil", "text", "ex. Anémomètre à fil chaud")
      + champ("ref", "Référence (marque, modèle, n° de série)", "text", "ex. TESTO 405i – n° 123456")
      + champ("cert", "N° de certificat", "text", "ex. CE-2026-0042")
      + champ("date", "Date d'étalonnage", "date", "")
      + '<small class="ab-alerte">⚠ Étalonnage de plus d\'un an</small>'
      + '<button class="del" data-ab="suppr" data-n="' + n + '" title="Supprimer cet appareil">✕</button>'
      + '</div>';
  }).join("");
}

/* Met à jour l'alerte « étalonnage ancien » d'une ligne sans tout redessiner
   (sinon le champ en cours de saisie perdrait le curseur) */
function marquerAncien(n) {
  var l = fenetre.querySelector('[data-ligne="' + n + '"]');
  if (l) l.classList.toggle("vieux", appEtalonnageAncien(liste[n]));
}

function enregistrer() {
  if (!appEcrire(liste)) alert("Impossible d'enregistrer la liste (mémoire de l'appareil pleine ?).");
}

function ajouter() {
  liste.push({ type: "", ref: "", cert: "", date: "" });
  enregistrer();
  dessinerLignes();
  var champs = fenetre.querySelectorAll('[data-champ="type"]');
  if (champs.length) champs[champs.length - 1].focus();   // curseur dans la nouvelle ligne
}

function supprimer(n) {
  var a = liste[n];
  if (!confirm("Supprimer « " + (a.type || "cet appareil") + (a.ref ? " – " + a.ref : "") + " » de la liste ?")) return;
  liste.splice(n, 1);
  enregistrer();
  dessinerLignes();
}

/* Télécharge la liste en fichier .csv */
function exporter() {
  var blob = new Blob([appVersCsv(liste)], { type: "text/csv;charset=utf-8" });
  var nom = "appareils-de-mesure-AAI.csv";
  if (typeof saveBlob === "function") saveBlob(blob, nom, true);   // partage sur iPad (voir sauvegarde-demarrage.js)
}

/* Lit un fichier .csv et remplace (ou complète) la liste */
function importer(fichier) {
  var lecteur = new FileReader();
  lecteur.onload = function () {
    var nouvelle = appDepuisCsv(lecteur.result);
    if (!nouvelle.length) { alert("Aucun appareil trouvé dans ce fichier."); return; }
    var remplacer = confirm(nouvelle.length + " appareil(s) trouvé(s).\n\n"
      + "OK = REMPLACER la liste actuelle\nAnnuler = AJOUTER à la liste actuelle");
    liste = remplacer ? nouvelle : liste.concat(nouvelle);
    enregistrer();
    dessinerLignes();
  };
  lecteur.readAsText(fichier, "utf-8");
}


/* ==========================================================================
   2. LE MENU DÉROULANT DANS LES RAPPORTS
   ========================================================================== */

/* Vrai si ce bloc est un tableau « Instruments de mesure » (mêmes colonnes que INSTR) */
function estTableauInstruments(b) {
  return b.t === "table" && b.cols.join("|") === INSTR.join("|");
}

/* HTML du menu déroulant + bouton, placé sous le tableau dans le formulaire.
   sid = code de la partie, i = numéro du bloc dans la partie. */
function menuAppareils(sid, i) {
  var L = appLire();
  var options = L.map(function (a, n) {
    return '<option value="' + n + '">' + html(appLibelle(a)) + "</option>";
  }).join("");
  return '<div class="row app-pick">'
    + '<select data-app-sel="' + sid + "|" + i + '">'
    + '<option value="">— Choisir un appareil dans la base —</option>' + options + "</select>"
    + '<button class="exp" data-act="appadd" data-k="' + sid + '" data-i="' + i + '">+ Ajouter</button>'
    + '<button class="sec" data-act="appbase" title="Modifier la liste des appareils">🗂</button>'
    + "</div>";
}

/* Est-ce qu'une case de tableau est vide ? (champ "[____]" ou rien) */
function caseVide(v) { return /^\s*(\[_{3,}\])?\s*$/.test(String(v)); }
/* Valeur → case de tableau remplie ("{{texte}}") ou vide ("[________]") */
function caseRemplie(v) { return String(v || "").trim() ? "{{" + v + "}}" : Z; }
/* Texte affiché d'une case : "{{Anémomètre}}" → "Anémomètre" */
function texteCase(v) { return String(v).replace(/\{\{|\}\}/g, "").trim(); }

/* Remplit une ligne du tableau avec l'appareil a :
   - de préférence une ligne déjà prévue pour ce type d'appareil et encore vide ;
   - sinon la première ligne complètement vide ;
   - sinon une nouvelle ligne à la fin. */
function remplirLigne(tableau, a) {
  var cert = appTexteCertificat(a);
  var lignes = tableau.rows;
  var memeType = function (r) { return texteCase(r[0]).toLowerCase() === String(a.type).trim().toLowerCase(); };
  var restVide = function (r) { return caseVide(r[1]) && caseVide(r[2]); };

  var cible = lignes.filter(function (r) { return memeType(r) && restVide(r); })[0]
           || lignes.filter(function (r) { return caseVide(r[0]) && restVide(r); })[0];

  if (!cible) { cible = [Z, Z, Z]; lignes.push(cible); }
  if (caseVide(cible[0])) cible[0] = caseRemplie(a.type);   // un type déjà écrit en dur reste tel quel
  cible[1] = caseRemplie(a.ref);
  cible[2] = caseRemplie(cert);
}

/* Clics sur « + Ajouter » et « 🗂 » (le gestionnaire principal de formulaire.js les ignore) */
document.addEventListener("click", function (e) {
  var b = e.target.closest('[data-act="appadd"],[data-act="appbase"],[data-ab-open]');
  if (!b) return;
  var action = b.getAttribute("data-act");

  if (action === "appadd") {
    var sid = b.getAttribute("data-k"), i = +b.getAttribute("data-i");
    var menu = document.querySelector('[data-app-sel="' + sid + "|" + i + '"]');
    if (!menu || menu.value === "") { alert("Choisissez d'abord un appareil dans la liste."); return; }
    var a = appLire()[+menu.value];
    if (appEtalonnageAncien(a) && !confirm("Attention : l'étalonnage de cet appareil a plus d'un an.\nL'ajouter quand même ?")) return;
    remplirLigne(state.secs[sid].blocks[i], a);
    renderEditor();
    schedulePreview(30);
    return;
  }
  ouvrir();   // bouton 🗂 du formulaire, de l'en-tête ou de l'accueil
});

/* Ce dont les autres fichiers ont besoin */
window.estTableauInstruments = estTableauInstruments;
window.menuAppareils = menuAppareils;
window.ouvrirBaseAppareils = ouvrir;
})();
