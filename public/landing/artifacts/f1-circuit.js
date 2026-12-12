// The road, kerbs, light pools and cars all use metres along the same centreline.
export function buildCircuit(T, kit) {
  const {root, materials:m, mesh, box, ball, group, slab, text, live} = kit;
  const points = [
    [-1.65,2.65],[-.16,2.65],[.62,1.98],[.57,1.04],[-.52,-.22],
    [-1.12,-1.35],[-2.3,-1.64],[-4.2,-1.64],[-5.4,-1.14],
    [-5.8,.02],[-5.44,1.19],[-4.32,1.95],[-3.1,2.25],
  ];
  const path = new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,.585,z)),true);
  path.arcLengthDivisions=1024;
  const wrap = u=>u-Math.floor(u);
  function point(u, side=0) {
    const tangent = path.getTangentAt(wrap(u));
    return path.getPointAt(wrap(u)).addScaledVector(new T.Vector3(-tangent.z,0,tangent.x),side);
  }

  // Pairs stay in their own tyre tracks until the leader has cleared the other front wing.
  function placeCar(car,driver) {
    const u=(driver.travel-Math.PI*.5)/(2*Math.PI);
    const side=.43-(.88-driver.lane)*3.0;
    const p=point(u,side);
    const direction=point(u+.012,side).sub(point(u-.012,side));
    car.position.copy(p);
    car.rotation.y=Math.atan2(direction.x,direction.z);
    car.scale.setScalar(.70);
  }

  const luminous=(color,intensity=1)=>new T.MeshStandardMaterial({
    color,emissive:color,emissiveIntensity:intensity,roughness:.26,
  });
  m.amber=luminous(0xffad52,2.2);
  m.flood=luminous(0xd2eeff,3.8);
  m.signal=luminous(0xff2312,2.5);
  m.verge=new T.MeshStandardMaterial({color:0x40522e,roughness:.92});
  m.rail=new T.MeshStandardMaterial({color:0x8291a5,roughness:.35,metalness:.65});
  m.glass.metalness=.64;
  m.glass.roughness=.17;
  // Shared falloff for the light halos and soft contact beneath each chassis.
  const falloff=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const r=((x-31.5)**2+(y-31.5)**2)/1000;
    falloff.set([255,255,255,255*Math.max(0,1-r)**3],(y*64+x)*4);
  }
  const fade=new T.DataTexture(falloff,64,64);
  fade.magFilter=T.LinearFilter;fade.needsUpdate=true;
  const shadow=new T.MeshBasicMaterial({color:0x020507,map:fade,transparent:true,depthWrite:false,opacity:.95});
  function groundCar(car){
    const shade=new T.Mesh(new T.PlaneGeometry(2.15,3.78),shadow);
    shade.rotation.x=-Math.PI/2;
    shade.position.y=.016;
    shade.userData.noShadow=true;
    car.add(shade);
  }
  const glow=new T.SpriteMaterial({map:fade,color:0x85cfff,transparent:true,opacity:.5,
    blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  function lens(x,y,z){
    const sprite=new T.Sprite(glow);
    sprite.position.set(x,y,z);sprite.scale.set(1.44,.86,1);
    root.add(sprite);live.push(sprite);
  }
  // Tarmac grain, longitudinal braking marks and baked pools of lamplight.
  const W=1024,H=128, pixels=new Uint8Array(W*H*4);
  let seed=43;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const lamps=[.07,.25,.46,.62,.81,.95];
  for(let x=0;x<W;x++){
    const u=x/W, bend=Math.sin(u*6*Math.PI);
    let cool=0,warm=0;
    lamps.forEach((at,j)=>{
      const d=Math.abs(u-at),v=Math.exp(-Math.pow(Math.min(d,1-d)/.045,2));
      if(j%2)warm+=v;else cool+=v;
    });
    for(let y=0;y<H;y++){
      const r=y/H,dy=r-.5, i=(y*W+x)*4;
      const rubber=[.15,.38,.61,.83].reduce((s,k)=>s+Math.exp(-(((r-k-.045*bend)/.022)**2)),0);
      const v=43+random()*30-rubber*(12+random()*13)-dy*dy*90;
      pixels.set([v+warm*48+cool*14,v+warm*30+cool*31,v+warm*18+cool*49,255],i);
    }
  }
  const road = new T.DataTexture(pixels,W,H);
  road.colorSpace=T.SRGBColorSpace;
  road.magFilter=T.LinearFilter;road.minFilter=T.LinearMipmapLinearFilter;
  road.anisotropy=8;road.generateMipmaps=true;road.needsUpdate=true;
  m.asphalt.map=road;m.asphalt.color.setHex(0xffffff);m.asphalt.roughness=.81;
  m.asphalt.bumpScale=.008;

  // A strip follows the corner normals so barriers and painted lines meet without gaps.
  function strip(a,b,height,material,start=0,end=1,n=240) {
    const pos=[],uv=[],indices=[];
    for(let j=0;j<=n;j++){
      const u=start+(end-start)*j/n;
      for(const side of [a,b]){
        const p=point(u,side);
        pos.push(p.x,height,p.z);uv.push(u,side===a?0:1);
      }
      if(j<n){const k=j*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    mesh(geo,material);
  }
  strip(-.96,.96,.585,'asphalt');
  for(const side of [-1,1]){
    strip(side*.86-.016,side*.86+.016,.589,'cream');
    for(let j=0;j<88;j++)strip(side*.965-.078,side*.965+.078,.593,j%2?'cream':'red',j/88,(j+1)/88,4);
  }
  // Outer Armco with two continuous rails and individual uprights.
  for(let i=0;i<100;i++){
    const p=point(i/100,1.09),q=point((i+1)/100,1.09);
    for(const y of [.655,.765]){
      const rail=box(p.distanceTo(q)+.012,.065,.045,(p.x+q.x)/2,y,(p.z+q.z)/2,'rail');
      rail.rotation.y=Math.atan2(p.z-q.z,q.x-p.x);
    }
    if(i%2===0)box(.047,.29,.047,p.x,.675,p.z,'metal');
    if(i%5===0)box(.062,.035,.062,p.x,.824,p.z,i%10?'amber':'flood');
  }
  for(let j=0;j<14;j++)for(let i=0;i<2;i++){
    const u=.056+i*.0065;
    strip(-.86+j*.122,-.86+(j+1)*.122,.591,(j+i)%2?'cream':'black',u,u+.0065,2);
  }
  // A low planted island with a brushed guardrail follows the inside bend.
  for(let i=0;i<120;i++){
    const u=.47+i*.003,p=point(u,-1.14-random()*.26);
    const bush=mesh(new T.IcosahedronGeometry(.04+random()*.085,1),'verge');
    bush.position.copy(p);bush.scale.y=.52+random()*.67;
  }
  for(let i=0;i<44;i++){
    const p=point(.47+i*.008,-1.08),q=point(.478+i*.008,-1.08);
    const rail=box(p.distanceTo(q)+.012,.125,.045,(p.x+q.x)/2,.656,(p.z+q.z)/2,'rail');
    rail.rotation.y=Math.atan2(p.z-q.z,q.x-p.x);
    if(i%3===0)box(.048,.23,.048,p.x,.66,p.z,'metal');
  }
  // A recessed infield timing display doubles as a direction marker.
  const timing=group(-2.83,.58,.51);
  timing.rotation.y=-.19;
  slab(2.48,.78,.038,0,0,0,'rail',timing);
  slab(2.43,.73,.04,0,.035,0,'black',timing);
  for(let i=0;i<5;i++)for(const sign of [-1,1]){
    box(.27,.022,.083,(i-2)*.405,.095,sign*.099,i===4?'light':'cream',timing).rotation.y=sign*.78;
  }

  // Two-storey pit garages, timing tower, glazed hospitality suite and cantilevered roof.
  const pit=group(-3.65,.55,-3.49);
  box(5.65,1.56,.96,0,.78,0,'carbon',pit);
  for(let j=0;j<7;j++){
    const x=(j-3)*.78;
    box(.72,.65,.06,x,.36,.50,'black',pit);
    box(.055,.86,.18,x-.37,.43,.54,'metal',pit);
    box(.67,.045,.04,x,.697,.57,'amber',pit);
    for(let k=0;k<3;k++)box(.64,.046,.05,x,.62-.06*k,.55,'rail',pit);
    box(.43,.22,.12,x,.14,.56,['teal','red','gold'][j%3],pit);
    for(const dx of [-.24,.24])box(.105,.26,.15,x+dx,.13,.56,'black',pit);
    box(.675,.39,.04,x,1.17,.50,j%3===1?'glass':'amber',pit);
    for(const dx of [-.22,0,.22])box(.027,.45,.045,x+dx,1.17,.54,'carbon',pit);
    box(.75,.11,.055,x,1.03,.57,'glass',pit);
  }
  for(const y of [.82,1.49]){
    slab(5.97,1.34,.09,0,y,0,'rail',pit,.08);
    box(5.83,.027,.04,0,y,.68,'flood',pit);
  }
  box(1.55,.57,1,-1.34,1.84,0,'rail',pit);
  box(1.65,.29,1.04,-1.34,1.9,0,'glass',pit);
  for(let j=0;j<5;j++)box(.22,.08,.02,-1.93+j*.30,1.89,.53,'amber',pit);
  slab(1.86,1.21,.08,-1.34,2.11,0,'metal',pit);
  for(const x of [-2,-1.73,-.68]){
    box(.022,.52,.022,x,2.43,0,'metal',pit);
    ball(.035,x,2.7,0,'signal',pit);
  }
  for(const [x,z] of [[-6.59,-2.31],[-2.22,-.34],[1.22,-1.76],[-6.55,1.68]]){
    box(.048,1.85,.048,x,1.47,z,'rail');
    box(.54,.19,.09,x,2.4,z,'carbon');
    for(let k=-2;k<=2;k++)box(.082,.12,.05,x+k*.10,2.4,z+.065,'flood');
    lens(x,2.4,z+.11);
  }
  // Starting bridge spans the track. The lights go out at the start signal.
  const bridge=group(-.55,.54,-.20);
  for(const x of [-1.50,1.50]){
    for(const dx of [-.068,.068])box(.03,1.45,.055,x+dx,.725,0,'rail',bridge);
    for(let j=0;j<7;j++)box(.027,.245,.035,x,.115+j*.20,0,'metal',bridge).rotation.z=(j%2?1:-1)*.58;
  }
  for(const y of [1.39,1.69])box(3.16,.044,.08,0,y,0,'metal',bridge);
  for(let j=0;j<14;j++)box(.027,.37,.05,-1.44+j*.22,1.54,0,'rail',bridge).rotation.z=(j%2?1:-1)*.65;
  box(1.95,.39,.19,0,1.535,.02,'black',bridge);
  text('F1   DEGENS',1.68,.295,0,1.54,.125,bridge,'#efffff');
  box(1.35,.25,.14,0,1.219,.01,'carbon',bridge);
  const lights=group(-.55,1.76,-.10);
  for(let j=-2;j<=2;j++)ball(.078,j*.247,0,0,'signal',lights);
  live.push(lights);
  // Two small local light sources add specular highlights to passing cars.
  for(const [x,y,z,color,intensity] of [[-4.2,2.3,-2.65,0xffa150,6],[-2.4,2.6,2.5,0xb0dcff,5]]){
    const light=new T.PointLight(color,intensity,5);
    light.position.set(x,y,z);root.add(light);live.push(light);
  }
  return {placeCar,groundCar,lights};
}
