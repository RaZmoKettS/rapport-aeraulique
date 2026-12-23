/* ==========================================================================
   RAPPORT DE MESURE — DONNÉES
   --------------------------------------------------------------------------
   Ce fichier décrit LE CONTENU du rapport de mesure (arrêté du 8 octobre 1987) :
   quelles parties il contient, quels tableaux, quels textes par défaut.
   Il ne dessine rien à l'écran : d'autres fichiers lisent ces données pour
   afficher le formulaire (js/editeur), l'aperçu A4 (js/apercu) et le Word (js/export).

   👉 Pour changer un texte ou un tableau du rapport : c'est ICI.
      Modifiez, enregistrez, puis rechargez la page (F5).

   Vocabulaire utilisé dans tout le programme :
   - une PARTIE (ou section) = un titre + une liste de BLOCS ;
   - un BLOC = un élément de la partie : sous-titre, texte, tableau, photos…
   - « state » (l'état) = TOUTES les données du rapport en cours. C'est lui
     qui est enregistré sur l'appareil et exporté en Word.
   ========================================================================== */
"use strict";


/* --------------------------------------------------------------------------
   1. CONSTANTES PARTAGÉES (utilisées aussi par les autres fichiers)
   -------------------------------------------------------------------------- */
var BLUE = "4A7EBB";   // bleu AAI des titres (code couleur sans le #)
var CAP  = 860;        // hauteur utile d'une page A4 dans l'aperçu (en pixels)
var PM = {}, NP = 1, IM = [], TB = {};   // mémoires de travail de la pagination (aperçu)
var B  = "border:1px solid #000;";       // style de bordure des tableaux de l'aperçu

/* Les « trous » à remplir. Dans un texte ou une case de tableau :
   - "[________]"   = champ vide (affiché comme une case de saisie dans le formulaire) ;
   - "{{texte}}"    = champ rempli (le texte saisi est entre doubles accolades) ;
   - "☐ OUI ☐ NON"  = cases à cocher (☒ = cochée).                                    */
var Z  = "[________]";
var ZL = "[________________________]";   // champ vide plus long


/* --------------------------------------------------------------------------
   2. PETITES FONCTIONS QUI FABRIQUENT LES BLOCS
   Chaque fonction renvoie un objet simple. La lettre "t" donne le type du bloc.
   -------------------------------------------------------------------------- */

/* Une ligne de type « champ » avec des cases à cocher.
   l = libellé, o = liste des cases à cocher, x = options en plus (v = valeur…) */
function C(l, o, x) {
  x = x || {};
  x.l = l;
  x.o = (o || []).map(function (texte) {
    return { l: texte, c: false, f: 1 };   // c = cochée ?  f = libellé fixe
  });
  if (x.v == null) x.v = "";
  return x;
}

function H(v)          { return { t: "h", v: v }; }                          // sous-titre
function T(v, st)      { return { t: "text", v: v, st: st || "" }; }         // paragraphe (st : "i" italique, "b" gras)
function KV(c, r, nb)  { return { t: "kv", cols: c, rows: r, nb: nb ? 1 : 0 }; } // tableau « libellé : valeur »
function TBL(c, r, w)  { return { t: "table", cols: c, rows: r, w1: w || 0 }; }  // tableau (c = colonnes, r = lignes, w = largeur 1re colonne en %)
function LN(l, n)      { return { t: "lines", l: l, n: n, v: "" }; }        // zone de texte libre (n lignes à imprimer si vide)
function IT(a)         { return { t: "items", items: a }; }                  // photos / schémas

/* Répète n fois la même ligne de tableau (copie à chaque fois) */
function R(n, ligne) {
  var lignes = [];
  for (var i = 0; i < n; i++) lignes.push(ligne.slice());
  return lignes;
}

/* En-têtes de colonnes réutilisés */
var CONF  = ["Paramètres à contrôler", "Valeur de référence", "Valeur mesurée", "Suit les exigences"];
var INSTR = ["Type d'appareil", "Référence (marque, modèle, n° de série)", "Certificat d'étalonnage (n°, date)"];

/* Bloc « Date et signature » (date du jour par défaut) */
function SG() {
  return { t: "sign", date: new Date().toISOString().slice(0, 10), box: 1, img: null };
}

