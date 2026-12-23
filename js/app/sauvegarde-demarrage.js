/* Sauvegarde automatique (IndexedDB), onglets mobile, partage, écran de démarrage, PWA */
/* ---- Sauvegarde automatique (IndexedDB, repli localStorage), onglets, partage, PWA ---- */
var SAVE_V=2,SAVE_KEY="aai-rapport-state",SECOURS="-secours",DIRTY=false,SLOTS={mesure:null,interv:null},DB_NAME="aai-rapport",NOSAVE=false,READY=false,saveT=null,LAST=null,toastT=null;
var NEEDTAP=(/iPhone|iPod|iPad|Android/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&(navigator.maxTouchPoints||0)>1))&&!!(navigator.canShare&&navigator.share);
/* un brouillon par type de rapport : clés « aai-rapport-state-mesure » et « …-interv » */
function slotOf(m){return m==="interv"?"interv":"mesure";}
function slotKey(m){return SAVE_KEY+"-"+slotOf(m);}
function SV(t,err){var e=document.getElementById("sv");if(!e)return;e.textContent=t;e.className=err?"err":"";}
function toast(m){var e=document.getElementById("toast");e.textContent=m;e.className="on";clearTimeout(toastT);toastT=setTimeout(function(){e.className="";},3500);}
function idb(cb){try{var r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=function(){r.result.createObjectStore("kv");};r.onsuccess=function(){cb(r.result);};r.onerror=function(){cb(null);};r.onblocked=function(){cb(null);};}catch(e){cb(null);}}
function kvGet(key,cb){idb(function(db){
  if(!db){try{cb(localStorage.getItem(key));}catch(e){cb(null);}return;}
  try{var q=db.transaction("kv","readonly").objectStore("kv").get(key);q.onsuccess=function(){db.close();cb(q.result==null?null:q.result);};q.onerror=function(){db.close();cb(null);};}catch(e){cb(null);}});}
function kvSet(key,val,cb){idb(function(db){
  if(!db){try{localStorage.setItem(key,val);cb(true);}catch(e){cb(false);}return;}
  try{var tx=db.transaction("kv","readwrite");tx.objectStore("kv").put(val,key);tx.oncomplete=function(){db.close();cb(true);};tx.onerror=tx.onabort=function(){db.close();cb(false);};}catch(e){cb(false);}});}
function kvDel(key,cb){try{localStorage.removeItem(key);localStorage.removeItem(key+SECOURS);}catch(e){}idb(function(db){
  if(!db){cb();return;}
  try{var tx=db.transaction("kv","readwrite");tx.objectStore("kv").delete(key);tx.oncomplete=tx.onerror=tx.onabort=function(){db.close();cb();};}catch(e){db.close();cb();}});}
function doSave(){if(NOSAVE)return;var j,m=slotOf(state.mode);try{j=JSON.stringify({v:SAVE_V,t:Date.now(),state:state});}catch(e){SV("⚠ Non sauvegardé",1);return;}
  DIRTY=false;SLOTS[m]=j;SV("Sauvegarde…");kvSet(slotKey(m),j,function(ok){SV(ok?"✓ Enregistré":"⚠ Non sauvegardé (mémoire pleine ?)",!ok);});return j;}
/* Chaque touche tapée, case cochée ou liste changée dans le rapport est enregistrée sans attendre l'aperçu :
   DIRTY = « il y a quelque chose de pas encore enregistré ». */
function scheduleSave(){if(NOSAVE)return;DIRTY=true;SV("Modifié…");clearTimeout(saveT);saveT=setTimeout(function(){saveT=null;doSave();},400);}
/* Enregistrer tout de suite ce qui ne l'est pas encore (retour, changement d'appli, fermeture).
   En plus d'IndexedDB (qui écrit « plus tard »), on garde une copie de secours dans localStorage, écrite immédiatement :
   si la tablette ferme l'appli juste après (deux appuis sur « retour »), cette copie est relue au prochain démarrage. */
function flushSave(){if(saveT){clearTimeout(saveT);saveT=null;}if(!DIRTY||NOSAVE)return;var j=doSave();
  if(j){try{localStorage.setItem(slotKey(state.mode)+SECOURS,j);}catch(e){}}}
function editing(){return READY&&!NOSAVE&&document.body.getAttribute("data-page")==="app";}
["input","change"].forEach(function(t){document.addEventListener(t,function(e){
  if(editing()&&e.target&&e.target.closest&&e.target.closest("#editor"))scheduleSave();},true);});
