let elunchScene, portraitImage;
const layout = {
  position: [Float32Array, 3], normal: [Int16Array, 3, true],
  uv1: [Float32Array, 2], shade: [Uint8Array, 1, true],
  color: [Uint8Array, 3, true], uv: [Float32Array, 2], neckBlend: [Uint8Array, 1, true],
};

export async function prepareArtifact(load = fetch) {
  const response = await load(new URL('./elunch-kitchen-v1.bin?studio=9', import.meta.url));
  if (!response.ok) throw new Error('Could not load the kitchen model');
  const buffer = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const length = new DataView(buffer).getUint32(0, true);
  const scene = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
  const start = 4 + Math.ceil(length / 4) * 4;
  scene.contacts = new Uint8Array(buffer, start + scene.contacts[0], scene.contacts[1]);
  for (const part of scene.parts) {
    for (const [name, [offset, count]] of Object.entries(part.attributes)) {
      const [Type] = layout[name];
      part.attributes[name] = new Type(buffer, start + offset, count);
    }
    // Fold the single-channel bake into vertex albedo once, before upload.
    const { shade, color } = part.attributes;
    // The portrait shader preserves midtones. Apply skin contact shade after
    // that correction so its original albedo remains available for matching.
    if (shade && part.name !== 'skin') {
      const rgb = color || new Uint8Array(shade.length * 3);
      for (let i = 0; i < rgb.length; i++) {
        const channel = color ? color[i] / 255 : part.color[i % 3];
        rgb[i] = Math.round(channel * shade[Math.floor(i / 3)]);
      }
      part.attributes.color = rgb;
      delete part.attributes.shade;
    }
    part.index = new Uint16Array(buffer, start + part.index[0], part.index[1]);
  }
  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.src = scene.parts.find(p => p.texture).texture + '?studio=4';
    await img.decode();
    portraitImage = img;
  }
  elunchScene = scene;
}

// Tileable value noise for honed limestone and sawn timber. All octaves wrap
// at the same material boundary, including the warped growth rings.
function finishMap(T, kind) {
  const size = 256, pixels = new Uint8Array(size * size * 4);
  const values = new Float32Array(size * size);
  let seed = 86;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    values[i] = seed / 4294967296 - .5;
  }
  const smooth = t => t*t*(3-2*t);
  function noise(u, v, nx, ny) {
    const x = u*nx, y = v*ny, i = Math.floor(x), j = Math.floor(y);
    const a = smooth(x-i), b = smooth(y-j);
    const x0 = i & (nx-1), x1 = (i+1) & (nx-1);
    const y0 = (j & (ny-1))*size, y1 = ((j+1) & (ny-1))*size;
    return (1-b)*((1-a)*values[y0+x0]+a*values[y0+x1])
      + b*((1-a)*values[y1+x0]+a*values[y1+x1]);
  }
  const wood = kind === 'oak' || kind === 'cabinet';
  for (let i = 0; i < values.length; i++) {
    let u = (i%size)/size, v = Math.floor(i/size)/size;
    if (kind === 'cabinet') [u,v] = [v,u];
    const warp = noise(u,v,4,4) + .3*noise(u,v,8,8);
    let tint;
    if (wood) {
      const grain = v + .045*warp;
      const rings = Math.sin(2*Math.PI*(grain*17 + .32*noise(u,v,2,16)));
      tint = .79 + .22*noise(u,grain,4,32) + .18*noise(u,grain,8,128)
        - .14*Math.pow(.5+.5*rings,5) + .09*values[i];
    } else {
      const vein = Math.abs(noise(u+.12*warp,v+.16*warp,4,8)+.08*noise(u,v,32,32));
      const contrast = kind === 'wall' ? .45 : kind === 'tile' ? 1.15 : .94;
      tint = .95 + contrast*(.18*warp + .12*noise(u,v,16,32)
        + .09*noise(u,v,64,64) + .12*values[i] - .14*Math.exp(-vein*65));
    }
    const level = Math.min(255, Math.round(255*tint));
    pixels[4*i] = pixels[4*i+1] = pixels[4*i+2] = level;
    pixels[4*i+3] = 255;
  }
  const map = new T.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter; map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 4; map.generateMipmaps = true; map.needsUpdate = true;
  return map;
}