/* Bloc « Filtres et manomètre » : type, dimensions, quantité, ΔP lue et photo du manomètre.
   Écran de saisie, menus déroulants et tableau imprimé : js/editeur/filtres.js */
function FILT() {
  return { t: "filt", ti: "Filtres et manomètre", rows: [{ ty: "", dim: "", nb: "", dp: "", dpmax: "" }], items: [] };
}

/* Bloc « Machine » : relevé débit / vitesse / pression pour 4 points (mesuré + référence) */
function MACH() {
  return {
    t: "mach",
    name: "",
    rows: [1, 2, 3, 4].map(function (i) {
      return { n: String(i), q: "", qr: "", v: "", vr: "", p: "", pr: "", ok: "" };
    })
  };
}


/* --------------------------------------------------------------------------
   3. PARTIES DE BASE DU RAPPORT DE MESURE
   fixed = partie figée (pas de blocs modifiables), req = obligatoire,
   pb = saut de page avant la partie.
   -------------------------------------------------------------------------- */
var BASE = {

  ident: { titre: "IDENTIFICATION ET OBJET DU RAPPORT", fixed: true, req: true, pb: true, blocks: [
    KV(2, [
      C("Date", [], { v: "{date}" }),               // {date}, {site}… sont remplacés par l'en-tête du rapport
      C("Opérateur", [], { v: "{operateur}" }),
      C("Site", [], { v: "{site}" }),
      C("Responsable", [], { v: "{responsable}" })
    ]),
    /* Le rapport de mesure sert uniquement au rapport INITIAL.
       Le contrôle annuel se fait dans le rapport d'intervention (partie « Contrôle périodique annuel »). */
    KV(1, [
      C("Nature de l'intervention", [
        "Établissement du **Dossier de Valeurs de Référence** (Art. 2a)"
      ], { nl: 1 })
    ])
  ]},

  schemas: { titre: "IMPLANTATION ET REPÉRAGE DES POINTS DE MESURE (SCHÉMAS)", req: true, blocks: [
    { t: "text",
      v: "Voici le schéma d'implantation de l'installation. Les points de mesure y sont repérés par un numéro, repris dans le tableau de relevé des mesures de la partie suivante.",
      st: "", lock: 1 },   // lock = texte non supprimable
    IT([])
  ]},

  mesures: { titre: "RELEVÉ DES MESURES DE RÉFÉRENCE (RÉSEAU ET CAPTAGES)", req: true, blocks: [
    T("Reportez ici les mesures effectuées pour chaque point numéroté sur le schéma.", "i"),
    MACH(),
    FILT()   // filtres et manomètre, avec les mesures (js/editeur/filtres.js)
  ]},

  instr: { titre: "INSTRUMENTS DE MESURE ET CERTIFICATS D'ÉTALONNAGE", blocks: [
    T("Appareils utilisés pour ces mesures. Importez le certificat d'étalonnage de chaque appareil (PDF ou photo) : ses pages sont ajoutées à la suite du rapport.", "i"),
    TBL(INSTR, R(3, [Z, Z, Z]), 26),
    IT([])
  ]},

  concl: { titre: "CONCLUSION, ENTRETIEN ET RESPECT DES EXIGENCES", req: true, blocks: [
    T("**Rappel réglementaire :** Les mesures du présent rapport ne dispensent pas le chef d'établissement de l'entretien, du nettoyage de l'installation et du remplacement des éléments défectueux."),
    T("Bilan de l'installation :", "b"),
    KV(1, [
      C("", [
        "L'installation **SUIT les exigences** de l'Arrêté du 08/10/1987."
      ], { ti: "Bilan de l'installation" })
    ], 1),
    LN("Observations et actions correctives nécessaires :", 6),
    SG()
  ]},

  cta: { titre: "ANNEXE INTERNE : RELEVÉ DE FONCTIONNEMENT CTA (DOUBLE FLUX)", pb: true, blocks: [
    T("Cette section est destinée au suivi interne de maintenance et des performances de la Centrale de Traitement d'Air (référence schéma : Échangeur à plaques / Registre By-pass).", "i"),
    KV(1, [C("Identification de la CTA", [], { v: ZL })], 1),
    TBL(["Point de mesure (flux)", "Débit Q (m³/h)", "Vitesse V (m/s)", "Température T° (°C)"], [
      ["**1. AIR NEUF** (Prise d'air extérieur)",          Z, Z, Z],
      ["**2. SOUFFLAGE** (Sortie échangeur vers locaux)",  Z, Z, Z],
      ["**3. REPRISE** (Extraction depuis les locaux)",    Z, Z, Z],
      ["**4. REJET** (Sortie échangeur vers extérieur)",   Z, Z, Z]
    ], 22),
    LN("Observations sur l'état de la CTA (filtres, courroies, moteurs, état de l'échangeur) :", 4),
    T("Relevés d'ambiance (dans le local / zone occupée)", "b"),
    TBL(["Local / Zone de travail", "Température ambiante T° (°C)", "Vitesse d'air ressentie V (m/s)", "Débit Q (m³/h)"], R(2, [ZL, Z, Z, Z]), 34),
    LN("Observations sur l'état de la CTA (filtres, courroies…) et le ressenti en salle :", 4)
  ]}
};

