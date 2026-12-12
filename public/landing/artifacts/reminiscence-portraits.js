// A tapered, oval sweep for sculpted locks and brows. The cross-section follows
// the curve's tangent so the hair keeps its volume when viewed from the side.
function sweep(T, points, width, depth, tint) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  const u = 22, v = 12;
  const geo = new T.PlaneGeometry(1,1,v,u);
  const pos = geo.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const side = new T.Vector3(), axis = new T.Vector3(), vertex = new T.Vector3();
  const front = new T.Vector3(0,0,1);
  for(let i=0;i<=u;i++) {
    const t = i/u, center = path.getPointAt(t), tangent = path.getTangentAt(t);
    side.crossVectors(front,tangent).normalize();
    axis.crossVectors(tangent,side).normalize();
    const size = .022 + Math.pow(Math.sin(t*Math.PI),.63)*(1.27-.65*t);
    for(let j=0;j<=v;j++) {
      const index=i*(v+1)+j, angle=2*Math.PI*j/v;
      vertex.copy(center).addScaledVector(side,width*size*Math.cos(angle))
        .addScaledVector(axis,depth*size*Math.sin(angle));
      pos.setXYZ(index,vertex.x,vertex.y,vertex.z);
      const shine=.64+.6*size+.32*Math.sin(angle*4+t*2);
      colors.setXYZ(index,tint.r*shine,tint.g*shine,tint.b*shine);
    }
  }
  geo.setAttribute('color',colors);
  geo.computeVertexNormals();
  return geo;
}

