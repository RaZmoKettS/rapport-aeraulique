/* ==========================================================================
   CONTRÔLE PÉRIODIQUE ANNUEL — SAISIE GUIDÉE DES VALEURS DE RÉFÉRENCE
   --------------------------------------------------------------------------
   Dans la partie « Contrôle périodique annuel » (i_ctrl) du rapport
   d'intervention, le tableau « Valeurs de référence / valeurs mesurées »
   s'affichait comme un tableau générique : petits champs, unités à côté,
   cases OUI et NON cochables en même temps.

   Ici, on le remplace dans le FORMULAIRE uniquement par une carte par
   paramètre :
     1. Référence (rapport de mesure initial) → grand champ, unité dans le champ ;
     2. Mesuré aujourd'hui                    → idem ;
     3. Écart calculé tout seul (en %) ;
     4. « Suit les exigences ? » → boutons OUI / NON (un seul possible).

   Les données ne changent pas : ce sont toujours les mêmes cases du
   tableau (codes [________], {{valeur}}, ☐ OUI ☐ NON). L'aperçu A4 et
   l'export Word restent donc identiques, et les anciens brouillons
   s'ouvrent sans rien faire.

   Chargé après js/editeur/intervention.js (voir index.html).
   ========================================================================== */

(function () {
"use strict";

var TOK = /\[_{3,}\]|\{\{([^}]*)\}\}/;   /* champ à remplir : vide [____] ou rempli {{valeur}} */

/* Vrai pour le tableau de comparaison de la partie « Contrôle périodique annuel » */
function estTableauRef(sid, b) {
  return sid === "i_ctrl" && b && b.t === "table" && b.cols.length === 4 && /r[ée]f[ée]rence/i.test(b.cols[1]);
}

/* Découpe une case « [____] m³/h » en { valeur, unité } ; null si la case n'a pas de champ */
function lireCase(s) {
  s = String(s == null ? "" : s);
  var m = TOK.exec(s);
  if (!m) return null;
  return { v: m[1] || "", u: s.slice(m.index + m[0].length).trim(), avant: s.slice(0, m.index).trim() };
}

/* « 1 250,5 » -> 1250.5 ; NaN si ce n'est pas un nombre */
function nombre(x) {
  x = String(x || "").replace(/\s/g, "").replace(",", ".");
  return /^[-+]?\d*\.?\d+$/.test(x) ? parseFloat(x) : NaN;
}

/* Texte de l'écart entre la mesure du jour et la référence */
function ecart(ref, mes) {
  var r = nombre(ref), m = nombre(mes);
  if (isNaN(r) || isNaN(m)) return { t: "Écart : —", c: "" };
  if (r === 0) return { t: "Écart : référence à 0", c: "" };
  var e = (m - r) / Math.abs(r) * 100, a = Math.abs(e);
  var txt = (e > 0 ? "+" : e < 0 ? "−" : "") + a.toFixed(a < 10 ? 1 : 0).replace(".", ",") + " %";
  return { t: "Écart : " + txt + (e > 0 ? " (au-dessus)" : e < 0 ? " (en dessous)" : " (identique)"), c: " ok" };
}

/* Un champ « Référence » ou « Mesuré » : grand, clavier numérique, unité dans le champ */
function champ(path, cel, titre, sous, cls) {
  var c = lireCase(cel);
  if (!c) return '<div class="ctl-champ ' + cls + '"><span class="ctl-et">' + titre + "</span>" + slots(path, cel) + "</div>";
  return '<label class="ctl-champ ' + cls + '"><span class="ctl-et">' + titre + "<small>" + sous + "</small></span>"
    + '<span class="ctl-saisie"><input class="sl" type="text" inputmode="decimal" enterkeyhint="next" data-sp="' + path + '" data-n="0" value="' + esc(c.v) + '" placeholder="—">'
    + (c.u ? '<span class="ctl-u">' + esc(c.u) + "</span>" : "") + "</span></label>";
}

/* La carte complète du tableau de comparaison */
function carteRef(sid, i, b) {
  var p = "secs." + sid + ".blocks." + i;
  var D = function (a, j, m) { return ' data-act="' + a + '" data-k="' + sid + '" data-i="' + i + '"' + (j != null ? ' data-j="' + j + '"' : "") + (m != null ? ' data-m="' + m + '"' : "") + ">"; };
  var h = '<div class="card ctl-ref"><div class="row"><b>' + esc(b.ti || "Valeurs de référence / valeurs mesurées") + "</b>"
    + (b.lock ? "" : '<button class="del" style="padding:2px 7px"' + D("bdel") + "✕</button>") + "</div>"
    + '<ol class="ctl-guide">'
    + "<li><b>Référence</b> : valeur du rapport de mesure initial (Dossier de Valeurs de Référence).</li>"
    + "<li><b>Mesuré</b> : valeur relevée aujourd'hui, dans la même unité.</li>"
    + "<li>L'écart se calcule tout seul. Indiquez ensuite si l'installation <b>suit les exigences</b>.</li></ol>";

  b.rows.forEach(function (r, j) {
    var q = p + ".rows." + j + ".", libre = TOK.test(r[0]), e = ecart((lireCase(r[1]) || {}).v, (lireCase(r[2]) || {}).v);
    var oui = /☒ ?OUI/.test(r[3] || ""), non = /☒ ?NON/.test(r[3] || ""), aDesCases = /[☐☒] ?OUI/.test(r[3] || "");
    h += '<div class="pt ctl-row' + (oui ? " is-oui" : non ? " is-non" : "") + '">'
      + '<div class="ctl-tete">' + (libre
          ? '<input class="sl ctl-nom" type="text" data-sp="' + q + '0" data-n="0" value="' + esc((lireCase(r[0]) || {}).v || "") + '" placeholder="Paramètre contrôlé (ex. Débit captage n°2)">'
            + '<button class="del"' + D("trdel", j) + "✕</button>"
          : "<b>" + esc(String(r[0]).replace(/\*\*/g, "")) + "</b>")
      + "</div>"
      + '<div class="ctl-vals">'
      + champ(q + "1", r[1], "Référence", "rapport initial", "ref")
      + '<span class="ctl-fl" aria-hidden="true">→</span>'
      + champ(q + "2", r[2], "Mesuré", "aujourd'hui", "mes")
      + "</div>"
      + '<div class="ctl-bas"><span class="ctl-ecart' + e.c + '" data-ctl-ecart>' + e.t + "</span>"
      + (aDesCases
          ? '<span class="ctl-q">Suit les exigences ?</span><span class="ctl-ok">'
            + '<button class="seg' + (oui ? " on" : "") + '"' + D("ctlok", j, "OUI") + "OUI</button>"
            + '<button class="seg' + (non ? " on no" : "") + '"' + D("ctlok", j, "NON") + "NON</button></span>"
          : '<span class="ctl-q">' + slots(q + "3", r[3]) + "</span>")
      + "</div></div>";
  });

  return h + '<div class="row" style="justify-content:flex-start"><button class="sec"' + D("ctladd") + "+ Autre paramètre</button></div></div>";
}

/* On passe devant l'affichage générique des blocs (formulaire.js) pour ce seul tableau */
var blocAvant = blockEd;
blockEd = function (sid, i, b) {
  return estTableauRef(sid, b) ? carteRef(sid, i, b) : blocAvant(sid, i, b);
};

/* Boutons propres à la carte : OUI / NON exclusifs, ajout d'un paramètre */
var actionsAvant = itvAct;
itvAct = function (a, d, S, L, K, i, j) {
  if (a === "ctlok") {
    var s = String(K.rows[j][3] || ""), deja = new RegExp("☒ ?" + d.m).test(s);
    K.rows[j][3] = s.replace(/[☐☒]( ?)(OUI|NON)\b/g, function (m, sp, w) { return (w === d.m && !deja ? "☒" : "☐") + sp + w; });
    return true;
  }
  if (a === "ctladd") { K.rows.push(["[________]", "[________]", "[________]", "☐ OUI ☐ NON"]); return true; }
  return actionsAvant.apply(this, arguments);
};

/* Écart mis à jour pendant la frappe (sans redessiner tout le formulaire) */
document.getElementById("editor").addEventListener("input", function (e) {
  var row = e.target.closest && e.target.closest(".ctl-row");
  if (!row) return;
  var r = row.querySelector(".ctl-champ.ref input"), m = row.querySelector(".ctl-champ.mes input"), out = row.querySelector("[data-ctl-ecart]");
  if (!r || !m || !out) return;
  var x = ecart(r.value, m.value);
  out.textContent = x.t;
  out.className = "ctl-ecart" + x.c;
});

})();
