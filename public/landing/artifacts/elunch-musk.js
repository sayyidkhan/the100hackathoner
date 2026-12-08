import { elunchScene } from './elunch-scene-v2.js';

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
    geometry.setAttribute('position', new T.Float32BufferAttribute(part.positions, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(part.normals, 3));
    geometry.setIndex(part.indices);
    const painted = part.colors?.length === part.positions.length;
    if (painted) geometry.setAttribute('color', new T.Float32BufferAttribute(part.colors, 3));
    const material = new T.MeshPhysicalMaterial({
      // Painted values already contain full linear albedo. Multiplying them
      // by a second skin tint would darken and distort the portrait.
      color: painted ? 0xffffff : new T.Color().fromArray(part.color),
      vertexColors: painted, roughness: part.roughness, metalness: part.metalness,
      specularIntensity: ['eye', 'iris', 'pupil'].includes(part.name) ? .55 : part.name === 'skin' ? .15 : .3,
      side: ['shirt', 'apron', 'hair'].includes(part.name) ? T.DoubleSide : T.FrontSide,
    });
    if (part.texture) {
      geometry.setAttribute('uv', new T.Float32BufferAttribute(part.uvs, 2));
      // Keep construction synchronous; TextureLoader fills the map when ready.
      const map = typeof document === 'undefined' ? new T.Texture() : new T.TextureLoader().load(part.texture);
      map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
      material.map = map; material.color.setHex(0xffffff);
      material.specularIntensity = .22;
      geometry.setAttribute('neckBlend', new T.Float32BufferAttribute(part.neckBlend, 1));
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
      const uv = [], density = cloth ? 8 : 1.5;
      for (let i = 0; i < part.positions.length; i += 3) {
        const [x, y, z] = part.positions.slice(i, i + 3);
        const [nx, ny] = part.normals.slice(i, i + 2);
        const pair = Math.abs(ny) > .7 ? [x, z] : Math.abs(nx) > .7 ? [z, y] : [x, y];
        uv.push(pair[0] * density, pair[1] * density);
      }
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      material.bumpMap = detailMap(cloth ? 'cloth' : 'stone');
      material.bumpScale = cloth ? .0015 : .001;
    }
    const object = new T.Mesh(geometry, material);
    object.name = `elunch-${part.name}`;
    if (part.head) object.position.fromArray(elunchScene.headOrigin);
    object.castShadow = object.receiveShadow = true;
    root.add(object); surfaces.set(part.name, material);
  }
  root.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(root);
  const originalColors = new Map([...surfaces].map(([name, material]) => [name, material.color.clone()]));
  Object.assign(root.userData, {
    artifactId: 86, studioProfile: 'elunch', displayBase: false, groundLevel: 0,
    initialYaw: .04, initialElevation: .18, autoOrbit: false,
    cameraFitSway: .015, framingTargetY: 2.85,
    contentBounds: bounds,
    framingPoints: [-3.16, 3.16].flatMap(x => [1.50, bounds.max.y].flatMap(y => [-1.48, 1.60].map(z => new T.Vector3(x, y, z)))),
    conceptual: true, source: elunchScene.source, mealCount: elunchScene.mealCount,
    nativeObjects: elunchScene.objects,
    setTheme(theme) {
      for (const [name, material] of surfaces) material.color.copy(originalColors.get(name));
      if (theme === 'dark') {
        surfaces.get('wall')?.color.setHex(0x55554c);
        surfaces.get('cabinet')?.color.setHex(0x65655b);
        surfaces.get('tile')?.color.setHex(0x777366);
      }
    },
    // The portrait is deliberately still. Orbit controls provide exploration;
    // the anatomical neck is never separated from the body for an idle nod.
    animate() {},
  });
  return root;
}
