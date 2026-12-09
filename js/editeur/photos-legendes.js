/* Photos : chargement, légendes fléchées sur les images, glisser-déposer */
var ANN=null,DRAG=null,bakeT={};
function itemsCtl(key){var h="",bt=function(a,i,l,c){return '<button class="'+(c||"sec")+'" data-act="'+a+'" data-k="'+key+'" data-i="'+i+'">'+l+"</button>";};
 getItems(key).forEach(function(x,k){
  h+='<div class="card"><div class="row"><b>Photo / schéma '+(k+1)+"</b><span>"+bt("itemup",k,"↑")+" "+bt("itemdown",k,"↓")+" "+bt("itemdel",k,"✕","del")+"</span></div>";
  if(x.t==="text"){h+='<textarea data-p="'+ipath(key)+"."+k+'.v">'+esc(x.v)+"</textarea></div>";return;}
  var on=ANN===key+"#"+k,nt=x.img.notes||[];
  h+='<div class="annw'+(on?" on":"")+'" data-ak="'+key+'" data-ai="'+k+'"><img src="'+x.img.data+'" draggable="false">'
   +nt.map(function(n,m){return '<span class="mkh" data-ak="'+key+'" data-ai="'+k+'" data-an="'+m+'" style="left:'+n.x*100+"%;top:"+n.y*100+'%">'+(m+1)+"</span>";}).join("")+"</div>"
   +'<div class="row" style="justify-content:flex-start">'+bt("annon",k,on?"✔ Terminer":"🏷 Ajouter une légende",on?"exp":"sec")+"</div>"
   +(on?'<div class="hint" style="color:#b9590b">Touchez la photo là où la flèche doit pointer : le texte se place sur le côté (bouton ⇄ pour changer de côté). Glissez le numéro orange pour déplacer la flèche.</div>':"")
   +nt.map(function(n,m){return '<div class="chk"><b>'+(m+1)+'</b><input type="text" data-ik="'+key+'" data-ii="'+k+'" data-in="'+m+'" value="'+esc(n.t)+'" placeholder="Texte de la légende"><button class="sec" data-act="nflip" data-k="'+key+'" data-i="'+k+'" data-m="'+m+'">⇄</button><button class="del" data-act="ndel" data-k="'+key+'" data-i="'+k+'" data-m="'+m+'">✕</button></div>';}).join("")+"</div>";});
 return h+'<div class="row" style="justify-content:flex-start"><label class="fbtn">+ Photo / image <input type="file" accept="image/*" multiple data-img="items:'+key+'"></label><label class="fbtn cam">📷 Prendre une photo <input type="file" accept="image/*" capture="environment" data-img="items:'+key+'"></label></div>';}
