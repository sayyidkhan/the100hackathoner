// Hand-local coordinates, from the heel of the hand to each fingertip.
// Each grip has an opposing thumb and a different arch across the knuckles.
const lengths = [1,1.06,.94,.77];
const widths = [.021,.021,.0195,.017];
const fingers = fn => lengths.map((length,i)=>fn(i,length));

// Fingers follow the narrowing shoulder of the PET bottle. At release the
// index leads the fan, then the hand settles into a loose curl.
const bottle = [
  ...fingers((i,l)=>{
    const y=.056-i*.037;
    const z=[.105,.121,.118,.111][i];
    return [[.012,y,.019],[.049,y+.003,z*.65],[.089*l,y,z*.92],[.136*l,y-.009,z]];
  }),
  [[-.02,.004,-.023],[.022,.04,-.066],[.066,.064,-.104],[.108,.068,-.122]]
];
const release = [
  ...fingers((i,l)=>{
    const y=.055-i*.036;
    return [[.012,y,.016],[.06,y*1.16,.03],[.109*l,y*1.39,.038],[.161*l,y*1.63-.008,.03]];
  }),
  [[-.023,.002,-.018],[.002,.05,-.046],[.018,.095,-.06],[.048,.13,-.057]]
];
const relaxed = [
  ...fingers((i,l)=>{
    const y=.054-i*.034;
    return [[.009,y,.011],[.055*l,y-.004,.044],[.098*l,y-.019,.025],[.115*l,y-.037,-.022]];
  }),
  [[-.029,.015,-.014],[.002,.057,-.019],[.036,.077,.004],[.074,.07,.033]]
];

const resting = [
  ...fingers((i,l)=>{
    const z=.056-i*.036;
    return [[.008,.006,z*.77],[.052*l,.012,z],[.089*l,-.012,z],[.106*l,-.045,z*.95]];
  }),
  [[-.022,.007,.02],[.005,.009,.058],[.041,-.01,.086],[.071,-.036,.082]]
];
const toast = [
  ...fingers((i,l)=>{
    const z=.06-i*.037;
    return [[.002,-.022,z*.69],[.032,-.072,z],[.085*l,-.082,z],[.142*l,-.079,z*.92]];
  }),
  [[-.033,.014,.047],[.004,.059,.046],[.058,.095,.027],[.107,.082,.004]]
];
// Pinch the crust from the side until the bottom clears the saucer.
const pickup = [
  ...fingers((i,l)=>{
    const z=.056-i*.037;
    return [[-.018,.001,z*.67],[.005,-.009,z*.87],[.022,-.016,z],[.04*l,-.018,z]];
  }),
  [[-.027,.006,.045],[.012,.021,.047],[.051,.028,.029],[.096,.023,.01]]
];

// Leave room for the opposite corner to meet the mouth. The watch hand
// comes in with an open C, then cups the near edge with two fingers below.
const openGrip = [
  ...fingers((i,l)=>{
    const z=.056-i*.036;
    return [[0,-.01,z*.65],[.03,-.056,z],[.064*l,-.096,z],[.105*l,-.098,z]];
  }),
  [[-.027,.015,-.018],[.002,.061,-.039],[.045,.101,-.045],[.083,.109,-.025]]
];
const steady = [
  ...fingers((i,l)=>{
    const z=.046-i*.034;
    const tuck=Math.max(0,i-1);
    return [[0,-.014,z*.67],[.03,-.071,z],[.081*l,-.084,z],[.135*l-.011*tuck,-.079-.005*tuck,z+.006]];
  }),
  [[-.028,.011,-.021],[.005,.057,-.046],[.052,.094,-.048],[.097,.082,-.032]]
];

// Both palms sit just outside the phone. Curl fingertips onto its back,
// leaving the lens clear, with the little finger underneath the bottom edge.
function phone(side) {
  return [
    ...fingers((i,l)=>{
      const y=.055-i*.039;
      if(i===3) return [[-.01*side,y,.012],[.019*side,-.08,.037],
        [.054*side,-.085,.029],[.079*side,-.086,.005]];
      const dy=[.007,0,-.005][i];
      return [[-.013*side,y,.017],[.022*side,y,.054],[.064*l*side,y+dy,.065],
        [.106*l*side,y+dy-.003,.058]];
    }),
    [[-.012,.002,-.019],[.011*side,.031,-.051],[.052*side,.039,-.067],[.092*side,.03,-.06]]
  ];
}
const fist = [
  ...fingers((i,l)=>{
    const y=.055-i*.037;
    return [[.008,y,.014],[-.05*l,y,.047],[-.084*l,y-.003,.016],[-.061*l,y-.01,-.026]];
  }),
  [[.037,.006,.012],[.02,.054,.054],[-.021,.056,.077],[-.057,.024,.066]]
];

const steps=12, sides=10, rings=steps+5;
const poses={
  Throwing:[bottle,release,relaxed,openGrip,steady], Receiving:[resting,pickup,toast],
  Filming:[phone(1)], Cheering:[phone(-1),fist],
};

