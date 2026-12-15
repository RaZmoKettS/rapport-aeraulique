/* ==========================================================================
   HISTORIQUE DES RAPPORTS
   --------------------------------------------------------------------------
   Garde une copie des rapports terminés pour pouvoir les rouvrir plus tard
   (liste « 📚 Historique » sur la page d'accueil).

   QUAND un rapport est-il rangé dans l'historique ? Automatiquement :
   - à chaque « Exporter en Word » ;
   - quand on commence un « Nouveau rapport » (l'ancien n'est plus perdu) ;
   - quand on rouvre un ancien rapport alors qu'un brouillon est en cours.
   Un même rapport n'apparaît qu'UNE fois : il est mis à jour, pas recopié.
   Pour ça, chaque rapport reçoit un numéro unique : state.hid.

   OÙ est-ce rangé ? Sur l'appareil seulement, dans la base IndexedDB du
   navigateur (la même que pour les brouillons, voir sauvegarde-demarrage.js) :
   - "aai-hist-index"  : la liste légère (client, site, date…) pour l'affichage ;
   - "aai-hist-<id>"   : le rapport complet (avec ses photos), un par clé.
   Rien n'est envoyé sur Internet.
   ========================================================================== */
(function () {
"use strict";

var CLE_INDEX = "aai-hist-index";
function cleRapport(id) { return "aai-hist-" + id; }

var index = null;   // la liste en mémoire, une fois lue : [{id, mode, titre, client, site, affaire, date, t, taille}]
var filtre = "";    // texte tapé dans la recherche


/* --------------------------------------------------------------------------
   1. LIRE / ÉCRIRE LA LISTE
   (kvGet / kvSet / kvDel viennent de sauvegarde-demarrage.js)
   -------------------------------------------------------------------------- */
function lireIndex(cb) {
  if (index) { cb(index); return; }
  kvGet(CLE_INDEX, function (texte) {
    try { index = texte ? JSON.parse(texte) : []; } catch (e) { index = []; }
    cb(index);
  });
}
function ecrireIndex(cb) {
  kvSet(CLE_INDEX, JSON.stringify(index), function (ok) { if (cb) cb(ok); });
}


/* --------------------------------------------------------------------------
   2. RANGER UN RAPPORT DANS L'HISTORIQUE
   -------------------------------------------------------------------------- */

/* Vrai si le rapport contient quelque chose (sinon inutile de le garder) */
function aDuContenu(st) {
  var I = st.info || {};
  if (String(I.client || "").trim() || String(I.site || "").trim() || String(I.affaire || "").trim()) return true;
  return Object.keys(st.secs || {}).some(function (k) {
    var S = st.secs[k];
    return S.o != null && S.o !== S.titre + JSON.stringify(S.blocks);   // partie modifiée depuis sa création
  });
}

/* Range le rapport st (copie). cb(ok) est appelé à la fin.
   Si st n'a pas encore de numéro (hid), on lui en donne un. */
function archiver(st, cb) {
  cb = cb || function () {};
  if (!st || !aDuContenu(st)) { cb(false); return; }
  if (!st.hid) st.hid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  var texte;
  try { texte = JSON.stringify(st); } catch (e) { cb(false); return; }

  kvSet(cleRapport(st.hid), texte, function (ok) {
    if (!ok) { toast("⚠ Historique : mémoire pleine, rapport non archivé"); cb(false); return; }
    lireIndex(function () {
      var I = st.info || {};
      var fiche = {
        id: st.hid, mode: st.mode, titre: String(I.titre || "").split(/\r?\n/)[0],
        client: I.client || "", site: I.site || "", affaire: I.affaire || "",
        date: I.date || "", t: Date.now(), taille: texte.length
      };
      index = index.filter(function (f) { return f.id !== st.hid; });   // retire l'ancienne version
      index.unshift(fiche);                                              // le plus récent en premier
      ecrireIndex(function () { cb(true); });
    });
  });
}

/* Le brouillon d'un type (m = "mesure" ou "interv"), tel qu'enregistré sur l'appareil */
function brouillon(m) {
  try { var o = JSON.parse(SLOTS[m]); return o && o.state; } catch (e) { return null; }
}


/* --------------------------------------------------------------------------
   3. ROUVRIR ET SUPPRIMER
   -------------------------------------------------------------------------- */
function rouvrir(id) {
  var fiche = index.filter(function (f) { return f.id === id; })[0];
  if (!fiche) return;
  var m = slotOf(fiche.mode);

  kvGet(cleRapport(id), function (texte) {
    var st;
    try { st = JSON.parse(texte); } catch (e) { st = null; }
    if (!st || !okState(st)) { alert("Ce rapport est illisible ou a été effacé."); return; }

    /* Le brouillon en cours du même type est d'abord rangé dans l'historique : rien n'est perdu */
    var actuel = brouillon(m);
    var suite = function () {
      var j = JSON.stringify({ v: SAVE_V, t: Date.now(), state: st });
      SLOTS[m] = j;
      kvSet(slotKey(m), j, function () {
        location.hash = "#" + (m === "interv" ? "intervention" : "mesure");   // accueil.js ouvre la page du type
      });
    };
    if (actuel && actuel.hid !== id && aDuContenu(actuel)) archiver(actuel, suite);
    else suite();
  });
}

function supprimer(id) {
  var fiche = index.filter(function (f) { return f.id === id; })[0];
  if (!fiche) return;
  if (!confirm("Supprimer définitivement ce rapport de l'historique ?\n\n" + nomFiche(fiche)
    + "\n\nLe fichier Word déjà exporté n'est pas touché.")) return;
  index = index.filter(function (f) { return f.id !== id; });
  ecrireIndex(function () {
    kvDel(cleRapport(id), function () {});
    afficher();
  });
}


/* --------------------------------------------------------------------------
   4. AFFICHAGE SUR LA PAGE D'ACCUEIL
   -------------------------------------------------------------------------- */
function html(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}
function deux(n) { return ("0" + n).slice(-2); }
function dateFr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; }
function nomFiche(f) { return [f.client, f.site].filter(function (x) { return String(x).trim(); }).join(" · ") || "(sans client ni site)"; }
function poids(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round(n / 1024)) + " ko"; }

