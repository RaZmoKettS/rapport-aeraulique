/* Transitions fluides de l'appli (voir css/transitions.css).
   Le formulaire est redessiné en entier à chaque clic (renderEditor) : on note donc
   le bouton touché AVANT le clic, puis on le retrouve dans le nouveau dessin pour
   l'animer (coche qui se dessine, rebond, nouvel élément qui apparaît).
   N'agit QUE sur l'apparence : aucun lien avec les données ni l'export Word. */
(function(){
"use strict";
function reduced(){return !!(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches);}
if(reduced())return;
var B=document.body,E=document.getElementById("editor");
var pending=null;   /* bouton touché, en attente du nouveau dessin */

/* Signature d'un bouton : ses attributs data-*, pour le retrouver après le redessin */
function sig(el){
  var s=el.tagName.toLowerCase(),a=el.attributes,i;
  for(i=0;i<a.length;i++)if(a[i].name.indexOf("data-")===0)s+='['+a[i].name+'="'+String(a[i].value).replace(/(["\\])/g,"\\$1")+'"]';
  return s;
}
function find(s){try{return E.querySelector(s);}catch(e){return null;}}

document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("button[data-act],button.seg");
  if(!b||!E||!E.contains(b))return;
  var act=b.getAttribute("data-act")||"";
  pending={s:sig(b),add:/add$/.test(act),t:Date.now()};
  b.classList.remove("fx-tap");void b.offsetWidth;b.classList.add("fx-tap");
  setTimeout(function(){if(pending&&Date.now()-pending.t>=900)pending=null;},950);
},true);

function play(el,cls,ms){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);setTimeout(function(){el.classList.remove(cls);},ms||700);}

/* Après chaque redessin du formulaire */
function afterRender(){
  var p=pending;pending=null;
  if(p){
    var b=find(p.s);
    if(b){
      if(b.classList.contains("seg")&&b.classList.contains("on"))play(b,"fx-pop",650);
      else play(b,"fx-tap",500);
      if(p.add)showNew(b);
    }
  }
  watchCards();
}
/* Nouvel élément : en général juste au-dessus du bouton « + Ajouter… » */
function showNew(btn){
  var n=btn.previousElementSibling,box=btn.parentElement;
  if(!n&&box)n=box.previousElementSibling;
  if(n&&n.children.length>1&&n.lastElementChild&&n.lastElementChild.className===n.children[n.children.length-2].className)n=n.lastElementChild;
  if(!n||n.tagName==="BUTTON")return;
  n.classList.add("fx-new");
  setTimeout(function(){n.classList.add("fx-done");},900);
  setTimeout(function(){n.classList.remove("fx-new","fx-done");},2200);
  var r=n.getBoundingClientRect();
  if(r.bottom>innerHeight||r.top<0)try{n.scrollIntoView({behavior:"smooth",block:"center"});}catch(e){}
}

/* Cartes du formulaire : apparition en fondu flou quand on les fait défiler */
var seen={},io=("IntersectionObserver" in window)?new IntersectionObserver(function(es){
  es.forEach(function(x){if(!x.isIntersecting)return;var c=x.target;io.unobserve(c);seen[c.getAttribute("data-fx")]=1;c.classList.add("fx-in");
    setTimeout(function(){c.classList.remove("fx-in");},900);});
},{rootMargin:"0px 0px -8% 0px"}):null;
function watchCards(){
  if(!io||!E)return;
  var cs=E.querySelectorAll(".card"),i,c,k,r,h=innerHeight;
  for(i=0;i<cs.length;i++){c=cs[i];k="c"+i;c.setAttribute("data-fx",k);
    if(seen[k])continue;
    r=c.getBoundingClientRect();
    if(r.top<h&&r.bottom>0){seen[k]=1;continue;}   /* déjà à l'écran : pas d'animation */
    io.observe(c);}
}
/* un clic peut redessiner plusieurs fois de suite : on attend que ça se calme */
var settle=null;
if(E)new MutationObserver(function(ms){
  for(var i=0;i<ms.length;i++)if(ms[i].target===E){clearTimeout(settle);settle=setTimeout(afterRender,40);return;}
}).observe(E,{childList:true});

/* Changement de page (accueil ⇄ rapport) : body[data-page] */
var lastPage=B.getAttribute("data-page");
function splitTitle(){
  var t=document.querySelector(".hm-t");if(!t||t.getAttribute("data-fx"))return;
  var w=t.textContent.split(/(\s+)/),h="",n=0;
  w.forEach(function(x){if(/^\s+$/.test(x)||!x){h+=x;return;}h+='<span class="fx-w" style="--fx-i:'+(n++)+'">'+x.replace(/[&<>]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c];})+"</span>";});
  t.innerHTML=h;t.setAttribute("data-fx","1");t.setAttribute("aria-label",t.textContent);
}
function onPage(){
  var p=B.getAttribute("data-page");if(p===lastPage)return;lastPage=p;
  B.classList.remove("fx-home","fx-app");void B.offsetWidth;
  if(p==="home"){splitTitle();B.classList.add("fx-home");setTimeout(function(){B.classList.remove("fx-home");},1600);}
  else{seen={};B.classList.add("fx-app");setTimeout(function(){B.classList.remove("fx-app");watchCards();},1300);}
}
new MutationObserver(onPage).observe(B,{attributes:true,attributeFilter:["data-page"]});
/* Au démarrage, l'accueil se dévoile quand l'écran du logo s'efface */
function homeIntro(){if(B.getAttribute("data-page")!=="home")return;splitTitle();B.classList.add("fx-home");setTimeout(function(){B.classList.remove("fx-home");},1600);}
var spl=document.getElementById("splash");
if(!spl)homeIntro();
else new MutationObserver(function(ms,o){if(!spl.parentNode||spl.classList.contains("out")){o.disconnect();homeIntro();}}).observe(spl,{attributes:true,attributeFilter:["class"]});

/* Formulaire ⇄ Aperçu : fondu enchaîné (navigateurs qui le permettent, dont Safari 18) */
if(typeof window.setTab==="function"&&document.startViewTransition){
  var orig=window.setTab;
  window.setTab=function(t){
    var now=B.getAttribute("data-tab"),want=t==="prev"?"prev":"form";
    if(now===want||B.getAttribute("data-page")!=="app"||innerWidth>=900){orig(t);return;}
    try{document.startViewTransition(function(){orig(t);});}catch(e){orig(t);}
  };
}

/* « ✓ Enregistré » : petit fondu quand le texte change */
var sv=document.getElementById("sv");
if(sv)new MutationObserver(function(){if(sv.textContent)play(sv,"fx-sv",950);}).observe(sv,{childList:true,characterData:true,subtree:true});
})();
