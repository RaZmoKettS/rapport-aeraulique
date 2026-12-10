/* Rapport de mesure (arrêté 1987) : parties de base, types de contrôle, état du rapport */
/* ===== Générateur de rapport de mesure aéraulique – AAI (même principe que le générateur de DOE) =====
   state = toutes les données ; renderEditor() = formulaire ; renderPreview() = pages A4 ; exportWord() = .docx.
   Une PARTIE = un titre + une liste de BLOCS (h, text, kv, table, lines, items). Tout s'ajoute, se déplace, se supprime. */
"use strict";
var BLUE="4A7EBB",CAP=860,PM={},NP=1,IM=[],TB={},B="border:1px solid #000;",Z="[________]",ZL="[________________________]";
function C(l,o,x){x=x||{};x.l=l;x.o=(o||[]).map(function(t){return {l:t,c:false,f:1};});if(x.v==null)x.v="";return x;}
function H(v){return {t:"h",v:v};}
function T(v,st){return {t:"text",v:v,st:st||""};}
function KV(c,r,nb){return {t:"kv",cols:c,rows:r,nb:nb?1:0};}
function TBL(c,r,w){return {t:"table",cols:c,rows:r,w1:w||0};}
function LN(l,n){return {t:"lines",l:l,n:n,v:""};}
function IT(a){return {t:"items",items:a};}
function R(n,r){var o=[];for(var i=0;i<n;i++)o.push(r.slice());return o;}
var CONF=["Paramètres à contrôler","Valeur de référence","Valeur mesurée","Suit les exigences"];
var INSTR=["Type d'appareil","Référence (marque, modèle, n° de série)","Certificat d'étalonnage (n°, date)"];
/* ---- Parties de base (modifiez les textes ici, puis F5) ---- */
function SG(){return {t:"sign",date:new Date().toISOString().slice(0,10),box:1,img:null};}
function MACH(){return {t:"mach",name:"",rows:[1,2,3,4].map(function(i){return {n:String(i),q:"",qr:"",v:"",vr:"",p:"",pr:"",ok:""};})};}
var BASE={
 ident:{titre:"IDENTIFICATION ET OBJET DU CONTRÔLE",fixed:true,req:true,pb:true,blocks:[
  KV(2,[C("Date",[],{v:"{date}"}),C("Opérateur",[],{v:"{operateur}"}),C("Site",[],{v:"{site}"}),C("Responsable",[],{v:"{responsable}"})]),
  KV(1,[C("Nature de l'intervention",["Établissement du **Dossier de Valeurs de Référence** (Art. 2a)","**Contrôle Annuel** (Art. 3.2 ou Art. 4.2.a)"],{nl:1})])]},
 schemas:{titre:"IMPLANTATION ET REPÉRAGE DES POINTS DE MESURE (SCHÉMAS)",req:true,blocks:[{t:"text",v:"Voici le schéma d'implantation de l'installation. Les points de mesure y sont repérés par un numéro, repris dans le tableau de relevé des mesures de la partie suivante.",st:"",lock:1},IT([])]},
 mesures:{titre:"RELEVÉ DES NOUVELLES MESURES (RÉSEAU ET CAPTAGES)",req:true,blocks:[
  T("Reportez ici les mesures effectuées pour chaque point numéroté sur le schéma.","i"),
  MACH()]},
 instr:{titre:"INSTRUMENTS DE MESURE ET CERTIFICATS D'ÉTALONNAGE",blocks:[
  T("Appareils utilisés pour ce contrôle. Importez le certificat d'étalonnage de chaque appareil (PDF ou photo) : ses pages sont ajoutées à la suite du rapport.","i"),
  TBL(INSTR,R(3,[Z,Z,Z]),26),IT([])]},
 concl:{titre:"CONCLUSION, ENTRETIEN ET RESPECT DES EXIGENCES",req:true,blocks:[
  T("**Rappel réglementaire (Art. 5) :** Les présents contrôles périodiques ne dispensent pas le chef d'établissement de l'entretien, du nettoyage de l'installation et du remplacement des éléments défectueux."),
  T("Bilan de l'installation :","b"),
  KV(1,[C("",["L'installation **SUIT les exigences** de l'Arrêté du 08/10/1987.","L'installation **NE SUIT PAS les exigences** de l'Arrêté du 08/10/1987 (voir observations et actions correctives)."],{ti:"Bilan de l'installation"})],1),
  LN("Observations et actions correctives nécessaires :",6),
  SG()]},
 cta:{titre:"ANNEXE INTERNE : RELEVÉ DE FONCTIONNEMENT CTA (DOUBLE FLUX)",pb:true,blocks:[
  T("Cette section est destinée au suivi interne de maintenance et des performances de la Centrale de Traitement d'Air (référence schéma : Échangeur à plaques / Registre By-pass).","i"),
  KV(1,[C("Identification de la CTA",[],{v:ZL})],1),
  TBL(["Point de mesure (flux)","Débit Q (m³/h)","Vitesse V (m/s)","Température T° (°C)"],[
   ["**1. AIR NEUF** (Prise d'air extérieur)",Z,Z,Z],["**2. SOUFFLAGE** (Sortie échangeur vers locaux)",Z,Z,Z],
   ["**3. REPRISE** (Extraction depuis les locaux)",Z,Z,Z],["**4. REJET** (Sortie échangeur vers extérieur)",Z,Z,Z]],22),
  LN("Observations sur l'état de la CTA (filtres, courroies, moteurs, état de l'échangeur) :",4),
  T("Relevés d'ambiance (dans le local / zone occupée)","b"),
  TBL(["Local / Zone de travail","Température ambiante T° (°C)","Vitesse d'air ressentie V (m/s)","Débit Q (m³/h)"],R(2,[ZL,Z,Z,Z]),34),
  LN("Observations sur l'état de la CTA (filtres, courroies…) et le ressenti en salle :",4)]}
};
/* Côté électrique réutilisable (intensité des 3 phases + paramètres du variateur) : lib = ventilateur concerné */
function ELEC(lib){var r=[
 H("Côté électrique : "+lib+" (tri-phasé)"),
 TBL(CONF,[["Intensité absorbée – phase L1",Z+" A",Z+" A","☐ OUI ☐ NON"],["Intensité absorbée – phase L2",Z+" A",Z+" A","☐ OUI ☐ NON"],["Intensité absorbée – phase L3",Z+" A",Z+" A","☐ OUI ☐ NON"]],34),
 H("Côté électrique : paramètres du variateur de fréquence (si le ventilateur en possède un)"),
 TBL(["Paramètre du variateur","Valeur de référence / consigne","Valeur relevée"],[["Fréquence de sortie",Z+" Hz",Z+" Hz"],["Tension de sortie",Z+" V",Z+" V"],["Intensité de sortie",Z+" A",Z+" A"],["Vitesse de rotation",Z+" tr/min",Z+" tr/min"],["Puissance absorbée",Z+" kW",Z+" kW"]],34)];
 r[1].ti="Intensité des 3 phases (tri-phasé)";r[3].ti="Paramètres du variateur de fréquence";return r;}
