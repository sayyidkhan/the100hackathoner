let elunchScene, portraitImage;
const layout = {
  position: [Float32Array, 3], normal: [Int16Array, 3, true],
  color: [Uint8Array, 3, true], uv: [Float32Array, 2], neckBlend: [Uint8Array, 1, true],
};

export async function prepareArtifact(load = fetch) {
  const response = await load(new URL('./elunch-kitchen-v1.bin', import.meta.url));
  if (!response.ok) throw new Error('Could not load the kitchen model');
  const buffer = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const length = new DataView(buffer).getUint32(0, true);
  const scene = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
  const start = 4 + Math.ceil(length / 4) * 4;
  for (const part of scene.parts) {
    for (const [name, [offset, count]] of Object.entries(part.attributes)) {
      const [Type] = layout[name];
      part.attributes[name] = new Type(buffer, start + offset, count);
    }
    part.index = new Uint16Array(buffer, start + part.index[0], part.index[1]);
  }
  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.src = scene.parts.find(p => p.texture).texture;
    await img.decode();
    portraitImage = img;
  }
  elunchScene = scene;
}

// Entire scene authored in Blender. The human uses continuous anatomical
// topology and the same physical shading as its clothing and kitchen.
export function createArtifact(T) {
  const root = new T.Group(); root.name = 'elunch-realistic-kitchen';
  const surfaces = new Map();
  const surfaceMaps = new Map();
  function detailMap(kind) {
    if (surfaceMaps.has(kind)) return surfaceMaps.get(kind);
    const size = 128, data = new Uint8Array(size * size * 4);
    let seed = 86;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 4294967296;
      const weave = kind === 'cloth' ? 12 * Math.sin(x * Math.PI / 2) * Math.sin(y * Math.PI / 2) : 0;
      const value = Math.round(125 + noise * 24 + weave), i = (y * size + x) * 4;
      data.set([value, value, value, 255], i);
    }
    const map = new T.DataTexture(data, size, size, T.RGBAFormat);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.magFilter = T.LinearFilter; map.minFilter = T.LinearMipmapLinearFilter;
    map.generateMipmaps = true; map.needsUpdate = true;
    surfaceMaps.set(kind, map); return map;
  }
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
      specularIntensity: ['eye', 'iris', 'pupil'].includes(part.name) ? .55 : part.name === 'skin' ? .15 : .3,
      side: ['shirt', 'apron', 'hair'].includes(part.name) ? T.DoubleSide : T.FrontSide,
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
    if (part.texture) {
      const map = new T.Texture(portraitImage);
      map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
      material.map = map; material.color.setHex(0xffffff);
      material.specularIntensity = .22;
      material.onBeforeCompile = shader => {
        shader.uniforms.neckColor = { value: new T.Color().fromArray(part.neckColor) };
        shader.vertexShader = 'attribute float neckBlend; varying float vNeckBlend;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvNeckBlend = neckBlend;');
        shader.fragmentShader = 'uniform vec3 neckColor; varying float vNeckBlend;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, neckColor, vNeckBlend);');
      };
      material.customProgramCacheKey = () => 'elunch-portrait-neck-v1';
    }
    const cloth = ['shirt', 'apron', 'white'].includes(part.name);
    if (cloth || ['counter', 'wall', 'tile'].includes(part.name)) {
      material.bumpMap = detailMap(cloth ? 'cloth' : 'stone');
      material.bumpScale = cloth ? .0015 : .001;
    }
    const object = new T.Mesh(geometry, material);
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
    initialYaw: .04, initialElevation: .18, autoOrbit: false,
    realTimeAnimation: true, cameraFitSway: .015,
    contentBounds: bounds,
    // Keep the serving portrait up front and fit the full standing figure
    // as the aisle opens into view from either end of the island.
    orbitFraming(yaw) {
      const side = T.MathUtils.smoothstep(1 - Math.cos(yaw), .12, .90);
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
      if (theme === 'dark') {
        surfaces.get('wall')?.color.setHex(0x414746);
        surfaces.get('counter')?.color.setHex(0x68685c);
        surfaces.get('cabinet')?.color.setHex(0x65655b);
        surfaces.get('rear-cabinet')?.color.setHex(0x65655b);
        surfaces.get('tile')?.color.setHex(0x777366);
      }
    },
    animate,
  });
  return root;
}