/* Ordre des parties de base dans un rapport de mesure neuf */
var BASE_ORDRE = ["ident", "schemas", "mesures", "instr", "concl", "cta"];


/* --------------------------------------------------------------------------
   4. CÔTÉ ÉLECTRIQUE ET ACOUSTIQUE (réutilisé dans les 3 types de locaux)
   ventilos = ventilateurs concernés, ex. ["extraction", "soufflage"].
   Pour chacun : « Intensités sur phases » (tension + PH 1/2/3) et « Variateur ».
   Puis une « Mesure de bruit ». Chaque tableau est une carte supprimable (✕).
   Le rapport d'intervention reprend exactement les mêmes lignes (ctrlElec,
   ctrlVario, ctrlBruit dans rapport-intervention.js) pour pouvoir comparer.
   -------------------------------------------------------------------------- */
var OUINON = "☐ OUI ☐ NON";
var LIGNES_PHASES = [["Tension", "V"], ["PH 1", "A"], ["PH 2", "A"], ["PH 3", "A"]];
var LIGNES_VARIO = [["Fréquence", "Hz"], ["Puissance moteur", "kW"], ["Tension", "V"], ["V de rotation", "tr/min"], ["Activation du mot de passe", ""]];
var LIGNES_BRUIT = [["À 1,5 m du ventilateur", "dB(A)"], ["Au poste de travail 1", "dB(A)"], ["Au poste de travail 2", "dB(A)"]];

/* Une case à remplir avec son unité ; sans unité = case OUI / NON */
function caseU(u) { return u ? Z + " " + u : OUINON; }
/* Tableau titré (title = titre imprimé, ti = titre de la carte dans le formulaire) */
function tblTitre(titre, cols, lignes) {
  var t = TBL(cols, lignes, 34);
  t.title = titre.toUpperCase();
  t.ti = titre;
  return t;
}

function ELEC(ventilos) {
  var blocs = [H("Côté électrique et acoustique")];
  ventilos.forEach(function (v) {
    blocs.push(tblTitre("Intensités sur phases – " + v, CONF,
      LIGNES_PHASES.map(function (x) { return [x[0], caseU(x[1]), caseU(x[1]), OUINON]; })));
  });
  ventilos.forEach(function (v) {
    /* Paramètres du variateur : la valeur de consigne seulement (pas de « valeur relevée ») */
    blocs.push(tblTitre("Variateur – " + v, ["Paramètre du variateur", "Valeur de référence / consigne"],
      LIGNES_VARIO.map(function (x) { return [x[0], caseU(x[1])]; })));
  });
  blocs.push(tblTitre("Mesure de bruit", ["Point de mesure", "Valeur de référence", "Valeur mesurée", "Suit les exigences"],
    LIGNES_BRUIT.map(function (x) { return [x[0], caseU(x[1]), caseU(x[1]), OUINON]; })));
  return blocs;
}


/* --------------------------------------------------------------------------
   5. TYPES DE LOCAUX (cases à cocher dans le formulaire)
   Cocher un type ajoute sa partie au rapport, juste après « Identification ».
   k = code interne, l = libellé, tag = article de l'arrêté.
   -------------------------------------------------------------------------- */
