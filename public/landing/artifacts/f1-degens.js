import {buildCircuit} from './f1-circuit.js';
import {medivoiceStudio} from './medivoice-studio.js';
import {raceMoment,driverPrice} from './f1-timing.js';
export function createArtifact(T){
 const {root,materials:m,mesh,box,disk,ball,line,finish,batch,texture}=medivoiceStudio(T),live=[];
 for(const [key,color] of Object.entries({carbon:0x18222b,asphalt:0x20272c,metal:0x9ba9af,cream:0xe4e9df,teal:0x17c9ba,red:0xe44b3f,gold:0xe4b75d,black:0x080c10,glass:0x18414c,light:0x70fff0}))m[key]=new T.MeshStandardMaterial({color,roughness:key==='metal'?.27:.48,metalness:['metal','teal','red','gold'].includes(key)?.65:.15});
 m.carbon.map=texture('cloth');m.asphalt.bumpMap=texture('stone');m.asphalt.bumpScale=.055;m.asphalt.bumpMap.repeat.set(18,18);m.asphalt.roughness=.95;m.carbon.roughness=.4;m.carbon.metalness=.4;m.light.emissive.setHex(0x24dfd0);m.light.emissiveIntensity=1.5;
 function group(x=0,y=0,z=0,p=root){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
 function round(w,h,d,x,y,z,key,p=root,r=.06){r=Math.min(r,w/2,h/2);const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);const o=mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:Math.min(.012,d*.2),bevelThickness:Math.min(.012,d*.2),bevelSegments:3,curveSegments:14}),key,p);o.position.set(x,y,z);return o;}
 function slab(w,d,h,x,y,z,key,p=root,r=.12){const o=round(w,d,h,x,y,z,key,p,r);o.rotation.x=-Math.PI/2;return o;}
 function text(txt,w,h,x,y,z,p=root,color='#f2e6c5',font='Arial'){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=Math.max(64,Math.round(1024*h/w));const cx=c.getContext('2d');cx.fillStyle=color;cx.font=`500 ${c.height*.7}px ${font}`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(txt,512,c.height/2,1000);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));o.position.set(x,y,z);p.add(o);return o;}
 function torus(r,t,x,y,z,key,p=root){const o=mesh(new T.TorusGeometry(r,t,6,40),key,p);o.position.set(x,y,z);return o;}


 // Machined carbon display with an illuminated seam and inset timing plaque.
 slab(14.3,8.5,.30,0,0,0,'carbon',root,.66);
 slab(14.32,8.52,.05,0,.30,0,'light',root,.66);
 slab(14.3,8.5,.20,0,.35,0,'carbon',root,.66);
 round(7.18,.45,.055,0,.28,4.24,'metal',root,.055);
 round(7.02,.39,.045,0,.28,4.30,'black',root,.04);
 text('T R A D E    T H E    G R I D',5.92,.33,0,.28,4.36,root,'#8ffff8');
 for(const x of [-3.31,3.31])ball(.045,x,.28,4.36,'metal');
 const {placeCar,groundCar,lights}=buildCircuit(T,{root,materials:m,mesh,box,ball,group,slab,text,live});
 function car(key){const g=group();
 // Lofted aerodynamic shell with a narrow nose and tapered engine cover.
 function shell(stations,key){const pos=[],ix=[],N=16;stations.forEach(([z,w,h,y])=>{for(let j=0;j<=N;j++){const a=j/N*Math.PI*2;pos.push(Math.cos(a)*w,y+Math.sin(a)*h,z);}});for(let i=0;i<stations.length-1;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;ix.push(a,a+1,b,a+1,b+1,b);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();mesh(geo,key,g);}
 shell([[-.78,.04,.045,.22],[-.50,.15,.11,.24],[-.22,.18,.15,.25],[.12,.15,.095,.22],[.43,.09,.07,.17],[.87,.065,.035,.13]],key);
 for(const x of [-.22,.22]){const pod=ball(.21,x,.17,-.18,key,g);pod.scale.set(.65,.58,1.7);box(.12,.06,.20,x,.22,-.20,'black',g);}
 box(.57,.035,1.20,0,.07,-.03,'carbon',g);
 for(let k=0;k<3;k++){const w=box(.90,.025,.065,0,.11+k*.035,.76+k*.07,key,g);w.rotation.x=-.13;box(.78,.024,.065,0,.44+k*.035,-.68+k*.06,key,g);}
 for(const x of [-.45,.45]){box(.025,.15,.25,x,.16,.84,key,g);box(.022,.20,.23,x*.86,.44,-.63,key,g);}
 for(const x of [-.40,.40])for(const z of [-.48,.49]){const wheel=disk(.20,.19,x,.20,z,'black',g);wheel.rotation.z=Math.PI/2;const rim=disk(.10,.195,x,.20,z,'metal',g);rim.rotation.z=Math.PI/2;
 for(const side of [-1,1]){const ring=torus(.155,.008,x+side*.098,.20,z,'gold',g);ring.rotation.y=Math.PI/2;}
 for(const dz of [-.12,.12])line([[0,.16,z+dz],[x,.20,z]],.014,'carbon',g);}
 const seat=ball(.14,0,.32,-.05,'black',g);seat.scale.set(.8,.45,1.5);ball(.075,0,.37,-.14,'cream',g);const visor=ball(.07,0,.38,-.10,'glass',g);visor.scale.set(1,.4,.6);
 line([[-.13,.34,-.28],[-.15,.47,-.03],[0,.49,.17],[.15,.47,-.03],[.13,.34,-.28]],.018,'carbon',g);box(.027,.18,.025,0,.40,.17,'carbon',g);
 for(const x of [-.22,.22]){box(.09,.035,.045,x,.36,.13,key,g);line([[x*.5,.28,.13],[x,.35,.13]],.01,'metal',g);}
 // Racing stripe, rear wing struts, air intake and rain light.
 box(.044,.02,.43,0,.242,.37,'cream',g).rotation.x=.21;
 for(const x of [-.16,.16])box(.028,.315,.05,x,.28,-.63,'carbon',g);
 box(.09,.07,.028,0,.16,-.74,'signal',g);
 const intake=ball(.10,0,.44,-.32,key,g);intake.scale.set(1,1,1.55);
 box(.10,.055,.035,0,.46,-.18,'black',g);
 batch(g);groundCar(g);live.push(g);return g;}
 const cars=[car('teal'),car('red'),car('gold')];cars.forEach((g,i)=>g.name=`race-car-${i}`);
 // The terminal uses a readable, phase-synchronised canvas instead of decorative charts.
 const terminal=group(4.36,3.13,-.52);terminal.rotation.x=-.24;terminal.rotation.y=-.12;terminal.scale.setScalar(.86);
 round(5.84,5.73,.17,0,0,0,'metal',terminal,.22);round(5.68,5.57,.08,0,0,.18,'black',terminal,.18);
 let ctx,tex,last=-1;const canvas=typeof document!=='undefined'?document.createElement('canvas'):null;
 if(canvas){canvas.width=1200;canvas.height=1200;ctx=canvas.getContext('2d');tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;}
 const screen=new T.Mesh(new T.PlaneGeometry(5.38,5.28),new T.MeshBasicMaterial({map:tex??null,color:tex?0xffffff:0x103b43,toneMapped:false}));screen.position.z=.275;terminal.add(screen);live.push(terminal);
 slab(5.24,2.36,.17,4.34,.56,-.18,'rail');
 slab(5.2,2.30,.05,4.34,.73,-.18,'carbon');
 for(let i=0;i<3;i++){
   const g=group(2.77+i*1.53,1.27,2.67);
   g.rotation.x=-.19;g.rotation.y=-.09;
   const face=['teal','red','gold'][i];
   disk(.62,.12,2.77+i*1.53,.62,2.67,'metal');
   disk(.56,.10,2.77+i*1.53,.73,2.67,'black');
   disk(.57,.17,0,0,0,'metal',g).rotation.x=Math.PI/2;
   disk(.54,.19,0,0,.01,'carbon',g).rotation.x=Math.PI/2;
   torus(.46,.038,0,0,.115,face,g);
   for(let j=0;j<24;j++){
     const a=j*Math.PI/12;
     box(.024,.049,.018,.38*Math.sin(a),.38*Math.cos(a),.118,face,g).rotation.z=-a;
   }
   text(['07','16','44'][i],.61,.38,0,0,.135,g,['#74fff2','#ff8776','#ffda89'][i]);
 }
 line([[1.58,.79,1.1],[1.78,.91,.70],[1.79,2.6,.12],[2.14,2.85,-.09]],.043,'light');
 function updateUI(s){if(!ctx)return;const tick=Math.floor(s.t*10);if(tick===last)return;last=tick;const c=ctx;c.fillStyle='#08151c';c.fillRect(0,0,1200,1200);
 const txt=(v,x,y,size=48,color='#eef8f8',weight=500)=>{c.fillStyle=color;c.font=`${weight} ${size}px Arial`;c.fillText(v,x,y);};
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,18);c.fill();};
 txt('F1 DEGENS',52,89,72,'#f1ffff',750);txt('DRIVER MARKET',54,144,37,'#9fc5cb');txt(s.t<8?'PRE-RACE':s.t<27?'LIVE RACE':'FINISHED',890,139,32,'#71e2cf');
 s.drivers.forEach((d,i)=>{const y=176+i*239;rect(45,y,1110,220,d.selected?'#153e43':'#102731');if(d.selected){c.strokeStyle=d.color;c.lineWidth=4;c.stroke();}
 rect(62,y+19,66,54,d.color);txt(d.id,69,y+61,41,'#071d26',750);txt('Driver '+d.id,144,y+60,49,'#fff',650);txt('P'+d.position,1060,y+59,44,d.color,700);
 if(d.selected)txt(s.sold?'BET CLOSED':'YOUR PICK',586,y+55,31,d.color,700);
 txt('$'+d.price.toFixed(2),65,y+143,68,'#fff',650);txt((d.change>=0?'+':'')+d.change.toFixed(1)+'%',69,y+191,38,d.change>=0?'#75e8c9':'#ff9e93');
 // Each driver gets their own chart on the same time and price scales.
 const left=405,right=1110,top=y+82,bottom=y+199;for(let j=0;j<3;j++){c.strokeStyle='#2a414a';c.lineWidth=1.5;c.beginPath();c.moveTo(left,top+j*55);c.lineTo(right,top+j*55);c.stroke();}
 const end=Math.min(s.t,27),pts=[];for(let t=-6;t<end;t+=.25)pts.push([left+(t+6)/33*(right-left),bottom-(driverPrice(i,t)-.70)/.90*(bottom-top)]);pts.push([left+(end+6)/33*(right-left),bottom-(driverPrice(i,end)-.70)/.90*(bottom-top)]);
 c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.lineTo(pts.at(-1)[0],bottom);c.lineTo(left,bottom);c.closePath();c.fillStyle=d.color+'18';c.fill();c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=d.color;c.lineWidth=6;c.stroke();c.beginPath();c.arc(...pts.at(-1),6,0,Math.PI*2);c.fillStyle='#f1fffa';c.fill();
 });
 rect(45,915,1110,95,s.sold?'#1a6553':s.t>=18?'#d26332':'#184c56');txt(['COMPARE · PICK YOUR DRIVER','BET PLACED · DRIVER 07','FOLLOW ALL THREE DRIVERS','SELL BEFORE THE FINISH','SOLD · DRIVER 07'][s.phase],70,980,47,'#fff',650);
 txt('LAP '+Math.min(57,Math.floor(s.progress*57)+1)+' / 57',52,1080,45,'#fff',650);txt(s.t<4?'NO BET YET':s.sold?'HELD  0':'07  /  HELD 100',650,1080,42,'#b1e9df',650);
 txt('Unsold tokens expire at the finish.',52,1135,36,'#e6b78c');txt('Illustrative prices · same chart scales',52,1180,29,'#95afb8');tex.needsUpdate=true;}
 const framingPoints=[];for(const [xs,ys,zs] of [[[-7.16,7.16],[0,.57],[-4.25,4.37]],[[1.73,6.95],[.57,5.62],[-1.33,.25]],[[-6.65,-.65],[.55,3.3],[-4.2,-2.26]],[[2.1,6.5],[.55,1.92],[2.1,3.38]]])for(const x of xs)for(const y of ys)for(const z of zs)framingPoints.push(new T.Vector3(x,y,z));
 const anchor=group();live.push(anchor);const model=finish(43,live),offset=anchor.position.clone();model.remove(anchor);framingPoints.forEach(p=>p.add(offset));
 Object.assign(model.userData,{artifactId:43,framingPoints,displayBase:false,contactFootprint:false,studioProfile:'f1-degens',groundLevel:0,initialYaw:.145,initialElevation:.46,framingTargetY:1.96,restartGuidedCamera:true,cameraFitSway:0,autoOrbit:false,realTimeAnimation:true,cycleDuration:32,animate(time){const s=raceMoment(time);model.userData.story={...s,index:s.phase,step:`0${s.phase+1} / 05`,title:["Compare the drivers","Back your chosen driver","Watch the competing drivers","Sell before the finish","Position closed"][s.phase],detail:["Compare all three price charts and grid positions before choosing a driver.","The demo backs Driver 07 with 100 tokens. Drivers 16 and 44 remain visible for comparison.","Driver 07 challenges Driver 16 for the lead. All three charts update with the race.","The race is ending. Unsold tokens expire at the finish.","Driver 07 tokens sold before the finish. All three market charts remain visible."][s.phase],tone:"teal"};
   updateUI(s);
   lights.visible=s.t<8;
   cars.forEach((car,i)=>{
     placeCar(car,s.drivers[i]);
     car.position.add(offset);
   });
   // Move into the battle for the lead, then ease back to the three live prices.
   const focus=T.MathUtils.smoothstep(s.t,12,15.7)*(1-T.MathUtils.smoothstep(s.t,16.65,18.65));
   const leader=cars[0].position, rival=cars[1].position;
   model.userData.cameraCue={
     x:(leader.x+rival.x)*.5*focus,
     z:(leader.z+rival.z)*.5*focus,
     y:-1.12*focus,distance:1-.64*focus,elevation:.295*focus,
     yaw:.27*focus,minWidth:6.6*focus,
   };
 }});
 model.userData.animate(0);
 return model;
}
export default createArtifact;
