/* Outils de l'aperçu : échappement, dates, pagination des pages A4, cadre de page, champs */
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function fmtDate(d){if(!d)return "XX/XX/20XX";var p=d.split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:esc(d);}
function imgSize(c,mw,mh){var k=Math.min(mw/c.w,mh/c.h);return {w:Math.round(c.w*k),h:Math.round(c.h*k)};}
function blk(html,o){o=o||{};return {html:html,keep:!!o.keep,brk:!!o.brk,a:o.a};}
function row(tid,html){return {tid:tid,html:html};}
/* ph = "partie|bloc|n° photo" : la photo reçoit une poignée pour changer sa taille dans l'aperçu (photos-legendes.js) */
/* al = alignement de la photo : "left", "center" (défaut) ou "right" */
function imgBlk(c,mw,mh,ph,al){var z=imgSize(c,mw,mh);return blk('<div style="text-align:'+(al||"center")+';margin:10pt 0">'+imgHtml(c,z.w,z.h,ph)+"</div>");}
/* Une photo de l'aperçu (w × h px) ; avec ph, ses poignées : déplacer, pivoter, taille (photos-legendes.js) */
function imgHtml(c,w,h,ph){var im='<img src="'+c.data+'" style="width:'+w+'px;height:'+h+'px">';
 return ph?'<span class="rzw" data-ph="'+ph+'">'+im
  +'<span class="mv" title="Glissez pour déplacer la photo (gauche, centre, droite, avant / après)">✥</span>'
  +'<span class="rot" data-rot="-1" title="Pivoter à gauche">⟲</span><span class="rot r2" data-rot="1" title="Pivoter à droite">⟳</span>'
  +'<span class="rz" title="Glissez pour agrandir ou réduire la photo"></span></span>':im;}
/* Plusieurs photos sur la même ligne : L = [{c, w, h, ph}] */
var PHOTO_ECART=16;   // écart entre deux photos côte à côte (px)
function imgRowBlk(L,al){return blk('<div style="text-align:'+(al||"center")+';margin:10pt 0;white-space:nowrap">'+L.map(function(p){return imgHtml(p.c,p.w,p.h,p.ph);}).join('<span style="display:inline-block;width:'+PHOTO_ECART+'px"></span>')+"</div>");}
function tableHtml(tid,rows){return '<table class="mt" border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;table-layout:fixed">'+TB[tid].cols+TB[tid].head+rows+'</table>';}
function unitsToHtml(us){
  var o="",i=0;
  while(i<us.length){var u=us[i];
    if(u.tid){var j=i,rows="";while(j<us.length&&us[j].tid===u.tid){rows+=us[j].html;j++;}o+=tableHtml(u.tid,rows);i=j;}
    else{o+=u.a?u.html.replace(/^<(\w+)/,'<$1 data-sec="'+u.a+'" title="Modifier cette partie dans le formulaire"'):u.html;i++;}}   /* titre cliquable : js/editeur/navigation-parties.js */
  return o;
}
function hOf(html){var m=document.getElementById("measure");m.innerHTML='<div class="mb">'+html.replace(/src="data:image[^"]*"/g,'src=""')+'</div>';return m.firstChild.offsetHeight;}
function paginate(U){
  // heads : hauteur de l'en-tête de chaque tableau (à répéter en haut quand un tableau continue sur la page suivante)
  var heads={};
  Object.keys(TB).forEach(function(t){heads[t]=hOf(tableHtml(t,""));});
  // hs : hauteur de chaque unité (les lignes de tableau sont mesurées SANS leur en-tête)
  var hs=U.map(function(u){return u.tid?hOf(tableHtml(u.tid,u.html))-heads[u.tid]:hOf(u.html);});
  // pages = liste de pages (chacune = liste d'unités) ; used = hauteur déjà occupée sur la page courante
  var pages=[[]],used=0,cur=null;
  // on traite les unités UNE PAR UNE, dans l'ordre
  for(var i=0;i<U.length;i++){
    var u=U[i],st=u.tid&&cur!==u.tid,own=hs[i]+(st?heads[u.tid]:0),need=own,nonEmpty=pages[pages.length-1].length>0;
    // keep : on réserve aussi la place du bloc suivant (un titre ne reste pas seul en bas de page)
    if(u.keep&&U[i+1])need+=(U[i+1].tid?heads[U[i+1].tid]:0)+hs[i+1];
    // SAUT DE PAGE si : demandé (brk) OU si ça ne tient plus (used+need>CAP) -> nouvelle page, used remis à 0
    if(nonEmpty&&(u.brk||used+need>CAP)){pages.push([]);used=0;cur=null;st=!!u.tid;own=hs[i]+(st?heads[u.tid]:0);}
    // on place l'unité sur la page courante et on augmente la hauteur utilisée
    pages[pages.length-1].push(u);used+=own;cur=u.tid||null;
  }
  return pages;
}
function pageMap(pages){var m={};pages.forEach(function(p,k){p.forEach(function(u){if(u.a&&!m[u.a])m[u.a]=k+1;});});return m;}
function sheet(inner,k,N){
  return '<div class="sheet"><img class="logo" src="'+IMG_LOGO+'"><img class="tag" src="'+IMG_TAG+'">'
   +'<div class="hdate">Le '+fmtDate(state.info.date)+'</div>'+(k>0?'<div class="pgn">Page '+(k+1)+' / '+N+'</div>':'')+'<div class="body">'+inner+'</div><div class="band"></div><div class="tri"></div>'
   +'<div class="fc" style="left:146px;border-color:#159DD9">ZA Basses Echarrières,<br>716 Chemin des Embouffus<br>38440 Saint-Jean-de-Bournay</div>'
   +'<div class="fc" style="left:371px;border-color:#2b3a8c">Siret : 39845731700038<br>Code APE : 7112B<br>TVA : FR29398457317</div>'
   +'<div class="fc" style="left:576px;border-color:#159D4E">Tél. : +33(0)4 74 58 72 72<br>contact@aai.eu.com<br>Site Web : aai.eu.com</div></div>';
}
function fit(){var w=document.getElementById("preview").clientWidth-30;if(w<120)return;document.getElementById("pages").style.zoom=Math.min(1,w/794);}
function inp(path,val,type,ph){return '<input type="'+(type||"text")+'" data-p="'+path+'" value="'+esc(val)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+'>';}
