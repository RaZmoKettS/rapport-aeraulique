/* ==========================================================================
   RAPPORT D'INTERVENTION — DONNÉES
   --------------------------------------------------------------------------
   Contenu du rapport d'intervention (maintenance / vérification) :
   - PRE      : modèles de vérification par équipement (ventilateur, CTA…) ;
   - CAS      : les 3 cas d'installation (brouillard d'huile, CTA, dépoussiéreur) ;
   - ITV_CAS  : pour chaque cas, l'ordre des parties et celles cochées au départ ;
   - itvSecs  : le contenu de chaque partie ;
   - PER      : tableau de périodicité ;
   + les calculs de débit, la synthèse des défauts et la page de garde.

   👉 Ajouter un modèle de vérification : une ligne dans PRE.
   👉 Ajouter un cas : l'ajouter dans CAS et ITV_CAS, puis ses blocs dans itvSecs.

   Ce fichier utilise les petites fonctions de rapport-mesure.js (C, T, TBL, LN…),
   qui est chargé avant lui (voir l'ordre des <script> dans index.html).
   ========================================================================== */

var DEFSOUS = state.info.sous;   // phrase réglementaire du rapport de mesure (pour y revenir)

/* Vrai si le bloc est un « titre » dans l'aperçu (sert à éviter un titre seul en bas de page) */
function isH(b) { return b.t === "h" || b.t === "mach" || b.t === "chk"; }


/* --------------------------------------------------------------------------
   1. MODÈLES DE VÉRIFICATION (liste « + Ajouter » de la partie Vérifications)
   Chaque modèle : [libellé dans la liste, nom par défaut, colonne « valeur » ? (0/1),
                    points de contrôle, colonne « situation » ? (0/1)]
   Un point peut s'écrire « libellé|situation » pour pré-remplir la situation.
   -------------------------------------------------------------------------- */
var PRE = {
  desh: ["Déshuileur / séparateur d'huile", "Déshuileur", 0, [
    "État général", "Peinture", "Éléments d'accès", "Cartouches filtrantes", "Boîtier de commande",
    "Réseaux gaines + supports", "Armoire de commande"]],

  vent: ["Ventilateur", "Ventilateur", 1, [
    "État général", "Sens de rotation", "Câblage", "Puissance moteur", "Tension d'alimentation",
    "Intensité absorbée (A)", "Vitesse de rotation (tr/min)", "Fréquence de fonctionnement (Hz)",
    "Couplage électrique", "Supportage", "Plots antivibratiles", "Bruit", "Vibrations", "Manchette souple"]],

  cta: ["Groupe CTA", "Groupe CTA", 0, [
    "État général", "Éléments de sécurité", "Filtres", "Bouton de commande", "Échangeur", "Gaines + supports",
    "Commande électrique", "Voyants", "Câblage", "Alimentation des différents organes", "Autres organes de régulation"]],

  cab: ["Ventilation de cabine (avec situation)", "Ventilation cabine", 0, [
    "État général cabine|Intérieur", "État général ventilateur|Extérieur", "Plots anti-vibratiles sous ventilateur|Extérieur",
    "Manchettes souples sur ventilateur|Extérieur", "État général du caisson filtre|Extérieur",
    "État et fonctionnement du pressostat|Extérieur", "État général du réseau d'aspiration|Ext/intérieur",
    "Changement des filtres dans le caisson|Extérieur", "Nettoyage de la cabine (intérieur mur aspirant)|Intérieur"], 1],

  depo: ["Dépoussiéreur (avec situation)", "Réseau dépoussiérage", 0, [
    "État général du dépoussiéreur|Extérieur", "Contrôle du ventilateur|Extérieur", "Contrôle des manches filtrantes|Extérieur",
    "Fonctionnement du décolmatage|Extérieur", "État général du réseau d'aspiration (flexible, suspension)|Intérieur",
    "Clapet by-pass et clapets pneumatiques|Intérieur"], 1],

  filt: ["Filtre à manches / cartouches (générique)", "Dépoussiéreur", 1, [
    "État général", "Média filtrant", "Décolmatage (air comprimé)", "Électrovannes", "Pression différentielle (Pa)",
    "Trémie / bac de récupération", "Étanchéité portes et joints", "Manomètre / pressostat"]],

  capt: ["Captage machine / réseau", "Captage", 0, [
    "Raccordement machine", "Registre / vanne", "Gaines et supports", "Flexibles", "Étanchéité des assemblages"]],

  elec: ["Armoire électrique / variateur", "Armoire électrique", 1, [
    "État général", "Protections / sectionneur", "Fréquence variateur (Hz)", "Voyants / défauts",
    "Échauffements (visuel)", "Serrage des connexions"]],

  libre: ["Équipement personnalisé", "", 0, ["État général"]]
};

/* Liste « Modèles de vérification » de la base de données : au départ, les modèles PRE,
   rangés par type d'entretien (cas). Ensuite, c'est la base qui fait foi (modifiable sans coder). */
var PRE_CAS = { desh: "huile", vent: "tous", cta: "cta", cab: "poussiere", depo: "poussiere", filt: "poussiere", capt: "tous", elec: "tous", libre: "tous" };
BDD_LISTES.verifs.defaut = Object.keys(PRE).map(function (k) {
  var p = PRE[k];
  return { nom: p[1] || p[0], cas: PRE_CAS[k] || "tous", points: p[3].join("\n"), val: p[2] ? "1" : "", sit: p[4] ? "1" : "" };
});

