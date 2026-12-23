/* ==========================================================================
   AIDE À LA SAISIE SUR TABLETTE
   --------------------------------------------------------------------------
   1. Bouton « ✔ Valider » : il apparaît au-dessus du clavier dès qu'on écrit
      dans un champ. Le toucher enregistre la saisie et ferme le clavier.
      La touche Entrée du clavier devient « OK » et fait la même chose.
   2. Champs pas encore remplis : case rouge (classe .a-remplir), et tout
      le bloc qui les contient en rouge (classe .bloc-a-remplir),
      pour voir d'un coup d'œil ce qui reste à saisir. La couleur part dès
      que le champ est rempli.
   ========================================================================== */
(function () {
"use strict";

/* ---------- 1. Bouton « Valider » ---------- */
var btn = document.createElement("button");
btn.type = "button";
btn.id = "valider-saisie";
btn.textContent = "✔ Valider";
document.body.appendChild(btn);

function estChamp(el) {
  if (!el || !el.tagName) return false;
  if (el.tagName === "TEXTAREA") return true;
  return el.tagName === "INPUT" && /^(text|number|search|date|email|tel)$/.test(el.type || "text");
}

/* Le bouton suit le haut du clavier (visualViewport), sinon il reste en bas à droite */
function placer() {
  var vv = window.visualViewport, bas = 16;
  if (vv) bas += Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
  btn.style.bottom = bas + "px";
}
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", placer);
  window.visualViewport.addEventListener("scroll", placer);
}

document.addEventListener("focusin", function (e) {
  if (!estChamp(e.target)) return;
  placer();
  btn.classList.add("on");
});
document.addEventListener("focusout", function () {
  setTimeout(function () { if (!estChamp(document.activeElement)) btn.classList.remove("on"); }, 120);
});

/* pointerdown + preventDefault : le champ garde la main jusqu'à ce qu'on le quitte nous-mêmes */
btn.addEventListener("pointerdown", function (e) { e.preventDefault(); });
btn.addEventListener("click", valider);

/* Touche « OK » du clavier de la tablette (Samsung, iPad) : même effet que le bouton Valider.
   enterkeyhint="done" affiche « OK » / « Terminé » sur la touche Entrée du clavier.
   Écoute en phase de capture : passe avant l'ancien « Entrée = champ suivant » de formulaire.js. */
document.addEventListener("keydown", function (e) {
  var el = e.target;
  if (e.key !== "Enter" || !el || el.tagName !== "INPUT" || !estChamp(el)) return;
  e.preventDefault();
  e.stopPropagation();
  valider();
}, true);

function valider() {
  var el = document.activeElement;
  if (el && estChamp(el)) {
    el.dispatchEvent(new Event("change", { bubbles: true }));   // même effet que quitter le champ
    el.blur();                                                  // ferme le clavier
  }
  btn.classList.remove("on");
  if (typeof flushPreview === "function") flushPreview();
  if (typeof flushSave === "function") flushSave();
  if (typeof toast === "function") toast("Saisie enregistrée ✔");
}


/* ---------- 2. Champs à remplir en rouge ---------- */
function vide(el) {
  if (el.tagName === "SELECT") return !el.value || el.value === "__nouveau";
  return !String(el.value || "").trim();
}
function marquer(el) {
  if (!el || !el.tagName) return;
  if (!(estChamp(el) || el.tagName === "SELECT")) return;
  if (el.type === "search" || el.disabled || el.readOnly) return;
  el.classList.toggle("a-remplir", vide(el));
}
/* Tout le bloc (la carte) qui contient un champ vide passe en rouge, pour le voir de loin */
var BLOC = ".ctl-point,.filt-ligne,.ctl-etape,.card";
function marquerBloc(bloc) {
  if (bloc) bloc.classList.toggle("bloc-a-remplir", !!bloc.querySelector(".a-remplir"));
}
function marquerTout() {
  var E = document.getElementById("editor");
  if (!E) return;
  Array.prototype.forEach.call(E.querySelectorAll("input,textarea,select"), marquer);
  Array.prototype.forEach.call(E.querySelectorAll("input"), function (el) { if (estChamp(el)) el.setAttribute("enterkeyhint", "done"); });
  Array.prototype.forEach.call(E.querySelectorAll(BLOC), marquerBloc);
}
function apresSaisie(e) {
  marquer(e.target);
  if (e.target.closest) {
    var bloc = e.target.closest(BLOC);
    marquerBloc(bloc);
    if (bloc && bloc.parentElement) marquerBloc(bloc.parentElement.closest(BLOC));   // la carte qui l'entoure
  }
}

document.addEventListener("input", apresSaisie);
document.addEventListener("change", apresSaisie);

/* Après chaque dessin du formulaire */
var E = document.getElementById("editor");
if (E && window.MutationObserver) {
  var attente = 0;
  new MutationObserver(function () {
    if (attente) return;
    attente = requestAnimationFrame(function () { attente = 0; marquerTout(); });
  }).observe(E, { childList: true, subtree: true });
}
marquerTout();
})();
