/* Import : rouvrir dans l'appli un .docx exporté par l'appli.
   Le rapport est lu dans les données invisibles ajoutées à l'export (customXml) :
   on retrouve donc exactement le rapport tel qu'il était au moment de l'export.
   (Les modifications faites ensuite à la main dans Word ne sont pas relues.) */
(function(){
"use strict";
function say(m){if(typeof toast==="function")toast(m);else alert(m);}
function mimeOf(ext){ext=ext.toLowerCase();return ext==="jpg"?"jpeg":(ext==="svg"?"svg+xml":ext);}

async function readReport(file){
  var zip=await JSZip.loadAsync(file),n,t,hit=null,names=Object.keys(zip.files).filter(function(x){return /^customXml\/[^\/]+\.xml$/i.test(x);});
  for(var i=0;i<names.length&&!hit;i++){n=names[i];t=await zip.file(n).async("string");if(t.indexOf("urn:aai-rapports:state")>-1)hit=t;}
  if(!hit)return {err:"none"};
  var dom=new DOMParser().parseFromString(hit,"application/xml");
  if(dom.getElementsByTagName("parsererror").length)return {err:"bad"};
  var txt=dom.documentElement.textContent;
  /* photos : on les relit dans le document (word/media) à partir de leur numéro */
  var media={};Object.keys(zip.files).forEach(function(x){var m=/^word\/media\/aai_img(\d+)\.(\w+)$/.exec(x);if(m)media[m[1]]={n:x,ext:m[2]};});
  var refs=(txt.match(/@@IM:\d+/g)||[]).filter(function(v,k,a){return a.indexOf(v)===k;});
  for(var r=0;r<refs.length;r++){
    var k=refs[r].slice(5),md=media[k],uri="";
    if(md)uri="data:image/"+mimeOf(md.ext)+";base64,"+await zip.file(md.n).async("base64");
    txt=txt.split('"'+refs[r]+'"').join(JSON.stringify(uri));
  }
  var o;try{o=JSON.parse(txt);}catch(e){return {err:"bad"};}
  if(!o||o.app!=="aai-rapports"||!o.state||(typeof okState==="function"&&!okState(o.state)))return {err:"bad"};
  return {o:o};
}

/* Aussi utilisée par js/editeur/import-initial.js (rapport initial → contrôle annuel) */
window.lireRapportWord=readReport;

async function importFile(file){
  if(!file)return;
  if(/\.aai(\.txt)?$/i.test(file.name)&&window.ouvrirTransfert){ouvrirTransfert(file);return;}   /* fichier de transfert : js/app/transfert.js */
  if(!/\.docx$/i.test(file.name)){say("Choisissez un fichier Word (.docx) exporté par l'appli.");return;}
  if(!window.JSZip){say("Bibliothèque JSZip absente : import impossible.");return;}
  var res;
  try{res=await readReport(file);}catch(e){say("Lecture impossible : fichier Word illisible.");return;}
  if(res.err==="none"){alert("Ce fichier Word ne contient pas les données de l'application.\n\nSeuls les rapports exportés depuis l'appli (version à jour) peuvent être rouverts. Pour les anciens fichiers, il faut refaire le rapport.");return;}
  if(res.err){alert("Les données de ce fichier sont abîmées : import impossible.");return;}
  if(typeof SAVE_V!=="undefined"&&res.o.v>SAVE_V){alert("Ce rapport a été créé avec une version plus récente de l'appli. Mettez l'appli à jour avant de l'importer.");return;}
  if(!confirm("Ouvrir « "+file.name+" » ?\n\nLe brouillon du rapport "+(res.o.state.mode==="interv"?"d'intervention":"de mesure")+" en cours sur cet appareil sera remplacé (pensez à l'exporter avant)."))return;
  if(typeof flushSave==="function")flushSave();
  Object.keys(state).forEach(function(k){delete state[k];});
  Object.assign(state,res.o.state);
  renderEditor();renderPreview();
  if(window.AAI&&AAI.imported)AAI.imported();   /* bascule sur la page du type importé */
  var E=document.getElementById("editor");if(E)E.scrollTop=0;
  say("Rapport rouvert depuis « "+file.name+" »");
}

var inp=document.getElementById("impf");
function pick(){if(inp){inp.value="";inp.click();}}
if(inp)inp.addEventListener("change",function(){var f=inp.files&&inp.files[0];importFile(f);});
document.addEventListener("click",function(e){if(e.target.closest("#bimp,#bimp2")){e.preventDefault();pick();}});

/* glisser-déposer d'un .docx sur la page (ordinateur) */
var depth=0;
function hasFiles(e){var t=e.dataTransfer&&e.dataTransfer.types;return !!t&&Array.prototype.indexOf.call(t,"Files")>-1;}
window.addEventListener("dragenter",function(e){if(!hasFiles(e))return;depth++;document.body.classList.add("dropping");});
window.addEventListener("dragleave",function(e){if(!hasFiles(e))return;depth=Math.max(0,depth-1);if(!depth)document.body.classList.remove("dropping");});
window.addEventListener("dragover",function(e){if(hasFiles(e))e.preventDefault();});
window.addEventListener("drop",function(e){if(!hasFiles(e))return;e.preventDefault();depth=0;document.body.classList.remove("dropping");importFile(e.dataTransfer.files[0]);});

/* bouton « Importer » aussi dans le bloc « Type de rapport » (affiché seulement sur téléphone) */
var _re=window.renderEditor;
if(typeof _re==="function"){
 window.renderEditor=function(){_re.apply(this,arguments);
  var E=document.getElementById("editor"),f=E&&E.querySelector(":scope > fieldset");
  if(f&&!f.querySelector("#bimp2"))f.insertAdjacentHTML("beforeend",'<div class="imp-m"><button class="sec" id="bimp2" type="button">📥 Importer un rapport Word…</button></div>');};
}
})();
