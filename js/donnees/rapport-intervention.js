/* ==========================================================================
   RAPPORT D'INTERVENTION — DONNÉES
   Modèles de vérification, parties par cas (huile / CTA / dépoussiéreur),
   calculs de débit, tableaux (vérifications, mesures, périodicité), page de garde.
   Pour ajouter un cas ou un modèle : modifier PRE, CAS, ITV_CAS ci-dessous.
   ========================================================================== */
var DEFSOUS=state.info.sous;
function isH(b){return b.t==="h"||b.t==="mach"||b.t==="chk";}

/* Modèles de vérification : [libellé de la liste, nom par défaut, colonne « valeur » ?, points de contrôle, colonne « situation » ?]
   Un point peut s'écrire « libellé|situation » pour pré-remplir la situation. */
var PRE={
 desh:["Déshuileur / séparateur d'huile","Déshuileur",0,["État général","Peinture","Éléments d'accès","Cartouches filtrantes","Boîtier de commande","Réseaux gaines + supports","Armoire de commande"]],
 vent:["Ventilateur","Ventilateur",1,["État général","Sens de rotation","Câblage","Puissance moteur","Tension d'alimentation","Intensité absorbée (A)","Vitesse de rotation (tr/min)","Fréquence de fonctionnement (Hz)","Couplage électrique","Supportage","Plots antivibratiles","Bruit","Vibrations","Manchette souple"]],
 cta:["Groupe CTA","Groupe CTA",0,["État général","Éléments de sécurité","Filtres","Bouton de commande","Échangeur","Gaines + supports","Commande électrique","Voyants","Câblage","Alimentation des différents organes","Autres organes de régulation"]],
 cab:["Ventilation de cabine (avec situation)","Ventilation cabine",0,["État général cabine|Intérieur","État général ventilateur|Extérieur","Plots anti-vibratiles sous ventilateur|Extérieur","Manchettes souples sur ventilateur|Extérieur","État général du caisson filtre|Extérieur","État et fonctionnement du pressostat|Extérieur","État général du réseau d'aspiration|Ext/intérieur","Changement des filtres dans le caisson|Extérieur","Nettoyage de la cabine (intérieur mur aspirant)|Intérieur"],1],
 depo:["Dépoussiéreur (avec situation)","Réseau dépoussiérage",0,["État général du dépoussiéreur|Extérieur","Contrôle du ventilateur|Extérieur","Contrôle des manches filtrantes|Extérieur","Fonctionnement du décolmatage|Extérieur","État général du réseau d'aspiration (flexible, suspension)|Intérieur","Clapet by-pass et clapets pneumatiques|Intérieur"],1],
 filt:["Filtre à manches / cartouches (générique)","Dépoussiéreur",1,["État général","Média filtrant","Décolmatage (air comprimé)","Électrovannes","Pression différentielle (Pa)","Trémie / bac de récupération","Étanchéité portes et joints","Manomètre / pressostat"]],
 capt:["Captage machine / réseau","Captage",0,["Raccordement machine","Registre / vanne","Gaines et supports","Flexibles","Étanchéité des assemblages"]],
 elec:["Armoire électrique / variateur","Armoire électrique",1,["État général","Protections / sectionneur","Fréquence variateur (Hz)","Voyants / défauts","Échauffements (visuel)","Serrage des connexions"]],
 libre:["Équipement personnalisé","",0,["État général"]]};
function CHK(k,nom){var p=PRE[k];return {t:"chk",name:nom==null?p[1]:nom,hasVal:!!p[2],hasSit:!!p[4],open:true,
 rows:p[3].map(function(x){var a=x.split("|");return {l:a[0],sit:a[1]||"",s:"",v:"",o:""};})};}

/* Mesures de débit : une ligne par machine / point, une colonne par année */
function cmpRow(n){var a=[];for(var i=0;i<n;i++)a.push({d:"",v:""});return {m:"",y:a};}
function CMP(n){var y=(new Date()).getFullYear(),Y=[];for(var i=n-1;i>=0;i--)Y.push(String(y-i));return {t:"cmp",years:Y,rows:[cmpRow(n)]};}
function cmpY(b){if(!b.years){b.years=[b.prev,b.cur];b.rows=b.rows.map(function(r){return {m:r.m,y:[{d:r.d0,v:r.v0},{d:r.d1,v:r.v1}]};});}return b;}

/* Tableau de périodicité : H = hebdo, M = mensuel, T = trimestriel, A = annuel */
var PER=[["Nettoyage pré-filtre métallique","Groupe HP","H"],["Vérification groupe, aspect général","","T"],["Vérification réseaux, tubes, raccords, flexibles","","A"],["Vérification fonctionnement turbine","","H"],["Vérification manchettes souples, plots anti-vibratiles","CTA","T"],["Vérification et changement pile de secours du régulateur","","A"],["Vérification des connexions électriques","","A"],["Vérification des éléments filtrants","","HMTA"],["Vérification aspect général des réseaux","Réseaux","A"],["Vérification fonctionnement des clapets sur réseaux","","M"],["Vérification et nettoyage des grilles de soufflage et de reprise","Grilles","T"],["Mesures aérauliques par personne compétente","","A"]];
function PERIO(){return {t:"perio",rows:PER.map(function(x){return {o:x[0],a:x[1],p:x[2]};})};}

