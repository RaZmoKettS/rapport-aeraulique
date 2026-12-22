/* Photos : chargement, légendes fléchées sur les images, glisser-déposer */
var ANN=null,DRAG=null,bakeT={};
function itemsCtl(key){var h="",bt=function(a,i,l,c){return '<button class="'+(c||"sec")+'" data-act="'+a+'" data-k="'+key+'" data-i="'+i+'">'+l+"</button>";};
 getItems(key).forEach(function(x,k){
  h+='<div class="card"><div class="row"><b>'+(x.src?"Page PDF · "+esc(x.src):"Photo / schéma "+(k+1))+"</b><span>"+bt("itemup",k,"↑")+" "+bt("itemdown",k,"↓")+" "+bt("itemdel",k,"✕","del")+"</span></div>";
  if(x.t==="text"){h+='<textarea data-p="'+ipath(key)+"."+k+'.v">'+esc(x.v)+"</textarea></div>";return;}
  var on=ANN===key+"#"+k,nt=x.img.notes||[];
  h+='<div class="annw'+(on?" on":"")+'" data-ak="'+key+'" data-ai="'+k+'"><img src="'+x.img.data+'" draggable="false">'
   +nt.map(function(n,m){return '<span class="mkh" data-ak="'+key+'" data-ai="'+k+'" data-an="'+m+'" style="left:'+n.x*100+"%;top:"+n.y*100+'%">'+(m+1)+"</span>"
    +'<span class="mkt" title="Glissez pour placer le texte où vous voulez" data-ak="'+key+'" data-ai="'+k+'" data-an="'+m+'" style="left:'+posTxt(n)[0]*100+"%;top:"+posTxt(n)[1]*100+'%">✥</span>';}).join("")+"</div>"
   +'<div class="row" style="justify-content:flex-start">'+bt("annon",k,on?"✔ Terminer":"🏷 Ajouter une légende",on?"exp":"sec")+"</div>"
   /* Taille de la photo dans le rapport (aperçu et Word) */
   +'<div class="row photo-taille" style="justify-content:flex-start;flex-wrap:wrap;gap:6px"><span class="hint">Taille dans le rapport (ou glissez le rond bleu au coin de la photo, à droite). Deux photos petites ou moyennes qui se suivent se placent côte à côte :</span>'+[[100,"Grande"],[75,"Moyenne"],[50,"Petite"],[33,"Très petite"]].map(function(z){return '<button class="seg'+((+x.sz||100)===z[0]?" on":"")+'" style="padding:6px 10px" data-act="itemsz" data-k="'+key+'" data-i="'+k+'" data-m="'+z[0]+'">'+z[1]+"</button>";}).join("")+"</div>"
   /* Place et orientation de la photo */
   +'<div class="row photo-taille" style="justify-content:flex-start;flex-wrap:wrap;gap:6px"><span class="hint">Place :</span>'+[["left","◧ Gauche"],["center","▣ Centre"],["right","◨ Droite"]].map(function(z){return '<button class="seg'+(photoAl(x)===z[0]?" on":"")+'" style="padding:6px 10px" data-act="itemal" data-k="'+key+'" data-i="'+k+'" data-m="'+z[0]+'">'+z[1]+"</button>";}).join("")
   +'<button class="seg'+(x.seule?" on":"")+'" style="padding:6px 10px" title="Par défaut, les photos assez petites se mettent côte à côte" data-act="itemseule" data-k="'+key+'" data-i="'+k+'">⇤ Seule sur sa ligne</button>'
   +'<span class="hint" style="margin-left:8px">Pivoter :</span><button class="sec" style="padding:6px 10px" data-act="itemrot" data-k="'+key+'" data-i="'+k+'" data-m="-1">⟲</button><button class="sec" style="padding:6px 10px" data-act="itemrot" data-k="'+key+'" data-i="'+k+'" data-m="1">⟳</button></div>'
   +(on?'<div class="hint" style="color:#b9590b">Touchez la photo là où la flèche doit pointer : le texte se place sur le côté. Glissez la poignée ✥ pour placer le texte où vous voulez, tout autour de la pointe (la flèche suit). Raccourcis : ◀ ▲ ▶ ▼ pour gauche, haut, droite, bas, ↻ pour tourner de 45°. Glissez le numéro orange pour déplacer la flèche.</div>':"")
   +nt.map(function(n,m){return '<div class="chk"><b>'+(m+1)+'</b><input type="text" data-ik="'+key+'" data-ii="'+k+'" data-in="'+m+'" value="'+esc(n.t)+'" placeholder="Texte de la légende">'+[[180,"◀","Texte à gauche"],[270,"▲","Texte en haut"],[0,"▶","Texte à droite"],[90,"▼","Texte en bas"],[-1,"↻","Tourner de 45°"]].map(function(z){return '<button class="'+(n.bx==null&&z[0]===angLeg(n)?"exp":"sec")+'" style="padding:4px 9px" title="'+z[2]+'" data-act="nang" data-k="'+key+'" data-i="'+k+'" data-m="'+m+'" data-a="'+z[0]+'">'+z[1]+"</button>";}).join("")+'<button class="del" data-act="ndel" data-k="'+key+'" data-i="'+k+'" data-m="'+m+'">✕</button></div>';}).join("")+"</div>";});
 return h+'<div class="row" style="justify-content:flex-start"><label class="fbtn">+ Photo / image <input type="file" accept="image/*" multiple data-img="items:'+key+'"></label><label class="fbtn cam">📷 Prendre une photo <input type="file" accept="image/*" capture="environment" data-img="items:'+key+'"></label><label class="fbtn">📄 Importer un PDF <input type="file" accept="application/pdf,.pdf" multiple data-pdf="'+key+'"></label></div>';}