var TYPES = [

  { k: "non", l: "Locaux à pollution non spécifique", tag: "Art. 3",
    titre: "LOCAUX À POLLUTION NON SPÉCIFIQUE (Article 3)",
    blocks: [
      TBL(CONF, [
        ["Débit global minimal d'air neuf",    Z + " m³/h", Z + " m³/h", "☐ OUI ☐ NON"],
        ["Débit minimal d'air neuf par local", Z + " m³/h", Z + " m³/h", "☐ OUI ☐ NON"]
      ], 34)
    ].concat(ELEC(["extraction", "soufflage"]), [
      KV(1, [
        C("Contrôle des filtres installés", ["OUI", "NON"], { nl: 1,
          v: "Classe d'efficacité : [_____] │ Perte de charge initiale : [____] Pa │ Max admise : [____] Pa │ **Relevée :** [____] Pa. Filtres de rechange adaptés (dimensions, efficacité) ?" }),
        C("Examen visuel des équipements (Art. 3.2)", ["OK", "À nettoyer/réparer"], { nl: 1,
          v: "État des gaines, ventilateurs, systèmes d'introduction/extraction :" }),
        C("Examen mécanique des équipements", ["OK", "À nettoyer/réparer"], { nl: 1,
          v: "État des systèmes de traitement de l'air (humidificateur, batterie) :" })
      ])
    ])
  },

  { k: "spec", l: "Locaux à pollution spécifique", tag: "Art. 4",
    titre: "LOCAUX À POLLUTION SPÉCIFIQUE (Article 4)",
    blocks: [
      KV(1, [C("Polluant(s) représentatif(s)", [], { v: ZL })], 1),
      H("Mesures globales de l'installation"),
      TBL(CONF, [["Débit global d'air extrait", Z + " m³/h", Z + " m³/h", "☐ OUI ☐ NON"]], 34)
    ].concat(ELEC(["extraction", "soufflage"]), [
      KV(1, [
        C("Examen visuel des équipements (Art. 4.2.a)", ["OK", "Action requise"], { nl: 1,
          v: "État des systèmes de captage, gaines, dépoussiéreurs, épurateurs, apport d'air de compensation :" }),
        C("Systèmes de surveillance", ["OK", "Défaut constaté"], { nl: 1,
          v: "Contrôle de l'état et du bon fonctionnement :" })
      ])
    ])
  },

  { k: "rec", l: "Locaux avec système de recyclage", tag: "Art. 4.2.b",
    titre: "LOCAUX AVEC SYSTÈME DE RECYCLAGE",
    blocks: [
      H("Cas spécifique : présence d'un système de recyclage (Art. 4.2.b)"),
      T("- Débit d'air neuf introduit : **" + Z + " m³/h**\n"
        + "- Concentration en polluants/poussières dans l'atelier : **" + Z + "**\n"
        + "- Concentration en polluants/poussières dans les gaines de recyclage/rejet : **" + Z + "**")
    ].concat(ELEC(["extraction", "recyclage"]), [
      KV(1, [C("", ["OK", "Défaut constaté"], { ti: "Systèmes de surveillance", v: "Contrôle de tous les systèmes de surveillance mis en œuvre." })], 1),
      LN("Note :", 2)
    ])
  }
];


/* --------------------------------------------------------------------------
   6. RETOUCHES APRÈS COUP
   - toute case de tableau vide ("") devient un champ à remplir "[________]" ;
   - titres des cartes (ti) affichés dans le formulaire pour certains tableaux.
   -------------------------------------------------------------------------- */
(function () {
  var toutes = Object.keys(BASE).map(function (k) { return BASE[k]; }).concat(TYPES);
  toutes.forEach(function (partie) {
    partie.blocks.forEach(function (bloc) {
      if (bloc.t !== "table") return;
      bloc.rows = bloc.rows.map(function (ligne) {
        return ligne.map(function (v) { return v === "" ? Z : v; });
      });
    });
  });

  BASE.cta.blocks[2].ti   = "Mesures par flux";
  BASE.cta.blocks[5].ti   = "Relevés d'ambiance";
  TYPES[0].blocks[0].ti   = "Débits d'air neuf";
  TYPES[1].blocks[2].ti   = "Débit global d'air extrait";
  BASE.instr.blocks[1].ti = "Appareils de mesure et certificats d'étalonnage";
  BASE.instr.blocks[2].ti = "Certificats d'étalonnage (PDF / photos)";

  BASE.ident.blocks[1].rows[0].o[0].c = true;   // « Dossier de Valeurs de Référence » coché d'office
})();


