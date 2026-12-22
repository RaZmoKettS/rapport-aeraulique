/* Export Word : bouton et animation, briques XML Word, assemblage du .docx dans le modèle */
function showX(st,t1,t2){
  var o=document.getElementById("xo");o.className=st==="hide"?"":("show"+(st==="done"?" done":""));
  document.getElementById("xt1").textContent=t1||"";document.getElementById("xt2").textContent=t2||"";
  document.getElementById("xbtns").style.display=(st==="done"&&window.NEEDTAP)?"block":"none";
}
async function exportWord(){
  if(!window.JSZip){alert("Bibliothèque JSZip absente : export impossible.");return;}
  // t0 = heure de départ : sert à garantir que l'animation dure au moins 1,1 s (le temps de cocher les 3 étapes) même si l'export est instantané
  var t0=Date.now();
  try{
    showX("work","Génération du document Word…","Assemblage dans le modèle AAI");
    renderPreview();
    // 1) contenu en XML Word ; 2) assemblage dans le modèle ; 3) attente éventuelle pour que le camion soit vu
    var xml=buildWordXml();
    var blob=await makeDocx(window.JSZip,TPL_B64,xml,fmtDate(state.info.date),IM,NP);
    var wait=1100-(Date.now()-t0);if(wait>0)await new Promise(function(r){setTimeout(r,wait);});
    // nom du fichier : type de rapport + Réf. AAI (sinon le site), caractères spéciaux remplacés par _
    // ex. « Rapport_intervention_26-EZ.docx »
    var ref=String(state.info.affaire||state.info.site||"").trim().replace(/[^\w\-]+/g,"_").replace(/^_+|_+$/g,""),fn=(state.mode==="interv"?"Rapport_intervention":"Rapport_mise_en_service")+(ref?"_"+ref:"")+".docx";
    LAST={blob:blob,fn:fn};
    var info=fn+" · "+NP+" page"+(NP>1?"s":"");
    if(window.NEEDTAP){showX("done","Document prêt",info);}
    else{saveBlob(blob,fn,false);showX("done","Export Word réussi",info);setTimeout(function(){showX("hide");},2800);}
  }catch(err){showX("hide");alert("Erreur d'export : "+err.message);}
}
/*EXP_START*/
function X(t){return String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
/* ==================================================================
   Briques XML Word
   wr(texte,options) : texte avec gras (b), italique (i), couleur (c), taille (sz, en demi-points)...
   wp(runs,options)  : paragraphe (alignement jc, espaces bf/af avant/après, style Titre1/Titre2...).
   ================================================================== */
function wr(t,o){
  o=o||{};var sz=o.sz||22;
  /* ☐ et ☒ n'existent pas dans Calibri : Word les remplace alors par un autre symbole (« ≈ »).
     On les écrit donc dans leur propre run avec « MS Gothic » (la police des cases à cocher de Word). */
  var tail=(o.b?'<w:b/>':'')+(o.i?'<w:i/>':'')+(o.c?'<w:color w:val="'+o.c+'"/>':'')+'<w:sz w:val="'+sz+'"/><w:szCs w:val="'+sz+'"/>'+(o.u?'<w:u w:val="single"/>':'');
  var fTxt='<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>',
      fBox='<w:rFonts w:ascii="MS Gothic" w:hAnsi="MS Gothic" w:eastAsia="MS Gothic" w:cs="MS Gothic" w:hint="eastAsia"/>';
  var body=function(seg){return String(seg).split(/(\r?\n|\t)/).map(function(x){
    if(x==="\t")return '<w:tab/>';if(/^\r?\n$/.test(x))return '<w:br/>';if(x==="")return '';
    return '<w:t xml:space="preserve">'+X(x)+'</w:t>';}).join("");};
  var out=String(t).split(/([☐☒])/).map(function(seg){
    if(seg==="")return '';
    return '<w:r><w:rPr>'+(/^[☐☒]$/.test(seg)?fBox:fTxt)+tail+'</w:rPr>'+body(seg)+'</w:r>';}).join("");
  return out||'<w:r><w:rPr>'+fTxt+tail+'</w:rPr></w:r>';
}
function wp(runs,o){
  o=o||{};
  var pp=(o.style?'<w:pStyle w:val="'+o.style+'"/>':'')+(o.keep?'<w:keepNext/>':'')+(o.pb?'<w:pageBreakBefore/>':'')
   +(o.border?'<w:pBdr><w:top w:val="single" w:sz="6" w:space="4" w:color="888888"/></w:pBdr>':'')+(o.tabs||'')
   +'<w:spacing w:before="'+(o.bf||0)+'" w:after="'+(o.af==null?60:o.af)+'"/>'
   +(o.ind?'<w:ind w:left="'+o.ind+'" w:hanging="'+(o.hang==null?o.ind:o.hang)+'"/>':'')+(o.jc?'<w:jc w:val="'+o.jc+'"/>':'');
  return '<w:p><w:pPr>'+pp+'</w:pPr>'+runs+'</w:p>';
}
function wcell(w,inner,o){
  o=o||{};
  return '<w:tc><w:tcPr><w:tcW w:w="'+w+'" w:type="dxa"/>'+(o.span?'<w:gridSpan w:val="'+o.span+'"/>':'')+(o.vm?'<w:vMerge'+(o.vm==="r"?' w:val="restart"':'')+'/>':'')
   +(o.bd||'')+(o.fill?'<w:shd w:val="clear" w:color="auto" w:fill="'+o.fill+'"/>':'')+'<w:vAlign w:val="'+(o.va||"center")+'"/></w:tcPr>'+inner+'</w:tc>';
}
function wtbl(grid,rows,col){
  var bd=['top','left','bottom','right','insideH','insideV'].map(function(k){return '<w:'+k+' w:val="single" w:sz="4" w:space="0" w:color="'+(col||"000000")+'"/>';}).join("");
  var sum=grid.reduce(function(a,b){return a+b;},0);
  return '<w:tbl><w:tblPr><w:tblW w:w="'+sum+'" w:type="dxa"/><w:tblBorders>'+bd+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'
   +grid.map(function(g){return '<w:gridCol w:w="'+g+'"/>';}).join("")+'</w:tblGrid>'+rows+'</w:tbl>';
}
function wrow(cells,hdr,h){return '<w:tr><w:trPr><w:cantSplit/>'+(h?'<w:trHeight w:val="'+h+'" w:hRule="atLeast"/>':'')+(hdr?'<w:tblHeader/>':'')+'</w:trPr>'+cells+'</w:tr>';}
function wth(w,t,o){o=o||{};return wcell(w,wp(wr(t,{b:1,c:"FFFFFF",sz:o.sz||20}),{jc:o.jc||"center",af:0}),{fill:o.fill||"595959",span:o.span,vm:o.vm});}
function wimg(idx,cx,cy,jc){
  var A='http://schemas.openxmlformats.org/drawingml/2006/main';
  return '<w:p><w:pPr><w:spacing w:before="120" w:after="120"/><w:jc w:val="'+(jc||"center")+'"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+(900+idx)+'" name="Image '+idx+'"/>'
   +'<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="'+A+'" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="'+A+'"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
   +'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="'+(900+idx)+'" name="img'+idx+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdAAIImg'+idx+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
   +'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
}
function txtW(t){var o="";String(t||"").split(/\r?\n/).forEach(function(l){
  var m=/^\s*[-–•]\s+(.*)$/.exec(l);
  o+=m?wp(wr("•\t"+m[1]),{ind:360}):wp(wr(l));});return o;}
function tblW(s){if(!s.tbl||!s.tbl.length)return "";var g=[4536,4536],o="";
  if(String(s.tblTitre||"").trim())o+=wp(wr(s.tblTitre,{b:1}),{keep:1});
  var r=wrow(wth(g[0],"Paramètres",{jc:"center"})+wth(g[1],"Valeurs",{jc:"center"}),1);
  s.tbl.forEach(function(x){r+=wrow(wcell(g[0],wp(wr(x.p,{sz:20}),{af:0}))+wcell(g[1],wp(wr(x.v,{sz:20}),{af:0})));});
  return o+wtbl(g,r)+wp("",{af:0});}
function phW(t){
  var bd='<w:tcBorders>'+['top','left','bottom','right'].map(function(q){return '<w:'+q+' w:val="dashed" w:sz="8" w:space="0" w:color="7F8C8D"/>';}).join("")+'</w:tcBorders>';
  return wp('',{af:0})+'<w:tbl><w:tblPr><w:tblW w:w="9072" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="9072"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="3969" w:hRule="atLeast"/></w:trPr>'
   +wcell(9072,wp(wr(t||"Espace réservé – Photo",{i:1,c:"7F8C8D"}),{jc:"center",af:0}),{bd:bd})+'</w:tr></w:tbl>'+wp('',{af:0});}
function itemsW(items){var o="";photoLignes(items).forEach(function(g){
  if(g.row){o+=wimgRow(g.row,photoAl(g.row[0].it));return;}   /* photos côte à côte : même ligne que l'aperçu */
  var it=g.it;
  if(it.t==="img"&&it.img){var k=photoK(it);o+=wp("",{pb:1,af:0})+wimgOf(it.img,590*k,740*k,photoAl(it));}
  else if(it.t==="text")o+=txtW(it.v);});return o;}
/* Une ligne de photos : un seul paragraphe, les images à la suite, séparées par deux espaces */
function wimgRow(L,jc){var runs=L.map(function(p){IM.push(p.it.img.data);var x=wimg(IM.length-1,p.w*9525,p.h*9525,jc);return x.slice(x.indexOf("</w:pPr>")+8,x.lastIndexOf("</w:p>"));});
  return '<w:p><w:pPr><w:spacing w:before="120" w:after="120"/><w:jc w:val="'+(jc||"center")+'"/></w:pPr>'+runs.join('<w:r><w:t xml:space="preserve">  </w:t></w:r>')+"</w:p>";}
function wimgOf(c,mw,mh,jc){var z=imgSize(c,mw,mh);IM.push(c.data);return wimg(IM.length-1,z.w*9525,z.h*9525,jc);}

function embedState(imgs){
  if(typeof state==="undefined"||typeof SAVE_V==="undefined")return "";
  var idx=new Map();(imgs||[]).forEach(function(d,k){if(!idx.has(d))idx.set(d,k);});
  return JSON.stringify({app:"aai-rapports",v:SAVE_V,t:Date.now(),state:state},function(k,v){
    if(typeof v==="string"&&v.indexOf("data:image/")===0&&idx.has(v))return "@@IM:"+idx.get(v);
    return v;});
}

async function makeDocx(JSZipLib,tplB64,bodyXml,dateStr,imgs,total){
  // ouvre le modèle Word (un zip) en mémoire
  var zip=await JSZipLib.loadAsync(tplB64,{base64:true});
  var doc=await zip.file("word/document.xml").async("string");
  // on REMPLACE tout le corps du modèle par le contenu généré (bodyXml)
  doc=doc.replace(/<w:body>[\s\S]*?(<w:sectPr)/,function(m,s){return '<w:body>'+bodyXml+s;});
  doc=doc.replace(/w:top="1417"/,'w:top="1920"').replace(/w:bottom="1417"/,'w:bottom="2020"');
  /* page de garde sans en-tête numéroté : en-tête "première page" + pagination sur les autres */
  doc=doc.replace(/(<w:headerReference w:type="default" r:id="[^"]+"\/>)/,'$1<w:headerReference w:type="first" r:id="rIdAAIH2"/>');
  doc=doc.replace(/(<w:footerReference w:type="default" r:id="([^"]+)"\/>)/,'$1<w:footerReference w:type="first" r:id="$2"/>');
  doc=doc.replace("<w:docGrid","<w:titlePg/><w:docGrid");
  zip.file("word/document.xml",doc);
  var rels=await zip.file("word/_rels/document.xml.rels").async("string");
  var ct=await zip.file("[Content_Types].xml").async("string");
  var add='<Relationship Id="rIdAAIH2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header2.xml"/>';
  ct=ct.replace("</Types>",'<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>');
  // chaque photo est ajoutée dans le dossier word/media du zip + déclarée dans les fichiers de liens
  (imgs||[]).forEach(function(d,k){
    var m=/^data:image\/(\w+);base64,(.*)$/.exec(d),ext=m[1];
    zip.file("word/media/aai_img"+k+"."+ext,m[2],{base64:true});
    add+='<Relationship Id="rIdAAIImg'+k+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/aai_img'+k+'.'+ext+'"/>';
    if(ct.indexOf('Extension="'+ext+'"')<0)ct=ct.replace("<Default ",'<Default Extension="'+ext+'" ContentType="image/'+ext+'"/><Default ');
  });
  /* Données de l'application, invisibles dans Word : permettent de rouvrir ce .docx dans l'appli (bouton « Importer »).
     Les photos déjà présentes dans le document ne sont pas recopiées : on garde seulement leur numéro. */
  try{
    var emb=embedState(imgs);
    if(emb){
      var XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
      zip.file("customXml/aaiState.xml",XH+'<aai xmlns="urn:aai-rapports:state">'+X(emb)+'</aai>');
      zip.file("customXml/aaiStateProps.xml",XH+'<ds:datastoreItem ds:itemID="{6A1D0B3E-5E1F-4B7A-9C2D-0AA1B2C3D4E5}" xmlns:ds="http://schemas.openxmlformats.org/officeDocument/2006/customXml"><ds:schemaRefs><ds:schemaRef ds:uri="urn:aai-rapports:state"/></ds:schemaRefs></ds:datastoreItem>');
      zip.file("customXml/_rels/aaiState.xml.rels",XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/customXmlProps" Target="aaiStateProps.xml"/></Relationships>');
      add+='<Relationship Id="rIdAAIState" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/customXml" Target="../customXml/aaiState.xml"/>';
      ct=ct.replace("</Types>",'<Override PartName="/customXml/aaiStateProps.xml" ContentType="application/vnd.openxmlformats-officedocument.customXmlProperties+xml"/></Types>');
    }
  }catch(e){/* l'export Word ne doit jamais échouer à cause de cette étape */}
  zip.file("word/_rels/document.xml.rels",rels.replace("</Relationships>",add+"</Relationships>"));
  zip.file("[Content_Types].xml",ct);
  var p=dateStr.split("/"),hd=await zip.file("word/header1.xml").async("string"),n=0;
  hd=hd.replace(/<w:t>(XX|20XX)<\/w:t>/g,function(){var v=p[n++];return '<w:t>'+(v||"XX")+'</w:t>';});
  zip.file("word/header2.xml",hd);
  zip.file("word/_rels/header2.xml.rels",await zip.file("word/_rels/header1.xml.rels").async("string"));
  var R='<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:color w:val="555555"/><w:sz w:val="20"/></w:rPr>';
  var F=function(t,v){return '<w:r>'+R+'<w:fldChar w:fldCharType="begin"/></w:r><w:r>'+R+'<w:instrText xml:space="preserve"> '+t+' </w:instrText></w:r><w:r>'+R+'<w:fldChar w:fldCharType="separate"/></w:r><w:r>'+R+'<w:t>'+v+'</w:t></w:r><w:r>'+R+'<w:fldChar w:fldCharType="end"/></w:r>';};
  var pg='<w:p><w:pPr><w:pStyle w:val="En-tte"/><w:jc w:val="right"/></w:pPr><w:r>'+R+'<w:t xml:space="preserve">Page </w:t></w:r>'+F("PAGE","2")+'<w:r>'+R+'<w:t xml:space="preserve"> / </w:t></w:r>'+F("NUMPAGES",String(total||1))+'</w:p>';
  zip.file("word/header1.xml",hd.replace("</w:hdr>",pg+"</w:hdr>"));
  // on reconstruit le zip : c'est le fichier .docx final
  return zip.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",compression:"DEFLATE"});
}
