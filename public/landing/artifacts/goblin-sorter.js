// The belt, rails, direction marks and phones all sample the same paths.
export function goblinSorter({T,root,m,mesh,group,box,slab,round,disk,ball,line,label,batch}) {
  const level=1.38, junction=.36, scanner=.06;
  const routes=[
    {z:-.90, paint:'jade', light:'mint', title:'REFURBISH'},
    {z:1.68, paint:'orange', light:'amber', title:'RECYCLE'},
  ];
  const point=(x,z)=>new T.Vector3(x,level,z);
  const approach=new T.LineCurve3(point(-1.32,junction),point(scanner,junction));
  const branches=routes.map(({z})=>{
    const path=new T.CurvePath();
    path.add(new T.CubicBezierCurve3(point(scanner,junction),point(.99,junction),point(1.10,z),point(2.27,z)));
    path.add(new T.LineCurve3(point(2.27,z),point(3.42,z)));
    return path;
  });

  function pedestal(x,z,width,depth,paint) {
    slab(width,depth,.08,x,.45,z,'dark',root,.1);
    slab(width-.09,depth-.09,.06,x,.54,z,'gold',root,.1);
    slab(width-.19,depth-.19,.61,x,.60,z,paint,root,.09);
    slab(width-.07,depth-.07,.07,x,1.16,z,'dark',root,.09);
  }
  pedestal(-1.32,junction,.54,.81,'forest');
  pedestal(.26,junction,.85,.82,'forest');
  for(const {z,paint} of routes){
    pedestal(2.14,z,.51,.72,paint);
    pedestal(3.79,z,1.54,1,paint);
    for(let j=-2;j<=2;j++)box(.12,.036,.02,3.79+j*.19,.87,z+.41,'dark');
  }

  // Sweep flat strips along the split. The two inner rails start after the
  // fork, leaving a single unobstructed surface through the inspection gate.
  function strip(path,start,end,left,right,top,depth,paint) {
    const edge=side=>Array.from({length:41},(_,i)=>{
      const u=start+(end-start)*i/40,p=path.getPointAt(u),v=path.getTangentAt(u);
      return new T.Vector2(p.x-side*v.z,-p.z-side*v.x);
    });
    const outline=new T.Shape([...edge(left),...edge(right).reverse()]);
    const o=mesh(new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false}),paint);
    o.rotation.x=-Math.PI/2;
    o.position.y=level+top-depth;
  }
  function chevron(path,u,paint,parent=root) {
    const p=path.getPointAt(u),v=path.getTangentAt(u);
    const g=group(p.x,level+.012,p.z,parent);
    g.rotation.y=-Math.atan2(v.z,v.x);
    for(const side of [-1,1])box(.235,.012,.055,0,0,.09*side,paint,g).rotation.y=side*.93;
  }
  slab(1.95,.82,.15,-.80,level-.18,junction,'dark');
  for(const side of [-1,1])box(1.96,.19,.067,-.8,level-.062,junction+side*.432,'forest');
  for(let i=0;i<17;i++){
    const roller=mesh(new T.CylinderGeometry(.055,.055,.79,16),'steel');
    roller.rotation.x=Math.PI/2;
    roller.position.set(-1.72+i*.11,level-.055,junction);
  }
  const signals=branches.map((path,i)=>{
    const {paint,light}=routes[i],outer=i===0?-1:1;
    const end=1-.58/path.getLength();
    // The overlap underneath the switch has a small height offset to avoid z-fighting.
    strip(path,0,end,-.425,.425,-.004*i,.16, 'dark');
    for(const side of [-1,1]){
      const start=side===outer?0:.211;
      strip(path,start,end,.39*side,.46*side,.033,.20,paint);
      strip(path,start,end,.405*side,.445*side,.039,.009,'gold');
    }
    const g=group();
    g.name='goblin-route-'+i;
    for(const u of [.29,.46,.63]){
      chevron(path,u,paint);
      chevron(path,u,light,g);
    }
    g.position.y=.006;
    batch(g);
    return g;
  });
  // A low gantry leaves the screen visible while a scan crosses the physical phone.
  for(const side of [-1,1]){
    const z=junction+side*.52;
    box(.22,.56,.11,scanner,level+.15,z,'forest');
    box(.25,.08,.14,scanner,level+.35,z,'gold');
    box(.11,.26,.13,scanner,level+.11,z,'mint');
  }
  box(.17,.11,1.20,scanner,level+.43,junction,'forest');
  box(.09,.025,.91,scanner,level+.37,junction,'mint');
  const scan=group();
  scan.name='goblin-inspection-scan';
  box(.05,.025,.68,scanner,level+.16,junction,'amber',scan);
  const beacon=ball(.085,-.15,4.18,-1.72,'amber');
  beacon.name='goblin-inspection-beacon';
  disk(.105,.065,-.15,4.10,-1.72,'gold');

  function phone(x,y,z,broken=false,p=root) {
    const g=group(x,y,z,p);
    round(.36,.65,.038,0,0,0,'steel',g,.055);
    round(.32,.61,.022,0,0,.04,'dark',g,.046);
    round(.28,.49,.008,0,.008,.078,broken?'cracked':'working',g,.024);
    box(.084,.012,.008,0,.276,.084,'steel',g);
    disk(.018,.006,0,-.27,.085,'gold',g).rotation.x=Math.PI/2;
    if(broken){
      line([[-.05,.24,.11],[.03,.09,.11],[-.06,-.02,.11],[.06,-.21,.11]],.009,'cream',g);
      line([[.03,.09,.11],[.13,.04,.11]],.007,'cream',g);
    } else line([[-.08,.02,.11],[-.02,-.045,.11],[.09,.09,.11]],.016,'mint',g);
    return g;
  }
  const lights=routes.map(({z,paint,light,title},i)=>{
    const tray=group(3.78,level-.10,z);
    slab(1.91,1.28,.09,0,0,0,paint,tray,.11);
    slab(1.84,1.18,.014,0,.084,0,'dark',tray,.09);
    for(const side of [-1,1])round(1.91,.37,.07,0,.07,.595*side,paint,tray,.075);
    box(.08,.28,1.21,.91,.13,0,paint,tray);
    label(title,1.53,.27,0,.066,.695,tray);
    // Leave the entry side clear for the incoming device.
    if(i===0){
      for(let j=0;j<2;j++)phone(.31+j*.36,.414,-.20,false,tray).rotation.x=-.26;
    }else{
      for(let j=0;j<2;j++){
        const board=group(.34+j*.34,.365,-.24,tray);
        board.rotation.x=-.32;
        box(.29,.45,.045,0,0,0,'board',board);
        for(let k=0;k<5;k++)box(.033,.084,.014,-.098+k*.049,-.18,.03,'gold',board);
        box(.16,.15,.04,0,.024,.034,'dark',board);
        box(.18,.028,.028,0,.15,.034,'steel',board);
      }
      for(let j=0;j<4;j++){
        const coil=mesh(new T.TorusGeometry(.16,.018,8,36),'copper',tray);
        coil.rotation.x=Math.PI/2;
        coil.position.set(.49,.15+j*.04,.27);
      }
    }
    const lamp=group(3.78,level-.10,z);
    lamp.name='goblin-arrival-'+i;
    box(1.79,.042,.071,0,.28,.594,light,lamp);
    for(const side of [-1,1])ball(.052,side*.838,.065,.686,light,lamp);
    batch(lamp);
    // One dedicated material lets a tray flash on arrival without also
    // flashing the phone screens, lane markers or apartment windows.
    const bulbs=m[light].clone();
    for(const part of lamp.children)part.material=bulbs;
    return {lamp,bulbs};
  });
  const intake=group(-2.50,1.46,.60);
  slab(.62,.52,.035,0,-.10,0,'forest',intake,.05);
  for(let n=0;n<3;n++){
    const p=phone(-.18+n*.18,0,0,n===2,intake);
    p.scale.setScalar(.45);
    p.rotation.x=-1.3;
  }
  const devices=routes.map((_,i)=>{
    const device=phone(0,0,0,i===1);
    device.name='goblin-device-'+i;
    batch(device);
    return device;
  });
  const live=[scan,beacon,...devices,...signals,...lights.map(({lamp})=>lamp)];

  return {live,update(s,offset){
    devices.forEach((device,i)=>{
      const d=s.devices[i],onBranch=d.age>=9;
      const path=onBranch?branches[i]:approach,u=onBranch?d.sort:d.travel;
      const v=path.getTangentAt(u);
      device.position.copy(path.getPointAt(u)).add(offset);
      device.position.y+=.032;
      device.rotation.set(-Math.PI/2,0,-Math.PI/2-Math.atan2(v.z,v.x));
      device.visible=d.visible&&s.fade>.01;
      device.scale.setScalar(1.36*s.fade);
      signals[i].visible=onBranch&&s.fade>.01;
      lights[i].lamp.visible=d.arrived&&s.fade>.01;
      const pulse=Math.exp(-Math.max(0,d.age-12)*2.8);
      lights[i].bulbs.emissiveIntensity=1.4+3*pulse;
    });
    const active=s.devices[s.active];
    scan.visible=beacon.visible=s.phase==='inspect';
    scan.position.copy(offset);
    scan.position.x+=(active.scan-.5)*.85;
    beacon.scale.setScalar(1+.14*Math.sin(s.t*5));
  }};
}
