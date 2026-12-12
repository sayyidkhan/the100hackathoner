// A curved glass face, padded gasket and separate tracking rings give the
// headset a readable silhouette when the diorama is rotated.
export function buildHeadset({group,box,ball,disk,ring,tube}, spatial) {
  const stand = group(3.59,.12,2.32,spatial);
  stand.name='vr-stand';
  stand.rotation.y = -.84;
  stand.scale.setScalar(.94);
  const base = disk(1.53,.15,0,.075,0,'gold',stand);
  base.scale.z = .72;
  disk(1.49,.13,0,.17,0,'jade',stand).scale.z = .72;
  const light = ring(1.4,.024,0,.241,0,'glow',stand);
  light.rotation.x = -Math.PI/2;
  light.scale.y = .71;
  const set = group(0,.94,.1,stand);
  set.name = 'vr-headset';
  box(1.79,.86,.46,.22,0,0,-.1,'hair',set);
  box(1.94,.96,.77,.3,0,0,.16,'cream',set);
  // Carry the bezel around the same curve as the glass so its corners
  // stay visible all the way around the visor.
  const bezel=box(1.87,.885,.4,.193,0,0,.57,'gold',set);
  function curveFace(o) {
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i);
      p.setZ(i,p.getZ(i)-.17*x*x-.19*y*y);
    }
    o.geometry.computeVertexNormals();
  }
  curveFace(bezel);
  curveFace(box(1.78,.8,.32,.154,0,0,.665,'visor',set));
  tube([[-.58,.23,.759],[-.3,.27,.8],[.07,.29,.813],[.33,.278,.799]],.011,'mint',set);
  for (const side of [-1,1]) {
    ball(.047,side*.68,-.18,.744,'glass',set);
    ball(.019,side*.68,-.18,.78,'glow',set);
    const hinge = disk(.155,.14,side*.93,.03,0,'gold',set);
    hinge.rotation.z = Math.PI/2;
    const remote = group(side*1.13,.43,.39,stand);
    remote.rotation.set(-.37,0,side*-.56);
    disk(.077,.43,0,.008,0,'cream',remote,.122);
    disk(.133,.065,0,.222,0,'jade',remote);
    ring(.192,.034,0,.264,-.03,'cream',remote).rotation.x=-.79;
    ball(.052,0,.27,0,'gold',remote);
  }
  tube([[-.91,0,0],[-.96,.05,-.54],[0,.04,-1],[.96,.05,-.54],[.91,0,0]],.112,'jade',set);
  for(const side of [-1,1]){
    tube([[side*.36,.34,.12],[side*.28,.65,-.19],[side*.14,.7,-.51],[0,.09,-1]],.074,'jade',set);
  }
  box(.73,.31,.21,.098,0,.04,-1,'cream',set);
  return t => {
    set.position.y = .94+.065*Math.sin(4*Math.PI*t/9);
    set.rotation.y = .15*Math.sin(2*Math.PI*t/9);
    set.rotation.x = -.01+.04*Math.cos(4*Math.PI*t/9);
  };
}