/* --------------------------------------------------------------------------
   7. BLOCS QU'ON PEUT AJOUTER À LA MAIN (boutons « + … » du formulaire)
   -------------------------------------------------------------------------- */
var NEWB = {
  mach:  function () { return MACH(); },
  h:     function () { return H("Nouveau sous-titre"); },
  text:  function () { return T(""); },
  kv:    function () { return KV(2, [C("Champ", [], { v: Z })]); },
  table: function () { return TBL(["Désignation", "Valeur mesurée", "Observation"], R(3, [Z, Z, Z])); },
  lines: function () { return LN("Observations :", 4); },
  items: function () { return IT([]); },
  filt:  function () { return FILT(); }
};
var AB = [["items", "+ Photo / schéma"], ["filt", "+ Filtres / manomètre"]];   // boutons proposés sous chaque partie


/* --------------------------------------------------------------------------
   8. L'ÉTAT : toute la mémoire du rapport en cours
   info   = en-tête (titre, client, site, date…)
   mode   = "mesure" ou "interv" (rapport d'intervention)
   order  = ordre des parties (liste de codes)
   on     = parties incluses (true) ou non (false)
   secs   = contenu de chaque partie
   types  = types de contrôle cochés
   -------------------------------------------------------------------------- */
/* Phrase sous le titre. L'ancienne (gardée pour mettre à jour les vieux brouillons) parlait du contrôle périodique,
   qui se fait désormais dans le rapport d'intervention. */
var SOUS_MESURE = "Établi conformément à l'article 2 de l'Arrêté du 8 octobre 1987 (modifié par l'arrêté du 20 décembre 2021) : valeurs de référence de l'installation d'aération et d'assainissement des locaux de travail, relevées lors de sa mise en service ou de sa modification.";
var SOUS_ANCIEN = "Conforme aux articles 3, 4 et 5 de l'Arrêté du 8 octobre 1987 (modifié par l'arrêté du 20 décembre 2021) relatif au contrôle périodique des installations d'aération et d'assainissement des locaux de travail.";

/* Titre par défaut du rapport de mesure (modifiable dans « En-tête du rapport ») */
var TITRE_MESURE = "Rapport de mise en service\nDossier de valeurs de référence";
var TITRES_MESURE_ANCIENS = ["Rapport de mesure aéraulique initial\nDossier de valeurs de référence",
                             "Rapport de mesure aéraulique et de contrôle périodique"];

var state = {
  info: {
    titre: TITRE_MESURE,
    sous: SOUS_MESURE,
    client: "", affaire: "", projet: "", site: "", operateur: "", responsable: "",
    date: new Date().toISOString().slice(0, 10)
  },
  mode: "mesure",
  toc: true,
  order: [],
  on: {},
  secs: {},
  types: { non: false, spec: false, rec: false }
};

/* Ajoute une partie dans l'état à partir de son modèle d. On copie le modèle
   (JSON.parse(JSON.stringify(...))) pour que les saisies ne modifient pas le modèle.
   S.o garde une « empreinte » de départ : elle sert à savoir si la partie a été modifiée. */
function mk1(id, d, tag) {
  var S = state.secs[id] = {
    titre: d.titre,
    blocks: JSON.parse(JSON.stringify(d.blocks)),
    pb: !!d.pb,
    tag: tag || "",
    fixed: !!d.fixed,
    req: !!d.req
  };
  S.o = S.titre + JSON.stringify(S.blocks);
  state.on[id] = true;
}

/* Rapport neuf : on met les parties de base dans l'ordre */
BASE_ORDRE.forEach(function (k) { mk1(k, BASE[k]); state.order.push(k); });

/* Coche / décoche un type de contrôle (k = "non", "spec" ou "rec").
   Coché : la partie est insérée après « Identification » (et après les autres types).
   Décoché : la partie est retirée (avec confirmation si elle a été modifiée). */
