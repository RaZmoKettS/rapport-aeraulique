/* ==========================================================================
   RAPPORT DE MISE EN SERVICE → CONTRÔLE PÉRIODIQUE ANNUEL
   --------------------------------------------------------------------------
   Bouton « 📄 Importer le Word du rapport initial » (étape 2 du contrôle
   périodique, rapport d'intervention).

   Le Word exporté par l'appli contient le rapport complet en données
   invisibles (voir js/export/word-import.js). On lit le RAPPORT DE MESURE
   INITIAL et on recopie ses valeurs comme RÉFÉRENCES du contrôle annuel :
     - n° d'affaire et date        → n° et date du rapport de référence
     - type de locaux coché        → type de locaux
     - points des machines         → débits (Ø, Q réf., V réf.)
     - intensités sur phases       → intensités (par ventilateur)
     - variateurs                  → variateur (par ventilateur)
     - mesure de bruit             → mesure de bruit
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

/* Unité écrite après la case : "[____] dB(A)" → "dB(A)" */
function unite(cellule) {
  return String(cellule || "").replace(/\[_{3,}\]|\{\{[^}]*\}\}|[☐☒] ?(OUI|NON|OK)/g, "").trim();
}
/* Valeur d'une case, y compris une case cochée « ☒ OUI » → "OUI" */
function valeurOuCase(cellule) {
  var v = valeur(cellule);
  if (v) return v;
  var m = /☒ ?(OUI|NON)/.exec(String(cellule || ""));
  return m ? m[1] : "";
}
function majuscule(x) { return x ? x.charAt(0).toUpperCase() + x.slice(1) : x; }

/* Tableaux du « côté électrique et acoustique » du rapport de mise en service
   (fonction ELEC de rapport-mesure.js), reconnus par leur titre de carte (ti) :
     « Intensités sur phases – extraction », « Variateur – soufflage », « Mesure de bruit ».
   Colonnes : libellé, référence, mesurée (ou relevée). La valeur MESURÉE du rapport
   de mise en service devient la référence du contrôle ; sinon sa référence.
   Renvoie les lignes du contrôle (libellé « Extraction – PH 1 »), ou null si aucun tableau. */
function lireLignes(st, motif) {
  var lignes = null;
  parties(st).forEach(function (p) {
    p.s.blocks.forEach(function (b) {
      if (b.t !== "table") return;
      var m = motif.exec(String(b.ti || ""));
      if (!m) return;
      lignes = lignes || [];
      var ventilo = majuscule((m[1] || "").trim());
      b.rows.forEach(function (r) {
        var ligne = ctrlLigne((ventilo ? ventilo + " – " : "") + String(r[0]), unite(r[1]) || unite(r[2]));
        ligne.r = choix(valeurOuCase(r[2]), valeurOuCase(r[1]));
        lignes.push(ligne);
      });
    });
  });
  return lignes;
}

/* Anciens rapports (avant les tableaux par ventilateur) : « Intensité absorbée – phase L1 »
   et « Paramètre du variateur ». On garde leurs lignes telles quelles. */
function lireAncien(st, estLeBon) {
  var lignes = null;
  parties(st).forEach(function (p) {
    p.s.blocks.forEach(function (b) {
      if (b.t !== "table" || b.ti && /–/.test(b.ti) || !estLeBon(b)) return;
      lignes = lignes || [];
      b.rows.forEach(function (r) {
        var ligne = ctrlLigne(String(r[0]), unite(r[1]) || unite(r[2]));
        ligne.r = choix(valeur(r[2]), valeur(r[1]));
        lignes.push(ligne);
      });
    });
  });
  return lignes;
}
var estTriphase = function (b) { return /^Intensité absorbée – phase/.test(String(b.rows[0] && b.rows[0][0])); };
var estVariateur = function (b) { return b.cols[0] === "Paramètre du variateur"; };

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
  /* Même structure que le rapport de mise en service : s'il n'a que l'extraction,
     le contrôle n'aura que l'extraction. Pas de tableau trouvé : lignes par défaut. */
  b.elec = lireLignes(st, /^Intensités sur phases – (.+)$/i) || lireAncien(st, estTriphase) || ctrlElec();
  b.vario = lireLignes(st, /^Variateur – (.+)$/i) || lireAncien(st, estVariateur) || ctrlVario();
  var bruit = lireLignes(st, /^Mesure de bruit()$/i);
  if (bruit) { b.bruit = bruit; b.sansBruit = false; }

  /* En-tête : on complète seulement ce qui est vide */
  ["client", "site", "responsable", "affaire", "projet"].forEach(function (k) {
    if (!String(state.info[k] || "").trim() && I[k]) state.info[k] = I[k];
  });
  return b.points.length + " point(s) de débit, "
    + b.elec.filter(function (x) { return x.r; }).length + " intensité(s), "
    + b.vario.filter(function (x) { return x.r; }).length + " paramètre(s) du variateur, "
    + b.bruit.filter(function (x) { return x.r; }).length + " mesure(s) de bruit";
}

document.addEventListener("change", async function (e) {
  var champ = e.target.closest && e.target.closest("[data-ctl-import]");
  if (!champ) return;
  var fichier = champ.files && champ.files[0];
  champ.value = "";
  if (!fichier) return;
  var cle = champ.getAttribute("data-ctl-import").split("|");
  var b = state.secs[cle[0]].blocks[+cle[1]];

  if (!/\.docx$/i.test(fichier.name)) { alert("Choisissez le fichier Word (.docx) du rapport de mise en service, exporté par l'appli."); return; }
  var res;
  try { res = await window.lireRapportWord(fichier); } catch (err) { alert("Lecture impossible : fichier Word illisible."); return; }
  if (res.err === "none") { alert("Ce Word ne contient pas les données de l'appli.\n\nSeuls les rapports exportés depuis l'appli peuvent être importés."); return; }
  if (res.err) { alert("Les données de ce fichier sont abîmées : import impossible."); return; }
  var st = res.o.state;
  if (st.mode !== "mesure") { alert("Ce fichier est un rapport d'intervention.\n\nImportez ici le Word du RAPPORT DE MISE EN SERVICE."); return; }
  if (!confirm("Reprendre les valeurs de référence du rapport de mise en service « " + fichier.name + " » ?\n\n"
    + "Les débits, l'électrique, le variateur et le bruit du contrôle seront remplacés par ceux du rapport de mise en service (les mesures du jour sont à saisir ensuite).")) return;

  var resume = appliquer(st, b);
  renderEditor();
  schedulePreview(30);
  if (typeof toast === "function") toast("Rapport de mise en service importé : " + resume + ".");
});

window.appliquerRapportInitial = appliquer;   // pour les tests
})();
