/* ==========================================================================
   ANIMATION DE L'EXPORT WORD (habillage seulement)
   --------------------------------------------------------------------------
   S'ajoute à l'animation existante de la camionnette (index.html, #xo) :
   1. des feuilles du rapport volent et se rangent dans la camionnette ;
   2. les étapes de l'export se cochent l'une après l'autre ;
   3. quand le document est prêt : explosion de confettis aux couleurs AAI.

   Principe : on « enveloppe » la fonction showX() de word-base.js.
   showX("work") = début de l'export, showX("done") = terminé, showX("hide") = fermé.
   Aucun effet sur le contenu du fichier Word.
   ========================================================================== */
(function () {
"use strict";

var SVG = "http://www.w3.org/2000/svg";
var ETAPES = ["Mise en page du rapport", "Photos, tableaux et signatures", "Assemblage dans le modèle AAI"];
var minuteurs = [];   // les étapes programmées, pour pouvoir les annuler

/* --------------------------------------------------------------------------
   1. FEUILLES VOLANTES : 3 petites feuilles A4 dessinées en SVG,
      ajoutées une fois pour toutes dans le dessin de la camionnette.
      Leur trajectoire est dans css/animation-export.css (@keyframes xfeuille).
   -------------------------------------------------------------------------- */
function creerFeuilles() {
  var dessin = document.querySelector("#xo .vsvg");
  if (!dessin || dessin.querySelector(".xfeuilles")) return;
  var groupe = document.createElementNS(SVG, "g");
  groupe.setAttribute("class", "xfeuilles");
  for (var i = 0; i < 3; i++) {
    groupe.insertAdjacentHTML("beforeend",
      '<g class="xfeuille">'
      + '<rect width="16" height="21" rx="1.5" fill="#fff" stroke="#9fb3c6" stroke-width=".8"/>'
      + '<rect x="3" y="3.5" width="10" height="2" rx="1" fill="#159DD9"/>'     // titre bleu
      + '<rect x="3" y="8" width="10" height="1.2" rx=".6" fill="#c5d3df"/>'    // lignes de texte
      + '<rect x="3" y="11" width="8" height="1.2" rx=".6" fill="#c5d3df"/>'
      + '<rect x="3" y="14" width="10" height="3.5" rx=".6" fill="#159D4E" opacity=".75"/>'   // tableau vert
      + "</g>");
  }
  dessin.appendChild(groupe);
}

/* --------------------------------------------------------------------------
   2. ÉTAPES QUI SE COCHENT
   -------------------------------------------------------------------------- */
function creerEtapes() {
  if (document.getElementById("xsteps")) return;
  var t2 = document.getElementById("xt2");
  if (!t2) return;
  t2.insertAdjacentHTML("afterend", '<ul id="xsteps">'
    + ETAPES.map(function (e) { return "<li><i></i>" + e + "</li>"; }).join("") + "</ul>");
}

function lancerEtapes() {
  arreterEtapes();
  var li = document.querySelectorAll("#xsteps li");
  Array.prototype.forEach.call(li, function (el, n) {
    el.className = "";
    minuteurs.push(setTimeout(function () { el.className = "ok"; }, 260 + n * 300));
  });
}
function arreterEtapes() {
  minuteurs.forEach(clearTimeout);
  minuteurs = [];
}
function toutCocher() {
  arreterEtapes();
  Array.prototype.forEach.call(document.querySelectorAll("#xsteps li"), function (el) { el.className = "ok"; });
}

/* --------------------------------------------------------------------------
   3. CONFETTIS : 26 petits morceaux partent du centre dans toutes les directions.
      Chaque morceau reçoit sa direction (--x, --y), sa rotation et sa couleur.
   -------------------------------------------------------------------------- */
function confettis() {
  var carte = document.querySelector("#xo .xbox"), image = document.querySelector("#xo .xlogo");
  if (!carte || !image) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  var couleurs = ["#159DD9", "#159D4E", "#0f1b2d", "#7fd0f2", "#8fd9a8"];
  var bouquet = document.createElement("div");
  bouquet.className = "xconfettis";
  for (var i = 0; i < 26; i++) {
    var angle = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    var distance = 120 + Math.random() * 110;
    var c = document.createElement("i");
    c.style.setProperty("--x", Math.round(Math.cos(angle) * distance) + "px");
    c.style.setProperty("--y", Math.round(Math.sin(angle) * distance - 30) + "px");   // -30 : un peu vers le haut
    c.style.setProperty("--r", Math.round(Math.random() * 720 - 360) + "deg");
    c.style.background = couleurs[i % couleurs.length];
    c.style.animationDelay = (0.55 + Math.random() * 0.12).toFixed(2) + "s";   // juste après le départ du camion
    if (i % 3 === 0) c.style.borderRadius = "50%";                             // quelques ronds parmi les rectangles
    bouquet.appendChild(c);
  }
  bouquet.style.top = (image.offsetTop + image.offsetHeight / 2) + "px";   // part du centre de l'image (la coche verte)
  carte.appendChild(bouquet);
  setTimeout(function () { if (bouquet.parentNode) bouquet.remove(); }, 2200);
}

/* --------------------------------------------------------------------------
   BRANCHEMENT : on enveloppe showX()
   -------------------------------------------------------------------------- */
var showXOrigine = window.showX;
window.showX = function (etat) {
  showXOrigine.apply(this, arguments);
  creerFeuilles();
  creerEtapes();
  if (etat === "work") lancerEtapes();
  else if (etat === "done") { toutCocher(); confettis(); }
  else arreterEtapes();
};
})();
