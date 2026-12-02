import {createEnvironment} from './astranium-environment.js';
import {createLadybug} from './astranium-ladybug.js';
let images;
let imageLoading;
export async function prepareArtifact() {
  imageLoading ??= Promise.all(['forest','moss-detail','timber','slate-detail','limestone','frond'].map(async name=>{
    const image=new Image();
    image.src=new URL('../assets/projects/085-astranium-'+name+'.webp',import.meta.url);
    await image.decode();
    return [name,image];
  })).then(Object.fromEntries).catch(error=>{imageLoading=undefined;throw error;});
  images=await imageLoading;
}

// A planted miniature with actual leaf geometry, rounded slate and carved timber.
export function createArtifact(T) {
  const root = new T.Group();
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  let seed = 85;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function surface(color, roughness = .85) {
    return new T.MeshStandardMaterial({color, roughness});
  }
  function mesh(geometry, material, position, parent = root) {
    const item = new T.Mesh(geometry, material);
    if (position) item.position.copy(position);
    parent.add(item);
    return item;
  }
  function texture(name,repeat=1) {
    const map=new T.Texture(images[name]);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(repeat,repeat);
    map.anisotropy=8;
    map.needsUpdate=true;
    return map;
  }
  const limestone=surface(0xe5dfd0);
  limestone.map=texture('limestone',2);
  limestone.bumpMap=limestone.map;limestone.bumpScale=.025;
  const soil=surface(0x292b22);
  const slate=surface(0xd1d4d1,.75);
  slate.map=texture('slate-detail',1.4);
  slate.bumpMap=slate.map;slate.bumpScale=.022;
  const timber=surface(0xe7d8be,.78);
  timber.map=texture('timber');
  timber.bumpMap=timber.map;timber.bumpScale=.006;
  const rail=timber.clone();
  rail.color.setHex(0xdbccb2);
  const stem=surface(0x4f6130);
  const fernStems = [];
  function tube(points, radius, material, parent=root) {
    const geometry = new T.TubeGeometry(new T.CatmullRomCurve3(points), material === stem ? 12 : 40, radius, 6, false);
    if (material === stem) {
      fernStems.push(geometry.toNonIndexed());
      geometry.dispose();
      return;
    }
    return mesh(geometry,material,null,parent);
  }
  function roundedStone(radius, height, phase) {
    const shape = new T.Shape();
    for (let i=0;i<=120;i++) {
      const a=i/120*Math.PI*2;
      const r=radius*(1+.025*Math.sin(a*5+phase)+.014*Math.cos(a*9-phase));
      const x=Math.cos(a)*r, y=Math.sin(a)*r;
      if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
    }
    const geometry=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:true,bevelThickness:.025,
      bevelSize:.025,bevelSegments:3,steps:1,curveSegments:16});
    geometry.rotateX(-Math.PI/2);
    return geometry;
  }
  mesh(roundedStone(1.85,.16,.8),limestone,vec(0,.025,0));
  mesh(roundedStone(1.76,.025,.3),soil,vec(0,.20,0));

  const animationTime={value:0};
  const streamZ=x=>.55*x+.11*Math.sin(x*2.8);
  const streamWidth=x=>.15+.16*Math.exp(-((x-.75)**2)*5);
  const pathStones=[[-.88,1.36,.15],[-.73,1.04,.17],[-.58,.73,.16],[-.48,.46,.17],
    [.35,-.61,.16],[.48,-.92,.17],[.61,-1.2,.14]];
  const nearPath=(x,z)=>pathStones.some(([px,pz,r])=>Math.hypot(x-px,z-pz)<r+.035);
  const groundY=(x,z)=>{
    const hills=.33*Math.exp(-((x-.97)**2+(z+.63)**2)*3)
      +.26*Math.exp(-((x+1.05)**2+(z+.65)**2)*3)
      +.09*Math.exp(-((x-1.05)**2+(z-.6)**2)*6);
    const riverDistance=Math.abs(z-streamZ(x));
    const bank=T.MathUtils.smoothstep(riverDistance,streamWidth(x)*.8,streamWidth(x)+.16);
    return .245+bank*(hills+.045)-.043*(1-bank);
  };
  const mossMaterial=surface(0xd1dbbd,.97);
  mossMaterial.map=texture('moss-detail',4);
  mossMaterial.bumpMap=mossMaterial.map;
  mossMaterial.bumpScale=.025;

  // Continuous sculpted earth keeps the moss carpet connected between banks.
  const terrain=new T.PlaneGeometry(3.54,3.54,90,90);
  terrain.rotateX(-Math.PI/2);
  const terrainPositions=terrain.attributes.position;
  const terrainIndices=[];
  for(let i=0;i<terrainPositions.count;i++){
    const x=terrainPositions.getX(i),z=terrainPositions.getZ(i);
    terrainPositions.setY(i,groundY(x,z));
  }
  const oldIndices=terrain.index.array;
  for(let i=0;i<oldIndices.length;i+=3){
    const ids=[oldIndices[i],oldIndices[i+1],oldIndices[i+2]];
    if(ids.every(index=>Math.hypot(terrainPositions.getX(index),terrainPositions.getZ(index))<1.76))
      terrainIndices.push(...ids);
  }
  terrain.setIndex(terrainIndices);terrain.computeVertexNormals();
  mesh(terrain,mossMaterial);
  const tips=[],pebbles=[];
  const greens=[0x527440,0x597c42,0x678449,0x55733d];
  for(let i=0;i<4200;i++){
    const r=Math.sqrt(random())*1.74,a=random()*Math.PI*2,x=r*Math.cos(a),z=r*Math.sin(a);
    if(nearPath(x,z)||Math.abs(z-streamZ(x))<streamWidth(x)+.025)continue;
    const size=.008+random()*.014;
    const y=groundY(x,z);
    tips.push({position:vec(x,y+.008,z),scale:vec(size*.4,size*.65,size*.4),color:greens[i%4]});
  }
  function instances(geometry, material, samples) {
    const batch=new T.InstancedMesh(geometry,material,samples.length), object=new T.Object3D();
    for(let i=0;i<samples.length;i++){
      const s=samples[i];object.position.copy(s.position);object.scale.copy(s.scale);
      object.quaternion.copy(s.quaternion??new T.Quaternion());
      object.updateMatrix();batch.setMatrixAt(i,object.matrix);batch.setColorAt(i,new T.Color(s.color));
    }
    root.add(batch);
    return batch;
  }
  instances(new T.SphereGeometry(1,5,4),surface(0xffffff),tips);
  for(let i=0;i<160;i++){
    const a=random()*Math.PI*2,r=1.69+random()*.06,size=.012+random()*.02;
    pebbles.push({position:vec(r*Math.cos(a),groundY(r*Math.cos(a),r*Math.sin(a)),r*Math.sin(a)),
      scale:vec(size,size*.6,size*.8),color:[0x999b87,0x697367,0xb4ae96][i%3]});
  }
  instances(new T.SphereGeometry(1,8,6),surface(0xffffff),pebbles);
  for(const [i,[x,z,r]]of pathStones.entries()){
    const slab=mesh(roundedStone(r,.018,i),slate,vec(x,groundY(x,z)+.013,z));
    slab.scale.set(1.16,1,.82);slab.rotation.y=i*.83;
  }
  // Rounded rock ridges have a continuous surface and varied mineral relief.
  for(const [x,z,h] of [[1.02,-.68,.87],[1.26,-.38,.49],[.9,-.28,.30]]){
    const geometry=new T.SphereGeometry(1,32,24);
    const positions=geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
      const n=1+.1*Math.sin(x*9+y*5)*Math.cos(z*7)+.04*Math.sin(y*21+x*13);
      positions.setXYZ(i,x*n,y*n,z*n);
    }
    geometry.computeVertexNormals();
    const rock=mesh(geometry,slate,vec(x,groundY(x,z)+h*.29,z));
    rock.scale.set(h*.43,h*.68,h*.39);rock.rotation.z=-.25;
  }
  // Rounded plank corners and broad curved side beams give the bridge substance.
  const bridge=new T.Group();root.add(bridge);
  bridge.position.set(-.12,.09,-.05);bridge.rotation.y=-.72;
  const height = z => .35+.16*(1-(z/.65)**2);
  function beamBox(w,h,d,material,position,parent=bridge) {
    const shape=new T.Shape();
    shape.moveTo(-w/2,-h/2);shape.lineTo(w/2,-h/2);shape.lineTo(w/2,h/2);
    shape.lineTo(-w/2,h/2);shape.closePath();
    const geometry=new T.ExtrudeGeometry(shape,{depth:d-.012,bevelEnabled:true,bevelSize:.006,
      bevelThickness:.006,bevelSegments:2,steps:1});
    geometry.translate(0,0,-d/2+.006);
    return mesh(geometry,material,position,parent);
  }
  for(let i=-7;i<=7;i++){
    const z=i*.085;
    const plank=beamBox(.76,.047,.078,i%3?timber:rail,vec(0,height(z),z));
    plank.rotation.x=Math.atan(.4*z/.65**2);
  }
  for(const x of [-.38,.38]){
    for(const z of [-.61,0,.61]){
      beamBox(.053,.32,.053,timber,vec(x,height(z)+.15,z));
      beamBox(.073,.025,.073,rail,vec(x,height(z)+.32,z));
    }
    for(const [offset,radius] of [[.31,.026],[.13,.015],[-.04,.035]])
      tube([-.64,-.4,0,.4,.64].map(z=>vec(x,height(z)+offset,z)),radius,rail,bridge);
  }

  // Curved photographic fronds carry fine botanical detail through the full canopy.
  const frondMap=texture('frond');
  frondMap.wrapS=frondMap.wrapT=T.ClampToEdgeWrapping;
  const foliage=new T.MeshStandardMaterial({
    color:0x9bc18c,map:frondMap,alphaTest:.32,alphaToCoverage:true,
    side:T.DoubleSide,roughness:.73,emissiveMap:frondMap,emissive:0x283f19,emissiveIntensity:.12,
  });
  const fronds=[];
  function fern(base,angle,rise,reach,width){
    const outward=vec(Math.cos(angle),0,Math.sin(angle));
    const across=vec(-Math.sin(angle),0,Math.cos(angle));
    const curve=new T.CatmullRomCurve3([
      base,base.clone().addScaledVector(outward,reach*.12).add(vec(0,rise*.38,0)),
      base.clone().addScaledVector(outward,reach*.47).add(vec(0,rise,0)),
      base.clone().addScaledVector(outward,reach).add(vec(0,rise*.62,0)),
    ]);
    const positions=[],uv=[],indices=[];
    for(let i=0;i<=30;i++){
      const t=i/30,center=curve.getPoint(t);
      for(let j=0;j<=4;j++){
        const u=j/4,offset=(u-.5)*width;
        const point=center.clone().addScaledVector(across,offset);
        point.y+=Math.abs(offset)*.18*Math.sin(t*Math.PI);
        point.addScaledVector(outward,Math.abs(offset)*.08);
        positions.push(point.x,point.y,point.z);uv.push(u,t);
        if(i&&j){const k=i*5+j;indices.push(k-6,k-5,k,k-6,k,k-1);}
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    fronds.push(geometry.toNonIndexed());geometry.dispose();
    tube([0,.25,.5,.75,1].map(t=>curve.getPoint(t)),.004,stem);
  }
  for(const [x,z,rise,count] of [[-1.03,-.68,1.35,9],[.84,-1.03,.83,6],[-1.32,.35,.37,5],[1.12,.51,.34,4]]){
    for(let i=0;i<count;i++){
      const scale=.72+random()*.38;
      fern(vec(x,groundY(x,z),z),i*2.399+random()*.3,rise*scale,.62+random()*.7,rise*scale*.48);
    }
  }
  function combine(parts){
    const geometry=new T.BufferGeometry();
    for(const name of ['position','normal','uv']){
      const size=parts.reduce((sum,g)=>sum+g.attributes[name].array.length,0);
      const data=new Float32Array(size);
      let offset=0;
      for(const part of parts){data.set(part.attributes[name].array,offset);offset+=part.attributes[name].array.length;}
      geometry.setAttribute(name,new T.BufferAttribute(data,name==='uv'?2:3));
    }
    parts.forEach(part=>part.dispose());
    return geometry;
  }
  const fernLeaves=mesh(combine(fronds),foliage);
  const fernBranches=mesh(combine(fernStems),stem);
  // The same local-space wind deforms stems, leaves and their shadow passes.
  const wind = `
    uniform float gardenTime;
    vec3 gardenWind(vec3 p) {
      float height = max(p.y-.28,0.);
      float breeze = sin(gardenTime*1.15+p.x*1.4+p.z*.7)*.095
        + sin(gardenTime*2.3+p.z*2.1)*.027;
      p.x += breeze*height*height;
      p.z += cos(gardenTime*.9+p.x)*.055*height*height;
      return p;
    }
  `;
  function windMaterial(material) {
    material.onBeforeCompile = shader => {
      shader.uniforms.gardenTime=animationTime;
      shader.vertexShader=wind+shader.vertexShader
        .replace('#include <project_vertex>',T.ShaderChunk.project_vertex.replace(
          'mvPosition = modelViewMatrix', 'mvPosition.xyz = gardenWind(mvPosition.xyz);\n mvPosition = modelViewMatrix'))
        .replace('#include <worldpos_vertex>',T.ShaderChunk.worldpos_vertex.replace(
          'worldPosition = modelMatrix', 'worldPosition.xyz = gardenWind(worldPosition.xyz);\n worldPosition = modelMatrix'));
    };
    material.customProgramCacheKey = () => 'astranium-wind-v1';
    return material;
  }
  for (const plant of [fernLeaves,fernBranches]) {
    windMaterial(plant.material);
    plant.customDepthMaterial=windMaterial(new T.MeshDepthMaterial({
      depthPacking:T.RGBADepthPacking,side:T.DoubleSide,
      map:plant===fernLeaves?frondMap:null,alphaTest:plant===fernLeaves?.32:0,
    }));
  }

  // Broad understory leaves fill the bases of the tall ferns with a softer silhouette.
  const broadPositions=[],broadUvs=[],broadIndices=[];
  for(let i=0;i<=20;i++){
    const t=i/20,width=Math.pow(Math.sin(Math.PI*t),.8)*.24;
    for(let j=0;j<=8;j++){
      const u=j/8,x=(u-.5)*2*width;
      broadPositions.push(x,t,.08*Math.sin(Math.PI*t)-Math.abs(x)*.2);
      broadUvs.push(u,t);
      if(i&&j){const k=i*9+j;broadIndices.push(k-10,k-9,k,k-10,k,k-1);}
    }
  }
  const broadGeometry=new T.BufferGeometry();
  broadGeometry.setAttribute('position',new T.Float32BufferAttribute(broadPositions,3));
  broadGeometry.setAttribute('uv',new T.Float32BufferAttribute(broadUvs,2));
  broadGeometry.setIndex(broadIndices);broadGeometry.computeVertexNormals();
  const broadMaterial=new T.MeshStandardMaterial({color:0x51884d,side:T.DoubleSide,roughness:.43});
  broadMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 bladeUv;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n bladeUv=uv;');
    shader.fragmentShader='varying vec2 bladeUv;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float rib=1.-smoothstep(.008,.025,abs(bladeUv.x-.5));
        float vein=pow(max(cos(bladeUv.y*95.-abs(bladeUv.x-.5)*24.),0.),22.);
        diffuseColor.rgb*=.74+.2*sin(bladeUv.y*3.14159);
        diffuseColor.rgb+=vec3(.08,.12,.035)*(rib+vein*.3);
      `);
  };
  const understory=[];
  const broadUp=vec(0,1,0);
  for(const [x,z,scale]of [[-1.21,.47,.45],[-1.07,-.56,.55],[1.2,.54,.38],[.52,-1.2,.40]]){
    for(let i=0;i<9;i++){
      const angle=i*2.4, length=scale*(.75+random()*.4);
      const direction=vec(Math.cos(angle)*.82,.55+random()*.4,Math.sin(angle)*.82).normalize();
      understory.push({position:vec(x,groundY(x,z),z),
        quaternion:new T.Quaternion().setFromUnitVectors(broadUp,direction),
        scale:vec(length,length,length),color:[0x8fba77,0xc3ce9a,0x9db58a][i%3]});
    }
  }
  const ladybugLeaf={
    position:vec(.66,groundY(.66,1.02),1.02),
    quaternion:new T.Quaternion().setFromUnitVectors(broadUp,vec(.2,.38,.9).normalize()),
    scale:vec(.88,.88,.88),color:0xb7c78f,
  };
  understory.push(ladybugLeaf);
  const broadLeaves=instances(broadGeometry,broadMaterial,understory);
  // Compose the vein shader with the same breeze used by the fern canopy.
  const veinShader=broadMaterial.onBeforeCompile;
  windMaterial(broadMaterial);
  const breezeShader=broadMaterial.onBeforeCompile;
  broadMaterial.onBeforeCompile=shader=>{veinShader(shader);breezeShader(shader);};
  broadMaterial.customProgramCacheKey=()=> 'astranium-understory-v1';
  broadLeaves.customDepthMaterial=windMaterial(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}));
  // A narrow stream crosses under the bridge, with exposed stones along its banks.
  const waterPositions=[],waterUV=[],waterIndices=[];
  for(let i=0;i<=90;i++){
    const t=i/90,x=-1.57+t*3.14,z=streamZ(x);
    const width=streamWidth(x);
    waterPositions.push(x,.272,z-width, x,.272,z+width);
    waterUV.push(t,0,t,1);
    if(i){const k=i*2;waterIndices.push(k-2,k-1,k,k-1,k+1,k);}
    if(i%3===0)for(const side of [-1,1]){
      const size=.025+random()*.023;
      pebbles.push({position:vec(x,groundY(x,z+side*(width+.04))+.009,z+side*(width+.04)),scale:vec(size,size*.6,size*.8),color:0x89958a});
    }
  }
  // The first pebble batch is already complete; this batch contains only the new banks.
  instances(new T.SphereGeometry(1,8,6),surface(0xffffff),pebbles.slice(160));
  const waterGeometry=new T.BufferGeometry();
  waterGeometry.setAttribute('position',new T.Float32BufferAttribute(waterPositions,3));
  waterGeometry.setAttribute('uv',new T.Float32BufferAttribute(waterUV,2));
  waterGeometry.setIndex(waterIndices);waterGeometry.computeVertexNormals();
  const waterMaterial=new T.MeshPhysicalMaterial({
    color:0x174e45, roughness:.24, metalness:.02, clearcoat:.6,
    clearcoatRoughness:.28, envMapIntensity:.35, side:T.DoubleSide,
  });
  waterMaterial.onBeforeCompile = shader => {
    shader.uniforms.gardenTime=animationTime;
    shader.vertexShader='uniform float gardenTime; varying vec2 streamUv;\n'+shader.vertexShader
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        streamUv=uv;
        transformed.y += sin(uv.x*48.-gardenTime*4.)*.006;
      `);
    shader.fragmentShader='uniform float gardenTime; varying vec2 streamUv;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_begin>', `
        #include <normal_fragment_begin>
        float flow=streamUv.x*65.-gardenTime*5.;
        normal=normalize(normal+vec3(sin(flow+streamUv.y*8.)*.22,cos(flow*.7-streamUv.y*13.)*.12,0.));
      `)
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float wave=sin(streamUv.x*53.-gardenTime*3.5+sin(streamUv.y*16.)*.7);
        diffuseColor.rgb *= .88+.16*wave;
      `);
  };
  mesh(waterGeometry,waterMaterial).receiveShadow=true;
  const glints=[];
  const glintMaterial=new T.MeshBasicMaterial({color:0xd3f4df,transparent:true,opacity:.7});
  const glintGeometry=new T.SphereGeometry(1,8,5);
  for(let i=0;i<18;i++){
    const fleck=mesh(glintGeometry,glintMaterial);
    fleck.scale.set(.016,.002,.005);
    fleck.userData.noShadow=true;
    glints.push({fleck,offset:i/18,lane:(random()-.5)*.17});
  }

  const insects=[];
  const wingShape=new T.Shape();
  wingShape.moveTo(0,0);
  wingShape.bezierCurveTo(.05,.12,.14,.1,.12,.025);
  wingShape.bezierCurveTo(.14,-.055,.07,-.08,0,0);
  const wingGeometry=new T.ShapeGeometry(wingShape,16);
  wingGeometry.rotateX(-Math.PI/2);
  const bodyGeometry=new T.SphereGeometry(1,10,8);
  for(let i=0;i<3;i++){
    const insect=new T.Group(), wings=[];
    root.add(insect);
    const wingMaterial=new T.MeshStandardMaterial({color:[0xe6b052,0xc5ddcb,0xdba16e][i],
      side:T.DoubleSide,roughness:.65});
    for(const side of [-1,1]){
      const wing=mesh(wingGeometry,wingMaterial,null,insect);
      wing.scale.x=side;wings.push(wing);
      const spot=mesh(new T.SphereGeometry(.018,10,8),surface(0x304c38),vec(side*.072,.002,-.022),wing);
      spot.position.x=.072;spot.scale.y=.2;
    }
    mesh(bodyGeometry,surface(0x28352a),null,insect).scale.set(.009,.009,.042);
    insect.scale.setScalar(i===1?.58:.72);
    insect.traverse(item=>{item.userData.noShadow=true;});
    insects.push({insect,wings,phase:i*2.1});
  }

  const ladybug=createLadybug(T);
  root.add(ladybug);
  const ladybugFrame=new T.Matrix4();
  const ladybugTurn=new T.Quaternion();
  const bugUp=vec(0,1,0);
  function leafPoint(u,t,time) {
    const width=Math.pow(Math.sin(Math.PI*t),.8)*.24;
    const x=(u-.5)*2*width;
    const point=vec(x,t,.08*Math.sin(Math.PI*t)-Math.abs(x)*.2)
      .multiply(ladybugLeaf.scale).applyQuaternion(ladybugLeaf.quaternion).add(ladybugLeaf.position);
    // Follow the identical breeze applied to the supporting instanced leaf.
    const height=Math.max(point.y-.28,0);
    const breeze=Math.sin(time*1.15+point.x*1.4+point.z*.7)*.095
      +Math.sin(time*2.3+point.z*2.1)*.027;
    point.x+=breeze*height*height;
    point.z+=Math.cos(time*.9+point.x)*.055*height*height;
    return point;
  }
  function animateLadybug(time) {
    // Start crawling immediately; a long eased start looks stationary at this scale.
    const phase=time%9.5;
    let progress,heading,moving;
    if(phase<4){
      progress=phase/4;heading=0;moving=true;
    }else if(phase<4.75){
      progress=1;heading=Math.PI*T.MathUtils.smoothstep(phase,4,4.75);moving=false;
    }else if(phase<8.75){
      progress=1-(phase-4.75)/4;heading=Math.PI;moving=true;
    }else{
      progress=0;heading=Math.PI*(1+T.MathUtils.smoothstep(phase,8.75,9.5));moving=false;
    }
    const t=.24+progress*.52,point=leafPoint(.5,t,time);
    const forward=leafPoint(.5,t+.002,time).sub(leafPoint(.5,t-.002,time)).normalize();
    const across=leafPoint(.502,t,time).sub(leafPoint(.498,t,time)).normalize();
    const normal=across.clone().cross(forward).normalize();
    if(normal.y<0)normal.negate();
    const right=normal.clone().cross(forward).normalize();
    ladybugFrame.makeBasis(right,normal,forward);
    ladybug.position.copy(point).addScaledVector(normal,.003);
    ladybug.quaternion.setFromRotationMatrix(ladybugFrame)
      .multiply(ladybugTurn.setFromAxisAngle(bugUp,heading));
    // Keep the feet stepping while it pivots at either end of the leaf.
    ladybug.userData.animate(time,true,moving?1:.6);
  }
  animateLadybug(0);
  const gardenBounds=new T.Box3().setFromObject(root);
  gardenBounds.expandByScalar(.06);
  const shadow=mesh(new T.PlaneGeometry(4.5,4.5),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){float a=(1.-smoothstep(.68,1.,length(p)))*.34;gl_FragColor=vec4(.04,.06,.04,a);}`,
  }),vec(.04,.006,.06));
  shadow.rotation.x=-Math.PI/2;shadow.userData.noShadow=true;
  const environment=createEnvironment(T,images.forest);
  root.add(environment);
  root.name='Astranium botanical miniature';
  root.userData={
    artifactId:85,displayBase:false,groundLevel:.01,studioProfile:'astranium',
    initialYaw:.4,initialElevation:.4,autoOrbit:false,realTimeAnimation:true,
    contentBounds:gardenBounds,
    setTheme(theme) { environment.userData.setTheme(theme); },
    animate(time) {
      animationTime.value=time;
      animateLadybug(time);
      for(const {fleck,offset,lane} of glints){
        const t=(time*.13+offset)%1,x=1.57-t*3.14;
        fleck.position.set(x,.282+Math.sin(t*35.-time*4.)*.004,streamZ(x)+lane);
        fleck.scale.x=.012+.018*Math.sin(Math.PI*t);
      }
      for (const {insect,wings,phase} of insects) {
        const a=time*.23+phase;
        insect.position.set(Math.sin(a)*1.23, .72+Math.sin(a*.8+phase)*.22+Math.sin(time*1.6+phase)*.045, Math.cos(a*.9+phase)*.94);
        insect.rotation.y=a+.6;
        wings[0].rotation.z=.25+Math.sin(time*15+phase)*.8;
        wings[1].rotation.z=-wings[0].rotation.z;
      }
    },
    framingPoints:[gardenBounds.min,gardenBounds.max].flatMap(({x})=>
      [gardenBounds.min,gardenBounds.max].flatMap(({y})=>
        [gardenBounds.min,gardenBounds.max].map(({z})=>vec(x,y,z)))),
  };
  return root;
}
