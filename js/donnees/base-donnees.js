/* ==========================================================================
   BASE DE DONNÉES — DONNÉES
   --------------------------------------------------------------------------
   Les listes réutilisables qu'on choisit dans des menus déroulants au lieu de
   tout retaper à chaque rapport. Chaque liste = un ONGLET de l'écran
   « 🗂 Base de données » (js/editeur/base-donnees-ecran.js).

   Où sont rangées les listes ?
   - Dans la mémoire du navigateur de l'appareil (« localStorage »). Elles y
     restent sans réseau et après fermeture de l'appli.
   - Chaque tablette a donc SES listes. Pour donner les mêmes à tout le monde :
     « Exporter » sur une tablette (fichier .csv, s'ouvre dans Excel), puis
     « Importer » sur les autres.

   👉 Ajouter une nouvelle liste (un nouvel onglet) : ajouter une entrée dans
      BDD_LISTES ci-dessous. L'écran et l'export Excel suivent tout seuls.
   ========================================================================== */
"use strict";

/* Chaque liste :
   cle      = nom de rangement dans la mémoire du navigateur
   titre    = nom de l'onglet
   aide     = phrase d'explication en haut de l'onglet
   colonnes = [code, titre, type de champ ("text", "date" ou "freq"), exemple]
   defaut   = contenu proposé la toute première fois */
var BDD_LISTES = {

  appareils: {
    cle: "aai-appareils",
    titre: "📏 Appareils de mesure",
    aide: "Alimente le menu déroulant des tableaux « Instruments de mesure ». Un ⚠ signale un étalonnage de plus d'un an.",
    colonnes: [
      ["type", "Type d'appareil", "text", "ex. Anémomètre à fil chaud"],
      ["ref",  "Référence (marque, modèle, n° de série)", "text", "ex. TESTO 405i – n° 123456"],
      ["cert", "N° de certificat d'étalonnage", "text", "ex. CE-2026-0042"],
      ["date", "Date d'étalonnage", "date", ""]
    ],
    defaut: [
      { type: "Multimètre TESTO",               ref: "", cert: "", date: "" },
      { type: "Anémomètre (sonde à fil chaud)", ref: "", cert: "", date: "" },
      { type: "Micromanomètre",                 ref: "", cert: "", date: "" },
      { type: "Tube de Pitot",                  ref: "", cert: "", date: "" }
    ]
  },

  operations: {
    cle: "aai-operations",
    titre: "🗓 Opérations de maintenance",
    aide: "Alimente le menu déroulant du tableau de périodicité (« Contrôle et préconisations ») du rapport d'intervention.",
    colonnes: [
      ["o", "Opération", "text", "ex. Vérification des éléments filtrants"],
      ["a", "Appareil", "text", "ex. CTA"],
      ["p", "Fréquence", "freq", ""]   // lettres : H = hebdo, M = mensuel, T = trimestriel, A = annuel
    ],
    defaut: null   // rempli plus bas avec le tableau PER du rapport d'intervention
  }
};

/* Fréquences du tableau de périodicité */
var BDD_FREQ = [["H", "Hebdo"], ["M", "Mensuel"], ["T", "Trim."], ["A", "Annuel"]];


/* --------------------------------------------------------------------------
   1. LIRE ET ENREGISTRER UNE LISTE  (nom = "appareils" ou "operations")
   -------------------------------------------------------------------------- */
function bddLire(nom) {
  var L = BDD_LISTES[nom];
  try {
    var texte = localStorage.getItem(L.cle);
    if (texte) return JSON.parse(texte);
  } catch (e) { /* mémoire indisponible : liste par défaut */ }
  return JSON.parse(JSON.stringify(L.defaut || []));   // copie, pour ne pas abîmer le modèle
}

function bddEcrire(nom, liste) {
  try {
    localStorage.setItem(BDD_LISTES[nom].cle, JSON.stringify(liste));
    return true;
  } catch (e) {
    return false;
  }
}


/* --------------------------------------------------------------------------
   2. APPAREILS : petits outils
   -------------------------------------------------------------------------- */

/* "2026-03-15" → "15/03/2026" */
function bddDateFr(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? m[3] + "/" + m[2] + "/" + m[1] : (iso || "");
}

/* Vrai si l'étalonnage date de plus d'un an */
function appEtalonnageAncien(a) {
  if (!a || !a.date) return false;
  var d = new Date(a.date);
  return !isNaN(d) && Date.now() - d.getTime() > 365 * 24 * 3600 * 1000;
}

/* Libellé d'un appareil dans les menus déroulants */
function appLibelle(a) {
  var t = a.type || "(sans type)";
  if (a.ref) t += " – " + a.ref;
  if (appEtalonnageAncien(a)) t += "  ⚠ étalonnage > 1 an";
  return t;
}

/* Texte de la colonne « Certificat d'étalonnage (n°, date) » du rapport */
function appTexteCertificat(a) {
  var morceaux = [];
  if (a.cert) morceaux.push("n° " + a.cert);
  if (a.date) morceaux.push("du " + bddDateFr(a.date));
  return morceaux.join(" ");
}


/* --------------------------------------------------------------------------
   3. FICHIER EXCEL (.csv) pour partager une liste entre tablettes
   Une ligne de titres, puis une ligne par élément ; colonnes séparées par « ; »
   (format attendu par Excel en français). Dates écrites jj/mm/aaaa.
   -------------------------------------------------------------------------- */
function bddVersCsv(nom, liste) {
  var cols = BDD_LISTES[nom].colonnes;
  var cellule = function (v) {
    v = String(v == null ? "" : v);
    return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  var lignes = [cols.map(function (c) { return cellule(c[1]); }).join(";")];
  liste.forEach(function (el) {
    lignes.push(cols.map(function (c) {
      return cellule(c[2] === "date" ? bddDateFr(el[c[0]]) : el[c[0]]);
    }).join(";"));
  });
  return "﻿" + lignes.join("\r\n");   // ﻿ : indique à Excel que le texte est en UTF-8 (accents)
}

/* Découpe un texte CSV en lignes et cellules (gère les "guillemets") */
function bddLireCsv(texte) {
  texte = String(texte).replace(/^﻿/, "");
  var sep = texte.split(/\r?\n/)[0].indexOf(";") > -1 ? ";" : ",";
  var lignes = [], ligne = [], cel = "", guillemets = false;
  for (var i = 0; i < texte.length; i++) {
    var ch = texte.charAt(i);
    if (guillemets) {
      if (ch === '"' && texte.charAt(i + 1) === '"') { cel += '"'; i++; }
      else if (ch === '"') guillemets = false;
      else cel += ch;
    } else if (ch === '"') guillemets = true;
    else if (ch === sep) { ligne.push(cel); cel = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && texte.charAt(i + 1) === "\n") i++;
      ligne.push(cel); lignes.push(ligne); ligne = []; cel = "";
    } else cel += ch;
  }
  ligne.push(cel); lignes.push(ligne);
  return lignes;
}

/* Texte CSV → liste (la 1re ligne de titres est sautée, les lignes vides ignorées) */
function bddDepuisCsv(nom, texte) {
  var cols = BDD_LISTES[nom].colonnes;
  return bddLireCsv(texte).slice(1)
    .filter(function (l) { return l.join("").trim() !== ""; })
    .map(function (l) {
      var el = {};
      cols.forEach(function (c, n) {
        var v = (l[n] || "").trim();
        if (c[2] === "date") {
          var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
          if (m) v = m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
        }
        if (c[2] === "freq") v = v.toUpperCase().replace(/[^HMTA]/g, "");
        el[c[0]] = v;
      });
      return el;
    });
}
