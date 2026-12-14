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
   Chaque ligne : [opération, appareil, fréquences]
   -------------------------------------------------------------------------- */
var PER = [
  ["Nettoyage pré-filtre métallique", "Groupe HP", "H"],
  ["Vérification groupe, aspect général", "", "T"],
  ["Vérification réseaux, tubes, raccords, flexibles", "", "A"],
  ["Vérification fonctionnement turbine", "", "H"],
  ["Vérification manchettes souples, plots anti-vibratiles", "CTA", "T"],
  ["Vérification et changement pile de secours du régulateur", "", "A"],
  ["Vérification des connexions électriques", "", "A"],
  ["Vérification des éléments filtrants", "", "HMTA"],
  ["Vérification aspect général des réseaux", "Réseaux", "A"],
  ["Vérification fonctionnement des clapets sur réseaux", "", "M"],
  ["Vérification et nettoyage des grilles de soufflage et de reprise", "Grilles", "T"],
  ["Mesures aérauliques par personne compétente", "", "A"]
];
function PERIO() {
  return { t: "perio", rows: PER.map(function (x) { return { o: x[0], a: x[1], p: x[2] }; }) };
}


/* --------------------------------------------------------------------------
   4. LES 3 CAS D'INSTALLATION
   ord = ordre des parties ; on = parties cochées au départ (les autres restent cochables)
   « i_ctrl » (contrôle périodique annuel) est proposé dans les 3 cas, décoché :
   on le coche quand l'intervention est un contrôle annuel.
   -------------------------------------------------------------------------- */
var CAS = [["huile", "Brouillard d'huile"], ["cta", "CTA"], ["poussiere", "Dépoussiéreur"]];

var ITV_CAS = {
  huile: {
    ord: ["i_inst", "i_verif", "i_mes", "i_ctrl", "i_app", "i_act", "i_bon", "i_perio", "i_concl"],
    on:  ["i_inst", "i_verif", "i_mes", "i_app", "i_concl"]
  },
  cta: {
    ord: ["i_inst", "i_verif", "i_act", "i_app", "i_mes", "i_ctrl", "i_bon", "i_perio", "i_concl"],
    on:  ["i_inst", "i_verif", "i_act", "i_app", "i_mes", "i_bon", "i_perio", "i_concl"]
  },
  poussiere: {
    ord: ["i_inst", "i_verif", "i_app", "i_mes", "i_ctrl", "i_act", "i_bon", "i_perio", "i_concl"],
    on:  ["i_inst", "i_verif", "i_app", "i_mes", "i_concl"]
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
      LN("Observations et analyse des écarts :", 4)
    ]},

    i_app: { titre: "APPAREILS DE MESURE ET CERTIFICATS D'ÉTALONNAGE", blocks: [
      KV(1, [C("Installation", [], { v: ZL }), C("Polluants spécifiques", [], { v: pol })], 1),
      tiB(TBL(INSTR, [["Multimètre TESTO", Z, Z], ["Anémomètre (sonde à fil chaud)", Z, Z], [Z, Z, Z]], 26), "Appareils de mesure et certificats d'étalonnage"),
      tiB(IT([]), "Certificats d'étalonnage (PDF / photos)"),
      LN("Prises d'intensité des moteurs :", 3)
    ]},

    /* Contrôle périodique annuel de l'arrêté du 8 octobre 1987 :
       on compare les mesures du jour aux valeurs du rapport de mesure initial. */
    i_ctrl: { titre: "CONTRÔLE PÉRIODIQUE ANNUEL (ARRÊTÉ DU 8 OCTOBRE 1987)", blocks: [
      T("Comparaison des mesures du jour avec les valeurs de référence du rapport de mesure initial (Dossier de Valeurs de Référence).", "i"),
      KV(1, [
        C("Type de locaux", [
          "Locaux à pollution non spécifique (Art. 3.2)",
          "Locaux à pollution spécifique (Art. 4.2.a)",
          "Locaux avec système de recyclage (Art. 4.2.b – contrôle semestriel)"
        ], { nl: 1 }),
        C("Rapport de référence", [], { v: "N° / date du rapport de mesure initial : " + ZL })
      ], 1),
      tiB(TBL(CONF, [
        ["Débit global d'air neuf / d'air extrait", Z + " m³/h", Z + " m³/h", "☐ OUI ☐ NON"],
        ["Débit par local / par captage",           Z + " m³/h", Z + " m³/h", "☐ OUI ☐ NON"],
        ["Pression statique aux points de référence", Z + " Pa", Z + " Pa", "☐ OUI ☐ NON"],
        ["Intensité absorbée du moteur",            Z + " A",    Z + " A",    "☐ OUI ☐ NON"]
      ], 34), "Valeurs de référence / valeurs mesurées"),
      KV(1, [
        C("Examen visuel des installations", ["OK", "À nettoyer/réparer"], { nl: 1,
          v: "État des gaines, captages, ventilateurs, dépoussiéreurs, épurateurs :" }),
        C("Contrôle des filtres", ["OK", "À remplacer"], { nl: 1,
          v: "Perte de charge relevée : [____] Pa │ Max admise : [____] Pa" }),
        C("Systèmes de surveillance", ["OK", "Défaut constaté"], { nl: 1,
          v: "Contrôle de l'état et du bon fonctionnement :" })
      ]),
      KV(1, [
        C("", [
          "L'installation **SUIT les exigences** de l'Arrêté du 08/10/1987.",
          "L'installation **NE SUIT PAS les exigences** de l'Arrêté du 08/10/1987 (voir préconisations)."
        ], { ti: "Bilan du contrôle annuel" })
      ], 1)
    ]},

    i_bon: { titre: "BON D'INTERVENTION", blocks: [IT([])] },

    i_perio: { titre: "CONTRÔLE ET PRÉCONISATIONS (PÉRIODICITÉ)", blocks: [PERIO()] },

    i_concl: { titre: "CONCLUSION ET PRÉCONISATIONS", blocks: [
      { t: "synth" },                          // synthèse automatique des défauts
      LN("Bilan et préconisations :", 5),
      SG()
    ]}
  };
}


