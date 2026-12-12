// The shader and cut-paper banks share the same river centreline. Distance to
// the water's edge controls the turquoise shallows and deep blue channel.
export function riverLight(material){
  const phase={value:0},night={value:0};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{riverPhase:phase,riverNight:night});
    shader.vertexShader='varying vec2 riverXZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nriverXZ=position.xz;');
    shader.fragmentShader='varying vec2 riverXZ; uniform float riverPhase,riverNight;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        float x=riverXZ.x,z=riverXZ.y;
        float bend=(x-.4)/1.1;
        float center=.32+.40*sin(x*1.35)+.22*x+.35*exp(-bend*bend);
        float across=z-center;
        float depth=1.-smoothstep(.055,.47,abs(across));
        float current=sin(x*8.-riverPhase*6.+sin(z*11.-riverPhase*2.));
        float fineWave=sin(x*49.+z*31.+riverPhase*4.);
        float ripple=sin(z*53.+current*1.8+x*13.-riverPhase*8.+fineWave*1.8);
        float sparkle=pow(.5+.5*ripple,8.)*(.5+.5*cos(x*21.+z*36.+riverPhase*4.));
        float edge=1.-smoothstep(.38,.465,abs(across));
        vec3 waterHue=mix(vec3(.012,.36,.34),vec3(.004,.074,.165),depth);
        float veranda=smoothstep(-3.15,-2.63,x)*(1.-smoothstep(2.18,2.65,x));
        float reflection=pow(.5+.5*cos((x+2.57)*7.95+current*.58+ripple*.42),5.);
        vec3 amber=vec3(.88,.33,.05)*veranda*reflection*(.06+sparkle*1.62)*(.28+riverNight);
        vec3 sheen=vec3(.13,.32,.36)*sparkle+vec3(.015,.027,.028)*current;
        float inChannel=1.-smoothstep(.44,.48,abs(across));
        vec3 river=outgoingLight*.18+(waterHue*(1.-riverNight*.45)+sheen+amber)*(.39+.61*edge);
        outgoingLight=mix(vec3(.18,.087,.04),river,inChannel);
        #include <opaque_fragment>
      `);
  };
  return {setTheme:dark=>{night.value=Number(dark);},animate:cycle=>{phase.value=cycle;}};
}