// A single indexed surface per hand. Blend the joint paths first, then sweep
// the rounded sections so curled fingers retain their thickness as they open.
export function makeDigits(T, palm, pose, material, tip) {
  const paths=poses[pose].map(grip=>grip.map(points=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return curve.getSpacedPoints(steps);
  }));
  const geometry=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(5*rings*sides*3),3);
  const normal=new T.BufferAttribute(new Float32Array(position.array.length),3);
  geometry.setAttribute('position',position.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('normal',normal.setUsage(T.DynamicDrawUsage));
  const indices=[];
  for(let i=0;i<5;i++) for(let row=0;row<rings-1;row++) for(let j=0;j<sides;j++) {
    const base=(i*rings+row)*sides;
    const a=base+j, b=base+(j+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  geometry.setIndex(indices);
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),.24);
  const mesh=new T.Mesh(geometry,material);
  mesh.name=pose+' fingers';
  palm.add(mesh);
  const nailFrame=new T.Matrix4();
  const centers=paths[0][0].map(()=>new T.Vector3());
  const tangent=new T.Vector3(), lateral=new T.Vector3(), axis=new T.Vector3();
  const circle=Array.from({length:sides},(_,i)=>{
    const a=2*Math.PI*i/sides;
    return [Math.cos(a),Math.sin(a)];
  });
  let lastBlend,lastCurl,lastReach,lastHold,lastPressure,lastPinch;
  return (blend,curl,meal)=>{
    const reach=pose==='Throwing' ? meal.reach : 0;
    const hold=pose==='Throwing' ? meal.hold : 0;
    const pinch=pose==='Receiving' ? meal.pinch : curl;
    const pressure=pose==='Receiving' || pose==='Throwing' ? meal.pressure : 0;
    if(blend===lastBlend && curl===lastCurl && reach===lastReach && hold===lastHold &&
      pressure===lastPressure && pinch===lastPinch) return;
    lastBlend=blend;lastCurl=curl;lastReach=reach;lastHold=hold;lastPressure=pressure;lastPinch=pinch;
    for(let i=0;i<5;i++) {
      for(let j=0;j<=steps;j++) {
        centers[j].copy(paths[0][i][j]);
        if(paths[1]) centers[j].lerp(paths[1][i][j],blend);
        if(paths[2]) centers[j].lerp(paths[2][i][j],i===4 ? pinch : curl);
        if(reach) centers[j].lerp(paths[3][i][j],reach);
        if(hold) centers[j].lerp(paths[4][i][j],hold);
        if(pressure) centers[j].y+=(i===4 ? -.012 : .011)*pressure*j/steps;
        // Sweep around the lower crust instead of taking a straight path through it.
        if(pose==='Receiving' && i<4) {
          const arc=4*curl*(1-curl)*j/steps;
          centers[j].x-=.047*arc;
          centers[j].y-=.035*arc;
        }
      }
      if(i===4) {
        tip.position.copy(centers[steps]);
        // Follow the last thumb joint and roll the nail away from the grip.
        tangent.subVectors(tip.position,centers[steps-2]).normalize();
        lateral.set(0,.36+.64*(pose==='Receiving' ? blend : reach),pose==='Receiving' ? .66 : -.66);
        axis.crossVectors(tangent,lateral).normalize();
        lateral.crossVectors(axis,tangent);
        tip.quaternion.setFromRotationMatrix(nailFrame.makeBasis(tangent,lateral,axis));
      }
      for(let row=0;row<rings;row++) {
        const j=Math.max(0,Math.min(steps,row-2));
        const center=centers[j];
        tangent.subVectors(centers[Math.min(steps,j+1)],centers[Math.max(0,j-1)]).normalize();
        if(!row) lateral.set(0,Math.abs(tangent.y)<.9 ? 1 : 0,Math.abs(tangent.y)<.9 ? 0 : 1);
        axis.crossVectors(tangent,lateral).normalize();
        lateral.crossVectors(axis,tangent).normalize();
        const t=j/steps;
        // The thick pad at the root of the thumb flows into the palm.
        const radius=i===4 ? .023+.023*(1-t)**2+.003*Math.exp(-((t-.68)**2)/.009)
          : widths[i]*(1.13-.28*t+.055*Math.cos(4*Math.PI*t));
        const cap=(row-2-j)*Math.PI/4;
        const edge=Math.cos(cap),end=Math.sin(cap);
        for(let k=0;k<sides;k++) {
          const [x,y]=circle[k];
          const nx=edge*(x*lateral.x+y*axis.x)+end*tangent.x;
          const ny=edge*(x*lateral.y+y*axis.y)+end*tangent.y;
          const nz=edge*(x*lateral.z+y*axis.z)+end*tangent.z;
          const n=(i*rings+row)*sides+k;
          normal.setXYZ(n,nx,ny,nz);
          position.setXYZ(n,center.x+radius*nx,center.y+radius*ny,center.z+radius*nz);
        }
      }
    }
    position.needsUpdate=true;normal.needsUpdate=true;
  };
}
