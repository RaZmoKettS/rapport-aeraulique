/* Page d'accueil + une page par type de rapport.
   - #accueil (ou rien)  : choix du type
   - #mesure             : rapport de mesure (arrêté 1987)
   - #intervention       : rapport d'intervention (maintenance)
   Chaque type a son propre brouillon enregistré (voir sauvegarde-demarrage.js : SLOTS / slotKey).
   Le bouton « retour » du navigateur ramène à l'accueil. N'agit pas sur l'export Word. */
(function(){
"use strict";
var HASH={mesure:"mesure",interv:"intervention"};
var cur="home",quiet=null;

function modeFromHash(){var h=location.hash.replace(/^#/,"");return h==="mesure"?"mesure":(h==="intervention"?"interv":null);}
function two(n){return ("0"+n).slice(-2);}
function html(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function page(p){cur=p;document.body.setAttribute("data-page",p);}

/* ---------- Accueil ---------- */
function draftOf(m){
  var raw=SLOTS[m];if(!raw)return null;
  try{var o=JSON.parse(raw);if(o&&o.v===SAVE_V&&okState(o.state)&&slotOf(o.state.mode)===m)return o;}catch(e){}
  return null;
}
function refreshHome(){
  ["mesure","interv"].forEach(function(m){
    var ic=document.querySelector('[data-ic="'+m+'"]'),box=document.querySelector('[data-draft="'+m+'"]'),o=draftOf(m);
    if(ic&&!ic.firstChild&&window.AAIFX)ic.innerHTML=AAIFX.icon(m);
    if(!box)return;
    if(!o){box.innerHTML='<span class="hm-none">Aucun brouillon</span>';return;}
    var d=new Date(o.t),site=String((o.state.info&&o.state.info.site)||"").trim();
    box.innerHTML='<span class="hm-dr"><b>Brouillon en cours'+(site?" · "+html(site):"")+'</b><small>modifié le '+two(d.getDate())+"/"+two(d.getMonth()+1)+" à "+two(d.getHours())+":"+two(d.getMinutes())+'</small></span>'
      +'<button type="button" class="hm-new" data-new="'+m+'">Nouveau</button>';
  });
}
function showHome(){
  if(typeof flushSave==="function")flushSave();
  READY=false;page("home");SV("");
  refreshHome();
  var H=document.getElementById("home");if(H)H.scrollTop=0;
  try{window.scrollTo(0,0);}catch(e){}
}
function goHome(){
  if(location.hash==="#accueil"||!location.hash){showHome();return;}
  location.hash="#accueil";   /* hashchange -> route() */
}

/* ---------- Page d'un type ---------- */
function open(m){
  if(typeof flushSave==="function")flushSave();     /* enregistre l'autre type avant de changer */
  READY=false;
  var restored=false,when=0,o=draftOf(m);
  if(o){applySaved(o.state);restored=true;when=o.t;
    /* brouillon de mesure créé avant l'ajout de la partie « Instruments de mesure » : on la propose (décochée) */
    if(m==="mesure"&&!state.secs.instr&&state.order.indexOf("concl")>-1){mk1("instr",BASE.instr);state.on.instr=false;state.order.splice(state.order.indexOf("concl"),0,"instr");}
    /* brouillon d'intervention créé avant l'ajout du « Contrôle périodique annuel » : on le propose (décoché), juste après le tableau de mesures */
    if(m==="interv"&&!state.secs.i_ctrl&&state.cas&&state.order.indexOf("i_mes")>-1){mk1("i_ctrl",itvSecs(state.cas).i_ctrl);state.on.i_ctrl=false;state.order.splice(state.order.indexOf("i_mes")+1,0,"i_ctrl");}}
  else if(slotOf(state.mode)!==m)setMode(m,1);       /* nouveau brouillon (l'en-tête est repris) */
  if(HTM){clearTimeout(HTM);HTM=null;}
  HS=[];HI=-1;                                       /* annuler / rétablir repart de zéro */
  page("app");
  renderEditor();renderPreview();
  READY=true;
  setTab("form");
  var E=document.getElementById("editor");if(E)E.scrollTop=0;
  var P=document.getElementById("preview");if(P)P.scrollTop=0;
  if(typeof fit==="function")fit();
  if(restored){var d=new Date(when);SV("✓ Restauré");toast("Brouillon repris (dernière modification à "+two(d.getHours())+":"+two(d.getMinutes())+")");}
  else SV("");
}

/* ---------- Navigation ---------- */
function route(first){
  if(quiet!==null&&quiet===location.hash){quiet=null;return;}
  quiet=null;
  var m=modeFromHash();
  if(!m){showHome();return;}
  if(!first&&cur==="home"&&window.AAIFX)AAIFX.curtain(m,function(){open(m);});   /* rideau jauge / engrenages */
  else open(m);
}
window.addEventListener("hashchange",function(){route(false);});

document.addEventListener("click",function(e){
  var g=e.target.closest("[data-go]");
  if(g){location.hash="#"+HASH[g.getAttribute("data-go")];return;}
  var n=e.target.closest("[data-new]");
  if(n){
    var m=n.getAttribute("data-new");
    if(!confirm("Commencer un NOUVEAU rapport "+(m==="interv"?"d'intervention":"de mesure")+" ?\n\nLe brouillon en cours est rangé dans l'historique (en bas de l'accueil), puis effacé."))return;
    NOSAVE=true;
    /* le brouillon est d'abord rangé dans l'historique (js/app/historique.js), puis effacé */
    histArchiverBrouillon(m,function(){SLOTS[m]=null;kvDel(slotKey(m),function(){location.hash="#"+HASH[m];location.reload();});});
  }
});

/* Appelé par l'import Word : on se place sur la page du type du fichier importé */
function imported(){
  var m=slotOf(state.mode),h="#"+HASH[m];
  page("app");
  if(location.hash!==h){quiet=h;location.hash=h;}
  if(HTM){clearTimeout(HTM);HTM=null;}
  HS=[];HI=-1;
  READY=true;if(typeof scheduleSave==="function")scheduleSave();
  setTab("form");if(typeof fit==="function")fit();
}

window.goHome=goHome;
window.AAI={start:function(){route(true);},imported:imported,home:goHome};
})();
