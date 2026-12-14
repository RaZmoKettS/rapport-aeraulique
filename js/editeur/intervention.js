/* ==========================================================================
   RAPPORT D'INTERVENTION — ÉDITEUR (formulaire)
   Cartes de saisie des vérifications, mesures, périodicité ; boutons d'actions ;
   sélecteur de type / cas ; annuler / rétablir.
   ========================================================================== */
function itvEd(sid,i,b){var p="secs."+sid+".blocks."+i,A=function(a,x,y){return ' data-act="'+a+'" data-k="'+sid+'" data-i="'+i+'"'+(x!=null?' data-j="'+x+'"':"")+(y!=null?' data-m="'+y+'"':"")+">";},h,
 ni=function(f,v,ph,txt){return '<input type="text"'+(txt?"":' inputmode="decimal"')+' enterkeyhint="next" data-p="'+f+'" value="'+esc(v)+'" placeholder="'+ph+'">';},
 nm=function(f,v,ph,del){return '<div class="ph"><input type="text" style="width:auto;flex:1;text-align:left" data-p="'+f+'" value="'+esc(v)+'" placeholder="'+ph+'"><button class="del"'+A(del[0],del[1])+"✕</button></div>";},
 bt=function(c,a,t,x,y){return '<button class="'+c+'"'+A(a,x,y)+t+"</button>";};
 if(b.t==="synth")return '<div class="card"><b>Synthèse des défauts</b><div class="hint">Tableau généré automatiquement : points « Défaut » des vérifications. Rien à saisir.</div></div>';

 if(b.t==="perio"){h='<div class="card"><b>Tableau de périodicité</b><div class="hint">Cochez la fréquence de chaque opération : hebdomadaire, mensuelle, trimestrielle, annuelle.</div>';
  b.rows.forEach(function(r,j){var q=p+".rows."+j+".";
   h+='<div class="pt">'+nm(q+"o",r.o,"Opération",["prdel",j])+'<div style="margin-top:6px">'+ni(q+"a",r.a,"Appareil (facultatif)",1)+'</div><div class="row" style="justify-content:flex-start;gap:6px;margin-top:6px">'
    +[["H","Hebdo"],["M","Mensuel"],["T","Trim."],["A","Annuel"]].map(function(f){return bt("seg"+(r.p.indexOf(f[0])>-1?" on":""),"pset",f[1],j,f[0]);}).join("")+"</div></div>";});
  return h+menuOperations(sid,i)+'<div class="row" style="justify-content:flex-start">'+bt("sec","pradd","+ Opération vide")+"</div></div>";}   /* menuOperations : base-donnees-ecran.js */

 if(b.t==="chk"){var n=b.rows.length,ok=b.rows.filter(function(r){return r.s==="OK";}).length,ko=b.rows.filter(function(r){return r.s==="KO";}).length,na=b.rows.filter(function(r){return r.s==="NA";}).length,op=b.open!==false;
  h='<div class="card"><div class="mh"'+A("mtoggle")+'<span class="ar">'+(op?"▾":"▸")+"</span><b>"+esc(b.name||"Équipement")+'</b><span class="bd'+(ko?" ko":(n&&ok+na===n?" full":""))+'">'+(ok+ko+na)+"/"+n+(ko?" · "+ko+" défaut"+(ko>1?"s":""):"")+"</span></div>";
  if(!op)return h.replace('</span></div>','</span><button class="del mh-del"'+A("bdel")+'✕</button></div>')+"</div>";   /* ✕ : supprimer l'équipement sans l'ouvrir */
  h+="<label>Équipement</label>"+inp(p+".name",b.name,"text","ex. Groupe CTA 101");
  b.rows.forEach(function(r,j){var q=p+".rows."+j+".";
   h+='<div class="pt">'+nm(q+"l",r.l,"Point de contrôle",["crdel",j])
    +'<div class="row" style="justify-content:flex-start;gap:6px;margin-top:6px">'+bt("seg"+(r.s==="OK"?" on":""),"cset","Correct",j,"OK")+bt("seg"+(r.s==="KO"?" on no":""),"cset","Défaut",j,"KO")+bt("seg"+(r.s==="NA"?" on na":""),"cset","N/A",j,"NA")+"</div>"
    +(b.hasSit?'<div style="margin-top:6px"><input type="text" list="sitl" data-p="'+q+'sit" value="'+esc(r.sit||"")+'" placeholder="Situation (Intérieur / Extérieur)"></div>':"")
    +(b.hasVal?'<div style="margin-top:6px">'+ni(q+"v",r.v,"Valeur relevée (ex. 25 A)",1)+"</div>":"")
    +'<div style="margin-top:6px">'+ni(q+"o",r.o,"Observation",1)+"</div></div>";});
  return h+'<div class="row" style="justify-content:flex-start;flex-wrap:wrap">'+bt("exp","call","✔ Tout correct")+bt("sec","cclean","🧹 Retirer les points non vérifiés")+bt("sec","cradd","+ Point")+bt("sec","cval",b.hasVal?"− Valeur":"+ Valeur")+bt("sec","csit",b.hasSit?"− Situation":"+ Situation")+bt("sec","bdup","⧉ Dupliquer")+bt("del","bdel","✕ Supprimer")+"</div></div>";}

 cmpY(b);
 h='<div class="card"><b>Mesures de débit</b><div class="hint">Q (m³/h) = V × π × Ø² / 4 × 3600, calculé automatiquement. Un Ø vide reprend celui de l\'année précédente. (5 années maximum conseillées.)</div>'
  +'<div class="row" style="justify-content:flex-start;gap:6px;flex-wrap:wrap"><span>Années</span>'+b.years.map(function(y,k){return '<input type="text" inputmode="numeric" style="width:70px" data-p="'+p+".years."+k+'" value="'+esc(y)+'">';}).join("")
  +'</div>';
 b.rows.forEach(function(r,j){var q=p+".rows."+j+".";
  h+='<div class="pt">'+nm(q+"m",r.m,"Machine / point (ex. P1 ou Fanuc)",["cmdel",j])+'<div class="pg"><span></span><span class="c">Ø gaine<small>mm</small></span><span class="c">Vitesse<small>m/s</small></span>'
   +r.y.map(function(c,k){return '<span class="l">'+esc(b.years[k])+"</span>"+ni(q+"y."+k+".d",c.d,"Ø")+ni(q+"y."+k+".v",c.v,"V");}).join("")+"</div></div>";});
 return h+'<div class="row" style="justify-content:flex-start;flex-wrap:wrap">'+bt("sec","cmadd","+ Machine / point")+bt("sec","cmyadd","+ Année")+(b.years.length>1?bt("sec","cmydel","− Plus ancienne année"):"")+"</div></div>";}