/* --------------------------------------------------------------------------
   5. CHANGER DE TYPE DE RAPPORT OU DE CAS
   m = "mesure" ou "interv", force = sans demander confirmation, cas = "huile" / "cta" / "poussiere"
   -------------------------------------------------------------------------- */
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
    state.info.titre = "RAPPORT D'INTERVENTION";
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
  var titre = String(I.titre || "RAPPORT D'INTERVENTION").split(/\r?\n/)[0];

  U.push(blk('<p style="text-align:center;font-size:24pt;font-weight:bold;font-style:italic;color:#' + BLUE + ';margin:140pt 0 0">' + esc(titre) + "</p>"));
  U.push(blk('<p style="text-align:center;font-size:20pt;font-weight:bold;font-style:italic;color:#' + BLUE + ';margin:70pt 0 0">' + esc(I.interv || "") + "<br>" + d + "</p>"));
  U.push(blk('<table style="border-collapse:collapse;width:100%;table-layout:fixed;margin:150pt 0 0">'
    + "<tr>" + cellule("Client", I.client) + cellule("Date", d) + "</tr>"
    + "<tr>" + cellule("Référence AAI", I.affaire) + cellule("Intervenant", I.operateur) + "</tr></table>"));
}

function coverW() {
  var I = state.info, d = fmtDate(I.date);
  var cellule = function (w, t, gras) { return wcell(w, wp(wr(t || "", { b: gras, i: 1, sz: 20 }), { af: 0 })); };
  var titre = String(I.titre || "RAPPORT D'INTERVENTION").split(/\r?\n/)[0];

  return wp(wr(titre, { b: 1, i: 1, c: BLUE, sz: 48 }), { jc: "center", bf: 2400, af: 0 })
    + wp(wr(I.interv || "", { b: 1, i: 1, c: BLUE, sz: 40 }), { jc: "center", bf: 1400, af: 0 })
    + wp(wr(d, { b: 1, i: 1, c: BLUE, sz: 40 }), { jc: "center", af: 0 })
    + wp("", { bf: 2600, af: 0 })
    + wtbl([1500, 3036, 1500, 3036],
        wrow(cellule(1500, "Client", 1) + cellule(3036, I.client) + cellule(1500, "Date", 1) + cellule(3036, d))
      + wrow(cellule(1500, "Référence AAI", 1) + cellule(3036, I.affaire) + cellule(1500, "Intervenant", 1) + cellule(3036, I.operateur)))
    + wp("", { af: 0 });
}
