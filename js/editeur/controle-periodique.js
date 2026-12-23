/* ==========================================================================
   CONTRÔLE PÉRIODIQUE ANNUEL — ÉCRAN DE SAISIE
   --------------------------------------------------------------------------
   Dessine la carte du bloc « ctrl » (données et calculs dans
   js/donnees/rapport-intervention.js, section 4 bis) en 9 étapes :
     1. Type de locaux    2. Rapport de référence   3. Débits
     4. Intensités        5. Variateur              6. Mesure de bruit
     7. Autres paramètres 8. Examens                9. Bilan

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
/* Champ chiffré avec son unité DANS le champ (grand, lisible au doigt).
   ref = champ de la colonne « Référence » (fond violet pâle) ;
   cleU = chemin de l'unité modifiable, pour la mettre à jour pendant la frappe. */
function champU(chemin, valeur, exemple, unite, ref, cleU) {
  return '<span class="ctl-saisie' + (ref ? " ref" : "") + '">' + champ(chemin, valeur, exemple, true)
    + '<span class="ctl-u"' + (cleU ? ' data-ctl-u="' + cleU + '"' : "") + ">" + html(unite || "") + "</span></span>";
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
   Seules la vitesse de RÉFÉRENCE et l'écart sont calculés : les mesures du jour sont tapées. */
function calculs(p) {
  var vr = ctrlVRef(p), e = ctrlEcart(p);
  return {
    vr: vr == null ? "—" : nf(vr) + " m/s",
    ecart: e == null ? "" : ctrlEcartTexte(p),
    loin: e != null && Math.abs(e) > 20   // simple repère visuel, la conformité reste votre choix
  };
}

/* Une ligne « paramètre » : libellé, référence, mesuré, unité, conforme.
   fixe = libellé non modifiable et pas de ✕ (triphasé, variateur). */
function ligneParam(P, sid, i, f, a, j, fixe, colRef, colMes) {
  var sansMes = colMes === null;   // variateur : consigne seulement
  var q = P + f + "." + j + ".";
  return '<div class="ctl-point">'
    + (fixe ? '<div class="ctl-entete"><b>' + html(a.l) + "</b></div>"
            : '<div class="ctl-entete">' + champ(q + "l", a.l, "Paramètre (ex. Pression statique)")
              + '<button class="del"' + act("ctldel", sid, i, f, null, j) + ' title="Retirer ce paramètre">✕</button></div>')
    + '<div class="ctl-grille ctl-3">'
    +   '<label class="ctl-l-ref">' + (colRef || "Référence") + champU(q + "r", a.r, "réf.", a.u, true, q + "u") + "</label>"
    +   (sansMes ? "" : '<label class="ctl-l-mes">' + (colMes || "Mesuré") + champU(q + "m", a.m, "mesuré", a.u, false, q + "u") + "</label>")
    +   (fixe ? "<span></span>" : "<label>Unité" + champ(q + "u", a.u, "A, Pa…") + "</label>")
    +   (sansMes ? "<span></span>" : "")
    + "</div>"
    + conforme(a.ok, sid, i, f + "." + j + ".ok")
    + "</div>";
}


/* ==========================================================================
   LA CARTE COMPLÈTE
   ========================================================================== */
function ctrlEd(sid, i, b) {
  ctrlMigrer(b);                                  // anciens brouillons : triphasé + variateur
  var P = "secs." + sid + ".blocks." + i + ".";   // début du chemin des champs de ce bloc
  var h = '<div class="card ctl">';

  /* 1. Type de locaux */
  h += etape(1, "Type de locaux", "",
    '<div class="ctl-boutons">' + CTRL_LOCAUX.map(function (x) {
      return bouton(x[1], b.locaux === x[0], sid, i, "locaux", x[0]);
    }).join("") + "</div>");

  /* 2. Rapport de référence (+ import du Word du rapport de mise en service) */
  h += etape(2, "Rapport de mise en service de référence",
    "Le rapport de mise en service (Dossier de Valeurs de Référence) dont viennent les valeurs de référence. "
    + "<b>Importez son Word</b> (exporté par l'appli) : n°, date, type de locaux, débits, intensités, variateur et bruit se remplissent tout seuls.",
    '<div class="ctl-2col"><label>N° du rapport' + champ(P + "refNo", b.refNo, "ex. R-2024-015") + "</label>"
    + "<label>Date" + champ(P + "refDate", b.refDate, "", false, "date") + "</label></div>"
    + '<label class="exp ctl-import">📄 Importer le Word du rapport de mise en service'
    + '<input type="file" accept=".docx" data-ctl-import="' + sid + "|" + i + '"></label>');

  /* Bouton « Retirer cette catégorie » : la catégorie n'est plus imprimée (ses valeurs sont gardées) */
  var retirer = function (f, texte) {
    return '<div class="ctl-boutons">' + bouton(b[f] ? "Catégorie retirée du rapport (toucher pour la remettre)" : texte, !!b[f], sid, i, f, "1", "na") + "</div>";
  };

  /* 3. Débits */
  var pts = b.points.map(function (p, j) {
    var q = P + "points." + j + ".", c = calculs(p), cle = sid + "|" + i + "|" + j;
    return '<div class="ctl-point">'
      + '<div class="ctl-entete">' + champ(q + "n", p.n, "Point de mesure (ex. Captage machine 3)")
      + '<button class="del"' + act("ctldel", sid, i, "points", null, j) + ' title="Retirer ce point">✕</button></div>'
      + '<div class="ctl-grille">'
      +   '<span class="ctl-lib">Référence</span>'
      +   '<label class="ctl-l-ref">Ø gaine' + champU(q + "d", p.d, "Ø", "mm", true) + "</label>"
      +   '<label class="ctl-l-ref">Débit Q réf.' + champU(q + "qr", p.qr, "Q", "m³/h", true).replace('"ctl-saisie', '"ctl-saisie' + ((p.auto || []).indexOf("qr") > -1 ? " auto" : "")) + "</label>"
      +   '<label class="ctl-l-ref">Vitesse V réf.' + champU(q + "vr", p.vr, "V", "m/s", true).replace('"ctl-saisie', '"ctl-saisie' + ((p.auto || []).indexOf("vr") > -1 ? " auto" : "")) + "</label>"
      +   '<span class="ctl-lib">Mesure du jour</span>'
      +   '<label class="ctl-l-mes">Vitesse V mesurée' + champU(q + "v", p.v, "V", "m/s") + "</label>"
      +   '<label class="ctl-l-mes">Débit Q mesuré' + champU(q + "q", p.q, "Q", "m³/h") + "</label>"
      +   '<div class="ctl-calc"><small>Écart / réf.</small><b class="' + (c.loin ? "loin" : "") + '" data-ctl-calc="' + cle + '|ecart">' + (c.ecart || "—") + "</b></div>"
      + "</div>"
      + conforme(p.ok, sid, i, "points." + j + ".ok")
      + "</div>";
  }).join("");
  h += etape(3, "Débits",
    "« Retirer cette catégorie » pour l'enlever du rapport. Référence : <b>Ø</b> + <b>débit</b> ou <b>vitesse</b> du rapport de mise en service, l'autre se calcule. "
    + "Mesure du jour : tapez ce que <b>vous mesurez</b> (vitesse et/ou débit) ; l'écart se calcule.",
    retirer("sansDebits", "Retirer cette catégorie")
    + (b.sansDebits ? "" : pts + '<button class="sec"' + act("ctladd", sid, i, "points") + ">+ Ajouter un point de mesure</button>"));

  /* Lignes « Extraction – PH 1 » rangées sous un petit titre par ventilateur */
  var groupes = function (f, lignes, colRef, colMes) {
    var h2 = "", avant = null;
    lignes.forEach(function (a, j) {
      var m = /^(.+?) – /.exec(a.l || ""), g = m ? m[1] : "";
      if (g !== avant) { if (g) h2 += '<div class="ctl-groupe">' + html(g) + "</div>"; avant = g; }
      h2 += ligneParam(P, sid, i, f, a, j, false, colRef, colMes);
    });
    return h2 + '<button class="sec"' + act("ctladd", sid, i, f) + ">+ Ajouter une ligne</button>";
  };


  /* 4. Intensités sur phases */
  h += etape(4, "Intensités sur phases", "Tension et intensité des 3 phases, pour chaque ventilateur. ✕ pour retirer une ligne (ex. pas de soufflage), ou « Retirer cette catégorie » pour l'enlever du rapport.",
    retirer("sansElec", "Retirer cette catégorie") + (b.sansElec ? "" : groupes("elec", b.elec)));

  /* 5. Variateur de fréquence */
  h += etape(5, "Variateur", "Si le ventilateur n'a pas de variateur, touchez « Pas de variateur » : le tableau n'est pas imprimé.",
    '<div class="ctl-boutons">' + bouton("Pas de variateur", !!b.sansVario, sid, i, "sansVario", "1", "na") + "</div>"
    + (b.sansVario ? "" : groupes("vario", b.vario, "Consigne", null)));

  /* 6. Mesure de bruit (acoustique) */
  h += etape(6, "Mesure de bruit", "Touchez « Pas de mesure de bruit » pour la retirer du rapport.",
    '<div class="ctl-boutons">' + bouton("Pas de mesure de bruit", !!b.sansBruit, sid, i, "sansBruit", "1", "na") + "</div>"
    + (b.sansBruit ? "" : groupes("bruit", b.bruit)));

  /* 7. Autres paramètres */
  h += etape(7, "Autres paramètres", "Touchez « Retirer cette catégorie » pour l'enlever du rapport.",
    retirer("sansAutres", "Retirer cette catégorie") + (b.sansAutres ? "" : b.autres.map(function (a, j) { return ligneParam(P, sid, i, "autres", a, j, false); }).join("")
    + '<button class="sec"' + act("ctladd", sid, i, "autres") + ">+ Ajouter un paramètre</button>"));

  /* 8. Examens */
  var examens = b.examens.map(function (x, j) {
    var f = "examens." + j + ".s";
    return '<div class="ctl-point ctl-examen"><b>' + html(x.l) + "</b>"
      + '<div class="ctl-boutons">' + bouton("OK", x.s === "OK", sid, i, f, "OK")
      + bouton("À reprendre", x.s === "KO", sid, i, f, "KO", "no") + bouton("N/A", x.s === "NA", sid, i, f, "NA", "na") + "</div>"
      + champ(P + "examens." + j + ".o", x.o, "Observation (facultatif)")
      + "</div>";
  }).join("");
  h += etape(8, "Examens", "Touchez « Retirer cette catégorie » pour l'enlever du rapport.",
    retirer("sansExamens", "Retirer cette catégorie") + (b.sansExamens ? "" : examens));

  /* 9. Bilan */
  h += etape(9, "Bilan du contrôle", "",
    '<div class="ctl-boutons ctl-bilan">'
    + bouton("✔ SUIT les exigences", b.bilan === "OUI", sid, i, "bilan", "OUI")
    + (b.bilan === "NON" ? bouton("✖ NE SUIT PAS les exigences", true, sid, i, "bilan", "NON", "no") : "") + "</div>");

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
    if (/^sans/.test(chemin)) apres = !b[chemin];   // sansElec, sansVario, sansBruit, sansAutres : oui / non
    if (chemin.indexOf(".") > -1) ecrire(b, chemin, apres); else b[chemin] = apres;
  } else if (d.act === "ctladd") {
    if (d.f === "points") b.points.push(ctrlPoint(""));
    else b[d.f].push(ctrlLigne("", ""));   // elec, vario, bruit ou autres
  } else if (d.act === "ctldel") {
    var L = b[d.f], el = L[+d.j];
    var nom = el.n || el.l || "cette ligne";
    if (!confirm("Retirer « " + nom + " » ?")) return;
    L.splice(+d.j, 1);
  } else return;

  renderEditor();
  schedulePreview(30);
});

