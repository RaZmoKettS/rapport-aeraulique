/* ==========================================================================
   RELEVÉ DES MESURES (rapport de mesure initial) : CALCUL DÉBIT ⇄ VITESSE
   --------------------------------------------------------------------------
   Chaque point de mesure a un champ « Ø gaine » (mm). Quand il est rempli,
   sur la ligne « Réf. » seulement : taper le DÉBIT Q (m³/h) calcule la
   VITESSE V (m/s), et inversement (qr ⇄ vr).
   La ligne « Mesuré » n'est JAMAIS calculée : on y tape ce qu'on mesure.
   Formules (gaine ronde) : section = π × Ø² / 4  (Ø en m)
                            V = Q / 3600 / section      Q = V × section × 3600

   La valeur calculée est écrite dans le rapport (state) comme si on l'avait
   tapée. r.auto garde la liste des champs CALCULÉS : seuls ceux-là sont
   recalculés ensuite ; une valeur tapée à la main n'est jamais écrasée.
   ========================================================================== */
(function () {
"use strict";

/* Paire de champs calculée : [débit, vitesse] de RÉFÉRENCE (les mesures sont tapées) */
var PAIRES = [["qr", "vr"]];

function arrondi(x, decimales) {
  var f = Math.pow(10, decimales);
  return String(Math.round(x * f) / f).replace(".", ",");
}

/* Calcule le champ « cible » de la paire à partir de l'autre. Renvoie le texte, ou "" */
function calcule(r, cible) {
  var s = section(r.d);                       // section() et num() : rapport-intervention.js
  if (!(s > 0)) return "";
  if (cible === "v" || cible === "vr") {
    var q = num(r[cible === "v" ? "q" : "qr"]);
    return q >= 0 ? arrondi(q / 3600 / s, 2) : "";
  }
  var v = num(r[cible === "q" ? "v" : "vr"]);
  return v >= 0 ? arrondi(v * s * 3600, 0) : "";
}

/* Écrit une valeur calculée dans state et dans le champ à l'écran */
function ecrit(chemin, r, champ, valeur) {
  r[champ] = valeur;
  r.auto = r.auto || [];
  if (r.auto.indexOf(champ) < 0) r.auto.push(champ);
  var el = document.querySelector('[data-p="' + chemin + champ + '"]');
  if (el && el !== document.activeElement) el.value = valeur;
}

document.addEventListener("input", function (e) {
  var p = e.target.getAttribute && e.target.getAttribute("data-p");
  var m = p && /^(secs\.(\w+)\.blocks\.(\d+)\.rows\.(\d+)\.)(\w+)$/.exec(p);
  if (!m) return;
  var bloc = state.secs[m[2]] && state.secs[m[2]].blocks[+m[3]];
  if (!bloc || bloc.t !== "mach") return;
  var r = bloc.rows[+m[4]], champ = m[5], chemin = m[1];
  r.auto = r.auto || [];

  /* Le champ tapé à la main n'est plus « calculé » */
  r.auto = r.auto.filter(function (x) { return x !== champ; });

  PAIRES.forEach(function (paire) {
    var touche = paire.indexOf(champ);
    if (champ === "d") {
      /* Nouveau Ø : on recalcule le champ calculé de la paire (ou le champ vide) */
      paire.forEach(function (f, k) {
        var autre = paire[1 - k];
        var aRecalculer = r.auto.indexOf(f) > -1 || (!String(r[f] || "").trim() && String(r[autre] || "").trim());
        if (aRecalculer && r.auto.indexOf(autre) < 0) ecrit(chemin, r, f, calcule(r, f));
      });
    } else if (touche > -1) {
      /* Débit ou vitesse tapé : on remplit l'autre s'il est vide ou déjà calculé */
      var cible = paire[1 - touche];
      if (r.auto.indexOf(cible) > -1 || !String(r[cible] || "").trim()) {
        var val = calcule(r, cible);
        if (val !== "" || r.auto.indexOf(cible) > -1) ecrit(chemin, r, cible, val);
        if (val === "") r.auto = r.auto.filter(function (x) { return x !== cible; });
      }
    }
  });
  if (typeof schedulePreview === "function") schedulePreview();
});
})();