/* Bloc « vérification d'équipement » à partir d'un modèle de la base de données */
function CHK_BDD(m) {
  return {
    t: "chk", name: m.nom || "", hasVal: !!m.val, hasSit: !!m.sit, open: true,
    rows: String(m.points || "").split(/\r?\n/).filter(function (x) { return x.trim(); }).map(function (x) {
      var a = x.split("|");
      return { l: a[0].trim(), sit: (a[1] || "").trim(), s: "", v: "", o: "" };
    })
  };
}

/* Fabrique un bloc « vérification d'équipement » à partir d'un modèle de PRE.
   Chaque point : l = libellé, sit = situation, s = état ("OK" / "KO" / "NA"), v = valeur, o = observation */
function CHK(k, nom) {
  var p = PRE[k];
  return {
    t: "chk",
    name: nom == null ? p[1] : nom,
    hasVal: !!p[2],
    hasSit: !!p[4],
    open: true,
    rows: p[3].map(function (x) {
      var a = x.split("|");
      return { l: a[0], sit: a[1] || "", s: "", v: "", o: "" };
    })
  };
}


/* --------------------------------------------------------------------------
   2. MESURES DE DÉBIT : une ligne par machine / point, une colonne par année
   -------------------------------------------------------------------------- */
function cmpRow(n) {
  var annees = [];
  for (var i = 0; i < n; i++) annees.push({ d: "", v: "" });   // d = Ø gaine, v = vitesse
  return { m: "", y: annees };                                 // m = nom de la machine
}

/* Tableau de mesures sur n années, qui se termine par l'année en cours */
function CMP(n) {
  var y = (new Date()).getFullYear(), Y = [];
  for (var i = n - 1; i >= 0; i--) Y.push(String(y - i));
  return { t: "cmp", years: Y, rows: [cmpRow(n)] };
}

/* Conversion des tout premiers rapports (2 années « prev / cur ») vers le format actuel */
function cmpY(b) {
  if (!b.years) {
    b.years = [b.prev, b.cur];
    b.rows = b.rows.map(function (r) {
      return { m: r.m, y: [{ d: r.d0, v: r.v0 }, { d: r.d1, v: r.v1 }] };
    });
  }
  return b;
}


/* --------------------------------------------------------------------------
   3. TABLEAU DE PÉRIODICITÉ : H = hebdo, M = mensuel, T = trimestriel, A = annuel
   Chaque ligne : [opération, appareil, fréquences, type d'entretien]
   Type d'entretien : "tous", "cta", "poussiere" (dépoussiéreur) ou "huile" (brouillard d'huile).
   Un nouveau rapport reçoit les opérations de son type + celles marquées "tous".
   -------------------------------------------------------------------------- */
var PER = [
  /* Pour tous les types */
  ["Vérification groupe, aspect général", "", "T", "tous"],
  ["Vérification fonctionnement turbine", "", "H", "tous"],
  ["Vérification réseaux, tubes, raccords, flexibles", "", "A", "tous"],
  ["Vérification fonctionnement des clapets sur réseaux", "", "M", "tous"],
  ["Vérification des connexions électriques", "", "A", "tous"],
  ["Vérification aspect général des réseaux", "Réseaux", "A", "tous"],
  ["Mesures aérauliques par personne compétente", "", "A", "tous"],
  /* CTA */
  ["Vérification des éléments filtrants", "CTA", "HMTA", "cta"],
  ["Remplacement des filtres", "CTA", "T", "cta"],
  ["Vérification manchettes souples, plots anti-vibratiles", "CTA", "T", "cta"],
  ["Vérification courroies et poulies", "CTA", "T", "cta"],
  ["Nettoyage du bac à condensats et du siphon", "CTA", "T", "cta"],
  ["Nettoyage de l'échangeur", "CTA", "A", "cta"],
  ["Vérification et changement pile de secours du régulateur", "", "A", "cta"],
  ["Vérification et nettoyage des grilles de soufflage et de reprise", "Grilles", "T", "cta"],
  /* Dépoussiéreur */
  ["Vidange du bac / des sacs de récupération des poussières", "Dépoussiéreur", "H", "poussiere"],
  ["Contrôle de la pression différentielle des filtres", "Dépoussiéreur", "H", "poussiere"],
  ["Vérification du décolmatage (air comprimé, électrovannes)", "Dépoussiéreur", "M", "poussiere"],
  ["Vérification de l'étanchéité du caisson et des portes", "Dépoussiéreur", "T", "poussiere"],
  ["Remplacement des manches / cartouches filtrantes", "Dépoussiéreur", "A", "poussiere"],
  /* Brouillard d'huile */
  ["Nettoyage pré-filtre métallique", "Groupe HP", "H", "huile"],
  ["Vidange et nettoyage du bac de récupération d'huile", "", "M", "huile"],
  ["Vérification des retours d'huile vers la machine", "", "M", "huile"],
  ["Remplacement des filtres coalesceurs / cartouches", "", "A", "huile"]
];
/* Liste « Opérations de maintenance » de la base de données : au départ, ce même tableau */
BDD_LISTES.operations.defaut = PER.map(function (x) { return { o: x[0], a: x[1], p: x[2], cas: x[3] }; });