function syncType(k, on) {
  var d = TYPES.filter(function (t) { return t.k === k; })[0];
  var id = "t_" + k, O = state.order;

  if (on) {
    if (state.secs[id]) return;                 // déjà présente
    mk1(id, d, k);
    var i = O.indexOf("ident") + 1;
    while (O[i] && /^t_/.test(O[i])) i++;       // se place après les types déjà cochés
    O.splice(i, 0, id);
    return;
  }

  if (!state.secs[id]) return;
  var S = state.secs[id];
  var intacte = S.o === S.titre + JSON.stringify(S.blocks);
  if (intacte || confirm("La partie « " + S.titre + " » a été modifiée. La supprimer quand même ?")) {
    O.splice(O.indexOf(id), 1);
    delete state.secs[id];
    delete state.on[id];
  } else {
    state.types[k] = true;                       // l'utilisateur a refusé : on garde la case cochée
  }
}


/* --------------------------------------------------------------------------
   9. MISE À JOUR DES ANCIENS BROUILLONS
   Un brouillon enregistré garde la structure qu'il avait à sa création.
   Cette fonction le remet au goût du jour quand on l'ouvre (accueil.js),
   sans toucher à ce qui a été saisi.
   -------------------------------------------------------------------------- */
/* Remet la liste « Appareils de mesure » (menus déroulants) dans une partie qui
   l'a perdue (ancien brouillon, ou carte supprimée par erreur). La liste est
   placée à la même position que dans le modèle de la partie. */
function remettreInstruments(partie, modele) {
  if (!partie || !modele) return;
  var estListe = function (b) { return b.t === "table" && b.cols && b.cols.join("|") === INSTR.join("|"); };
  if (partie.blocks.some(estListe)) return;
  var pos = 0;
  modele.blocks.some(function (b, k) { if (estListe(b)) { pos = k; return true; } return false; });
  partie.blocks.splice(Math.min(pos, partie.blocks.length), 0, JSON.parse(JSON.stringify(modele.blocks[pos])));
}

/* Range la carte « Filtres et manomètre » dans la partie des mesures (cible) :
   les cartes déjà présentes dans les parties « sources » y sont déplacées (avec leur saisie),
   placées après le dernier bloc de type « apres » (mach ou cmp). Si la partie n'en a
   aucune, une carte vide est ajoutée. Une seule fois par brouillon (cible.filtMesures). */
function filtresAvecMesures(cible, sources, apres) {
  if (!cible || cible.filtMesures) return;   // déjà fait : on ne déplace plus rien
  var S = state.secs, deplaces = [];
  sources.forEach(function (k) {
    if (!S[k]) return;
    S[k].blocks = S[k].blocks.filter(function (b) {
      if (b.t !== "filt") return true;
      deplaces.push(b);
      return false;
    });
  });
  if (!deplaces.length && cible.blocks.some(function (b) { return b.t === "filt"; })) { cible.filtMesures = 1; return; }
  if (!deplaces.length) deplaces.push(FILT());
  cible.filtMesures = 1;
  var pos = 0;
  cible.blocks.forEach(function (b, n) { if (b.t === apres || b.t === "filt") pos = n + 1; });
  Array.prototype.splice.apply(cible.blocks, [pos || cible.blocks.length, 0].concat(deplaces));
}