/* RÉFÉRENCE : vitesse V réf. ⇄ débit Q réf. avec le Ø de la gaine (gaine ronde).
   Taper l'un calcule l'autre. Les mesures du jour ne sont JAMAIS calculées.
   pt.auto garde le champ CALCULÉ : lui seul est recalculé ensuite ;
   une valeur tapée à la main n'est jamais écrasée. */
function texte(x, dec) { var f = Math.pow(10, dec); return String(Math.round(x * f) / f).replace(".", ","); }
function refAuto(pt, champ, chemin) {
  if (champ !== "vr" && champ !== "qr" && champ !== "d") return;
  pt.auto = (pt.auto || []).filter(function (x) { return x !== champ; });   // tapé à la main
  var s = section(pt.d);
  var calc = function (cible) {
    if (!(s > 0)) return "";
    var x = num(pt[cible === "qr" ? "vr" : "qr"]);
    if (!(x >= 0)) return "";
    return cible === "qr" ? texte(x * s * 3600, 0) : texte(x / 3600 / s, 2);
  };
  var ecrit = function (cible) {
    var val = calc(cible);
    pt[cible] = val;
    if (val === "") pt.auto = pt.auto.filter(function (x) { return x !== cible; });
    else if (pt.auto.indexOf(cible) < 0) pt.auto.push(cible);
    var el = document.querySelector('[data-p="' + chemin + cible + '"]');
    if (el && el !== document.activeElement) el.value = val;
    var boite = el && el.closest(".ctl-saisie");
    if (boite) boite.classList.toggle("auto", val !== "");
  };
  var vide = function (f) { return !String(pt[f] || "").trim(); };
  if (champ === "d") {
    ["qr", "vr"].forEach(function (f) { var autre = f === "qr" ? "vr" : "qr";
      if ((pt.auto.indexOf(f) > -1 || (vide(f) && !vide(autre))) && pt.auto.indexOf(autre) < 0) ecrit(f); });
  } else {
    var cible = champ === "vr" ? "qr" : "vr";
    if (pt.auto.indexOf(cible) > -1 || vide(cible)) ecrit(cible);
  }
}

/* Pendant la frappe : vitesse de référence et écart se mettent à jour sans
   redessiner la carte (sinon le curseur quitterait le champ). */
document.addEventListener("input", function (e) {
  var p = e.target.getAttribute("data-p") || "";
  /* Unité modifiée : elle se met à jour tout de suite dans les champs Référence / Mesuré */
  if (/\.u$/.test(p)) Array.prototype.forEach.call(document.querySelectorAll('[data-ctl-u="' + p + '"]'), function (el) { el.textContent = e.target.value; });
  var m = /^secs\.(\w+)\.blocks\.(\d+)\.points\.(\d+)\./.exec(p);
  if (!m) return;
  var pt = state.secs[m[1]].blocks[+m[2]].points[+m[3]];
  refAuto(pt, p.slice(p.lastIndexOf(".") + 1), p.slice(0, p.lastIndexOf(".") + 1));
  var c = calculs(pt);
  var cle = m[1] + "|" + m[2] + "|" + m[3] + "|";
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