/* Les 3 cas : ordre des parties et parties actives par défaut (les autres restent cochables) */
var CAS=[["huile","Brouillard d'huile"],["cta","CTA"],["poussiere","Dépoussiéreur"]];
var ITV_CAS={
 huile:{ord:["i_inst","i_verif","i_mes","i_app","i_act","i_bon","i_perio","i_concl"],on:["i_inst","i_verif","i_mes","i_app","i_concl"]},
 cta:{ord:["i_inst","i_verif","i_act","i_app","i_mes","i_bon","i_perio","i_concl"],on:["i_inst","i_verif","i_act","i_app","i_mes","i_bon","i_perio","i_concl"]},
 poussiere:{ord:["i_inst","i_verif","i_app","i_mes","i_act","i_bon","i_perio","i_concl"],on:["i_inst","i_verif","i_app","i_mes","i_concl"]}};
function tiB(b,t){b.ti=t;return b;}
function itvSecs(c){
 var verif={huile:[CHK("desh"),CHK("vent")],cta:[CHK("cta","Groupe CTA 1"),CHK("cta","Groupe CTA 2")],poussiere:[CHK("cab"),CHK("depo")]}[c].map(function(x){x.open=false;return x;}),
  pol={huile:"{{Brouillards d'huile}}",cta:ZL,poussiere:"{{Poussières}}"}[c],
  act=LN("Actions réalisées :",5);
 if(c==="cta")act.v="- Nettoyage des échangeurs\n- Changement des filtres\n- Acquittement des défauts\n- Remise en service\n- Mesures aérauliques";
 return {
 i_inst:{titre:"INSTALLATION ET PHOTOS",blocks:[IT([]),LN("Description de l'installation :",4)]},
 i_verif:{titre:c==="cta"?"ENTRETIEN DES CTA":"VÉRIFICATIONS PAR ÉQUIPEMENT",blocks:verif},
 i_act:{titre:"ACTIONS RÉALISÉES",blocks:[act]},
 i_mes:{titre:"TABLEAU DE MESURES",blocks:[CMP({huile:2,cta:1,poussiere:3}[c]),LN("Observations et analyse des écarts :",4)]},
 i_app:{titre:"APPAREILS DE MESURE ET CERTIFICATS D'ÉTALONNAGE",blocks:[KV(1,[C("Installation",[],{v:ZL}),C("Polluants spécifiques",[],{v:pol})],1),
   tiB(TBL(INSTR,[["Multimètre TESTO",Z,Z],["Anémomètre (sonde à fil chaud)",Z,Z],[Z,Z,Z]],26),"Appareils de mesure et certificats d'étalonnage"),
   tiB(IT([]),"Certificats d'étalonnage (PDF / photos)"),LN("Prises d'intensité des moteurs :",3)]},
 i_bon:{titre:"BON D'INTERVENTION",blocks:[IT([])]},
 i_perio:{titre:"CONTRÔLE ET PRÉCONISATIONS (PÉRIODICITÉ)",blocks:[PERIO()]},
 i_concl:{titre:"CONCLUSION ET PRÉCONISATIONS",blocks:[{t:"synth"},LN("Bilan et préconisations :",5),SG()]}};}

function setMode(m,force,cas){cas=cas||state.cas||"huile";
 if(m===state.mode&&(m!=="interv"||cas===state.cas))return;
 if(!force&&!confirm("Changer de type ou de cas ?\n\nLes parties du rapport en cours seront remplacées (l'en-tête est conservé).")){renderEditor();return;}
 state.mode=m;state.cas=cas;state.order=[];state.secs={};state.on={};state.types={non:false,spec:false,rec:false};
 if(m==="interv"){state.info.titre="RAPPORT D'INTERVENTION";state.info.sous="";if(!state.info.interv)state.info.interv="Maintenance préventive";
  var S=itvSecs(cas),C0=ITV_CAS[cas];C0.ord.forEach(function(k){mk1(k,S[k]);state.order.push(k);state.on[k]=C0.on.indexOf(k)>-1;});}
 else{state.info.titre="Rapport de mesure aéraulique et de contrôle périodique";state.info.sous=DEFSOUS;
  ["ident","schemas","mesures","instr","concl","cta"].forEach(function(k){mk1(k,BASE[k]);state.order.push(k);});}
 renderEditor();renderPreview();}

/* ---- Calculs : Q (m³/h) = V × π × Ø² / 4 × 3600 ---- */
function nf(x){return String(Math.round(x*10)/10).replace(".",",");}
function qc(d,v){d=parseFloat(String(d).replace(",","."));v=parseFloat(String(v).replace(",","."));return d>0&&v>=0?v*Math.PI*d*d/4e6*3600:null;}
/* Ø vide = Ø de l'année précédente (ou de la première année renseignée) */
function cmpQ(b,r){var d="",o=[];r.y.forEach(function(c){if(!d&&String(c.d).trim())d=c.d;});
 r.y.forEach(function(c){if(String(c.d).trim())d=c.d;o.push({d:d,v:c.v,q:qc(d,c.v)});});return o;}