/* Angle de la légende n (degrés, 0 à 315 par pas de 45) ; anciennes légendes : n.s = "r" (droite) ou "l" (gauche) */
/* Place de la poignée ✥ (fraction de la photo) : position choisie, sinon dernier dessin, sinon estimation */
function posTxt(n){if(n.bx!=null)return [n.bx,n.by];if(n.cx!=null)return [n.cx,n.cy];var a=angLeg(n)*Math.PI/180;return [Math.min(.97,Math.max(.03,n.x+Math.cos(a)*.18)),Math.min(.97,Math.max(.03,n.y+Math.sin(a)*.12))];}
function angLeg(n){if(n.a!=null)return n.a;var s=n.s||(n.x<0.5?"r":"l");return s==="r"?0:180;}
function bake(img,cb){var im=new Image();im.onload=function(){var c=document.createElement("canvas");c.width=img.w;c.height=img.h;var x=c.getContext("2d");x.drawImage(im,0,0,img.w,img.h);
  var fs=Math.max(16,Math.round(img.w/34));x.font="bold "+fs+"px Calibri,Arial,sans-serif";x.textBaseline="top";x.lineJoin="round";x.lineCap="round";
  (img.notes||[]).forEach(function(n){var t=String(n.t||"").trim(),tx=n.x*img.w,ty=n.y*img.h,ls=[],cur="",mw=img.w*0.3,pad=Math.round(fs*0.4),bw=0,bh=0,bx=0,by=0,sx,sy,hl=fs*1.1,lw=Math.max(3,fs/6),
    an=angLeg(n)*Math.PI/180,ca=Math.cos(an),sa=Math.sin(an);   /* direction du texte vu depuis la pointe : 0° droite, 90° bas, 180° gauche, 270° haut */
   if(t){t.split(/\s+/).forEach(function(w){var tt=cur?cur+" "+w:w;if(x.measureText(tt).width>mw&&cur){ls.push(cur);cur=w;}else cur=tt;});ls.push(cur);
    ls.forEach(function(l){bw=Math.max(bw,x.measureText(l).width);});bw+=pad*2;bh=ls.length*fs*1.2+pad*2;
    var g=Math.max(fs*3.4,img.w*0.08),cx=n.bx!=null?n.bx*img.w:tx+ca*(g+bw/2),cy=n.by!=null?n.by*img.h:ty+sa*(g+bh/2);   /* bx/by : texte glissé librement (poignée ✥) */
    bx=Math.min(Math.max(2,cx-bw/2),img.w-bw-2);by=Math.min(Math.max(2,cy-bh/2),img.h-bh-2);cx=bx+bw/2;cy=by+bh/2;
    /* départ de la flèche : bord du cadre, sur la ligne cadre → pointe */
    var dx=tx-cx,dy=ty-cy,f=Math.min(dx?(bw/2)/Math.abs(dx):1e9,dy?(bh/2)/Math.abs(dy):1e9,1);sx=cx+dx*f;sy=cy+dy*f;}
   else if(n.bx!=null){sx=n.bx*img.w;sy=n.by*img.h;}
   else{sx=tx+ca*fs*3;sy=ty+sa*fs*3;}
   n.cx=(t?bx+bw/2:sx)/img.w;n.cy=(t?by+bh/2:sy)/img.h;   /* centre du texte dessiné : place de la poignée ✥ dans le formulaire */
   var a=Math.atan2(ty-sy,tx-sx);
   [["#fff",lw+4],["#c0392b",lw]].forEach(function(q){x.strokeStyle=q[0];x.fillStyle=q[0];x.lineWidth=q[1];x.beginPath();x.moveTo(sx,sy);x.lineTo(tx,ty);x.stroke();
    x.beginPath();x.moveTo(tx,ty);x.lineTo(tx-hl*Math.cos(a-0.45),ty-hl*Math.sin(a-0.45));x.lineTo(tx-hl*Math.cos(a+0.45),ty-hl*Math.sin(a+0.45));x.closePath();x.fill();x.stroke();});
   if(t){x.fillStyle="rgba(255,255,255,.95)";x.fillRect(bx,by,bw,bh);x.lineWidth=Math.max(2,fs/10);x.strokeStyle="#c0392b";x.strokeRect(bx,by,bw,bh);x.fillStyle="#111";ls.forEach(function(l,i){x.fillText(l,bx+pad,by+pad+i*fs*1.2);});}});
  img.data=c.toDataURL("image/jpeg",0.88);cb();};im.src=img.o;}
