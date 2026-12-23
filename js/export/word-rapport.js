/* Export Word : conversion des parties et blocs en XML Word */
/* ---- Export Word : mêmes blocs -> XML Word (le modèle AAI fournit en-tête, pied de page, styles) ---- */
function mr(t,o){o=o||{};return F(t).split(/\*\*/).map(function(x,i){return x===""?"":wr(x,{b:o.b||i%2===1,i:o.i,c:o.c,sz:o.sz});}).join("");}
function tW(t,st){var o="";String(t||"").split(/\r?\n/).forEach(function(l){var m=/^\s*[-–•]\s+(.*)$/.exec(l),z={b:st==="b",i:st==="i"};
 o+=m?wp(wr("•\t")+mr(m[1],z),{ind:360}):wp(mr(l,z));});return o;}
function kvX(r){var z={sz:20},os=(r.o||[]).map(function(x){return mr((x.c?"☒ ":"☐ ")+x.l,z);}),sp=wr("    ",z),out="",lead=r.l&&!r.nl?wr(r.l+" : ",{b:1,sz:20}):"";
 if(r.l&&r.nl)out+=wp(wr(r.l+" :",{b:1,sz:20}),{af:20});
 if(r.v||!os.length)out+=wp(lead+mr(r.v,z)+(os.length?sp+os.join(sp):""),{af:20});
 else os.forEach(function(x,i){out+=wp((i?"":lead)+x,{af:20});});
 return out;}
function kvW(b){var c=+b.cols||1,w=Math.floor(9072/c),g=[],rs="",i,j,r,cs,
 bd=b.nb?"<w:tcBorders>"+["top","left","bottom","right"].map(function(q){return "<w:"+q+' w:val="nil"/>';}).join("")+"</w:tcBorders>":"";
 for(j=0;j<c;j++)g.push(w);
 for(i=0;i<b.rows.length;i+=c){cs="";for(j=0;j<c;j++){r=b.rows[i+j];cs+=wcell(w,r?kvX(r):wp("",{af:0}),{va:"top",bd:bd});}rs+=wrow(cs);}
 return wtbl(g,rs)+wp("",{af:0});}
function tbW(b){var g=widths(b).map(function(x){return Math.round(9072*x/100);}),rs=(b.title?wrow(wth(9072,F(b.title).replace(/\*\*/g,""),{span:b.cols.length}),1):"")+wrow(b.cols.map(function(c,q){return wth(g[q],F(c).replace(/\*\*/g,""));}).join(""),1);
 b.rows.forEach(function(r){rs+=wrow(r.map(function(v,q){return wcell(g[q],wp(mr(v,{sz:20}),{jc:q?"center":"left",af:0}));}).join(""));});
 return wtbl(g,rs)+wp("",{af:0});}
function lnW(b){var o=wp(mr(b.l,{b:1}),{keep:1,bf:120,af:40});if(String(b.v||"").trim())return o+tW(b.v);
 for(var i=0;i<(+b.n||0);i++)o+='<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="808080"/><w:between w:val="single" w:sz="4" w:space="1" w:color="808080"/></w:pBdr><w:spacing w:before="200" w:after="0"/></w:pPr></w:p>';
 return o;}
function buildWordXml(){var o="",I=state.info;IM=[];
 function H1(n,t,pb){return wp(wr(n+"\t",{b:1,c:BLUE,sz:26})+wr(t,{b:1,c:BLUE,sz:26,u:1}),{style:"Titre1",keep:1,pb:pb,bf:280,af:160,tabs:'<w:tabs><w:tab w:val="left" w:pos="450"/></w:tabs>'});}
 function H2(n,t){return wp(wr(n+"\t"+t,{b:1,c:BLUE,sz:24}),{style:"Titre2",keep:1,bf:160,af:80,tabs:'<w:tabs><w:tab w:val="left" w:pos="567"/></w:tabs>'});}
  if(state.mode==="interv")o+=coverW();else{String(I.titre).split(/\r?\n/).filter(function(x){return x.trim();}).forEach(function(x,k){o+=wp(wr(x.toUpperCase(),{b:1,i:1,c:BLUE,sz:40}),{jc:"center",bf:k?160:2400,af:0});});
 if(I.sous.trim())o+=wp(wr(I.sous,{i:1,sz:20}),{jc:"center",bf:200,af:240});
 if(I.client)o+=wp(wr(I.client,{b:1,i:1,c:BLUE,sz:26}),{jc:"right",af:60});
 o+=garde2W();}   /* réf. dossier et projet en bas de la page de garde : rapport-intervention.js */
 var p2=page2W();o+=p2;   /* réf. dossier et projet repris en haut de la 2e page */
 if(state.toc){o+=wp(wr("SOMMAIRE",{b:1,c:BLUE,sz:44}),{jc:"center",pb:!p2,bf:p2?300:600,af:600});p2="";tocEntries().forEach(function(e){var l1=e.l===1;
  o+=wp(wr(e.n+"\t"+e.t+"\t"+(PM[e.id]||""),{sz:19,b:l1}),{tabs:'<w:tabs><w:tab w:val="left" w:pos="'+(l1?567:1000)+'"/><w:tab w:val="right" w:leader="dot" w:pos="9072"/></w:tabs>',bf:120,af:120,ind:l1?0:283,hang:0});});}
 secList().forEach(function(sc){var S=state.secs[sc.k],n=sc.n,j=0;o+=H1(n+".",ttl(sc.k),n===1&&p2?0:S.pb||n===1);
  S.blocks.forEach(function(b){
   if(isH(b)){o+=H2(n+"."+(++j),HT(b));if(b.t==="mach")o+=tbW(machTbl(b));if(b.t==="chk")o+=tbW(chkTbl(b));}else if(b.t==="cmp")o+=cmpTbls(b).map(tbW).join("");else if(b.t==="perio")o+=tbW(perioTbl(b));else if(b.t==="ctrl")o+=ctrlBlocks(b).map(function(x){return x.t==="table"?tbW(x):tW(x.v,x.st);}).join("");else if(b.t==="filt"){o+=tbW(filtTbl(b));if(b.items.length)o+=wp(wr("Photo du manomètre :",{b:1}),{keep:1})+itemsW(b.items);}else if(b.t==="synth")o+=synthW();else if(b.t==="text")o+=tW(b.v,b.st);else if(b.t==="kv")o+=kvW(b);
   else if(b.t==="table")o+=tbW(b);else if(b.t==="lines")o+=lnW(b);else if(b.t==="items")o+=itemsW(b.items);else if(b.t==="sign")o+=signW(b);});});
 return o+wp("",{af:0});}
