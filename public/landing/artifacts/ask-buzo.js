import { sculpture } from './sculpture.js';
import { prepareEvening } from './ask-buzo-night.js';

export const ITINERARY_CYCLE = 24;
const venues = ['cafe','concert','rooftop','fallback'];
const smooth = t => t*t*(3-2*t);

// Each stop has a two-second hold, then the next leg is traced. The last
// dotted branch is an alternative departure from the main route.
export function itineraryMoment(time) {
  const t = ((time % ITINERARY_CYCLE) + ITINERARY_CYCLE) % ITINERARY_CYCLE;
  const from = Math.floor(t/6), to = (from+1)%venues.length;
  const progress = smooth(Math.max(0,(t%6-2)/4));
  const weights = venues.map((_,i)=>i===from?1-progress:i===to?progress:0);
  return {t,from,to,progress,weights,venue:venues[progress<.5?from:to]};
}

// A miniature evening itinerary: conversation, café, music, rooftop, fallback.
export function createArtifact(THREE) {
  const {root,materials,mesh,box,disk,ball,line,finish}=sculpture(THREE);
  materials.leaf=new THREE.MeshStandardMaterial({color:0x758064,roughness:.92});
  materials.water=new THREE.MeshStandardMaterial({color:0x8aaaba,roughness:.4,metalness:.18});
  materials.lamp=new THREE.MeshStandardMaterial({color:0xffe1a6,emissive:0xffbe69,emissiveIntensity:.15});
  materials.leaf.color.setHex(0x2f5e46);
  materials.water.color.setHex(0x3f849e);
  materials.brass=new THREE.MeshStandardMaterial({color:0xd79c54,metalness:.55,roughness:.35});
  materials.jade=new THREE.MeshStandardMaterial({color:0x1c695e,roughness:.67});
  materials.velvet=new THREE.MeshStandardMaterial({color:0x761629,roughness:.84});
  materials.slate=new THREE.MeshStandardMaterial({color:0x20374c,roughness:.68});
  materials.glow=new THREE.MeshBasicMaterial({color:0xffdc78,toneMapped:false});
  const evening=prepareEvening(THREE,materials);
  const {glow}=evening;
  const preserved=[],lights=[];
  for(const venue of venues){
    const material=materials.lamp.clone();
    material.name='venue-'+venue;
    materials[venue]=material;
  }
  function group(name,x=0,y=0,z=0){const g=new THREE.Group();g.name=name;g.position.set(x,y,z);root.add(g);preserved.push(g);return g;}
  function ring(r,t,x,y,z,color='wood',parent=root){const m=mesh(new THREE.TorusGeometry(r,t,8,40),color,parent);m.position.set(x,y,z);return m;}
  function practical(venue,x,y,z,power){
    const g=group('venue-light-'+venue,x,y,z);
    const l=new THREE.PointLight(0xffbb64,0,2.1,2);
    g.add(l);lights.push({l,power,venue});
  }
  function plant(x,y,z,s=1){
    const pot=mesh(new THREE.CylinderGeometry(.105*s,.075*s,.16*s,16),'wood');pot.position.set(x,y+.08*s,z);
    for(let j=0;j<5;j++){const a=j*2.4;const leaf=ball(.07*s,x+Math.cos(a)*.055*s,y+.24*s+(j%2)*.04*s,z+Math.sin(a)*.055*s,'leaf');leaf.scale.set(.55,2.5,.65);leaf.rotation.z=Math.cos(a)*.45;}
  }
  function tree(x,z,s=.7){
    disk(.024*s,.29*s,x,.215+.145*s,z,'wood');
    for(const side of [-1,1]){
      const crown=mesh(new THREE.IcosahedronGeometry(.14*s,1),side===1?'jade':'leaf');
      crown.position.set(x+side*.047*s,.215+(.46+.08*side)*s,z);
      crown.scale.set(.73,1.65,.82);
      crown.rotation.z=side*-.21;
    }
  }
  function arch(w,h,depth,x,y,z,color='ivory'){
    const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(-w/2,h-w/2);shape.absarc(0,h-w/2,w/2,Math.PI,0,true);shape.lineTo(w/2,0);shape.closePath();
    const m=mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:16}),color);m.position.set(x,y,z);return m;
  }
  function chair(x,y,z,angle=0,color='blue'){
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=angle;root.add(g);
    disk(.115,.035,0,.24,0,color,g);
    for(const dx of [-.08,.08])for(const dz of [-.07,.07])box(.02,.25,.02,dx,.12,dz,color,g);
    line([[-.1,.25,-.07],[-.11,.5,-.07],[0,.58,-.07],[.11,.5,-.07],[.1,.25,-.07]],.017,color,g);
    for(const dx of [-.04,.04])line([[dx,.27,-.07],[dx,.52,-.07]],.012,color,g);
  }
  function cup(x,y,z){disk(.047,.065,x,y+.033,z);ring(.026,.007,x+.05,y+.035,z,'ivory');disk(.065,.013,x,y,z,'paper');disk(.038,.005,x,y+.066,z,'wood');}

  // Folded city map, fine street blocks, a river and two arched footbridges.
  box(6.52,.045,5.02,0,.023,0,'slate');
  box(6.58,.024,5.08,0,.058,0,'brass');
  box(6.6,.105,5.1,0,.119,0,'mapEdge');box(6.47,.026,4.97,0,.186,0,'map');
  for(let a=0;a<15;a++)for(let b=0;b<11;b++) {
    const x=-3.0+a*.425,z=-2.26+b*.43;
    const tile=box(.34,.012,.32,x,.207,z,(a+b)%4?'block':'alternateBlock');tile.rotation.y=((a+b)%3-1)*.12;
  }
  const riverPoints=[[1.03,0,-2.45],[1.13,0,-1.75],[1.0,0,-.85],[1.48,0,.25],[.8,0,1.10],[.38,0,2.46]];
  const river=line(riverPoints,.17,'water');river.scale.y=.08;river.position.y=.228;
  for(const [x,z,angle] of [[1.28,.25,.24],[.57,1.84,.34]]) {
    const bridge=new THREE.Group();bridge.position.set(x,.23,z);bridge.rotation.y=angle;root.add(bridge);
    const curve=[];for(let i=0;i<=12;i++){const u=i/12;curve.push([-.38+u*.76,.06+Math.sin(u*Math.PI)*.18,0]);}
    for(const dz of [-.15,.15])line(curve.map(([a,b])=>[a,b+.07,dz]),.025,'bridge',bridge);
    for(let i=0;i<12;i++){const u=(i+.5)/12;const step=box(.07,.04,.30,-.38+u*.76,.06+Math.sin(u*Math.PI)*.18,0,'ivory',bridge);step.rotation.z=Math.cos(u*Math.PI)*.58;}
  }
  // Quiet skyline behind the venues, so the stage stays the visual anchor.
  for(const [x,z,h,w] of [[-2.7,-2.0,.45,.25],[-1.55,-2.13,.70,.3],[-1.1,-2.04,1.03,.25],[-.5,-2.22,.70,.32],[.05,-2.10,.85,.32],[.66,-2.16,.65,.25],[2.65,-2.10,.52,.27],[2.98,-1.63,.36,.22]]){
    box(w,h,.23,x,.23+h/2,z,'roof');
    for(let j=0;j<Math.floor(h/.2);j++){
      const lit=(j+Math.floor(h*10))%2;
      box(.045,.065,.012,x,.34+j*.18,z+.121,lit?'lamp':'shade');
      if(lit)glow(x,.34+j*.18,z+.14,.28,0xff9a36,.53);
    }
  }
  const spire=mesh(new THREE.ConeGeometry(.09,.35,4),'roof');spire.position.set(-1.1,1.44,-2.04);
  const dome=ball(.17,.05,1.1,-2.1,'roof');dome.scale.y=.8;

  // Café storefront, scalloped awning, bistro chairs and cups.
  const cx=-2.05,cz=-.9,cy=.26;
  disk(.78,.065,cx,cy,cz,'terrace');
  ring(.75,.014,cx,.297,cz,'jade').rotation.x=Math.PI/2;
  box(1.13,.065,.18,cx,1.23,cz-.43,'jade');
  for(const dx of [-.515,-.31,.31,.515])box(.035,.78,.056,cx+dx,.70,cz-.316,'jade');
  for(const dx of [-.43,.43]){
    box(.15,.46,.022,cx+dx,.77,cz-.31,'cafe');
    glow(cx+dx,.77,cz-.24,.75,0xff9028,.50,0);
    for(const y of [.68,.84])box(.16,.023,.035,cx+dx,y,cz-.29,'wood');
  }
  practical('cafe',cx-.08,1.09,cz+.33,1.22);
  box(1.1,.80,.15,cx,.71,cz-.43);box(.38,.62,.02,cx,.66,cz-.343,'wood');
  box(.26,.51,.024,cx,.68,cz-.324,'shade');ball(.021,cx+.09,.65,cz-.30,'wood');
  for(const dx of [-.43,.43])box(.14,.48,.027,cx+dx,.77,cz-.335,'shade');
  for(let i=0;i<7;i++){
    const awning=box(.16,.045,.48,cx-.48+i*.16,1.12,cz-.21,i%2?'jade':'ivory');awning.rotation.x=.28;
    const scallop=ball(.079,cx-.48+i*.16,1.04,cz+.022,i%2?'jade':'ivory');scallop.scale.set(1,.6,.25);
  }
  disk(.29,.035,cx,.70,cz+.22);disk(.035,.39,cx,.485,cz+.22,'wood');disk(.16,.025,cx,.30,cz+.22,'wood');
  chair(cx-.43,.30,cz+.20,-Math.PI/2);chair(cx+.43,.30,cz+.20,Math.PI/2);
  cup(cx-.13,.727,cz+.18);cup(cx+.13,.727,cz+.29);plant(cx-.67,.29,cz-.11,.8);
  const lx=cx+.76,lz=cz-.18;disk(.085,.04,lx,.27,lz,'blue');disk(.023,.92,lx,.74,lz,'blue');
  glow(lx,1.22,lz+.08,.95,0xff9928,.9,0);
  box(.12,.18,.12,lx,1.22,lz,'cafe');const cap=mesh(new THREE.ConeGeometry(.12,.13,4),'blue');cap.position.set(lx,1.37,lz);cap.rotation.y=Math.PI/4;plant(cx+.64,.29,cz-.10,.79);

  // Full theatre proscenium, layered curtains and a miniature live band setup.
  const sz=-.66;
  disk(.83,.12,0,.32,sz,'red');disk(.76,.075,0,.417,sz,'red');
  ring(.77,.023,0,.405,sz,'brass').rotation.x=Math.PI/2;
  for(let i=0;i<=16;i++){
    const a=Math.PI*i/16;
    ball(.024,.658*Math.cos(a),1.36+.658*Math.sin(a),sz-.304,'concert');
    glow(.658*Math.cos(a),1.36+.658*Math.sin(a),sz-.26,.34,0xff9126,.82,1);
  }
  practical('concert',0,1.47,sz+.27,1.18);
  for(let i=0;i<3;i++)box(.92-i*.12,.055,.14,0,.28+i*.055,sz+.81-i*.10,'red');
  arch(1.48,1.65,.10,0,.45,sz-.44,'red');arch(1.18,1.42,.02,0,.46,sz-.325,'marquee');
  for(const side of [-1,1]) {
    box(.14,1.19,.18,side*.69,1.03,sz-.37,'red');disk(.12,.055,side*.69,.47,sz-.37,'red');
    for(let j=0;j<4;j++){
      const x=side*(.37+j*.057);
      line([[x,1.75,sz-.28],[x+side*.06,1.38,sz-.245],[x+side*.10,.94,sz-.24],[x+side*.035,.51,sz-.25]],.048,j%2?'velvet':'red');
    }
    line([[side*.3,1.83,sz-.26],[side*.43,1.67,sz-.22],[side*.59,1.71,sz-.26]],.06,'brass');
    box(.21,.51,.21,side*.66,.71,sz+.26,'blue');
    for(const y of [.59,.79]){const speaker=disk(.065,.015,side*.66,y,sz+.376,'ink');speaker.rotation.x=Math.PI/2;ring(.065,.008,side*.66,y,sz+.39,'shade');}
    for(let i=0;i<6;i++){
      ball(.021,side*.69,.65+i*.12,sz-.266,'concert');
      glow(side*.69,.65+i*.12,sz-.235,.25,0xff9026,.66,1);
    }
    ring(.121,.011,side*.69,.48,sz-.37,'brass').rotation.x=Math.PI/2;
  }
  // Musical note embossed on the backdrop.
  for(const [x,y] of [[-.13,1.05],[.15,1.13]]){const note=disk(.09,.025,x,y,sz-.26,'blue');note.rotation.x=Math.PI/2;box(.027,.37,.025,x+.066,y+.16,sz-.24,'blue');}
  const beam=box(.31,.055,.025,.07,1.43,sz-.24,'blue');beam.rotation.z=.23;
  const drum=mesh(new THREE.CylinderGeometry(.13,.13,.12,24),'blue');drum.rotation.x=Math.PI/2;drum.position.set(0,.59,sz+.12);ring(.13,.012,0,.59,sz+.19);
  for(const x of [-.22,.22]){disk(.013,.27,x,.59,sz+.04,'ink');disk(.13,.018,x,.75,sz+.04,'wood');}
  for(const x of [-.39,.38]){disk(.07,.018,x,.47,sz+.22,'ink');line([[x,.47,sz+.22],[x,.86,sz+.22],[x+.06,.90,sz+.22]],.011,'ink');ball(.025,x+.06,.90,sz+.22,'ink');}

  // Rooftop lounge: arches below, stairs, seating, festoon bulbs and a true crescent.
  const rx=2.22,rz=-.91;
  disk(.77,.055,rx,.26,rz,'terrace');box(1.16,.76,1.03,rx,.68,rz,'masonry');
  for(const dx of [-.34,0,.34]){
    arch(.212,.505,.022,rx+dx,.335,rz+.52,'slate');
    arch(.158,.46,.024,rx+dx,.335,rz+.531,'rooftop');
    glow(rx+dx,.56,rz+.60,.93,0xff972f,.58,2);
    box(.02,.43,.02,rx+dx,.54,rz+.565,'wood');
  }
  for(const side of [-1,1]){
    box(.052,.039,1.08,rx+side*.6,1.425,rz,'brass');
    box(.02,.055,.98,rx+side*.59,1.03,rz,'slate');
    for(let k=0;k<3;k++)box(.03,.32,.12,rx+side*.58,.72,rz-.36+k*.31,'rooftop');
  }
  box(1.26,.051,.04,rx,1.045,rz+.527,'slate');
  box(.68,.012,.38,rx,1.143,rz+.19,'slate');
  box(1.30,.07,1.15,rx,1.10,rz);
  for(let i=0;i<7;i++)box(.32,.09,.16,rx-.51,.30+i*.115,rz+.99-i*.13);
  for(const dx of [-.6,.6])box(.045,.28,1.05,rx+dx,1.275,rz);
  box(1.20,.28,.045,rx,1.275,rz-.53);
  for(const dx of [-.37,.37]){
    box(.31,.15,.37,rx+dx,1.225,rz-.05,'paper');box(.31,.22,.075,rx+dx,1.35,rz-.22);box(.25,.035,.28,rx+dx,1.316,rz-.02,'blue');box(.24,.13,.064,rx+dx,1.41,rz-.17,'slate');
  }
  box(.26,.04,.30,rx,1.31,rz+.02,'wood');box(.04,.16,.04,rx,1.21,rz+.02,'wood');
  for(const dx of [-.62,.62])box(.024,.65,.024,rx+dx,1.48,rz-.45,'ink');
  line([[rx-.62,1.80,rz-.45],[rx,1.66,rz-.45],[rx+.62,1.80,rz-.45]],.01,'ink');
  for(let i=0;i<7;i++){
    const x=rx-.54+i*.18,y=1.653+(i-3)**2*.013;
    ball(.034,x,y,rz-.44,'rooftop');
    glow(x,y,rz-.39,.52,0xffad3a,.89,2);
  }
  cup(rx,1.34,rz+.045);
  plant(rx+.53,1.14,rz+.39,.62);plant(rx-.51,1.14,rz-.39,.6);
  const moonShape=new THREE.Shape();moonShape.moveTo(.16,.36);moonShape.bezierCurveTo(-.45,.42,-.53,-.34,.12,-.38);moonShape.bezierCurveTo(-.13,-.20,-.11,.19,.16,.36);
  const moon=mesh(new THREE.ExtrudeGeometry(moonShape,{depth:.055,bevelEnabled:true,bevelSize:.012,bevelThickness:.01,bevelSegments:2}),'moon');moon.position.set(rx+.13,2.14,rz-.49);
  glow(rx-.06,2.17,rz-.55,1.68,0xff361b,.41,2);
  box(.018,.68,.018,rx+.04,1.53,rz-.47,'ink');practical('rooftop',rx,1.73,rz+.22,1.1);

  // A smaller backup venue at the end of the dotted branch.
  const bx=2.0,bz=1.59;
  disk(.61,.036,bx,.242,bz+.16,'terrace');
  box(.75,.046,.71,bx,.852,bz,'velvet');
  box(.62,.03,.58,bx,.889,bz,'wood');
  for(const dx of [-.325,.325])box(.055,.61,.06,bx+dx,.54,bz+.354,'wood');
  box(.72,.61,.68,bx,.535,bz,'masonry');arch(.24,.43,.025,bx,.24,bz+.35,'red');
  const canopy=mesh(new THREE.CylinderGeometry(.23,.23,.36,24,1,false,0,Math.PI),'red');canopy.rotation.z=Math.PI/2;canopy.rotation.y=Math.PI/2;canopy.position.set(bx,.72,bz+.38);
  for(const dx of [-.26,.26])arch(.105,.23,.014,bx+dx,.47,bz+.35,'fallback');
  disk(.12,.025,bx+.36,.53,bz+.55,'wood');disk(.017,.29,bx+.36,.37,bz+.55,'wood');
  for(const dx of [-.26,.26]){
    box(.11,.04,.045,bx+dx,.472,bz+.39,'brass');
    box(.104,.18,.026,bx+dx,.58,bz+.38,'fallback');
    glow(bx+dx,.58,bz+.415,.67,0xff832f,.64,3);
  }
  for(const dz of [-.19,0,.19])box(.02,.24,.099,bx-.368,.61,bz+dz,'fallback');
  for(const dx of [-.16,.16])plant(bx+dx,.91,bz-.10,.57);
  plant(bx-.48,.23,bz+.38,.7);plant(bx+.47,.23,bz-.03,.65);practical('fallback',bx,.84,bz+.68,.64);
  cup(bx+.36,.55,bz+.55);

  // Stage and alternate routes cross the decks rather than the water below.
  const path=points=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const start=[[-2.45,.25,1.62],[-1.57,.25,1.05],[-1.20,.25,.48]];
  const cafe=[start.at(-1),[-1.56,.25,.13],[-1.87,.25,-.04]];
  const concert=[start.at(-1),[-.7,.25,.43],[0,.25,.24]];
  const rooftop=[concert.at(-1),[.58,.25,.58],[.90,.33,.34],[1.28,.52,.25],[1.65,.33,.16],[2.22,.25,.07]];
  for(const points of [start,cafe,concert,rooftop]){
    line(points,.039,'route');
    const curve=path(points);
    for(const p of curve.getSpacedPoints(Math.ceil(curve.getLength()/.085)))
      glow(p.x,p.y+.015,p.z,.39,0x257dff,.28);
  }
  const alternate=[concert.at(-1),[.27,.25,.42],[.20,.25,1.2],[.23,.33,1.96],[.57,.52,1.84],[.93,.33,1.71],[1.75,.25,2.04]];
  const fallback=path(alternate);
  for(let i=0;i<21;i++){
    const p=fallback.getPointAt(i/20),t=fallback.getTangentAt(i/20);
    const dash=box(.038,.026,.077,p.x,p.y,p.z,'route');
    glow(p.x,p.y+.015,p.z,.29,0x257dff,.24);
    dash.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),t);
  }
  // Follow the same curves as the painted paths in both directions. The
  // rooftop and fallback are separate branches from the concert venue.
  const reverse=points=>path([...points].reverse());
  function leg(...sections){
    const route=new THREE.CurvePath();
    for(const section of sections)route.add(section);
    return route;
  }
  const curves=[
    leg(reverse(alternate),reverse(concert),path(cafe)),
    leg(reverse(cafe),path(concert)),
    leg(path(rooftop)),
    leg(reverse(rooftop),fallback),
  ];
  const moving=group('itinerary-progress');
  const marker=ball(.068,0,.3,0,'glow',moving);
  const halo=ring(.112,.017,0,.30,0,'glow',moving);
  halo.rotation.x=Math.PI/2;
  const pins=curves.map((curve,i)=>{
    const {x,z}=curve.getPointAt(1);
    glow(x,.35,z,.67,0xffa21e,.34,i);
    disk(.146,.032,x,.272,z,'brass');
    disk(.119,.02,x,.297,z,'blue');
    const pin=ring(.105,.016,x,.315,z,venues[i],moving);
    pin.rotation.x=Math.PI/2;
    return pin;
  });

  // Conversation bubble, a readable clock and a perforated ticket at the map edge.
  const bubble=group('ask-buzo-conversation',-2.51,.88,1.62);
  const face=ball(.48,0,0,0,'bubble',bubble);face.scale.set(1,.79,.17);
  const tail=mesh(new THREE.ConeGeometry(.12,.25,3),'bubble',bubble);tail.position.set(.06,-.4,0);tail.rotation.z=Math.PI;
  const dots=[-.19,0,.19].map(x=>ball(.042,x,0,.088,'ivory',bubble));disk(.16,.04,-2.45,.27,1.62,'red');
  const clock=group('itinerary-clock',-.96,.55,2.09);clock.rotation.x=-.16;
  ring(.26,.024,0,0,0,'wood',clock);const dial=mesh(new THREE.CylinderGeometry(.25,.25,.035,40),'ivory',clock);dial.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const tick=box(.012,.043,.012,Math.sin(a)*.206,Math.cos(a)*.206,.026,'slate',clock);tick.rotation.z=-a;}
  const minute=new THREE.Group();clock.add(minute);box(.015,.17,.015,0,.073,.034,'slate',minute);
  const hour=box(.015,.105,.015,-.03,.035,.036,'slate',clock);hour.rotation.z=.65;ball(.022,0,0,.042,'wood',clock);
  const ticket=new THREE.Group();ticket.position.set(-.15,.26,2.12);ticket.rotation.y=-.22;root.add(ticket);
  box(.72,.028,.34,0,0,0,'ivory',ticket);
  for(let j=0;j<11;j++)box(.008+(j%3)*.004,.008,.15,-.02+j*.024,.02,0,'slate',ticket);
  for(const x of [-.175,-.10]){
    disk(.032,.01,x,.022,.044,'red',ticket);
    box(.014,.01,.113,x+.024,.022,-.008,'red',ticket);
  }
  box(.085,.01,.024,-.113,.022,-.061,'red',ticket);
  for(const z of [-.135,.135])box(.59,.005,.009,0,.019,z,'wood',ticket);
  for(const x of [-.29,.29])for(let i=0;i<5;i++)disk(.012,.008,x,.020,-.1+i*.05,'shade',ticket);
  for(const [x,z,s] of [[-3,-1.3,.85],[-2.9,.5,.6],[-3.01,2.2,.68],[-1.23,1.35,.5],[-.50,1.12,.55],[.54,-1.7,.75],[1.22,-2.13,.7],[3.0,-.12,.6],[2.88,1.5,.7],[1.12,2.22,.55],[-1.1,-1.75,.75]])tree(x,z,s);

  const model=finish(62,preserved),bubbleY=bubble.position.y;
  // Fit the paper's corners, actual buildings and crescent, excluding the
  // empty space that would sit above all four corners of a bounding box.
  const framingPoints=[];
  for(const x of [-3.30,3.30])for(const z of [-2.55,2.55])
    framingPoints.push(new THREE.Vector3(x,0,z),new THREE.Vector3(x,.22,z));
  for(const [x,y,z] of [[-2.6,1.28,-1.45],[-1.1,1.62,-2.04],[0,2.15,-1.09],[2.48,2.58,-1.42],
    [2.86,1.84,-1.40],[-3.02,1.36,1.63],[2.45,.96,2.18]])
    framingPoints.push(new THREE.Vector3(x,y,z));
  Object.assign(model.userData,{displayBase:false,groundLevel:0,framingPoints,initialYaw:-.20,
    initialElevation:.53,autoOrbit:false,cameraFitSway:0,realTimeAnimation:true,cycleDuration:ITINERARY_CYCLE});
  const glows=evening.addGlows(model);
  let night=false;
  function illuminate(state){
    evening.update(state,ITINERARY_CYCLE);
    lights.forEach(({l,power,venue},i)=>{
      const weight=state.weights[i];
      l.intensity=power*(night ? .46+weight*.98 : .035+weight*1.35);
      l.color.setHex(night?0xffa24b:0xffbb64);
      materials[venue].emissiveIntensity=(night?1.45:.10)+weight*2;
      pins[i].scale.setScalar(1+weight*.2);
    });
  }
  model.userData.animate=elapsed=>{
    const state=itineraryMoment(elapsed);
    model.userData.itinerary=state;
    const {t,to,progress}=state;
    bubble.position.y=bubbleY+Math.sin(t*Math.PI/6)*.025;
    dots.forEach((d,i)=>{d.scale.setScalar(1+.15*Math.sin(t*Math.PI-i*.8));});
    minute.rotation.z=-t*2*Math.PI/ITINERARY_CYCLE;
    curves[to].getPoint(progress,marker.position);
    marker.position.y+=.082+.065*(1-Math.sin(Math.PI*progress));
    halo.position.copy(marker.position);
    halo.scale.setScalar(1+.16*Math.sin(t*Math.PI*2));
    illuminate(state);
  };
  model.userData.setTheme=theme=>{
    night=theme==='dark';
    evening.changeTheme(night);
    glows.visible=night;
    model.userData.studioLightScale=night?.48:.79;
    illuminate(model.userData.itinerary);
  };
  model.userData.animate(0);model.userData.setTheme('light');return model;
}
