/* ==========================================================================
   BASE DE DONNÉES — ÉCRAN À ONGLETS ET MENUS DÉROULANTS
   --------------------------------------------------------------------------
   1. L'écran « 🗂 Base de données » (bouton en haut de l'appli et sur
      l'accueil) : un onglet par liste de BDD_LISTES (js/donnees/base-donnees.js).
      Ajouter, modifier, supprimer ; exporter / importer en Excel (.csv).
   2. Le tableau « Instruments de mesure » : chaque ligne est un menu déroulant.
   3. Le tableau de périodicité : menu déroulant « Ajouter une opération ».
   ========================================================================== */
(function () {
"use strict";

/* Échappe un texte pour l'insérer sans risque dans du HTML */
function html(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}


/* ==========================================================================
   1. L'ÉCRAN « BASE DE DONNÉES »
   ========================================================================== */

var onglet = "appareils";   // onglet affiché
var liste = [];             // copie de travail de la liste de l'onglet
var fenetre = null;         // l'élément HTML de l'écran (créé à la première ouverture)

function ouvrir(nom) {
  if (!fenetre) creerFenetre();
  choisirOnglet(nom || onglet);
  fenetre.classList.add("on");
}

/* Ferme l'écran et redessine le formulaire (les menus déroulants ont peut-être changé) */
function fermer() {
  fenetre.classList.remove("on");
  if (typeof renderEditor === "function" && document.body.getAttribute("data-page") === "app") renderEditor();
}

function choisirOnglet(nom) {
  onglet = nom;
  liste = bddLire(nom);
  Array.prototype.forEach.call(fenetre.querySelectorAll("[data-onglet]"), function (b) {
    b.classList.toggle("on", b.getAttribute("data-onglet") === nom);
  });
  fenetre.querySelector(".ab-aide").textContent = BDD_LISTES[nom].aide;
  dessinerLignes();
}

/* Crée la structure de l'écran, une seule fois */
function creerFenetre() {
  fenetre = document.createElement("div");
  fenetre.id = "appbase";
  fenetre.innerHTML =
    '<div class="ab-box" role="dialog" aria-label="Base de données">'
  + '  <div class="ab-tete"><b>🗂 Base de données</b><button class="sec" data-ab="fermer">Fermer</button></div>'
  + '  <div class="ab-onglets">'
  + Object.keys(BDD_LISTES).map(function (nom) {
      return '<button type="button" data-onglet="' + nom + '">' + BDD_LISTES[nom].titre + "</button>";
    }).join("")
  + "  </div>"
  + '  <p class="hint ab-aide"></p>'
  + '  <div class="ab-lignes"></div>'
  + '  <div class="ab-pied">'
  + '    <button class="exp" data-ab="ajouter">+ Ajouter</button>'
  + '    <button class="sec" data-ab="exporter">⬇ Exporter (Excel)</button>'
  + '    <label class="sec ab-imp">⬆ Importer<input type="file" accept=".csv,text/csv" hidden></label>'
  + '    <span class="hint">Enregistré automatiquement sur cet appareil. Pour partager avec les collègues : Exporter ici, Importer chez eux.</span>'
  + "  </div>"
  + "</div>";
  document.body.appendChild(fenetre);

  fenetre.addEventListener("click", function (e) {
    if (e.target === fenetre) { fermer(); return; }          // clic sur le fond gris
    var o = e.target.closest("[data-onglet]");
    if (o) { choisirOnglet(o.getAttribute("data-onglet")); return; }
    var b = e.target.closest("[data-ab]");
    if (!b) return;
    var action = b.getAttribute("data-ab"), n = +b.getAttribute("data-n");
    if (action === "fermer") fermer();
    else if (action === "ajouter") ajouter();
    else if (action === "exporter") exporter();
    else if (action === "suppr") supprimer(n);
    else if (action === "freq") basculerFrequence(n, b.getAttribute("data-f"), b);
  });

  /* Saisie dans un champ : mise à jour + enregistrement immédiat.
     « input » = pendant la frappe ; « change » = menus et cases à cocher (selon le navigateur) */
  var saisie = function (e) {
    var champ = e.target.getAttribute("data-champ");
    if (!champ) return;
    var n = +e.target.getAttribute("data-n");
    liste[n][champ] = e.target.type === "checkbox" ? (e.target.checked ? "1" : "") : e.target.value;
    enregistrer();
    if (champ === "date") marquerAncien(n);
  };
  fenetre.addEventListener("input", saisie);
  fenetre.addEventListener("change", saisie);

  fenetre.querySelector(".ab-imp input").addEventListener("change", function (e) {
    var f = e.target.files[0];
    e.target.value = "";
    if (f) importer(f);
  });
}

/* Une carte de saisie par élément de la liste */
function dessinerLignes() {
  var zone = fenetre.querySelector(".ab-lignes"), cols = BDD_LISTES[onglet].colonnes;
  if (!liste.length) { zone.innerHTML = '<p class="hint">Liste vide. Touchez « + Ajouter ».</p>'; return; }

  zone.innerHTML = liste.map(function (el, n) {
    var champs = cols.map(function (c) {
      var code = c[0], titre = c[1], type = c[2], exemple = c[3];
      if (type === "freq") {   // 4 boutons Hebdo / Mensuel / Trim. / Annuel
        return '<div class="ab-champ"><span>' + titre + '</span><div class="ab-freq">'
          + BDD_FREQ.map(function (f) {
              var on = String(el.p || "").indexOf(f[0]) > -1;
              return '<button type="button" class="seg' + (on ? " on" : "") + '" data-ab="freq" data-n="' + n + '" data-f="' + f[0] + '">' + f[1] + "</button>";
            }).join("")
          + "</div></div>";
      }
      var attr = ' data-champ="' + code + '" data-n="' + n + '"';
      if (type === "choix") {   // menu déroulant ; exemple = liste des choix [code, libellé]
        return '<label class="ab-champ"><span>' + titre + "</span><select" + attr + ">"
          + exemple.map(function (x) { return '<option value="' + x[0] + '"' + (el[code] === x[0] ? " selected" : "") + ">" + x[1] + "</option>"; }).join("")
          + "</select></label>";
      }
      if (type === "lignes") {  // texte sur plusieurs lignes
        return '<label class="ab-champ ab-lignes-champ"><span>' + titre + "</span><textarea rows=\"5\"" + attr + ' placeholder="' + html(exemple) + '">'
          + html(el[code]) + "</textarea></label>";
      }
      if (type === "case") {    // case à cocher
        return '<label class="ab-champ ab-case"><input type="checkbox"' + attr + (el[code] ? " checked" : "") + "> " + titre + "</label>";
      }
      return '<label class="ab-champ"><span>' + titre + '</span><input type="' + type + '"' + attr
        + ' value="' + html(el[code]) + '" placeholder="' + exemple + '"></label>';
    }).join("");
    var vieux = onglet === "appareils" && appEtalonnageAncien(el);
    return '<div class="ab-ligne ab-' + onglet + (vieux ? " vieux" : "") + '" data-ligne="' + n + '">' + champs
      + '<button class="del" data-ab="suppr" data-n="' + n + '" title="Supprimer">✕</button>'
      + (onglet === "appareils" ? '<small class="ab-alerte">⚠ Étalonnage de plus d\'un an : à refaire</small>' : "")
      + "</div>";
  }).join("");
}

/* Met à jour l'alerte « étalonnage ancien » sans tout redessiner (le curseur reste dans le champ) */
function marquerAncien(n) {
  var l = fenetre.querySelector('[data-ligne="' + n + '"]');
  if (l) l.classList.toggle("vieux", appEtalonnageAncien(liste[n]));
}

function basculerFrequence(n, f, bouton) {
  var p = String(liste[n].p || "");
  liste[n].p = p.indexOf(f) > -1 ? p.replace(f, "") : p + f;
  bouton.classList.toggle("on");
  enregistrer();
}

function enregistrer() {
  if (!bddEcrire(onglet, liste)) alert("Impossible d'enregistrer (mémoire de l'appareil pleine ?).");
}

function ajouter() {
  var vide = {};
  BDD_LISTES[onglet].colonnes.forEach(function (c) { vide[c[0]] = ""; });
  liste.push(vide);
  enregistrer();
  dessinerLignes();
  var champs = fenetre.querySelectorAll(".ab-ligne input");
  var dernier = fenetre.querySelector('[data-ligne="' + (liste.length - 1) + '"] input');
  if (dernier) dernier.focus();
  else if (champs.length) champs[champs.length - 1].focus();
}

function supprimer(n) {
  var el = liste[n], premier = el[BDD_LISTES[onglet].colonnes[0][0]];
  if (!confirm("Supprimer « " + (premier || "cet élément") + " » de la liste ?")) return;
  liste.splice(n, 1);
  enregistrer();
  dessinerLignes();
}

function exporter() {
  var blob = new Blob([bddVersCsv(onglet, liste)], { type: "text/csv;charset=utf-8" });
  if (typeof saveBlob === "function") saveBlob(blob, "base-AAI-" + onglet + ".csv", true);
}

function importer(fichier) {
  var lecteur = new FileReader();
  lecteur.onload = function () {
    var nouvelle = bddDepuisCsv(onglet, lecteur.result);
    if (!nouvelle.length) { alert("Rien trouvé dans ce fichier."); return; }
    var remplacer = confirm(nouvelle.length + " élément(s) trouvé(s) pour « " + BDD_LISTES[onglet].titre + " ».\n\n"
      + "OK = REMPLACER la liste actuelle\nAnnuler = AJOUTER à la liste actuelle");
    liste = remplacer ? nouvelle : liste.concat(nouvelle);
    enregistrer();
    dessinerLignes();
  };
  lecteur.readAsText(fichier, "utf-8");
}


/* ==========================================================================
   2. TABLEAU « INSTRUMENTS DE MESURE » : un menu déroulant par ligne
   Les données restent un tableau ordinaire (3 colonnes) : l'aperçu et le
   Word ne changent pas. Seul le formulaire est différent.
   ========================================================================== */

/* Vrai si ce bloc est un tableau « Instruments de mesure » (mêmes colonnes que INSTR) */
function estTableauInstruments(b) {
  return b.t === "table" && b.cols.join("|") === INSTR.join("|");
}

function caseVide(v)    { return /^\s*(\[_{3,}\])?\s*$/.test(String(v)); }
function caseRemplie(v) { return String(v || "").trim() ? "{{" + v + "}}" : Z; }
function texteCase(v)   { return caseVide(v) ? "" : String(v).replace(/\{\{|\}\}/g, "").trim(); }
function memeTexte(a, b) { return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase(); }

/* Numéro de l'appareil de la base qui correspond à une ligne du tableau (-1 si aucun) */
function appareilDeLaLigne(L, r) {
  var type = texteCase(r[0]), ref = texteCase(r[1]);
  if (!type && !ref) return -1;
  for (var n = 0; n < L.length; n++) {
    if (memeTexte(L[n].type, type) && (memeTexte(L[n].ref, ref) || !ref)) return n;
  }
  return -1;
}

/* Carte de saisie du tableau (remplace l'affichage générique de formulaire.js) */
function editeurInstruments(sid, i, b) {
  var L = bddLire("appareils");
  var h = '<div class="card instr-card"><div class="row"><b>' + html(b.ti || "Appareils de mesure") + "</b>"
        + '<button class="sec" data-act="bddopen" data-o="appareils" title="Modifier la liste des appareils">🗂 Base de données</button></div>';

  b.rows.forEach(function (r, j) {
    var n = appareilDeLaLigne(L, r), type = texteCase(r[0]), ref = texteCase(r[1]), cert = texteCase(r[2]);
    var options = '<option value="">— Choisir un appareil —</option>'
      + L.map(function (a, k) {
          return '<option value="' + k + '"' + (k === n ? " selected" : "") + ">" + html(appLibelle(a)) + "</option>";
        }).join("");
    if (n < 0 && (type || ref)) {   // appareil écrit à la main, absent de la base : on l'affiche quand même
      options += '<option value="" selected>' + html([type, ref].filter(Boolean).join(" – ")) + " (hors base)</option>";
    }
    var details = [ref && n >= 0 ? ref : "", cert ? "Certificat " + cert : ""].filter(Boolean).join(" · ");
    var alerte = n >= 0 && appEtalonnageAncien(L[n]);
    h += '<div class="instr-ligne' + (alerte ? " vieux" : "") + '">'
       + '<select data-instr="' + sid + "|" + i + "|" + j + '">' + options + "</select>"
       + '<button class="del" data-act="trdel" data-k="' + sid + '" data-i="' + i + '" data-j="' + j + '" title="Retirer cette ligne">✕</button>'
       + (details ? '<small class="instr-detail">' + html(details) + "</small>" : "")
       + (alerte ? '<small class="instr-alerte">⚠ Étalonnage de plus d\'un an</small>' : "")
       + "</div>";
  });
  if (!L.length) h += '<p class="hint">La base ne contient aucun appareil : ouvrez « 🗂 Base de données » pour en ajouter.</p>';
  h += '<button class="sec" data-act="instradd" data-k="' + sid + '" data-i="' + i + '">+ Ajouter un appareil</button>';
  return h + "</div>";
}

/* Choix dans un menu déroulant : la ligne du tableau reçoit l'appareil */
document.addEventListener("change", function (e) {
  var cle = e.target.getAttribute("data-instr");
  if (!cle) return;
  var p = cle.split("|"), b = state.secs[p[0]].blocks[+p[1]], j = +p[2];
  if (e.target.value === "") {
    b.rows[j] = [Z, Z, Z];   // « — Choisir — » : ligne vidée
  } else {
    var a = bddLire("appareils")[+e.target.value];
    if (appEtalonnageAncien(a)) toast("⚠ Attention : l'étalonnage de cet appareil a plus d'un an.");
    b.rows[j] = [caseRemplie(a.type), caseRemplie(a.ref), caseRemplie(appTexteCertificat(a))];
  }
  renderEditor();
  schedulePreview(30);
});


/* ==========================================================================
   3. TABLEAU DE PÉRIODICITÉ : menu « Ajouter une opération depuis la base »
   ========================================================================== */
function menuOperations(sid, i) {
  var L = bddLire("operations");
  var libelle = function (op) { return op.o + (op.a ? " (" + op.a + ")" : ""); };
  return '<div class="row app-pick">'
    + '<select data-op-sel="' + sid + "|" + i + '"><option value="">— Ajouter une opération de la base —</option>'
    + groupesParType(L, libelle)
    + "</select>"
    + '<button class="exp" data-act="opadd" data-k="' + sid + '" data-i="' + i + '">+ Ajouter</button>'
    + '<button class="sec" data-act="bddopen" data-o="operations" title="Modifier la liste des opérations">🗂</button>'
    + "</div>";
}

/* Options d'un menu, rangées en 3 groupes selon le type d'entretien du rapport
   en cours (state.cas) : ce type d'abord, puis « tous », puis les autres types.
   L = liste de la base (chaque élément a .cas) ; libelle(x) = texte affiché. */
function groupesParType(L, libelle) {
  var cas = state.cas || "";
  var nomCas = (BDD_CAS.filter(function (x) { return x[0] === cas; })[0] || ["", ""])[1];
  var groupe = function (titre, filtre) {
    var o = L.map(function (x, k) {
      return filtre(x) ? '<option value="' + k + '">' + html(libelle(x) || "(sans nom)") + "</option>" : "";
    }).join("");
    return o ? '<optgroup label="' + html(titre) + '">' + o + "</optgroup>" : "";
  };
  var commun = function (x) { return !x.cas || x.cas === "tous"; };
  return groupe("Pour ce type d'entretien" + (nomCas ? " (" + nomCas + ")" : ""), function (x) { return !commun(x) && x.cas === cas; })
    + groupe("Pour tous les types", commun)
    + groupe("Autres types d'entretien", function (x) { return !commun(x) && x.cas !== cas; });
}


/* ==========================================================================
   4. VÉRIFICATIONS PAR ÉQUIPEMENT : menu « + Ajouter un équipement »
   Les modèles du type d'entretien en cours (CTA, dépoussiéreur, brouillard
   d'huile) viennent en premier ; les autres restent disponibles plus bas.
   ========================================================================== */
function menuVerifs(sid) {
  return '<div class="row app-pick" style="margin-bottom:8px">'
    + '<select data-verif-sel="' + sid + '"><option value="">— Ajouter un équipement à vérifier —</option>'
    + groupesParType(bddLire("verifs"), function (m) { return m.nom; })
    + "</select>"
    + '<button class="exp" data-act="verifadd" data-k="' + sid + '">+ Ajouter</button>'
    + '<button class="sec" data-act="bddopen" data-o="verifs" title="Modifier les modèles de vérification">🗂</button>'
    + "</div>";
}


/* ==========================================================================
   CLICS (le gestionnaire principal de formulaire.js ignore ces actions)
   ========================================================================== */
document.addEventListener("click", function (e) {
  var b = e.target.closest('[data-act="bddopen"],[data-act="instradd"],[data-act="opadd"],[data-act="verifadd"]');
  if (!b) return;
  var action = b.getAttribute("data-act"), sid = b.getAttribute("data-k"), i = +b.getAttribute("data-i");

  if (action === "bddopen") { ouvrir(b.getAttribute("data-o")); return; }

  if (action === "verifadd") {
    var mv = document.querySelector('[data-verif-sel="' + sid + '"]');
    if (!mv || mv.value === "") { alert("Choisissez d'abord un équipement dans la liste."); return; }
    var blocs = state.secs[sid].blocks;
    blocs.forEach(function (x) { if (x.t === "chk") x.open = false; });   // on referme les autres équipements
    blocs.push(CHK_BDD(bddLire("verifs")[+mv.value]));
    renderEditor();
    schedulePreview(30);
    return;
  }

  var bloc = state.secs[sid].blocks[i];
  if (action === "instradd") {
    bloc.rows.push([Z, Z, Z]);
  } else if (action === "opadd") {
    var menu = document.querySelector('[data-op-sel="' + sid + "|" + i + '"]');
    if (!menu || menu.value === "") { alert("Choisissez d'abord une opération dans la liste."); return; }
    var op = bddLire("operations")[+menu.value];
    bloc.rows.push({ o: op.o || "", a: op.a || "", p: op.p || "" });
  }
  renderEditor();
  schedulePreview(30);
});

/* Ce dont les autres fichiers ont besoin */
window.estTableauInstruments = estTableauInstruments;
window.editeurInstruments = editeurInstruments;
window.menuOperations = menuOperations;
window.menuVerifs = menuVerifs;
window.ouvrirBaseDonnees = ouvrir;
})();
