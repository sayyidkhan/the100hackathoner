// The sculpture batcher retains positions and normals. Project the grain in
// model space after batching so adjacent parts share a consistent scale.
export function applyGrain(THREE, model, material, finish) {
  const size = 256, pixels = new Uint8Array(size * size * 4);
  const wood = finish === 'oak';
  let seed = 56;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const u = x * 2 * Math.PI / size, v = y * 2 * Math.PI / size;
      const pore = seed / 4294967296 - .5;
      const fiber = wood
        ? 15 * Math.sin(12 * v + Math.sin(u + 3 * v)) + 8 * Math.sin(41 * v + Math.sin(2 * u) * 3)
        : 9 * Math.sin(89 * v) + 5 * Math.sin(64 * v + u);
      const value = Math.round(211 + fiber + pore * (wood ? 34 : 20));
      pixels.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  model.traverse(part => {
    if (part.material !== material) return;
    const { position: p, normal: n } = part.geometry.attributes;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const top = Math.abs(n.getY(i)) > .6;
      uv[2 * i] = (top ? x : y) * .44;
      uv[2 * i + 1] = (top ? z : x + z) * .72;
    }
    part.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  });
  material.map = map;
  material.bumpMap = map;
  material.bumpScale = wood ? .009 : .003;
}
