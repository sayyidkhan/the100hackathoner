// The ceramic surround is a single object in both editions. The top remains
// square, so the original 8×8 tile grid and power paths stay aligned.
export function chassis(T, mesh, width, depth, y, height, color, radius=.17) {
  const x=width/2-radius,z=depth/2-radius,s=new T.Shape();
  s.moveTo(-x,-z-radius);
  s.lineTo(x,-z-radius);s.quadraticCurveTo(x+radius,-z-radius,x+radius,-z);
  s.lineTo(x+radius,z);s.quadraticCurveTo(x+radius,z+radius,x,z+radius);
  s.lineTo(-x,z+radius);s.quadraticCurveTo(-x-radius,z+radius,-x-radius,z);
  s.lineTo(-x-radius,-z);s.quadraticCurveTo(-x-radius,-z-radius,-x,-z-radius);
  const rim=mesh(new T.ExtrudeGeometry(s,{depth:height,bevelThickness:.018,bevelSize:.018,bevelSegments:3,curveSegments:5}),color);
  rim.rotation.x=-Math.PI/2;
  rim.position.y=y;
}

// A fan, photovoltaic panel or tray moves as a unit. Bake its rigid parts in
// local space so the two-campus view doesn't submit every solar cell separately.
export function batchParts(T,group) {
  const parts=new Map();
  for(const item of [...group.children]){
    if(!item.isMesh)continue;
    item.updateMatrix();
    const geo=item.geometry.index?item.geometry.toNonIndexed():item.geometry;
    geo.applyMatrix4(item.matrix);
    if(!parts.has(item.material))parts.set(item.material,{position:[],normal:[]});
    const buffers=parts.get(item.material);
    for(const attr of ['position','normal'])for(const v of geo.attributes[attr].array)buffers[attr].push(v);
    group.remove(item);
    if(geo!==item.geometry)geo.dispose();
    item.geometry.dispose();
  }
  for(const [material,attributes] of parts){
    const geo=new T.BufferGeometry();
    for(const [key,values] of Object.entries(attributes))geo.setAttribute(key,new T.Float32BufferAttribute(values,3));
    group.add(new T.Mesh(geo,material));
  }
}

// Physical counterpart of the artwork's growth / power trade-off. The beam
// pivots, while each pan counter-rotates to keep the loads upright.
export function powerBalance(T,{group,mesh,box,disk,line,ring}) {
  const pivot=group('power-balance',0,.91,1.94);
  disk(.44,.075,0,.307,1.94,'red');
  disk(.38,.038,0,.36,1.94,'brass');
  const column=mesh(new T.CylinderGeometry(.102,.19,.54,32),'red');
  column.position.set(0,.64,1.94);
  for(const side of [-1,1]){
    disk(.125,.065,0,.91,1.94+side*.125,'brass').rotation.x=Math.PI/2;
    disk(.074,.071,0,.91,1.94+side*.13,'ink').rotation.x=Math.PI/2;
  }
  box(2.55,.097,.13,0,0,0,'red',pivot);
  box(2.36,.023,.01,0,0,.065,'brass',pivot);
  const pans=[];
  for(const side of [-1,1]){
    const pan=new T.Group();pan.position.x=side*1.21;pivot.add(pan);pans.push(pan);
    disk(.079,.21,0,0,0,'brass',pan).rotation.x=Math.PI/2;
    disk(.425,.074,0,.072,0,'red',pan);
    ring(.398,.024,0,.119,0,'brass',pan).rotation.x=Math.PI/2;
  }
  // Five slotted blades repeat the silhouette of the main server hall.
  const [rack,leaf]=pans;
  box(.44,.602,.385,0,.419,0,'ink',rack);
  box(.46,.047,.402,0,.745,0,'blue',rack);
  for(let j=0;j<5;j++){
    box(.399,.072,.022,0,.209+.108*j,.2,'steel',rack);
    box(.045,.032,.015,.142,.209+.108*j,.219,'led',rack);
  }
  // The folded leaf is visible in silhouette from both sides of the beam.
  const blade=new T.Shape();
  blade.moveTo(-.265,.165);blade.bezierCurveTo(-.41,.61,.008,.72,.28,.874);
  blade.bezierCurveTo(.34,.51,.314,.124,-.265,.165);
  const form=mesh(new T.ExtrudeGeometry(blade,{depth:.065,bevelSize:.026,bevelThickness:.022,bevelSegments:3}),'green',leaf);
  form.position.z=-.034;
  for(const side of [-1,1]){
    const z=side*.062;
    line([[-.29,.13,z],[-.08,.38,z],[.14,.66,z],[.26,.828,z]],.018,'lime',leaf);
    for(let i=0;i<3;i++){
      const x=-.14+i*.105,y=.305+i*.126;
      line([[x,y,z],[x+.08,y+.024,z],[x+.175,y+.079,z]],.009,'lime',leaf);
      line([[x,y,z],[x-.038,y+.080,z],[x-.049,y+.15,z]],.009,'lime',leaf);
    }
  }
  for(const pan of pans)batchParts(T,pan);
  return t=>{
    pivot.rotation.z=.157*Math.sin(t*.94+.61);
    for(const pan of pans)pan.rotation.z=-pivot.rotation.z;
  };
}