/* Tableau de périodicité d'un nouveau rapport : opérations du type c + celles de « tous ».
   On part de la base de données (modifiable), pas du tableau PER ci-dessus. */
function PERIO(c) {
  var rows = bddLire("operations")
    .filter(function (op) { return !c || !op.cas || op.cas === "tous" || op.cas === c; })
    .map(function (op) { return { o: op.o || "", a: op.a || "", p: op.p || "" }; });
  return { t: "perio", rows: rows };
}


/* --------------------------------------------------------------------------
   4. LES 3 CAS D'INSTALLATION
   ord = ordre des parties ; on = parties cochées au départ (les autres restent cochables)
   « i_ctrl » (contrôle périodique annuel) est OBLIGATOIRE dans les 3 cas.
   -------------------------------------------------------------------------- */
var CAS = [["huile", "Brouillard d'huile"], ["cta", "CTA"], ["poussiere", "Dépoussiéreur"]];

var ITV_CAS = {
  huile: {
    ord: ["i_inst", "i_verif", "i_mes", "i_ctrl", "i_app", "i_act", "i_bon", "i_perio", "i_concl"],
    on:  ["i_inst", "i_verif", "i_mes", "i_ctrl", "i_app", "i_concl"]
  },
  cta: {
    ord: ["i_inst", "i_verif", "i_act", "i_app", "i_mes", "i_ctrl", "i_bon", "i_perio", "i_concl"],
    on:  ["i_inst", "i_verif", "i_act", "i_app", "i_mes", "i_ctrl", "i_bon", "i_perio", "i_concl"]
  },
  poussiere: {
    ord: ["i_inst", "i_verif", "i_app", "i_mes", "i_ctrl", "i_act", "i_bon", "i_perio", "i_concl"],
    on:  ["i_inst", "i_verif", "i_app", "i_mes", "i_ctrl", "i_concl"]
  }
};

/* Donne un titre de carte (ti) à un bloc et renvoie ce bloc */
function tiB(b, t) { b.ti = t; return b; }

/* Contenu de toutes les parties du rapport d'intervention, pour le cas c */
function itvSecs(c) {
  /* Équipements vérifiés au départ, selon le cas (cartes fermées) */
  var verif = {
    huile:     [CHK("desh"), CHK("vent")],
    cta:       [CHK("cta", "Groupe CTA 1"), CHK("cta", "Groupe CTA 2")],
    poussiere: [CHK("cab"), CHK("depo")]
  }[c].map(function (x) { x.open = false; return x; });

  /* Polluant pré-rempli selon le cas */
  var pol = { huile: "{{Brouillards d'huile}}", cta: ZL, poussiere: "{{Poussières}}" }[c];

  /* Actions réalisées (pré-remplies pour une CTA) */
  var act = LN("Actions réalisées :", 5);
  if (c === "cta") act.v = "- Nettoyage des échangeurs\n- Changement des filtres\n- Acquittement des défauts\n- Remise en service\n- Mesures aérauliques";

  return {
    i_inst: { titre: "INSTALLATION ET PHOTOS", blocks: [
      IT([]),
      LN("Description de l'installation :", 4)
    ]},

    i_verif: { titre: c === "cta" ? "ENTRETIEN DES CTA" : "VÉRIFICATIONS PAR ÉQUIPEMENT", blocks: verif },

    i_act: { titre: "ACTIONS RÉALISÉES", blocks: [act] },

    i_mes: { titre: "TABLEAU DE MESURES", blocks: [
      CMP({ huile: 2, cta: 1, poussiere: 3 }[c]),
      FILT(),   // filtres et manomètre, avec les mesures (js/editeur/filtres.js)
      LN("Observations et analyse des écarts :", 4)
    ]},

    i_app: { titre: "APPAREILS DE MESURE ET CERTIFICATS D'ÉTALONNAGE", blocks: [
      KV(1, [C("Installation", [], { v: ZL }), C("Polluants spécifiques", [], { v: pol })], 1),
      tiB(TBL(INSTR, [["Multimètre TESTO", Z, Z], ["Anémomètre (sonde à fil chaud)", Z, Z], [Z, Z, Z]], 26), "Appareils de mesure et certificats d'étalonnage"),
      tiB(IT([]), "Certificats d'étalonnage (PDF / photos)"),
      LN("Prises d'intensité des moteurs :", 3)
    ]},

    /* Contrôle périodique annuel de l'arrêté du 8 octobre 1987 (partie OBLIGATOIRE) :
       on compare les mesures du jour aux valeurs du rapport de mise en service.
       Saisie dans un écran dédié : js/editeur/controle-periodique.js */
    i_ctrl: { titre: "CONTRÔLE PÉRIODIQUE ANNUEL (ARRÊTÉ DU 8 OCTOBRE 1987)", req: true, blocks: [
      T("Comparaison des mesures du jour avec les valeurs de référence du rapport de mise en service (Dossier de Valeurs de Référence).", "i"),
      CTRL()
    ]},

    i_bon: { titre: "BON D'INTERVENTION", blocks: [IT([])] },

    i_perio: { titre: "CONTRÔLE ET PRÉCONISATIONS (PÉRIODICITÉ)", blocks: [PERIO(c)] },

    i_concl: { titre: "CONCLUSION ET PRÉCONISATIONS", blocks: [
      { t: "synth" },                          // synthèse automatique des défauts
      LN("Bilan et préconisations :", 5),
      SG()
    ]}
  };
}


