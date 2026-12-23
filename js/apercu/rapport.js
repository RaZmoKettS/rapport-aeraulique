/* Aperçu : transformation des parties et blocs en pages (sommaire, tableaux, signatures) */
/* ---- Outils ---- */
function F(s){var I=state.info;return String(s==null?"":s).replace(/\{\{([^}]*)\}\}/g,"$1").replace(/\{(date|operateur|site|responsable|client|affaire)\}/g,function(m,k){return k==="date"?(I.date?fmtDate(I.date):"[___/___/______]"):(String(I[k]||"").trim()||"[________________]");});}
function mk(s){return esc(F(s)).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>");}
function ttl(k){return String(state.secs[k].titre||"").trim().toUpperCase();}
function secList(){var n=0,L=[];state.order.forEach(function(k){if(state.on[k]&&state.secs[k]){n++;L.push({k:k,n:n});}});return L;}
function HT(b){if(b.t==="chk")return String(b.name||"").trim()||"Équipement [________]";return b.t==="mach"?"Machine / équipement : "+(String(b.name||"").trim()||"[________]"):F(b.v);}
function vv(x){return String(x==null?"":x).trim()||"[_____]";}
/* b.nodp : colonnes ΔP retirées (bouton « Retirer les colonnes ΔP » de la machine) */
function machTbl(b){var dp=!b.nodp;return {t:"table",cols:["Point N°","Débit Q mesuré (m³/h)","Débit Q réf. (m³/h)","Vitesse V mesurée (m/s)","Vitesse V réf. (m/s)"].concat(dp?["Pression ΔP mesurée (Pa)","Pression ΔP réf. (Pa)"]:[],["Écart vs Réf / Suit les exigences"]),
 rows:b.rows.map(function(r){return [vv(r.n),vv(r.q),vv(r.qr),vv(r.v),vv(r.vr)].concat(dp?[vv(r.p),vv(r.pr)]:[],[(r.ok==="OK"?"☒":"☐")+" OUI   "+(r.ok==="NON"?"☒":"☐")+" NON"]);}),w1:dp?6:8,wl:dp?17:20};}
/* Taille d'une photo dans le rapport : it.sz = 100 (pleine largeur, par défaut), 75, 50 ou 33 % */
/* Alignement d'une photo : it.al = "left", "right", sinon centrée */
function photoAl(it){return it.al==="left"||it.al==="right"?it.al:"center";}
function photoK(it){var s=+it.sz||100;   /* toute valeur de 20 à 100 : boutons du formulaire ou poignée de l'aperçu */return Math.min(100,Math.max(20,s))/100;}
function tocEntries(){var E=[];secList().forEach(function(s){E.push({id:s.k,n:s.n+".",t:ttl(s.k),l:1});var j=0;
 state.secs[s.k].blocks.forEach(function(b){if(isH(b)){j++;E.push({id:s.k+"_"+j,n:s.n+"."+j,t:HT(b),l:2});}});});return E;}
function getItems(key){var p=key.split("|");return state.secs[p[0]].blocks[+p[1]].items;}
function ipath(key){var p=key.split("|");return "secs."+p[0]+".blocks."+p[1]+".items";}
/* ---- Aperçu : blocs -> unités HTML ---- */
function txtU(U,t,st){String(t||"").split(/\r?\n/).forEach(function(l){var m=/^\s*[-–•]\s+(.*)$/.exec(l),h=l.trim()===""?"&nbsp;":mk(m?m[1]:l);
 if(st==="i")h="<i>"+h+"</i>";if(st==="b")h="<b>"+h+"</b>";U.push(blk(m?"<ul><li>"+h+"</li></ul>":"<p>"+h+"</p>"));});}
/* Range les éléments d'une zone photos en lignes : des photos qui se suivent et tiennent ensemble
   dans la largeur de la page (600 px) se mettent côte à côte, sauf si l'une est « seule sur sa ligne » (it.seule).
   Renvoie [{row:[{it,n,w,h}]}] pour les photos, {it,n} pour le reste. Utilisé par l'aperçu ET le Word. */
function photoLignes(items){var out=[],cur=null,larg=0;
 (items||[]).forEach(function(it,n){
  if(it.t==="img"&&it.img&&!it.full){var k=photoK(it),z=imgSize(it.img,600*k,520*k),p={it:it,n:n,w:z.w,h:z.h};
   if(cur&&!it.seule&&larg+PHOTO_ECART+z.w<=600){cur.row.push(p);larg+=PHOTO_ECART+z.w;}
   else{cur={row:[p]};larg=z.w;out.push(cur);}return;}
  cur=null;out.push({it:it,n:n});});
 return out;}
function itemsU(U,items,key){photoLignes(items).forEach(function(g){
 if(g.row){U.push(imgRowBlk(g.row.map(function(p){return {c:p.it.img,w:p.w,h:p.h,ph:key?key+"|"+p.n:""};}),photoAl(g.row[0].it)));return;}
 var it=g.it,n=g.n;
 if(it.t==="img"&&it.img){var k=photoK(it),ph=key?key+"|"+n:"",ib=imgBlk(it.img,590*k,760*k,ph,photoAl(it));ib.brk=true;U.push(ib);}
 else if(it.t==="text")txtU(U,it.v);});}
function kvH(r){var o=(r.o||[]).map(function(x){return (x.c?"☒ ":"☐ ")+mk(x.l);}),h=r.l?"<b>"+esc(r.l)+" :</b>"+(r.nl?"<br>":" "):"";
 return h+mk(r.v)+(r.v&&o.length?"&nbsp;&nbsp;":"")+o.join(r.v?"&nbsp;&nbsp;":"<br>");}
function kvU(U,b){var c=+b.cols||1,rs="",bd=b.nb?"border:0;":B,i,j,r;
 for(i=0;i<b.rows.length;i+=c){rs+="<tr>";for(j=0;j<c;j++){r=b.rows[i+j];rs+='<td style="'+bd+"width:"+100/c+'%;vertical-align:top;padding:3px 6px">'+(r?kvH(r):"")+"</td>";}rs+="</tr>";}
 U.push(blk('<table style="border-collapse:collapse;width:100%;table-layout:fixed;margin:4px 0">'+rs+"</table>"));}
function widths(b){var n=b.cols.length,w1=+b.w1||0,wl=+b.wl||0,m=n-(w1?1:0)-(wl?1:0),r=(100-w1-wl)/m,w=[];for(var i=0;i<n;i++)w.push(i===0&&w1?w1:(i===n-1&&wl?wl:(w1||wl?r:100/n)));return w;}
function tblU(U,b,id){TB[id]={cols:"<colgroup>"+widths(b).map(function(x){return '<col style="width:'+x+'%">';}).join("")+"</colgroup>",
 head:(b.title?'<tr><th colspan="'+b.cols.length+'" style="'+B+'background:#595959;color:#fff">'+mk(b.title)+"</th></tr>":"")+"<tr>"+b.cols.map(function(t){return '<th style="'+B+"background:#595959;color:#fff\">"+mk(t)+"</th>";}).join("")+"</tr>"};
 b.rows.forEach(function(r){U.push(row(id,"<tr>"+r.map(function(v,q){return '<td style="'+B+"text-align:"+(q?"center":"left")+'">'+mk(v)+"&nbsp;</td>";}).join("")+"</tr>"));});}
function lnU(U,b){U.push(blk("<p><b>"+mk(b.l)+"</b></p>",{keep:1}));
 if(String(b.v||"").trim())U.push(blk("<p>"+mk(b.v)+"</p>"));else for(var i=0;i<(+b.n||0);i++)U.push(blk('<div style="border-bottom:1px solid #777;height:22px"></div>'));}
/* Date + visa de l'opérateur (b.img) + visa du client (b.imgC) */
function signU(U,b){var cad=function(titre,im){return '<td style="border:'+(b.box?"1px solid #000":"0")+';vertical-align:top;padding:3px 6px;height:'+(b.box?"110px":"auto")+'"><b>'+titre+' :</b>'+(im?'<div style="text-align:center"><img src="'+im.data+'" style="max-width:100%;max-height:85px"></div>':"")+"</td>";};
 U.push(blk('<table style="border-collapse:collapse;width:100%;table-layout:fixed;margin:8px 0"><tr><td style="border:0;width:26%;vertical-align:top;padding:3px 6px"><b>Date :</b> '+fd(b.date)+"</td>"+cad("Visa de l'opérateur"+(b.box?" / tampon":""),b.img)+'<td style="border:0;width:2%"></td>'+cad("Visa du client",b.imgC)+"</tr></table>"));}
function signW(b){var cad=function(titre,im){return wcell(3486,wp(wr(titre+" :",{b:1,sz:20}),{af:20})+(im?wimgOf(im,200,100):""),{va:"top",bd:b.box?all:none});};var all="<w:tcBorders>"+["top","left","bottom","right"].map(function(q){return "<w:"+q+' w:val="single" w:sz="6" w:color="000000"/>';}).join("")+"</w:tcBorders>",none=all.replace(/single/g,"nil").replace(/ w:sz="6" w:color="000000"/g,"");
 var l=wcell(1900,wp(wr("Date : ",{b:1,sz:20})+wr(fd(b.date),{sz:20}),{af:20}),{va:"top",bd:none}),
 g=wcell(200,wp("",{af:0}),{bd:none});
 return wtbl([1900,3486,200,3486],wrow(l+cad("Visa de l'opérateur"+(b.box?" / tampon":""),b.img)+g+cad("Visa du client",b.imgC),0,b.box?1700:0))+wp("",{af:0});}
function buildUnits(pm){var U=[],I=state.info;TB={};if(state.mode==="interv")coverU(U);else{String(I.titre).split(/\r?\n/).filter(function(x){return x.trim();}).forEach(function(x,k){U.push(blk('<p style="text-align:center;font-size:20pt;font-weight:bold;font-style:italic;color:#'+BLUE+";margin:"+(k?"8pt":"140pt")+' 0 0">'+esc(x.toUpperCase())+"</p>"));});
 if(I.sous.trim())U.push(blk('<p style="text-align:center;font-style:italic;font-size:10pt;margin:10pt 0 14pt">'+esc(I.sous)+"</p>"));
 if(I.client)U.push(blk('<p style="text-align:right;font-size:13pt;font-weight:bold;font-style:italic;color:#'+BLUE+'">'+esc(I.client)+"</p>"));
 garde2U(U);}   /* réf. dossier et projet en bas de la page de garde : rapport-intervention.js */
 var p2=page2U(U);   /* réf. dossier et projet repris en haut de la 2e page */
 if(state.toc){U.push(blk("<h1>SOMMAIRE</h1>",{keep:1,brk:!p2}));p2=false;tocEntries().forEach(function(e){
  U.push(blk('<div class="toc l'+e.l+'" data-sec="'+e.id+'"><span class="n">'+esc(e.n)+'</span><span class="t">'+esc(e.t)+'</span><span class="d"></span><span class="p">'+(pm[e.id]||"")+"</span></div>"));});}
 secList().forEach(function(sc){var k=sc.k,n=sc.n,S=state.secs[k],j=0;
  U.push(blk('<h2><span style="display:inline-block;width:28px">'+n+".</span><u>"+esc(ttl(k))+"</u></h2>",{keep:1,brk:sc.n===1&&p2?0:S.pb||sc.n===1,a:k}));
  S.blocks.forEach(function(b,i){
   if(isH(b)){j++;U.push(blk('<h3><span style="display:inline-block;width:34px">'+n+"."+j+"</span>"+esc(HT(b))+"</h3>",{keep:1,a:k+"_"+j}));if(b.t==="mach")tblU(U,machTbl(b),"m"+k+"_"+i);if(b.t==="chk")tblU(U,chkTbl(b),"k"+k+"_"+i);}
   else if(b.t==="cmp")cmpTbls(b).forEach(function(t,x){tblU(U,t,"c"+k+"_"+i+"_"+x);U.push(blk('<div style="height:10px"></div>'));});else if(b.t==="perio")tblU(U,perioTbl(b),"p"+k+"_"+i);
   else if(b.t==="ctrl")ctrlBlocks(b).forEach(function(x,z){if(x.t==="table"){tblU(U,x,"q"+k+"_"+i+"_"+z);U.push(blk('<div style="height:8px"></div>'));}else txtU(U,x.v,x.st);});   /* contrôle périodique : rapport-intervention.js */else if(b.t==="filt"){U.push(blk('<div style="height:10px"></div>'));tblU(U,filtTbl(b),"f"+k+"_"+i);if(b.items.length){U.push(blk("<p><b>Photo du manomètre :</b></p>",{keep:1}));itemsU(U,b.items,k+"|"+i);}U.push(blk('<div style="height:8px"></div>'));}   /* filtres.js */else if(b.t==="synth")synthU(U,k,i);else if(b.t==="text")txtU(U,b.v,b.st);else if(b.t==="kv")kvU(U,b);else if(b.t==="table")tblU(U,b,"t"+k+"_"+i);
   else if(b.t==="lines")lnU(U,b);else if(b.t==="items")itemsU(U,b.items,k+"|"+i);else if(b.t==="sign")signU(U,b);});});
 return U;}
/* Pagination en 1 passe si les numéros de page (sommaire) sont inchangés ; sinon on répète (3 passes max) : même résultat qu'avant, 2x moins de mesures. */
function renderPreview(){var pages=paginate(buildUnits(PM||{})),m=pageMap(pages),n=0;
 while(JSON.stringify(m)!==JSON.stringify(PM)&&n++<3){PM=m;pages=paginate(buildUnits(PM));m=pageMap(pages);}
 PM=m;
 document.getElementById("pages").innerHTML=pages.map(function(p,k){return sheet(unitsToHtml(p),k,pages.length);}).join("");NP=pages.length;fit();}
