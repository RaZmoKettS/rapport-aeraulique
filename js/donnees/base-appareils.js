/* ==========================================================================
   BASE DE DONNÉES DES APPAREILS DE MESURE — DONNÉES
   --------------------------------------------------------------------------
   La liste des appareils (anémomètre, multimètre…) que l'on choisit dans un
   menu déroulant au lieu de tout retaper à chaque rapport.

   Où est rangée la liste ?
   - Dans la mémoire du navigateur de l'appareil (« localStorage »), sous le nom
     "aai-appareils". Elle reste là même sans réseau et après fermeture de l'appli.
   - Chaque tablette a donc SA liste. Pour donner la même liste à tout le monde :
     bouton « Exporter » sur une tablette → fichier .csv (s'ouvre dans Excel)
     → bouton « Importer » sur les autres.

   Ce fichier ne contient que les données et les fonctions de lecture /
   écriture. L'écran de modification est dans js/editeur/base-appareils-ecran.js.
   ========================================================================== */
"use strict";

/* Nom sous lequel la liste est rangée dans la mémoire du navigateur */
var APP_CLE = "aai-appareils";

/* Liste proposée la toute première fois (à compléter dans l'écran « Appareils ») */
var APP_DEFAUT = [
  { type: "Multimètre TESTO",                   ref: "", cert: "", date: "" },
  { type: "Anémomètre (sonde à fil chaud)",     ref: "", cert: "", date: "" },
  { type: "Micromanomètre",                     ref: "", cert: "", date: "" },
  { type: "Tube de Pitot",                      ref: "", cert: "", date: "" }
];

/* Colonnes de la liste : code interne, titre affiché (écran et fichier Excel) */
var APP_COLONNES = [
  ["type", "Type d'appareil"],
  ["ref",  "Référence (marque, modèle, n° de série)"],
  ["cert", "N° de certificat d'étalonnage"],
  ["date", "Date d'étalonnage"]
];


/* --------------------------------------------------------------------------
   LIRE ET ENREGISTRER LA LISTE
   -------------------------------------------------------------------------- */

/* Renvoie la liste des appareils (tableau d'objets {type, ref, cert, date}) */
function appLire() {
  try {
    var texte = localStorage.getItem(APP_CLE);
    if (texte) return JSON.parse(texte);
  } catch (e) { /* mémoire indisponible : on prend la liste par défaut */ }
  return JSON.parse(JSON.stringify(APP_DEFAUT));   // copie, pour ne pas abîmer le modèle
}

/* Enregistre la liste. Renvoie true si tout s'est bien passé. */
function appEcrire(liste) {
  try {
    localStorage.setItem(APP_CLE, JSON.stringify(liste));
    return true;
  } catch (e) {
    return false;
  }
}


/* --------------------------------------------------------------------------
   PETITS OUTILS
   -------------------------------------------------------------------------- */

/* "2026-03-15" → "15/03/2026" (texte vide si pas de date) */
function appDateFr(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? m[3] + "/" + m[2] + "/" + m[1] : (iso || "");
}

/* Vrai si l'étalonnage date de plus d'un an (à refaire) */
function appEtalonnageAncien(a) {
  if (!a.date) return false;
  var d = new Date(a.date);
  if (isNaN(d)) return false;
  var unAn = 365 * 24 * 3600 * 1000;
  return Date.now() - d.getTime() > unAn;
}

/* Libellé court d'un appareil, pour le menu déroulant */
function appLibelle(a) {
  var t = a.type || "(sans type)";
  if (a.ref) t += " – " + a.ref;
  if (appEtalonnageAncien(a)) t += "  ⚠ étalonnage de plus d'un an";
  return t;
}

/* Texte de la colonne « Certificat d'étalonnage (n°, date) » du rapport */
function appTexteCertificat(a) {
  var morceaux = [];
  if (a.cert) morceaux.push("n° " + a.cert);
  if (a.date) morceaux.push("du " + appDateFr(a.date));
  return morceaux.join(" ");
}


/* --------------------------------------------------------------------------
   FICHIER EXCEL (.csv) : pour partager la liste entre tablettes
   Format : une ligne de titres, puis un appareil par ligne, colonnes séparées
   par « ; » (c'est ce qu'Excel en français attend).
   -------------------------------------------------------------------------- */

/* Liste → texte CSV */
function appVersCsv(liste) {
  /* Une valeur contenant ; ou " ou un retour à la ligne est mise entre guillemets */
  var cellule = function (v) {
    v = String(v == null ? "" : v);
    return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  var lignes = [APP_COLONNES.map(function (c) { return cellule(c[1]); }).join(";")];
  liste.forEach(function (a) {
    lignes.push(APP_COLONNES.map(function (c) {
      return cellule(c[0] === "date" ? appDateFr(a.date) : a[c[0]]);
    }).join(";"));
  });
  return "﻿" + lignes.join("\r\n");   // ﻿ : indique à Excel que le texte est en UTF-8 (accents)
}

/* Texte CSV → liste. Accepte « ; » ou « , » comme séparateur, et les dates jj/mm/aaaa. */
function appDepuisCsv(texte) {
  texte = String(texte).replace(/^﻿/, "");
  var sep = texte.split(/\r?\n/)[0].indexOf(";") > -1 ? ";" : ",";

  /* Découpage en lignes et cellules, en respectant les "guillemets" */
  var lignes = [], ligne = [], cel = "", entreGuillemets = false;
  for (var i = 0; i < texte.length; i++) {
    var ch = texte.charAt(i);
    if (entreGuillemets) {
      if (ch === '"' && texte.charAt(i + 1) === '"') { cel += '"'; i++; }
      else if (ch === '"') entreGuillemets = false;
      else cel += ch;
    } else if (ch === '"') entreGuillemets = true;
    else if (ch === sep) { ligne.push(cel); cel = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && texte.charAt(i + 1) === "\n") i++;
      ligne.push(cel); lignes.push(ligne); ligne = []; cel = "";
    } else cel += ch;
  }
  ligne.push(cel); lignes.push(ligne);

  /* La 1re ligne contient les titres : on la saute. Lignes vides ignorées. */
  return lignes.slice(1)
    .filter(function (l) { return l.join("").trim() !== ""; })
    .map(function (l) {
      var d = (l[3] || "").trim(), m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(d);
      if (m) d = m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
      return { type: (l[0] || "").trim(), ref: (l[1] || "").trim(), cert: (l[2] || "").trim(), date: d };
    });
}