/* --------------------------------------------------------------------------
   4 bis. LE BLOC « CONTRÔLE PÉRIODIQUE » (t: "ctrl")
   Il suit la MÊME structure que le rapport de mesure initial, pour comparer
   point par point (et pouvoir importer le Word du rapport initial) :
   locaux  = "non" / "spec" / "rec" (type de locaux)
   refNo, refDate = rapport de mesure initial qui sert de référence
   points  = débits : n = nom, d = Ø gaine (mm), qr = débit de référence (m³/h),
             vr = vitesse de référence (m/s ; avec un Ø, V réf. et Q réf. se calculent l'un l'autre),
             v = vitesse MESURÉE, q = débit MESURÉ (tapés, jamais calculés), ok
   elec    = intensité absorbée des 3 phases (triphasé)  } chaque ligne :
   vario   = paramètres du variateur de fréquence         } l = libellé, u = unité,
   autres  = autres paramètres (ex. pression)             } r = référence, m = mesuré, ok
   sansElec / sansVario / sansBruit / sansAutres = true : catégorie retirée (tableau non imprimé)
   (le variateur n'a qu'une valeur, la consigne r : pas de « valeur relevée »)
   examens = l = libellé, s = "OK" / "KO" / "NA", o = observation
   bilan   = "OUI" (suit les exigences) / "NON"
   ok      = "OUI" / "NON" (conforme)
   -------------------------------------------------------------------------- */
var CTRL_LOCAUX = [
  ["non",  "Pollution non spécifique", "Locaux à pollution non spécifique (Art. 3.2)"],
  ["spec", "Pollution spécifique",     "Locaux à pollution spécifique (Art. 4.2.a)"],
  ["rec",  "Avec recyclage",           "Locaux avec système de recyclage (Art. 4.2.b – contrôle semestriel)"]
];
function ctrlPoint(nom) { return { n: nom || "", d: "", qr: "", vr: "", v: "", q: "", ok: "" }; }
function ctrlLigne(l, u) { return { l: l || "", u: u || "", r: "", m: "", ok: "" }; }

/* Mêmes lignes que le « côté électrique et acoustique » du rapport de mise en
   service (ELEC, LIGNES_PHASES / LIGNES_VARIO / LIGNES_BRUIT dans rapport-mesure.js).
   Libellé « Extraction – PH 1 » : le début (avant « – ») = le ventilateur. */
var CTRL_VENTILOS = ["Extraction", "Soufflage"];
function lignesPour(ventilos, modele) {
  var res = [];
  ventilos.forEach(function (v) {
    modele.forEach(function (x) { res.push(ctrlLigne(v + " – " + x[0], x[1])); });
  });
  return res;
}
function ctrlElec()  { return lignesPour(CTRL_VENTILOS, LIGNES_PHASES); }
function ctrlVario() { return lignesPour(CTRL_VENTILOS, LIGNES_VARIO); }
function ctrlBruit() { return LIGNES_BRUIT.map(function (x) { return ctrlLigne(x[0], x[1]); }); }

function CTRL() {
  return {
    t: "ctrl", locaux: "", refNo: "", refDate: "",
    points: [ctrlPoint("Débit global d'air extrait / d'air neuf")],
    elec: ctrlElec(),
    vario: ctrlVario(),
    sansVario: false,
    bruit: ctrlBruit(),
    sansBruit: false,
    autres: [ctrlLigne("Pression statique", "Pa")],
    examens: [
      { l: "Examen visuel des installations (gaines, captages, ventilateurs, épurateurs)", s: "", o: "" },
      { l: "Filtres (état, perte de charge)", s: "", o: "" },
      { l: "Systèmes de surveillance", s: "", o: "" }
    ],
    bilan: ""
  };
}

/* Bloc ctrl d'une ancienne version : on ajoute l'électrique triphasé et le
   variateur, et on retire l'ancienne ligne unique « Intensité absorbée du moteur »
   si elle n'avait pas été remplie. */
function ctrlMigrer(b) {
  /* Une liste jamais remplie (aucune valeur) est remplacée par la version actuelle */
  var vide = function (L) { return !L || L.every(function (a) { return !String(a.r).trim() && !String(a.m).trim() && !a.ok; }); };
  var ancienne = function (L, motif) { return !L || (vide(L) && L.some(function (a) { return motif.test(a.l); })); };
  if (ancienne(b.elec, /^Intensité absorbée – phase/)) b.elec = ctrlElec();
  if (ancienne(b.vario, /^(Fréquence|Tension|Intensité) de sortie$/)) b.vario = ctrlVario();
  if (!b.bruit) b.bruit = ctrlBruit();
  b.autres = (b.autres || []).filter(function (a) {
    return !(a.l === "Intensité absorbée du moteur" && !String(a.r).trim() && !String(a.m).trim() && !a.ok);
  });
  return b;
}