function bake(img,cb){var im=new Image();im.onload=function(){var c=document.createElement("canvas");c.width=img.w;c.height=img.h;var x=c.getContext("2d");x.drawImage(im,0,0,img.w,img.h);
  var fs=Math.max(16,Math.round(img.w/34));x.font="bold "+fs+"px Calibri,Arial,sans-serif";x.textBaseline="top";x.lineJoin="round";x.lineCap="round";
  (img.notes||[]).forEach(function(n){var t=String(n.t||"").trim(),tx=n.x*img.w,ty=n.y*img.h,ls=[],cur="",mw=img.w*0.3,pad=Math.round(fs*0.4),bw=0,bh=0,bx=0,by=0,sx,sy,hl=fs*1.1,lw=Math.max(3,fs/6),side=n.s||(n.x<0.5?"r":"l");
   if(t){t.split(/\s+/).forEach(function(w){var tt=cur?cur+" "+w:w;if(x.measureText(tt).width>mw&&cur){ls.push(cur);cur=w;}else cur=tt;});ls.push(cur);
    ls.forEach(function(l){bw=Math.max(bw,x.measureText(l).width);});bw+=pad*2;bh=ls.length*fs*1.2+pad*2;
    var g=Math.max(fs*3.4,img.w*0.08);bx=side==="r"?tx+g:tx-g-bw;bx=Math.min(Math.max(2,bx),img.w-bw-2);by=Math.min(Math.max(2,ty-bh/2),img.h-bh-2);
    sx=bx>tx?bx:bx+bw;sy=by+bh/2;}
   else{sx=tx+(side==="r"?1:-1)*fs*3;sy=ty;}
   var a=Math.atan2(ty-sy,tx-sx);
   [["#fff",lw+4],["#c0392b",lw]].forEach(function(q){x.strokeStyle=q[0];x.fillStyle=q[0];x.lineWidth=q[1];x.beginPath();x.moveTo(sx,sy);x.lineTo(tx,ty);x.stroke();
    x.beginPath();x.moveTo(tx,ty);x.lineTo(tx-hl*Math.cos(a-0.45),ty-hl*Math.sin(a-0.45));x.lineTo(tx-hl*Math.cos(a+0.45),ty-hl*Math.sin(a+0.45));x.closePath();x.fill();x.stroke();});
   if(t){x.fillStyle="rgba(255,255,255,.95)";x.fillRect(bx,by,bw,bh);x.lineWidth=Math.max(2,fs/10);x.strokeStyle="#c0392b";x.strokeRect(bx,by,bw,bh);x.fillStyle="#111";ls.forEach(function(l,i){x.fillText(l,bx+pad,by+pad+i*fs*1.2);});}});
  img.data=c.toDataURL("image/jpeg",0.88);cb();};im.src=img.o;}
function rebake(key,k){clearTimeout(bakeT[key+"#"+k]);bakeT[key+"#"+k]=setTimeout(function(){var it=getItems(key)[k];if(!it||!it.img)return;
 bake(it.img,function(){renderPreview();var e=document.querySelector('.annw[data-ak="'+key+'"][data-ai="'+k+'"] img');if(e)e.src=it.img.data;});},250);}
document.addEventListener("click",function(e){if(e.target.closest(".mkh"))return;var w=e.target.closest(".annw.on");if(!w)return;
 var r=w.getBoundingClientRect(),key=w.getAttribute("data-ak"),k=+w.getAttribute("data-ai"),im=getItems(key)[k].img;
 if(!im.o)im.o=im.data;(im.notes=im.notes||[]).push({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,t:""});rebake(key,k);
 renderEditor();var f=document.querySelector('[data-ik="'+key+'"][data-ii="'+k+'"][data-in="'+(im.notes.length-1)+'"]');if(f)f.focus();});
document.addEventListener("pointerdown",function(e){var m=e.target.closest(".mkh");if(!m)return;DRAG={m:m,w:m.parentNode,x:null,y:null};try{m.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();});
document.addEventListener("pointermove",function(e){if(!DRAG)return;var r=DRAG.w.getBoundingClientRect();
 DRAG.x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));DRAG.y=Math.min(1,Math.max(0,(e.clientY-r.top)/r.height));DRAG.m.style.left=DRAG.x*100+"%";DRAG.m.style.top=DRAG.y*100+"%";});
document.addEventListener("pointerup",function(){if(!DRAG)return;var d=DRAG,m=d.m,key=m.getAttribute("data-ak"),k=+m.getAttribute("data-ai");DRAG=null;if(d.x==null)return;
 var n=getItems(key)[k].img.notes[+m.getAttribute("data-an")];n.x=d.x;n.y=d.y;rebake(key,k);});
function setPath(path,val){var k=path.split("."),o=state;for(var i=0;i<k.length-1;i++)o=o[k[i]];o[k[k.length-1]]=val;}
function loadImg(file,cb){
  var fr=new FileReader();
  fr.onload=function(){var im=new Image();im.onerror=function(){alert("Image illisible. Essayez une photo au format JPEG ou PNG.");};im.onload=function(){
    var s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement("canvas"),x;
    c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
    cb({data:c.toDataURL("image/jpeg",0.85),w:c.width,h:c.height});};im.src=fr.result;};
  fr.readAsDataURL(file);
}