/* ---- Types de contrôle (cases à cocher) : chacun ajoute sa partie ---- */
var TYPES=[
 {k:"non",l:"Locaux à pollution non spécifique",tag:"Art. 3",titre:"LOCAUX À POLLUTION NON SPÉCIFIQUE (Article 3)",blocks:[
  TBL(CONF,[["Débit global minimal d'air neuf",Z+" m³/h",Z+" m³/h","☐ OUI ☐ NON"],["Débit minimal d'air neuf par local",Z+" m³/h",Z+" m³/h","☐ OUI ☐ NON"]],34)].concat(ELEC("ventilateur de soufflage / d'extraction"),[
  KV(1,[C("Contrôle des filtres installés",["OUI","NON"],{nl:1,v:"Classe d'efficacité : [_____] │ Perte de charge initiale : [____] Pa │ Max admise : [____] Pa │ **Relevée :** [____] Pa. Filtres de rechange adaptés (dimensions, efficacité) ?"}),
   C("Examen visuel des équipements (Art. 3.2)",["OK","À nettoyer/réparer"],{nl:1,v:"État des gaines, ventilateurs, systèmes d'introduction/extraction :"}),
   C("Examen mécanique des équipements",["OK","À nettoyer/réparer"],{nl:1,v:"État des systèmes de traitement de l'air (humidificateur, batterie) :"})])])},
 {k:"spec",l:"Locaux à pollution spécifique",tag:"Art. 4",titre:"LOCAUX À POLLUTION SPÉCIFIQUE (Article 4)",blocks:[
  KV(1,[C("Polluant(s) représentatif(s)",[],{v:ZL})],1),
  H("Mesures globales de l'installation"),
  TBL(CONF,[["Débit global d'air extrait",Z+" m³/h",Z+" m³/h","☐ OUI ☐ NON"]],34),
  ].concat(ELEC("ventilateur d'extraction"),[
  KV(1,[C("Examen visuel des équipements (Annuel - Art. 4.2.a)",["OK","Action requise"],{nl:1,v:"État des systèmes de captage, gaines, dépoussiéreurs, épurateurs, apport d'air de compensation :"}),
   C("Systèmes de surveillance",["OK","Défaut constaté"],{nl:1,v:"Contrôle de l'état et du bon fonctionnement :"})])])},
 {k:"rec",l:"Locaux avec système de recyclage",tag:"Art. 4.2.b",titre:"LOCAUX AVEC SYSTÈME DE RECYCLAGE",blocks:[
  H("Cas spécifique : présence d'un système de recyclage (contrôle semestriel – Art. 4.2.b)"),
  T("- Débit d'air neuf introduit : **"+Z+" m³/h**\n- Concentration en polluants/poussières dans l'atelier : **"+Z+"**\n- Concentration en polluants/poussières dans les gaines de recyclage/rejet : **"+Z+"**")].concat(ELEC("ventilateur de recyclage / d'extraction"),[
  KV(1,[C("",["OK","Défaut constaté"],{ti:"Systèmes de surveillance",v:"Contrôle de tous les systèmes de surveillance mis en œuvre."})],1),
  LN("Note :",2)])}
];
(function(){var all=Object.keys(BASE).map(function(k){return BASE[k];}).concat(TYPES);
 all.forEach(function(d){d.blocks.forEach(function(b){if(b.t==="table")b.rows=b.rows.map(function(r){return r.map(function(v){return v===""?"[________]":v;});});});});
 
 BASE.cta.blocks[2].ti="Mesures par flux";BASE.cta.blocks[5].ti="Relevés d'ambiance";
 TYPES[0].blocks[0].ti="Débits d'air neuf";TYPES[1].blocks[2].ti="Débit global d'air extrait";
 BASE.instr.blocks[1].ti="Appareils de mesure et certificats d'étalonnage";BASE.instr.blocks[2].ti="Certificats d'étalonnage (PDF / photos)";})();