/* Texte → nombre ("12,5" → 12.5). NaN si vide ou illisible. */
function num(x) { return parseFloat(String(x == null ? "" : x).replace(",", ".")); }
/* Section d'une gaine ronde en m² à partir du Ø en mm */
function section(dmm) { var d = num(dmm); return d > 0 ? Math.PI * d * d / 4e6 : NaN; }

/* Vitesse de RÉFÉRENCE (m/s) = débit de référence (m³/h) / 3600 / section.
   Sans Ø, on prend la vitesse de référence tapée ou importée (p.vr). */
function ctrlVRef(p) {
  var s = section(p.d), q = num(p.qr);
  if (s > 0 && q >= 0) return q / 3600 / s;
  var v = num(p.vr); return v >= 0 ? v : null;
}
/* Valeurs MESURÉES : tapées par le technicien, jamais calculées */
function ctrlVMes(p) { var v = num(p.v); return v >= 0 ? v : null; }
function ctrlQMes(p) { var q = num(p.q); return q >= 0 ? q : null; }

/* Écart en % avec la référence : sur le débit si on l'a, sinon sur la vitesse */
function ctrlEcart(p) {
  var q = ctrlQMes(p), qr = num(p.qr);
  if (q != null && qr > 0) return (q - qr) / qr * 100;
  var v = ctrlVMes(p), vr = ctrlVRef(p);
  return v != null && vr > 0 ? (v - vr) / vr * 100 : null;
}
function ctrlEcartTexte(p) { var e = ctrlEcart(p); return e == null ? "" : (e > 0 ? "+" : "") + nf(e) + " %"; }

/* Conversion en blocs ordinaires (texte + tableaux) pour l'aperçu et le Word */
function ctrlBlocks(b) {
  ctrlMigrer(b);
  var tiret = function (x) { return String(x == null ? "" : x).trim() || "—"; };
  var ouiNon = function (ok) { return ok === "OUI" ? "OUI" : ok === "NON" ? "**NON**" : "—"; };
  var avecUnite = function (v, u) { return String(v == null ? "" : v).trim() ? v + (u ? " " + u : "") : "—"; };
  /* col3 = null : pas de colonne « mesuré » (paramètres du variateur : consigne seulement) */
  var tableau = function (titre, col1, col2, col3, lignes) {
    return { t: "table", w1: 34, title: titre, cols: [col1, col2].concat(col3 ? [col3] : [], ["Conforme"]),
      rows: lignes.map(function (a) { return [tiret(a.l), avecUnite(a.r, a.u)].concat(col3 ? [avecUnite(a.m, a.u)] : [], [ouiNon(a.ok)]); }) };
  };
  var loc = CTRL_LOCAUX.filter(function (x) { return x[0] === b.locaux; })[0];
  var ref = [b.refNo ? "n° " + b.refNo : "", b.refDate ? "du " + fmtDate(b.refDate) : ""].filter(Boolean).join(" ");
  var out = [];

  out.push(T("**Type de locaux :** " + (loc ? loc[2] : "[________]")
    + "\n**Rapport de mise en service de référence :** " + (ref || "[________]")));

  if (!b.sansDebits) out.push({ t: "table", w1: 22, title: "Débits : valeurs de référence et mesures du jour",
    cols: ["Point de mesure", "Ø gaine (mm)", "Q réf. (m³/h)", "V réf. (m/s)", "V mesurée (m/s)", "Q mesuré (m³/h)", "Écart", "Conforme"],
    rows: b.points.map(function (p) {
      var vr = ctrlVRef(p);
      return [tiret(p.n), tiret(p.d), tiret(p.qr), vr == null ? "—" : nf(vr), tiret(p.v), tiret(p.q), tiret(ctrlEcartTexte(p)), ouiNon(p.ok)];
    }) });

  /* Lignes « Extraction – PH 1 » : un tableau par ventilateur (« INTENSITÉS SUR PHASES – EXTRACTION ») */
  var parVentilo = function (titre, col1, col2, col3, lignes) {
    var groupes = [], index = {};
    lignes.forEach(function (a) {
      var m = /^(.+?) – (.+)$/.exec(a.l || ""), g = m ? m[1] : "", l = m ? m[2] : a.l;
      if (!(g in index)) { index[g] = groupes.length; groupes.push({ g: g, lignes: [] }); }
      groupes[index[g]].lignes.push({ l: l, u: a.u, r: a.r, m: a.m, ok: a.ok });
    });
    groupes.forEach(function (x) { out.push(tableau((titre + (x.g ? " – " + x.g : "")).toUpperCase(), col1, col2, col3, x.lignes)); });
  };
  if (!b.sansElec) parVentilo("Intensités sur phases", "Paramètre", "Valeur de référence", "Valeur mesurée", b.elec);
  if (b.sansVario) out.push(T("**Variateur de fréquence :** sans objet (le ventilateur n'en possède pas)."));
  else parVentilo("Variateur", "Paramètre du variateur", "Valeur de référence / consigne", null, b.vario);
  if (!b.sansBruit && b.bruit.length) out.push(tableau("MESURE DE BRUIT", "Point de mesure", "Valeur de référence", "Valeur mesurée", b.bruit));
  if (!b.sansAutres && b.autres.length) out.push(tableau("Autres paramètres", "Paramètre", "Valeur de référence", "Valeur mesurée", b.autres));

  if (!b.sansExamens) out.push({ t: "table", w1: 44, title: "Examens",
    cols: ["Examen", "Résultat", "Observation"],
    rows: b.examens.map(function (x) {
      return [tiret(x.l), x.s === "OK" ? "OK" : x.s === "KO" ? "**À reprendre**" : x.s === "NA" ? "N/A" : "—", tiret(x.o)];
    }) });

  out.push(T("**Bilan du contrôle :** " + (b.bilan === "OUI"
    ? "L'installation **SUIT les exigences** de l'Arrêté du 08/10/1987."
    : b.bilan === "NON" ? "L'installation **NE SUIT PAS les exigences** de l'Arrêté du 08/10/1987 (voir préconisations)."
    : "[________]")));
  return out;
}


