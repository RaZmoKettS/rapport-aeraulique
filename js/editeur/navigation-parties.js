/* ==========================================================================
   NAVIGATION ENTRE LES PARTIES DU FORMULAIRE
   --------------------------------------------------------------------------
   1. Chaque partie du rapport peut être repliée (seul son titre reste) :
      le formulaire est moins dense, et l'appli plus rapide (le contenu d'une
      partie repliée n'est pas dessiné). Au départ, seule la 1re partie est
      ouverte. Boutons : « Ouvrir ▾ », « ▴ Replier », « Tout déplier / replier ».
   2. Cliquer un titre dans l'APERÇU (à droite) ouvre la partie correspondante
      dans le FORMULAIRE (à gauche) et y amène l'écran.
   Rien de tout ça n'est enregistré dans le rapport : c'est l'affichage seulement.
   ========================================================================== */

/* Parties ouvertes (clé = code de la partie, ex. "i_ctrl") */
var PARTIES_OUVERTES = {};
var partiesInitialisees = "";

function partieOuverte(k) {
  /* Premier affichage d'un rapport (ou changement de type) : la 1re partie est ouverte */
  var signature = state.mode + "|" + (state.cas || "");
  if (partiesInitialisees !== signature) {
    partiesInitialisees = signature;
    PARTIES_OUVERTES = {};
    var premiere = state.order.filter(function (x) { return state.on[x]; })[0];
    if (premiere) PARTIES_OUVERTES[premiere] = true;
  }
  return !!PARTIES_OUVERTES[k];
}

/* Petit résumé affiché sur une partie repliée */
function resumePartie(S) {
  var photos = 0, n = 0;
  S.blocks.forEach(function (b) {
    if (b.t === "h" || b.t === "text") return;
    n++;
    if (b.t === "items") photos += (b.items || []).length;
  });
  return n + " élément" + (n > 1 ? "s" : "") + (photos ? " · " + photos + " photo" + (photos > 1 ? "s" : "") : "");
}

(function () {
"use strict";

/* Ouvre la partie k, redessine, puis amène l'écran dessus (avec un léger flash) */
function allerA(k, defiler) {
  if (!state.secs[k]) return;
  PARTIES_OUVERTES[k] = true;
  renderEditor();
  if (!defiler) return;
  if (document.body.getAttribute("data-tab") === "prev" && typeof setTab === "function") setTab("form");   // téléphone : onglet Formulaire
  var el = document.getElementById("sec_" + k);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.classList.remove("part-flash");
  void el.offsetWidth;            // relance l'animation
  el.classList.add("part-flash");
}

/* Code de la partie à partir d'un repère de l'aperçu : "i_ctrl" ou "i_ctrl_2" (sous-titre n°2) */
function partieDe(repere) {
  if (state.secs[repere]) return repere;
  var m = /^(.+)_\d+$/.exec(repere || "");
  return m && state.secs[m[1]] ? m[1] : null;
}

document.addEventListener("click", function (e) {
  /* Boutons du formulaire */
  var b = e.target.closest('[data-act="partopen"],[data-act="partclose"],[data-act="partall"]');
  if (b) {
    var k = b.getAttribute("data-k");
    if (b.getAttribute("data-act") === "partopen") { allerA(k, false); return; }
    if (b.getAttribute("data-act") === "partclose") {
      PARTIES_OUVERTES[k] = false;
      renderEditor();
      var el = document.getElementById("sec_" + k);
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });   // on ne se perd pas
      return;
    }
    var ouvrir = b.getAttribute("data-m") === "1";
    state.order.forEach(function (x) { PARTIES_OUVERTES[x] = ouvrir; });
    renderEditor();
    return;
  }

  /* Titre cliqué dans l'aperçu A4 */
  var t = e.target.closest("#pages [data-sec]");
  if (t) { var p = partieDe(t.getAttribute("data-sec")); if (p) allerA(p, true); }
});

/* Avant les autres gestionnaires (phase de capture) : une partie qu'on rejoint,
   qu'on ajoute ou qu'on remet est ouverte d'abord. */
document.addEventListener("click", function (e) {
  var b = e.target.closest('[data-act="goto"],[data-act="secon"]');
  if (b) { PARTIES_OUVERTES[b.getAttribute("data-k")] = true; if (b.getAttribute("data-act") === "goto") renderEditor(); return; }
  /* Barre des sections en haut du formulaire (js/app/ambiance-mode.js) */
  var j = e.target.closest("button[data-j]");
  if (j) {
    var f = document.querySelectorAll("#editor > fieldset")[+j.getAttribute("data-j")];
    var id = f && /^sec_(.+)$/.exec(f.id || "");
    if (id && !PARTIES_OUVERTES[id[1]]) { PARTIES_OUVERTES[id[1]] = true; renderEditor(); }
  }
}, true);

/* Type de locaux coché : sa nouvelle partie s'ouvre */
document.addEventListener("change", function (e) {
  var m = /^types\.(\w+)$/.exec(e.target.getAttribute && e.target.getAttribute("data-p") || "");
  if (m && e.target.checked) PARTIES_OUVERTES["t_" + m[1]] = true;
}, true);

window.allerAPartie = allerA;
})();
