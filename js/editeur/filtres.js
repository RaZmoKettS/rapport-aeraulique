/* ==========================================================================
   FILTRES ET MANOMÈTRE (bloc t: "filt")
   --------------------------------------------------------------------------
   Un bloc qu'on trouve :
   - dans le rapport de mise en service (locaux à pollution non spécifique) ;
   - dans le contrôle périodique annuel du rapport d'intervention ;
   - partout ailleurs avec le bouton « + Filtres / manomètre » sous chaque partie.

   Données du bloc :
     rows  = un filtre par ligne : ty = type, dim = dimensions, nb = quantité,
             dp = perte de charge lue au manomètre (Pa), dpmax = perte de charge max admise (Pa)
     items = photos du manomètre (mêmes outils que les autres photos : photos-legendes.js)

   Le type et la dimension se choisissent dans un menu déroulant, alimenté par
   l'onglet « 🌀 Filtres » de la base de données (js/donnees/base-donnees.js).
   « + Nouveau… » dans le menu ajoute directement une valeur à la base.
   ========================================================================== */
(function () {
"use strict";

function html(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}
function memeTexte(a, b) { return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase(); }
/* Valeurs distinctes (sans doublon, dans l'ordre de la base) */
function distinctes(L) {
  var vu = {};
  return L.filter(function (x) { x = String(x || "").trim(); var k = x.toLowerCase(); if (!x || vu[k]) return false; vu[k] = 1; return true; });
}

/* Choix proposés : types de la base ; dimensions de la base pour ce type (toutes si aucune) */
function typesBase() { return distinctes(bddLire("filtres").map(function (f) { return f.type; })); }
function dimsBase(type) {
  var L = bddLire("filtres");
  var pourType = L.filter(function (f) { return type && memeTexte(f.type, type); }).map(function (f) { return f.dim; });
  var d = distinctes(pourType);
  return d.length ? d : distinctes(L.map(function (f) { return f.dim; }));
}

/* Menu déroulant : valeur actuelle toujours présente (même si absente de la base) + « Nouveau… » */
function menu(cle, valeur, choix, vide) {
  var dedans = choix.some(function (c) { return memeTexte(c, valeur); });
  return '<select data-filt="' + cle + '">'
    + '<option value="">' + vide + "</option>"
    + choix.map(function (c) { return '<option value="' + html(c) + '"' + (memeTexte(c, valeur) ? " selected" : "") + ">" + html(c) + "</option>"; }).join("")
    + (valeur && !dedans ? '<option value="' + html(valeur) + '" selected>' + html(valeur) + " (hors base)</option>" : "")
    + '<option value="__nouveau">+ Nouveau…</option></select>';
}

/* Carte de saisie */
function filtEd(sid, i, b) {
  var P = "secs." + sid + ".blocks." + i + ".", cle = sid + "|" + i;
  var D = function (a, j) { return ' data-act="' + a + '" data-k="' + sid + '" data-i="' + i + '"' + (j != null ? ' data-j="' + j + '"' : "") + ">"; };
  var champ = function (chemin, v, ex) {
    return '<input type="text" inputmode="decimal" enterkeyhint="next" data-p="' + chemin + '" value="' + html(v) + '" placeholder="' + ex + '">';
  };
  var h = '<div class="card filt-card"><div class="row"><b>' + html(b.ti || "Filtres et manomètre") + "</b>"
    + '<span><button class="sec" data-act="bddopen" data-o="filtres" title="Types et dimensions de filtres">🗂 Base de données</button> '
    + '<button class="del"' + D("bdel") + "✕</button></span></div>";

  b.rows.forEach(function (r, j) {
    var q = P + "rows." + j + ".";
    h += '<div class="filt-ligne">'
      + '<div class="filt-2"><label>Type de filtre' + menu(cle + "|" + j + "|ty", r.ty, typesBase(), "— Choisir un type —") + "</label>"
      + "<label>Dimensions" + menu(cle + "|" + j + "|dim", r.dim, dimsBase(r.ty), "— Choisir une dimension —") + "</label></div>"
      + '<div class="filt-3"><label>Quantité' + champ(q + "nb", r.nb, "ex. 4") + "</label>"
      + "<label>ΔP lue au manomètre (Pa)" + champ(q + "dp", r.dp, "Pa") + "</label>"
      + "<label>ΔP max admise (Pa)" + champ(q + "dpmax", r.dpmax, "Pa") + "</label></div>"
      + '<button class="del" title="Retirer ce filtre"' + D("filtdel", j) + "✕ Retirer ce filtre</button>"
      + "</div>";
  });
  h += '<button class="sec"' + D("filtadd") + "+ Ajouter un filtre</button>";
  h += '<div class="filt-photo"><b>📷 Photo du manomètre</b>' + itemsCtl(cle) + "</div>";
  return h + "</div>";
}

/* Conversion pour l'aperçu et le Word : un tableau (les photos suivent, voir rapport.js / word-rapport.js) */
function filtTbl(b) {
  var t = function (x) { return String(x == null ? "" : x).trim() || "—"; };
  var depasse = function (r) { var a = num(r.dp), m = num(r.dpmax); return a >= 0 && m > 0 && a > m; };
  return {
    t: "table", w1: 26, title: "FILTRES ET MANOMÈTRE",
    cols: ["Type de filtre", "Dimensions", "Quantité", "ΔP lue au manomètre (Pa)", "ΔP max admise (Pa)"],
    rows: b.rows.map(function (r) { return [t(r.ty), t(r.dim), t(r.nb), depasse(r) ? "**" + t(r.dp) + "**" : t(r.dp), t(r.dpmax)]; })
  };
}
function filtLigne() { return { ty: "", dim: "", nb: "", dp: "", dpmax: "" }; }

/* Menus déroulants : choix, ou « Nouveau… » (ajouté à la base) */
document.addEventListener("change", function (e) {
  var cle = e.target.getAttribute && e.target.getAttribute("data-filt");
  if (!cle) return;
  var k = cle.split("|"), b = state.secs[k[0]].blocks[+k[1]], r = b.rows[+k[2]], champ = k[3];
  var v = e.target.value;
  if (v === "__nouveau") {
    v = prompt(champ === "ty" ? "Nouveau type de filtre (ex. Filtre plissé G4) :" : "Nouvelle dimension (ex. 592 × 592 × 48 mm) :", "");
    v = String(v == null ? "" : v).trim();
    if (!v) { renderEditor(); return; }
    var L = bddLire("filtres");
    var existe = L.some(function (f) { return champ === "ty" ? memeTexte(f.type, v) : memeTexte(f.dim, v) && memeTexte(f.type, r.ty); });
    if (!existe) {
      /* une dimension s'ajoute au type choisi ; un type s'ajoute seul (ou avec la dimension déjà choisie) */
      L.push(champ === "ty" ? { type: v, dim: r.dim || "" } : { type: r.ty || "", dim: v });
      bddEcrire("filtres", L);
      toast("Ajouté à la base de données (onglet Filtres).");
    }
  }
  r[champ] = v;
  renderEditor();
  schedulePreview(30);
});

/* Boutons ajouter / retirer un filtre */
document.addEventListener("click", function (e) {
  var btn = e.target.closest('[data-act="filtadd"],[data-act="filtdel"]');
  if (!btn) return;
  var d = btn.dataset, b = state.secs[d.k].blocks[+d.i];
  if (d.act === "filtadd") b.rows.push(filtLigne());
  else {
    var r = b.rows[+d.j];
    if ((r.ty || r.dim || r.dp) && !confirm("Retirer ce filtre ?")) return;
    b.rows.splice(+d.j, 1);
  }
  renderEditor();
  schedulePreview(30);
});

window.filtEd = filtEd;
window.filtTbl = filtTbl;
})();
