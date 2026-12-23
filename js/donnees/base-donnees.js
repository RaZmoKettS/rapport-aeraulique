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
   colonnes = [code, titre, type de champ, exemple ou choix possibles]
              types : "text" (texte), "date", "freq" (Hebdo/Mensuel/Trim./Annuel),
                      "choix" (menu déroulant), "lignes" (texte sur plusieurs lignes), "case" (case à cocher)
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
      ["p", "Fréquence", "freq", ""],  // lettres : H = hebdo, M = mensuel, T = trimestriel, A = annuel
      ["cas", "Type d'entretien", "choix", null]   // choix possibles : BDD_CAS ci-dessous
    ],
    defaut: null   // rempli avec le tableau PER du rapport d'intervention (rapport-intervention.js)
  },

  filtres: {
    cle: "aai-filtres",
    titre: "🌀 Filtres",
    aide: "Alimente les menus déroulants « Type de filtre » et « Dimensions » des cartes Filtres et manomètre. Une ligne par couple type + dimension. On peut aussi ajouter une valeur directement depuis le menu (« + Nouveau… »).",
    colonnes: [
      ["type", "Type de filtre", "text", "ex. Filtre plissé G4"],
      ["dim",  "Dimensions", "text", "ex. 592 × 592 × 48 mm"]
    ],
    defaut: [
      { type: "Filtre plissé G4", dim: "592 × 592 × 48 mm" },
      { type: "Filtre plissé G4", dim: "592 × 287 × 48 mm" },
      { type: "Filtre à poches F7", dim: "592 × 592 × 600 mm" },
      { type: "Filtre à poches F7", dim: "592 × 287 × 600 mm" },
      { type: "Cartouche filtrante", dim: "Ø 325 × 660 mm" },
      { type: "Manche filtrante", dim: "Ø 160 × 2500 mm" }
    ]
  },

  verifs: {
    cle: "aai-verifs",
    titre: "🔧 Modèles de vérification",
    aide: "Alimente le menu « + Ajouter » des vérifications par équipement (rapport d'intervention). Le menu propose d'abord les modèles du type d'entretien en cours (CTA, dépoussiéreur, brouillard d'huile).",
    colonnes: [
      ["nom",    "Équipement", "text", "ex. Ventilateur d'extraction"],
      ["cas",    "Type d'entretien", "choix", null],   // choix possibles : BDD_CAS ci-dessous
      ["points", "Points de contrôle (un par ligne ; « point|situation » pour pré-remplir la situation)", "lignes", "État général\nSens de rotation\n…"],
      ["val",    "Colonne « valeur relevée »", "case", ""],
      ["sit",    "Colonne « situation »", "case", ""]
    ],
    defaut: null   // rempli avec les modèles PRE du rapport d'intervention (rapport-intervention.js)
  }
};

/* Types d'entretien (les 3 cas du rapport d'intervention + « tous ») */
var BDD_CAS = [["tous", "Tous les types"], ["cta", "CTA"], ["poussiere", "Dépoussiéreur"], ["huile", "Brouillard d'huile"]];
BDD_LISTES.verifs.colonnes[1][3] = BDD_CAS;
BDD_LISTES.operations.colonnes[3][3] = BDD_CAS;

/* Fréquences du tableau de périodicité */
var BDD_FREQ = [["H", "Hebdo"], ["M", "Mensuel"], ["T", "Trim."], ["A", "Annuel"]];


/* --------------------------------------------------------------------------
   1. LIRE ET ENREGISTRER UNE LISTE  (nom = "appareils" ou "operations")
   -------------------------------------------------------------------------- */
function bddLire(nom) {
  var L = BDD_LISTES[nom];
  try {
    var texte = localStorage.getItem(L.cle);
    if (texte) return bddCompleter(nom, JSON.parse(texte));
  } catch (e) { /* mémoire indisponible : liste par défaut */ }
  return JSON.parse(JSON.stringify(L.defaut || []));   // copie, pour ne pas abîmer le modèle
}

/* Liste enregistrée par une ancienne version, sans « type d'entretien » :
   on retrouve le type des opérations connues (même nom), les autres passent
   en « tous », et on ajoute les nouvelles opérations par défaut. Une seule fois. */
function bddCompleter(nom, liste) {
  if (nom !== "operations" || !Array.isArray(liste) || !liste.length) return liste;
  if (liste.some(function (x) { return x.cas; })) return liste;     // déjà à jour
  var defaut = BDD_LISTES.operations.defaut || [];
  var typeDe = {};
  defaut.forEach(function (d) { typeDe[d.o] = d.cas; });
  liste.forEach(function (x) { x.cas = typeDe[x.o] || "tous"; });
  defaut.forEach(function (d) {
    if (!liste.some(function (x) { return x.o === d.o; })) liste.push(JSON.parse(JSON.stringify(d)));
  });
  bddEcrire(nom, liste);
  return liste;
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
      var v = el[c[0]];
      if (c[2] === "date") v = bddDateFr(v);
      if (c[2] === "case") v = v ? "oui" : "";
      if (c[2] === "choix") v = (c[3].filter(function (x) { return x[0] === v; })[0] || [v, v])[1];   // code → libellé lisible
      return cellule(v);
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
        if (c[2] === "case") v = /^(oui|o|x|1|vrai|true)$/i.test(v) ? "1" : "";
        if (c[2] === "choix") {   // libellé (ou code) → code ; inconnu → premier choix
          var trouve = c[3].filter(function (x) { return x[0].toLowerCase() === v.toLowerCase() || x[1].toLowerCase() === v.toLowerCase(); })[0];
          v = (trouve || c[3][0])[0];
        }
        el[c[0]] = v;
      });
      return el;
    });
}