function migrerBrouillon() {
  var S = state.secs, I = state.info;

  if (state.mode === "interv") {
    var modele = state.cas ? itvSecs(state.cas).i_ctrl : null;
    if (!modele) return;
    /* « Contrôle périodique annuel » absent : ajouté juste après le tableau de mesures */
    if (!S.i_ctrl) {
      mk1("i_ctrl", modele);
      var pos = state.order.indexOf("i_mes");
      state.order.splice(pos > -1 ? pos + 1 : state.order.length, 0, "i_ctrl");
    }
    var C = S.i_ctrl;
    /* Ancienne version (tableaux et cases à cocher) : remplacée par le nouvel écran.
       Si elle avait été remplie, son contenu est gardé en dessous du nouvel écran. */
    if (!C.blocks.some(function (b) { return b.t === "ctrl"; })) {
      var intacte = C.o === C.titre + JSON.stringify(C.blocks);
      C.blocks = intacte ? JSON.parse(JSON.stringify(modele.blocks))
                         : JSON.parse(JSON.stringify(modele.blocks)).concat(C.blocks.slice(1));
      C.o = C.titre + JSON.stringify(C.blocks);
    }
    /* Filtres et manomètre : avec les mesures (partie « Tableau de mesures », après le tableau) */
    filtresAvecMesures(S.i_mes, ["i_ctrl"], "cmp");
    C.req = true;               // partie obligatoire
    state.on.i_ctrl = true;
    C.blocks.forEach(function (b) {
      if (b.t === "ctrl") ctrlMigrer(b);   // électrique, variateur, bruit
      if (b.t === "text") b.v = String(b.v).split("rapport de mesure initial").join("rapport de mise en service");
    });
    if (TITRES_ITV_ANCIENS.indexOf(I.titre) > -1) I.titre = TITRE_PERIODIQUE;   // titre + sous-titre
    remettreInstruments(S.i_app, itvSecs(state.cas).i_app);
    return;
  }

  /* Rapport de mesure = rapport initial : on retire toute trace du contrôle périodique */
  if (TITRES_MESURE_ANCIENS.indexOf(I.titre) > -1) I.titre = TITRE_MESURE;   // nouveau nom : mise en service
  if (I.sous === SOUS_ANCIEN) I.sous = SOUS_MESURE;

  if (S.ident) {
    S.ident.titre = BASE.ident.titre;
    var nature = S.ident.blocks[1] && S.ident.blocks[1].rows[0];
    if (nature && nature.o) {
      nature.o = nature.o.filter(function (x) { return !/Contr[ôo]le Annuel/i.test(x.l); });
      if (nature.o.length === 1) nature.o[0].c = true;
    }
  }
  if (S.mesures && S.mesures.titre === "RELEVÉ DES NOUVELLES MESURES (RÉSEAU ET CAPTAGES)") S.mesures.titre = BASE.mesures.titre;

  /* Remplacement des anciennes phrases dans les textes et titres de toutes les parties */
  var remplacements = [
    ["**Rappel réglementaire (Art. 5) :** Les présents contrôles périodiques ne dispensent pas", "**Rappel réglementaire :** Les mesures du présent rapport ne dispensent pas"],
    ["(contrôle semestriel – Art. 4.2.b)", "(Art. 4.2.b)"],
    ["(Annuel - Art. 4.2.a)", "(Art. 4.2.a)"],
    ["Appareils utilisés pour ce contrôle.", "Appareils utilisés pour ces mesures."]
  ];
  Object.keys(S).forEach(function (k) {
    var avant = JSON.stringify(S[k].blocks), apres = avant;
    remplacements.forEach(function (r) { apres = apres.split(r[0]).join(r[1]); });
    if (apres !== avant) S[k].blocks = JSON.parse(apres);
  });

  /* Partie « Instruments de mesure » ajoutée (non incluse) si le brouillon est très ancien */
  if (!S.instr && state.order.indexOf("concl") > -1) {
    mk1("instr", BASE.instr);
    state.on.instr = false;
    state.order.splice(state.order.indexOf("concl"), 0, "instr");
  }
  remettreInstruments(S.instr, BASE.instr);

  /* Filtres et manomètre : avec les mesures (après les machines) */
  filtresAvecMesures(S.mesures, Object.keys(S).filter(function (k) { return /^t_/.test(k); }), "mach");

  /* Bilan : seul « L'installation SUIT les exigences » est proposé (gardé s'il était coché) */
  Object.keys(S).forEach(function (k) {
    S[k].blocks.forEach(function (b) {
      if (b.t !== "kv") return;
      b.rows.forEach(function (r) {
        if (r.ti !== "Bilan de l'installation" || !r.o) return;
        r.o = r.o.filter(function (x) { return x.c || !/NE SUIT PAS/.test(x.l); });
      });
    });
  });

  /* Variateur : la colonne « Valeur relevée » n'existe plus */
  Object.keys(S).forEach(function (k) {
    S[k].blocks.forEach(function (b) {
      if (b.t !== "table" || b.cols[0] !== "Paramètre du variateur" || b.cols[2] !== "Valeur relevée") return;
      b.cols.splice(2, 1);
      b.rows.forEach(function (r) { r.splice(2, 1); });
    });
  });
}