/* --------------------------------------------------------------------------
   5. CHANGER DE TYPE DE RAPPORT OU DE CAS
   m = "mesure" ou "interv", force = sans demander confirmation, cas = "huile" / "cta" / "poussiere"
   -------------------------------------------------------------------------- */
/* Titre d'un nouveau rapport d'intervention : 1re ligne = titre, lignes suivantes =
   sous-titres (page de garde). Modifiable dans « En-tête du rapport ». */
var TITRE_PERIODIQUE = "RAPPORT D'INTERVENTION\nContrôle périodique annuel – Maintenance";
var TITRES_ITV_ANCIENS = ["RAPPORT D'INTERVENTION", "RAPPORT DE CONTRÔLE PÉRIODIQUE ANNUEL"];

function setMode(m, force, cas) {
  cas = cas || state.cas || "huile";
  if (m === state.mode && (m !== "interv" || cas === state.cas)) return;   // rien ne change
  if (!force && !confirm("Changer de type ou de cas ?\n\nLes parties du rapport en cours seront remplacées (l'en-tête est conservé).")) {
    renderEditor();
    return;
  }

  /* On vide les parties (l'en-tête state.info est gardé) */
  state.mode = m;
  state.cas = cas;
  state.order = [];
  state.secs = {};
  state.on = {};
  state.types = { non: false, spec: false, rec: false };
  delete state.hid;   // nouveau rapport = nouvelle fiche dans l'historique (voir js/app/historique.js)

  if (m === "interv") {
    state.info.titre = TITRE_PERIODIQUE;
    state.info.sous = "";
    if (!state.info.interv) state.info.interv = "Maintenance préventive";
    var S = itvSecs(cas), C0 = ITV_CAS[cas];
    C0.ord.forEach(function (k) {
      mk1(k, S[k]);
      state.order.push(k);
      state.on[k] = C0.on.indexOf(k) > -1;
    });
  } else {
    state.info.titre = TITRE_MESURE;
    state.info.sous = DEFSOUS;
    BASE_ORDRE.forEach(function (k) { mk1(k, BASE[k]); state.order.push(k); });
  }
  renderEditor();
  renderPreview();
}


/* --------------------------------------------------------------------------
   6. CALCULS DE DÉBIT : Q (m³/h) = V × π × Ø² / 4 × 3600   (Ø en mm, V en m/s)
   -------------------------------------------------------------------------- */

/* Nombre → texte à 1 décimale avec virgule (12.34 → "12,3") */
function nf(x) { return String(Math.round(x * 10) / 10).replace(".", ","); }
/* Nombre → texte arrondi à l'unité */
function nf0(x) { return String(Math.round(x)); }

/* Débit à partir du diamètre d (mm) et de la vitesse v (m/s). null si impossible. */
function qc(d, v) {
  d = parseFloat(String(d).replace(",", "."));
  v = parseFloat(String(v).replace(",", "."));
  return d > 0 && v >= 0 ? v * Math.PI * d * d / 4e6 * 3600 : null;
}

/* Débits d'une ligne, année par année. Un Ø vide reprend celui de l'année
   précédente (ou, au début, celui de la première année renseignée). */
function cmpQ(b, r) {
  var d = "", res = [];
  r.y.forEach(function (c) { if (!d && String(c.d).trim()) d = c.d; });
  r.y.forEach(function (c) {
    if (String(c.d).trim()) d = c.d;
    res.push({ d: d, v: c.v, q: qc(d, c.v) });
  });
  return res;
}

/* Un tableau par machine : titre = nom de la machine, puis une ligne par année */
function cmpTbls(b) {
  cmpY(b);
  return b.rows.map(function (r) {
    var c = cmpQ(b, r);
    return {
      t: "table", title: vv(r.m), w1: 16,
      cols: ["ANNEE", "Ø Gaine (mm)", "V (m/s)", "Débit (m³/h)"],
      rows: c.map(function (x, k) {
        return ["**" + (b.years[k] || "") + "**",
                String(x.d).trim() || "—",
                String(x.v).trim() || "—",
                x.q == null ? "—" : nf0(x.q)];
      })
    };
  });
}


/* --------------------------------------------------------------------------
   7. CONVERSION DES BLOCS SPÉCIAUX EN TABLEAUX (pour l'aperçu et le Word)
   -------------------------------------------------------------------------- */

