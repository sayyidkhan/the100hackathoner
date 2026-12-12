// Decorative in-game income, driven by the exhibit clock (never wall time).
export function createRevenue(THREE, racks, team) {
  const root=new THREE.Group();root.name='tycoon-revenue';
  const gold=new THREE.MeshStandardMaterial({color:0xf2bf50,metalness:.65,roughness:.3,emissive:0x9b6011,emissiveIntensity:.16});
  const stamp=new THREE.MeshStandardMaterial({color:0x795017,metalness:.4,roughness:.5});
  const coinGeometry=new THREE.CylinderGeometry(.135,.135,.036,32);
  const rimGeometry=new THREE.TorusGeometry(.109,.009,6,32);
  function label(width,height) {
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    return {context,texture,width,height};
  }
  function panel(l) {
    const c=l.context;c.clearRect(0,0,l.width,l.height);
    c.fillStyle=team==='blue'?'#143e88':team==='red'?'#932f22':'#12342f';c.beginPath();c.roundRect(2,2,l.width-4,l.height-4,20);c.fill();
    c.strokeStyle='#c9a352';c.lineWidth=3;c.stroke();
  }
  // The counter sits on the front edge as a tilted physical sign. Its pixels
  // follow the sign when the visitor turns the miniature, clear of the trays.
  const total=label(640,team?160:238);
  const plate=new THREE.Group();plate.name='game-revenue-counter';
  plate.position.set(0,team?.714:.674,team?4.12:3.14);
  plate.rotation.x=team?-.65:-.52;
  const width=team?4.86:2.34,height=width*total.height/640;
  const backing=new THREE.Mesh(new THREE.BoxGeometry(width+.046,height+.046,.071),stamp);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({
    map:total.texture,toneMapped:false,transparent:true
  }));
  screen.userData.noShadow=true;
  screen.position.z=.04;plate.add(backing,screen);root.add(plate);
  const mount=new THREE.Mesh(new THREE.BoxGeometry(width*.71,.29,.14),stamp);
  mount.position.set(0,team?.15:.399,team?4.22:3.059);root.add(mount);
  const bursts=racks.map(([x,z],i)=>{
    const coin=new THREE.Group();coin.name='income-coin-'+i;root.add(coin);
    const disc=new THREE.Mesh(coinGeometry,gold);disc.rotation.x=Math.PI/2;coin.add(disc);
    for(const side of [-1,1]){
      const rim=new THREE.Mesh(rimGeometry,gold);rim.position.z=side*.022;coin.add(rim);
      // Raised dollar mark: curved S and vertical stroke on each face.
      const points=[[-.038,.046],[.029,.053],[.041,.028],[-.025,.002],[-.036,-.029],[.031,-.052]].map(([a,b])=>new THREE.Vector3(a,b,side*.025));
      const curve=new THREE.CatmullRomCurve3(points);
      const s=new THREE.Mesh(new THREE.TubeGeometry(curve,20,.010,6,false),stamp);coin.add(s);
      const bar=new THREE.Mesh(new THREE.BoxGeometry(.010,.143,.009),stamp);bar.position.z=side*.03;coin.add(bar);
    }
    if(team)return {coin,x,z};
    const pop=label(384,112);
    pop.sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:pop.texture,transparent:true,depthWrite:false,toneMapped:false}));
    pop.sprite.scale.set(1.04,.30,1);root.add(pop.sprite);pop.sprite.name='income-amount-'+i;
    panel(pop);pop.context.fillStyle='#ffe19a';pop.context.font='bold 72px system-ui, sans-serif';pop.context.textAlign='center';pop.context.textBaseline='middle';pop.context.fillText('+$20/s',192,59);pop.texture.needsUpdate=true;
    return {coin,pop,x,z};
  });
  let lastTick=-1;
  const formatter=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2});
  root.userData.animate=(elapsed,scoreClock=elapsed)=>{
    const t=Math.max(0,elapsed);
    // Source economy: six server racks at $20/s each. Tenths keep uploads bounded.
    // Rival campuses have different earnings but refresh their signs together.
    const cents=Math.floor(t*12000),tick=Math.floor(scoreClock*10);
    root.userData.earnedCents=cents;
    if(tick!==lastTick) {
      lastTick=tick;panel(total);const c=total.context;
      c.textAlign='center';c.textBaseline='middle';
      const amount=formatter.format(cents/100);
      if(team){
        c.font='bold 45px system-ui, sans-serif';c.fillStyle='#fff2cd';
        c.fillText(team==='blue'?'COBALT':'VERMILION',320,40);
        c.font='bold 76px system-ui, sans-serif';c.fillStyle='#ffffff';
        c.fillText(amount,320,107,600);
      }else{
        c.fillStyle='#cce5d9';c.font='bold 34px system-ui, sans-serif';c.fillText('GAME REVENUE',320,40);
        c.fillStyle='#ffe19a';c.font='bold 84px system-ui, sans-serif';c.fillText(amount,320,116,584);
        c.font='600 35px system-ui, sans-serif';c.fillStyle='#cce5d9';c.fillText('6 racks  ·  $120.00 / sec',320,196);
      }
      total.texture.needsUpdate=true;
    }
    bursts.forEach(({coin,pop,x,z},i)=>{
      const age=(t+i*.6)%3.6,life=1.45,active=age<life,p=Math.min(age/life,1);
      const appear=Math.min(1,age/.12),fade=1-THREE.MathUtils.smoothstep(age,1.05,life);
      coin.visible=active;
      coin.position.set(x+Math.sin(p*Math.PI)*.12,2.02+p*.82,z);
      coin.rotation.set(.12,age*5,Math.sin(age*3)*.12);coin.scale.setScalar(Math.max(0,appear*fade));
      if(!pop)return;
      pop.sprite.visible=active;
      pop.sprite.position.set(x,2.43+p*.80,z+.03);
      pop.sprite.material.opacity=Math.max(0,appear*fade);
    });
  };
  root.userData.setTheme=theme=>{gold.emissiveIntensity=theme==='dark'?.35:.16;};
  root.userData.animate(0);
  return root;
}
