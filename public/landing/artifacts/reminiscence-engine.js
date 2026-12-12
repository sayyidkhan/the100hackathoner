import { chapters, chapterAt, chartAt, totalViews, growth } from './reminiscence-tour.js';
import { portraits } from './reminiscence-portraits.js';
import { makeDigits } from './reminiscence-hands.js';
import { canvasMap, marble, timber, floralTile, toastFace, bottlePrint, landingPad,
  shutter, polo, crest, paper } from './reminiscence-finishes.js';

const playbackRate = 1.15;
const top = 1.16, half = .45, rest = top + half;
const counterBack=.18, counterFront=1.425, figureZ=-.20;
const progress = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);
const mix = (a,b,t) => a + (b-a)*t;

// The last beat puts the bottle back in the student's hand for the next toss.
// Time zero is the apex so reduced-motion visitors see the flip immediately.
export function flipPose(time) {
  const t = (time + 1.575) % 5.8;
  if (t < .8) {
    const s = smooth(t / .8);
    return {x: mix(-.63,-.54,s), y: mix(rest+.07,rest+.36,s), angle: 0, grip: 1};
  }
  if (t < 2.35) {
    const u = (t-.8)/1.55;
    return {x: mix(-.54,.32,u), y: rest+.36*(1-u)+4*1.20*u*(1-u),
      angle: -Math.PI*2*(u + .07*Math.sin(2*Math.PI*u)), grip: 0};
  }
  if (t < 4.6) {
    const d = t-2.35, angle = .11*Math.sin(d*19)*Math.exp(-8*d);
    return {x:.32, y:rest+.13*Math.abs(Math.sin(angle)), angle, grip: smooth(Math.min(1,Math.max(0,(t-3.75)/.85)))};
  }
  const s = smooth((t-4.6)/1.2);
  return {x:mix(.32,-.63,s),y:rest+.07*s+.27*Math.sin(Math.PI*s),angle:0,grip:1};
}