// A small, repeating grain field with mipmaps keeps freckles and pores
// attached to the surface at close range and smooth at the normal zoom.
function skinGrain(T) {
  const size = 128, pixels = new Uint8Array(size * size);
  let seed = 86;
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  const map = new T.DataTexture(pixels, size, size, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// The portrait retains some of its original midtones. Give the exposed skin
// the same colour response, retaining light and shadow across the muscles.
function skinResponse(weight) {
  return `
    vec3 luma = vec3(.2126, .7152, .0722);
    float lightRatio = dot(gl_FragColor.rgb, luma) / max(.001, dot(diffuseColor.rgb, luma));
    // Roll off the studio's warm highlights where the arms face the light.
    float highlight = max(lightRatio - .85, 0.0);
    float softLight = lightRatio / (1.0 + .55 * highlight);
    vec3 litSkin = diffuseColor.rgb * mix(1.0, softLight, .80);
    litSkin.r *= 1.0 - .10 * smoothstep(.55, 1.15, lightRatio);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, litSkin, .67 * ${weight});
    vec2 skinUV = skinPoint.xy + vec2(.64, -.72) * skinPoint.z;
    float mottling = texture2D(grain, skinUV * .32).r - .5;
    float pores = texture2D(grain, skinPoint.zy * 1.25 + skinPoint.xx * .91).r - .5;
    gl_FragColor.rgb *= 1.0 + (mottling * vec3(.105, .16, .18) + pores * .20) * ${weight};
  `;
}

// Entire scene authored in Blender. The human uses continuous anatomical
// topology and the same physical shading as its clothing and kitchen.
export function createArtifact(T) {
  const root = new T.Group(); root.name = 'elunch-realistic-kitchen';
  const surfaces = new Map();
  const shelfLights = [];
  // Both sides of the join use the same local coordinates and grain.
  const grain = skinGrain(T);
  const contacts = new T.DataTexture(elunchScene.contacts, 512, 512, T.RedFormat);
  contacts.channel = 1;
  contacts.minFilter = contacts.magFilter = T.LinearFilter;
  contacts.needsUpdate = true;
  const weave = new Uint8Array(128*128);
  for (let i = 0; i < weave.length; i++) {
    weave[i] = 128 + 28*Math.sin(i*Math.PI/2)*Math.sin(Math.floor(i/128)*Math.PI/2);
  }
  const clothMap = new T.DataTexture(weave, 128, 128, T.RedFormat);
  clothMap.wrapS = clothMap.wrapT = T.RepeatWrapping;
  clothMap.magFilter = T.LinearFilter; clothMap.minFilter = T.LinearMipmapLinearFilter;
  clothMap.generateMipmaps = true; clothMap.needsUpdate = true;
  for (const part of elunchScene.parts) {
    const geometry = new T.BufferGeometry();
    for (const [name, values] of Object.entries(part.attributes)) {
      const [, size, normalized = false] = layout[name];
      geometry.setAttribute(name, new T.BufferAttribute(values, size, normalized));
    }
    geometry.setIndex(new T.BufferAttribute(part.index, 1));
    const painted = Boolean(part.attributes.color);
    const material = new T.MeshPhysicalMaterial({
      // Painted values already contain full linear albedo. Multiplying them
      // by a second skin tint would darken and distort the portrait.
      color: painted ? 0xffffff : new T.Color().fromArray(part.color),
      vertexColors: painted, roughness: part.roughness, metalness: part.metalness,
      specularIntensity: ['eye', 'iris', 'pupil'].includes(part.name) ? .55 : ['skin', 'portrait'].includes(part.name) ? .16 : .3,
      side: ['shirt', 'apron', 'hair', 'herb'].includes(part.name) ? T.DoubleSide : T.FrontSide,
    });
    // Thin pantry glass uses one transparent pass, so it needs no refraction render target.
    const glassVessel = part.name === 'vessel-glass';
    if (glassVessel) {
      material.transparent = true;
      material.opacity = .42;
      material.color.setHex(0xbcc6b8);
      material.depthWrite = false;
      material.specularIntensity = .9;
    }
    if (part.name === 'skin') {
      material.addEventListener('dispose', () => grain.dispose());
      material.onBeforeCompile = shader => {
        shader.uniforms.grain = { value: grain };
        const fields = 'varying vec3 skinPoint; varying float contactShade;\n';
        shader.vertexShader = fields + 'attribute float shade;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          skinPoint = position;
          contactShade = shade;
        `);
        shader.fragmentShader = fields + 'uniform sampler2D grain;\n' + shader.fragmentShader.replace('#include <tonemapping_fragment>', `
          #include <tonemapping_fragment>
          ${skinResponse('1.0')}
          gl_FragColor.rgb *= mix(.18, 1.0, contactShade);
        `);
      };
      material.customProgramCacheKey = () => 'elunch-skin-v2';
    }
    if (part.texture) {
      const map = new T.Texture(portraitImage);
      map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
      material.map = map; material.color.setHex(0xffffff);
      material.onBeforeCompile = shader => {
        shader.uniforms.grain = { value: grain };
        shader.uniforms.neckColor = { value: new T.Color().fromArray(part.neckColor) };
        // The artwork already contains window light and fine shadows. Keep
        // its midtones on the face while the studio shades the sides and neck.
        const varyings = 'varying vec3 skinPoint; varying float vNeckBlend; varying float vPortraitWeight;\n';
        shader.vertexShader = varyings + 'attribute float neckBlend;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          skinPoint = position;
          vNeckBlend = neckBlend;
          vPortraitWeight = smoothstep(-.69, -.47, position.z) * (1.0 - neckBlend);
        `);
        shader.fragmentShader = varyings + 'uniform sampler2D grain; uniform vec3 neckColor;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
          #include <map_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, neckColor, vNeckBlend);
        `);
        shader.fragmentShader = shader.fragmentShader.replace('#include <tonemapping_fragment>', `
          #include <tonemapping_fragment>
          gl_FragColor.rgb = mix(gl_FragColor.rgb, diffuseColor.rgb, .67 * vPortraitWeight);
          ${skinResponse('vNeckBlend')}
        `);
      };
      material.customProgramCacheKey = () => 'elunch-portrait-studio-v4';
    }
    if (part.attributes.uv1) material.aoMap = contacts;
    if (['shirt','apron','white'].includes(part.name)) {
      material.bumpMap = clothMap;
      material.bumpScale = .0015;
    }
    if (['counter','wall','tile','oak','cabinet'].includes(part.name)) {
      material.map = material.bumpMap = finishMap(T, part.name);
      material.bumpScale = .002;
    }
    if (['ceramic','glass','kettle','citrus'].includes(part.name)) {
      material.specularIntensity = .85;
      material.clearcoat = part.name === 'glass' ? .42 : .24;
      material.clearcoatRoughness = .18;
    }
    const object = new T.Mesh(geometry, material);
    if (part.name === 'lamp') {
      material.emissive.setHex(0xffc270);
      material.emissiveIntensity = 1.8;
      object.userData.noShadow = true;
      for (const y of [2.81, 3.53]) {
        const light = new T.PointLight(0xffc57c, .38, 1.6);
        light.position.set(-1.91, y, -2.51);
        object.add(light);
        shelfLights.push(light);
      }
    }
    if (glassVessel) object.userData.noShadow = true;
    object.name = `elunch-${part.name}`;
    if (part.head) object.position.fromArray(elunchScene.headOrigin);
    object.castShadow = object.receiveShadow = true;
    root.add(object); surfaces.set(part.name, material);
  }
  root.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(root);
  // Three soft wisps rise from the presented tray without moving the chef's pose.
  const pixels = new Uint8Array(32 * 64 * 4).fill(255);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) {
    const h = y / 63, center = .5 + .18 * Math.sin(h * 7);
    const across = (x / 31 - center) / (.08 + .14 * h);
    pixels[(y * 32 + x) * 4 + 3] = Math.round(255 * Math.exp(-across * across) * Math.sin(Math.PI * h));
  }
  const vapor = new T.DataTexture(pixels, 32, 64);
  vapor.minFilter = vapor.magFilter = T.LinearFilter;
  vapor.needsUpdate = true;
  const steam = Array.from({ length: 3 }, (_, i) => {
    const wisp = new T.Sprite(new T.SpriteMaterial({ map: vapor, transparent: true, depthWrite: false }));
    wisp.name = 'meal-steam-' + i;
    root.add(wisp);
    return wisp;
  });
  function animate(time) {
    if (!Number.isFinite(time)) return;
    steam.forEach((wisp, i) => {
      const phase = (time * .40 + (i + .5) / 3) % 1;
      wisp.position.set((i - 1) * .26 + .06 * Math.sin(phase * 5 + i), 2.60 + .43 * phase, .37);
      wisp.scale.set(.16 + .18 * phase, .32 + .28 * phase, 1);
      wisp.material.opacity = .58 * Math.sin(Math.PI * phase);
    });
  }
  animate(0);
  const originalColors = new Map([...surfaces].map(([name, material]) => [name, material.color.clone()]));
  Object.assign(root.userData, {
    artifactId: 86, studioProfile: 'elunch', displayBase: false, groundLevel: bounds.min.y,
    initialYaw: 0, initialElevation: .18, autoOrbit: false,
    realTimeAnimation: true, cameraFitSway: .015,
    contentBounds: bounds,
    // Frame the face and held tray together at the closest zoom.
    zoomTarget: new T.Vector3(0, 3.30, -.46), zoomPitchOffset: -.062,
    // Keep the serving portrait up front and fit the full standing figure
    // as the aisle opens into view from either end of the island.
    orbitFraming(yaw) {
      const side = T.MathUtils.smoothstep(1 - Math.cos(yaw), .08, .60);
      const bottom = T.MathUtils.lerp(1.50, bounds.min.y, side);
      return {
        targetY: T.MathUtils.lerp(2.85, (bounds.min.y + bounds.max.y) / 2, side),
        points: [-3.16, 3.16].flatMap(x => [bottom, bounds.max.y].flatMap(y => [bounds.min.z, bounds.max.z].map(z => new T.Vector3(x, y, z)))),
      };
    },
    conceptual: true, source: elunchScene.source, mealCount: elunchScene.mealCount,
    nativeObjects: elunchScene.objects,
    setTheme(theme) {
      for (const [name, material] of surfaces) material.color.copy(originalColors.get(name));
      for (const light of shelfLights) light.intensity = theme === 'dark' ? .90 : .38;
      if (theme === 'dark') {
        surfaces.get('wall')?.color.setHex(0x414746);
        surfaces.get('counter')?.color.setHex(0x68685c);
        surfaces.get('cabinet')?.color.setHex(0x795335);
        surfaces.get('rear-cabinet')?.color.setHex(0x65655b);
        surfaces.get('tile')?.color.setHex(0x777366);
      }
    },
    animate,
  });
  return root;
}
