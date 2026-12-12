export function instaOutput(T,video=false){if(typeof document==='undefined')return {material:new T.MeshBasicMaterial({color:0xece8d9}),update(){}};const c=document.createElement('canvas');c.width=800;c.height=video?460:1400;const x=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;let last='';const text=(s,a,b,z=28,col='#244f46')=>{x.fillStyle=col;x.font=`500 ${z}px Arial`;x.fillText(s,a,b);};const rect=(a,b,w,h,col)=>{x.fillStyle=col;x.beginPath();x.roundRect(a,b,w,h,14);x.fill();};const names=['The big idea','Why it matters','Key terms','How it works','An example','The benefits','The trade-offs','Common mistakes','What to remember','The takeaway'];function art(i,a,b,w,h){x.save();x.translate(a,b);x.scale(w/300,h/150);x.beginPath();x.rect(0,0,300,150);x.clip();const grad=x.createLinearGradient(0,0,0,150);grad.addColorStop(0,'#d8e9df');grad.addColorStop(1,'#f4e7ca');x.fillStyle=grad;x.fillRect(0,0,300,150);
 const poly=(pts,col)=>{x.fillStyle=col;x.beginPath();pts.forEach((v,j)=>j?x.lineTo(...v):x.moveTo(...v));x.closePath();x.fill();};
 const circle=(a,b,r,col)=>{x.fillStyle=col;x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fill();};
 if([0,4,6,9].includes(i)){circle(235,35,17,'#f9e8b8');poly([[0,135],[75,40],[145,110],[215,50],[300,130]],'#8fae9f');poly([[0,150],[90,75],[165,145],[235,90],[300,145]],'#3e796c');poly([[72,43],[90,75],[106,95],[87,81]],'#eff2e3');poly([[0,150],[115,115],[169,139],[235,120],[300,145],[300,150]],'#c6d3b5');}
 else if(i===1){circle(150,63,44,'#ead9a3');circle(150,63,31,'#fff3b9');rect(131,103,38,12,'#9c8855');rect(137,118,26,8,'#4a6d5c');for(let j=0;j<8;j++){const aa=j*Math.PI/4;x.strokeStyle='#c0a865';x.lineWidth=3;x.beginPath();x.moveTo(150+Math.cos(aa)*53,63+Math.sin(aa)*53);x.lineTo(150+Math.cos(aa)*65,63+Math.sin(aa)*65);x.stroke();}}
 else if(i===2||i===8){for(let j=0;j<3;j++){rect(58+j*61,36+j*12,62,88,'#2e6e5c');rect(62+j*61,40+j*12,54,80,'#fcf4df');for(let k=0;k<4;k++)rect(70+j*61,56+j*12+k*12,37,3,'#a8b7a0');}}
 else if(i===3){for(let j=0;j<3;j++){circle(70+j*80,75,29,'#4f8a75');circle(70+j*80,75,12,'#e6e3c9');if(j<2)rect(99+j*80,71,22,7,'#b49c62');}}
 else if(i===5){for(let j=0;j<4;j++){rect(52+j*51,115-j*23,34,25+j*23,['#a6c3a6','#7ba78d','#4a8c73','#266b57'][j]);}x.strokeStyle='#c0a263';x.lineWidth=4;x.beginPath();x.moveTo(50,94);x.lineTo(220,20);x.stroke();}
 else {circle(140,65,39,'#b6cdb5');circle(140,65,27,'#eef2de');x.strokeStyle='#b59958';x.lineWidth=13;x.beginPath();x.moveTo(168,95);x.lineTo(205,134);x.stroke();}
 x.restore();}
function draw(s){const key=[s.phase,s.index,s.cards.map(v=>Math.round(v*4)),Math.round(s.video*40),Math.round(s.process*32),Math.round(s.fade*15)].join(':');if(key===last)return;last=key;rect(0,0,800,c.height,'#f3f0e4');
 // A sample illustrates the format while the actual lesson is being read.
 if(video&&s.phase<2){
  text('SAMPLE   /   01',35,58,28);
  art(0,35,80,730,278);
  text(names[0],35,421,42);
 }
 else if(video){text('OR / ONE EXPLAINER VIDEO',33,58,27);rect(30,85,740,280,'#d4e7d5');art(Math.floor(s.video*9),30,85,740,280);x.fillStyle='#fff8e5';x.beginPath();x.moveTo(378,258);x.lineTo(378,302);x.lineTo(417,280);x.fill();rect(35,392,730,8,'#bdccba');rect(35,392,730*s.video,8,'#377e69');text(s.phase===3?'Playing a simplified explanation':'Same source. Another way to learn.',35,443,23);}
 else {text('Instareadr',42,132,64);text('Large ideas. Simple learning.',44,188,28);text('10 Instagram-style sections',44,271,32);if(s.phase<2){
  rect(42,326,716,512,'#dfe9da');
  art(1,62,346,676,336);
  text('SAMPLE   /   02',72,735,24);
  text(names[1],72,797,44);
  text(s.phase===0?'Reading your source…':'AI is distilling the lesson…',45,973,36);
  rect(45,1020,710,16,'#ccd6c6');
  rect(45,1020,710*s.process,16,'#3e8c72');
 }else {for(let i=0;i<10;i++){const a=42+(i%2)*370,b=320+Math.floor(i/2)*180;x.globalAlpha=s.cards[i];rect(a,b,345,161,s.index===i&&s.phase===2?'#c6dfc7':'#e3e8db');text(String(i+1).padStart(2,'0'),a+19,b+35,24);art(i,a+10,b+42,325,77);text(names[i],a+19,b+135,25);x.globalAlpha=1;}text(s.phase===3?'Or watch one short video →':'One section. One clear idea.',45,1285,28);}rect(280,1365,240,7,'#285747');}
 if(s.fade<1){x.fillStyle=`rgba(243,240,228,${1-s.fade})`;x.fillRect(0,video?80:290,800,c.height);}map.needsUpdate=true;}return {material:new T.MeshBasicMaterial({map,toneMapped:false}),update:draw};}
