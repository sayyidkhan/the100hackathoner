// The street stays the same across the three builds. Movable parts have their
// own groups so the studio can batch everything else by material.
export function buildCounter({group, box, disk, ball, tube, ring}, cafe) {
  const kiosk = group(.65, 0, 1.51, cafe);
  kiosk.name = 'coffee-counter';
  box(.88,.58,.38,.035,0,.29,0,'jade',kiosk);
  for (let i=-5;i<=5;i++) box(.038,.47,.03,.01,i*.073,.305,.19,'wood',kiosk);
  box(.93,.04,.41,.014,0,.55,0,'gold',kiosk);
  box(.98,.07,.45,.025,0,.61,0,'cream',kiosk);

  const owner = group(0,0,-.31,kiosk);
  owner.name = 'shop-owner';
  ball(.19,0,.66,0,'cream',owner).scale.set(1,1.4,.74);
  ball(.16,0,.63,.05,'jade',owner).scale.set(1,1.5,.75);
  ball(.144,0,1,0,'skin',owner).scale.y = 1.12;
  ball(.15,0,1.08,-.025,'hair',owner).scale.y = .72;
  ball(.082,.015,1.17,-.09,'hair',owner);
  for (const side of [-1,1]) {
    ball(.014,side*.053,1.01,.134,'hair',owner);
    ring(.046,.008,side*.055,1.01,.14,'wood',owner);
    box(.032,.19,.022,.01,side*.094,.785,.117,'jade',owner).rotation.z = side*.15;
  }
  box(.024,.012,.018,.005,0,1.01,.148,'wood',owner);
  tube([[-.036,.955,.136],[0,.944,.14],[.036,.955,.136]],.007,'hair',owner);
  tube([[-.15,.75,0],[-.215,.69,.12],[-.19,.7,.24]],.051,'cream',owner);
  ball(.054,-.19,.7,.25,'skin',owner);
  const arm = group(.14,.76,0,owner);
  tube([[0,0,0],[.08,-.035,.13],[.04,0,.29]],.053,'cream',arm);
  ball(.054,.04,0,.318,'skin',arm);
  const cup = group(.14,.648,-.02,kiosk);
  cup.name = 'counter-order';
  disk(.069,.168,0,.084,0,'cream',cup,.09);
  disk(.083,.061,0,.089,0,'terra',cup,.089);
  disk(.101,.027,0,.18,0,'jade',cup);
  disk(.081,.018,0,.197,0,'jade',cup);
  box(.21,.14,.16,.02,-.28,.715,.07,'jade',kiosk);
  box(.18,.092,.02,.009,-.28,.72,.151,'glow',kiosk);
  const receipt = group(-.28,.77,.06,kiosk);
  box(.125,.14,.017,.006,0,.07,0,'cream',receipt);
  for (let i=0;i<3;i++) box(.08,.009,.008,.003,0,.05+i*.028,.01,'wood',receipt);

  // The barista slides the order forward, then the till prints the receipt.
  const ease = t => { const u=Math.max(0,Math.min(1,t)); return u*u*(3-2*u); };
  return seconds => {
    const slide = ease(seconds/.78) - ease((seconds-7.8)/1.2);
    cup.position.z = -.02 + slide*.139;
    arm.rotation.x = -.22*slide;
    arm.rotation.y = -.16*slide;
    arm.position.z = .13*slide;
    receipt.scale.y = .05 + .95*(ease((seconds-.55)/.42) - ease((seconds-7.6)/.8));
  };
}

export function buildFrontage({box, disk, ball, tube, arch, ring}, cafe) {
  // Raised crest and an enamel coffee cup above the scalloped valance.
  arch(1.06,.67,.10,0,2.22,.78,'gold',cafe);
  arch(.97,.60,.06,0,2.24,.895,'jade',cafe);
  disk(.119,.16,0,2.5,1,'cream',cafe,.165);
  disk(.204,.029,0,2.41,1,'gold',cafe);
  ring(.061,.017,.157,2.51,1.02,'cream',cafe);
  for(const x of [-.047,.047]) tube([[x,2.62,1],[x+.018,2.68,1],[x-.01,2.74,1]],.011,'lamp',cafe);
  for(let i=0;i<11;i++){
    const x=(i-5)*.25, stripe=i%2?'cream':'terra';
    box(.25,.065,.94,.018,x,1.96,1.04,stripe,cafe).rotation.x=.38;
    box(.25,.125,.07,.012,x,1.735,1.47,stripe,cafe);
    disk(.125,.07,x,1.68,1.47,stripe,cafe).rotation.x=Math.PI/2;
  }
  for (const x of [-1.11,1.11]) {
    tube([[x,1.5,.88],[x,1.55,1.08],[x,1.38,1.1]],.019,'gold',cafe);
    disk(.11,.076,x,1.38,1.1,'gold',cafe,.05);
    ball(.09,x,1.27,1.1,'lamp',cafe);
    ball(.032,x,1.17,1.1,'gold',cafe);
  }
  for(const x of [-.84,0,.84]){
    arch(.68,1.68,.05,x,.07,.757,'gold',cafe);
    arch(.60,1.59,.025,x,.11,.818,'jade',cafe);
    arch(.49,1.25,.012,x,.4,.852,'amber',cafe);
    box(.022,1.21,.025,.009,x,1,.88,'wood',cafe);
    for(const y of [.77,1.25]) box(.51,.029,.026,.01,x,y,.88,'wood',cafe);
    box(.49,.019,.03,.009,x,.23,.87,'gold',cafe);
    // Bottles and tins on the shelf inside the glass.
    for (let i=0;i<4;i++){
      const h=[.16,.12,.21,.14][i];
      disk(.035,h,x-.177+i*.116,.785+h/2,.89,i%2?'terra':'wood',cafe);
      disk(.023,.034,x-.177+i*.116,.797+h,.89,'gold',cafe);
    }
    if(x===0)ball(.034,x+.205,.72,.917,'gold',cafe);
  }
}
