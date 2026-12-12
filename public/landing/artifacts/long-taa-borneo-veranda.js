// Little folded-paper residents and woven details at the scale of the railings.
export function furnishVeranda(T, kit) {
  const {root,mat,paper,box,rod,mesh,disk,group,surface,moving}=kit;
  Object.assign(mat,{
    rattan:paper(0xe7a958),terracotta:paper(0xbc492b),indigo:paper(0x25466a),
    linen:paper(0xffe6b8),skin:paper(0xb96c40),teal:paper(0x15796d),
    lantern:new T.MeshStandardMaterial({color:0xffc37c,emissive:0xff9c36,emissiveIntensity:.68}),
  });
  const deck=1.938;
  const fixturePositions=[];
  for(let i=0;i<7;i++){
    const x=-2.57+i*.79;
    // Slim cane frames keep the lamps distinct from the light inside.
    const fixture=group(x,2.76,.09);
    rod([0,.083,0],[0,.37,0],.006,'ink',fixture);
    disk(.058,.128,0,0,0,'lantern',fixture);
    for(const y of [-.068,0,.068])disk(.062,.009,0,y,0,'shadow',fixture);
    fixturePositions.push([x,2.76,.09]);
    if(i%2===1){
      for(const dx of [-.08,.08]){
        disk(.033,.009,x+dx,2.267,-.305,'linen');
        disk(.023,.044,x+dx,2.292,-.305,'teal');
      }
    }
  }
  // Geometric woven runners hang across two short lengths of railing.
  for(const [x,cloth] of [[-2.54,'terracotta'],[1.31,'teal']]){
    box(.49,.355,.018,x,2.18,.225,cloth);
    rod([x-.245,2.35,.204],[x+.245,2.35,.204],.024,cloth);
    for(const y of [2.035,2.059,2.275,2.299])box(.49,.009,.004,x,y,.237,'linen');
    for(const dx of [-.15,0,.15]){
      box(.082,.082,.008,x+dx,2.17,.238,'rattan').rotation.z=Math.PI/4;
      box(.049,.049,.008,x+dx,2.17,.244,'indigo').rotation.z=Math.PI/4;
    }
    for(let i=0;i<15;i++)box(.009,.04,.01,x-.228+.0325*i,1.99,.224,'linen');
  }
  // Pots and fresh cut leaves, with breathing room between the doorways.
  for(const x of [-2.88,-.57,.99,2.29]){
    const pot=group(x,deck,.05);
    const basin=mesh(new T.CylinderGeometry(.091,.055,.137,10),'terracotta',pot);
    basin.position.y=.069;disk(.096,.019,0,.132,0,'rattan',pot);
    for(let i=0;i<8;i++){
      const a=i*2.4,h=.15+i%3*.046;
      surface(2,4,(u,t)=>{
        const r=.15*t,w=(u-.5)*.075*Math.sin(t*Math.PI);
        return [Math.cos(a)*r-Math.sin(a)*w,.13+h*Math.sin(t*2)-Math.abs(w)*.7,Math.sin(a)*r+Math.cos(a)*w];
      },i%2?'leaf':'sage',pot);
    }
  }
  const head=(x,y,z,r,material,parent)=>{
    const o=mesh(new T.IcosahedronGeometry(r,1),material,parent);
    o.position.set(x,y,z);return o;
  };
  function resident(x,y,z,yaw,shirt,hat=false){
    const g=group(x,y,z);g.rotation.y=yaw;
    for(const side of [-1,1]){
      const dx=side*.057,step=side*.038;
      rod([dx,.044,step],[dx,.36,0],.044,'indigo',g);
      box(.082,.045,.14,dx,.025,.02+step,'hair',g);
    }
    const tunic=mesh(new T.CylinderGeometry(.11,.126,.296,8),shirt,g);
    tunic.position.y=.45;tunic.scale.z=.68;
    disk(.113,.027,0,.574,0,'linen',g).scale.z=.69;
    head(0,.683,0,.098,'skin',g).scale.y=1.13;
    head(0,.719,-.018,.104,'hair',g).scale.y=.87;
    for(const side of [-1,1])head(side*.036,.696,.087,.01,'hair',g);
    if(hat){
      const crown=mesh(new T.ConeGeometry(.175,.092,16),'rattan',g);
      crown.position.y=.81;
      disk(.146,.013,0,.764,0,'timber',g);
    }
    return g;
  }
  // Host at the veranda welcomes a visitor arriving along the boardwalk.
  const host=resident(.27,deck,.018,.61,'terracotta');
  rod([-.087,.552,0],[-.144,.408,.03],.036,'terracotta',host);
  rod([-.144,.408,.03],[-.12,.39,.141],.031,'skin',host);
  rod([.085,.56,0],[.19,.55,.068],.04,'terracotta',host);
  host.updateMatrix();
  const elbow=new T.Vector3(.19,.55,.068).applyMatrix4(host.matrix);
  const arm=moving(group(elbow.x,elbow.y,elbow.z),'veranda-greeting');
  rod([0,0,0],[.051,.16,.019],.03,'skin',arm);
  head(.054,.188,.02,.039,'skin',arm).scale.y=1.45;
  const guest=resident(4.36,.94,-.41,-1.15,'teal',true);
  for(const sign of [-1,1]){
    rod([sign*.085,.56,0],[sign*.136,.432,sign*.032],.036,'teal',guest);
    rod([sign*.136,.432,sign*.032],[sign*.14,.32,.059+sign*.028],.028,'skin',guest);
  }
  box(.17,.225,.094,0,.465,-.108,'terracotta',guest);
  box(.18,.06,.105,0,.53,-.11,'rattan',guest);
  const reader=resident(-1.43,deck,-.08,.27,'linen');
  for(const side of [-1,1]){
    rod([side*.09,.55,0],[side*.14,.425,.042],.038,'linen',reader);
    rod([side*.14,.425,.042],[side*.105,.49,.157],.028,'skin',reader);
    const book=box(.116,.014,.159,side*.057,.501,.158,'rattan',reader);
    book.rotation.set(-.7,0,side*.14);
  }
  for(const x of [3.64,4.98]){
    rod([x,1.29,-.135],[x,1.49,-.135],.018,'shadow');
    disk(.046,.104,x,1.505,-.135,'lantern');
    disk(.062,.021,x,1.566,-.135,'timber');
    fixturePositions.push([x,1.505,-.135]);
  }
  // Preserve the actual lights separately from the static geometry batches.
  const lamps=[];
  for(const i of [0,2,4,6,7]){
    const [x,y,z]=fixturePositions[i];
    const lamp=moving(new T.PointLight(0xffa24a,0,i===7?1.75:2.35,2),'longhouse-lamp-'+i);
    lamp.position.set(x,y-.12,z-.055);root.add(lamp);lamps.push(lamp);
  }
  // A single shared falloff keeps the light soft and centered on each
  // lantern from every viewing angle. The light is blocked by solid walls.
  const n=48,pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const r=Math.hypot(x+.5-n/2,y+.5-n/2)/(n/2);
    pixels.set([255,138,27,Math.round(205*Math.max(0,1-r)**3)],(y*n+x)*4);
  }
  const glowMap=new T.DataTexture(pixels,n,n);
  glowMap.colorSpace=T.SRGBColorSpace;
  glowMap.magFilter=glowMap.minFilter=T.LinearFilter;
  glowMap.needsUpdate=true;
  const haloMaterial=new T.SpriteMaterial({map:glowMap,depthWrite:false,transparent:true,
    toneMapped:false,blending:T.AdditiveBlending});
  // Attach billboards after batching so they have no influence on camera fit.
  function mountGlows(){
    for(const [x,y,z] of fixturePositions){
      const sprite=new T.Sprite(haloMaterial);
      sprite.position.set(x,y,z+.075);
      sprite.scale.setScalar(.91);
      root.add(sprite);
    }
  }
  function setTheme(dark){
    haloMaterial.opacity=dark?.88:.24;
    mat.lantern.emissiveIntensity=dark?3.5:.86;
    lamps.forEach((lamp,i)=>{lamp.intensity=(i===4?.82:1.28)*(dark?1:.26);});
  }
  function animate(cycle){
    const greeting=Math.pow(.5+.5*Math.cos(cycle*2),4);
    arm.rotation.z=-.46+.54*greeting*Math.sin(cycle*12);
  }
  return {setTheme,animate,mountGlows};
}