function afficher() {
  var zone = document.getElementById("hist");
  if (!zone) return;
  lireIndex(function () {
    var cherche = filtre.toLowerCase();
    var liste = index.filter(function (f) {
      return !cherche || [f.client, f.site, f.affaire, f.titre, dateFr(f.date)].join(" ").toLowerCase().indexOf(cherche) > -1;
    });
    var total = index.reduce(function (s, f) { return s + (f.taille || 0); }, 0);

    var h = '<div class="hs-tete"><h3>📚 Historique des rapports</h3>'
      + '<input type="search" id="hs-cherche" placeholder="Rechercher (client, site, n° d\'affaire, date)…" value="' + html(filtre) + '"></div>';

    if (!index.length) {
      h += '<p class="hs-vide">Aucun rapport archivé pour l\'instant. Un rapport est rangé ici automatiquement à chaque export Word ou quand vous commencez un nouveau rapport.</p>';
    } else if (!liste.length) {
      h += '<p class="hs-vide">Aucun rapport ne correspond à « ' + html(filtre) + ' ».</p>';
    } else {
      h += '<ul class="hs-liste">' + liste.map(function (f) {
        var d = new Date(f.t), iv = f.mode === "interv";
        return '<li class="' + (iv ? "hs-interv" : "hs-mesure") + '">'
          + '<span class="hs-type">' + (iv ? "🔧 Intervention" : "📏 Mise en service") + "</span>"
          + '<span class="hs-info"><b>' + html(nomFiche(f)) + "</b>"
          + "<small>" + (f.affaire ? "N° " + html(f.affaire) + " · " : "") + "rapport du " + (dateFr(f.date) || "—")
          + " · archivé le " + deux(d.getDate()) + "/" + deux(d.getMonth() + 1) + "/" + d.getFullYear() + " · " + poids(f.taille || 0) + "</small></span>"
          + '<button class="exp" type="button" data-hs-ouvrir="' + f.id + '">Ouvrir</button>'
          + '<button class="del" type="button" data-hs-suppr="' + f.id + '" title="Supprimer de l\'historique">🗑</button>'
          + "</li>";
      }).join("") + "</ul>";
      h += '<p class="hs-pied">' + index.length + " rapport(s) · " + poids(total)
        + " sur cet appareil. ⚠ L'historique n'est pas une sauvegarde : gardez toujours vos fichiers Word.</p>";
    }
    zone.innerHTML = h;
  });
}


/* --------------------------------------------------------------------------
   5. BRANCHEMENTS AVEC LE RESTE DE L'APPLI
   -------------------------------------------------------------------------- */

/* Export Word : on archive le rapport, puis l'export se fait normalement */
var exportOrigine = window.exportWord;
window.exportWord = function () {
  archiver(state, function (ok) { if (ok) { scheduleSave(); flushSave(); } });   // le brouillon garde son numéro hid
  return exportOrigine.apply(this, arguments);
};

/* « Nouveau rapport » (bouton en haut) : on archive avant d'effacer le brouillon */
window.newReport = function () {
  if (!confirm("Commencer un NOUVEAU rapport ?\n\nLe rapport actuel est rangé dans l'historique (page d'accueil), puis le brouillon est effacé.")) return;
  var k = slotKey(state.mode);
  NOSAVE = true; clearTimeout(saveT); saveT = null;
  archiver(state, function () { kvDel(k, function () { location.reload(); }); });
};

/* Bouton « Nouveau » d'une carte de l'accueil : archive le brouillon de ce type (appelé par accueil.js) */
window.histArchiverBrouillon = function (m, cb) {
  var st = brouillon(m);
  if (st) archiver(st, cb); else cb(false);
};

/* Clics et recherche dans la liste */
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-hs-ouvrir],[data-hs-suppr]");
  if (!b) return;
  if (b.hasAttribute("data-hs-ouvrir")) rouvrir(b.getAttribute("data-hs-ouvrir"));
  else supprimer(b.getAttribute("data-hs-suppr"));
});
document.addEventListener("input", function (e) {
  if (e.target.id !== "hs-cherche") return;
  filtre = e.target.value;
  var pos = e.target.selectionStart;
  afficher();
  setTimeout(function () {   // afficher() redessine : on remet le curseur dans la recherche
    var c = document.getElementById("hs-cherche");
    if (c) { c.focus(); try { c.setSelectionRange(pos, pos); } catch (x) {} }
  }, 0);
});

/* Chaque fois que l'accueil s'affiche (body data-page="home"), la liste est rafraîchie */
new MutationObserver(function () {
  if (document.body.getAttribute("data-page") === "home") afficher();
}).observe(document.body, { attributes: true, attributeFilter: ["data-page"] });
if (document.body.getAttribute("data-page") === "home") afficher();   // l'accueil est peut-être déjà affiché

})();