/* chaque mise à jour de l'aperçu (donc chaque modification, boutons compris) déclenche aussi une sauvegarde différée */
var _renderPreview=renderPreview;renderPreview=function(){_renderPreview();if(READY)scheduleSave();};
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden")flushSave();});
window.addEventListener("pagehide",flushSave);
/* bouton « retour » de la tablette : on enregistre AVANT de quitter la page du rapport */
window.addEventListener("hashchange",flushSave,true);
window.addEventListener("popstate",flushSave,true);
function tDe(raw){try{var o=JSON.parse(raw);return o&&o.v===SAVE_V&&okState(o.state)?(+o.t||0):-1;}catch(e){return -1;}}
function plusRecent(b,a){var tb=tDe(b);return tb>=0&&tb>(a?tDe(a):-1);}
function okState(s){try{if(!s||typeof s!=="object"||!s.info||!s.secs||!s.on||!s.types||!(s.order instanceof Array))return false;
  for(var i=0;i<s.order.length;i++){var S=s.secs[s.order[i]];if(!S||!(S.blocks instanceof Array))return false;}return true;}catch(e){return false;}}
function applySaved(s){var k,i;for(k in s){if(!Object.prototype.hasOwnProperty.call(s,k))continue;
  if(k==="info"){for(i in s.info)state.info[i]=s.info[i];}else state[k]=s[k];}}
function newReport(){
  if(!confirm("Commencer un NOUVEAU rapport ?\n\nLe brouillon de ce type de rapport sera effacé de cet appareil.\nPensez à l'exporter en Word avant."))return;
  var k=slotKey(state.mode);NOSAVE=true;clearTimeout(saveT);saveT=null;kvDel(k,function(){location.reload();});}
function setTab(t){document.body.setAttribute("data-tab",t==="prev"?"prev":"form");fit();try{window.scrollTo(0,0);}catch(e){}}
async function saveBlob(blob,fn,fromTap){
  if(fromTap&&navigator.canShare&&navigator.share){
    try{var f=new File([blob],fn,{type:blob.type||"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
      if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:fn});return;}}
    catch(e){if(e&&e.name==="AbortError")return;}}
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},60000);}
function splash(){var s=document.getElementById("splash");if(!s)return;
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches){s.remove();return;}
  var spl=document.getElementById("splogo");spl.onerror=function(){spl.onerror=null;spl.src=IMG_LOGO;};spl.src="img/logo-aai.svg";var h="";
  for(var i=0;i<12;i++)h+='<i style="top:'+(10+i*7.4)+'%;width:'+(90+(i*53)%170)+'px;--d:'+(0.9+(i%4)*0.18)+'s;--t:'+(0.55+(i%6)*0.17)+'s"></i>';
  s.insertAdjacentHTML("beforeend",h);requestAnimationFrame(function(){s.classList.add("go");});
  var end=function(){if(!s.classList.contains("out")){document.body.classList.add("intro");setTimeout(function(){document.body.classList.remove("intro");},1800);}s.classList.add("out");setTimeout(function(){if(s.parentNode)s.remove();},600);};
  setTimeout(end,2600);s.addEventListener("click",end);}