function rebake(key,k){clearTimeout(bakeT[key+"#"+k]);bakeT[key+"#"+k]=setTimeout(function(){var it=getItems(key)[k];if(!it||!it.img)return;
 bake(it.img,function(){renderPreview();var e=document.querySelector('.annw[data-ak="'+key+'"][data-ai="'+k+'"] img');if(e)e.src=it.img.data;
  (it.img.notes||[]).forEach(function(n,m){var h=document.querySelector('.mkt[data-ak="'+key+'"][data-ai="'+k+'"][data-an="'+m+'"]'),q=posTxt(n);if(h){h.style.left=q[0]*100+"%";h.style.top=q[1]*100+"%";}});});},250);}
document.addEventListener("click",function(e){if(e.target.closest(".mkh,.mkt"))return;var w=e.target.closest(".annw.on");if(!w)return;
 var r=w.getBoundingClientRect(),key=w.getAttribute("data-ak"),k=+w.getAttribute("data-ai"),im=getItems(key)[k].img;
 if(!im.o)im.o=im.data;(im.notes=im.notes||[]).push({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,t:""});rebake(key,k);
 renderEditor();var f=document.querySelector('[data-ik="'+key+'"][data-ii="'+k+'"][data-in="'+(im.notes.length-1)+'"]');if(f)f.focus();});
document.addEventListener("pointerdown",function(e){var m=e.target.closest(".mkh,.mkt");if(!m)return;DRAG={m:m,w:m.parentNode,x:null,y:null};try{m.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();});
document.addEventListener("pointermove",function(e){if(!DRAG)return;var r=DRAG.w.getBoundingClientRect();
 DRAG.x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));DRAG.y=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));DRAG.m.style.left=DRAG.x*100+"%";DRAG.m.style.top=DRAG.y*100+"%";});
document.addEventListener("pointerup",function(){if(!DRAG)return;var d=DRAG,m=d.m,key=m.getAttribute("data-ak"),k=+m.getAttribute("data-ai");DRAG=null;if(d.x==null)return;
 var n=getItems(key)[k].img.notes[+m.getAttribute("data-an")];if(m.classList.contains("mkt")){n.bx=d.x;n.by=d.y;}else{n.x=d.x;n.y=d.y;}rebake(key,k);});
function setPath(path,val){var k=path.split("."),o=state;for(var i=0;i<k.length-1;i++)o=o[k[i]];o[k[k.length-1]]=val;}
function loadImg(file,cb){
  var fr=new FileReader();
  fr.onload=function(){var im=new Image();im.onerror=function(){alert("Image illisible. Essayez une photo au format JPEG ou PNG.");};im.onload=function(){
    var s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement("canvas"),x;
    c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
    cb({data:c.toDataURL("image/jpeg",0.85),w:c.width,h:c.height});};im.src=fr.result;};
  fr.readAsDataURL(file);
}

