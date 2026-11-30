// OPC Relate: a spatial product walkthrough, with fictional sample content.
export function createArtifact(T) {
  const root=new T.Group();root.name='opc-relate-spatial-workspace';
  const indigo=0x7367ff;
  const playbackRate=1.5;
  const frame=new T.MeshPhysicalMaterial({color:0xd5d7ff,metalness:.28,roughness:.12,clearcoat:1,clearcoatRoughness:.1,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide});
  const nodeMaterial=new T.MeshPhysicalMaterial({color:0xe3e4ff,metalness:.12,roughness:.22,clearcoat:1});
  const selectedMaterial=new T.MeshPhysicalMaterial({color:0xa298ff,metalness:.13,roughness:.2,emissive:indigo,emissiveIntensity:.09,clearcoat:1});
  const lineMaterial=new T.MeshBasicMaterial({color:0xa9a3e8,transparent:true,opacity:.40});
  const flowMaterial=new T.MeshBasicMaterial({color:indigo,transparent:true,opacity:.88});
  const signalMaterial=new T.MeshBasicMaterial({color:0xaca4ff});
  const draftCopy=['Hi Riley,','Thanks for reaching out.','What would a successful','pilot look like for you?'];
  const draftLength=draftCopy.join('').length;
  const enquiryCopy='Can we discuss a pilot?';
  let theme='light';
  const palettes={light:{surface:'#f9faff',bottom:'#eff0fc',ink:'#1d2441',muted:'#737b96',border:'#dfe2f0',soft:'#eeedff',accent:'#6457ec',mint:'#dbf6ec',mintInk:'#168467',inner:'#ffffff',track:'#e4e5f3'},dark:{surface:'#252b40',bottom:'#1b2034',ink:'#f2f4ff',muted:'#a0abc7',border:'#424b67',soft:'#353455',accent:'#a79aff',mint:'#234c46',mintInk:'#9ce8cf',inner:'#30374f',track:'#3b4260'}};
  const group=(x=0,y=0,z=0,p=root)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
  function rounded(w,h,r){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;}
  function drawRound(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}}
  const surfaces=[];
  function canvasSurface(w,h,draw,p,x=0,y=0,z=.08){
    let canvas,ctx,map;
    if(typeof document!=='undefined'){
      canvas=document.createElement('canvas');canvas.width=Math.round(w*240);canvas.height=Math.round(h*240);ctx=canvas.getContext('2d');
      map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    }
    const material=new T.MeshBasicMaterial({map:map??null,color:map?0xffffff:0xe4e6fb,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);mesh.position.set(x,y,z);p.add(mesh);
    const surface={mesh,redraw(state={}){if(!ctx)return;ctx.clearRect(0,0,canvas.width,canvas.height);draw(ctx,canvas.width,canvas.height,palettes[theme],state);map.needsUpdate=true;}};
    surfaces.push(surface);surface.redraw();return surface;
  }
  const text=(ctx,s,x,y,size=24,color='#1d2441',weight=400)=>{ctx.fillStyle=color;ctx.font=`${weight} ${size*1.12}px Arial, sans-serif`;ctx.textBaseline='middle';ctx.fillText(s,x,y);};
  function base(ctx,w,h,p){const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,p.surface);gradient.addColorStop(1,p.bottom);drawRound(ctx,2,2,w-4,h-4,34,gradient,p.border);}
  function pill(ctx,s,x,y,w,p,accent=false){drawRound(ctx,x,y,w,38,19,accent?p.soft:p.mint);text(ctx,s,x+15,y+20,18,accent?p.accent:p.mintInk,500);}
  function panel(w,h,x,y,z,yaw,name,draw){
    const g=group(x,y,z);g.rotation.y=yaw;g.name=name;
    const geo=new T.ExtrudeGeometry(rounded(w+.04,h+.04,.18),{depth:.10,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:4,curveSegments:16});
    const shell=new T.Mesh(geo,frame.clone());shell.position.z=-.06;shell.castShadow=true;shell.receiveShadow=true;g.add(shell);
    const surface=canvasSurface(w,h,draw,g,0,0,.075);
    return {g,shell,surface,home:g.position.clone(),yaw};
  }
  const mapPanel=panel(6.6,4.4,-.15,2.7,-.50,-.045,'relationship-workspace',(ctx,w,h,p)=>{
    base(ctx,w,h,p);
    drawRound(ctx,56,44,40,35,10,null,p.accent);text(ctx,'OPC Relate',114,65,34,p.ink,600);
    text(ctx,'Workspace',w-290,65,22,p.muted);drawRound(ctx,w-135,43,80,40,20,p.soft);text(ctx,'RT',w-111,64,22,p.accent,600);
    ctx.strokeStyle=p.border;ctx.beginPath();ctx.moveTo(0,117);ctx.lineTo(w,117);ctx.stroke();
    text(ctx,'Relationship map',64,184,54,p.ink,600);text(ctx,'People, conversations and the next step.',64,246,24,p.muted);
    ctx.fillStyle=p.border;for(let x=52;x<w-30;x+=43)for(let y=304;y<h-95;y+=43){ctx.beginPath();ctx.arc(x,y,1,0,Math.PI*2);ctx.fill();}
    text(ctx,'5 relationships',60,h-51,21,p.muted);text(ctx,'Context stays connected',w-348,h-51,21,p.muted);
  });
  const enquiry=panel(2.50,2.43,-3.35,1.93,.80,.12,'incoming-enquiry',(ctx,w,h,p,state)=>{
    base(ctx,w,h,p);text(ctx,'New enquiry',42,62,34,p.ink,600);text(ctx,'···',w-65,60,30,p.muted);
    drawRound(ctx,35,116,w-70,118,22,p.inner,p.border);drawRound(ctx,55,142,64,64,32,p.soft);text(ctx,'RT',68,176,26,p.accent,600);text(ctx,'Riley Tan',139,174,30,p.ink,600);
    drawRound(ctx,35,263,w-70,113,22,p.soft);text(ctx,enquiryCopy.slice(0,state.enquiryChars??enquiryCopy.length),58,320,26,p.ink);
    pill(ctx,state.saved===false?'Enquiry received':'✓  Context saved',39,425,244,p);
    text(ctx,'Via your website',42,h-46,20,p.muted);
  });
  const draft=panel(2.82,3.60,3.42,2.43,1.0,-.12,'follow-up-preview',(ctx,w,h,p,state)=>{
    base(ctx,w,h,p);text(ctx,'Follow-up draft',41,65,35,p.ink,600);pill(ctx,'✦  QwenWork',41,112,180,p,true);
    drawRound(ctx,33,190,w-66,460,24,p.inner,p.border);
    let remaining=state.characters??draftLength;
    draftCopy.forEach((s,i)=>{const y=[245,338,431,477][i],count=Math.max(0,Math.min(s.length,remaining));remaining-=s.length;if(count){text(ctx,s.slice(0,count),61,y,28,p.ink);if(count<s.length){ctx.fillStyle=p.accent;ctx.fillRect(63+ctx.measureText(s.slice(0,count)).width,y-16,2,32);}}else drawRound(ctx,61,y-9,i===0?110:i===3?310:410,15,7,p.track);});
    const ready=(state.characters??draftLength)>=draftLength;
    if(ready)pill(ctx,'✓  Ready for review',56,572,245,p);
    else if(state.generating){text(ctx,'Preparing your draft…',60,576,21,p.accent);drawRound(ctx,60,610,w-120,4,2,p.track);drawRound(ctx,60,610,Math.max(4,(w-120)*(state.characters??0)/draftLength),4,2,p.accent);}
    drawRound(ctx,36,706,365,65,18,ready?'#6b5cf4':p.soft);text(ctx,ready?'Review draft  →':state.generating?'Preparing draft…':'Awaiting context',63,740,25,ready?'#ffffff':p.accent,500);text(ctx,'Not sent',w-165,740,23,p.muted);
    text(ctx,'You decide what happens next.',41,h-46,20,p.muted);
  });
  // Real three-dimensional map nodes and curves sit just above the main interface.
  const graph=group(-.15,2.49,-.28);graph.name='relationship-graph';
  const nodes=[{id:'RT',x:-.26,y:0,r:.34,selected:true},{id:'JS',x:-1.58,y:.90,r:.22},{id:'ML',x:1.26,y:.93,r:.22},{id:'CH',x:-1.35,y:-.95,r:.22},{id:'KP',x:1.22,y:-.98,r:.22}];
  const nodeObjects=[];
  for(const n of nodes){
    const g=group(n.x,n.y,0,graph);g.name=`profile-${n.id}`;
    const disc=new T.Mesh(new T.CylinderGeometry(n.r,n.r,.08,64),n.selected?selectedMaterial:nodeMaterial);disc.rotation.x=Math.PI/2;disc.castShadow=true;g.add(disc);
    canvasSurface(n.r*1.7,n.r*1.7,(ctx,w,h,p)=>{ctx.textAlign='center';text(ctx,n.id,w/2,h/2,h*.43,n.selected?p.accent:p.muted,600);ctx.textAlign='left';},g,0,0,.052);
    nodeObjects.push(g);
  }
  const ring=new T.Mesh(new T.TorusGeometry(.37,.013,8,80),flowMaterial);ring.position.set(nodes[0].x,0,.05);graph.add(ring);
  const ringPulse=new T.Mesh(new T.TorusGeometry(.37,.008,8,80),new T.MeshBasicMaterial({color:indigo,transparent:true,opacity:.28,depthWrite:false}));ringPulse.position.copy(ring.position);graph.add(ringPulse);
  canvasSurface(1.80,.72,(ctx,w,h,p)=>{text(ctx,'Riley Tan',6,45,36,p.ink,600);drawRound(ctx,3,89,237,53,26,p.soft);text(ctx,'New enquiry',22,117,25,p.accent,500);},graph,.95,-.04,.055);
  const curves=[],signals=[];
  function connection(points,active=false){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    const geometry=new T.TubeGeometry(curve,72,active?.011:.007,6,false);
    const tube=new T.Mesh(geometry,lineMaterial);root.add(tube);
    const trace=new T.Mesh(geometry.clone(),flowMaterial.clone());trace.name=`connection-trace-${curves.length}`;root.add(trace);
    const signal=new T.Mesh(new T.SphereGeometry(active?.055:.040,14,10),signalMaterial);signal.name=`connection-signal-${curves.length}`;root.add(signal);curves.push({curve,active,trace});signals.push(signal);return curve;
  }
  const hub=[-.41,2.49,-.34];
  for(const n of nodes.slice(1))connection([hub,[hub[0]+(n.x+.26)*.5,2.49+n.y*.18,-.24],[n.x-.15,n.y+2.49,-.24]]);
  connection([[-2.12,1.95,.91],[-1.48,2.02,.61],[-.94,2.40,.02],[-.78,2.49,-.21]],true);
  connection([[-.04,2.49,-.21],[.82,2.10,.11],[1.48,2.15,.72],[2.0,2.37,1.11]],true);
  const ports=[];for(const pos of [[-2.12,1.95,.91],[2.0,2.37,1.11]]){const o=new T.Mesh(new T.TorusGeometry(.045,.009,8,32),flowMaterial);o.position.set(...pos);root.add(o);ports.push(o);}
  // Soft contact shadows support the floating panes without adding a display base.
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');const g=ctx.createRadialGradient(128,64,4,128,64,115);g.addColorStop(0,'rgba(40,38,88,.24)');g.addColorStop(1,'rgba(40,38,88,0)');ctx.fillStyle=g;ctx.fillRect(0,0,256,128);const tex=new T.CanvasTexture(c);
    for(const [x,z,w,d]of [[-.15,-.4,7,1.7],[-3.35,.8,2.9,1.1],[3.42,1,3.2,1.2]]){const shadow=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.01,z);root.add(shadow);}
  }
  const panels=[mapPanel,enquiry,draft];
  const stories=[
    ['An enquiry, with context','Riley’s exact request arrives from the website and stays attached to the relationship.','flowing'],
    ['See the relationship around it','A selected person brings their conversations and connections into focus.','thinking'],
    ['Prepare a considered follow-up','The owner hands a saved context packet to QwenWork. A review and draft return to the workspace.','thinking'],
    ['Ready for your review','Read, refine and decide what to send. The follow-up remains unsent.','complete'],
  ];
  // Run the relationship-map choreography twice as fast as the other stages.
  const stageStarts=[0,7,10.5,17.5],stageDurations=[7,3.5,7,7],loopDuration=24.5;
  const draftSignalStart=.05,draftSignalDuration=.7,draftImpact=draftSignalStart+draftSignalDuration;
  let selected=null,epoch=0,lastPaint='',lastState={characters:0,saved:false};
  const smooth=(v,a,b)=>T.MathUtils.smoothstep(v,a,b);
  const easeOut=v=>1-Math.pow(1-T.MathUtils.clamp(v,0,1),3);
  const wave=(v,a,b,c,d)=>smooth(v,a,b)*(1-smooth(v,c,d));
  function animate(time){
    const age=Math.max(0,time-epoch)*playbackRate,cycle=age%loopDuration;
    const index=selected??(cycle<stageStarts[1]?0:cycle<stageStarts[2]?1:cycle<stageStarts[3]?2:3);
    const stageTime=selected===null?cycle-stageStarts[index]:age%stageDurations[index];
    const local=stageTime*(index===1?2:1);
    const enter=index===0?easeOut(local/1.6):1;
    const draftEnter=index<2?0:index===2?easeOut((local-draftImpact)/.6):1;
    const reset=selected===null&&index===3?smooth(local,5.8,7):0;
    panels.forEach((p,i)=>{p.g.position.copy(p.home);p.g.scale.setScalar(1);p.g.position.y+=Math.sin(cycle/loopDuration*Math.PI*2+i*1.8)*.025;p.g.rotation.set(0,p.yaw+Math.sin(cycle/loopDuration*Math.PI*2+i)*.008,0);p.surface.mesh.material.opacity=1;p.shell.material.opacity=frame.opacity;});
    // Arrival, focus, response and a quiet reset form one continuous loop.
    enquiry.g.position.x-=.26*(1-enter+reset);enquiry.g.position.y-=.20*(1-enter+reset);
    enquiry.g.rotation.y+=.12*(1-enter+reset);enquiry.g.scale.setScalar(1-.035*(1-enter+reset));
    const response=draftEnter*(1-reset);
    // Keep the empty draft screen visible; only its response waits for impact.
    draft.g.visible=true;
    const focus=index===1?wave(local,0,.8,5.9,7):0;
    ring.scale.setScalar(1+.09*focus);
    const pulse=(local%2.1)/2.1;ringPulse.scale.setScalar(1+pulse*.65);ringPulse.material.opacity=(index===1||index===2)?.45*(1-pulse):.04;
    selectedMaterial.emissiveIntensity=.09+.20*focus;
    nodeObjects.forEach((g,i)=>{const lift=index===1?wave(local,i*.45,i*.45+.65,i*.45+1.5,i*.45+2.5):0;g.position.z=.10*lift;g.scale.setScalar(1+.13*lift);});
    signals.forEach((signal,i)=>{
      const start=i<4?i*.55+.35:i===4?1.8:draftSignalStart;
      const u=T.MathUtils.clamp((local-start)/(i<4?2.0:i===5?draftSignalDuration:2.7),0,1);
      const active=i<4?index===1:i===4?index===0:index===2;
      signal.position.copy(curves[i].curve.getPoint(u));signal.visible=active&&u>0&&u<1;
      signal.scale.setScalar(Math.max(.001,Math.sin(Math.PI*u)));
      const complete=i<4?index>1:i===4?index>0:index>2;
      const amount=active?u:complete?1:0;
      curves[i].trace.geometry.setDrawRange(0,Math.floor(amount*72)*36);
      curves[i].trace.material.opacity=(active?.90:complete?.40:0)*(1-reset);
    });
    const characters=index<2?0:index===2?Math.floor(draftLength*T.MathUtils.clamp((local-draftImpact)/4.3,0,1)):draftLength;
    const state={characters:reset>.85?0:characters,saved:(index!==0||local>1.8)&&reset<.85,enquiryChars:reset>.85?0:index===0?Math.floor(enquiryCopy.length*smooth(local,.4,1.4)):enquiryCopy.length,generating:index===2&&local>=draftImpact};
    const key=`${theme}:${state.characters}:${state.saved}:${state.enquiryChars}:${state.generating}`;
    if(key!==lastPaint){enquiry.surface.redraw(state);draft.surface.redraw(state);lastPaint=key;lastState=state;}
    root.userData.story={index,step:`0${index+1} / 04`,title:stories[index][0],detail:stories[index][1],tone:stories[index][2]};
    let remaining=state.characters,lines=0;for(const line of draftCopy){if(remaining>0)lines++;remaining-=line.length;}
    root.userData.reviewState={draftLines:lines,characters:state.characters,sent:false};
    root.userData.cameraCue={distance:1-.025*response,x:.07*response,y:0,z:0,yaw:0};
  }
  const framingPoints=[];
  for(const p of panels){p.g.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(p.g);for(const x of [b.min.x-.12,b.max.x+.08])for(const y of [b.min.y-.20,b.max.y+.04])for(const z of [b.min.z-.24,b.max.z])framingPoints.push(new T.Vector3(x,y,z));}
  root.userData={artifactId:83,conceptual:true,displayBase:false,contactFootprint:false,groundLevel:0,studioProfile:'opc-relate',initialYaw:.03,initialElevation:.10,framingTargetY:2.56,framingPoints,cameraFitSway:0,autoOrbit:false,realTimeAnimation:true,animationDuration:loopDuration/playbackRate,
    setStep(index,time=0){selected=Number.isInteger(index)?T.MathUtils.clamp(index,0,3):null;epoch=time;},
    setTheme(name){theme=name==='dark'?'dark':'light';const dark=theme==='dark';frame.color.setHex(dark?0xa8afe0:0xd5d7ff);frame.opacity=dark?.38:.48;for(const p of panels){p.shell.material.color.copy(frame.color);p.shell.material.opacity=frame.opacity;}nodeMaterial.color.setHex(dark?0x404963:0xe3e4ff);selectedMaterial.color.setHex(dark?0x6257ad:0xa298ff);lineMaterial.color.setHex(dark?0x8d84c8:0xa9a3e8);for(const surface of surfaces)surface.redraw(lastState);lastPaint='';},animate};
  animate(0);return root;
}