function startApp(){
  splash();
  var hl=document.getElementById("hlogo");hl.onerror=function(){hl.onerror=null;hl.src=IMG_LOGO;};hl.src="img/logo-aai.svg";
  var done=false,pending=3,raws={leg:null,mesure:null,interv:null};
  function fin(timedOut){
    if(done)return;done=true;
    /* ancienne sauvegarde unique : on la range dans le brouillon de son type, puis on la supprime */
    if(raws.leg){try{var o=JSON.parse(raws.leg);
      if(o&&o.v===SAVE_V&&okState(o.state)){var k=slotOf(o.state.mode);
        if(!raws[k]){raws[k]=raws.leg;kvSet(slotKey(k),raws.leg,function(ok){if(ok)kvDel(SAVE_KEY,function(){});});}
        else kvDel(SAVE_KEY,function(){});}}catch(e){}}
    /* copie de secours (localStorage) plus récente que la sauvegarde normale : c'est elle qu'on garde */
    ["mesure","interv"].forEach(function(k){var b=null;try{b=localStorage.getItem(slotKey(k)+SECOURS);}catch(e){}if(!b)return;
      if(plusRecent(b,raws[k])){raws[k]=b;kvSet(slotKey(k),b,function(){});}
      else{try{localStorage.removeItem(slotKey(k)+SECOURS);}catch(e){}}});
    SLOTS.mesure=raws.mesure;SLOTS.interv=raws.interv;
    if(timedOut){NOSAVE=true;SV("⚠ Sauvegarde indisponible",1);}
    if(window.AAI)AAI.start();   /* accueil ou page du type demandé (#mesure / #intervention) */
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();}catch(e){}
  }
  function got(k,v){raws[k]=v;if(--pending===0)fin(false);}
  kvGet(SAVE_KEY,function(r){got("leg",r);});
  kvGet(slotKey("mesure"),function(r){got("mesure",r);});
  kvGet(slotKey("interv"),function(r){got("interv",r);});
  setTimeout(function(){fin(true);},4000);
  if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
    /* Mise à jour automatique : quand une nouvelle version (sw.js) prend la main pendant que l'appli est ouverte,
       on recharge la page. Sur l'accueil : tout de suite. Dans un rapport : on enregistre d'abord le brouillon. */
    var dejaControle=!!navigator.serviceWorker.controller,recharge=false;
    navigator.serviceWorker.addEventListener("controllerchange",function(){
      if(!dejaControle||recharge)return;      /* toute première installation : rien à recharger */
      recharge=true;
      if(typeof flushSave==="function")flushSave();
      toast("Nouvelle version de l'appli : rechargement…");
      setTimeout(function(){location.reload();},900);
    });
    window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(r){r.update();}).catch(function(){});});}
}
/* ---- Démarrage ---- */
startApp();

/* Largeur du formulaire réglable : on tire la barre entre le formulaire et l'aperçu (mémorisée sur cet appareil) */
(function(){var S=document.getElementById("split"),KEY="aai-edw",MIN=360;
 function maxW(){return Math.max(MIN,window.innerWidth-260);}
 function set(w){if(w==null){document.documentElement.style.removeProperty("--edw");}else{document.documentElement.style.setProperty("--edw",Math.round(Math.max(MIN,Math.min(maxW(),w)))+"px");}if(typeof fit==="function")fit();}
 try{var v=parseFloat(localStorage.getItem(KEY));if(v>0)set(v);}catch(e){}
 if(!S)return;var D=false;
 function save(){try{var w=document.getElementById("editor").getBoundingClientRect().width;localStorage.setItem(KEY,String(Math.round(w)));}catch(e){}}
 S.addEventListener("pointerdown",function(e){D=true;S.classList.add("on");try{S.setPointerCapture(e.pointerId);}catch(x){}document.body.style.userSelect="none";e.preventDefault();});
 S.addEventListener("pointermove",function(e){if(!D)return;set(e.clientX);});
 function end(){if(!D)return;D=false;S.classList.remove("on");document.body.style.userSelect="";save();}
 S.addEventListener("pointerup",end);S.addEventListener("pointercancel",end);
 S.addEventListener("dblclick",function(){set(null);try{localStorage.removeItem(KEY);}catch(e){}});
 window.addEventListener("resize",function(){var c=document.documentElement.style.getPropertyValue("--edw");if(c&&parseFloat(c)>maxW())set(maxW());});})();

/* Numéro de version affiché en bas de l'accueil (ex. « Version v31 ») : on le
   demande au service worker (sw.js) qui sert l'application en ce moment.
   Il peut répondre en retard (démarrage, mise à jour) : on redemande chaque
   seconde, et au bout de 4 s on lit le nom du cache en secours.
   Pratique pour vérifier qu'un appareil a bien reçu la dernière mise à jour. */
(function(){var sw=navigator.serviceWorker,essais=0,trouve=false;
 function afficher(v){var el=document.getElementById("version-appli");if(!el||!v)return;trouve=true;el.textContent="Version "+String(v).replace("aai-rapport-","");}
 function demander(){if(trouve)return;essais++;
  if(sw&&sw.controller)sw.controller.postMessage("version");
  if(essais>=4&&window.caches)caches.keys().then(function(k){if(trouve)return;   /* secours : le plus récent des caches de l'appli */
   var v=k.filter(function(n){return /^aai-rapport-v\d+$/.test(n);}).sort(function(a,b){return +b.split("-v")[1]-(+a.split("-v")[1]);})[0];afficher(v);}).catch(function(){});
  if(essais<8)setTimeout(demander,1000);}
 if(sw){sw.addEventListener("message",function(e){if(e.data&&e.data.version)afficher(e.data.version);});
  sw.addEventListener("controllerchange",function(){trouve=false;essais=0;demander();});}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",demander);else demander();})();
