import { chapters, chapterAt, chartAt, totalViews, growth } from './reminiscence-tour.js';

const playbackRate = 1.15;
const top = 1.16, half = .45, rest = top + half;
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
    ivory='#fff0cf', wood='#885237', hair='#302b30', ink='#183331';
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
  function label(p,x,y,z,w,h,bg,paint) {
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);
    const ctx=canvas.getContext('2d');
    const write=(v,X,Y,size,c,font='Arial',weight=700)=>{
      ctx.fillStyle=c;ctx.font=weight+' '+size+'px '+font;ctx.fillText(v,X,Y);
    };
    function redraw(painter) {
      ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
      painter(ctx,write,canvas.height);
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
  box(root,0,.66,.63,5.72,.76,1.35,jade);
  box(root,0,.38,.63,5.77,.07,1.38,dark);
  box(root,0,1.055,.65,5.94,.12,1.52,wood);
  box(root,0,1.135,.65,5.97,.05,1.55,ivory);
  label(root,0,.73,1.311,5.45,.53,dark,(_,w)=>{
    w('Flip for a free snack',32,74,58,ivory,'Georgia');
    w('LAND IT UPRIGHT',731,47,31,'#ffc573');
    w('ONE TRY PER DAY',731,76,23,ivory);
  });
  for(const x of [-2.81,2.81]) box(root,x,2.22,-1,.11,3.94,.13,wood);
  box(root,0,3.70,-1.05,5.75,1.26,.14,jade);
  label(root,-1.52,3.72,-.969,2.33,.97,ivory,(_,w)=>{
    w('S I N G A P O R E     /     0 8 7',48,76,40,dark);
    w('Kopitiam',37,245,191,jade,'Georgia');
    w('A F T E R   S C H O O L',48,373,58,red);
  });
  box(root,1.36,3.72,-.947,2.92,1.19,.13,gold);
  const sign = label(root,1.36,3.72,-.872,2.85,1.09,dark,()=>{});
  function paintChart(seconds) {
    const { counts, confirmed, completed, month } = chartAt(seconds);
    sign.userData.repaint((ctx, write) => {
      write('Bottle flip interest',30,75,75,ivory,'Georgia');
      write('ENGLISH WIKIPEDIA  /  WORLDWIDE VIEWS',32,125,31,'#bddece');
      for (let i = 0; i < counts.length; i++) {
        const y = 161 + i*81;
        write(String(2025 + i),32,y+39,47,ivory);
        ctx.fillStyle='#285851';ctx.fillRect(172,y,393,47);
        ctx.fillStyle=i ? '#ffbe6b' : '#a8d2c4';
        ctx.fillRect(172,y,393*counts[i]/totalViews[1],47);
        write(confirmed[i].toLocaleString('en-US'),592,y+40,49,ivory);
      }
      write(completed===3 ? '+'+growth+'%' : month,755,260,72,'#ffc575','Georgia');
      write('CUMULATIVE VIEWS   /   SEP – NOV',32,355,32,'#bddece');
    });
  }
  // The back wall gives the stall depth when the visitor orbits the counter.
  box(root,0,1.64,-1.15,5.64,2.72,.14,'#ebd8aa');
  const tiles = label(root,0,.78,-1.072,5.63,.94,'#c0cdb5',(ctx,write,height)=>{
    const cell=height/3;
    for(let row=0; row<3; row++) for(let column=0; column<19; column++) {
      ctx.fillStyle=['#659a85','#83a993','#9bb9a1'][(column+row*2)%3];
      ctx.fillRect(column*cell,row*cell,cell-2,cell-2);
    }
  });
  tiles.userData.noReceiveShadow=true;
  for (const x of [-2.13,-.78,.59,1.97]) {
    box(root,x,2.18,-1.049,1.14,1.46,.09,wood);
    box(root,x,2.18,-.994,1.03,1.36,.06,'#214d46');
    for(let i=0;i<8;i++) {
      const slat=box(root,x,1.61+i*.16,-.932,.98,.105,.066,'#477e6e');
      slat.rotation.x=-.27;
    }
    box(root,x,2.18,-.893,.054,1.36,.06,'#a67e51');
  }
  for(let i=0;i<18;i++){
    const x=(i-8.5)*.332,c=i%2?'#ffdfad':red;
    const roof=box(root,x,4.64,-1.01,.334,.07,1.01,c);roof.rotation.x=.16;
    box(root,x,4.466,-.52,.334,.18,.055,c);
    const hem=cylinder(root,x,4.385,-.52,.165,.165,.055,c,24);
    hem.rotation.x=Math.PI/2;hem.scale.x=1;hem.scale.z=.47;
  }
  // A kopi cup and kaya toast set the scale of the little stall.
  cylinder(root,-2.29,top+.028,.81,.34,.30,.055,ivory);
  lathe(root,-2.29,top+.05,.81,[[0,0],[.17,0],[.225,.35],[.195,.35],[.17,.29],[0,.29]],ivory);
  cylinder(root,-2.29,top+.35,.81,.195,.19,.01,'#432a22');
  const handle=mesh(root,new T.TorusGeometry(.114,.035,12,24),ivory,-2.06,top+.25,.81);handle.scale.x=.8;
  const saucer=group(root,2.31,top,.84);
  cylinder(saucer,0,.038,0,.40,.30,.065,ivory);
  cylinder(saucer,0,.076,0,.32,.32,.013,'#86a88d');
  const snack=group(root);
  for (const [height, width, thickness, color] of [
    [.00,.58,.09,'#b07643'], [.052,.54,.025,'#c7ce82'],
    [.078,.53,.026,'#f5cf71'], [.142,.58,.10,'#d59655'],
    [.195,.53,.012,'#f2c685'],
  ]) box(snack,0,height,0,width,thickness,.40,color);
  for(let i=-1;i<=1;i++) {
    const mark=box(snack,.12*i,.203,0,.018,.007,.28,'#bd844b');
    mark.rotation.y=.35;
  }
  snack.rotation.y=-.23;

  // A worn instant print is the opening shot. The picture uses the existing
  // comic's three lower panels so the retrospective starts with the actual flip.
  const photo=group(root,0,2.56,1.69);
  photo.rotation.z=-.052;
  box(photo,0,0,0,3.86,2.32,.044,ivory);
  const printMap=new T.TextureLoader().load('/landing/assets/projects/087-bottle-flip-craze-analytics.webp',()=>root.userData.requestRender?.());
  printMap.colorSpace=T.SRGBColorSpace;
  printMap.repeat.set(.99,.808);printMap.offset.set(.005,.002);printMap.anisotropy=8;
  mesh(photo,new T.PlaneGeometry(3.65,1.77),new T.MeshBasicMaterial({map:printMap,toneMapped:false}),0,.16,.026).userData.noShadow=true;
  label(photo,0,-.915,.026,3.65,.32,'#fff0cf',(_,write)=>{
    write('After school, 2016',14,69,63,'#224e46','Georgia');
    write('CAMERA ROLL',727,56,34,'#9a513b');
  });
  for(const x of [-1.22,1.22]) {
    const tape=box(photo,x,1.145,.04,.46,.145,.015,'#e4b673');
    tape.rotation.z=x*.08;
  }

  // Hand-painted vinyl figures. Sleeves, forearms and hands share joints.
  function figure(x,skin,shirt,student) {
    const g=group(root,x,0,-.15);
    for(const side of [-1,1]){
      box(g,.18*side,.63,0,.27,.67,.33,'#334f57');
      ball(g,.18*side,.34,.09,.17,.09,.26,ivory);
    }
    const body=lathe(g,0,.88,0,[[.26,0],[.34,.08],[.36,.75],[.31,.87],[.22,.93],[0,.93]],shirt);body.scale.z=.77;
    box(g,.16,1.48,.242,.12,.12,.023,student?'#ffc67d':'#72b7ac');
    cylinder(g,0,1.84,0,.138,.15,.20,skin);
    for(const side of [-1,1]){
      const collar=box(g,.092*side,1.76,.191,.14,.14,.036,ivory);collar.rotation.z=-side*.53;
    }
    const head=group(g,0,2.20,0);head.rotation.y=student ? .46 : -.46;
    ball(head,0,0,0,.336,.391,.30,skin);
    for(const side of [-1,1]){
      ball(head,side*.316,-.005,0,.066,.09,.06,skin);
      ball(head,side*.124,.022,.278,.029,.039,.024,hair);
      ball(head,side*.124-.006,.035,.30,.009,.01,.004,ivory);
      const brow=ball(head,side*.124,.095,.275,.069,.015,.014,hair);brow.rotation.z=side*.10;
    }
    ball(head,.002,-.059,.30,.044,.048,.041,skin);
    const mouth=new T.CatmullRomCurve3([V(-.068,-.127,.277),V(0,-.15,.286),V(.065,-.123,.276)]);
    mesh(head,new T.TubeGeometry(mouth,9,.009,7,false),hair,0,0,0);
    ball(head,0,.195,-.038,.352,.243,.317,hair);
    for(let i=0;i<4;i++){
      const lock=ball(head,-.207+i*.109,.193+(i-1)*.036,.192,.139,.125,.108,hair);lock.rotation.z=-.70;
    }
    if(!student) ball(head,.16,.27,-.25,.175,.18,.17,hair);
    return {g,skin,shirt,head};
  }
  function arm(fig,side,elbow,hand) {
    const a=V(side*.31,1.65,.015);
    const upperEnd=V(0,0,0).copy(a).lerp(elbow,.59);
    const sleeve=rod(fig.g,a,upperEnd,.128,fig.shirt),upper=rod(fig.g,upperEnd,elbow,.086,fig.skin), fore=rod(fig.g,elbow,hand,.087,fig.skin);
    const joint=ball(fig.g,elbow.x,elbow.y,elbow.z,.092,.092,.092,fig.skin);
    const palm=ball(fig.g,hand.x,hand.y,hand.z,.105,.117,.095,fig.skin);
    ball(palm,-side*.67,.13,.25,.43,.63,.46,fig.skin);
    return (b,c)=>{upperEnd.copy(a).lerp(b,.59);pin(sleeve,a,upperEnd);pin(upper,upperEnd,b);pin(fore,b,c);joint.position.copy(b);palm.position.copy(c);};
  }
  const player=figure(-.92,'#bc815a','#e89349',true);
  const receiving=arm(player,-1,V(-.50,1.37,.13),V(-.34,1.27,.38));
  const throwing=arm(player,1,V(.51,1.36,.16),V(.56,1.60,.56));
  const friend=figure(1.62,'#dfaa80','#448d88',false);
  const filming=arm(friend,-1,V(-.50,1.52,.18),V(-.55,1.94,.47));
  const cheering=arm(friend,1,V(.36,1.41,.19),V(-.25,1.87,.47));
  const phone=group(friend.g,-.42,2.02,.46);phone.rotation.y=-.22;phone.rotation.z=-.08;
  box(phone,0,0,0,.45,.245,.064,ink);
  for(const x of [-.164,-.092]) ball(phone,x,.064,.038,.027,.027,.012,'#8da4b2');

  // Ribbed PET shell, partial fill, printed band, tamper seal and screw cap.
  const bottle=group(root);bottle.name='Flipping water bottle';
  const shell=new T.MeshPhysicalMaterial({color:0xbde6ed,transparent:true,opacity:.32,roughness:.13,metalness:.06,depthWrite:false,clearcoat:1});
  const ribs=[];
  for(let i=0;i<5;i++){const h=.07+i*.083;ribs.push([.133,h],[.147,h+.017],[.147,h+.042]);}
  lathe(bottle,0,-half,0,[[.01,0],[.115,0],[.142,.032],...ribs,[.148,.57],[.14,.62],[.083,.715],[.068,.74],[.068,.82]],shell).renderOrder=3;
  lathe(bottle,0,-half+.014,0,[[0,0],[.117,0],[.133,.04],[.134,.23],[.124,.245],[0,.24]],'#65c8d9');
  cylinder(bottle,0,.017,0,.149,.149,.118,'#f5e2ae');
  cylinder(bottle,0,-.012,0,.151,.151,.035,jade);
  cylinder(bottle,0,.329,0,.081,.081,.036,'#177d7b');
  cylinder(bottle,0,.389,0,.084,.085,.104,red);
  const dimple=cylinder(root,.32,top+.003,.59,.33,.33,.005,'#de9f48');
  cylinder(root,dimple.position.x,top+.007,.59,.28,.28,.004,ivory);

  let selected = null;
  let started = 0;
  const storyCards = chapters.map((chapter,index) => ({
    ...chapter, index, step:(index+1)+' / 4', tone:index===3?'complete':'thinking',
  }));
  const cameraCue = {x:0,y:0,z:0,distance:1,yaw:0};
  const shots = [
    [0,.21,.57,.73,-.015], [1.35,1.39,-.77,.46,.065],
    [0,-.27,.36,.76,.01], [-.28,-.39,.42,.75,.045],
  ];
  const cameraKeys = Object.keys(cameraCue);
  const phoneHand=V(0,0,0), phoneElbow=V(0,0,0);
  let lastSignFrame;
  const receipt=group(root,-2.21,2.18,.39);
  box(receipt,0,-.70,-.04,.06,.64,.06,wood);
  box(receipt,0,0,0,1.38,.82,.04,ivory);
  label(receipt,0,0,.025,1.33,.78,'#fff0cf',(ctx,write)=>{
    write('KAYA TOAST',43,138,126,'#265348','Georgia');
    write('1  ×  FREE SNACK',47,278,89,'#265348');
    ctx.fillStyle='#ba9f78';ctx.fillRect(48,329,920,7);
    write('REWARD COST   S$3',47,474,84,'#a44832');
  });
  const prizeHand=V(0,0,0), prizeElbow=V(0,0,0);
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
        write('2016',35,207,214,'#f7c77b','Georgia');
        write('BOTTLE FLIP',537,139,65,ivory);
        write('CHALLENGE',537,220,65,ivory);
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
    const liftSnack = isReward ? smooth(progress((seconds-1.8)/1.15)) : 0;
    saucer.position.x=mix(2.31,-1.29,slide);
    saucer.position.z=mix(.84,.54,slide);
    snack.position.set(saucer.position.x,top+.14+liftSnack*.53,saucer.position.z);
    snack.rotation.z=-liftSnack*.12;
    receipt.visible=isReward && seconds>2;
    receipt.scale.setScalar(smooth(progress((seconds-2)/.55)));
    const reachSnack=isReward ? smooth(progress((seconds-.8)/1)) : 0;
    prizeHand.set(mix(-.34,-.37,reachSnack),1.27+liftSnack*.53,mix(.38,.70,reachSnack));
    prizeElbow.set(-.55,1.38+liftSnack*.13,.18);
    receiving(prizeElbow,prizeHand);

    const time = index===2 ? Math.min(seconds,3.6)+4.225 : index===3 ? 1.65 : 4.225;
    const p=flipPose(time), t=(time+1.575)%5.8;
    const cheer = index===2
      ? smooth(progress((seconds-2.35)/.4))*(1-smooth(progress((seconds-5.3)/.7)))
      : 0;
    cheerHand.set(mix(-.25,.60,cheer),mix(1.87,2.61,cheer),mix(.47,.16,cheer));
    cheerElbow.set(mix(.36,.64,cheer),mix(1.41,2.02,cheer),.19);
    const height=progress((p.y-rest)/1.1);
    if (index===2) {
      const landing=smooth(progress((seconds-1.9)/.5))*(1-smooth(progress((seconds-3.0)/.85)));
      cameraCue.y+=.23*height-.14*landing;
      cameraCue.x+=.12*landing;
      cameraCue.distance-=.065*landing;
    }
    // The phone follows the arc, then stays trained on the landing.
    const phoneLift=index===2 ? .14*height : 0;
    phone.position.y=2.02+phoneLift;
    phone.rotation.x=-phoneLift*.75;
    phoneHand.set(-.55,1.94+phoneLift,.47);
    phoneElbow.set(-.50,1.52+phoneLift*.45,.18);
    filming(phoneElbow,phoneHand);
    cheerHand.y+=phoneLift*(1-cheer);
    cheering(cheerElbow,cheerHand);
    player.head.rotation.x=-.18*progress((p.y-rest)/1.1)+.12*liftSnack;
    friend.head.rotation.x=-.13*progress((p.y-rest)/1.1);
    bottle.position.set(p.x,p.y,.59);bottle.rotation.z=p.angle;
    // Use a two-link solution so the elbow follows the wrist through release and retrieval.
    const follow=Math.max(0,1-(t-.8)/.48);
    let handX=-.51,handY=1.75;
    if(t>=.8 && t<2.35){handX=-.51-.13*follow;handY=1.75+.41*follow+.22*Math.sin(Math.PI*follow);}
    c.set(mix(handX,p.x-.10,p.grip)-player.g.position.x,mix(handY,p.y+.19,p.grip),.59-player.g.position.z-.055);
    reach.copy(c).sub(a);const len=reach.length();reach.normalize();
    bend.set(.14,-1,-.32);bend.addScaledVector(reach,-bend.dot(reach)).normalize();
    b.copy(a).lerp(c,.5).addScaledVector(bend,Math.sqrt(Math.max(0,.59**2-len**2/4)));
    throwing(b,c);
  }
  Object.assign(root.userData,{
    artifactId:87, displayBase:false, groundLevel:0, framingTargetY:2.29,
    contentBounds:new T.Box3(V(-3.21,0,-1.64),V(3.21,4.79,1.64)),
    initialYaw:-.095, initialElevation:.17, autoOrbit:false, cameraFitSway:0,
    cameraCue, realTimeAnimation:true, animate,
    setStep(index,elapsed,paused) {
      selected=index;
      const preview=paused && index!==null ? [1,2,1.575,3.5][index] : 0;
      started=elapsed*playbackRate-preview;
    },
  });
  animate(0);
  return root;
}