/* ---- Import d'un PDF (certificat d'étalonnage…) : chaque page devient une image pleine page du rapport ---- */
var PDFQ=null;
function pdfLib(ok,ko){
  if(window.pdfjsLib){ok(window.pdfjsLib);return;}
  if(!PDFQ){PDFQ=[];var s=document.createElement("script");s.src="js/vendor/pdf.min.js";
    s.onload=function(){var q=PDFQ;PDFQ=null;window.pdfjsLib.GlobalWorkerOptions.workerSrc="js/vendor/pdf.worker.min.js";q.forEach(function(f){f[0](window.pdfjsLib);});};
    s.onerror=function(){var q=PDFQ;PDFQ=null;q.forEach(function(f){f[1]();});};document.head.appendChild(s);}
  PDFQ.push([ok,ko]);}
function importPdf(file,key){
  var fail=function(){alert("PDF illisible : « "+file.name+" ».\nVérifiez qu'il n'est pas protégé par un mot de passe, ou importez une photo du certificat.");};
  var fr=new FileReader();fr.onerror=fail;
  fr.onload=function(){pdfLib(function(lib){
    lib.getDocument({data:new Uint8Array(fr.result)}).promise.then(function(doc){
      var n=doc.numPages,p=1,add=[];
      if(n>10&&!confirm("Ce PDF contient "+n+" pages. Toutes les ajouter au rapport ?"))return;
      (function next(){
        if(p>n){var L=getItems(key);add.forEach(function(it){L.push(it);});renderEditor();renderPreview();return;}
        doc.getPage(p).then(function(pg){
          var v1=pg.getViewport({scale:1}),s=Math.min(3,1800/Math.max(v1.width,v1.height)),v=pg.getViewport({scale:s}),
              c=document.createElement("canvas"),x;
          c.width=Math.round(v.width);c.height=Math.round(v.height);x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);
          return pg.render({canvasContext:x,viewport:v}).promise.then(function(){
            add.push({t:"img",full:1,src:file.name+(n>1?" ("+p+"/"+n+")":""),img:{data:c.toDataURL("image/jpeg",0.85),w:c.width,h:c.height}});p++;next();});
        }).catch(fail);
      })();
    }).catch(fail);
  },fail);};
  fr.readAsArrayBuffer(file);}

/* ---- Taille d'une photo réglée directement dans l'aperçu (page A4 à droite) ----
   Glisser la poignée du coin bas-droit : la photo grandit ou rétrécit en direct,
   puis sa taille (it.sz, en % de la pleine largeur) est gardée pour l'aperçu et le Word. */
