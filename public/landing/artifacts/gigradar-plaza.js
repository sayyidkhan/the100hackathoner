// The canal follows the edge of the disc. The bridge crosses it on the
// centreline from the front (+Z) to the radar, with a clear sightline to LIVE.
export function buildPlaza(T,kit) {
  const {mesh,box,disk,ball,rod,line,flatRing,keep}=kit;
  const extent=.76, inner=2.31, outer=3.09;
  const polar=(r,a,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
  const arc=(r,a,b,y)=>Array.from({length:22},(_,i)=>polar(r,a+(b-a)*i/21,y));
  disk(3.57,.19,0,.095,0,'stone');
  disk(3.58,.032,0,.045,0,'brass');
  disk(3.55,.065,0,.22,0,'trim');
  disk(3.53,.048,0,.276,0,'stone');
  flatRing(3.47,.012,0,.306,0,'brass');
  // Stagger narrow stone sets around the plaza, leaving the waterway open.
  for(let row=0;row<17;row++){
    const r=.12+row*.20, count=Math.round(2*Math.PI*r/.30);
    for(let col=0;col<count;col++){
      const a=(col+.5*(row%2))/count*2*Math.PI;
      const [x,y,z]=polar(r,a,.311);
      if(Math.hypot(x,z-.40)<1.14)continue;
      if(Math.abs(Math.atan2(x,z))<extent+.045 && r>inner-.17 && r<outer+.18)continue;
      const block=box(2*Math.PI*(r-.09)/count-.012,.018,.185,x,y,z,
        (col+row*3)%9===0?'trim':(col+row*3)%5===0?'cream':'stone');
      block.rotation.y=a;
    }
  }

  // Light reflected by the two banks travels with the ripples. No environment
  // pass or screen-space texture is needed on mobile.
  const canal=keep('entrance-canal');
  const water=new T.RingGeometry(inner,outer,100,1,Math.PI/2-extent,2*extent);
  water.rotateX(Math.PI/2);
  const surface=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{clock:{value:0}},
    vertexShader:`
      varying vec2 plaza;
      void main(){
        plaza=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 plaza;
      uniform float clock;
      void main(){
        float x=plaza.x, z=plaza.y, r=length(plaza);
        float p=sin(z*94.+x*11.+clock*2.4)+.5*sin(z*165.-x*29.-clock*1.7);
        float ripple=sin(108.*z+4.*p+sin(x*8.+clock));
        float reflected=abs(x)+.054*p;
        float light=exp(-abs(reflected-.78)*11.)+.85*exp(-abs(reflected-1.46)*13.);
        float bank=smoothstep(2.31,2.43,r)*(1.-smoothstep(2.96,3.09,r));
        vec3 c=vec3(.006,.085,.115)*(.65+.31*p+.25*bank);
        c+=vec3(.02,.19,.22)*max(0.,ripple)*.45;
        c+=vec3(1.,.46,.08)*light*(.32+pow(.5+.5*ripple,3.)*1.96);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const pool=new T.Mesh(water,surface);pool.position.y=.31;pool.userData.noShadow=true;canal.add(pool);
  for(const side of [-1,1]){
    for(const r of [inner-.035,outer+.035]){
      const start=Math.asin(.455/r),n=12;
      for(let j=0;j<n;j++){
        const a=side*(start+(extent-start)*(j+.5)/n);
        const stone=box(r*(extent-start)/n-.003,.115,.105,...polar(r,a,.358),j%3?'cream':'trim');
        stone.rotation.y=a;
      }
      line(arc(r,side*start,side*extent,.419),.009,'brass');
    }
    box(.12,.13,.83,...polar(2.7,side*extent,.363),'trim').rotation.y=side*extent;
    const r=3.15;
    line(arc(r,side*.22,side*.736,.62),.015,'brass');
    for(let j=0;j<=7;j++){
      const a=side*(.22+j*.516/7);
      rod(polar(r,a,.415),polar(r,a,.62),.016,'iron');
      ball(.027,...polar(r,a,.64),j%2?'brass':'glow');
    }
  }

  // Broad travertine deck. Its near threshold matches the paving and its far
  // threshold is level with the short path into the brass radar surround.
  const front=3.40,back=1.89,length=front-back;
  const zAt=u=>front-length*u;
  const deck=u=>.333+.142*Math.sin(u*Math.PI);
  for(let j=0;j<17;j++){
    const u=(j+.5)/17;
    const tread=box(1.02,.064,length/17+.002,0,deck(u)-.032,zAt(u),j%4?'cream':'stone');
    tread.rotation.x=Math.atan(.142*Math.PI*Math.cos(Math.PI*u)/length);
  }
  const entry=keep('front-bridge');
  for(const side of [-1,1]){
    const x=side*.505;
    const rail=[];
    for(let j=0;j<=10;j++){
      const u=j/10,z=zAt(u),y=deck(u);
      rail.push([x,y+.228,z]);
      rod([x,y,z],[x,y+.228,z],.014,'iron');
      if(j%2===0){
        box(.071,.11,.072,x,y+.047,z,'iron');
        ball(.03,x,y+.246,z,'brass');
      }
    }
    line(rail,.021,'brass');
    line(rail.map(([x,y,z])=>[x,y-.18,z]),.022,'iron');
    for(const u of [0,1]){
      const endX=side*(u===0?.565:.53),endZ=zAt(u);
      box(.19,.33,.16,endX,.487,endZ,'stone');
      box(.213,.045,.19,endX,.673,endZ,'trim');
      disk(.063,.052,endX,.723,endZ,'brass');
      ball(.069,endX,.808,endZ,'glow');
      disk(.074,.026,endX,.862,endZ,'iron');
      ball(.023,endX,.902,endZ,'brass');
    }
  }
  // Retain a single luminous centre inlay for the arrival pulse.
  const studs=[];
  for(let i=0;i<7;i++){
    const u=(i+1)/8;
    const stud=mesh(new T.CylinderGeometry(.021,.021,.009,12),'glow',entry);
    stud.position.set(0,deck(u)+.004,zAt(u));
    studs.push(stud);
  }
  for(const x of [-.84,.84]){
    const light=new T.PointLight(0xffb252,.56,1.62,1.55);
    light.position.set(x,.95,2.65);entry.add(light);
  }
  return time=>{
    surface.uniforms.clock.value=time;
    studs.forEach((stud,i)=>stud.scale.setScalar(.84+.45*Math.sin(time*2.4-i*.72)));
  };
}