/* Vérification d'équipement → tableau Point / (Situation) / (Valeur) / Correct / Défaut / Observation */
function chkTbl(b) {
  var hv = !!b.hasVal, hs = !!b.hasSit;
  return {
    t: "table", w1: hv || hs ? 28 : 36, wl: 28,
    cols: ["Point de contrôle"].concat(hs ? ["Situation"] : [], hv ? ["Valeur relevée"] : [], ["Correct", "Défaut", "Observation"]),
    rows: b.rows.map(function (r) {
      var obs = (r.s === "NA" ? "N/A" : "") + (r.s === "NA" && r.o ? " – " : "") + (r.o || "");
      return [r.l || "[_____]"]
        .concat(hs ? [r.sit || ""] : [], hv ? [r.v || ""] : [],
                [r.s === "OK" ? "x" : "", r.s === "KO" ? "**x**" : "", obs]);
    })
  };
}

/* Périodicité → tableau avec une croix par fréquence */
function perioTbl(b) {
  return {
    t: "table", w1: 38,
    cols: ["Opérations", "Appareil", "Hebdo", "Mensuel", "Trimestriel", "Annuel"],
    rows: b.rows.map(function (r) {
      return [r.o || "[_____]", r.a || "—"].concat("HMTA".split("").map(function (k) {
        return r.p.indexOf(k) > -1 ? "**x**" : "";
      }));
    })
  };
}


/* --------------------------------------------------------------------------
   8. SYNTHÈSE AUTOMATIQUE DES DÉFAUTS (partie Conclusion)
   On parcourt les parties incluses et on liste chaque point marqué « Défaut ».
   -------------------------------------------------------------------------- */
function synthRows() {
  var lignes = [];
  state.order.forEach(function (k) {
    if (!state.on[k]) return;
    state.secs[k].blocks.forEach(function (b) {
      if (b.t === "ctrl") {   // contrôle périodique : points non conformes et examens à reprendre
        (b.sansDebits ? [] : b.points).forEach(function (p) { if (p.ok === "NON") lignes.push(["Contrôle périodique", "Débit : " + (p.n || "point"), "Non conforme " + ctrlEcartTexte(p)]); });
        ctrlMigrer(b);
        (b.sansElec ? [] : b.elec).concat(b.sansBruit ? [] : b.bruit, b.sansAutres ? [] : b.autres).forEach(function (a) {
          if (a.ok === "NON") lignes.push(["Contrôle périodique", a.l || "Paramètre", "Non conforme (mesuré : " + (String(a.m).trim() ? a.m + (a.u ? " " + a.u : "") : "—") + ")"]);
        });
        (b.sansVario ? [] : b.vario).forEach(function (a) {
          if (a.ok === "NON") lignes.push(["Contrôle périodique", a.l || "Paramètre du variateur", "Non conforme (consigne : " + (String(a.r).trim() ? a.r + (a.u ? " " + a.u : "") : "—") + ")"]);
        });
        (b.sansExamens ? [] : b.examens).forEach(function (x) { if (x.s === "KO") lignes.push(["Contrôle périodique", x.l, x.o || "À reprendre"]); });
        return;
      }
      if (b.t !== "chk") return;
      b.rows.forEach(function (r) {
        if (r.s === "KO") lignes.push([b.name || "Équipement", r.l, r.o || "À préciser"]);
      });
    });
  });
  return lignes;
}
function synthBlk() {
  var R = synthRows();
  return R.length ? { t: "table", w1: 26, cols: ["Équipement / machine", "Point", "Constat"], rows: R } : null;
}
/* Version aperçu (U = liste des morceaux de page) et version Word */
function synthU(U, k, i) {
  var s = synthBlk();
  if (s) tblU(U, s, "s" + k + "_" + i);
  else txtU(U, "Aucun défaut relevé lors des vérifications.");
}
function synthW() {
  var s = synthBlk();
  return s ? tbW(s) : tW("Aucun défaut relevé lors des vérifications.");
}


/* --------------------------------------------------------------------------
   9. PAGE DE GARDE DU RAPPORT D'INTERVENTION
   coverU = version aperçu (HTML), coverW = version Word (XML).
   -------------------------------------------------------------------------- */
function coverU(U) {
  var I = state.info, d = I.date ? fmtDate(I.date) : "", td = "padding:4px 6px;";
  var cellule = function (lib, val) {
    return '<td style="' + B + td + '"><b><i>' + lib + "</i></b></td>"
         + '<td style="' + B + td + '"><i>' + esc(val || "") + "</i></td>";
  };
  var lignes = String(I.titre || "RAPPORT D'INTERVENTION").split(/\r?\n/).filter(function (x) { return x.trim(); });
  lignes = lignes.map(function (x) { return x.toUpperCase(); });   // titre en majuscules
  var titre = lignes[0] || "RAPPORT D'INTERVENTION", sousTitres = lignes.slice(1);   // lignes suivantes = sous-titres

  U.push(blk('<p style="text-align:center;font-size:24pt;font-weight:bold;font-style:italic;color:#' + BLUE + ';margin:140pt 0 0">' + esc(titre) + "</p>"));
  sousTitres.forEach(function (x) {
    U.push(blk('<p style="text-align:center;font-size:15pt;font-weight:bold;color:#' + BLUE + ';margin:8pt 0 0">' + esc(x) + "</p>"));
  });
  U.push(blk('<p style="text-align:center;font-size:20pt;font-weight:bold;font-style:italic;color:#' + BLUE + ';margin:70pt 0 0">' + esc(I.interv || "") + "<br>" + d + "</p>"));
  U.push(blk('<table style="border-collapse:collapse;width:100%;table-layout:fixed;margin:130pt 0 0">'
    + "<tr>" + cellule("Client", I.client) + cellule("Date", d) + "</tr>"
    + "<tr>" + cellule("Intervenant", I.operateur) + cellule("Site", I.site) + "</tr>"
    + "<tr>" + cellule("Réf. dossier", I.affaire) + cellule("Projet", I.projet) + "</tr></table>"));
}