var RZ=null;
function largeurPleine(it){return it.full?imgSize(it.img,590,760).w:imgSize(it.img,600,520).w;}
document.addEventListener("pointerdown",function(e){var h=e.target.closest&&e.target.closest("#pages .rz");if(!h)return;
 var w=h.parentNode,q=w.getAttribute("data-ph").split("|"),it=getItems(q[0]+"|"+q[1])[+q[2]],im=w.querySelector("img");if(!it||!im)return;
 var w0=parseFloat(im.style.width),h0=parseFloat(im.style.height),r=im.getBoundingClientRect();
 RZ={it:it,im:im,w0:w0,ratio:h0/w0,sc:r.width/w0||1,x0:e.clientX,y0:e.clientY,max:largeurPleine(it),w:w0};
 w.classList.add("on");try{h.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();e.stopPropagation();},true);
document.addEventListener("pointermove",function(e){if(!RZ)return;
 var dx=(e.clientX-RZ.x0)/RZ.sc,dy=(e.clientY-RZ.y0)/RZ.sc/RZ.ratio,d=Math.abs(dx)>Math.abs(dy)?dx:dy;
 RZ.w=Math.min(RZ.max,Math.max(RZ.max*0.2,RZ.w0+d));RZ.im.style.width=RZ.w+"px";RZ.im.style.height=RZ.w*RZ.ratio+"px";
 RZ.im.parentNode.setAttribute("data-pc",Math.round(RZ.w/RZ.max*100)+" %");});
document.addEventListener("pointerup",function(){if(!RZ)return;var z=RZ;RZ=null;z.im.parentNode.classList.remove("on");
 if(Math.abs(z.w-z.w0)<1)return;z.it.sz=Math.round(z.w/z.max*100);renderEditor();renderPreview();});

/* ---- Pivoter une photo d'un quart de tour (sens = 1 : horaire, -1 : antihoraire) ----
   On tourne vraiment l'image (aperçu ET Word identiques). Les légendes tournent avec elle :
   la pointe et le texte restent au même endroit de la photo, le texte reste droit et lisible. */
function pivoterPhoto(it,sens,cb){var img=it.img,src=img.o||img.data,im=new Image();
 im.onload=function(){var c=document.createElement("canvas"),x;c.width=im.height;c.height=im.width;x=c.getContext("2d");
  x.translate(c.width/2,c.height/2);x.rotate(sens*Math.PI/2);x.drawImage(im,-im.width/2,-im.height/2);
  var url=c.toDataURL("image/jpeg",0.9),t=img.w;img.w=img.h;img.h=t;
  var tourne=function(px,py){return sens>0?[1-py,px]:[py,1-px];};
  (img.notes||[]).forEach(function(n){var p=tourne(n.x,n.y);n.x=p[0];n.y=p[1];
   if(n.bx!=null){p=tourne(n.bx,n.by);n.bx=p[0];n.by=p[1];}
   if(n.cx!=null){p=tourne(n.cx,n.cy);n.cx=p[0];n.cy=p[1];}
   n.a=(angLeg(n)+(sens>0?90:270))%360;delete n.s;});
  if(img.o){img.o=url;bake(img,cb);}else{img.data=url;cb();}};
 im.src=src;}
function photoPivotee(){renderEditor();renderPreview();}

/* ---- Dans l'aperçu : ⟲ ⟳ pour pivoter, poignée ✥ pour déplacer ----
   Déplacer : vers la gauche / la droite = photo alignée à gauche, au centre ou à droite ;
   vers le haut / le bas = la photo passe avant / après l'élément voisin de la même partie.
   (Le Word ne sait pas placer une photo « n'importe où » dans le texte sans risque de chevauchement :
   ces positions sont celles qu'il reproduit exactement.) */
function photoDe(w){var q=w.getAttribute("data-ph").split("|");return {key:q[0]+"|"+q[1],n:+q[2],it:getItems(q[0]+"|"+q[1])[+q[2]]};}
document.addEventListener("click",function(e){var r=e.target.closest&&e.target.closest("#pages .rot");if(!r)return;
 e.preventDefault();e.stopPropagation();var p=photoDe(r.parentNode);if(p.it&&p.it.img)pivoterPhoto(p.it,+r.getAttribute("data-rot"),photoPivotee);},true);
var MV=null;
document.addEventListener("pointerdown",function(e){var h=e.target.closest&&e.target.closest("#pages .mv");if(!h)return;
 var w=h.parentNode,im=w.querySelector("img"),r=im.getBoundingClientRect(),box=w.parentNode.getBoundingClientRect();
 MV={w:w,p:photoDe(w),x0:e.clientX,y0:e.clientY,dx:0,dy:0,cx:r.left+r.width/2-box.left,bw:box.width,h:r.height,lw:r.width,voisins:w.parentNode.querySelectorAll(".rzw").length};
 w.classList.add("on");try{h.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();e.stopPropagation();},true);
document.addEventListener("pointermove",function(e){if(!MV)return;MV.dx=e.clientX-MV.x0;MV.dy=e.clientY-MV.y0;
 MV.w.style.transform="translate("+MV.dx+"px,"+MV.dy+"px)";
 var f=(MV.cx+MV.dx)/MV.bw;MV.w.setAttribute("data-pc",Math.abs(MV.dy)>Math.max(60,MV.h/2)?(MV.dy<0?"↑ Avant":"↓ Après"):(MV.voisins>1&&Math.abs(MV.dx)>MV.lw/2?(MV.dx<0?"⇠ Échanger":"Échanger ⇢"):(f<0.38?"◧ Gauche":(f>0.62?"◨ Droite":"▣ Centre"))));});
document.addEventListener("pointerup",function(){if(!MV)return;var m=MV;MV=null;m.w.classList.remove("on");m.w.style.transform="";
 var it=m.p.it,L=getItems(m.p.key),n=m.p.n;if(!it)return;
 if(Math.abs(m.dy)>Math.max(60,m.h/2)){var j=n+(m.dy<0?-1:1);if(j<0||j>=L.length)return;L[n]=L[j];L[j]=it;}
 else if(m.voisins>1&&Math.abs(m.dx)>m.lw/2){var j2=n+(m.dx<0?-1:1);if(j2<0||j2>=L.length)return;L[n]=L[j2];L[j2]=it;}   /* ligne de photos : passe à gauche / à droite de sa voisine */
 else if(Math.abs(m.dx)>20){var f=(m.cx+m.dx)/m.bw,al=f<0.38?"left":(f>0.62?"right":"center");
  Array.prototype.forEach.call(m.w.parentNode.querySelectorAll(".rzw"),function(x){var q=photoDe(x);if(q.it)q.it.al=al;});}
 else return;
 renderEditor();renderPreview();});
