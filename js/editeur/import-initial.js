/* ==========================================================================
   RAPPORT INITIAL → CONTRÔLE PÉRIODIQUE ANNUEL
   --------------------------------------------------------------------------
   Bouton « 📄 Importer le Word du rapport initial » (étape 2 du contrôle
   périodique, rapport d'intervention).

   Le Word exporté par l'appli contient le rapport complet en données
   invisibles (voir js/export/word-import.js). On lit le RAPPORT DE MESURE
   INITIAL et on recopie ses valeurs comme RÉFÉRENCES du contrôle annuel :
     - n° d'affaire et date        → n° et date du rapport de référence
     - type de locaux coché        → type de locaux
     - points des machines         → débits (Ø, Q réf., V réf.)
     - intensité des 3 phases      → côté électrique (triphasé)
     - paramètres du variateur     → variateur de fréquence
     - client, site, responsable   → en-tête, seulement s'il est vide
   Les mesures du jour restent vides : c'est au technicien de les relever.
   ========================================================================== */
(function () {
"use strict";

/* Valeur d'une case du rapport : "{{12,5}} A" → "12,5" ; "[____] A" → "" */
function valeur(cellule) {
  var m = /\{\{([^}]*)\}\}/.exec(String(cellule || ""));
  return m ? m[1].trim() : "";
}
/* Débit / vitesse d'un point : la valeur mesurée du rapport initial devient la
   référence ; si elle est vide, on prend la valeur de référence (conception). */
function choix(mesure, reference) {
  return String(mesure || "").trim() || String(reference || "").trim();
}

/* Toutes les parties incluses du rapport initial, dans l'ordre */
function parties(st) {
  return (st.order || []).filter(function (k) { return st.on[k] && st.secs[k]; })
    .map(function (k) { return { k: k, s: st.secs[k] }; });
}

/* Débits : un point de contrôle par point de mesure rempli */
function lireDebits(st) {
  var points = [], tous = [];
  parties(st).forEach(function (p) {
    p.s.blocks.forEach(function (b, numMachine) {
      if (b.t !== "mach") return;
      var machine = String(b.name || "").trim() || "Machine";
      (b.rows || []).forEach(function (r) {
        var pt = ctrlPoint(machine + " – point " + (r.n || "?"));
        pt.d = String(r.d || "").trim();
        pt.qr = choix(r.q, r.qr);
        if (!pt.d) pt.vr = choix(r.v, r.vr);   // sans Ø, la vitesse ne peut pas se calculer : on la garde
        tous.push(pt);
        if (pt.qr || pt.vr) points.push(pt);
      });
    });
  });
  return points.length ? points : tous;   // aucun point rempli : on garde au moins les noms
}

/* Tableaux du « côté électrique » (fonction ELEC de rapport-mesure.js) :
   renvoie [{ titre, lignes: [ { l, u, r } ] }] pour le triphasé ou le variateur */
function lireTableaux(st, estLeBon, colonneRef) {
  var trouves = [];
  parties(st).forEach(function (p) {
    var titre = "";
    p.s.blocks.forEach(function (b) {
      if (b.t === "h") titre = String(b.v || "");
      if (b.t !== "table" || !estLeBon(b)) return;
      trouves.push({
        titre: titre.replace(/^Côté électrique\s*:\s*/i, "").replace(/\s*\(.*\)\s*$/, ""),
        lignes: b.rows.map(colonneRef)
      });
    });
  });
  return trouves;
}
var estTriphase = function (b) { return /^Intensité absorbée – phase/.test(String(b.rows[0] && b.rows[0][0])); };
var estVariateur = function (b) { return b.cols[0] === "Paramètre du variateur"; };
/* Triphasé (colonnes CONF : paramètre, référence, mesurée, suit) : réf. du contrôle = mesurée */
var refTriphase = function (r) { return { l: String(r[0]), r: choix(valeur(r[2]), valeur(r[1])) }; };
/* Variateur (paramètre, consigne, relevée) : réf. du contrôle = relevée, sinon consigne */
var refVariateur = function (r) { return { l: String(r[0]), r: choix(valeur(r[2]), valeur(r[1])) }; };

/* Remplit les lignes du contrôle (elec ou vario) avec le premier tableau qui
   contient des valeurs. S'il y en a plusieurs (ex. soufflage + extraction),
   on ajoute les lignes de chacun, précédées du nom du ventilateur. */
function remplir(lignesCtrl, tableaux) {
  var pleins = tableaux.filter(function (t) { return t.lignes.some(function (x) { return x.r; }); });
  if (!pleins.length) return lignesCtrl;
  var unites = {};
  lignesCtrl.forEach(function (x) { unites[x.l] = x.u; });
  var res = [];
  pleins.forEach(function (t) {
    t.lignes.forEach(function (x) {
      var ligne = ctrlLigne((pleins.length > 1 && t.titre ? t.titre + " – " : "") + x.l, unites[x.l] || "");
      ligne.r = x.r;
      res.push(ligne);
    });
  });
  return res;
}

/* Applique le rapport initial st au bloc ctrl b. Renvoie un petit résumé. */
function appliquer(st, b) {
  ctrlMigrer(b);
  var I = st.info || {};
  b.refNo = I.affaire || b.refNo;
  b.refDate = I.date || b.refDate;
  var types = st.types || {};
  b.locaux = types.spec ? "spec" : types.rec ? "rec" : types.non ? "non" : b.locaux;

  b.points = lireDebits(st);
  if (!b.points.length) b.points = [ctrlPoint("Débit global d'air extrait / d'air neuf")];
  b.elec = remplir(ctrlElec(), lireTableaux(st, estTriphase, refTriphase));
  b.vario = remplir(ctrlVario(), lireTableaux(st, estVariateur, refVariateur));

  /* En-tête : on complète seulement ce qui est vide */
  ["client", "site", "responsable", "affaire"].forEach(function (k) {
    if (!String(state.info[k] || "").trim() && I[k]) state.info[k] = I[k];
  });
  return b.points.length + " point(s) de débit, "
    + b.elec.filter(function (x) { return x.r; }).length + " intensité(s), "
    + b.vario.filter(function (x) { return x.r; }).length + " paramètre(s) du variateur";
}

document.addEventListener("change", async function (e) {
  var champ = e.target.closest && e.target.closest("[data-ctl-import]");
  if (!champ) return;
  var fichier = champ.files && champ.files[0];
  champ.value = "";
  if (!fichier) return;
  var cle = champ.getAttribute("data-ctl-import").split("|");
  var b = state.secs[cle[0]].blocks[+cle[1]];

  if (!/\.docx$/i.test(fichier.name)) { alert("Choisissez le fichier Word (.docx) du rapport initial, exporté par l'appli."); return; }
  var res;
  try { res = await window.lireRapportWord(fichier); } catch (err) { alert("Lecture impossible : fichier Word illisible."); return; }
  if (res.err === "none") { alert("Ce Word ne contient pas les données de l'appli.\n\nSeuls les rapports exportés depuis l'appli peuvent être importés."); return; }
  if (res.err) { alert("Les données de ce fichier sont abîmées : import impossible."); return; }
  var st = res.o.state;
  if (st.mode !== "mesure") { alert("Ce fichier est un rapport d'intervention.\n\nImportez ici le Word du RAPPORT DE MESURE INITIAL."); return; }
  if (!confirm("Reprendre les valeurs de référence du rapport initial « " + fichier.name + " » ?\n\n"
    + "Les débits, l'électrique et le variateur du contrôle seront remplacés par ceux du rapport initial (les mesures du jour sont à saisir ensuite).")) return;

  var resume = appliquer(st, b);
  renderEditor();
  schedulePreview(30);
  if (typeof toast === "function") toast("Rapport initial importé : " + resume + ".");
});

window.appliquerRapportInitial = appliquer;   // pour les tests
})();
