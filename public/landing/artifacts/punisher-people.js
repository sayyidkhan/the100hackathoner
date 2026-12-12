// Authored Microsoft Rocketbox skinned meshes; MIT licence retained in shared asset directory.
let sources;
export async function preparePeople(){if(sources)return;const data=await Promise.all(['learner','mentor'].map(async n=>{const r=await fetch(new URL(`../assets/lrnmate-people/${n}.bin`,import.meta.url));if(!r.ok)throw new Error(`Unable to load Punisher ${n}`);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();}));sources=data;}
export function punisherPeople(T,kit){
 const {root,m,group,mesh,line,ball}=kit,actors=[];
 for(let i=0;i<2;i++){
  const angel=i===0,inward=angel?1:-1,pivot=group(-1.84*inward,.43,-.12);pivot.rotation.y=inward*.49;pivot.name=angel?'angel':'devil';
  const model=new T.ObjectLoader().parse(sources[i]);pivot.add(model);model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),scale=3.65/(bounds.max.y-bounds.min.y);model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale-1.03;
  const bones={};model.traverse(o=>{if(o.isBone)bones[o.name.replace('Bip01_','')]=o;if(o.isMesh){o.material=m.ivory.clone();o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
   // Clothing stays sculptural: skin, face and hands retain ivory.
   const pos=o.geometry.attributes.position,colors=[];for(let v=0;v<pos.count;v++){const h=pos.getZ(v),x=Math.abs(pos.getX(v));const c=(!angel&&h<145&&h>30&&x<42)?m.wine.color:m.ivory.color;colors.push(c.r,c.g,c.b);}o.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));o.material.color.setHex(0xffffff);o.material.vertexColors=true;}});
  function aim(name,endName,target){root.updateMatrixWorld(true);const b=bones[name],end=bones[endName],a=b.getWorldPosition(new T.Vector3()),from=end.getWorldPosition(new T.Vector3()).sub(a).normalize(),to=model.localToWorld(new T.Vector3(...target)).sub(a).normalize();const world=new T.Quaternion().setFromUnitVectors(from,to).multiply(b.getWorldQuaternion(new T.Quaternion()));b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(world));}
  function reach(side,target,hint){root.updateMatrixWorld(true);const inv=model.matrixWorld.clone().invert(),pos=b=>b.getWorldPosition(new T.Vector3()).applyMatrix4(inv),a=pos(bones[`${side}_UpperArm`]),b=pos(bones[`${side}_Forearm`]),c=pos(bones[`${side}_Hand`]),goal=new T.Vector3(...target),l1=a.distanceTo(b),l2=b.distanceTo(c),dir=goal.clone().sub(a),d=Math.min(dir.length(),l1+l2-.1);dir.normalize();const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along)),bend=new T.Vector3(...hint).sub(a);bend.addScaledVector(dir,-bend.dot(dir)).normalize();aim(`${side}_UpperArm`,`${side}_Forearm`,a.clone().addScaledVector(dir,along).addScaledVector(bend,height).toArray());aim(`${side}_Forearm`,`${side}_Hand`,target);}
  for(const [side,sign] of [['L',1],['R',-1]]){const foot=bones[`${side}_Foot`].getWorldQuaternion(new T.Quaternion());aim(`${side}_Thigh`,`${side}_Calf`,[sign*13,91,43]);aim(`${side}_Calf`,`${side}_Foot`,[sign*13,51,49]);root.updateMatrixWorld(true);bones[`${side}_Foot`].quaternion.copy(bones[`${side}_Foot`].parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(foot));reach(side,[sign*19,104,32],[sign*38,114,6]);}
  // Local X runs up the spine, Y faces forward. Keep pelvis and feet planted.
  bones.Spine1.rotateZ(angel?.20:.13);
  bones.Spine2.rotateX(.1*inward);
  bones.Head.rotateX(.48*inward);
  bones.Head.rotateZ(angel?-.18:-.23);
  const inner=angel?'L':'R';
  reach(inner,[inward*34,angel?118:110,39],[inward*40,97,9]);
  if(angel)reach('R',[-24,109,42],[-48,115,12]);
  else reach('L',[8,151,22],[40,119,22]);
  const tracked=['Head','L_UpperArm','L_Forearm','R_UpperArm','R_Forearm'].map(name=>({bone:bones[name],rest:bones[name].quaternion.clone()}));
  // Inner hand reaches toward the folio, with a bent elbow and planted feet.
  reach(inner,[inward*32,140,41],[inward*43,123,8]);
  for(const a of tracked){a.gesture=a.bone.quaternion.clone();a.bone.quaternion.copy(a.rest);}
  // Fine accessories are attached in world-scaled head space, following the skeleton.
  const accessories=group(0,0,0,pivot);
  if(angel){const halo=mesh(new T.TorusGeometry(.37,.018,12,80),'gold',accessories);halo.rotation.x=Math.PI/2-.16;halo.position.y=.55;}
  else for(const side of [-1,1]){const g=new T.CylinderGeometry(.005,.065,.22,20,8);const p=g.attributes.position;for(let j=0;j<p.count;j++)p.setX(j,p.getX(j)+side*.07*((p.getY(j)+.11)/.22)**2);g.computeVertexNormals();const horn=mesh(g,'gold',accessories);horn.position.set(side*.20,.39,0);horn.rotation.z=-side*.16;}
  // Trace the skirt from the ankles, over the knees and across the seated lap.
  // A rounded rectangle leaves room for both knees under a single cloth.
  const skirt=new T.CatmullRomCurve3([
   [.04,.60,1.32],[.32,.56,1.23],[.89,.53,1.13],[1.07,.50,1.08],
   [1.19,.48,.89],[1.24,.45,.63],[1.31,.40,.39],[1.37,.35,.33]
  ].map(v=>new T.Vector3(...v)));
  const material=angel?'cloth':'wine';
  function drape(u,v){
   const a=u*2*Math.PI,{x:h,y:w,z:front}=skirt.getPoint(v);
   const back=.36-.69*Math.min(1,v*2),wrap=t=>Math.sign(t)*Math.pow(Math.abs(t),.48);
   const fold=.038*Math.sin(15*a+v*4+Math.sin(5*a))+.015*Math.sin(28*a+v*6);
   const ripple=Math.cos(a*6+v*18)*.026;
   return [wrap(Math.sin(a))*(w+fold),h+ripple,(front+back)/2+wrap(Math.cos(a))*((front-back)/2+fold)];
  }
  function clothSurface(w,h,position){
   const fabric=new T.PlaneGeometry(1,1,w,h),fp=fabric.attributes.position;
   for(let j=0;j<fp.count;j++)fp.setXYZ(j,...position(fp.getX(j)+.5,fp.getY(j)+.5));
   fabric.computeVertexNormals();mesh(fabric,material,pivot).material.side=T.DoubleSide;
  }
  clothSurface(96,48,drape);
  line(Array.from({length:81},(_,j)=>drape(j/80,.02)),.009,'gold',pivot);
  // Gather the mantle at one shoulder, with folds falling to the opposite hip.
  function mantle(u,v){
   const a=u*Math.PI*2,s=Math.sin(a),c=Math.cos(a);
   const h=1.23+v*(.59-.19*s*inward-.09*c);
   const fold=.022*Math.sin(11*a+6*v)+.017*Math.cos(16*v-3*s*inward);
   return [s*(.35+.077*v+fold),h,.075+c*(.34+fold)];
  }
  clothSurface(72,32,mantle);
  line(Array.from({length:49},(_,j)=>mantle(j/48,.99)),.011,'gold',pivot);
  const clasp=ball(.067,-inward*.29,1.88,.34,'gold',pivot);clasp.scale.z=.46;
  actors.push({model,pivot,bones,tracked,accessories,angel,inward});
 }
 return s=>{
  for(const a of actors){
   const amount=a.angel?s.agree:Math.max(s.approve,s.agree*.75);
   for(const j of a.tracked)j.bone.quaternion.copy(j.rest).slerp(j.gesture,amount);
   const head=a.bones.Head;
   head.rotateX(-a.inward*(.34*s.select+.26*amount));
   head.rotateZ(.28*s.select+.14*Math.sin(Math.PI*amount)+.13*s.seal);
   a.accessories.position.copy(a.pivot.worldToLocal(head.getWorldPosition(new T.Vector3())));
   a.accessories.rotation.y=a.inward*(.5-.34*s.select-.26*amount);
  }
 };
}