export function createArtifact(T) {
  const root = new T.Group();
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const cache = new Map();
  function surface(color) {
    if (!cache.has(color)) cache.set(color,new T.MeshStandardMaterial({color,roughness:.55}));
    return cache.get(color);
  }
  const jade='#13665e', dark='#123e3c', red='#d34d35', gold='#eeb25b',
    ivory='#fff0cf', ink='#183331';
  const finish = (color,roughness,metalness=0,map=null) =>
    new T.MeshStandardMaterial({color,roughness,metalness,map});
  const wood=finish('white',.42,0,canvasMap(T,512,128,timber));
  const brass=finish('#f7ae51',.27,.62), china=finish(ivory,.19), glaze=finish(jade,.23);
  const tile=finish('white',.26,0,canvasMap(T,256,256,floralTile));
  function group(parent,x=0,y=0,z=0) {
    const g=new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
  }
  function mesh(parent,geo,mat,x,y,z) {
    const m=new T.Mesh(geo,typeof mat==='string'?surface(mat):mat);
    m.position.set(x,y,z); parent.add(m); return m;
  }
  const unitBox = new T.BoxGeometry(), unitBall=new T.SphereGeometry(1,22,16);
  function box(p,x,y,z,w,h,d,c) {const m=mesh(p,unitBox,c,x,y,z);m.scale.set(w,h,d);return m;}
  function ball(p,x,y,z,w,h,d,c) {const m=mesh(p,unitBall,c,x,y,z);m.scale.set(w,h,d);return m;}
  function cylinder(p,x,y,z,a,b,h,c,n=32) {return mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z);}
  function lathe(p,x,y,z,profile,c) {return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),40),c,x,y,z);}
  function pin(m,a,b) {m.position.copy(a).lerp(b,.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(up,tmp.copy(b).sub(a).normalize());}
  const up=V(0,1,0),tmp=V(0,0,0);
  function rod(p,a,b,r,c) {const m=cylinder(p,0,0,0,r,r,1,c,14);pin(m,a,b);return m;}
  function ring(p,x,y,z,r,t,c) {
    const m=mesh(p,new T.TorusGeometry(r,t,8,40),c,x,y,z);
    m.rotation.x=Math.PI/2;
    return m;
  }
  function curve(p,points,r,c) {
    const path=new T.CatmullRomCurve3(points.map(v=>V(...v)));
    return mesh(p,new T.TubeGeometry(path,16,r,7,false),c,0,0,0);
  }
  // Round the silhouette and catch a narrow highlight along the bevel.
  function rounded(p,x,y,z,w,h,d,r,c,bitten=false) {
    const shape=new T.Shape();
    const a=w/2-r,b=h/2-r;
    shape.moveTo(-a,-b-r); shape.lineTo(a,-b-r);
    shape.quadraticCurveTo(a+r,-b-r,a+r,-b);
    if (bitten) {
      // Trace the same scalloped bite through the back-right corner of every layer.
      shape.lineTo(w/2,-.012);
      shape.quadraticCurveTo(.226,-.05,.192,.013);
      shape.quadraticCurveTo(.123,-.016,.108,.055);
      shape.quadraticCurveTo(.045,.04,.048,.113);
      shape.quadraticCurveTo(-.014,.124,.009,h/2);
    } else {
      shape.lineTo(a+r,b);
      shape.quadraticCurveTo(a+r,b+r,a,b+r);
    }
    shape.lineTo(-a,b+r);
    shape.quadraticCurveTo(-a-r,b+r,-a-r,b);shape.lineTo(-a-r,-b);
    shape.quadraticCurveTo(-a-r,-b-r,-a,-b-r);
    const edge=Math.min(d*.24,r*.35,bitten ? .004 : Infinity);
    return mesh(p,new T.ExtrudeGeometry(shape,{depth:d-2*edge,bevelThickness:edge,
      bevelSize:edge,bevelSegments:3,curveSegments:5}),c,x,y,z-d/2+edge);
  }
  const shade=canvasMap(T,128,128,ctx=>{
    const gradient=ctx.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.5,'#ffffff85');gradient.addColorStop(1,'#ffffff00');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  });
  function contact(p,x,y,z,r) {
    const m=mesh(p,new T.PlaneGeometry(2*r,2*r),new T.MeshBasicMaterial({
      map:shade,color:'#522512',transparent:true,opacity:.58,depthWrite:false}),x,y,z);
    m.rotation.x=-Math.PI/2;m.userData.noShadow=true;
    return m;
  }
  function label(p,x,y,z,w,h,bg,paint) {
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);
    const ctx=canvas.getContext('2d');
    const write=(v,X,Y,size,c,font='Arial',weight=700,maxWidth=1024)=>{
      ctx.fillStyle=c;ctx.font=weight+' '+size+'px '+font;ctx.fillText(v,X,Y,maxWidth);
    };
    function redraw(painter) {
      ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.save();painter(ctx,write,canvas.height);ctx.restore();
    }
    redraw(paint);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const m=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}),x,y,z);
    m.userData.noShadow=true;
    m.userData.repaint = painter => { redraw(painter); map.needsUpdate=true; };
    return m;
  }
  // Enamel counter, timber lip, tiled plinth and a striped canvas sunshade.
  box(root,0,.09,0,6.42,.18,3.28,dark);
  box(root,0,.19,0,6.32,.08,3.18,'#d2a16d');
  box(root,0,.24,0,6.22,.06,3.08,'#ede0bb');
  for(let x=-2.8;x<3;x+=.56) box(root,x,.273,0,.012,.004,3.06,'#a8b7a4');
  for(let z=-1.12;z<1.5;z+=.56) box(root,0,.273,z,6.2,.004,.012,'#a8b7a4');
  // Leave an aisle behind the worktop, including space for shoes below it.
  // Keep the front fascia fixed as the thickness of each overhang changes.
  const counter=group(root);
  counter.name='Kopitiam counter';
  function slab(y,width,height,back,front,material) {
    return box(counter,0,y,(back+front)/2,width,height,front-back,material);
  }
  slab(.66,5.72,.76,counterBack+.065,1.305,jade);
  slab(.38,5.77,.07,counterBack+.05,1.32,dark);
  slab(1.055,5.94,.12,counterBack+.015,counterFront-.015,wood);
  slab(top-.028,5.97,.05,counterBack,counterFront,china);
  const ceramic=finish('white',.29,0,canvasMap(T,2048,512,marble));
  mesh(counter,new T.PlaneGeometry(5.964,counterFront-counterBack-.006),ceramic,
    0,top-.002,(counterFront+counterBack)/2).rotation.x=-Math.PI/2;
  box(root,0,1.065,1.416,5.94,.022,.022,brass);
  box(root,0,.73,1.324,4.53,.555,.055,brass);
  label(root,0,.73,1.353,4.47,.50,dark,(ctx,w)=>{
    w('Flip for a free snack',26,78,62,ivory,'Georgia',700,622);
    ctx.fillStyle='#e3ac66';ctx.fillRect(675,20,2,73);
    w('LAND IT UPRIGHT',711,53,32,'#ffc573','Arial',700,291);
    w('ONE TRY PER DAY',712,87,26,ivory);
  });
  for(const side of [-1,1]) {
    box(root,side*2.55,.73,1.32,.48,.48,.055,tile);
    box(root,side*2.83,.71,1.32,.035,.57,.04,brass);
  }
  for(const x of [-2.81,2.81]) box(root,x,2.22,-1,.11,3.94,.13,wood);
  box(root,0,3.70,-1.05,5.75,1.26,.14,jade);
  rounded(root,-1.52,3.72,-.944,2.44,1.06,.12,.05,brass);
  label(root,-1.52,3.72,-.88,2.36,.98,ivory,(ctx,w,h)=>{
    ctx.strokeStyle='#b95338';ctx.lineWidth=5;ctx.strokeRect(13,13,998,h-26);
    ctx.textAlign='center';
    w('S I N G A P O R E     /     0 8 7',512,87,41,dark);
    w('Kopitiam',512,256,189,jade,'Georgia');
    w('A F T E R   S C H O O L',512,363,54,red);
  });
  rounded(root,1.36,3.72,-.947,2.92,1.17,.13,.037,brass);
  const sign = label(root,1.36,3.72,-.872,2.85,1.09,dark,()=>{});
  for(const x of [-.071,2.793]) for(const y of [3.173,4.268]) {
    ball(root,x,y,-.865,.019,.019,.008,brass);
  }
  function paintChart(seconds) {
    const { counts, confirmed, completed, month } = chartAt(seconds);
    sign.userData.repaint((ctx, write) => {
      const fade=ctx.createLinearGradient(0,0,0,390);
      fade.addColorStop(0,'#20534a');fade.addColorStop(1,'#0e312e');
      ctx.fillStyle=fade;ctx.fillRect(0,0,1024,392);
      write('Bottle flip interest',30,75,75,ivory,'Georgia');
      write('ENGLISH WIKIPEDIA  /  WORLDWIDE VIEWS',32,125,31,'#bddece');
      ctx.fillStyle='#609083';ctx.fillRect(32,143,684,2);
      for (let i = 0; i < counts.length; i++) {
        const y = 161 + i*81;
        write(String(2025 + i),32,y+39,47,ivory);
        ctx.fillStyle='#315851';ctx.fillRect(172,y,393,47);
        const width=393*counts[i]/totalViews[1];
        ctx.fillStyle=i ? '#ffb357' : '#91cdbc';
        ctx.fillRect(172,y,width,47);
        ctx.fillStyle=i ? '#ffdf96' : '#c7edda';
        ctx.fillRect(172,y,width,6);
        write(confirmed[i].toLocaleString('en-US'),592,y+40,49,ivory);
      }
      write('CUMULATIVE VIEWS   /   SEP – NOV',32,355,32,'#bddece');
      ctx.textAlign='center';
      ctx.fillStyle='#0d342f';ctx.fillRect(744,91,253,204);
      ctx.strokeStyle='#cd9e5c';ctx.lineWidth=3;ctx.strokeRect(744,91,253,204);
      write(completed===3 ? 'GROWTH' : 'MONTH',870,160,36,ivory);
      write(completed===3 ? '+'+growth+'%' : month,870,245,66,'#ffc575','Georgia',700,232);
    });
  }
  // The back wall gives the stall depth when the visitor orbits the counter.
  box(root,0,1.68,-1.15,5.64,2.80,.14,'#e5bc7d');
  box(root,0,3.04,-.99,5.76,.085,.28,wood);
  box(root,0,3.078,-.844,5.78,.022,.018,brass);
  box(root,0,1.29,-1,5.66,.08,.21,wood);
  const tiles = label(root,0,.78,-1.072,5.63,.94,'#c0cdb5',(ctx,write,height)=>{
    const cell=height/3;
    for(let row=0; row<3; row++) for(let column=0; column<19; column++) {
      ctx.fillStyle=['#659a85','#83a993','#9bb9a1'][(column+row*2)%3];
      ctx.fillRect(column*cell,row*cell,cell-2,cell-2);
    }
  });
  tiles.userData.noReceiveShadow=true;
  const slatMap=canvasMap(T,512,96,shutter);
  const slatPaint=['#61a597','#66afa6'].map(color=>finish(color,.37,0,slatMap));
  for (const x of [-2.13,-.78,.59,1.97]) {
    box(root,x,2.18,-1.049,1.14,1.46,.09,wood);
    box(root,x,2.18,-.994,1.03,1.36,.06,'#214d46');
    for(let i=0;i<8;i++) {
      const slat=box(root,x,1.61+i*.16,-.932,.98,.129,.066,slatPaint[i%2]);
      slat.rotation.x=-.27;
    }
    box(root,x,2.18,-.893,.054,1.36,.06,'#205449');
    box(root,x,1.47,-.90,1.22,.075,.27,wood);
    for (const y of [1.68,2.67]) {
      box(root,x-.49,y,-.872,.13,.048,.025,brass);
      box(root,x-.548,y,-.87,.025,.081,.036,brass);
    }
    box(root,x,1.54,-.828,.11,.051,.041,brass);
    box(root,x,2.876,-.871,1.14,.023,.062,brass);
  }
  for(let i=0;i<18;i++){
    const x=(i-8.5)*.332,c=i%2?'#ffdfad':red;
    const roof=box(root,x,4.64,-1.01,.334,.07,1.01,c);roof.rotation.x=.16;
    box(root,x,4.466,-.52,.334,.18,.055,c);
    const hem=cylinder(root,x,4.385,-.52,.165,.165,.055,c,24);
    hem.rotation.x=Math.PI/2;hem.scale.x=1;hem.scale.z=.47;
  }
  // Enamel pendants with warm diffusers and small pools of light on the shutters.
  const bulb = new T.MeshBasicMaterial({color:'#fff3ba',toneMapped:false});
  for(const side of [-1,1]) {
    const x=side*2.29;
    const lamp=group(root,x,2.61,-.39);
    rod(lamp,V(0,.49,-.52),V(0,.49,0),.018,brass);
    cylinder(lamp,0,.32,0,.014,.014,.36,ink);
    cylinder(lamp,0,.16,0,.047,.065,.10,brass);
    lathe(lamp,0,0,0,[[.24,0],[.223,.041],[.124,.104],[.087,.15],[0,.15]],glaze);
    ring(lamp,0,0,0,.233,.012,brass);
    ball(lamp,0,-.013,0,.123,.078,.123,bulb);
    const glow=mesh(lamp,new T.PlaneGeometry(.96,.77),new T.MeshBasicMaterial({
      map:shade,color:'#ffb642',transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false
    }),0,-.095,.09);
    glow.userData.noShadow=true;
    const light=new T.PointLight(0xffad52,.53,1.55,1.45);
    light.position.set(0,-.11,0);lamp.add(light);
  }
  // A row of takeaway cups, and a little pot of pandan on the sill.
  for (let i=0;i<3;i++) {
    const cup=group(root,2.16+i*.19,1.51,-.83);
    const h=.24+i*.051;
    cylinder(cup,0,h/2,0,.092,.067,h,china);
    ring(cup,0,h-.05,0,.089,.012,red);
    ring(cup,0,h,0,.092,.009,china);
  }
  const plant=group(root,-2.36,1.51,-.80);
  cylinder(plant,0,.116,0,.165,.125,.23,'#bc5a31');
  ring(plant,0,.216,0,.165,.018,'#e58a52');
  cylinder(plant,0,.23,0,.149,.149,.01,wood);
  for(let i=0;i<11;i++) {
    const leaf=group(plant,0,.23,0);
    leaf.rotation.y=i*2.4;
    leaf.rotation.z=.24+i*.09;
    ball(leaf,0,.195,0,.052,.23,.019,i%2?'#90b849':'#38834f');
  }

  // Porcelain, kopi with a crema ring and two fine wisps of steam.
  function plate(p,r) {
    lathe(p,0,0,0,[[.001,.016],[r*.44,.016],[r*.45,-.002],[r*.53,-.002],[r*.55,.016],[r*.75,.024],[r,.071],
      [r,.086],[r*.94,.089],[r*.72,.052],[.001,.052]],china);
    ring(p,0,.086,0,r*.96,.009,glaze);
    ring(p,0,.055,0,r*.71,.005,red);
    contact(p,0,.003,0,r*1.24);
  }
  const kopi=group(root,-2.29,top,.935);
  kopi.name='Kopi and saucer';
  plate(kopi,.374);
  lathe(kopi,0,.05,0,[[0,0],[.14,0],[.159,.021],[.205,.16],[.22,.31],
    [.227,.356],[.218,.366],[.199,.356],[.191,.29],[0,.29]],china);
  ring(kopi,0,.402,0,.219,.008,glaze);
  ring(kopi,0,.367,0,.218,.005,glaze);
  ring(kopi,0,.108,0,.174,.01,glaze);
  cylinder(kopi,0,.372,0,.197,.19,.01,finish('#402014',.12));
  ring(kopi,0,.38,0,.183,.009,'#b77638');
  const handle=mesh(kopi,new T.TorusGeometry(.114,.031,12,28),china,.227,.24,0);
  handle.scale.x=.87;
  for(let i=0;i<6;i++) {
    const petal=ball(kopi,.05*Math.sin(i*1.047),.238+.05*Math.cos(i*1.047),.21,.024,.045,.009,red);
    petal.rotation.z=-i*1.047;
  }
  ball(kopi,0,.238,.222,.027,.027,.009,gold);
  const steam=[-1,1].map(side=>{
    const vapour=curve(kopi,[[0,0,0],[.023,.10,0],[-.022,.22,0],[.022,.35,0]],.01,
      new T.MeshBasicMaterial({color:ivory,transparent:true,opacity:.4,depthWrite:false}));
    vapour.userData.noShadow=true;
    vapour.position.x=side*.055;return vapour;
  });
  const saucer=group(root,2.31,top,.84);
  saucer.name='Kaya toast saucer';
  plate(saucer,.28);
  const snack=group(root);
  snack.name='Kaya toast';
  // A single kopitiam toast finger, just under two palm widths across.
  const toastWidth=.55, toastThickness=.50;
  const crumbMap=canvasMap(T,384,256,toastFace);
  const toast=finish('white',.86,0,crumbMap);
  toast.bumpMap=crumbMap;toast.bumpScale=.003;
  function makeToast(bitten) {
    const stack=group(snack);
    stack.name=bitten ? 'Bitten toast' : 'Whole toast';
    stack.rotation.x=-Math.PI/2;
    for(const y of [0,.142]) {
      rounded(stack,0,0,y,.56,.38,.093,.044,'#ac5420',bitten);
      rounded(stack,0,0,y+.011,.568,.39,.061,.04,'#df8d3f',bitten);
      const bread=rounded(stack,0,0,y+.046,.532,.358,.013,.043,toast,bitten);
      const {position,uv}=bread.geometry.attributes;
      for(let i=0;i<uv.count;i++) {
        uv.setXY(i,position.getX(i)/.532+.5,position.getY(i)/.358+.5);
      }
    }
    rounded(stack,0,0,.06,.545,.37,.031,.034,'#88913f',bitten);
    rounded(stack,.01,.008,.085,.513,.36,.023,.022,'#ffda63',bitten);
    return stack;
  }
  const whole=makeToast(false),bitten=makeToast(true);
  const crumbs=group(root);
  crumbs.name='Falling toast crumbs';
  for(let i=0;i<6;i++) {
    const r=.008+.003*(i%3);
    box(crumbs,0,0,0,r*1.6,r,r,i%2?'#cf792d':'#ffce79');
  }
  const mouth=V(0,0,0),corner=V(0,0,0),gripPoint=V(0,0,0);
  const meal={reach:0,hold:0,pinch:0,pressure:0};
  const oppositeGrip=new T.Quaternion(),halfTurn=new T.Quaternion().setFromAxisAngle(up,-Math.PI);
  const biteTime=3.53;
  for (let i=0;i<8;i++) {
    const a=i*2.4;
    ball(saucer,.207*Math.cos(a),.06,.18*Math.sin(a),.01,.006,.008,'#ae6022');
  }

  // A worn instant print is the opening shot. The picture uses the existing
  // comic's three lower panels so the retrospective starts with the actual flip.
  const photo=group(root,0,2.56,1.69);
  photo.rotation.z=-.052;
  const stock=canvasMap(T,1024,616,paper);
  box(photo,0,0,0,3.86,2.32,.044,finish('white',.85,0,stock));
  const printMap=new T.TextureLoader().load('/landing/assets/projects/087-bottle-flip-craze-analytics.webp',()=>root.userData.requestRender?.());
  printMap.colorSpace=T.SRGBColorSpace;
  printMap.repeat.set(.99,.808);printMap.offset.set(.005,.002);printMap.anisotropy=8;
  mesh(photo,new T.PlaneGeometry(3.65,1.77),new T.MeshBasicMaterial({map:printMap,toneMapped:false}),0,.16,.026).userData.noShadow=true;
  label(photo,0,-.915,.026,3.65,.32,'#fff0cf',(ctx,write)=>{
    ctx.drawImage(stock.image,30,512,964,90,0,0,1024,90);
    write('After school, 2016',14,69,63,'#224e46','Georgia');
    ctx.translate(860,45);ctx.rotate(-.038);
    ctx.strokeStyle='#a35943';ctx.lineWidth=3;ctx.strokeRect(-148,-32,296,64);
    ctx.textAlign='center';write('CAMERA ROLL',0,12,33,'#9a513b');
  });
  for(const x of [-1.22,1.22]) {
    const tape=box(photo,x,1.145,.04,.46,.145,.015,'#e4b673');
    tape.rotation.z=x*.08;
  }

  // Hand-painted vinyl figures. Sleeves, forearms and hands share joints.
  const sculptHead=portraits(T,{group,mesh,ball,rod,curve,ring,finish,surface,V,ink,red,bulb});
  const cotton=canvasMap(T,512,512,polo);
  const patch=finish('white',.7,0,canvasMap(T,256,256,crest));
  function figure(x,skin,shirt,student) {
    shirt=finish(shirt,.84,0,cotton);
    const g=group(root,x,0,figureZ);
    g.name=student?'Boy':'Friend';
    for(const side of [-1,1]){
      box(g,.18*side,.63,0,.27,.67,.33,'#334f57');
      ball(g,.18*side,.365,.09,.17,.09,.26,ivory);
    }
    const body=lathe(g,0,.88,0,[[.26,0],[.34,.08],[.346,.24],[.36,.27],[.345,.3],
      [.35,.38],[.346,.43],[.36,.63],[.357,.76],[.31,.87],[.22,.93],[0,.93]],shirt);
    body.scale.z=.77;
    // Piped school polos, backpack straps and a stitched crest.
    const piping=student?'#983420':'#173f47';
    for(const side of [-1,1]){
      const x=.244*side;
      curve(g,[[x,1.16,.185],[x,1.57,.209],[x,1.767,.131],[x,1.78,-.122],[x,1.40,-.284]],.038,piping);
      rounded(g,x,1.49,.252,.085,.057,.017,.01,brass);
    }
    rounded(g,0,1.41,-.326,.60,.753,.225,.105,piping);
    rounded(g,0,1.36,-.45,.51,.39,.073,.064,shirt);
    box(g,0,1.568,.269,.055,.27,.021,piping);
    for(const y of [1.48,1.56,1.64]) ball(g,0,y,.284,.014,.014,.007,ivory);
    ball(g,.13,1.494,.259,.071,.071,.019,ivory);
    mesh(g,new T.CircleGeometry(.066,28),patch,.13,1.494,.279).rotation.y=.21;
    cylinder(g,0,1.84,0,.138,.15,.20,skin);
    for(const side of [-1,1]){
      const collar=rounded(g,.092*side,1.733,.218,.132,.14,.036,.014,ivory);collar.rotation.z=-side*.53;
    }
    const head=group(g,0,2.20,0);head.rotation.y=student ? .46 : -.46;
    return {g,skin,shirt,head,piping,...sculptHead(head,skin,student)};
  }

  // Position each wrist from its elbow and let the object determine the grip.
  function arm(fig,side,pose) {
    const a=V(side*.31,1.65,.015),upperEnd=V(0,0,0);
    const sleeve=cylinder(fig.g,0,0,0,.126,.142,1,fig.shirt);
    const upper=cylinder(fig.g,0,0,0,.084,.098,1,fig.skin);
    const fore=lathe(fig.g,0,0,0,[[.082,-.5],[.093,-.36],[.083,-.12],[.063,.32],[.062,.5]],fig.skin);
    fore.name=pose+' forearm';
    const joint=ball(fig.g,0,0,0,.088,.088,.088,fig.skin);
    joint.name=pose+' elbow';
    const cuff=cylinder(sleeve,0,.37,0,.131,.131,.11,fig.piping);
    cylinder(cuff,0,-.86,0,.13,.13,.62,ivory);
    ball(fig.g,a.x,a.y,a.z,.142,.135,.14,fig.shirt);
    const palm=group(fig.g);
    palm.name=pose+' hand';
    const serving=pose==='Receiving', tossing=pose==='Throwing';
    // A flatter heel and a broad knuckle line blend into the tapered wrist.
    const pad=ball(palm,0,0,0,.081,.087,.055,fig.skin);
    const wrist=V(0,0,0);
    const thumb=group(palm);
    thumb.name=serving ? 'Toast thumb' : pose+' thumb';
    if(serving || tossing) ball(thumb,-.005,.020,0,.019,.005,.014,'#e5a47d');
    const digits=makeDigits(T,palm,pose,surface(fig.skin),thumb);
    const heel=ball(fig.g,0,0,0,.061,.06,.061,fig.skin);
    heel.name=pose+' wrist';
    if(tossing) {
      cylinder(fore,0,.30,0,.076,.082,.14,ink);
      cylinder(fore,0,.30,0,.079,.082,.054,gold);
    }
    return (b,c,angle=0,blend=0,curl=0,resting=0)=>{
      upperEnd.copy(a).lerp(b,.59);
      wrist.copy(b).sub(c).setLength(.046).add(c);
      pin(sleeve,a,upperEnd);pin(upper,upperEnd,b);pin(fore,b,wrist);
      joint.position.copy(b);
      heel.position.copy(wrist);
      palm.position.copy(c);
      palm.rotation.set(0,0,angle);
      if(serving) {
        pad.scale.set(.086,.052+.012*blend,.077);
        pad.position.x=-.024*blend;
        palm.quaternion.slerp(snack.quaternion,blend);
      } else if(tossing) {
        // Roll the wrist palm-down as it comes to rest on the tiles.
        palm.rotateY(-.72*resting);
        palm.rotateX(-1.24*resting);
        pad.scale.set(mix(.081,.086,meal.reach),mix(.087,.061,meal.reach),mix(.055,.075,meal.reach));
        pad.position.x=-.024*meal.reach;
        if(meal.reach) {
          oppositeGrip.copy(snack.quaternion).multiply(halfTurn);
          palm.quaternion.slerp(oppositeGrip,meal.reach);
        }
      } else {
        palm.quaternion.slerp(phone.quaternion,1-blend);
        pad.scale.x=.060+.012*blend;
      }
      digits(blend,curl,meal);
    };
  }
  const player=figure(-1.055,'#c7895f','#e89349',true);
  player.smile.name='Player mouth';
  const receiving=arm(player,-1,'Receiving');
  const throwing=arm(player,1,'Throwing');
  const friend=figure(1.62,'#dfaa80','#448d88',false);
  const filming=arm(friend,-1,'Filming');
  const cheering=arm(friend,1,'Cheering');
  const phone=group(friend.g,-.42,2.02,.46);phone.rotation.y=-.22;phone.rotation.z=-.08;
  rounded(phone,0,0,0,.45,.245,.064,.037,brass);
  rounded(phone,0,0,.006,.438,.232,.064,.034,finish('#173036',.28,.3));
  rounded(phone,0,0,-.034,.413,.208,.012,.02,finish('#305665',.13));
  ring(phone,0,0,.041,.036,.005,brass).rotation.x=0;
  ball(phone,-.15,.06,.047,.041,.041,.012,ink);
  ball(phone,-.15,.06,.056,.026,.026,.01,'#8da4b2');
  ball(phone,-.084,.06,.044,.012,.012,.005,ivory);

  // Ribbed PET shell, partial fill, printed band, tamper seal and screw cap.
  const bottle=group(root);bottle.name='Flipping water bottle';
  const shell=new T.MeshPhysicalMaterial({color:0x92e9fa,transparent:true,opacity:.35,roughness:.11,depthWrite:false,clearcoat:1});
  const ribs=[];
  for(let i=0;i<4;i++){const h=.065+i*.073;ribs.push([.137,h],[.15,h+.017],[.15,h+.044]);}
  const pet=lathe(bottle,0,-half,0,[[.01,0],[.115,0],[.144,.032],...ribs,[.149,.54],
    [.145,.57],[.151,.58],[.148,.60],[.134,.64],[.083,.715],[.068,.74],[.068,.82]],shell);
  pet.renderOrder=3;
  pet.userData.noShadow=true;
  // During a flip, liquid spreads along the inside wall, then runs back into
  // the base. The quartic surface has mean height 1/3 over a circular disk,
  // so lifting the rim by 2h and lowering the middle by h preserves volume.
  const water=finish('#0e99bf',.13,.05);
  water.transparent=true;water.opacity=.85;
  const radius=.134;
  const profile=[[0,0],[.115,0],[radius,.035]];
  for(let i=16;i>=0;i--) profile.push([radius*i/16,.287]);
  const liquid=lathe(bottle,0,-half+.01,0,profile,water);
  liquid.name='Bottle water';
  liquid.renderOrder=1;
  liquid.userData.noShadow=true;
  const waterline=ring(bottle,0,-.153,0,radius,.005,'#bcffff');
  const vertices=liquid.geometry.attributes.position;
  vertices.setUsage(T.DynamicDrawUsage);
  const fillShape=vertices.array.slice();
  const bubbles=[-.072,.06,.017,-.04,.105,-.089,.042,.089].map((x,i)=>{
    const r=i%2 ? .009 : .005;
    return ball(bottle,x,-.22,Math.sqrt(radius**2-x*x)-.006,r,r,r,'#c8ffff');
  });
  let lastSlosh;
  function slosh(t) {
    if(t===lastSlosh) return;
    lastSlosh=t;
    const flight=progress((t-.8)/1.55), impact=Math.max(0,t-2.35);
    const wave=Math.sin(Math.PI*flight);
    const damping=Math.exp(-4.4*impact);
    const slope=.35*Math.sin(flight*4*Math.PI)+.52*Math.sin(impact*22)*damping;
    const spread=.096*wave**2+.032*Math.sin(impact*19)*damping;
    waterline.position.y=-.153+2*spread;
    waterline.rotation.z=Math.atan(slope);
    waterline.scale.x=Math.hypot(1,slope);
    for(let i=0; i<vertices.count; i++) {
      const x=fillShape[i*3], y=fillShape[i*3+1], z=fillShape[i*3+2];
      if(y<.22) continue;
      const r2=(x*x+z*z)/(radius*radius);
      vertices.setY(i,y+x*slope+spread*(3*r2*r2-1));
    }
    vertices.needsUpdate=true;
    liquid.geometry.computeVertexNormals();
    bubbles.forEach((bubble,i)=>{
      const x=bubble.position.x;
      const rise=.038*Math.sin(i*2+flight*7+impact*9)*damping;
      bubble.position.y=waterline.position.y+x*slope-.045-.021*i+rise;
    });
  }
  const print=finish('white',.34,0,canvasMap(T,1024,160,bottlePrint));
  mesh(bottle,new T.CylinderGeometry(.154,.154,.156,48,1,true),print,0,-.011,0).rotation.y=Math.PI/2;
  // Small water beads catch the key light on the shoulder, clear of the label.
  const droplets=new T.InstancedMesh(new T.SphereGeometry(1,8,6),
    new T.MeshPhysicalMaterial({color:0xceffff,clearcoat:1,transparent:true,opacity:.57,roughness:.05,depthWrite:false}),48);
  const bead=new T.Object3D();
  for(let i=0;i<droplets.count;i++) {
    const a=i*2.4, f=(i*37%53)/53;
    const h=i%2 ? .078+.117*f : -.123-.235*f;
    const r=.147-Math.max(0,h-.15)*.34;
    const size=.003+.006*(.5+.5*Math.sin(i*1.68))**2;
    bead.position.set(r*Math.sin(a),h,r*Math.cos(a));
    bead.scale.set(size,size*1.27,size);
    bead.updateMatrix();droplets.setMatrixAt(i,bead.matrix);
  }
  droplets.userData.noShadow=true;droplets.renderOrder=4;
  bottle.add(droplets);
  const glint=new T.MeshBasicMaterial({color:'#e5ffff',transparent:true,opacity:.83,depthWrite:false});
  for(const side of [-1,1]) {
    const stripe=curve(bottle,[[side*.089,.073,.119],[side*.089,.14,.119],[side*.075,.198,.111],[side*.048,.25,.081]],side===1?.009:.005,glint);
    stripe.userData.noShadow=true;stripe.renderOrder=4;
    const gleam=ball(bottle,side*.093,-.268,.116,.006,.091,.005,glint);
    gleam.userData.noShadow=true;gleam.renderOrder=4;
  }
  ring(bottle,0,.3,0,.084,.009,'#d6ffff');
  cylinder(bottle,0,.331,0,.082,.082,.026,'#017675');
  cylinder(bottle,0,.393,0,.091,.093,.099,finish('#ef3119',.32));
  ring(bottle,0,.438,0,.084,.007,red);
  const capKnurl=new T.InstancedMesh(unitBox,surface('#ff5c38'),28);
  const rib=new T.Object3D();
  for(let i=0;i<capKnurl.count;i++) {
    const angle=i*Math.PI*2/capKnurl.count;
    rib.position.set(.092*Math.sin(angle),.394,.092*Math.cos(angle));
    rib.rotation.y=angle;rib.scale.set(.009,.072,.008);
    rib.updateMatrix();capKnurl.setMatrixAt(i,rib.matrix);
  }
  bottle.add(capKnurl);
  const target=finish('white',.43,0,canvasMap(T,512,512,landingPad));
  const pad=mesh(root,new T.CircleGeometry(.356,56),target,.32,top,.59);
  pad.rotation.x=-Math.PI/2;
  const footprint=contact(root,.32,top+.006,.59,.235);
  const burst=group(root,.32,top+.38,.59);
  const rays=[];
  for(let i=0;i<8;i++){
    const angle=(i/7-.5)*Math.PI*1.35;
    const ray=group(burst);
    ray.rotation.z=angle;
    const dash=ball(ray,0,.53,0,.024,.113,.02,i%2?bulb:gold);
    dash.userData.noShadow=true;
    rays.push(dash);
  }

  let selected = null;
  let started = 0;
  const storyCards = chapters.map((chapter,index) => ({
    ...chapter, index, step:(index+1)+' / 4', tone:index===3?'complete':'thinking',
  }));
  const cameraCue = {x:0,y:0,z:0,distance:1,yaw:0,minWidth:0};
  const shots = [
    [0,.21,.57,.73,-.015,5.85], [1.35,1.39,-.77,.363,.065,3.28],
    [0,-.27,.36,.76,.01,6.23], [-.28,-.39,.42,.75,.045,6.3],
  ];
  const cameraKeys = Object.keys(cameraCue);
  const phoneHand=V(0,0,0), phoneElbow=V(0,0,0);
  let lastSignFrame;
  const receipt=group(root,-2.30,2.13,.37);
  receipt.name='Reward sign';
  cylinder(receipt,0,-.94,0,.087,.151,.058,brass);
  cylinder(receipt,0,-.68,0,.024,.024,.53,brass);
  rounded(receipt,0,0,0,1.38,.82,.04,.025,brass);
  label(receipt,0,0,.026,1.33,.78,'#fff0cf',(ctx,write)=>{
    ctx.textAlign='center';
    write('KAYA TOAST',512,163,120,'#265348','Georgia',700,910);
    write('1  ×  FREE SNACK',512,310,92,'#265348');
    ctx.fillStyle='#ba9f78';
    for(let i=0;i<21;i++) ctx.fillRect(47+i*45,369,28,9);
    write('REWARD COST   S$3',512,504,86,'#a44832','Arial',700,914);
  });
  rounded(receipt,0,.397,.031,.246,.074,.041,.013,glaze);
  const prizeHand=V(0,0,0), prizeElbow=V(0,0,0);
  const shoulder=V(0,0,0),axis=V(0,0,0),down=V(0,0,0),out=V(0,0,0),elbow=V(0,0,0);
  // Solve both arms against the moving grips. When a low elbow would hit the
  // counter, swing it outward around the shoulder-to-palm axis instead.
  function eatingElbow(side,hand,target,weight) {
    shoulder.set(side*.31,1.65,.015);
    axis.subVectors(hand,shoulder);
    const span=axis.length();
    axis.normalize();
    const radius=Math.sqrt(Math.max(0,.484**2-span**2/4));
    out.set(side*axis.z,0,-side*axis.x).normalize();
    down.set(0,-1,0).addScaledVector(axis,axis.y).normalize();
    elbow.copy(shoulder).lerp(hand,.5);
    const lower=Math.min(.82,(elbow.y-top-.119)/Math.max(.001,-radius*down.y));
    elbow.addScaledVector(down,lower*radius).addScaledVector(out,Math.sqrt(1-lower*lower)*radius);
    target.lerp(elbow,weight);
  }
  const cheerHand=V(0,0,0), cheerElbow=V(0,0,0);
  const b=V(0,0,0),c=V(0,0,0),a=V(.31,1.65,.015),reach=V(0,0,0),bend=V(0,0,0);
  function animate(elapsed) {
    const age=Math.max(0,elapsed*playbackRate-started);
    const {index,seconds}=chapterAt(age,selected);
    root.userData.story=storyCards[index];
    const previous=shots[(index+shots.length-1)%shots.length];
    const transition=selected===null && age>=chapters[0].duration
      ? smooth(progress(seconds/(index===1 ? .32 : .62))) : 1;
    cameraKeys.forEach((key,i)=>{cameraCue[key]=mix(previous[i],shots[index][i],transition);});
    const retract = index===0 ? smooth(progress((seconds-2.35)/.95)) : 1;
    photo.visible = retract<1;
    photo.position.y=2.56+retract*3.1;
    photo.rotation.x=-retract*.78;
    const chartTime = index===1 ? Math.max(0,seconds-.32) : 7;
    const frame = Math.min(24, Math.floor(chartTime*24));
    if (index===0 && lastSignFrame!==-1) {
      sign.userData.repaint((ctx,write)=>{
        write('2016',35,207,206,'#f7c77b','Georgia',700,455);
        write('BOTTLE FLIP',537,139,65,ivory,'Arial',700,453);
        write('CHALLENGE',537,220,65,ivory,'Arial',700,453);
        ctx.fillStyle='#739783';ctx.fillRect(38,270,944,4);
        write('FROM THE CAMERA ROLL',40,345,46,'#bddece');
      });
      lastSignFrame=-1;
    } else if (index!==0 && lastSignFrame!==frame) {
      paintChart(chartTime);
      lastSignFrame=frame;
    }

    const isReward = index===3;
    const slide = isReward ? smooth(progress(seconds/1.8)) : 0;
    const trayLane = smooth(progress(slide/.34))*(1-smooth(progress((slide-.69)/.31)));
    const liftSnack = isReward ? smooth(progress((seconds-1.8)/1.15)) : 0;
    const sinceBite=isReward ? seconds-biteTime : -10;
    const approach=smooth(progress((sinceBite+.96)/.84));
    const retreat=smooth(progress((sinceBite-.06)/.7));
    const contact=approach*(1-retreat);
    const jawOpen=approach*(1-smooth(progress((sinceBite+.13)/.15)));
    const crunch=smooth(progress((sinceBite+.14)/.16))*(1-smooth(progress((sinceBite-.02)/.24)));
    meal.reach=isReward ? smooth(progress((seconds-1.59)/.83)) : 0;
    meal.hold=isReward ? smooth(progress((seconds-2.25)/.26)) : 0;
    meal.pressure=crunch;
    const chew=smooth(progress(sinceBite/.36))*(1-smooth(progress((sinceBite-1.43)/.53)))
      *(.5-.5*Math.cos(13*sinceBite));
    saucer.position.x=mix(2.31,-1.29,slide);
    saucer.position.z=mix(mix(.84,.61,slide),1.107,trayLane);
    receipt.visible=isReward && seconds>2;
    receipt.scale.setScalar(smooth(progress((seconds-2)/.55)));
    receipt.position.y=top-.002+.969*receipt.scale.y;

    const time = 4.225 + (index===2 ? Math.min(seconds,3.6) : index===3 ? 3.6 : 0);
    const p=flipPose(time), t=(time+1.575)%5.8;
    const cheer = index===2
      ? smooth(progress((seconds-2.35)/.4))*(1-smooth(progress((seconds-5.3)/.7)))
      : 0;
    cheerElbow.set(mix(.39,.62,cheer),mix(1.45,1.96,cheer),.24);
    const height=progress((p.y-rest)/1.1);
    if (index===2) {
      const landing=smooth(progress((seconds-1.9)/.5))*(1-smooth(progress((seconds-3.0)/.85)));
      cameraCue.y+=.23*height-.14*landing;
      cameraCue.x+=.12*landing;
      const focus=smooth(progress((seconds-.54)/.84))*(1-smooth(progress((seconds-2.7)/1.12)));
      cameraCue.distance-=.27*focus;
      cameraCue.y+=(.36*height-.095*landing)*focus;
      cameraCue.yaw+=.175*focus;
      cameraCue.x+=.11*focus;
    }
    if(isReward) {
      // Follow the plate across the tiles, then hold on the winner and the reward.
      const returnToTable=selected===null ? smooth(progress((seconds-4.93)/1.07)) : 0;
      const reveal=smooth(progress((seconds-.28)/1.96))*(1-returnToTable);
      const glide=Math.sin(slide*Math.PI);
      cameraCue.x+=.26*glide-.10*reveal;
      cameraCue.y+=.154*reveal-.13*glide;
      cameraCue.distance-=.064*glide+.096*reveal;
      cameraCue.yaw-=.039*reveal;
      cameraCue.minWidth+=.39*reveal;
      const closeUp=smooth(progress((seconds-2.23)/1.04))*(1-returnToTable);
      cameraCue.x-=.71*closeUp;
      cameraCue.distance-=.248*closeUp;
      cameraCue.minWidth-=2.97*closeUp;
      cameraCue.y-=.105*closeUp;
    }
    // The phone follows the arc, then stays trained on the landing.
    const phoneLift=index===2 ? .14*height : 0;
    phone.position.y=1.899+phoneLift;
    phone.rotation.x=-phoneLift*.75;
    // Both grips use phone coordinates, including its pitch and roll.
    phoneHand.set(-.254,-.055,0).applyQuaternion(phone.quaternion).add(phone.position);
    phoneElbow.set(-.57,1.47+phoneLift*.45,.18);
    filming(phoneElbow,phoneHand);
    cheerHand.set(.254,-.055,0).applyQuaternion(phone.quaternion).add(phone.position);
    cheerHand.x=mix(cheerHand.x,.53,cheer);
    cheerHand.y=mix(cheerHand.y,2.34,cheer);
    cheerHand.z=mix(cheerHand.z,.28,cheer)+.13*Math.sin(Math.PI*cheer);
    cheering(cheerElbow,cheerHand,-.23*cheer,cheer);
    player.head.rotation.x=.11-.39*height+.09*liftSnack+.082*crunch-.083*retreat+.045*chew;
    player.head.rotation.y=.48+.23*progress((p.x+.54)/.86)-.81*liftSnack+.15*retreat;
    player.head.position.z=.109*contact;
    friend.head.rotation.x=.13-.36*height;
    friend.head.rotation.y=-.54+.14*height;
    for (let i=0;i<2;i++) {
      const fig=i ? friend : player;
      const blink=Math.max(i ? 0 : crunch,progress(1-Math.abs((age+i*1.4)%3.47-2.65)/.088));
      for(const {socket,eye} of fig.eyes) {
        socket.scale.y=1-.93*blink;
        eye.position.x=i ? -.013 : .012-.027*liftSnack;
        eye.position.y=.019*height-.008-.004*liftSnack;
      }
      for (const brow of fig.brows) brow.position.y=.105+.024*height+.012*cheer;
      fig.smile.scale.y=.025+.89*cheer+liftSnack*.68+.26*height;
      fig.head.rotation.z=(i ? -.075 : .07)*cheer;
      fig.head.position.y=2.20+.008*Math.sin(age*3+i)+.033*cheer;
    }
    player.smile.scale.y=mix(player.smile.scale.y,1.83*jawOpen+.05+.44*chew+.6*smooth(progress(sinceBite-1.38)),approach);
    player.smile.position.y=-.141-.022*jawOpen-.012*chew;
    player.head.position.y-=.04*contact+.012*chew;
    player.head.scale.y=1+.036*jawOpen+.021*chew;

    // Align the corner with the animated mouth, swap the outline as the teeth
    // close, then turn the toasted face out so the missing piece reads clearly.
    whole.visible=sinceBite<0;
    bitten.visible=!whole.visible;
    const lower=smooth(progress((sinceBite-.73)/.98));
    snack.rotation.set(.25*liftSnack-.105*contact+.37*retreat+.14*lower,
      -.23+.14*liftSnack+.067*contact+.10*retreat,
      -.06*liftSnack+.17*contact+.098*retreat-.054*lower);
    snack.scale.set(toastWidth,toastThickness*(1-.18*crunch),toastWidth);
    mouth.copy(player.smile.position).multiply(player.head.scale).applyQuaternion(player.head.quaternion)
      .add(player.head.position).add(player.g.position);
    corner.set(.18,.071,-.15).multiply(snack.scale).applyQuaternion(snack.quaternion);
    // Lead the bite with the corner, pause at the lips, then let the hands
    // drop together in two beats while he chews.
    const gather=smooth(progress((liftSnack-.12)/.88));
    snack.position.set(saucer.position.x+.164*gather+.039*retreat,
      top+.052+.05*toastThickness+.515*liftSnack-.042*retreat-.117*lower+.009*chew,
      saucer.position.z-.173*gather+.063*retreat+.045*lower).lerp(mouth.sub(corner),contact);
    const reachSnack=isReward ? smooth(progress((seconds-1.28)/.52)) : 0;
    const support=smooth(progress((liftSnack-.105)/.17));
    // Keep the thumb on the upper crust as the palm drops past the rim.
    meal.pinch=smooth(progress(liftSnack/.125));
    const rimClearance=.059*(1-meal.pinch);
    gripPoint.set(-.284*snack.scale.x-.061,.071*snack.scale.y+rimClearance,0).applyQuaternion(snack.quaternion)
      .add(snack.position).sub(player.g.position);
    // Approach from outside the rim, lift the wrist over it and only curl
    // underneath once the sandwich is above the plate.
    const reachArc=Math.sin(Math.PI*reachSnack);
    prizeHand.set(-.367,1.238,.416).lerp(gripPoint,reachSnack);
    prizeHand.x-=.23*reachArc;
    prizeHand.y+=.16*reachArc;
    eatingElbow(-1,prizeHand,prizeElbow,1);
    receiving(prizeElbow,prizeHand,-.10,reachSnack,support);

    crumbs.visible=sinceBite>=0;
    if(crumbs.visible) crumbs.children.forEach((piece,i)=>{
      const t=progress((sinceBite-i*.026)/.54);
      const x=(i-2.5)*.058;
      piece.visible=t>0;
      piece.position.set(-1.108+(.5*x)+(-.18+.5*x)*t,1.95+.11*t-.831*t*t,
        .24+(.33+.12*Math.sin(i*5))*t);
      piece.rotation.set(t*(8+i),t*11,i*2+t*7);
    });
    steam.forEach((vapour,i)=>{
      const phase=(age*.65+i*.5)%1;
      vapour.position.y=.41+.24*phase;
      vapour.rotation.y=phase*4;
      vapour.material.opacity=.43*Math.sin(phase*Math.PI);
    });
    bottle.position.set(p.x,p.y,.59);bottle.rotation.z=p.angle;
    slosh(t);
    footprint.position.x=p.x;
    footprint.scale.setScalar(1+height*.88);
    footprint.material.opacity=.67-.58*height;
    const flash=index===2 ? progress((seconds-2.35)/.64) : 0;
    burst.visible=flash>0 && flash<1;
    if(burst.visible) for(const ray of rays) {
      ray.position.y=.34+.49*(1-(1-flash)**2);
      ray.scale.y=.135*Math.sin(Math.PI*flash);
    }
    // Use a two-link solution so the elbow follows the wrist through release and retrieval.
    const release=smooth(progress((t-.8)/.59));
    const open=smooth(progress((t-.8)/.14));
    const curl=smooth(progress((t-1.04)/.56));
    const settle=smooth(progress((t-1.05)/.82));
    // The base swings toward the throwing arm. Pull the wrist behind the
    // plane of the spin while the bottle travels forward out of the grip.
    const recoil=smooth(progress((t-.8)/.135))*(1-release);
    const handX=mix(-.769,-.56,release)+.183*settle-.04*cheer-.19*recoil;
    const resting=settle*(1-cheer);
    const handY=mix(rest+.495,1.62,release)+.19*Math.sin(Math.PI*release)-.328*settle+.35*cheer-.061*resting;
    c.set(mix(handX,p.x-.229,p.grip)-player.g.position.x,mix(handY,p.y+.135,p.grip),
      .59-player.g.position.z+.026-.19*release-.267*recoil);
    reach.copy(c).sub(a);const len=reach.length();reach.normalize();
    bend.set(mix(-.42,.84,release),-1,-.32);bend.addScaledVector(reach,-bend.dot(reach)).normalize();
    b.copy(a).lerp(c,.5).addScaledVector(bend,Math.sqrt(Math.max(0,.516**2-len**2/4)));
    // Keep the elbow outside the shirt as the forearm folds back on release.
    b.x=Math.max(.225+.18*recoil,b.x);
    b.y=Math.max(1.27,b.y);
    if(meal.reach) {
      // The second hand waits for the saucer to pass, coming around its rim
      // from the right. A small offset keeps the fingertips clear of the bite.
      gripPoint.set(.284*snack.scale.x+.061,.071*snack.scale.y,.034)
        .applyQuaternion(snack.quaternion).add(snack.position).sub(player.g.position);
      c.lerp(gripPoint,meal.reach);
      const arc=Math.sin(Math.PI*meal.reach);
      c.x+=.066*arc;c.y+=.187*arc*(1-meal.reach);c.z+=.052*arc;
    }
    // Tuck the elbow before reaching so the forearm doesn't stretch as the hand lifts.
    if(isReward) eatingElbow(1,c,b,smooth(progress((seconds-1.04)/.55)));
    throwing(b,c,.72*open-.55*curl-.365*settle+.635*cheer,open,curl,resting);
  }
  // The fixed shutters, counter trim, tiles and awning share box geometry.
  // Draw one batch per finish instead of a separate draw per slat in both passes.
  const fixed=new Map();
  for (const part of root.children) {
    if (part.geometry!==unitBox) continue;
    if (!fixed.has(part.material)) fixed.set(part.material,[]);
    fixed.get(part.material).push(part);
  }
  for (const [material, parts] of fixed) {
    if(parts.length<3) continue;
    const batch=new T.InstancedMesh(unitBox,material,parts.length);
    parts.forEach((part,i)=>{
      part.updateMatrix();
      batch.setMatrixAt(i,part.matrix);
      root.remove(part);
    });
    root.add(batch);
  }
  Object.assign(root.userData,{
    artifactId:87, studioProfile:'kopitiam', displayBase:false, groundLevel:0, framingTargetY:2.29,
    contentBounds:new T.Box3(V(-3.21,0,-1.64),V(3.21,4.79,1.64)),
    initialYaw:-.095, initialElevation:.17, autoOrbit:false, cameraFitSway:0,
    cameraCue, realTimeAnimation:true, animate,
    setStep(index,elapsed,paused) {
      selected=index;
      const preview=paused && index!==null ? [1,2,1.575,4.36][index] : 0;
      started=elapsed*playbackRate-preview;
    },
  });
  animate(0);
  return root;
}
