/* Ambiance par type de rapport + navigation par sections.
   - couleur d'accent : bleu (mesure) / vert (intervention), via body[data-mode]
   - animation de transition différente selon le type choisi
   - barre de sections (accès rapide) avec progression de lecture
   N'agit QUE sur l'apparence : aucun lien avec l'export Word. */
(function(){
"use strict";
var MODES={
 mesure:{t:"Rapport de mise en service",s:"Mesures de référence"},
 interv:{t:"Rapport d'intervention",s:"Contrôle périodique annuel · Maintenance"}
};
var NS="http://www.w3.org/2000/svg";
function reduced(){return !!(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches);}
function modeNow(){return (typeof state!=="undefined"&&state.mode==="interv")?"interv":"mesure";}
function tag(){document.body.setAttribute("data-mode",modeNow());}

/* ---------- Illustrations (SVG générés) ---------- */
function pt(cx,cy,a,r){var t=a*Math.PI/180;return [(cx+r*Math.sin(t)).toFixed(1),(cy-r*Math.cos(t)).toFixed(1)];}
function gaugeSVG(){
 var cx=100,cy=112,r=72,i,a,p,q,ticks="";
 for(i=0;i<=8;i++){a=-120+i*30;p=pt(cx,cy,a,r-2);q=pt(cx,cy,a,r-(i%2?9:15));
  ticks+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="#fff" stroke-width="'+(i%2?2:3)+'" stroke-linecap="round" opacity=".9"/>';}
 var s=pt(cx,cy,-120,r),e=pt(cx,cy,120,r),tip=pt(cx,cy,0,r-20);
 return '<svg viewBox="0 0 200 170" class="mfx-svg" aria-hidden="true">'
  +'<path d="M'+s[0]+' '+s[1]+' A'+r+' '+r+' 0 1 1 '+e[0]+' '+e[1]+'" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="10" stroke-linecap="round"/>'
  +'<path class="g-arc" d="M'+s[0]+' '+s[1]+' A'+r+' '+r+' 0 1 1 '+e[0]+' '+e[1]+'" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" pathLength="100"/>'
  +ticks
  +'<g class="g-needle"><line x1="'+cx+'" y1="'+cy+'" x2="'+tip[0]+'" y2="'+tip[1]+'" stroke="#0d1219" stroke-width="5" stroke-linecap="round"/><circle cx="'+cx+'" cy="'+cy+'" r="9" fill="#0d1219"/><circle cx="'+cx+'" cy="'+cy+'" r="3.5" fill="#fff"/></g>'
  +'<g class="g-air" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="3"><path d="M18 150 q18 -9 36 0 t36 0"/><path d="M96 158 q18 -9 36 0 t36 0" opacity=".7"/></g>'
  +'</svg>';
}
function gearPath(cx,cy,r1,r2,n,hole){
 var d="",i,h=Math.PI/n,t,pts;
 for(i=0;i<n;i++){t=i*2*h;
  pts=[[t-h*.95,r1],[t-h*.5,r2],[t+h*.5,r2],[t+h*.95,r1]];
  pts.forEach(function(p,k){var x=(cx+p[1]*Math.sin(p[0])).toFixed(1),y=(cy-p[1]*Math.cos(p[0])).toFixed(1);d+=(i===0&&k===0?"M":"L")+x+" "+y+" ";});}
 d+="Z M"+(cx-hole)+" "+cy+" a"+hole+" "+hole+" 0 1 0 "+(2*hole)+" 0 a"+hole+" "+hole+" 0 1 0 "+(-2*hole)+" 0Z";
 return d;
}
function gearSVG(){
 return '<svg viewBox="0 0 200 170" class="mfx-svg" aria-hidden="true">'
  +'<g class="gr-big"><path d="'+gearPath(88,88,52,66,10,22)+'" fill="#fff" fill-rule="evenodd"/></g>'
  +'<g class="gr-small"><path d="'+gearPath(160,132,22,31,8,9)+'" fill="rgba(255,255,255,.7)" fill-rule="evenodd"/></g>'
  +'<path class="gr-tick" d="M72 90 l12 13 l25 -27" fill="none" stroke="#0d1219" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" pathLength="40"/>'
  +'</svg>';
}

/* ---------- Rideau de transition ---------- */
function buildFx(m){
 var d=document.createElement("div"),k=MODES[m],h="",i;
 d.id="modefx";d.className="mfx mfx-"+m;d.setAttribute("aria-hidden","true");
 h+='<div class="mfx-curtain"></div>';
 if(m==="mesure"){for(i=0;i<6;i++)h+='<i class="mfx-air" style="top:'+(14+i*13)+'%;width:'+(120+(i*47)%160)+'px;animation-delay:'+(0.08+(i%3)*0.09)+'s"></i>';}
 h+='<div class="mfx-card">'+(m==="mesure"?gaugeSVG():gearSVG())+'<b>'+k.t+'</b><small>'+k.s+'</small></div>';
 d.innerHTML=h;return d;
}
var fxT=null;
function flag(n){var b=document.body;b.classList.remove("fx-mesure","fx-interv","fx-cas");b.classList.add("fx-"+n);clearTimeout(fxT);fxT=setTimeout(function(){b.classList.remove("fx-mesure","fx-interv","fx-cas");},2200);}

var _sm=window.setMode,busy=false;
if(typeof _sm==="function"){
 window.setMode=function(m,force,cas){
  cas=cas||state.cas||"huile";
  if(m===state.mode&&(m!=="interv"||cas===state.cas))return;
  if(force||reduced())return _sm(m,force,cas);
  if(busy)return;
  if(!confirm("Changer de type ou de cas ?\n\nLes parties du rapport en cours seront remplacées (l'en-tête est conservé)."))return renderEditor();
  var change=m!==state.mode;
  if(!change){_sm(m,1,cas);flag("cas");return;}
  busy=true;
  var fx=buildFx(m);document.body.appendChild(fx);
  setTimeout(function(){          /* le rideau couvre l'écran : on change le contenu dessous */
   _sm(m,1,cas);flag(m);
   var E=document.getElementById("editor");if(E)E.scrollTop=0;
   var P=document.getElementById("preview");if(P)P.scrollTop=0;
  },440);
  setTimeout(function(){if(fx.parentNode)fx.remove();busy=false;},1700);
 };
}

/* ---------- Barre de sections + progression ---------- */
var J=document.createElement("nav");
J.id="jump";J.setAttribute("aria-label","Sections du formulaire");
J.innerHTML='<div class="jr"></div><i class="pb"></i>';
var JR=J.firstChild,PB=J.lastChild;

function fields(E){return Array.prototype.slice.call(E.querySelectorAll(":scope > fieldset"));}
function buildJump(){
 var E=document.getElementById("editor");if(!E)return;
 var fs=fields(E),i,l,b;
 JR.textContent="";
 for(i=1;i<fs.length;i++){
  l=fs[i].querySelector("legend");if(!l)continue;
  b=document.createElement("button");b.type="button";b.setAttribute("data-j",i);
  var tx=l.textContent.replace(/^\s*[\d.]+\s*[-–.]?\s*/,"").trim()||l.textContent.trim();
  if(tx===tx.toUpperCase()&&tx.length>3){tx=tx.toLowerCase();tx=tx.charAt(0).toUpperCase()+tx.slice(1);}
  b.textContent=tx;b.title=tx;
  JR.appendChild(b);
 }
 E.insertBefore(J,E.firstChild);
 J.style.display=JR.childNodes.length?"":"none";
 spy();
}
function spy(){
 var E=document.getElementById("editor");if(!E)return;
 var fs=fields(E),cur=-1,i,top=E.getBoundingClientRect().top+90,btns=JR.childNodes,on=null;
 for(i=1;i<fs.length;i++){if(fs[i].getBoundingClientRect().top<=top)cur=i;}
 for(i=0;i<btns.length;i++){
  var is=(+btns[i].getAttribute("data-j")===cur);
  if(is!==btns[i].classList.contains("on"))btns[i].classList.toggle("on",is);
  if(is)on=btns[i];
 }
 if(on&&JR.scrollWidth>JR.clientWidth){
  var want=on.offsetLeft-(JR.clientWidth-on.offsetWidth)/2;
  if(Math.abs(JR.scrollLeft-want)>8)JR.scrollTo({left:want,behavior:"smooth"});
 }
 var max=E.scrollHeight-E.clientHeight;
 PB.style.transform="scaleX("+(max>0?Math.min(1,Math.max(0,E.scrollTop/max)):0).toFixed(3)+")";
}
var spyT=0;
function onScroll(){if(spyT)return;spyT=requestAnimationFrame(function(){spyT=0;spy();});}
JR.addEventListener("click",function(e){
 var b=e.target.closest("button[data-j]");if(!b)return;
 var E=document.getElementById("editor"),f=fields(E)[+b.getAttribute("data-j")];if(!f)return;
 var y=f.getBoundingClientRect().top-E.getBoundingClientRect().top+E.scrollTop-62;
 E.scrollTo({top:Math.max(0,y),behavior:reduced()?"auto":"smooth"});
});

/* ---------- Accroche sur le rendu de l'éditeur ---------- */
var _re=window.renderEditor;
if(typeof _re==="function"){
 window.renderEditor=function(){_re.apply(this,arguments);tag();buildJump();};
}
var ED=document.getElementById("editor");
if(ED)ED.addEventListener("scroll",onScroll,{passive:true});
window.addEventListener("resize",onScroll);
tag();

/* ---------- Pour la page d'accueil : mêmes icônes et même rideau que le changement de type ---------- */
window.AAIFX={
 icon:function(m){return m==="interv"?gearSVG():gaugeSVG();},
 curtain:function(m,mid){
  if(reduced()||busy){mid();return;}
  busy=true;
  var fx=buildFx(m);document.body.appendChild(fx);
  setTimeout(function(){mid();flag(m);},440);
  setTimeout(function(){if(fx.parentNode)fx.remove();busy=false;},1700);
 }
};
})();
