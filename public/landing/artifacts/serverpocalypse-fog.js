import { RUNWAY } from './serverpocalypse-layout.js';

// Leave the beveled lip of the circuit board clear around the cloud banks.
const mistWidth = RUNWAY.boardWidth - .08;
const mistDepth = 4.12;

// A shared visibility field shades the machinery and the mist between it.
// Sampling in board space keeps the fog attached to the terrain during an orbit.
const field = `
  uniform sampler2D vapour;
  uniform vec2 scout;
  uniform float clockTime;
  uniform vec3 fogLow;
  uniform vec3 fogLight;
  varying vec3 boardPoint;

  vec2 wind(vec3 p) {
    return p.xz * vec2(.18, .30) + vec2(-.012, .006) * clockTime
      + vec2(.14, -.08) * p.y;
  }
  float concealed(vec3 p, float drift) {
    vec2 delta = (p.xz - scout) * vec2(1., .76);
    return smoothstep(1.02, 2.62, length(delta) + (drift - .5) * .76);
  }
`;

// Tileable, filtered noise shared by every layer. The two independent channels
// bend the cloud banks into one another without per-pixel fractal noise loops.
function cloudTexture(THREE) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  function valueNoise(x, y, frequency, seed) {
    const ax = x * frequency, ay = y * frequency;
    const ix = Math.floor(ax), iy = Math.floor(ay);
    const hx = ax - ix, hy = ay - iy;
    const u = hx * hx * (3 - 2 * hx), v = hy * hy * (3 - 2 * hy);
    function corner(dx, dy) {
      let bits = Math.imul((ix + dx) % frequency + seed, 1597334677)
        ^ Math.imul((iy + dy) % frequency, 3812015801);
      bits = Math.imul(bits ^ (bits >>> 16), 2246822519);
      return ((bits ^ (bits >>> 13)) >>> 0) / 4294967295;
    }
    const a = corner(0, 0) * (1 - u) + corner(1, 0) * u;
    const b = corner(0, 1) * (1 - u) + corner(1, 1) * u;
    return a * (1 - v) + b * v;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const offset = (y * size + x) * 4;
    for (let channel = 0; channel < 2; channel++) {
      let sum = 0;
      for (let octave = 0; octave < 5; octave++) {
        sum += valueNoise(x / size, y / size, 4 << octave, 59 + 47 * channel + 31 * octave)
          / (2 ** (octave + 1));
      }
      data[offset + channel] = Math.round(sum * 255 / .96875);
    }
    data[offset + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function mistLayers(THREE) {
  // Draw low to high in one call. The depth buffer naturally cuts the banks
  // around treads, buttresses and other opaque objects at the current angle.
  const vertices = [], triangles = [];
  const columns = Math.ceil(mistWidth / RUNWAY.tileSize), rows = 6;
  for (const height of [.53, .66, .81, .97, 1.16, 1.40, 1.67]) {
    const first = vertices.length / 3;
    for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
      vertices.push(mistWidth * (col / columns - .5), height, mistDepth * (row / rows - .5));
      if (row === rows || col === columns) continue;
      const a = first + row * (columns + 1) + col;
      triangles.push(a, a + columns + 1, a + 1, a + 1, a + columns + 1, a + columns + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  return geometry;
}

// Use each part's own geometry coordinates. The finish stays on an individual
// drone or tread as it moves, independently of the drifting visibility field.
function addSatinFinish(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 finishUV;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      finishUV = vec2(dot(position, vec3(.82, .17, -.46)),
                      dot(position, vec3(.12, .76, .64)));`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 finishUV;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 oxide = texture2D(vapour, finishUV * .43 + vec2(.27, .69)).rg - .5;
      float brushing = texture2D(vapour, finishUV * vec2(.79, 5.9) + oxide * .14).g - .5;
      diffuseColor.rgb *= 1. + oxide.r * .16 + brushing * .095;`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + oxide.r * .12 + brushing * .18, .15, 1.);`);
}

export function createBattlefieldFog(THREE, model) {
  const texture = cloudTexture(THREE);
  const uniforms = {
    vapour: { value: texture },
    clockTime: { value: 0 },
    scout: { value: new THREE.Vector2() },
    boardFromWorld: { value: new THREE.Matrix4() },
    fogLow: { value: new THREE.Color() },
    fogLight: { value: new THREE.Color() },
    mistExtent: { value: new THREE.Vector2(mistWidth / 2, mistDepth / 2) },
    gatePosition: { value: new THREE.Vector2(RUNWAY.enemyX, -.78) },
  };
  const surfaces = new Set();
  model.traverse(object => {
    const layers = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of layers) if (material?.isMeshStandardMaterial) surfaces.add(material);
  });
  for (const material of surfaces) {
    const prepare = material.onBeforeCompile;
    const baseKey = material.customProgramCacheKey();
    const satin = material.metalness > .25 && material.roughness >= .30 && material.emissive.getHex() === 0;
    material.onBeforeCompile = function (shader, renderer) {
      prepare.call(this, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 boardFromWorld; varying vec3 boardPoint;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 localFogPoint = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            localFogPoint = instanceMatrix * localFogPoint;
          #endif
          boardPoint = (boardFromWorld * modelMatrix * localFogPoint).xyz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\n' + field)
        .replace('#include <opaque_fragment>', `
          float cloud = texture2D(vapour, wind(boardPoint)).r;
          float unknown = concealed(boardPoint, cloud) * smoothstep(.32, .53, boardPoint.y);
          float value = dot(outgoingLight, vec3(.2126, .7152, .0722));
          vec3 silhouette = mix(fogLow * .60, fogLight * .49, clamp(value * .72, 0., 1.));
          // The brightest lamps and reactor are still detectable through cover.
          silhouette += outgoingLight * (.075 + .075 * smoothstep(.8, 2., value));
          outgoingLight = mix(outgoingLight, silhouette, unknown * .91);
          #include <opaque_fragment>`);
      if (satin) addSatinFinish(shader);
    };
    material.customProgramCacheKey = () => baseKey + (satin ? '-battlefield-satin' : '-battlefield-visibility');
    material.needsUpdate = true;
  }

  const medium = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      uniform float clockTime;
      varying vec3 boardPoint;
      void main() {
        boardPoint = position;
        boardPoint.y += .042 * sin(position.x * 2.4 + position.z * 1.2 + clockTime * .26)
          * sin(position.z * 2.7 - position.y * 3.1);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(boardPoint, 1.);
      }`,
    fragmentShader: field + `
      uniform vec2 mistExtent;
      uniform vec2 gatePosition;
      void main() {
        vec2 uv = wind(boardPoint);
        vec2 eddy = texture2D(vapour, uv * .63).rg - .5;
        float cloud = texture2D(vapour, uv + eddy * .24).r;
        float filament = texture2D(vapour, uv * vec2(1.8, 2.7) - eddy * .34).g;
        float unknown = concealed(boardPoint, cloud);
        vec2 margin = mistExtent - abs(boardPoint.xz);
        float edge = smoothstep(0., .48, min(margin.x, margin.y));
        float height = (boardPoint.y - .46) / 1.3;
        float thickness = smoothstep(.24 + height * .33, .80, cloud * .79 + filament * .21);
        float alpha = edge * unknown * thickness * (.37 - .15 * height);
        if (alpha < .002) discard;
        vec3 mist = mix(fogLow, fogLight, clamp(cloud * .45 + filament * .32 + height * .33, 0., 1.));
        // Diffuse exhaust light only within the immediate reach of the enemy gate.
        vec2 gate = (boardPoint.xz - gatePosition) * vec2(1.2, 1.5);
        mist += vec3(.16, .037, .008) * exp(-dot(gate, gate) * 2.) * (.4 + .6 * thickness);
        gl_FragColor = vec4(mist, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  medium.forceSinglePass = true;
  medium.addEventListener('dispose', () => texture.dispose());
  const mist = new THREE.Mesh(mistLayers(THREE), medium);
  mist.name = 'terrain-fog-of-war';
  mist.userData.noShadow = true;
  mist.renderOrder = 2;
  model.add(mist);

  function setPosition(x, z) {
    uniforms.scout.value.set(x, z);
  }
  function setTheme(theme) {
    const light = theme === 'light';
    uniforms.fogLow.value.setHex(light ? 0x354c59 : 0x152a39);
    uniforms.fogLight.value.setHex(light ? 0x8da5ad : 0x678999);
  }
  function update(elapsed) {
    uniforms.clockTime.value = elapsed;
    model.updateWorldMatrix(true, false);
    uniforms.boardFromWorld.value.copy(model.matrixWorld).invert();
  }
  setPosition(RUNWAY.homeX, -.55);
  setTheme('dark');
  update(0);
  return { setPosition, update, setTheme };
}
