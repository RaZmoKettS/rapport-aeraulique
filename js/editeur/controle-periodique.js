/* ==========================================================================
   CONTRÔLE PÉRIODIQUE ANNUEL — ÉCRAN DE SAISIE
   --------------------------------------------------------------------------
   Dessine la carte du bloc « ctrl » (données et calculs dans
   js/donnees/rapport-intervention.js, section 4 bis) en 6 étapes :
     1. Type de locaux       2. Rapport de référence    3. Débits
     4. Autres paramètres    5. Examens                 6. Bilan

   Les champs texte utilisent data-p (chemin dans state) : formulaire.js
   enregistre la saisie tout seul. Les boutons utilisent data-act="ctl…",
   gérés en bas de ce fichier.
   ========================================================================== */
(function () {
"use strict";

function html(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}

/* Petits fabricants de HTML -------------------------------------------------- */

/* Attributs communs d'un bouton d'action : partie (k), bloc (i), champ (f), valeur (m), ligne (j) */
function act(a, sid, i, f, m, j) {
  return ' data-act="' + a + '" data-k="' + sid + '" data-i="' + i + '" data-f="' + f + '"'
    + (m != null ? ' data-m="' + m + '"' : "") + (j != null ? ' data-j="' + j + '"' : "");
}
/* Bouton « à bascule » : appuyer une 2e fois l'éteint */
function bouton(texte, allume, sid, i, f, m, classe) {
  return '<button type="button" class="seg' + (allume ? " on" + (classe ? " " + classe : "") : "") + '"' + act("ctlset", sid, i, f, m) + ">" + texte + "</button>";
}
/* Champ de saisie lié à un chemin de state */
function champ(chemin, valeur, exemple, nombre, type) {
  return '<input type="' + (type || "text") + '"' + (nombre ? ' inputmode="decimal"' : "") + ' enterkeyhint="next" data-p="' + chemin
    + '" value="' + html(valeur) + '" placeholder="' + exemple + '">';
}
/* Boutons Conforme OUI / NON */
function conforme(ok, sid, i, f) {
  return '<div class="ctl-ok"><span>Conforme ?</span>'
    + bouton("OUI", ok === "OUI", sid, i, f, "OUI") + bouton("NON", ok === "NON", sid, i, f, "NON", "no") + "</div>";
}
function etape(n, titre, aide, contenu) {
  return '<div class="ctl-etape"><div class="ctl-titre"><span class="ctl-num">' + n + "</span><b>" + titre + "</b></div>"
    + (aide ? '<div class="hint">' + aide + "</div>" : "") + contenu + "</div>";
}

/* Résultats calculés d'un point de débit (mis à jour pendant la frappe, voir plus bas).
   vm / qm : valeur à afficher dans le champ « vitesse » / « débit » du jour quand
   c'est l'AUTRE champ qui a été saisi (vide si incalculable). */
function calculs(p) {
  var vr = ctrlVRef(p), vm = ctrlVMes(p), qm = ctrlQMes(p), e = ctrlEcart(p);
  return {
    vr: vr == null ? "—" : nf(vr) + " m/s",
    vm: vm == null ? "" : nf(vm),
    qm: qm == null ? "" : nf0(qm),
    ecart: e == null ? "" : ctrlEcartTexte(p),
    loin: e != null && Math.abs(e) > 20   // simple repère visuel, la conformité reste votre choix
  };
}


/* ==========================================================================
   LA CARTE COMPLÈTE
   ========================================================================== */
function ctrlEd(sid, i, b) {
  var P = "secs." + sid + ".blocks." + i + ".";   // début du chemin des champs de ce bloc
  var h = '<div class="card ctl">';

  /* 1. Type de locaux */
  h += etape(1, "Type de locaux", "",
    '<div class="ctl-boutons">' + CTRL_LOCAUX.map(function (x) {
      return bouton(x[1], b.locaux === x[0], sid, i, "locaux", x[0]);
    }).join("") + "</div>");

  /* 2. Rapport de référence */
  h += etape(2, "Rapport de mesure initial de référence", "Le rapport (Dossier de Valeurs de Référence) dont viennent les valeurs de référence.",
    '<div class="ctl-2col"><label>N° du rapport' + champ(P + "refNo", b.refNo, "ex. R-2024-015") + "</label>"
    + "<label>Date" + champ(P + "refDate", b.refDate, "", false, "date") + "</label></div>");

  /* 3. Débits */
  var pts = b.points.map(function (p, j) {
    var q = P + "points." + j + ".", c = calculs(p);
    return '<div class="ctl-point">'
      + '<div class="ctl-entete">' + champ(q + "n", p.n, "Point de mesure (ex. Captage machine 3)")
      + '<button class="del"' + act("ctldel", sid, i, "points", null, j) + ' title="Retirer ce point">✕</button></div>'
      + '<div class="ctl-grille">'
      +   '<span class="ctl-lib">Référence</span>'
      +   "<label>Ø gaine <small>mm</small>" + champ(q + "d", p.d, "Ø", true) + "</label>"
      +   "<label>Débit Q réf. <small>m³/h</small>" + champ(q + "qr", p.qr, "Q", true) + "</label>"
      +   '<div class="ctl-calc"><small>Vitesse réf. calculée</small><b data-ctl-calc="' + sid + "|" + i + "|" + j + '|vr">' + c.vr + "</b></div>"
      +   '<span class="ctl-lib">Mesure du jour</span>'
      +   "<label>Vitesse V <small>m/s</small>" + champ(q + "v", p.src === "q" ? c.vm : p.v, "V", true) + "</label>"
      +   "<label>ou débit Q <small>m³/h</small>" + champ(q + "q", p.src === "q" ? p.q : c.qm, "Q", true) + "</label>"
      +   '<div class="ctl-calc"><small>Écart / réf.</small><b class="' + (c.loin ? "loin" : "") + '" data-ctl-calc="' + sid + "|" + i + "|" + j + '|ecart">' + (c.ecart || "—") + "</b></div>"
      + "</div>"
      + conforme(p.ok, sid, i, "points." + j + ".ok")
      + "</div>";
  }).join("");
  h += etape(3, "Débits",
    "Référence : saisissez le <b>Ø</b> et le <b>débit</b>, la vitesse se calcule. Mesure du jour : saisissez <b>la vitesse OU le débit</b>, l'autre se calcule tout seul (même Ø).",
    pts + '<button class="sec"' + act("ctladd", sid, i, "points") + ">+ Ajouter un point de mesure</button>");

  /* 4. Autres paramètres */
  var autres = b.autres.map(function (a, j) {
    var q = P + "autres." + j + ".";
    return '<div class="ctl-point">'
      + '<div class="ctl-entete">' + champ(q + "l", a.l, "Paramètre (ex. Intensité moteur)")
      + '<button class="del"' + act("ctldel", sid, i, "autres", null, j) + ' title="Retirer ce paramètre">✕</button></div>'
      + '<div class="ctl-grille ctl-3">'
      +   "<label>Référence" + champ(q + "r", a.r, "réf.", true) + "</label>"
      +   "<label>Mesuré" + champ(q + "m", a.m, "mesuré", true) + "</label>"
      +   "<label>Unité" + champ(q + "u", a.u, "A, Pa…") + "</label>"
      + "</div>"
      + conforme(a.ok, sid, i, "autres." + j + ".ok")
      + "</div>";
  }).join("");
  h += etape(4, "Autres paramètres", "", autres + '<button class="sec"' + act("ctladd", sid, i, "autres") + ">+ Ajouter un paramètre</button>");

  /* 5. Examens */
  var examens = b.examens.map(function (x, j) {
    var f = "examens." + j + ".s";
    return '<div class="ctl-point ctl-examen"><b>' + html(x.l) + "</b>"
      + '<div class="ctl-boutons">' + bouton("OK", x.s === "OK", sid, i, f, "OK")
      + bouton("À reprendre", x.s === "KO", sid, i, f, "KO", "no") + bouton("N/A", x.s === "NA", sid, i, f, "NA", "na") + "</div>"
      + champ(P + "examens." + j + ".o", x.o, "Observation (facultatif)")
      + "</div>";
  }).join("");
  h += etape(5, "Examens", "", examens);

  /* 6. Bilan */
  h += etape(6, "Bilan du contrôle", "",
    '<div class="ctl-boutons ctl-bilan">'
    + bouton("✔ SUIT les exigences", b.bilan === "OUI", sid, i, "bilan", "OUI")
    + bouton("✖ NE SUIT PAS les exigences", b.bilan === "NON", sid, i, "bilan", "NON", "no") + "</div>");

  return h + "</div>";
}


/* ==========================================================================
   ACTIONS DES BOUTONS
   Le gestionnaire principal (formulaire.js) ne connaît pas ces actions : il
   les ignore, et ce gestionnaire-ci s'en occupe.
   ========================================================================== */

/* Lit / écrit une valeur dans le bloc à partir d'un chemin comme "points.0.ok" */
function lire(objet, chemin) {
  return chemin.split(".").reduce(function (o, k) { return o[k]; }, objet);
}
function ecrire(objet, chemin, valeur) {
  var k = chemin.split("."), dernier = k.pop();
  lire(objet, k.join(".") || "")[dernier] = valeur;
}

document.addEventListener("click", function (e) {
  var btn = e.target.closest('[data-act^="ctl"]');
  if (!btn) return;
  var d = btn.dataset, b = state.secs[d.k].blocks[+d.i];

  if (d.act === "ctlset") {   // bouton à bascule
    var chemin = d.f, avant = chemin.indexOf(".") > -1 ? lire(b, chemin) : b[chemin];
    var apres = avant === d.m ? "" : d.m;
    if (chemin.indexOf(".") > -1) ecrire(b, chemin, apres); else b[chemin] = apres;
  } else if (d.act === "ctladd") {
    if (d.f === "points") b.points.push(ctrlPoint(""));
    else b.autres.push({ l: "", u: "", r: "", m: "", ok: "" });
  } else if (d.act === "ctldel") {
    var L = b[d.f], el = L[+d.j];
    var nom = el.n || el.l || "cette ligne";
    if (!confirm("Retirer « " + nom + " » ?")) return;
    L.splice(+d.j, 1);
  } else return;

  renderEditor();
  schedulePreview(30);
});

/* Pendant la frappe : les valeurs calculées se mettent à jour sans redessiner
   la carte (sinon le curseur quitterait le champ). */
document.addEventListener("input", function (e) {
  var p = e.target.getAttribute("data-p") || "";
  var m = /^secs\.(\w+)\.blocks\.(\d+)\.points\.(\d+)\./.exec(p);
  if (!m) return;
  var point = state.secs[m[1]].blocks[+m[2]].points[+m[3]];
  var champ = p.slice(m[0].length);                    // "d", "qr", "v" ou "q"
  if (champ === "v" || champ === "q") point.src = champ;   // le champ tapé devient la source
  var c = calculs(point);
  var cle = m[1] + "|" + m[2] + "|" + m[3] + "|";
  /* On remplit l'AUTRE champ du jour (vitesse ou débit) avec la valeur calculée */
  var autre = point.src === "q" ? "v" : "q";
  var cible = document.querySelector('[data-p="' + m[0] + autre + '"]');
  if (cible && cible !== e.target) cible.value = autre === "v" ? c.vm : c.qm;
  var maj = function (nom, texte) {
    var el = document.querySelector('[data-ctl-calc="' + cle + nom + '"]');
    if (el) el.textContent = texte;
    return el;
  };
  maj("vr", c.vr);
  var ec = maj("ecart", c.ecart || "—");
  if (ec) ec.classList.toggle("loin", c.loin);
});

window.ctrlEd = ctrlEd;
})();
