// The artwork stays ivory in daylight. At dusk, a blue ground lets the warm
// shopfronts and the luminous itinerary carry the composition.
export function prepareEvening(THREE, materials) {
  const m=materials;
  for(const [name,base] of Object.entries({
    map:'ivory',block:'paper',alternateBlock:'ivory',mapEdge:'paper',
    route:'blue',moon:'red',bubble:'red',marquee:'paper',bridge:'ivory',
    terrace:'ivory',masonry:'ivory',roof:'paper',
  })) {
    m[name]=m[base].clone();
    m[name].name='ask-buzo-'+name;
  }

  // The static sculpture batch stores positions in map space. Share one clock
  // between its reflected streaks, the crossing marker and the venue lights.
  const wave={value:0},night={value:0};
  m.water.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{eveningPhase:wave,isEvening:night});
    shader.vertexShader='varying vec2 riverPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nriverPoint=position.xz;');
    shader.fragmentShader='varying vec2 riverPoint; uniform float eveningPhase, isEvening;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(isEvening>.5){
          vec2 p=riverPoint;
          float crossWave=sin(p.x*38.+p.y*13.+eveningPhase*3.)
            + .65*sin(p.x*97.-p.y*27.-eveningPhase*7.);
          float ripple=sin(p.y*74.+crossWave*1.6+eveningPhase*9.+sin(p.x*23.+p.y*29.));
          float glint=pow(.5+.5*ripple,6.) *
            (.52+.48*sin(p.x*23.+p.y*35.+eveningPhase*5.));
          float pools=exp(-1.6*abs(p.y+.8))+exp(-2.1*abs(p.y-1.75));
          outgoingLight=outgoingLight*.48 + vec3(.002,.085,.17)
             + vec3(.04,.29,.38)*glint*(.65+.35*crossWave)
             + vec3(.88,.44,.15)*pools*glint;
        }
        #include <opaque_fragment>
      `);
  };

  // Amber spill at the doors and cool reflections along the waterfront.
  // No extra lights or render targets are needed for the paving.
  const mix={value:new THREE.Vector4()};
  for(const material of [m.map,m.block,m.alternateBlock]){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{stopMix:mix,isEvening:night});
      shader.vertexShader='varying vec2 streetPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nstreetPoint=position.xz;');
      shader.fragmentShader='varying vec2 streetPoint; uniform vec4 stopMix; uniform float isEvening;\n'+
        shader.fragmentShader.replace('#include <opaque_fragment>',`
          if(isEvening>.5){
            vec2 p=streetPoint;
            vec4 dist=vec4(length(p-vec2(-2.05,-.65)),length(p-vec2(0.,-.45)),
              length(p-vec2(2.22,-.36)),length(p-vec2(2.,1.99)));
            float amber=dot(exp(-dist*dist*vec4(2.,2.,2.5,3.4)),vec4(.35)+stopMix*.34);
            outgoingLight+=vec3(.68,.22,.036)*amber;
            float river=p.x-.98-.44*cos(p.y*1.5-.08);
            outgoingLight+=vec3(.004,.048,.081)*exp(-abs(river)*3.7);
          }
          #include <opaque_fragment>
        `);
    };
  }

  // Billboards share one draw. Each pool stays attached to its actual bulb or
  // path segment as the camera orbits and respects opaque foreground objects.
  const centers=[],diameters=[],colors=[],weights=[];
  function glow(x,y,z,diameter,tint,strength,venue=-1) {
    centers.push(x,y,z);diameters.push(diameter);
    const color=new THREE.Color(tint);
    colors.push(color.r*strength,color.g*strength,color.b*strength);
    for(let i=0;i<4;i++)weights.push(i===venue?1:0);
  }
  function addGlows(root){
    const geometry=new THREE.PlaneGeometry();
    const attribute=(name,values,size)=>geometry.setAttribute(name,
      new THREE.InstancedBufferAttribute(new Float32Array(values),size));
    attribute('bulbPosition',centers,3);
    attribute('diameter',diameters,1);
    attribute('radiance',colors,3);
    attribute('stopWeight',weights,4);
    const material=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
      uniforms:{stopMix:mix},
      vertexShader:`
        uniform vec4 stopMix;
        attribute vec4 stopWeight;
        attribute float diameter;
        attribute vec3 bulbPosition,radiance;
        varying vec2 offset;
        varying vec3 tint;
        void main(){
          vec4 center=modelViewMatrix*vec4(bulbPosition,1.);
          center.xy+=position.xy*diameter;
          offset=position.xy*2.;
          tint=radiance*(1.+.75*dot(stopMix,stopWeight));
          gl_Position=projectionMatrix*center;
        }
      `,
      fragmentShader:`
        varying vec2 offset;
        varying vec3 tint;
        void main(){
          float falloff=max(0.,1.-length(offset));
          gl_FragColor=vec4(tint,falloff*falloff*falloff);
        }
      `,
    });
    const halos=new THREE.InstancedMesh(geometry,material,diameters.length);
    halos.name='ask-buzo-evening-glow';
    halos.userData.noShadow=true;
    halos.frustumCulled=false;
    halos.visible=false;
    root.add(halos);
    return halos;
  }
  const palette={
    map:[0x304a70],block:[0x1d3453],alternateBlock:[0x253d5e],mapEdge:[0x132541],
    terrace:[0xb7967d],masonry:[0x8e8893],roof:[0x8fa1c0],
    route:[0x0972cf,0x108aff,1.84],bridge:[0xd59c69,0xff9636,.38],
    marquee:[0xffcd88,0xff942a,.43],moon:[0xff4527,0xff3813,1.36],
    bubble:[0xe62730,0xf10e21,.47],red:[0xd52528,0x920716,.29],
    blue:[0x184eca,0x104dd0,.21],leaf:[0x279578,0x076f58,.16],
    jade:[0x158875,0x047c6c,.11],brass:[0xf9b246,0xff940f,.29],
    water:[0x078cae,0x04cccf,.24],lamp:[0xffc578,0xff882b,2.1],
  };
  const daylight=Object.keys(palette).map(key=>[m[key],m[key].color.clone(),
    m[key].emissive.clone(),key==='lamp'?.10:m[key].emissiveIntensity,palette[key]]);
  return {
    glow,addGlows,
    changeTheme(dark){
      night.value=Number(dark);
      for(const [material,base,emission,strength,[color,lit=0,power=0]] of daylight){
        if(dark){
          material.color.setHex(color);
          material.emissive.setHex(lit);material.emissiveIntensity=power;
        }else{
          material.color.copy(base);
          material.emissive.copy(emission);material.emissiveIntensity=strength;
        }
      }
    },
    update(state,cycle){
      mix.value.fromArray(state.weights);
      wave.value=state.t*2*Math.PI/cycle;
    },
  };
}
