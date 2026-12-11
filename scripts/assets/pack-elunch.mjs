// Run after the Blender export. The browser only reads the packed result.
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const root = new URL('../../', import.meta.url);
const scene = JSON.parse(await readFile(new URL('output/elunch-musk/rebuild/web-source.json', root)));
await MeshoptSimplifier.ready;
const blocks = [];
let length = 0, triangles = 0;
function append(values) {
  const padding = (4 - length % 4) % 4;
  blocks.push(Buffer.alloc(padding), Buffer.from(values.buffer, values.byteOffset, values.byteLength));
  length += padding + values.byteLength;
  return [length - values.byteLength, values.length];
}

for (const [i, src] of scene.parts.entries()) {
  const { positions, normals, indices, colors, uvs, neckBlend, ...part } = src;
  let faces = Uint32Array.from(indices);
  if (faces.length > 6000) {
    const fraction = part.name === 'portrait' ? .20 : .13;
    const target = 3 * Math.floor(faces.length / 3 * fraction);
    [faces] = MeshoptSimplifier.simplify(faces, Float32Array.from(positions), 3, target, .007);
  }
  triangles += faces.length / 3;
  const [remap, count] = MeshoptSimplifier.compactMesh(faces);
  const attributes = {};
  function pack(name, input, size, Type = Float32Array, scale = 1) {
    const output = new Type(count * size);
    for (let old = 0; old < remap.length; old++) {
      const vertex = remap[old];
      if (vertex === 0xffffffff) continue;
      for (let j = 0; j < size; j++) {
        const value = input[old * size + j];
        output[vertex * size + j] = scale === 1 ? value : Math.round(value * scale);
      }
    }
    attributes[name] = append(output);
  }
  pack('position', positions, 3);
  pack('normal', normals, 3, Int16Array, 32767);
  if (colors.length) pack('color', colors, 3, Uint8Array, 255);
  if (neckBlend.length) pack('neckBlend', neckBlend, 1, Uint8Array, 255);
  if (uvs.length) pack('uv', uvs, 2);
  else if (['shirt','apron','white','counter','wall','tile'].includes(part.name)) {
    const uv = new Float32Array(positions.length / 3 * 2);
    const density = ['shirt','apron','white'].includes(part.name) ? 8 : 1.5;
    for (let v = 0; v < uv.length / 2; v++) {
      const k = 3 * v, top = Math.abs(normals[k+1]) > .7, side = !top && Math.abs(normals[k]) > .7;
      uv[2*v] = positions[k + (side ? 2 : 0)] * density;
      uv[2*v+1] = positions[k + (top ? 2 : 1)] * density;
    }
    pack('uv', uv, 2);
  }
  if (count >= 65536) throw new Error('Batch exceeds 16-bit indices: ' + part.name);
  if (part.texture) {
    const texture = part.texture.replace(/\.png$/, '.webp');
    await sharp(new URL('public' + part.texture, root).pathname).resize({width:1024, withoutEnlargement:true})
      .webp({quality:88}).toFile(new URL('public' + texture, root).pathname);
    part.texture = texture;
  }
  scene.parts[i] = { ...part, attributes, index: append(Uint16Array.from(faces)) };
}
const header = Buffer.from(JSON.stringify(scene));
const prefix = Buffer.alloc(4 + Math.ceil(header.length / 4) * 4);
prefix.writeUInt32LE(header.length);
header.copy(prefix, 4);
const packed = gzipSync(Buffer.concat([prefix, ...blocks]), {level:9});
await writeFile(new URL('public/landing/artifacts/elunch-kitchen-v1.bin', root), packed);
console.log(triangles + ' triangles, ' + packed.length + ' compressed bytes');
