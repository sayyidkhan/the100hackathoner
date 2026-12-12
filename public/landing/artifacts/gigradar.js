import { buildPlaza } from './gigradar-plaza.js';
import { sculpture } from './sculpture.js';

// Source-led interpretation of hackathon 54, not a replica of the Telegram UI.
// The four chapters follow the LinkedIn demo: ask, discover, verify, imagine.
export function createArtifact(T) {
  const { root, materials: m, mesh, box, disk, line, finish } = sculpture(T);
  root.name = 'gigradar-event-district';
  const material = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .55, ...extra });
  Object.assign(m, {
    stone: material(0xd4b893), trim: material(0xb99872), cream: material(0xf3d8ad),
    iron: material(0x172028, {metalness:.58, roughness:.3}),
    radar: material(0x032735,{roughness:.31,metalness:.32,emissive:0x002c3d}),
    scale: material(0x187985,{emissive:0x23bdb8,emissiveIntensity:.5}),
    signal: material(0xff6621,{emissive:0xff4d12,emissiveIntensity:2.7}),
    brass: material(0xba8843, { metalness: .72, roughness: .31 }),
    cobalt: material(0x075dad, { metalness: .35, roughness: .26 }),
    screen: material(0x073e70, { emissive: 0x03416e, emissiveIntensity: .35 }),
    petrol: material(0x092f39, { metalness: .28, roughness: .28 }),
    coral: material(0xc56142), curtain: material(0x8d3225), leaf: material(0x486a44),
    mint: material(0x65e5df, { emissive: 0x27c8cc, emissiveIntensity: .65 }),
    glow: material(0xffd49a, { emissive: 0xffad4a, emissiveIntensity: 1.2 }),
    pink: material(0xe69eaa), water: material(0x226374, { metalness: .6, roughness: .2 }),
    olive: material(0x829447), plum: material(0x642744), bark: material(0x75452f),
    honey: material(0xf4ae44), walnut: material(0x884638),
  });
  // Small details do not need the high-poly sphere used for large sculptures.
  function ball(radius,x,y,z,key,parent=root){
    const o=mesh(new T.SphereGeometry(radius,10,7),key,parent);
    o.position.set(x,y,z);
    return o;
  }
  const kept = [];
  function group(parent = root, x = 0, y = 0, z = 0) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g;
  }
  function keep(name, x = 0, y = 0, z = 0) {
    const g = group(root, x, y, z); g.name = name; kept.push(g); return g;
  }
  function ring(r, tube, x, y, z, color, p = root) {
    const a = mesh(new T.TorusGeometry(r, tube, 8, 64), color, p); a.position.set(x, y, z); return a;
  }
  function flatRing(r, tube, x, y, z, color, p = root) {
    const a = ring(r, tube, x, y, z, color, p); a.rotation.x = -Math.PI / 2; return a;
  }
  function rod(a, b, r, color, p = root) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b), delta = end.clone().sub(start);
    const o = mesh(new T.CylinderGeometry(r, r, delta.length(), 8), color, p);
    o.position.copy(start.add(end).multiplyScalar(.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize()); return o;
  }
  function shape(points, depth, color, p = root) {
    const s = new T.Shape(); points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
    return mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), color, p);
  }
  function rounded(w, h, d, x, y, z, color, p = root, radius = .09) {
    const r = Math.min(radius, w / 2, h / 2), s = new T.Shape();
    s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
    s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);
    s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
    const a = mesh(new T.ExtrudeGeometry(s,{ depth:d, bevelEnabled:true, bevelSize:.014, bevelThickness:.014, bevelSegments:2, curveSegments:8 }),color,p);
    a.position.set(x,y,z);return a;
  }
  function label(text, width, x, y, z, p, color = '#fff4df', size = 58) {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas'); c.width=768;c.height=128;
    const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.font=`600 ${size}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,64,736);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const a=new T.Mesh(new T.PlaneGeometry(width,width/6),new T.MeshBasicMaterial({ map,transparent:true,depthWrite:false,toneMapped:false }));
    a.position.set(x,y,z);a.userData.noShadow=true;p.add(a);return a;
  }
  function person(x, y, z, color='cobalt', scale=1, parent=root, cheering=false) {
    const p=group(parent,x,y,z);p.scale.setScalar(scale);
    for(const dx of [-.045,.045]) {rod([dx,.04,0],[dx,.25,0],.025,'petrol',p);box(.07,.04,.12,dx,.025,.02,'petrol',p);}
    const torso=mesh(new T.CylinderGeometry(.075,.095,.23,10),color,p);torso.position.y=.34;
    const skin=color==='honey'||color==='cobalt'?'wood':'cream';
    disk(.04,.07,0,.47,0,skin,p);
    ball(.075,0,.55,0,skin,p);ball(.078,0,.58,-.012,color==='plum'?'bark':'ink',p).scale.y=.69;
    for(const side of [-1,1]){
      const raised=cheering && side===1;
      const elbow=[side*.12,raised?.49:.34,.035], hand=[side*.105,raised?.61:.265,.09];
      rod([side*.065,.43,0],elbow,.026,color,p);
      rod(elbow,hand,.022,color,p); ball(.027,...hand,skin,p);
    }
    return p;
  }
  function plant(x,z,height=.6) {
    const p=group(root,x,.34,z);disk(.13,.17,0,.08,0,'trim',p);disk(.115,.012,0,.172,0,'ink',p);
    rod([0,.14,0],[0,height,0],.018,'wood',p);
    for(let i=0;i<8;i++) {
      const a=i*2.4, yy=.25+(i/8)*(height-.18), r=.13*(1-i/12);
      const leaf=ball(r,Math.cos(a)*.065,yy,Math.sin(a)*.065,'leaf',p);leaf.scale.set(.75,1.5,.8);
    }
  }
  function lamp(x,z) {
    const p=group(root,x,.34,z);disk(.085,.07,0,.035,0,'brass',p);rod([0,.07,0],[0,.80,0],.022,'petrol',p);
    box(.14,.19,.14,0,.81,0,'glow',p);
    for(const a of [-1,1]) for(const b of [-1,1]) rod([a*.075,.70,b*.075],[a*.075,.92,b*.075],.012,'brass',p);
    const cap=mesh(new T.ConeGeometry(.15,.13,4),'brass',p);cap.position.y=.975;cap.rotation.y=Math.PI/4;
  }


  const animatePlaza=buildPlaza(T,{mesh,box,disk,ball,rod,line,flatRing,keep});
  // Concentrate light around people and places, with a cooler pool around the dial.
  const practicals=keep('plaza-lights');
  for(const [x,y,z,intensity,radius,color] of [
    [-2,1.57,1.58,1.45,1.8,0xffad50],[2.15,1.58,1.65,1.55,1.85,0xffbd6b],
    [2.02,1.69,-1.18,1.65,2.05,0xffbf76],[0,1.10,.40,.48,2.55,0x26ceda],
  ]){
    const light=new T.PointLight(color,intensity,radius,1.6);
    light.position.set(x,y,z);practicals.add(light);
  }

  // Telegram phone, with geometry for the plane and small readable chat labels.
  const phone=keep('telegram-phone',-2.04,.34,-1.33);phone.rotation.y=.235;phone.rotation.x=-.095;phone.scale.setScalar(.91);
  rounded(1.38,2.85,.16,0,1.44,0,'brass',phone,.18);
  rounded(1.32,2.79,.10,0,1.44,.10,'cobalt',phone,.17);
  rounded(1.19,2.61,.018,0,1.44,.215,'screen',phone,.13);
  rounded(.45,.07,.02,0,2.68,.24,'ink',phone,.03);
  const icon=disk(.25,.025,0,2.27,.256,'cobalt',phone);icon.rotation.x=Math.PI/2;
  const plane=shape([[-.16,.01],[.17,.15],[.09,-.15],[-.015,-.055],[-.06,-.10],[-.065,-.025]],.014,'cream',phone);plane.position.set(0,2.27,.28);
  label('Gigradar',1.03,0,1.83,.265,phone,'#ffffff',94);
  rounded(1.02,.31,.025,0,1.38,.25,'cream',phone,.10);label('What’s on nearby?',.94,0,1.38,.29,phone,'#17436a',58);
  rounded(1.02,.38,.025,0,.88,.25,'cobalt',phone,.10);label('Find. Verify. Explore.',.98,0,.88,.29,phone,'#ffffff',52);
  const typing=[];for(let i=0;i<3;i++)typing.push(ball(.026,-.09+i*.09,.46,.28,'mint',phone));
  box(.35,.06,.02,0,.22,.25,'trim',phone);

  // Central radar: actual geometry for scale, sweep and scanned signal blips.
  const rx=0,rz=.40;
  disk(1.23,.1,rx,.36,rz,'brass');disk(1.16,.025,rx,.425,rz,'radar');
  flatRing(1.135,.011,rx,.444,rz,'brass');
  flatRing(.09,.016,rx,.462,rz,'mint');
  for(let j=0;j<60;j++){
    const a=j*Math.PI/30;
    box(.009,.007,j%5?.032:.068,Math.sin(a)*1.085,.449,rz+Math.cos(a)*1.085,'scale').rotation.y=a;
  }
  for(let i=1;i<=5;i++)flatRing(i*.207,.005,rx,.442,rz,'scale');
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8;
    rod([Math.sin(a)*.08,.445,rz+Math.cos(a)*.08],[Math.sin(a)*1.1,.445,rz+Math.cos(a)*1.1],.0035,'scale');
  }
  for(let i=0;i<32;i++) {const a=i*Math.PI/16;ball(.015,Math.sin(a)*1.19,.424,rz+Math.cos(a)*1.19,'brass');}
  const sweep=keep('radar-sweep',rx,.451,rz);
  const sweepMaterial=new T.MeshBasicMaterial({color:0x1efffd,transparent:true,opacity:.8,vertexColors:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false});
  const sector=new T.CircleGeometry(1.09,48,0,.96),colors=[];
  for(let i=0;i<sector.attributes.position.count;i++){
    const strength=i===0?.2:Math.pow(1-(i-1)/48,2.4);
    colors.push(strength,strength,strength);
  }
  sector.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const wedge=new T.Mesh(sector,sweepMaterial);wedge.rotation.x=-Math.PI/2;wedge.userData.noShadow=true;sweep.add(wedge);
  rod([0,.005,0],[1.09,.005,0],.012,'mint',sweep);
  const blips=keep('discovered-event-signals');
  const signals=[];
  for(let i=0;i<7;i++){const a=i*2.4,r=.38+(i%3)*.25;signals.push(ball(.033,Math.cos(a)*r,.475,rz+Math.sin(a)*r,'signal',blips));}

  // Local listings: flyers are scattered clues rather than a canonical database.
  const board=group(root,-2.11,.33,1.02);board.rotation.y=.33;
  for(const x of [-.65,.65])box(.08,1.19,.09,x,.59,0,'wood',board);
  box(1.53,.95,.09,0,.79,0,'walnut',board);
  box(1.62,.07,.26,0,1.30,.03,'iron',board);
  for(const y of [.34,1.24])box(1.58,.055,.14,0,y,.02,'brass',board);
  for(let j=0;j<15;j++)box(.093,.045,.32,(j-7)*.107,1.35,.025,'petrol',board).rotation.x=.2;
  for(const x of [-.52,0,.52]){
    line([[x,1.26,.08],[x,1.27,.19],[x,1.22,.22]],.012,'brass',board);
    disk(.041,.048,x,1.21,.22,'iron',board);
    disk(.05,.015,x,1.182,.22,'glow',board);
  }
  for(let i=0;i<6;i++) {
    const p=group(board,-.51+(i%3)*.49,1.02-Math.floor(i/3)*.40,.055);p.rotation.z=(i%3-1)*.09;
    box(.384,.34,.015,0,0,0,i%2?'cream':'stone',p);
    const color=['plum','coral','cobalt','leaf','petrol','walnut'][i];
    box(.31,.202,.01,0,.035,.014,color,p);
    if(i%3===0){
      disk(.083,.012,0,.035,.025,'iron',p).rotation.x=Math.PI/2;
      disk(.032,.012,0,.035,.034,'honey',p).rotation.x=Math.PI/2;
    }else if(i%3===1){
      for(let j=0;j<5;j++)box(.024,.14-.047*(j%3),.01,(j-2)*.05,.03,.025,'cream',p);
    }else{
      disk(.05,.012,.076,.069,.025,'honey',p).rotation.x=Math.PI/2;
      const hills=shape([[-.15,-.06],[-.05,.088],[.03,0],[.08,.025],[.15,-.06]],.012,'cream',p);
      hills.position.z=.033;
    }
    for(let j=0;j<2;j++)box(.28-j*.07,.014,.01,-j*.03,-.096-j*.032,.015,'bark',p);
    disk(.018,.015,0,.148,.027,'brass',p).rotation.x=Math.PI/2;
  }
  // Live venue: layered proscenium, pleated curtains, drums, speakers and audience.
  const stage=group(root,0,.40,-1.80);stage.scale.setScalar(1.09);
  for(let i=0;i<3;i++){
    const r=.98+i*.072;
    const step=disk(r,.085,0,.043-i*.046,.32,'trim',stage);
    step.scale.z=.58+i*.055;
  }
  box(1.82,.18,1.25,0,.09,0,'stone',stage);box(1.9,.10,.32,0,.05,.72,'trim',stage);
  box(1.72,1.24,.12,0,.80,-.53,'curtain',stage);
  for(const x of [-.83,.83]){box(.17,1.45,.25,x,.82,-.25,'coral',stage);box(.25,.11,.31,x,.18,-.25,'trim',stage);}
  const arch=mesh(new T.TorusGeometry(.84,.10,8,48,Math.PI),'coral',stage);arch.position.set(0,1.50,-.25);
  const archInset=mesh(new T.TorusGeometry(.71,.025,8,48,Math.PI),'brass',stage);archInset.position.set(0,1.50,-.12);
  const archFace=mesh(new T.CircleGeometry(.73,32,0,Math.PI),'coral',stage);archFace.position.set(0,1.50,-.23);
  for(const side of [-1,1])for(let i=0;i<7;i++)box(.18,.015,.27,side*.83,.25+i*.18,-.24,'trim',stage);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const c=mesh(new T.CylinderGeometry(.04,.055,1.2,10),'curtain',stage);c.position.set(side*(.56+i*.045),.82,-.25);
  }
  for(let i=0;i<7;i++)ball(.034,-.63+i*.21,1.65,-.12,'glow',stage);
  for(const x of [-.59,.59]){
    box(.24,.44,.20,x,.40,.30,'petrol',stage);
    for(const y of [.30,.49])ring(.065,.012,x,y,.407,'brass',stage);
  }
  const drum=disk(.19,.17,.22,.40,-.13,'coral',stage);drum.rotation.x=Math.PI/2;
  const skin=disk(.175,.018,.22,.40,-.035,'cream',stage);skin.rotation.x=Math.PI/2;
  for(const x of [-.02,.43]){rod([x,.19,-.20],[x,.78,-.20],.012,'brass',stage);disk(.14,.014,x,.78,-.20,'brass',stage);}
  const singer=person(-.26,.19,.22,'honey',1.22,stage,true);singer.rotation.y=.28;
  rod([-.18,.19,.40],[-.18,.85,.40],.012,'brass',stage);ball(.04,-.18,.85,.40,'ink',stage);
  // Guitar body, sound hole, headstock and strap in the singer's own frame.
  const guitar=group(singer,0,.31,.128);guitar.rotation.z=.38;
  for(const x of [-.067,.028])disk(x<0?.095:.071,.053,x,0,0,'walnut',guitar).rotation.x=Math.PI/2;
  disk(.041,.012,-.033,0,.031,'iron',guitar).rotation.x=Math.PI/2;
  box(.27,.032,.025,.18,0,.014,'bark',guitar);box(.068,.05,.02,.328,0,.02,'honey',guitar);
  for(const y of [-.007,.007])box(.416,.003,.003,.106,y,.041,'cream',guitar);
  disk(.11,.017,0,.61,0,'iron',singer);disk(.071,.07,0,.642,0,'iron',singer);
  person(.2,.18,-.35,'cobalt',1.10,stage);
  for(let i=0;i<17;i++){
    const a=Math.PI*i/16;
    ball(.027,.841*Math.cos(a),1.50+.841*Math.sin(a),-.14,'glow',stage);
  }
  const stageTitle=keep('live-venue-label',0,2.48,-2.00);label('LIVE',1.37,0,0,.18,stageTitle,'#fff0cb',108);
  // Two overlapping pools of light and broad, feathered cones over the band.
  const stageLight=new T.PointLight(0xffac56,1.8,2.45,1.6);
  const lighting=keep('marquee-lighting',0,.40,-1.80);lighting.scale.setScalar(1.09);
  stageLight.position.set(0,1.26,.47);lighting.add(stageLight);
  const beams=[];
  for(const side of [-1,1]){
    const x=side*.48;
    const fixture=disk(.091,.16,x,1.46,-.08,'petrol',stage);
    fixture.rotation.z=-side*.25;
    const lens=disk(.078,.03,x*.96,1.375,-.08,'glow',stage);lens.rotation.z=fixture.rotation.z;
    const geometry=new T.CylinderGeometry(.05,.42,1.24,24,4,true);
    const position=geometry.getAttribute('position'),colors=[];
    for(let i=0;i<position.count;i++){
      const height=.5+position.getY(i)/1.24;
      colors.push(1,.54,.14,.035+.26*height*height);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    const shaft=new T.Mesh(geometry,new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,side:T.DoubleSide
    }));
    shaft.userData.noShadow=true;
    geometry.translate(0,-.62,0);shaft.position.set(x*.96,1.36,-.08);
    lighting.add(shaft);beams.push(shaft);
  }

  // Open gallery lets the visitor inspect the two miniature canvases from any angle.
  const gallery=group(root,2.02,.36,-1.35);gallery.rotation.y=-.25;gallery.scale.setScalar(1.06);
  box(1.37,.16,1.15,0,.08,0,'stone',gallery);box(1.36,1.24,.12,0,.76,-.50,'cream',gallery);
  for(const x of [-.64,.64]) {
    box(.12,1.22,1.03,x,.76,-.04,'cream',gallery);
    for(const z of [-.48,.45]){box(.17,1.25,.17,x,.78,z,'stone',gallery);box(.23,.08,.23,x,1.41,z,'trim',gallery);}
  }
  for(const z of [-.57,.53])box(1.5,.10,.14,0,1.48,z,'trim',gallery);
  for(const x of [-.69,.69])box(.14,.10,1.2,x,1.48,-.02,'trim',gallery);
  // A lit portico gives the gallery its own silhouette and frames both prints.
  for(const side of [-1,1]){
    const pitch=side*-.42;
    const eave=box(.923,.070,1.28,side*.402,1.692,-.015,'walnut',gallery);
    eave.rotation.z=pitch;
    for(const z of [-.64,.62]){
      box(.936,.073,.095,side*.402,1.70,z,'cream',gallery).rotation.z=pitch;
      box(.824,.022,.021,side*.36,1.626,z+.053,'brass',gallery).rotation.z=pitch;
    }
    for(let j=0;j<10;j++){
      box(.92,.031,.034,side*.402,1.73,j*.122-.57,'bark',gallery).rotation.z=pitch;
    }
    const x=side*.64;
    for(const y of [.22,.30,1.34,1.40])box(.207,.04,.218,x,y,.45,'trim',gallery);
    for(const dx of [-.047,0,.047])box(.016,1.05,.022,x+dx,.81,.54,'cream',gallery);
    const window=group(gallery,x+side*.068,.31,-.05);window.rotation.y=side*Math.PI/2;
    box(.55,.57,.019,0,.295,0,'glow',window);
    mesh(new T.CircleGeometry(.275,32,0,Math.PI),'glow',window).position.y=.58;
    mesh(new T.TorusGeometry(.28,.026,6,32,Math.PI),'brass',window).position.set(0,.58,.02);
    box(.038,.845,.025,0,.43,.026,'walnut',window);
    for(const y of [.13,.58])box(.578,.032,.03,0,y,.025,'walnut',window);
  }
  for(const z of [-.62,.58]){
    shape([[-.82,1.51],[0,1.88],[.82,1.51]],.05,'stone',gallery).position.z=z;
  }
  disk(.074,.02,0,1.65,.648,'brass',gallery).rotation.x=Math.PI/2;
  for(let j=0;j<2;j++)box(1.17,.066,.14,0,.11-j*.062,.64+j*.135,'stone',gallery);
  person(-.24,.165,.185,'plum',.78,gallery).rotation.y=2.82;
  person(.23,.165,.245,'petrol',.86,gallery).rotation.y=-2.81;
  box(1.08,.033,.10,0,1.387,.20,'glow',gallery);
  for(const x of [-.30,.30]) {
    box(.45,.65,.06,x,.91,-.409,'brass',gallery);box(.38,.58,.02,x,.91,-.37,'cream',gallery);
    disk(.105,.012,x+.035,1.038,-.347,x<0?'mint':'honey',gallery).rotation.x=Math.PI/2;
    for(let j=0;j<3;j++){
      const landscape=shape([[-.18,0],[-.18,.1],[j%2?.08:-.06,.26],[.18,.1],[.18,0]],.012,
        (x<0?['cobalt','water','petrol']:['coral','walnut','plum'])[j],gallery);
      landscape.position.set(x,.794-j*.078,-.328+j*.018);
    }
  }

  // Checked location markers. The check represents the verification step, not a guarantee.
  const pins=[];
  for(const [x,y,z] of [[0,3.34,-1.86],[2.08,2.87,-1.02]]) {
    const p=keep('checked-event-pin',x,y,z);pins.push(p);
    const face=disk(.21,.055,0,0,0,'petrol',p);face.rotation.x=Math.PI/2;
    ring(.205,.015,0,0,.04,'mint',p);
    const tail=shape([[-.12,-.13],[0,-.35],[.12,-.13]],.04,'mint',p);tail.position.z=-.01;
    line([[-.10,0,.05],[-.025,-.075,.05],[.115,.10,.05]],.025,'mint',p);
  }

  // Generated activity preview is a framed miniature (not an AR product claim).
  const portal=keep('after-event-preview',2.12,.32,1.08);portal.rotation.y=-.32;portal.scale.setScalar(.91);
  rounded(1.65,1.39,.10,0,.82,-.17,'brass',portal,.16);
  rounded(1.54,1.30,.02,0,.82,-.055,'screen',portal,.12);
  box(1.5,.12,.82,0,.18,.20,'stone',portal);
  // Background relief: buildings and a glint of water, with actual geometry depth.
  box(1.3,.18,.02,0,.58,-.015,'water',portal);
  for(let i=0;i<5;i++) {
    const x=-.51+i*.25,h=.27+(i%3)*.10;box(.20,h,.035,x,.68+h/2,-.01,i%2?'trim':'coral',portal);
    for(let j=0;j<2;j++)box(.035,.06,.012,x-.055+j*.11,.79,.015,'glow',portal);
  }
  rounded(.97,.32,.06,0,1.48,-.03,'brass',portal,.16);
  rounded(.90,.26,.05,0,1.48,.04,'walnut',portal,.13);
  label('AFTER',1.05,0,1.48,.118,portal,'#ffdc9d',112);
  box(.63,.09,.23,-.36,.42,.15,'cream',portal);
  const visitor=person(-.40,.25,.35,'coral',.88,portal);visitor.rotation.y=-.28;
  const cone=mesh(new T.ConeGeometry(.043,.12,12),'wood',portal);cone.rotation.z=Math.PI;cone.position.set(-.27,.76,.48);
  ball(.058,-.27,.84,.48,'pink',portal);
  // Flower cart with striped awning, spokes and flower heads.
  box(.56,.29,.32,.37,.48,.31,'wood',portal);
  for(const x of [.13,.61]) {
    ring(.105,.018,x,.27,.48,'brass',portal);
    for(let k=0;k<6;k++){const a=k*Math.PI/3;rod([x,.27,.48],[x+Math.sin(a)*.10,.27+Math.cos(a)*.10,.48],.008,'brass',portal);}
    rod([x,.30,.18],[x,1.13,.18],.015,'brass',portal);
  }
  for(let i=0;i<8;i++){const strip=box(.082,.04,.52,.09+i*.08,1.14,.30,i%2?'cream':'leaf',portal);strip.rotation.x=.14;}
  for(let i=0;i<12;i++) {
    const x=.15+(i%4)*.14,z=.20+Math.floor(i/4)*.13,y=.67+(i%3)*.05;
    rod([x,.56,z],[x,y,z],.009,'leaf',portal);ball(.049,x,y,z,i%2?'pink':'glow',portal);
  }

  for(let i=0;i<7;i++){
    ball(.022,-.63+i*.21,1.32-.09*Math.sin(Math.PI*i/6),.05,'glow',portal);
  }
  for(const x of [-.71,.71]) {
    disk(.054,.46,x,.44,.44,'walnut',portal);
    ball(.055,x,.69,.44,'glow',portal);
  }

  // Routes carry moving signal beads across the same district shown in the artwork.
  // Keep the radar face clear. Each luminous route starts or ends at a brass socket.
  const routePoints=[
    [[-1.62,.39,-.88],[-1.40,.385,-.50],[-1.17,.38,-.27],[-.99,.47,-.14]],
    [[0,.47,-.735],[.06,.465,-.93],[-.045,.51,-1.10],[0,.625,-1.21]],
    [[.95,.47,-.23],[1.23,.38,-.26],[1.48,.41,-.42],[1.81,.54,-.54]],
    [[1.025,.47,.9],[1.24,.39,1.07],[1.31,.39,1.21],[1.48,.53,1.28]],
  ];
  const couriers=keep('travelling-signals'),routes=[];
  for(const points of routePoints) {
    line(points,.023,'mint');
    for(const [x,y,z] of [points[0],points.at(-1)]){
      disk(.077,.019,x,y,z,'brass');disk(.058,.018,x,y+.014,z,'mint');
    }
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const bead=ball(.05,...points[0],'glow',couriers);routes.push({curve,bead});
  }
  for(const [x,z,h] of [[-2.8,-1.1,1.2],[-2.65,1.63,.6],[-1.18,-1.82,1.0],[1.18,-1.82,1.0],[2.9,-.5,1.0],[2.72,1.58,.6],[-1.2,1.83,.43],[1.19,1.84,.43],[-2.9,.2,.7]])plant(x,z,h);
  for(const [x,z] of [[-2.95,1.12],[-1.37,1.54],[1.39,1.54],[2.88,.44],[-1.21,-1.38],[1.16,-1.42]])lamp(x,z);
  for(const [x,z,c,yaw] of [[1.58,-.29,'petrol',2.7],[-2.32,1.7,'petrol',2.84],[-1.89,1.67,'plum',-2.3],[1.94,1.73,'cobalt',2.9],[2.18,1.69,'coral',-2.7],[2.43,-.3,'honey',-2.6],[-1.84,-.16,'plum',.9],[-1.46,.43,'honey',-2.6]])person(x,.325,z,c,.79).rotation.y=yaw;
  // Keep the centre aisle clear for the signal travelling from radar to stage.
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const x=side*(.25+.28*(i%3)+(i>2?.49:0)),z=i<3?-.87:-.60;
      const fan=person(x,i<3?.39:.33,z,['plum','cobalt','coral','petrol','honey'][side>0?4-i:i],.72+i*.038,root,i%2===0);
      fan.rotation.y=Math.PI+side*.48;
    }
    // Small city blocks behind the theatre, in silhouette against the canopy.
    for(let i=0;i<4;i++){
      const h=[1.4,1.88,1.13,1.55][i],x=side*(.22+i*.45),z=-2.76+i*.092;
      box(.43,h,.45,x,.33+h/2,z,i%2?'walnut':'trim');
      box(.46,.05,.47,x,.35+h,z,'petrol');
      for(let j=0;j<4;j++)for(const dx of [-.09,.09])
        box(.082,.135,.02,x+dx,.19+h-j*.25,z+.23,j%3?'glow':'petrol');
    }
    const trees=[[2.99,.04,1.5],[3.11,1.12,.93]];
    if(side<0)trees.push([2.81,-1.86,1.96]);
    for(const [x,z,h] of trees){
      const trunk=group(root,x*side,.34,z);
      rod([0,0,0],[0,h*.82,0],.046,'bark',trunk);
      for(let j=0;j<8;j++){
        const a=j*2.4,dx=Math.cos(a)*.19,dz=Math.sin(a)*.19,y=h*(.62+j*.052);
        rod([0,y-.29,0],[dx,y,dz],.022,'bark',trunk);
        const crown=mesh(new T.IcosahedronGeometry(.181,1),j%3?'leaf':'olive',trunk);
        crown.position.set(dx,y,dz);
        for(let k=0;k<7;k++){
          const leaf=mesh(new T.IcosahedronGeometry(.056+.012*(k%3),0),k%3?'leaf':'olive',trunk);
          leaf.position.set(dx+.16*Math.cos(k*2.4),y+.038*(k-3),dz+.16*Math.sin(k*2.4));
          leaf.scale.y=1.34;
        }
      }
    }
    if(side<0)continue;
    const strand=new T.CatmullRomCurve3([new T.Vector3(2.71,1.82,-.67),new T.Vector3(2.85,1.51,-.27),new T.Vector3(2.93,1.60,.08)]);
    line(strand.points.map(p=>p.toArray()),.009,'bark');
    for(let i=0;i<=9;i++)ball(.035,...strand.getPointAt(i/9).toArray(),'glow');
  }
  // Low planters frame both entrances without obscuring the venue façades.
  for(const [x,z,yaw] of [[2.42,2.04,-.78],[-2.42,2.04,.78],[-2.72,.07,.26],[2.95,.89,-.4]]){
    const planter=group(root,x,.34,z);planter.rotation.y=yaw;
    box(.67,.18,.25,0,.09,0,'walnut',planter);
    box(.69,.033,.27,0,.17,0,'brass',planter);
    for(let i=0;i<12;i++){
      const dx=i%6*.105-.267,dz=i<6?-.058:.058,y=.228+.048*Math.sin(i*2.4);
      mesh(new T.DodecahedronGeometry(.089,0),i%3?'leaf':'olive',planter).position.set(dx,y,dz);
      mesh(new T.IcosahedronGeometry(.044,0),['coral','pink','honey','cream'][i%4],planter).position.set(dx,y+.075,dz+.014);
    }
  }

  // Fit the actual miniature silhouette rather than the empty upper corners of a box.
  root.updateMatrixWorld(true);
  const beforeBounds=new T.Box3().setFromObject(root),center=beforeBounds.getCenter(new T.Vector3());
  const framingPoints=[],offset=new T.Vector3(-center.x,-beforeBounds.min.y,-center.z);
  root.traverse(o=>{
    if(!o.isMesh)return;
    if(o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop>3){
      const {radiusTop:r,height:h}=o.geometry.parameters;
      for(let i=0;i<48;i++)for(const y of [-h/2,h/2])framingPoints.push(new T.Vector3(Math.cos(i*Math.PI/24)*r,y,Math.sin(i*Math.PI/24)*r).applyMatrix4(o.matrixWorld).add(offset));
    }else if(o.geometry.type==='TorusGeometry'&&o.geometry.parameters.radius>3){
      const r=o.geometry.parameters.radius+o.geometry.parameters.tube;
      for(let i=0;i<48;i++)framingPoints.push(new T.Vector3(Math.cos(i*Math.PI/24)*r,Math.sin(i*Math.PI/24)*r,0).applyMatrix4(o.matrixWorld).add(offset));
    }else{
      o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])framingPoints.push(new T.Vector3(x,y,z).applyMatrix4(o.matrixWorld).add(offset));
    }
  });
  // Batch static geometry by material. Keep only animated groups and text unbatched.
  finish(54,kept);
  const restPins=pins.map(p=>p.position.y),portalY=portal.position.y;
  const steps=[
    {title:'Ask what’s on nearby',detail:'A Telegram conversation starts with the area you want to explore.',tone:'thinking'},
    {title:'Discover scattered events',detail:'OpenClaw searches beyond the usual event listing sites.',tone:'flowing'},
    {title:'Check what’s still happening',detail:'Bring current, valid event information into the shortlist.',tone:'complete'},
    {title:'Imagine the rest of the outing',detail:'WaveSpeedAI previews nearby activities, such as ice cream or flowers.',tone:'complete'},
  ];
  let manual=null,epoch=0;
  Object.assign(root.userData,{
    displayBase:false,groundLevel:0,initialYaw:0,initialElevation:.525,autoOrbit:false,cameraFitSway:0,studioProfile:'gigradar',framingPoints,
    setStep(index,elapsed=0){manual=Number.isInteger(index)?Math.max(0,Math.min(3,index)):null;epoch=elapsed;},
    setTheme(theme){
      const dark=theme==='dark';
      root.userData.studioLightScale=dark?.54:.81;
      stageLight.intensity=dark?2.1:1.7;
      m.glow.emissiveIntensity=dark?2.5:1.8;m.mint.emissiveIntensity=dark?2.2:1.50;m.screen.emissiveIntensity=dark?.6:.35;
    },
    animate(time){
      const t=Number.isFinite(time)?time:0,index=manual??Math.floor(Math.max(0,t-epoch)/5)%4;
      animatePlaza(t);
      sweep.rotation.y=-t*.85;
      beams.forEach((beam,i)=>beam.rotation.set(-.19,0,(i===0?1:-1)*(.25+.115*Math.sin(t*1.4+i))));
      signals.forEach((b,i)=>{const scale=.80+.30*Math.sin(t*2-i*.9);b.scale.setScalar(scale);});
      typing.forEach((dot,i)=>dot.scale.setScalar(index===0?1+.3*Math.sin(t*4-i):.8));
      pins.forEach((p,i)=>{p.position.y=restPins[i]+Math.sin(t*1.5+i)*.035;p.scale.setScalar(index===2?1.12:1);});
      portal.position.y=portalY+(index===3?.025*Math.sin(t*1.2):0);
      routes.forEach(({curve,bead},i)=>{
        const u=(t*.4+i*.23)%1;
        curve.getPointAt(u,bead.position);bead.position.y+=.028;
        bead.scale.setScalar((i===index?1.4:.76)*Math.sin(Math.PI*u));
      });
      root.userData.story={...steps[index],index,step:`0${index+1} / 04`};
    },
  });
  root.userData.setTheme('light');root.userData.animate(0);
  return root;
}