function coverW() {
  var I = state.info, d = fmtDate(I.date);
  var cellule = function (w, t, gras) { return wcell(w, wp(wr(t || "", { b: gras, i: 1, sz: 20 }), { af: 0 })); };
  var lignes = String(I.titre || "RAPPORT D'INTERVENTION").split(/\r?\n/).filter(function (x) { return x.trim(); });
  lignes = lignes.map(function (x) { return x.toUpperCase(); });   // titre en majuscules
  var titre = lignes[0] || "RAPPORT D'INTERVENTION", sousTitres = lignes.slice(1);   // lignes suivantes = sous-titres

  return wp(wr(titre, { b: 1, i: 1, c: BLUE, sz: 48 }), { jc: "center", bf: 2400, af: 0 })
    + sousTitres.map(function (x) { return wp(wr(x, { b: 1, c: BLUE, sz: 30 }), { jc: "center", bf: 160, af: 0 }); }).join("")
    + wp(wr(I.interv || "", { b: 1, i: 1, c: BLUE, sz: 40 }), { jc: "center", bf: 1400, af: 0 })
    + wp(wr(d, { b: 1, i: 1, c: BLUE, sz: 40 }), { jc: "center", af: 0 })
    + wp("", { bf: 2300, af: 0 })
    + wtbl([1500, 3036, 1500, 3036],
        wrow(cellule(1500, "Client", 1) + cellule(3036, I.client) + cellule(1500, "Date", 1) + cellule(3036, d))
      + wrow(cellule(1500, "Intervenant", 1) + cellule(3036, I.operateur) + cellule(1500, "Site", 1) + cellule(3036, I.site))
      + wrow(cellule(1500, "Réf. dossier", 1) + cellule(3036, I.affaire) + cellule(1500, "Projet", 1) + cellule(3036, I.projet)))
    + wp("", { af: 0 });
}


/* --------------------------------------------------------------------------
   10. RÉF. DOSSIER ET PROJET (les deux types de rapport)
   - en bas de la page de garde du rapport de mise en service (garde2U / garde2W) ;
     le rapport d'intervention les a dans le tableau de sa page de garde ;
   - repris en haut de la 2e page (page2U / page2W), qui commence alors par eux.
   page2U / page2W renvoient vrai / le XML si quelque chose est affiché, sinon faux / "".
   -------------------------------------------------------------------------- */
function refDossierLignes() {
  var I = state.info, L = [];
  if (String(I.affaire || "").trim()) L.push(["Réf. dossier", String(I.affaire).trim()]);
  if (String(I.projet || "").trim()) L.push(["Projet", String(I.projet).trim()]);
  return L;
}
function garde2U(U) {
  var L = refDossierLignes();
  if (!L.length) return;
  var td = "padding:4px 6px;" + B;
  U.push(blk('<table style="border-collapse:collapse;width:100%;table-layout:fixed;margin:' + (state.info.client ? 300 : 330) + 'pt 0 0"><tr>'
    + L.map(function (x) { return '<td style="' + td + 'width:18%"><b><i>' + x[0] + '</i></b></td><td style="' + td + '"><i>' + esc(x[1]) + "</i></td>"; }).join("")
    + "</tr></table>"));
}
function garde2W() {
  var L = refDossierLignes();
  if (!L.length) return "";
  var lib = L.length === 2 ? 1500 : 2000, val = L.length === 2 ? 3036 : 7072;
  var cellule = function (w, t, gras) { return wcell(w, wp(wr(t || "", { b: gras, i: 1, sz: 20 }), { af: 0 })); };
  return wp("", { bf: state.info.client ? 5200 : 5600, af: 0 })
    + wtbl(L.map(function () { return [lib, val]; }).reduce(function (a, x) { return a.concat(x); }, []),
        wrow(L.map(function (x) { return cellule(lib, x[0], 1) + cellule(val, x[1]); }).join("")))
    + wp("", { af: 0 });
}
function page2U(U) {
  var L = refDossierLignes();
  if (!L.length) return false;
  U.push(blk('<p style="text-align:right;font-size:11pt;font-weight:bold;font-style:italic;color:#' + BLUE + ';margin:0 0 6pt">'
    + L.map(function (x) { return x[0] + " : " + esc(x[1]); }).join("<br>") + "</p>", { brk: 1, keep: 1 }));
  return true;
}
function page2W() {
  var L = refDossierLignes();
  return L.map(function (x, k) {
    return wp(wr(x[0] + " : " + x[1], { b: 1, i: 1, c: BLUE, sz: 22 }), { jc: "right", pb: k === 0, af: 40 });
  }).join("");
}