/* Liste des modèles (partie « Vérifications ») */
function extraBar(k){if(k!=="i_verif")return "";
 return '<div class="row" style="justify-content:flex-start;flex-wrap:wrap;margin-bottom:6px"><select id="chkpre" style="width:auto;flex:1">'+Object.keys(PRE).map(function(x){return '<option value="'+x+'">'+esc(PRE[x][0])+"</option>";}).join("")+'</select><button class="exp" data-act="chkadd" data-k="'+k+'">+ Ajouter</button></div>';}

/* Actions des boutons (appelée par le gestionnaire de clics principal) */
function itvAct(a,d,S,L,K,i,j){
 if(a==="cset")K.rows[j].s=K.rows[j].s===d.m?"":d.m;
 else if(a==="crdel"||a==="cmdel"||a==="prdel")K.rows.splice(j,1);
 else if(a==="cradd")K.rows.push({l:"",sit:"",s:"",v:"",o:""});
 else if(a==="call")K.rows.forEach(function(r){if(!r.s)r.s="OK";});
 else if(a==="cclean"){var vide=K.rows.filter(function(r){return !r.s;}).length;
   if(!vide){alert("Tous les points ont déjà un état (Correct / Défaut / N/A).");return false;}
   if(vide===K.rows.length){alert("Aucun point n'est encore renseigné : rien n'est retiré.\nChoisissez d'abord Correct / Défaut / N/A pour les points à vérifier.");return false;}
   if(!confirm("Retirer les "+vide+" point(s) sans état (ni Correct, ni Défaut, ni N/A) de « "+(K.name||"cet équipement")+" » ?"))return false;
   K.rows=K.rows.filter(function(r){return !!r.s;});}
  else if(a==="cval")K.hasVal=!K.hasVal;
 else if(a==="csit")K.hasSit=!K.hasSit;
 else if(a==="chkadd"){var el=document.getElementById("chkpre");S.blocks.forEach(function(x){if(x.t==="chk")x.open=false;});S.blocks.push(CHK(el?el.value:"libre"));}
 else if(a==="cmadd"){var c=S.blocks.filter(function(x){return x.t==="cmp";})[0];if(c)c.rows.push(cmpRow(c.years.length));}
 else if(a==="cmyadd"){K.years.push(String((parseInt(K.years[K.years.length-1],10)||new Date().getFullYear())+1));K.rows.forEach(function(r){r.y.push({d:"",v:""});});}
 else if(a==="cmydel"){if(K.years.length>1){K.years.shift();K.rows.forEach(function(r){r.y.shift();});}}
 else if(a==="pset"){var r=K.rows[j];r.p=r.p.indexOf(d.m)>-1?r.p.replace(d.m,""):r.p+d.m;}
 else if(a==="pradd")K.rows.push({o:"",a:"",p:""});
 else if(a==="mode")setMode(d.m,0,d.c);
 else if(a==="undo"||a==="redo"){hist(a);return false;}
 else return false;
 return true;}