/* Un tableau par machine : titre (nom de la machine) puis une ligne par année : Année | Ø gaine | V | Débit */
function nf0(x){return String(Math.round(x));}
function cmpTbls(b){cmpY(b);
 return b.rows.map(function(r){var c=cmpQ(b,r);
  return {t:"table",title:vv(r.m),w1:16,cols:["ANNEE","Ø Gaine (mm)","V (m/s)","Débit (m³/h)"],
   rows:c.map(function(x,k){return ["**"+(b.years[k]||"")+"**",String(x.d).trim()||"—",String(x.v).trim()||"—",x.q==null?"—":nf0(x.q)];})};});}
function chkTbl(b){var hv=!!b.hasVal,hs=!!b.hasSit;
 return {t:"table",w1:hv||hs?28:36,wl:28,cols:["Point de contrôle"].concat(hs?["Situation"]:[],hv?["Valeur relevée"]:[],["Correct","Défaut","Observation"]),
  rows:b.rows.map(function(r){var o=(r.s==="NA"?"N/A":"")+(r.s==="NA"&&r.o?" – ":"")+(r.o||"");
   return [r.l||"[_____]"].concat(hs?[r.sit||""]:[],hv?[r.v||""]:[],[r.s==="OK"?"x":"",r.s==="KO"?"**x**":"",o]);})};}
function perioTbl(b){return {t:"table",w1:38,cols:["Opérations","Appareil","Hebdo","Mensuel","Trimestriel","Annuel"],
 rows:b.rows.map(function(r){return [r.o||"[_____]",r.a||"—"].concat("HMTA".split("").map(function(k){return r.p.indexOf(k)>-1?"**x**":"";}));})};}

/* ---- Synthèse automatique des défauts ---- */
function synthRows(){var R=[];state.order.forEach(function(k){if(!state.on[k])return;state.secs[k].blocks.forEach(function(b){
  if(b.t==="chk")b.rows.forEach(function(r){if(r.s==="KO")R.push([b.name||"Équipement",r.l,r.o||"À préciser"]);});
  });});return R;}
function synthBlk(){var R=synthRows();return R.length?{t:"table",w1:26,cols:["Équipement / machine","Point","Constat"],rows:R}:null;}
function synthU(U,k,i){var s=synthBlk();if(s)tblU(U,s,"s"+k+"_"+i);else txtU(U,"Aucun défaut relevé lors des vérifications.");}
function synthW(){var s=synthBlk();return s?tbW(s):tW("Aucun défaut relevé lors des vérifications.");}

/* ---- Page de garde (aperçu et Word) ---- */
function coverU(U){var I=state.info,d=I.date?fmtDate(I.date):"",td='padding:4px 6px;',c=function(a,b){return '<td style="'+B+td+'"><b><i>'+a+'</i></b></td><td style="'+B+td+'"><i>'+esc(b||"")+"</i></td>";};
 U.push(blk('<p style="text-align:center;font-size:24pt;font-weight:bold;font-style:italic;color:#'+BLUE+';margin:140pt 0 0">'+esc(String(I.titre||"RAPPORT D'INTERVENTION").split(/\r?\n/)[0])+"</p>"));
 U.push(blk('<p style="text-align:center;font-size:20pt;font-weight:bold;font-style:italic;color:#'+BLUE+';margin:70pt 0 0">'+esc(I.interv||"")+"<br>"+d+"</p>"));
 U.push(blk('<table style="border-collapse:collapse;width:100%;table-layout:fixed;margin:150pt 0 0"><tr>'+c("Client",I.client)+c("Date",d)+"</tr><tr>"+c("Référence AAI",I.affaire)+c("Intervenant",I.operateur)+"</tr></table>"));}
function coverW(){var I=state.info,d=fmtDate(I.date),c=function(w,t,b){return wcell(w,wp(wr(t||"",{b:b,i:1,sz:20}),{af:0}));};
 return wp(wr(String(I.titre||"RAPPORT D'INTERVENTION").split(/\r?\n/)[0],{b:1,i:1,c:BLUE,sz:48}),{jc:"center",bf:2400,af:0})
  +wp(wr(I.interv||"",{b:1,i:1,c:BLUE,sz:40}),{jc:"center",bf:1400,af:0})+wp(wr(d,{b:1,i:1,c:BLUE,sz:40}),{jc:"center",af:0})+wp("",{bf:2600,af:0})
  +wtbl([1500,3036,1500,3036],wrow(c(1500,"Client",1)+c(3036,I.client)+c(1500,"Date",1)+c(3036,d))+wrow(c(1500,"Référence AAI",1)+c(3036,I.affaire)+c(1500,"Intervenant",1)+c(3036,I.operateur)))+wp("",{af:0});}
