import { COASTAL_WALKERS, COASTAL_TRAIL, COASTAL_STOPS } from './anginombak-walk.js';

// These tiny painted features ride on the same poses as the GPU walkers.
// Add them after the baked meshes have been registered with the AO loader.
export function addJourneyDetails(T,root,fold,trail) {
  const ink=new T.MeshStandardMaterial({color:0x35271f,roughness:.67});
  const bone=new T.MeshStandardMaterial({color:0xffedbc,roughness:.75});
  const saffron=new T.MeshStandardMaterial({color:0xfab93b,roughness:.68});
  const red=new T.MeshStandardMaterial({color:0xcf4528,roughness:.67});
  const bead=new T.SphereGeometry(1,12,8);
  function add(parent,geometry,material,x=0,y=0,z=0) {
    const part=new T.Mesh(geometry,material);
    part.position.set(x,y,z);
    part.userData.noShadow=part.userData.noAO=true;
    parent.add(part);
    return part;
  }
  function dot(parent,material,x,y,z,w,h,d) {
    const part=add(parent,bead,material,x,y,z);
    part.scale.set(w,h,d);
    return part;
  }
  const faces=COASTAL_WALKERS.map(({scale},index)=>{
    const g=new T.Group();
    g.name=index?'coastal-child':'coastal-father';
    root.add(g);g.scale.setScalar(scale);
    for(const side of [-1,1]){
      dot(g,ink,side*.046,.957,.106,.011,.016,.007);
      dot(g,bone,side*.046-.002,.962,.112,.0038,.0038,.002);
      const brow=dot(g,ink,side*.049,.992,.099,.021,.0045,.006);
      brow.rotation.z=-side*.14;
    }
    const smile=new T.CatmullRomCurve3([[-.031,.904,.107],[0,.893,.109],[.031,.904,.107]].map(p=>new T.Vector3(...p)));
    add(g,new T.TubeGeometry(smile,10,.004,6),ink);
    if(index) {
      for(let i=0;i<6;i++){
        const a=i*Math.PI/5;
        dot(g,ink,.099*Math.cos(a),1.026,-.086*Math.sin(a),.04,.067,.046);
      }
    } else {
      // A small two-piece moustache and folded red neckerchief.
      for(const side of [-1,1]){
        dot(g,ink,side*.023,.922,.116,.027,.008,.007).rotation.z=-side*.19;
      }
    }
    const cloth=index?saffron:red;
    add(g,new T.TorusGeometry(.107,.025,8,32),cloth,0,.815,0).rotation.x=Math.PI/2;
    dot(g,cloth,.05,.765,.124,.027,.070,.014).rotation.z=.46;
    dot(g,cloth,-.008,.752,.126,.021,.066,.014).rotation.z=-.20;
    return g;
  });

  // The compass at each stop points along the route. A red centre marks
  // completed stops, using the same arc-length clock as the dotted trail.
  const lengths=trail.getLengths((COASTAL_TRAIL.length-1)*32);
  const stops=COASTAL_STOPS.map(({x,z,index})=>{
    const g=new T.Group();
    root.add(g);g.position.set(x,fold(x,z)+.047,z);
    g.name='coastal-waypoint-'+index;
    add(g,new T.CylinderGeometry(.09,.09,.016,32),bone);
    const marker=new T.Group();g.add(marker);
    for(const sign of [-1,1]){
      const point=add(marker,new T.ConeGeometry(.031,.084,4),sign>0?red:saffron,0,.025,sign*.036);
      point.rotation.x=sign*Math.PI/2;
    }
    const tangent=trail.getTangent(index/(COASTAL_TRAIL.length-1));
    marker.rotation.y=Math.atan2(-tangent.x,-tangent.z);
    const seal=dot(g,saffron,0,.049,0,.023,.016,.023);
    const fraction=lengths[index*32]/lengths.at(-1);
    return {seal,fraction};
  });
  return (poses,journey)=>{
    poses.forEach(({x,y,z,yaw},i)=>{
      faces[i].position.set(x,y,z);
      faces[i].rotation.y=yaw;
    });
    for(const {seal,fraction} of stops)seal.material=journey.progress>=1-fraction?red:saffron;
  };
}