/* Bandeau « Type de rapport » (fixe en haut : retour à l'accueil + cas d'installation) + libellés adaptés */
var _re=renderEditor;
renderEditor=function(){_re();var E=document.getElementById("editor"),I=state.info,iv=state.mode==="interv";
 if(iv){Array.prototype.forEach.call(E.querySelectorAll(":scope > fieldset"),function(f){var l=f.querySelector("legend");if(l&&l.textContent==="Type de locaux")f.remove();});
  ["info.sous","info.responsable"].forEach(function(q){var e=E.querySelector('[data-p="'+q+'"]');if(e){e.style.display="none";if(e.previousElementSibling)e.previousElementSibling.style.display="none";}});
  [["info.affaire","Référence AAI"],["info.operateur","Intervenant"]].forEach(function(x){var e=E.querySelector('[data-p="'+x[0]+'"]');if(e&&e.previousElementSibling)e.previousElementSibling.textContent=x[1];});}
 var bt=function(on,a,t,x){return '<button class="seg'+(on?" on":"")+'" style="flex:1;min-height:50px" data-act="mode" data-m="'+a+'"'+(x?' data-c="'+x+'"':"")+">"+t+"</button>";};
 E.insertAdjacentHTML("afterbegin",'<fieldset style="position:sticky;top:0;z-index:5;border-color:#1f4e79"><legend>Type de rapport</legend><div class="row typebar-row"><button class="sec tb-back" type="button" data-act="home">← Accueil</button><div class="tb-cur"><b>'+(iv?"🔧 Rapport d\'intervention":"📏 Rapport de mesure")+"</b><small>"+(iv?"maintenance":"arrêté 1987")+"</small></div></div>"
  +(iv?'<div class="sub">Cas d\'installation</div><div class="row" style="gap:6px">'+CAS.map(function(x){return bt(state.cas===x[0],"interv",x[1],x[0]);}).join("")+'</div><label>Nature de l\'intervention (page de garde)</label><input type="text" list="itvl" data-p="info.interv" value="'+esc(I.interv||"")+'"><datalist id="itvl"><option value="Contrôle périodique annuel (arrêté 1987)"><option value="Maintenance préventive"><option value="Maintenance curative"><option value="Mise en service"><option value="Remise en service"><option value="Contrôle de performances"><option value="Dépannage"></datalist>':"")
  +'<datalist id="sitl"><option value="Intérieur"><option value="Extérieur"><option value="Ext/intérieur"></datalist></fieldset>');};

/* ---- Annuler / rétablir (15 dernières étapes, en mémoire) ---- */
var HS=[],HI=-1,HTM=null,HL=false;
function hbtn(){var u=document.getElementById("bun"),r=document.getElementById("bre");if(u)u.disabled=HI<1;if(r)r.disabled=HI>=HS.length-1;}
function hpush(){HTM=null;var j=JSON.stringify(state);if(HI>=0&&HS[HI]===j)return;HS=HS.slice(0,HI+1);HS.push(j);if(HS.length>15)HS.shift();HI=HS.length-1;hbtn();}
function hist(a){if(HTM){clearTimeout(HTM);hpush();}var n=HI+(a==="undo"?-1:1);if(n<0||n>=HS.length)return;HI=n;var o=JSON.parse(HS[n]);HL=true;Object.keys(state).forEach(function(k){delete state[k];});Object.assign(state,o);renderEditor();renderPreview();HL=false;hbtn();}
var _rp2=renderPreview;renderPreview=function(){_rp2();if(!HL){clearTimeout(HTM);HTM=setTimeout(hpush,500);}};

