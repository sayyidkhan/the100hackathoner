/** Shared world-space conservatory setting for the Astranium miniature. */
export function createEnvironment(T, forestImage) {
  const group = new T.Group();
  group.name = 'Astranium conservatory surroundings';

  const forestMap = new T.Texture(forestImage);
  forestMap.colorSpace = T.SRGBColorSpace;
  forestMap.needsUpdate = true;
  const forest = new T.MeshBasicMaterial({
    map: forestMap,
    color: 0x91bcb0,
    side: T.BackSide,
    fog: false,
  });
  const backdrop = new T.Mesh(new T.SphereGeometry(36, 64, 32), forest);
  backdrop.rotation.y = .7;
  backdrop.userData.noShadow = true;
  group.add(backdrop);

  // The stone continues underneath the whole scene, so there is a real surface
  // in every orbit direction. Fine relief catches the same light as the garden.
  let seed = 8593;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const width = 256;
  const grainPixels = new Uint8Array(width * width * 4);
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      const vein = Math.sin(x * .031 + Math.sin(y * .022) * 1.4) * 13;
      const value = 119 + vein + random() * 28;
      grainPixels.set([value, value, value, 255], (y * width + x) * 4);
    }
  }
  const grain = new T.DataTexture(grainPixels, width, width);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.generateMipmaps = true;
  grain.repeat.set(40, 40);
  grain.needsUpdate = true;
  const stone = new T.MeshStandardMaterial({
    color: 0x233f39,
    roughness: .82,
    metalness: .025,
    bumpMap: grain,
    bumpScale: .014,
    fog: false,
    transparent: true,
    depthWrite: false,
  });
  // Subtle world-space mineral variation avoids visible texture repetition.
  stone.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 stonePoint;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n stonePoint=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader = 'varying vec3 stonePoint;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float mineral = sin(stonePoint.x*.87+sin(stonePoint.z*.55))*sin(stonePoint.z*1.19);
        float distanceShade = smoothstep(2.8,6.,length(stonePoint.xz));
        diffuseColor.a *= 1.-smoothstep(3.3,6.,length(stonePoint.xz));
        diffuseColor.rgb *= .95 + mineral*.035;
        diffuseColor.rgb *= 1.-distanceShade*.48;
      `);
  };
  const ground = new T.Mesh(new T.CircleGeometry(6, 128), stone);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.035;
  ground.userData.noShadow = true;
  group.add(ground);

  group.userData.setTheme = theme => {
    const dark = theme === 'dark';
    forest.color.setHex(dark ? 0x729f94 : 0x91bcb0);
    stone.color.setHex(dark ? 0x1c3532 : 0x233f39);
  };
  return group;
}
