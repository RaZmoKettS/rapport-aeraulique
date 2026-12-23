/* Formulaire (colonne de gauche) : cartes de saisie, clics, champs */
/* ---- Éditeur (colonne de gauche) ---- */
function sel(p,v,o){return '<select data-p="'+p+'">'+o.map(function(x){return '<option value="'+x[0]+'"'+(v===x[0]?" selected":"")+">"+x[1]+"</option>";}).join("")+"</select>";}
var TKS="\\[_{3,}\\]|\\{\\{[^}]*\\}\\}|[☐☒] ?(?:OUI|NON|OK)\\b",TKG=new RegExp(TKS,"g");
function getPath(path){var k=path.split("."),o=state;for(var i=0;i<k.length;i++)o=o[k[i]];return o;}
function st(x){return esc(x.replace(/\*\*/g,"")).replace(/\n/g,"<br>");}
function slots(path,s){s=String(s);var re=new RegExp(TKS,"g"),out="",last=0,n=0,m,t;
 while((m=re.exec(s))){t=m[0];out+=st(s.slice(last,m.index));
  if(t.charAt(0)==="["||t.charAt(0)==="{")out+='<input type="text" class="sl" data-sp="'+path+'" data-n="'+n+'" value="'+esc(t.charAt(0)==="{"?t.slice(2,-2):"")+'" placeholder="…">';
  else{var mot=t.replace(/^[☐☒] ?/,"");out+='<label class="scb" data-v="'+esc(mot)+'"><input type="checkbox" data-sp="'+path+'" data-n="'+n+'"'+(t.charAt(0)==="☒"?" checked":"")+"><span>"+esc(mot)+"</span></label>";}   /* case ☐ OUI / ☐ NON : bouton à toucher */
  n++;last=m.index+t.length;}
 return '<div class="slots">'+out+st(s.slice(last))+"</div>";}
function fd(d){return d?fmtDate(d):"[___/___/______]";}
/* Cadres de signature : data-pad="partie|bloc" (opérateur, b.img) ou "partie|bloc|c" (client, b.imgC) */
function initPads(){Array.prototype.forEach.call(document.querySelectorAll("canvas[data-pad]"),initPad);}
function initPad(c){
 var k=c.getAttribute("data-pad").split("|"),b=state.secs[k[0]].blocks[+k[1]],cl=k[2]==="c"?"imgC":"img",x=c.getContext("2d"),d=false;
 x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);
 if(b[cl]){var im=new Image();im.onload=function(){var r=Math.min(c.width/im.width,c.height/im.height);x.drawImage(im,(c.width-im.width*r)/2,(c.height-im.height*r)/2,im.width*r,im.height*r);};im.src=b[cl].data;}
 x.lineWidth=2.6;x.lineCap="round";x.lineJoin="round";x.strokeStyle="#111";
 function pt(e){var r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];}
 c.onpointerdown=function(e){d=true;c.setPointerCapture(e.pointerId);var q=pt(e);x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[0]+.1,q[1]);x.stroke();};
 c.onpointermove=function(e){if(!d)return;var q=pt(e);x.lineTo(q[0],q[1]);x.stroke();};
 c.onpointerup=function(){if(!d)return;d=false;b[cl]={data:c.toDataURL("image/jpeg",0.92),w:c.width,h:c.height};renderPreview();};}
