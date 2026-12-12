import { sculpture } from './sculpture.js';
import { createRevenue } from './tycoon-revenue.js';
import { batchParts, chassis, powerBalance } from './data-center-details.js';

// The game's five buildable assets, arranged as an operating miniature campus.
export function createArtifact(THREE) {
  return createCampus(THREE);
}

export function createCampus(THREE, team) {
  const {root,materials,mesh,box,disk,ball,line,finish}=sculpture(THREE);
  const extra={steel:[0x91a7b3,.55,.4],glass:[0x174483,.45,.28],cyan:[0x56bddd,.15,.5],green:[0x168457,.1,.52],violet:[0x7256b6,.25,.45],brass:[0xe8b85f,.67,.29],lime:[0xafe87d,.05,.59]};
  for(const [name,[color,metalness,roughness]] of Object.entries(extra))materials[name]=new THREE.MeshStandardMaterial({color,metalness,roughness});
  materials.blue.color.setHex(team==='red'?0xd6462f:0x205cc5);
  materials.ink.color.setHex(0x112237);
  materials.red.color.setHex(0xc13e27);
  const led=new THREE.MeshStandardMaterial({color:0x7bdaff,emissive:0x49b9ef,emissiveIntensity:.65,roughness:.45});materials.led=led;
  const chargeMat=new THREE.MeshStandardMaterial({color:0x83dfa5,emissive:0x34a575,emissiveIntensity:.45});materials.charge=chargeMat;
  const coreMat=new THREE.MeshStandardMaterial({color:0xc1afff,emissive:0x8162dd,emissiveIntensity:.65});materials.core=coreMat;
  const preserved=[],fans=[],leds=[],charges=[],panels=[];
  function group(name,x=0,y=0,z=0){const g=new THREE.Group();g.name=name;g.position.set(x,y,z);root.add(g);preserved.push(g);return g;}
  function ring(r,t,x,y,z,color='steel',parent=root){const m=mesh(new THREE.TorusGeometry(r,t,8,40),color,parent);m.position.set(x,y,z);return m;}
  function fan(x,y,z,r=.19){
    disk(r+.025,.02,x,y,z,'ink');
    const rotor=group('cooling-rotor',x,y+.015,z);fans.push(rotor);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;const blade=box(r*.7,.015,r*.26,Math.cos(a)*r*.43,0,Math.sin(a)*r*.43,'steel',rotor);blade.rotation.y=-a+.3;}
    ball(.034,0,.018,0,'steel',rotor);
    batchParts(THREE,rotor);
    const guard=ring(r,.012,x,y+.055,z);guard.rotation.x=Math.PI/2;
    for(const v of [-.07,0,.07])box(r*1.8,.008,.008,x,y+.067,z+v,'steel');
  }

  // Actual 8×8 building grid, with shallow channels between raised floor tiles.
  chassis(THREE,mesh,6.55,6.55,.018,.112,'ink');
  chassis(THREE,mesh,6.50,6.50,.157,.02,'brass');
  for(let x=0;x<8;x++)for(let z=0;z<8;z++)box(.782,.075,.782,(x-3.5)*.8,.224,(z-3.5)*.8,'ivory');
  for(const x of [-3.10,3.10])for(const z of [-3.10,3.10])disk(.05,.014,x,.27,z,'steel');
  // Perimeter rails and a cutaway cable bridge frame the server hall without hiding it.
  for(const x of [-1.52,1.52]){
    box(.045,1.95,.045,x,1.235,-2.54,'steel');
    box(.12,.09,3.45,x,2.18,-.86,'steel');
    box(.034,.04,3.38,x,2.12,-.86,'led');
    box(.047,1.90,.047,x,1.19,.82,'steel');
    disk(.10,.055,x,.30,.82,'brass');
    for(let z=-2.45;z<.9;z+=.24)box(.18,.02,.035,x,2.24,z,'steel');
  }
  box(3.15,.08,.17,0,2.18,-2.53,'steel');
  for(let i=0;i<3;i++)line([[-1.48+i*.055,2.255,.62],[-1.48+i*.055,2.255,-2.5],[1.43+i*.05,2.255,-2.5],[1.43+i*.05,2.255,.62]],.012,i===0?'blue':'steel');

  // Six racks in two rows, with seven removable blades, vents and patch ports.
  const racks=[];
  for(const z of [-1.72,-.32])for(const x of [-.94,0,.94]) {
    racks.push([x,z]);
    box(.74,1.51,.69,x,1.04,z,'ink');box(.78,.089,.73,x,1.806,z,'blue');
    box(.72,.023,.014,x,1.733,z+.36,'led');
    box(.81,.067,.83,x,.31,z,'blue');
    for(const dx of [-.36,.36])box(.045,1.52,.045,x+dx,1.045,z+.365,'steel');
    for(let j=0;j<7;j++) {
      const y=.41+j*.19;
      box(.64,.15,.06,x,y,z+.36,'steel');
      box(.51,.108,.018,x-.025,y,z+.399,'ink');
      for(let k=0;k<6;k++)box(.031,.05,.009,x-.225+k*.055,y,z+.414,'steel');
      box(.035,.07,.018,x+.24,y,z+.414,'steel');
      leds.push([x+.283,y,z+.419]);
      for(const dx of [-.29,.29])box(.018,.11,.022,x+dx,y,z+.412,'steel');
    }
    fan(x,1.858,z,.21);
    for(let j=0;j<3;j++)line([[x-.20+j*.2,1.5,z-.36],[x-.20+j*.2,.4,z-.39],[x-.2+j*.2,.30,z-.55]],.012,j===0?'blue':'steel');
  }
  const rackLEDs=new THREE.InstancedMesh(new THREE.SphereGeometry(.026,8,6),led,leds.length);
  const ledTransform=new THREE.Matrix4();
  group('rack-activity').add(rackLEDs);
  // Conservative local bounds also cover the first frame, before animation.
  rackLEDs.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,-.6),1.9);
  rackLEDs.boundingBox=new THREE.Box3(new THREE.Vector3(-1,.36,-1.4),new THREE.Vector3(1.3,1.65,.15));
  // A cold aisle is visible between the server rows.
  for(let i=0;i<13;i++)box(.17,.008,.43,-1.25+i*.21,.269,-1.0,'steel');

  // Tilted solar arrays with individual cells and a rigid metal support frame.
  for(const z of [-1.7,-.1,1.5]) {
    for(const x of [-2.75,-2.12])box(.033,.42,.033,x,.48,z,'steel');
    const panel=group('solar-array',-2.43,.74,z);panel.rotation.x=.38;panels.push(panel);
    box(1.15,.06,1.16,0,0,0,'steel',panel);
    for(let a=0;a<4;a++)for(let b=0;b<5;b++) {
      box(.25,.015,.20,-.405+a*.27,.041,-.43+b*.215,'glass',panel);
      box(.003,.006,.19,-.405+a*.27,.052,-.43+b*.215,'shade',panel);
    }
    box(.10,.09,.16,0,-.075,.42,'ink',panel);
    batchParts(THREE,panel);
  }

  // Industrial cooling plant: twin rooftop fans, louvres and connected coolant pipes.
  for(const z of [-1.5,.25]) {
    box(1.05,.73,1.30,2.37,.64,z,'paper');box(1.09,.045,1.34,2.37,1.03,z,'steel');
    box(1.072,.09,1.32,2.37,.94,z,'blue');
    for(const dz of [-.34,.34])fan(2.37,1.07,z+dz,.225);
    for(let j=0;j<9;j++)box(.82,.021,.021,2.37,.36+j*.066,z+.665,'steel');
    box(.20,.21,.025,2.7,.72,z+.69,'ink');box(.13,.065,.028,2.7,.76,z+.71,'cyan');
    line([[1.87,.66,z],[1.7,.66,z],[1.7,.3,z],[1.18,.3,z]],.038,'cyan');
    line([[1.87,.49,z+.22],[1.59,.49,z+.22],[1.59,.29,z+.22],[1.18,.29,z+.22]],.030,'blue');
    for(const dz of [-.43,.43])box(.11,.11,.14,2.37,.32,z+dz,'steel');
  }

  // Battery cabinets with visible cell packs, terminals and charge level bars.
  for(const x of team?[-1.0,-.08]:[2.00,2.80]) {
    const z=1.85;
    box(.72,.91,.67,x,.735,z,'paper');box(.61,.76,.025,x,.735,z+.347,'ink');
    for(let j=0;j<4;j++){
      disk(.052,.52,x-.21+j*.14,.73,z+.29,'green');
      const bar=group('battery-charge',x-.21+j*.14,.47,z+.365);box(.085,.46,.02,0,.23,0,'charge',bar);charges.push(bar);
    }
    disk(.047,.05,x-.20,1.23,z,'red');disk(.047,.05,x+.20,1.23,z,'ink');
    box(.31,.10,.025,x,1.05,z+.365,'steel');
    line([[x+.20,1.24,z],[x+.37,1.26,z-.18],[x+.4,.31,z-.43]],.02,'blue');
  }

  // The source's AI optimizer is an orbiting core on a low octagonal device.
  const ox=team?1.11:0,oz=team?1.78:.81;
  const pedestal=mesh(new THREE.CylinderGeometry(.40,.45,.20,8),'ink');pedestal.position.set(ox,.38,oz);
  const circuit=ring(.33,.025,ox,.51,oz,'violet');circuit.rotation.x=Math.PI/2;
  const optimizer=group('ai-optimizer',ox,.85,oz);
  const core=mesh(new THREE.OctahedronGeometry(.17,0),'core',optimizer);
  const orbits=[];
  for(let i=0;i<3;i++){const orbit=ring(.31+i*.035,.012,0,0,0,'violet',optimizer);orbit.rotation.set(i*.8,.4+i,.2);orbits.push(orbit);}
  for(let j=0;j<6;j++){const a=j*Math.PI/3;box(.055,.03,.1,ox+Math.cos(a)*.38,.51,oz+Math.sin(a)*.38,'steel');}

  const balance=team?null:powerBalance(THREE,{group,mesh,box,disk,line,ring});
  if(team){
    const tablet=group('mobile-control',2.55,.32,2.10);tablet.rotation.x=-.38;
    box(.63,.96,.065,0,.48,0,'ink',tablet);box(.55,.82,.014,0,.48,.04,'glass',tablet);
    for(let x=0;x<5;x++)for(let y=0;y<5;y++)box(.081,.081,.012,-.20+x*.1,.34+y*.1,.055,(x+y)%4===0?'cyan':'steel',tablet);
    box(.40,.035,.013,0,.21,.055,'green',tablet);ball(.017,0,.91,.04,'steel',tablet);
    box(.33,.07,.3,2.55,.295,2.10,'shade');
    batchParts(THREE,tablet);
  }

  // Power buses follow the floor; small packets connect generation to storage and racks.
  const routePoints=team?[
    [[-2.4,.285,1.6],[-1.65,.285,2.55],[-.5,.285,2.55],[-.5,.285,1.8]],
    [[-.5,.29,1.5],[-.5,.29,.9],[.94,.29,.9],[.94,.29,.25]],
    [[1.11,.29,1.35],[1.50,.29,.9],[1.65,.29,-.9],[1.7,.29,-1.5]]
  ]:[
    [[-2.4,.29,1.6],[-2,.29,2.50],[0,.29,2.55],[1.9,.29,2.50],[2.0,.29,1.8]],
    [[2,.29,1.5],[1.66,.29,1.17],[.94,.29,1.05],[.94,.29,.20]],
    [[0,.29,.81],[-.51,.29,.75],[-.94,.29,.60],[-.94,.29,.15]]
  ];
  const packets=group('power-flow');
  const routes=routePoints.map(points=>{
    line(points,.032,'blue');return new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  });
  const dots=routes.map(()=>ball(.065,0,.3,0,'charge',packets));
  // Cool air rises from the cold aisle in restrained blue motes.
  const airflow=group('cold-aisle-airflow');
  const air=Array.from({length:12},()=>ball(.019,0,.4,0,'cyan',airflow));
  const lighting=group('night-practicals');
  for(const [x,y,z] of team?[[0,1.7,.5]]:[[-1.25,1.95,-.9],[1.25,1.95,-.9],[ox,1.1,oz]]){
    const light=new THREE.PointLight(0x7abfff,0,2.6,2);light.position.set(x,y,z);lighting.add(light);
  }
  const model=finish(61,preserved);
  const revenue=createRevenue(THREE,racks,team);
  revenue.position.copy(packets.position);model.add(revenue);
  const framingPoints=[];
  for(const [w,d,h] of [[3.31,3.31,.28],[3.22,2.22,1.46],[1.62,2.54,2.36],[1.26,3.44,1.12]]) {
    for(const x of [-w,w])for(const z of [-d,d])for(const y of [0,h])framingPoints.push(new THREE.Vector3(x,y,z));
  }
  for(const x of [-1.51,1.51])for(const z of [-1.87,-.12])framingPoints.push(new THREE.Vector3(x,3.4,z));
  Object.assign(model.userData,{displayBase:false,groundLevel:0,framingPoints,initialYaw:-.26,initialElevation:.54,autoOrbit:false,cameraFitSway:0});
  let night=false;
  model.userData.showStill=()=>model.userData.animate(4);
  model.userData.animate=(elapsed,scoreClock=elapsed)=>{
    const t=Math.max(0,elapsed);
    revenue.userData.animate(t,scoreClock);
    balance?.(t);
    fans.forEach((f,i)=>{f.rotation.y=t*(i<6?3.4:5.2);});
    leds.forEach(([x,y,z],i)=>{
      const s=.68+.32*Math.sin(t*3+i*1.3);
      rackLEDs.setMatrixAt(i,ledTransform.makeScale(s,s,s).setPosition(x,y,z));
    });
    rackLEDs.instanceMatrix.needsUpdate=true;
    charges.forEach((c,i)=>{c.scale.y=.30+.70*(.5+.5*Math.sin(t*1.7-i*.7));});
    panels.forEach((p,i)=>{p.rotation.x=.38+Math.sin(t*.24+i*.1)*.025;});
    core.rotation.set(t*.25,t*.7,0);
    orbits.forEach((o,i)=>{o.rotation.set(i*.8+t*.19,.4+i+t*.35,.2+t*.12);});
    coreMat.emissiveIntensity=(night?1.2:.45)+Math.sin(t*1.8)*.18;
    dots.forEach((dot,i)=>{const u=(t*.13+i/3)%1;dot.position.copy(routes[i].getPointAt(u));dot.position.y+=.028;dot.scale.setScalar(.4+.6*Math.sin(Math.PI*u));});
    air.forEach((a,i)=>{const u=(t*.3+i/12)%1;a.position.set(-1.2+(i%6)*.48,.3+u*1.65,-1+Math.sin(u*Math.PI)*.065);a.scale.setScalar(Math.sin(u*Math.PI));});
  };
  model.userData.setTheme=theme=>{
    revenue.userData.setTheme(theme);
    night=theme==='dark';model.userData.studioLightScale=night?.67:1;
    led.emissiveIntensity=night?1.8:.65;chargeMat.emissiveIntensity=night?1.2:.45;
    lighting.children.forEach(light=>{light.intensity=night?1.2:0;});
  };
  model.userData.animate(0);model.userData.setTheme('light');
  return model;
}