var NEWB={mach:function(){return MACH();},h:function(){return H("Nouveau sous-titre");},text:function(){return T("");},kv:function(){return KV(2,[C("Champ",[],{v:Z})]);},
 table:function(){return TBL(["Désignation","Valeur mesurée","Observation"],R(3,[Z,Z,Z]));},lines:function(){return LN("Observations :",4);},items:function(){return IT([]);}};
var AB=[["items","+ Photo / schéma"]];
/* ---- L'ÉTAT : toute la mémoire du programme ---- */
var state={info:{titre:"Rapport de mesure aéraulique et de contrôle périodique",sous:"Conforme aux articles 3, 4 et 5 de l'Arrêté du 8 octobre 1987 (modifié par l'arrêté du 20 décembre 2021) relatif au contrôle périodique des installations d'aération et d'assainissement des locaux de travail.",client:"",affaire:"",site:"",operateur:"",responsable:"",date:new Date().toISOString().slice(0,10)},
 mode:"mesure",toc:true,order:[],on:{},secs:{},types:{non:false,spec:false,rec:false}};
function mk1(id,d,tag){var S=state.secs[id]={titre:d.titre,blocks:JSON.parse(JSON.stringify(d.blocks)),pb:!!d.pb,tag:tag||"",fixed:!!d.fixed,req:!!d.req};S.o=S.titre+JSON.stringify(S.blocks);state.on[id]=true;}
["ident","schemas","mesures","instr","concl","cta"].forEach(function(k){mk1(k,BASE[k]);state.order.push(k);});
function syncType(k,on){var d=TYPES.filter(function(t){return t.k===k;})[0],id="t_"+k,O=state.order;
 if(on){if(state.secs[id])return;mk1(id,d,k);var i=O.indexOf("ident")+1;while(O[i]&&/^t_/.test(O[i]))i++;O.splice(i,0,id);}
 else if(state.secs[id]){var S=state.secs[id];
  if(S.o===S.titre+JSON.stringify(S.blocks)||confirm("La partie « "+S.titre+" » a été modifiée. La supprimer quand même ?")){O.splice(O.indexOf(id),1);delete state.secs[id];delete state.on[id];}else state.types[k]=true;}}
