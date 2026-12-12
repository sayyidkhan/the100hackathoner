import { sculpture } from './sculpture.js';
import { createCampus } from './data-center-tycoon.js';
import { batchParts, chassis } from './data-center-details.js';

// The advanced edition compares two live campuses on one shared trading floor.
export function createArtifact(THREE) {
  const { root, materials, mesh, box, disk, ball, line, finish } = sculpture(THREE);
  materials.gold = new THREE.MeshStandardMaterial({ color: 0xffbe49, metalness: .61, roughness: .29 });
  materials.steel = new THREE.MeshStandardMaterial({ color: 0x8698aa, metalness: .52, roughness: .38 });
  materials.pv = new THREE.MeshStandardMaterial({ color: 0x16367b, metalness: .4, roughness: .2 });
  materials.green = new THREE.MeshStandardMaterial({ color: 0x34775a });
  materials.light = new THREE.MeshStandardMaterial({ color: 0xffedb1, emissive: 0xffc259, emissiveIntensity:.6 });
  materials.blue.color.setHex(0x185ec5);
  materials.red.color.setHex(0xcf3928);
  materials.ink.color.setHex(0x16283d);
  const preserved = [], campuses = [], bars = [], packets = [], turbines = [];
  function keep(name, x, y, z) {
    const g = new THREE.Group(); g.name = name; g.position.set(x, y, z);
    root.add(g); preserved.push(g); return g;
  }
  chassis(THREE,mesh,8.86,5.12,.018,.124,'ink');
  chassis(THREE,mesh,8.83,5.09,.166,.026,'gold');
  chassis(THREE,mesh,8.81,5.07,.212,.076,'paper');
  for(let i=-5;i<=5;i++)box(.011,.005,4.91,i*.806,.308,0,'shade');
  for(let i=-3;i<=3;i++)box(8.61,.005,.011,0,.308,i*.79,'shade');

  // Distinct rear mechanical decks leave the fronts open to inspect the racks.
  for (const [i,x,color] of [[0,-2.16,'blue'],[1,2.16,'red']]) {
    const campus=createCampus(THREE,color);
    campus.name=i?'vermilion-data-center':'cobalt-data-center';
    campus.scale.setScalar(.53);
    campus.position.set(x,.315,-.43);
    root.add(campus);preserved.push(campus);campuses.push(campus);

    box(3.77,1.46,.26,x,1.04,-2.26,'ivory');
    box(3.84,.12,.75,x,1.82,-2.04,color);
    box(3.75,.06,.13,x,1.72,-1.73,'gold');
    for(let j=-7;j<=7;j++) {
      box(.14,.85,.034,x+j*.235,1.06,-2.11,'steel');
      box(.115,.046,.037,x+j*.235,1.57,-2.11,'light');
    }
    for(const side of [-1,1]){
      const edge=x+side*1.825;
      box(.155,.21,3.61,edge,.424,-.421,color);
      box(.19,1.43,.21,edge,1.04,-1.79,'ivory');
      box(.163,.81,.19,edge,.76,-1.09,'ivory');
      box(.19,.08,1.13,edge,1.13,-1.23,color);
      for(let j=0;j<5;j++)box(.134,.048,.125,edge,.556,.04+j*.284,'gold');
      if(i===0?side>0:side<0)continue;
      disk(.139,.19,edge,.412,1.59,'ivory');
      disk(.123,.018,edge,.51,1.59,'ink');
      const tree=mesh(new THREE.IcosahedronGeometry(.134,1),'green');
      tree.position.set(edge,.68,1.59);tree.scale.y=1.61;
    }
    if(!i) {
      // Sawtooth solar canopy above the cobalt hall.
      for(let j=-1;j<=1;j++){
        const panel=new THREE.Group();panel.position.set(x+j*1.085,2.096,-2.036);
        panel.rotation.x=.48;root.add(panel);
        box(1.048,.066,.86,0,0,0,'steel',panel);
        for(let a=0;a<4;a++)for(let b=0;b<3;b++)
          box(.231,.022,.239,-.369+a*.246,.043,-.256+b*.256,'pv',panel);
        for(const dx of [-.36,.36])box(.04,.22,.038,x+j*1.085+dx,1.98,-2.05,'steel');
      }
    } else {
      // Circular fan stacks and louvred heat exchangers on the vermilion side.
      for(let j=-1;j<=1;j++){
        const cx=x+j*1.12;
        box(.99,.316,.754,cx,2.026,-2.04,'red');
        for(let k=0;k<4;k++)box(.861,.032,.035,cx,1.93+k*.063,-1.652,'ink');
        disk(.381,.089,cx,2.208,-2.04,'steel');disk(.342,.055,cx,2.249,-2.04,'ink');
        const rotor=keep('roof-turbine',cx,2.282,-2.04);turbines.push(rotor);
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4;
          box(.224,.03,.08,.18*Math.cos(a),0,.18*Math.sin(a),'steel',rotor).rotation.y=-a+.31;
        }
        disk(.073,.058,0,.016,0,'red',rotor);
        batchParts(THREE,rotor);
      }
    }

    // Match bar and scoreboard to the same side of the centreline.
    const bar=keep(color+'-performance',x,.361,2.249);
    box(2.98,.069,.149,0,0,0,'ink',bar);
    const fill=box(2.9,.062,.105,0,.046,0,color,bar);
    bars.push(fill);
    const route=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x*.39,.353,1.18),
      new THREE.Vector3(x*.365,.353,1.91),
      new THREE.Vector3(0,.353,2.135)
    ]);
    line(route.points.map(p=>p.toArray()),.023,color);
    const stream=keep(color+'-market-orders',0,0,0);
    packets.push({dot:disk(.068,.07,0,0,0,'gold',stream),route});
  }

  const trophy=keep('competition-trophy',0,.315,1.06);
  disk(.384,.08,0,.039,0,'ink',trophy);disk(.347,.052,0,.104,0,'gold',trophy);
  disk(.307,.22,0,.239,0,'ink',trophy);disk(.333,.042,0,.369,0,'gold',trophy);
  disk(.187,.066,0,.423,0,'gold',trophy);disk(.059,.245,0,.56,0,'gold',trophy);
  const cup=mesh(new THREE.LatheGeometry([
    [.044,.618],[.175,.676],[.231,.75],[.28,.975],[.304,1.036],[.278,1.055],[.242,.988],[.18,.789],[0,.726]
  ].map(([r,y])=>new THREE.Vector2(r,y)),36),'gold',trophy);
  cup.material.side=THREE.DoubleSide;
  for(const side of [-1,1]){
    line([[side*.251,.963,0],[side*.395,.973,0],[side*.368,.813,0],[side*.175,.715,0]],.028,'gold',trophy);
    for(let j=0;j<4;j++)disk(.125,.039,side*.265,.338+.05*j,1.618,'gold');
  }
  ball(.074,0,.237,.295,'light',trophy).scale.z=.26;
  batchParts(THREE,trophy);

  const model=finish(63,preserved);
  const framingPoints=[];
  for(const [width,front,back,height] of [[4.49,2.62,-2.62,.41],[4.16,1.93,-2.42,1.36],[4.14,-.24,-2.51,2.46]]){
    for(const x of [-width,width])for(const z of [front,back])for(const y of [0,height])
      framingPoints.push(new THREE.Vector3(x,y,z));
  }
  Object.assign(model.userData,{displayBase:false,groundLevel:0,framingPoints,initialYaw:-.07,initialElevation:.63,autoOrbit:false,cameraFitSway:0});
  model.userData.showStill=()=>model.userData.animate(6);
  model.userData.animate=elapsed=>{
    const t=Math.max(0,elapsed),wave=Math.sin(t*Math.PI/12);
    // Both clocks increase monotonically, trading the lead every twelve seconds.
    campuses[0].userData.animate(t+.8*wave,t);
    campuses[1].userData.animate(t-.8*wave,t);
    turbines.forEach((fan,i)=>{fan.rotation.y=-t*(3.8+i*.21);});
    bars.forEach((bar,i)=>{
      const progress=.64+(i?-1:1)*.23*wave;
      bar.scale.x=progress;bar.position.x=-(1-progress)*1.45;
    });
    packets.forEach(({dot,route},i)=>route.getPointAt((t*.27+i*.5)%1,dot.position));
    trophy.rotation.y=Math.sin(t*.45)*.13;
  };
  model.userData.setTheme=theme=>{
    campuses.forEach(c=>c.userData.setTheme(theme));
    model.userData.studioLightScale=theme==='dark'?.78:1;
    materials.gold.emissive.setHex(theme==='dark'?0x513208:0x000000);
    materials.light.emissiveIntensity=theme==='dark'?1.57:.6;
  };
  model.userData.animate(0);model.userData.setTheme('light');
  return model;
}
