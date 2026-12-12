import { buildFrontage, buildCounter } from './scaleup-cafe.js';
import { buildHeadset } from './scaleup-spatial.js';
import { createShopPeople } from './scaleup-people.js';
import { medivoiceStudio } from './medivoice-studio.js';

// Shared architectural vocabulary; capability growth, never invented traction.
export function createScaleup(T, initialStage=0) {
  const {root,materials:m,batch}=medivoiceStudio(T);
  for(const [k,color] of Object.entries({stone:0xe6d7b8,cream:0xf5e7ce,jade:0x006052,glass:0x163c36,gold:0xf6b95a,terra:0xec5425,mint:0x57edb4,leaf:0x228654,wood:0x844623,skin:0xd48a56,hair:0x2e1d1c,lime:0x8cba47}))m[k]=new T.MeshStandardMaterial({color,roughness:k==='gold'?.32:.65,metalness:k==='gold'?.7:0});
  m.glow=new T.MeshStandardMaterial({color:0xc9f4d6,emissive:0x78cba7,emissiveIntensity:1.2});
  m.lamp=new T.MeshStandardMaterial({color:0xffe6a7,emissive:0xffc574,emissiveIntensity:.65});
  m.amber=new T.MeshStandardMaterial({color:0xee8134,emissive:0xff7610,emissiveIntensity:.78});
  m.visor=new T.MeshStandardMaterial({color:0x065669,metalness:.38,roughness:.21,emissive:0x012026});
  const group=(x=0,y=0,z=0,parent=root)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};
  const mesh=(geo,mat,parent=root)=>{const o=new T.Mesh(geo,m[mat]);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
  function box(w,h,d,r,x,y,z,mat,parent=root){
    r=Math.min(r,w/2,h/2,d/2);
    const segments=r>.1?16:4;
    const g=new T.BoxGeometry(w,h,d,segments,segments,segments),p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      const v=new T.Vector3().fromBufferAttribute(p,i),c=new T.Vector3(T.MathUtils.clamp(v.x,-w/2+r,w/2-r),T.MathUtils.clamp(v.y,-h/2+r,h/2-r),T.MathUtils.clamp(v.z,-d/2+r,d/2-r));
      const normal=v.clone().sub(c).normalize();v.copy(c).addScaledVector(normal,r);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,normal.x,normal.y,normal.z);
    }
    const o=mesh(g,mat,parent);o.position.set(x,y,z);return o;
  }
  function ball(r,x,y,z,mat,parent=root){const o=mesh(new T.SphereGeometry(r,20,12),mat,parent);o.position.set(x,y,z);return o;}
  function disk(r,h,x,y,z,mat,parent=root,top=r){const o=mesh(new T.CylinderGeometry(top,r,h,32),mat,parent);o.position.set(x,y,z);return o;}
  function tube(points,r,mat,parent=root){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));mesh(new T.TubeGeometry(curve,Math.max(2,(points.length-1)*8),r,8,false),mat,parent);return curve;}
  function arch(w,h,d,x,y,z,mat,parent=root){
    const s=new T.Shape(),r=w/2;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.closePath();
    const o=mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:3,steps:1,curveSegments:24}),mat,parent);o.position.set(x,y,z);return o;
  }
  function ring(r,t,x,y,z,mat,parent=root){const o=mesh(new T.TorusGeometry(r,t,10,64),mat,parent);o.position.set(x,y,z);return o;}
  function slab(w,d,h,r,x,y,z,mat,parent){
    const s=new T.Shape(),a=w/2,b=d/2;
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    const o=mesh(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:16}),mat,parent);o.rotation.x=-Math.PI/2;o.position.set(x,y-h/2,z);return o;
  }
  const kit={group,box,disk,ball,tube,arch,ring};
  const core=group(),origin=group(),platform=group(),spatial=group(),stanchions=group(0,0,0,platform);
  slab(4.74,4.23,.15,.42,0,.076,.4,'stone',core);
  slab(7.88,4.63,.10,.78,0,-.044,.4,'gold',origin);
  slab(7.82,4.57,.06,.77,0,.032,.4,'jade',origin);
  slab(9.52,6.12,.12,1.44,0,.01,-.35,'gold',platform);
  slab(9.43,6.03,.05,1.4,0,.085,-.35,'jade',platform);
  const cafe=group(0,.16,.18,core);
  box(2.5,2.24,1.48,.06,0,1.12,0,'stone',cafe);
  box(2.7,.16,1.67,.04,0,2.25,0,'cream',cafe);box(2.62,.06,1.59,.02,0,2.36,0,'gold',cafe);
  buildFrontage(kit,cafe);
  const serve=buildCounter(kit,cafe);
  for(const side of [-1,1]){
    const w=group(side*1.26,0,0,cafe);w.rotation.y=side*Math.PI/2;
    arch(.75,1.65,.025,0,.22,0,'gold',w);arch(.65,1.54,.025,0,.27,.03,'amber',w);box(.025,1.35,.025,.008,0,1.03,.07,'gold',w);
  }
  box(.69,.09,.22,.025,0,.049,1.02,'gold',cafe);
  disk(.28,.055,-.65,.66,1.56,'cream',cafe);disk(.025,.6,-.65,.33,1.56,'gold',cafe);disk(.15,.025,-.65,.018,1.56,'gold',cafe);disk(.045,.09,-.65,.73,1.56,'terra',cafe);
  for(const x of [-1.12,-.18]){
    disk(.16,.05,x,.42,1.6,'wood',cafe);
    for(const a of [-1,1])for(const b of [-1,1])tube([[x+a*.1,.41,1.6+b*.1],[x+a*.14,.02,1.6+b*.14]],.014,'gold',cafe);
    tube([[x-.14,.43,1.75],[x-.14,.8,1.75],[x,.91,1.75],[x+.14,.8,1.75],[x+.14,.43,1.75]],.017,'gold',cafe);
    for(let i=0;i<5;i++)tube([[x-.1+i*.05,.47,1.75],[x-.1+i*.05,.8,1.75]],.009,'wood',cafe);
  }
  for(const x of [-1.55,1.55]){
    const g=group(x,.16,.45,core);disk(.19,.35,0,.175,0,'terra',g,.24);disk(.21,.025,0,.35,0,'wood',g);tube([[0,.3,0],[.015,.8,0],[0,1.5,.03]],.024,'wood',g);
    for(let i=0;i<18;i++){
      const a=i*2.4,y=.65+(i%6)*.16,r=.16+(i%3)*.04,x=Math.cos(a)*r,z=Math.sin(a)*r;tube([[0,y-.15,0],[x,y,z]],.008,'wood',g);
      for(let j=0;j<3;j++){const leaf=ball(.078,x+Math.sin(j*2)*.07,y+j*.046,z+Math.cos(j*2)*.07,j===2?'lime':'leaf',g);leaf.scale.set(.5,1.6,.65);leaf.rotation.z=a;}
    }
  }
  // Ledger, the retained foundation for every subsequent edition.
  const ledger=group(0,0,0,core);ledger.rotation.x=-.73;ledger.rotation.y=.18;
  ledger.name='open-ledger';
  ledger.scale.setScalar(.91);
  // Sloped bookrest behind the pages.
  for(const x of [-.48,.48]) {
    box(.064,.58,.069,.016,x,-.11,-.26,'gold',ledger).rotation.x=.73;
  }
  for(const side of [-1,1]){
    const p=group(side*.42,0,0,ledger);p.rotation.y=side*-.16;
    box(.83,1.05,.10,.035,0,0,0,'wood',p);box(.77,.99,.07,.025,0,0,.07,'cream',p);
    for(let i=0;i<4;i++){box(.085,.15+i*.09,.045,.015,-.25+i*.16,-.22+i*.045,.12,i===3?'terra':'jade',p);box(.6,.009,.009,.004,0,.27+i*.065,.115,'gold',p);}
  }
  function heading(text,parent) {
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=96;
    const ctx=canvas.getContext('2d');
    ctx.font='bold 57px sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffeecc';
    ctx.fillText(text,256,48,490);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const title=new T.Mesh(new T.PlaneGeometry(1.25,.234),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    title.position.set(0,.68,.116);title.userData.noShadow=true;
    parent.add(title);
  }
  function chart(p,kind){
    if(kind===0)for(let i=0;i<4;i++)box(.14,.32+i*.2,.035,.015,-.36+i*.24,-.45+i*.1,.1,'mint',p);
    else if(kind===1||kind===4){const pts=Array.from({length:7},(_,i)=>[-.47+i*.155,-.45+i*.14+(kind===4?Math.sin(i*2)*.16:Math.sin(i)*.06),.12]);tube(pts,.018,'mint',p);pts.filter((_,i)=>i%2===0).forEach(v=>ball(.045,...v,'gold',p));}
    else if(kind===2)for(let i=0;i<3;i++){ball(.055,-.39,.37-i*.35,.12,'gold',p);box(.6-i*.12,.065,.025,.012,.08-i*.06,.37-i*.35,.1,'mint',p);}
    else if(kind===3){ball(.12,0,0,.12,'gold',p);for(let i=0;i<5;i++){const a=i*Math.PI*2/5,x=Math.sin(a)*.44,y=Math.cos(a)*.48;tube([[0,0,.1],[x,y,.1]],.012,'mint',p);ball(.06,x,y,.12,'mint',p);}}
    else{ring(.28,.055,0,.22,.12,'mint',p);for(const x of [-.25,.25])box(.35,.22,.03,.014,x,-.42,.11,'mint',p);}
  }
  function screen(kind,parent){
    const g=group(0,0,0,parent);
    box(1.49,1.91,.13,.064,0,0,0,'gold',g);
    box(1.4,1.82,.055,.026,0,0,.08,'glass',g);
    const plot=group(0,-.04,.049,g);
    chart(plot,kind);
    box(1.13,.019,.021,.008,0,-.735,.119,'gold',g);
    return {g,plot};
  }
  const advice=screen(1,origin);
  advice.g.position.set(3.04,1.38,.28);
  advice.g.rotation.y=-.36;
  disk(.07,.39,3.04,.26,.28,'gold',origin);
  box(1.48,.12,.56,.05,3.04,.13,.28,'gold',origin).rotation.y=-.36;
  const names=['FINANCIALS','GROWTH','REVIEWS','SOCIAL','TRENDS','OVERVIEW'];
  const positions=[[-3.89,1.94,-.38,.47],[-2.61,2.62,-1.74,.32],[-.91,3.36,-2.46,.11],
    [.91,3.36,-2.46,-.11],[2.61,2.62,-1.74,-.32],[3.89,1.94,-.38,-.47]];
  const panels=positions.map(([x,y,z,yaw],i)=>{
    const panel=screen(i,platform);
    panel.g.name='dashboard-'+names[i].toLowerCase();
    disk(.048,y-.91,x,(y-.91)/2+.1,z,'gold',stanchions);
    box(1.29,.077,.42,.036,x,.15,z,'gold',stanchions).rotation.y=yaw;
    return panel;
  });
  const portal=Array.from({length:33},(_,i)=>{
    const a=Math.PI*i/32;
    return [2.18*Math.cos(a),.11+3.09*Math.sin(a),-1.46];
  });
  tube(portal,.108,'gold',spatial);
  tube(portal.map(([x,y,z])=>[x,y,z+.092]),.066,'glow',spatial);
  const floatHeadset=buildHeadset(kit,spatial);
  // A luminous arc connects the suspended panels above the plinth in VR.
  tube(positions.map(([x,y,z])=>[x,y+.81,z+Math.abs(x)*.36-.74]),.022,'glow',spatial);
  const signals=[];
  function signal(points,parent,start,duration){
    const path=tube(points,.017,'glow',parent);
    const pulse=group(0,0,0,parent);
    ball(.092,0,0,0,'gold',pulse);
    ball(.057,0,.064,0,'glow',pulse);
    signals.push({path,pulse,start,duration});
  }
  signal([[-2.91,.13,1.81],[-2.47,.138,2.26],[-1.59,.18,2.24],[.64,.18,1.97]],origin,0,2.3);
  signal([[.69,.18,1.97],[1.76,.18,2.17],[2.94,.13,1.74],[2.96,.13,.57]],origin,2.3,2.1);
  const terminals=positions.map(([x,,z])=>[x,.145,z+.31]);
  signal([[.8,.18,1.97],[-.56,.18,2.28],[-2.21,.18,2.31],[-4.23,.145,1.93],terminals[0]],platform,.78,1.92);
  signal(terminals,platform,2.7,3.62);
  signal([terminals[5],[4.31,.145,.87],[3.96,.21,1.71],[3.52,.37,2.38]],spatial,6.32,1.48);
  batch(core);batch(origin);batch(platform);batch(spatial);
  heading('GROWTH',advice.g);
  panels.forEach(({g},i)=>heading(names[i],g));
  const highlights=panels.map(({g})=>{
    const focus=group(0,0,0,g);
    box(1.11,.051,.023,.011,0,-.73,.142,'glow',focus);
    for(const side of [-1,1])box(.046,1.73,.026,.01,side*.685,0,.121,'glow',focus);
    focus.name='update';
    return focus;
  });
  const animatePeople=createShopPeople(T,root);

  // Fit the footprint and the skyline independently. The consulting idea
  // shouldn't inherit the empty outer limits of the six-screen version.
  function framing(stage){
    const points=[];
    function pair(x,y,z){for(const side of [-1,1])points.push(new T.Vector3(side*x,y,z));}
    pair(1.39,3.1,1.15);
    if(stage===0){
      pair(3.95,.04,2.2);pair(3.92,.04,-1.4);pair(3.75,2.38,.65);
    } else {
      pair(4.78,.12,1.52);pair(3.51,.12,2.77);pair(4.78,.12,-2.3);pair(3.44,.12,-3.45);
      for(const [x,y,z] of positions.slice(3)){
        pair(x+.79,y+(stage===2?2.1:1.08),z+(stage===2?1.06:.42));
      }
      if(stage===2)points.push(new T.Vector3(4.84,.12,3.15),new T.Vector3(3.72,1.95,3.5));
    }
    return points;
  }
  const frames=[0,1,2].map(framing);
  const stories=[{title:'The consulting idea',detail:'Super AI · 17–19 Jun 2025. Make AI business advice accessible to SMEs.'},{title:'The operating platform',detail:'Bolt.New · 21 Jun 2025. Finance, growth, reviews, social, trends and an overview share one business context.'},{title:'The immersive edition',detail:'OOJU × Manus.AI · 27 Jun 2025. Reimagine the same business intelligence in a spatial consulting environment.'}];
  let selected=initialStage,epoch=0,autoStart=initialStage;
  function animate(t){
    // Reset view restarts the shared clock, including a tour begun mid-loop.
    if(t<epoch)epoch=0;
    const elapsed=t-epoch;
    const stage=selected===null?(autoStart+Math.floor(elapsed/9))%3:selected;
    const time=elapsed%9,vr=stage===2;
    origin.visible=stage===0;
    platform.visible=stage!==0;
    spatial.visible=vr;
    stanchions.visible=!vr;
    ledger.position.set(stage===0?-3.11:-3.38,.56,stage===0?1.18:1.45);
    animatePeople(elapsed);
    serve(time);
    if(vr)floatHeadset(time);
    panels.forEach(({g,plot},i)=>{
      const [x,y,z,yaw]=positions[i];
      const lift=vr?.7+(3.9-Math.abs(x))*.095+.074*Math.sin(time*Math.PI*2/3+i*.83):0;
      const peak=Math.exp(-(((time-2.7-i*.72)/.39)**2));
      g.position.set(x,y+lift+.092*peak,z+(vr?Math.abs(x)*.36:0));
      g.rotation.y=yaw*(vr?1.43:1);
      g.rotation.x=vr?-.17:0;
      plot.scale.setScalar(1+.13*peak);
      highlights[i].scale.y=.16+.84*peak;
      highlights[i].visible=peak>.025;
    });
    signals.forEach(({path,pulse,start,duration})=>{
      const progress=(time-start)/duration;
      pulse.visible=progress>=0&&progress<=1;
      pulse.position.copy(path.getPointAt(T.MathUtils.clamp(progress,0,1)));
    });
    root.userData.framingTargetY=[.75,1.62,1.91][stage];
    root.userData.framingPoints=frames[stage];
    root.userData.story={index:stage,step:`0${stage+1} / 03`,...stories[stage],tone:'scaleup'};
    root.userData.currentStage=stage;
  }
  root.userData={
    conceptual:true,artifactId:36+initialStage,displayBase:false,studioProfile:'scaleup',groundLevel:-.11,
    initialYaw:[-.23,-.09,-.22][initialStage],initialElevation:[.32,.386,.375][initialStage],
    autoOrbit:false,cameraFitSway:0,realTimeAnimation:true,
    setTheme(theme){
      const night=theme==='dark';
      m.lamp.emissiveIntensity=night?1.85:.65;
      m.amber.emissiveIntensity=night?1.12:.78;
      m.mint.emissive.setHex(night?0x0f704f:0x000000);
      m.visor.emissive.setHex(night?0x033850:0x012026);
    },
    setStep(index,t=0){
      if(index===null){autoStart=root.userData.currentStage;selected=null;}
      else if(Number.isInteger(index)&&index>=0&&index<3)selected=index;
      else return;
      epoch=t;
      animate(t);
    },
    animate,
  };
  animate(0);
  return root;
}