export function portraits(T,{group,mesh,ball,rod,curve,ring,finish,surface,V,ink,red,bulb}) {
  const strands=finish('white',.42);
  strands.vertexColors=true;
  strands.side=T.DoubleSide;
  const eyeWhite=finish('#ffedcf',.38);
  const iris=finish('#69321d',.21);
  const pupil=finish('#201419',.16);
  const glass=new T.MeshPhysicalMaterial({
    color:'#c2f5fb',transparent:true,opacity:.079,depthWrite:false,roughness:.1,clearcoat:1
  });
  const reflection=new T.MeshBasicMaterial({color:'#defcff',transparent:true,opacity:.48,depthWrite:false});
  const skinPaint=finish('white',.67);
  skinPaint.vertexColors=true;

  function face(head,skin,student) {
    const shape=new T.SphereGeometry(1,64,44);
    const pos=shape.attributes.position;
    const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
    const base=surface(skin).color, blush=new T.Color('#ce5032');
    const color=new T.Color();
    // Tint the cheeks in the mesh itself, and bake in the soft occlusion at
    // the hairline and eye sockets, independent of shadow map resolution.
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const d=Math.abs(x);
      const cheek=Math.exp(-((d-.54)**2*23+(y+.19)**2*51))*Math.max(0,z);
      const socket=Math.exp(-((d-.37)**2*26+(y-.07)**2*45))*Math.max(0,z);
      const jaw=1-.12*Math.max(0,-y-.32);
      pos.setXYZ(i,.35*x*jaw,.389*y,.312*z+.018*cheek-.012*socket);
      color.copy(base).lerp(blush,.57*cheek).multiplyScalar(1-.21*socket-.34*Math.max(y,0));
      colors.setXYZ(i,color.r,color.g,color.b);
    }
    shape.setAttribute('color',colors);
    shape.computeVertexNormals();
    mesh(head,shape,skinPaint,0,0,0);
    const hair=student?'#2b1b1c':'#211923';
    const eyes=[],brows=[];
    for(const side of [-1,1]) {
      ball(head,side*.332,-.005,0,.064,.087,.058,skin);
      ball(head,side*.351,-.009,.044,.028,.05,.018,base.clone().lerp(blush,.43));
      const socket=group(head,side*.129,.015,.281);
      socket.rotation.y=side*.29;
      ball(socket,0,0,0,.069,.065,.027,eyeWhite);
      const eye=group(socket,0,0,.023);
      ball(eye,0,0,0,.044,.055,.013,iris);
      ball(eye,0,.008,.008,.033,.044,.011,pupil);
      ball(eye,-.013,.024,.019,.013,.013,.005,bulb);
      ball(eye,.018,-.015,.017,.005,.005,.003,bulb);
      curve(socket,[[-.063,.021,.011],[0,.063,.013],[.066,.021,.011]],.008,hair);
      eyes.push({socket,eye});
      const brow=mesh(head,sweep(T,[[side*.062,0,.304],[side*.135,.016,.285],
        [side*.205,-.005,.246]],.014,.012,new T.Color(hair)),strands,0,.103,0);
      brows.push(brow);
      if(student) {
        for(let i=0;i<3;i++) {
          const x=.15+i*.022;
          ball(head,side*x,-.058-.014*(i%2),.29-.51*(x-.15),.006,.006,.005,'#90472e');
        }
      } else {
        const lens=group(head,side*.128,.01,.335);
        lens.rotation.y=side*.18;
        ring(lens,0,0,0,.106,.011,ink).rotation.x=0;
        ball(lens,0,0,0,.101,.101,.014,glass).userData.noShadow=true;
        const catchlight=curve(lens,[[-.084,.037,.009],[-.062,.068,.011],[-.036,.083,.009]],.005,reflection);
        catchlight.userData.noShadow=true;
        rod(head,V(side*.231,.022,.317),V(side*.34,.029,.01),.01,ink);
      }
    }
    if(!student) rod(head,V(-.03,.019,.355),V(.03,.019,.355),.011,ink);
    ball(head,0,-.061,.306,.039,.041,.036,skin);
    const smile=group(head,0,-.141,.296);
    ball(smile,0,0,0,.079,.045,.012,'#672425');
    ball(smile,0,-.022,.008,.042,.017,.006,'#f27d69');
    ball(smile,0,.022,.009,.062,.012,.004,'#ffecd7');
    curve(head,[[-.08,-.118,.285],[0,-.145,.299],[.08,-.118,.285]],.009,'#532321');

    // A side part and a tied bun give the two friends distinct profiles.
    ball(head,0,.167,-.084,.361,.276,.345,hair);
    const lock=(points,w,d,c)=>mesh(head,sweep(T,points,w,d,new T.Color(c)),strands,0,0,0);
    for(const s of [-1,1]) {
      lock([[s*.155,.37,-.07],[s*.293,.261,.068],[s*.332,.125,.095],
        [s*.321,.013,.119]],.078,.071,hair);
    }
    if(student) {
      for(let i=0;i<5;i++) {
        const a=i*.054;
        lock([[.26-a,.279,-.142],[.192-a,.422-a*.58,.099],
          [.081-a,.354-a*.61,.214],[-.094-a,.265-a*.46,.284-a*.49],
          [-.197-a*.77,.105+a*.51,.25-a*.66]],.101,.105,i%2?'#382121':'#482c23');
      }
      lock([[.107,.41,.024],[.232,.32,.143],[.272,.116,.219]],.093,.087,hair);
    } else {
      ball(head,.083,.335,-.231,.194,.194,.18,hair);
      ring(head,.074,.267,-.213,.174,.022,red).rotation.z=.31;
      for(let i=0;i<5;i++) {
        const a=i*.043;
        lock([[-.24+a,.25,-.193],[-.159+a,.377-a*.36,.097],
          [-.002+a,.242+a*.34,.275-a*.41],[.19+a*.75,.132+a*.29,.237-a*.83]],
          .09,.083,i%2?'#32212a':'#432b33');
      }
      lock([[-.041,.398,.009],[-.175,.287,.178],[-.295,.051,.195]],.097,.084,hair);
      for(let i=0;i<2;i++) {
        const clip=ball(head,.252,.205+i*.043,.227,.064,.011,.014,i?red:'#ffc452');
        clip.rotation.z=-.36;
      }
    }
    return {eyes,brows,smile};
  }
  return face;
}