function blockEd(sid,i,b){if(b.t==="ctrl")return ctrlEd(sid,i,b);if(b.t==="filt")return filtEd(sid,i,b);   /* filtres et manomètre : filtres.js */   /* contrôle périodique : controle-periodique.js */
 if(b.t==="chk"||b.t==="cmp"||b.t==="synth"||b.t==="perio")return itvEd(sid,i,b);var p="secs."+sid+".blocks."+i,h,
 D=function(a,j,m){return ' data-act="'+a+'" data-k="'+sid+'" data-i="'+i+'"'+(j!=null?' data-j="'+j+'"':"")+(m!=null?' data-m="'+m+'"':"")+">";};
 if(b.t==="mach"){var mi=1+state.secs[sid].blocks.slice(0,i).filter(function(x){return x.t==="mach";}).length,nf=b.rows.filter(function(r){return r.q||r.v||r.p;}).length,op=b.open!==false,
  h2='<div class="card mach"><div class="mh" data-act="mtoggle" data-k="'+sid+'" data-i="'+i+'"><span class="ar">'+(op?"▾":"▸")+"</span><b>"+esc(String(b.name||"").trim()||"Machine "+mi)+'</b><span class="bd'+(nf&&nf===b.rows.length?" full":"")+'">'+nf+"/"+b.rows.length+" pts</span></div>";
  if(!op)return h2+"</div>";
  h2+='<label>Nom de la machine</label><input type="text" enterkeyhint="next" data-p="'+p+'.name" value="'+esc(b.name)+'" placeholder="ex. Cabine de peinture n°2">';
  b.rows.forEach(function(r,j){var q=p+".rows."+j+".",ni=function(f,ph){return '<input type="text" inputmode="decimal" enterkeyhint="next" data-p="'+q+f+'" value="'+esc(r[f])+'" placeholder="'+ph+'">';};
   h2+='<div class="pt"><div class="ph"><span>Point n°</span><input type="text" inputmode="numeric" enterkeyhint="next" data-p="'+q+'n" value="'+esc(r.n)+'"><span class="ph-d">Ø gaine <small>mm</small></span><input type="text" inputmode="decimal" enterkeyhint="next" data-p="'+q+'d" value="'+esc(r.d||"")+'" placeholder="Ø" title="Avec le Ø : tapez le débit, la vitesse se calcule (et inversement)"><button class="del"'+D("pdel",j)+"✕</button></div>"
    +'<div class="pg3'+(b.nodp?" nodp":"")+'"><span></span><span class="c">Débit Q<small>m³/h</small></span><span class="c">Vitesse V<small>m/s</small></span>'+(b.nodp?"":'<span class="c">Pression ΔP<small>Pa</small></span>')
    +'<span class="l">Mesuré</span>'+ni("q","Q")+ni("v","V")+(b.nodp?"":ni("p","ΔP"))+'<span class="l">Réf.</span>'+ni("qr","réf.")+ni("vr","réf.")+(b.nodp?"":ni("pr","réf."))
    +'<span class="l">Suit les exig.</span><button class="seg'+(r.ok==="OK"?" on":"")+'"'+D("okset",j,"OK")+'OUI</button><button class="seg'+(r.ok==="NON"?" on no":"")+'"'+D("okset",j,"NON")+"NON</button>"+(b.nodp?"":"<span></span>")+"</div></div>";});
  return h2+'<div class="row" style="justify-content:flex-start;flex-wrap:wrap"><button class="sec"'+D("padd")+'+ Point</button><button class="sec"'+D("mdup")+'⧉ Dupliquer la machine</button><button class="sec"'+D("mdp")+(b.nodp?"+ Remettre les colonnes ΔP":"✕ Retirer les colonnes ΔP")+'</button><button class="del"'+D("bdel")+"🗑 Supprimer la machine</button></div></div>";}
 if(b.t==="h")return '<div class="sub">'+esc(F(b.v))+' <button class="del" style="padding:2px 7px" title="Retirer ce sous-titre"'+D("bdel")+"✕</button></div>";
 if(b.t==="text"){var suiv=state.secs[sid].blocks[i+1];if(suiv&&suiv.t==="kv"&&suiv.rows[0]&&suiv.rows[0].ti&&String(b.v).replace(/\s*:\s*$/,"")===suiv.rows[0].ti)return "";}   /* titre en double avec la carte suivante */
 if(b.t==="text")return /\[_{3,}\]|\{\{/.test(b.v)?'<div class="card">'+slots(p+".v",b.v)+"</div>":'<div class="hint" style="margin:6px 0">'+mk(b.v)+"</div>";
 if(b.t==="kv"){h="";b.rows.forEach(function(r,j){var q=p+".rows."+j,ed=KVE[sid+"|"+i+"|"+j],O=r.o||[];
   h+='<div class="card"><div class="row"><b>'+esc(r.l||r.ti||"")+'</b>'+(ed?'<button class="del"'+D("kvdel",j)+"✕</button>":"")+"</div>"+(r.v?(/^\s*(\[_{3,}\]|\{\{[^}]*\}\})\s*$/.test(r.v)?slots(q+".v",r.v).replace('class="slots"','class="slots plein"'):slots(q+".v",r.v)):"");
   /* Cases à cocher affichées comme des boutons à toucher (« pastilles ») ; ✕ et ajout seulement en mode « Modifier les choix » */
   if(!ed){if(O.length)h+='<div class="pills">'+O.map(function(x,m){return '<label class="pill"><input type="checkbox" data-p="'+q+".o."+m+'.c"'+(x.c?" checked":"")+"><span>"+mk(x.l)+"</span></label>";}).join("")+"</div>";}
   else{O.forEach(function(x,m){h+='<div class="chk"><label><input type="checkbox" data-p="'+q+".o."+m+'.c"'+(x.c?" checked":"")+"> "+(x.f?mk(x.l):"")+"</label>"+(x.f?"":inp(q+".o."+m+".l",x.l))+'<button class="del"'+D("odel",j,m)+"✕</button></div>";});
    h+='<button class="sec"'+D("oadd",j)+"+ Case à cocher</button>";}
   h+=(O.length||ed?'<button class="lien-edit"'+D("kvedit",j)+(ed?"✓ Terminé":"✎ Modifier les choix")+"</button>":"")+"</div>";});return h;}
 h='<div class="card"><div class="row"><b>'+esc(b.ti||({table:"Tableau",lines:b.l,items:"Photos / schémas",sign:"Date et signature"})[b.t])+"</b>"+(b.lock||b.t==="sign"?"":'<button class="del" style="padding:2px 7px"'+D("bdel")+"✕</button>")+"</div>";
 if(b.t==="table"&&estTableauInstruments(b))return editeurInstruments(sid,i,b);   /* un menu déroulant par ligne : base-donnees-ecran.js */
 if(b.t==="table"){var n=b.cols.length,gs=' style="grid-template-columns:repeat('+n+',minmax(76px,1fr)) auto">';
  h+='<div class="gt hint"'+gs+b.cols.map(function(c){return "<b>"+esc(c)+"</b>";}).join("")+"<span></span></div>";
  b.rows.forEach(function(r,j){h+='<div class="gt"'+gs+r.map(function(v,q){return '<div data-h="'+esc(b.cols[q])+'">'+slots(p+".rows."+j+"."+q,v)+"</div>";}).join("")+(/\[_{3,}\]|\{\{/.test(r[0])?'<button class="del"'+D("trdel",j)+"✕</button>":"<span></span>")+"</div>";});
  if(b.rows.length&&/\[_{3,}\]|\{\{/.test(b.rows[b.rows.length-1][0]))h+='<button class="sec"'+D("tradd")+'+ Ligne</button> <button class="sec"'+D("tradd5")+"+ 5 lignes</button>";}
 else if(b.t==="lines")h+='<label>Saisir ici, ou laisser vide pour imprimer des lignes à remplir à la main</label><textarea data-p="'+p+'.v">'+esc(b.v)+"</textarea>";
 else if(b.t==="items")h+=itemsCtl(sid+"|"+i);
 else if(b.t==="sign")h+="<label>Date (calendrier)</label>"+inp(p+".date",b.date,"date")+"<label>Signature : signez à la souris ou au doigt dans le cadre</label>"
  +'<canvas data-pad="'+sid+"|"+i+'" width="560" height="170" style="width:100%;height:170px;border:2px dashed #7f8c8d;border-radius:6px;background:#fff;touch-action:none;cursor:crosshair"></canvas>'
  +'<div class="row" style="justify-content:flex-start"><button class="sec"'+D("rmsign")+"Effacer la signature</button></div><label>Ou importer une photo de signature / tampon</label>"
  +'<label class="fbtn">Importer une image <input type="file" accept="image/*" data-img="sign:'+sid+"|"+i+'"></label><label class="fbtn cam">📷 Photographier <input type="file" accept="image/*" capture="environment" data-img="sign:'+sid+"|"+i+'"></label>'
  /* Signature du client (b.imgC) */
  +'<label style="margin-top:14px">Signature du client : faites signer le client dans le cadre</label>'
  +'<canvas data-pad="'+sid+"|"+i+'|c" width="560" height="170" style="width:100%;height:170px;border:2px dashed #7f8c8d;border-radius:6px;background:#fff;touch-action:none;cursor:crosshair"></canvas>'
  +'<div class="row" style="justify-content:flex-start"><button class="sec"'+D("rmsign",null,"c")+"Effacer la signature du client</button></div>"
  +'<label class="fbtn">Importer une image <input type="file" accept="image/*" data-img="signc:'+sid+"|"+i+'"></label>';
 return h+"</div>";}
function renderEditor(){var NUM={};secList().forEach(function(s){NUM[s.k]=s.n;});var I=state.info,h="",sb='style="font-size:11px;padding:2px 8px"';
 h+='<fieldset><legend>En-tête du rapport</legend><label>Titre (une ligne par ligne)</label><textarea data-p="info.titre">'+esc(I.titre)+'</textarea><label>Phrase réglementaire (sous le titre)</label><textarea data-p="info.sous">'+esc(I.sous)+"</textarea>"
  +"<label>Client</label>"+inp("info.client",I.client)+"<label>Réf. dossier (n° d'affaire)</label>"+inp("info.affaire",I.affaire)+"<label>Projet</label>"+inp("info.projet",I.projet)+"<label>Site</label>"+inp("info.site",I.site)+"<label>Opérateur</label>"+inp("info.operateur",I.operateur)
  +"<label>Responsable</label>"+inp("info.responsable",I.responsable)+"<label>Date</label>"+inp("info.date",I.date,"date")
  +"<div class=\"hint\">Sommaire automatique et obligatoire. Date, opérateur, site et responsable se reportent dans tout le rapport.</div></fieldset>";
 h+='<fieldset><legend>Type de locaux</legend><div class="hint">Cochez un ou plusieurs types de locaux : la partie correspondante est ajoutée après « Identification ». Décochez pour la retirer.</div>'
  +'<div class="pills">'+TYPES.map(function(t){return '<label class="pill"><input type="checkbox" data-p="types.'+t.k+'"'+(state.types[t.k]?" checked":"")+"><span>"+esc(t.l)+' <small>('+esc(t.tag)+")</small></span></label>";}).join("")+"</div></fieldset>";
 h+='<fieldset><legend>Structure et titres</legend><div class="hint">Les titres sont fixes. Cochez les parties facultatives à inclure ; numérotation et sommaire se mettent à jour tout seuls.</div>';
 state.order.forEach(function(k){var S=state.secs[k],lk=S.fixed||S.req;h+='<div class="chk"><input type="checkbox" data-p="on.'+k+'"'+(state.on[k]?" checked":"")+(lk?" disabled":"")+"><b><a href=\"#\" data-act=\"goto\" data-k=\""+k+"\" style=\"color:inherit;text-decoration:none\">"+(NUM[k]?NUM[k]+". ":"")+esc(S.titre)+"</a></b>"+(lk?' <span style="color:#6b7785;font-size:11px">(obligatoire)</span>':"")+"</div>";});
 h+='<div class="row part-tout"><button class="sec" type="button" data-act="partall" data-m="1">▾ Tout déplier</button><button class="sec" type="button" data-act="partall" data-m="0">▴ Tout replier</button></div></fieldset>';
 state.order.forEach(function(k){var S=state.secs[k],lk=S.fixed||S.req;
  /* Partie retirée : un simple bandeau avec « + Ajouter cette partie » (son contenu est gardé de côté) */
  if(!state.on[k]){h+='<fieldset id="sec_'+k+'" class="part-off"><legend>'+esc(S.titre)+'</legend><div class="row"><span class="hint">Partie retirée : elle n\'apparaît pas dans le rapport.</span><button class="exp" data-act="secon" data-k="'+k+'">+ Ajouter cette partie</button></div></fieldset>';return;}
  /* Partie repliée : seulement son titre (moins dense, et plus rapide : son contenu n'est pas dessiné).
     Ouvrir / replier : js/editeur/navigation-parties.js */
  var titrePartie=(NUM[k]?NUM[k]+". ":"")+esc(S.titre);
  if(!partieOuverte(k)){h+='<fieldset id="sec_'+k+'" class="part-pliee"><legend>'+titrePartie+'</legend><button class="part-tete" type="button" data-act="partopen" data-k="'+k+'"><span>'+resumePartie(S)+'</span><b>Ouvrir ▾</b></button></fieldset>';return;}
  h+='<fieldset id="sec_'+k+'" class="part-ouverte"><legend>'+titrePartie+"</legend>"
   +'<div class="part-outils"><button class="sec" data-act="partclose" data-k="'+k+'" title="Replier cette partie">▴ Replier</button>'+(lk?"":'<button class="del" data-act="secoff" data-k="'+k+'" title="Retirer toute cette partie du rapport">🗑 Retirer cette partie</button>')+"</div>";
  if(S.fixed){h+='<div class="hint">Partie obligatoire : Date, Opérateur, Site et Responsable viennent de « En-tête du rapport ». Cochez ici la nature de l\'intervention.</div>';
   h+='<div class="pills">'+S.blocks[1].rows[0].o.map(function(x,m){return '<label class="pill"><input type="checkbox" data-p="secs.'+k+'.blocks.1.rows.0.o.'+m+'.c"'+(x.c?" checked":"")+"><span>"+mk(x.l)+"</span></label>";}).join("")+"</div>";}
  else S.blocks.forEach(function(b,i){h+=blockEd(k,i,b);});
  h+=extraBar(k)+(S.fixed?"":'<div class="row" style="flex-wrap:wrap;justify-content:flex-start">'+(k==="mesures"?[["mach","+ Ajouter une machine"],["filt","+ Filtres / manomètre"]]:AB).filter(function(a){return !(a[0]==="items"&&S.blocks.some(function(b){return b.t==="items";}));}).map(function(a){return '<button class="sec" data-act="badd" data-k="'+k+'" data-b="'+a[0]+'">'+a[1]+"</button>";}).join("")+"</div>")+"</fieldset>";});
 /* On redessine sans bouger : la position de lecture (formulaire ET page) est gardée telle quelle */
 var E=document.getElementById("editor"),haut=E.scrollTop,pageY=window.scrollY;
 E.innerHTML=h;initPads();
 E.scrollTop=haut;if(window.scrollY!==pageY)window.scrollTo(0,pageY);}
/* Cartes « libellé + cases » en mode modification (clé "partie|bloc|ligne") : mémoire d'écran seulement, pas dans le rapport */
var KVE={};
/* Aperçu différé : la case/le champ réagit tout de suite, l'aperçu A4 (lourd) se redessine juste après, une seule fois même si plusieurs événements arrivent (input + change). */
var PVT=0;
function schedulePreview(ms){clearTimeout(PVT);PVT=setTimeout(function(){PVT=0;renderPreview();},ms==null?40:ms);}
function flushPreview(){if(PVT){clearTimeout(PVT);PVT=0;renderPreview();}}
window.addEventListener("pagehide",flushPreview);document.addEventListener("visibilitychange",function(){if(document.hidden)flushPreview();});
function onChange(e){var t=e.target,p=t.getAttribute("data-p"),sp=t.getAttribute("data-sp"),ik=t.getAttribute("data-ik");
 if(ik){var ii=+t.getAttribute("data-ii");getItems(ik)[ii].img.notes[+t.getAttribute("data-in")].t=t.value;rebake(ik,ii);return;}
 if(sp){var n=+t.getAttribute("data-n"),k=0,toks=String(getPath(sp)).match(TKG)||[],duo=-1;
  /* ☐ OUI ☐ NON côte à côte : cocher l'un décoche l'autre (duo = numéro de l'autre case) */
  if(t.type==="checkbox"&&t.checked){var w=/OUI|NON/.exec(toks[n]||"");
   if(w&&w[0]==="OUI"&&/^[☐☒] ?NON/.test(toks[n+1]||""))duo=n+1;
   if(w&&w[0]==="NON"&&/^[☐☒] ?OUI/.test(toks[n-1]||""))duo=n-1;}
  setPath(sp,String(getPath(sp)).replace(TKG,function(m){var j=k++;if(j===duo)return "☐"+m.slice(1);if(j!==n)return m;
  if(t.type==="checkbox")return (t.checked?"☒":"☐")+m.slice(1);var v=t.value.replace(/[{}]/g,"");return v.trim()?"{{"+v+"}}":"[________]";}));
  if(duo>-1){var autre=document.querySelector('[data-sp="'+sp+'"][data-n="'+duo+'"]');if(autre)autre.checked=false;}
  schedulePreview(e.type==="input"&&t.type!=="checkbox"?250:40);return;}
 if(!p)return;setPath(p,t.type==="checkbox"?t.checked:t.value);
 /* Nature « contrôle … annuel » choisie : la partie « Contrôle périodique annuel » est ajoutée d'office */
 if(p==="info.interv"&&e.type==="change"&&/annuel/i.test(t.value)&&state.secs.i_ctrl&&!state.on.i_ctrl){state.on.i_ctrl=true;renderEditor();toast("Partie « Contrôle périodique annuel » ajoutée au rapport.");}
 var m=/^types\.(\w+)$/.exec(p);if(m&&e.type==="change"){syncType(m[1],t.checked);renderEditor();}
 schedulePreview(e.type==="input"&&t.type!=="checkbox"&&t.tagName!=="SELECT"?250:40);}
function putImg(key,c){if(key.indexOf("signc:")===0){var qc=key.slice(6).split("|");state.secs[qc[0]].blocks[+qc[1]].imgC=c;}else if(key.indexOf("sign:")===0){var q=key.slice(5).split("|");state.secs[q[0]].blocks[+q[1]].img=c;}else getItems(key.slice(6)).push({t:"img",img:c});renderEditor();renderPreview();}
var ED=document.getElementById("editor");ED.addEventListener("input",onChange);
ED.addEventListener("change",function(e){var kp=e.target.getAttribute("data-pdf");
 if(kp){Array.prototype.forEach.call(e.target.files,function(f){importPdf(f,kp);});e.target.value="";return;}
 var k=e.target.getAttribute("data-img");
 if(k){Array.prototype.forEach.call(e.target.files,function(f){loadImg(f,function(c){putImg(k,c);});});return;}onChange(e);});
document.addEventListener("click",function(e){var b=e.target.closest("[data-act]");if(!b)return;
 var d=b.dataset,a=d.act,S=state.secs[d.k],L=S?S.blocks:null,i=+d.i,j=+d.j,K=L&&L[i],O=state.order;
 var sw=function(A,x,y){if(y>=0&&y<A.length){var t=A[x];A[x]=A[y];A[y]=t;}};
 if(a==="export"){exportWord();return;}else if(a==="newrep"){newReport();return;}else if(a==="home"){goHome();return;}else if(a==="tab"){setTab(d.tab);return;}else if(a==="xsave"){if(LAST)saveBlob(LAST.blob,LAST.fn,true);return;}else if(a==="xclose"){showX("hide");return;}
 else if(a==="goto"){e.preventDefault();var el=document.getElementById("sec_"+d.k);if(el)el.scrollIntoView({behavior:"smooth",block:"start"});return;}
 else if(a==="up"||a==="down"){var q=O.indexOf(d.k);sw(O,q,a==="up"?q-1:q+1);}
 else if(a==="delc"){O.splice(O.indexOf(d.k),1);delete state.secs[d.k];delete state.on[d.k];}
 else if(a==="addpart"){var m=0;Object.keys(state.secs).forEach(function(x){if(x.charAt(0)==="c")m=Math.max(m,parseInt(x.slice(1),10)||0);});
  var id="c"+(m+1);state.secs[id]={titre:"NOUVELLE PARTIE",blocks:[],pb:false,tag:"",o:"x"};state.on[id]=true;O.splice(i+1,0,id);}
 else if(a==="badd"){var nb=NEWB[d.b](),av=null;if(d.b==="mach")L.forEach(function(x){if(x.t==="mach"){x.open=false;av=x;}});
  if(av&&av.nodp)nb.nodp=1;   /* la machine d'avant n'a pas de ΔP : la nouvelle non plus */
  /* nouvelle machine : avant la carte « Filtres et manomètre » (les filtres restent après les machines) */
  var fi=d.b==="mach"?L.map(function(x){return x.t;}).indexOf("filt"):-1;if(fi>-1)L.splice(fi,0,nb);else L.push(nb);}
 else if(a==="bup"||a==="bdn")sw(L,i,a==="bup"?i-1:i+1);
 else if(a==="bdel"){if(K&&K.t==="mach"&&!confirm("Supprimer cette machine et toutes ses mesures ?"))return;
  if(K&&K.t==="chk"&&!confirm("Supprimer l'équipement « "+(K.name||"Équipement")+" » et tous ses points de contrôle ?"))return;L.splice(i,1);}
 /* Retirer / remettre une partie entière (le contenu est conservé, seule l'inclusion change) */
 else if(a==="secoff"||a==="secon"){var on=a==="secon";
  if(!on&&/^t_/.test(d.k)){var tk=d.k.slice(2);state.types[tk]=false;syncType(tk,false);}   /* type de locaux : comme décocher la case */
  else state.on[d.k]=on;
  if(!on)toast("Partie retirée du rapport. Pour la remettre : « + Ajouter cette partie ».");}
 else if(a==="bdup")L.splice(i+1,0,JSON.parse(JSON.stringify(K)));
 else if(a==="kvadd")K.rows.push(C("Champ",[],{v:Z}));
 else if(a==="kvdel")K.rows.splice(j,1);
 else if(a==="kvedit"){var ke=d.k+"|"+i+"|"+j;KVE[ke]=!KVE[ke];}
 else if(a==="oadd")K.rows[j].o.push({l:"Option",c:false});
 else if(a==="odel")K.rows[j].o.splice(+d.m,1);
 else if(a==="tradd"||a==="tradd5"){for(var z=0;z<(a==="tradd"?1:5);z++){var lr=K.rows[K.rows.length-1]||K.cols.map(function(){return "[________]";});
  K.rows.push(lr.map(function(v,q){if(q===0)return /^\{\{\d+\}\}$/.test(v)?"{{"+(K.rows.length+1)+"}}":(/\[_{3,}\]|\{\{/.test(v)?"[________]":"[________]");return v.replace(/\{\{[^}]*\}\}/g,"[________]").replace(/☒/g,"☐");}));}}
 else if(a==="rmsign"){if(d.m==="c")K.imgC=null;else K.img=null;}
 else if(a==="mtoggle")K.open=K.open===false;
 else if(a==="mdp"){K.nodp=K.nodp?0:1;if(K.nodp)K.rows.forEach(function(r){r.p=r.pr="";});}   /* retirer / remettre les colonnes ΔP de cette machine */
 /* Dupliquer : copie complète (nom, points, Ø, valeurs, choix ΔP), pratique quand la même machine revient plusieurs fois */
 else if(a==="mdup"){var cp=JSON.parse(JSON.stringify(K));cp.open=true;L.forEach(function(x){if(x.t==="mach")x.open=false;});L.splice(i+1,0,cp);}
 else if(a==="padd")K.rows.push({n:String(K.rows.length+1),q:"",qr:"",v:"",vr:"",p:"",pr:"",ok:""});
 else if(a==="pdel")K.rows.splice(j,1);
 else if(a==="okset")K.rows[j].ok=K.rows[j].ok===d.m?"":d.m;
 else if(a==="annon"){var kk=d.k+"#"+i;ANN=ANN===kk?null:kk;}
 else if(a==="nang"){var nn=getItems(d.k)[i].img.notes[+d.m],na=+d.a;nn.a=na<0?(angLeg(nn)+45)%360:na;delete nn.bx;delete nn.by;delete nn.cx;delete nn.cy;rebake(d.k,i);}   /* côté du texte de la légende : photos-legendes.js */
 else if(a==="ndel"){getItems(d.k)[i].img.notes.splice(+d.m,1);rebake(d.k,i);}
 else if(a==="trdel")K.rows.splice(j,1);
 else if(a==="tcadd"){K.cols.push("Nouvelle colonne");K.rows.forEach(function(r){r.push("");});}
 else if(a==="tcdel"){if(K.cols.length>1){K.cols.splice(j,1);K.rows.forEach(function(r){r.splice(j,1);});}}
 else if(a.indexOf("item")===0){var IL=getItems(d.k);
  if(a==="itemadd")IL.push({t:"text",v:""});else if(a==="itemph")IL.push({t:"ph",v:"Espace réservé – Photo / schéma"});
  else if(a==="itemdel")IL.splice(i,1);else if(a==="itemsz")IL[i].sz=+d.m;else if(a==="itemal")IL[i].al=d.m;else if(a==="itemseule")IL[i].seule=IL[i].seule?0:1;else if(a==="itemrot"){pivoterPhoto(IL[i],+d.m,photoPivotee);return;}else sw(IL,i,a==="itemup"?i-1:i+1);}
 else if(!itvAct(a,d,S,L,K,i,j))return;
 renderEditor();schedulePreview(30);});
window.addEventListener("resize",fit);
ED.addEventListener("keydown",function(e){var t=e.target;if(e.key!=="Enter"||t.tagName!=="INPUT"||t.type==="checkbox"||t.type==="file")return;
 var f=Array.prototype.filter.call(ED.querySelectorAll("input,textarea,select"),function(x){return x.type!=="file"&&x.type!=="checkbox"&&x.offsetParent!==null;}),k=f.indexOf(t);
 if(k>-1&&f[k+1]){e.preventDefault();f[k+1].focus();if(f[k+1].select)f[k+1].select();}});

/* Carte « Bilan de l'installation » : SUIT / NE SUIT PAS sont exclusifs.
   Cocher l'un décoche l'autre (dans state ET à l'écran, sans tout redessiner). */
document.addEventListener("change", function (e) {
  var el = e.target, p = el.getAttribute && el.getAttribute("data-p");
  var m = p && /^secs\.(\w+)\.blocks\.(\d+)\.rows\.(\d+)\.o\.(\d+)\.c$/.exec(p);
  if (!m || !el.checked) return;
  var ligne = state.secs[m[1]].blocks[+m[2]].rows[+m[3]];
  if (!/^Bilan/i.test(ligne.ti || ligne.l || "")) return;
  ligne.o.forEach(function (x, k) {
    if (k === +m[4]) return;
    x.c = false;
    var autre = document.querySelector('[data-p="secs.' + m[1] + ".blocks." + m[2] + ".rows." + m[3] + ".o." + k + '.c"]');
    if (autre) autre.checked = false;
  });
  if (typeof schedulePreview === "function") schedulePreview(30);
});
