import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../public/landing/vendor/three.module.js';
import { readFile } from 'node:fs/promises';
import { createArtifact, prepareArtifact } from '../../public/landing/artifacts/elunch-musk.js';

const packed = await readFile(new URL('../../public/landing/artifacts/elunch-kitchen-v1.bin', import.meta.url));
await prepareArtifact(async () => new Response(packed));

test('web kitchen stays within the download and geometry budgets', () => {
  const meshes = createArtifact(T).children.filter(o => o.isMesh);
  assert.ok(packed.length < 1_500_000);
  assert.ok(meshes.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3, 0) < 100_000);
});

test('steam rises from the presented meal and freezes at a fixed playback time', () => {
  const model = createArtifact(T), wisp = model.getObjectByName('meal-steam-0');
  const initial = wisp.position.clone();
  model.userData.animate(.5);
  assert.ok(wisp.position.y > initial.y && wisp.material.opacity > 0);
  const frozen = wisp.position.clone();
  model.userData.animate(.5);
  assert.ok(wisp.position.equals(frozen));
});

test('native rebuild is complete, finite and bounded for the interactive viewer', () => {
  const model = createArtifact(T);
  assert.equal(model.userData.mealCount, 4);
  assert.match(model.userData.source, /anatomical/);
  assert.ok(model.userData.nativeObjects.includes('Anatomical chef · editable body cage'));
  assert.equal(model.userData.nativeObjects.filter(n => /^(Presented|Prepared) lunch base/.test(n)).length, 4);
  assert.ok(model.children.length < 35, 'Batch the scene by physical surface');
  for (const object of model.children.filter(o => o.isMesh)) {
    const p = object.geometry.attributes.position;
    assert.ok(p.count > 0);
    for (const attribute of Object.values(object.geometry.attributes)) {
      assert.equal(attribute.count, p.count);
      assert.ok(Array.from(attribute.array).every(Number.isFinite), object.name);
    }
    assert.ok(Array.from(object.geometry.index.array).every(i => i >= 0 && i < p.count));
  }
  const bounds = new T.Box3().setFromObject(model);
  assert.ok(bounds.min.y >= -2.0 && bounds.min.y < -1 && bounds.max.y < 5.0);
  assert.ok(bounds.getSize(new T.Vector3()).x < 6.6);
});

test('both trouser cuffs reach the clogs, and the soles stand on the kitchen plinth', () => {
  const model = createArtifact(T);
  const coords = name => model.getObjectByName('elunch-' + name).geometry.attributes.position;
  function heights(name, side) {
    const p = coords(name), y = [];
    for (let i = 0; i < p.count; i++) if (Math.sign(p.getX(i)) === side) y.push(p.getY(i));
    assert.ok(y.length);
    return [Math.min(...y), Math.max(...y)];
  }
  for (const side of [-1, 1]) {
    const [sole, welt] = heights('outsole', side);
    const [upper, collar] = heights('clogs', side);
    const [cuff, waist] = heights('trousers', side);
    assert.ok(Math.abs(sole - (model.userData.groundLevel + .20)) < .005);
    assert.ok(upper <= welt && cuff <= collar && cuff > welt);
    assert.ok(waist >= 1.65 && waist < 1.8);
    const framing = model.userData.orbitFraming(side * Math.PI / 2);
    assert.ok(Math.min(...framing.points.map(p => p.y)) <= sole);
  }
  assert.equal(model.userData.orbitFraming(.04).targetY, 2.85);
});

test('the packed furniture leaves working space behind and in front of the chef', () => {
  const model = createArtifact(T);
  const geometry = name => model.getObjectByName('elunch-' + name).geometry;
  function box(name, include = () => true) {
    const bounds = new T.Box3(), p = new T.Vector3(), pos = geometry(name).attributes.position;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      if (include(p)) bounds.expandByPoint(p);
    }
    assert.ok(!bounds.isEmpty(), name);
    return bounds;
  }

  // The exporter batches by material. The wide stone slab extends beyond
  // the oven, while the shelves are the only oak pieces above shoulder height.
  const slab = box('counter', p => Math.abs(p.x) > 3);
  const cabinets = box('cabinet');
  const shelves = box('oak', p => p.y > 2.8);
  const wall = box('wall');
  const rearCabinets = box('rear-cabinet');
  const pantryGlass = box('vessel-glass');
  const rearCounter = box('counter', p => p.x < -2.9 && p.z < -1);
  assert.ok(box('shirt').min.z - rearCounter.max.z > .7, 'clear aisle at the rear worktop');
  assert.ok(slab.min.z - wall.max.z > 3, 'room between worktop and rear wall');

  const obstacles = [slab, cabinets, wall, shelves, rearCounter, rearCabinets, pantryGlass].map(b => b.clone().expandByScalar(.20));
  const tri = new T.Triangle();
  for (const name of ['skin', 'portrait', 'shirt', 'apron', 'white', 'trousers', 'clogs', 'outsole']) {
    const { attributes: { position }, index } = geometry(name);
    for (let i = 0; i < index.count; i += 3) {
      tri.a.fromBufferAttribute(position, index.getX(i));
      tri.b.fromBufferAttribute(position, index.getX(i + 1));
      tri.c.fromBufferAttribute(position, index.getX(i + 2));
      // White also contains the ceramics, and apron shares a finish with the shelf bowl.
      if (name === 'white' && (tri.a.y < 3 || Math.abs(tri.a.x) > 1)) continue;
      if (name === 'apron' && Math.abs(tri.a.x) > 1) continue;
      assert.ok(obstacles.every(b => !b.intersectsTriangle(tri)), name + ' needs clearance');
    }
  }
  // Even in profile the shelves should read as being behind the figure.
  assert.ok(box('shirt').min.z - shelves.max.z > .8);
  assert.ok(cabinets.min.z - box('outsole').max.z > .5);
});

test('the back counter carries the original artwork’s pantry and appliance details', () => {
  const model = createArtifact(T);
  const objects = new Set(model.userData.nativeObjects);
  for (const name of [
    'Rear worktop', 'Electric kettle', 'Kettle loop handle', 'Clasp pantry jar',
    'Stoppered shelf bottle', 'Hollow ceramic bowl', 'Pepper mill', 'Knife block',
  ]) assert.ok(objects.has(name), name);
  const glass = model.getObjectByName('elunch-vessel-glass');
  assert.ok(glass.material.transparent && !glass.material.depthWrite);
  assert.equal(glass.material.transmission, 0);
});

test('painted anatomical skin receives its albedo once, without a second tint', () => {
  const model = createArtifact(T), skin = model.getObjectByName('elunch-skin');
  assert.ok(skin.geometry.attributes.color);
  assert.equal(skin.material.color.getHex(), 0xffffff);
  assert.equal(skin.material.map, null);
  assert.ok(skin.material.isMeshPhysicalMaterial);
  const colors = skin.geometry.attributes.color.array.slice();
  model.userData.setTheme('dark');
  model.userData.setTheme('light');
  assert.deepEqual(skin.geometry.attributes.color.array, colors);
  assert.equal(skin.material.color.getHex(), 0xffffff);
});

test('theme and motion controls preserve geometry and restore the light palette', () => {
  const model = createArtifact(T);
  const meshes = model.children.filter(o => o.isMesh);
  const before = meshes.map(o => ({ color: o.material.color.getHex(), position: o.position.toArray() }));
  model.userData.setTheme('dark');
  for (const t of [0, 5, 100, NaN]) model.userData.animate(t);
  model.userData.setTheme('light');
  meshes.forEach((o, i) => {
    assert.equal(o.material.color.getHex(), before[i].color);
    assert.deepEqual(o.position.toArray(), before[i].position);
  });
});

test('artist portrait keeps valid UV seams and a colour-correct texture', () => {
  const model = createArtifact(T), portrait = model.getObjectByName('elunch-portrait');
  assert.ok(portrait, 'Use the sculpted portrait rather than the previous generic head');
  assert.equal(portrait.geometry.attributes.uv.count, portrait.geometry.attributes.position.count);
  assert.equal(portrait.material.map.colorSpace, T.SRGBColorSpace);
  assert.equal(portrait.material.color.getHex(), 0xffffff);
  assert.match(model.userData.source, /PrintedReality/);
});

test('kitchen finishes keep their grain and share the baked contact atlas', () => {
  const model = createArtifact(T);
  const surface = name => model.getObjectByName('elunch-' + name);
  const atlas = surface('counter').material.aoMap;
  assert.equal(atlas.channel, 1);
  assert.equal(atlas.image.data.length, 512 * 512);
  assert.ok(atlas.image.data.some(value => value < 100), 'missing contact shadows');
  for (const name of ['counter', 'wall', 'tile', 'oak']) {
    const { geometry, material } = surface(name);
    assert.equal(material.aoMap, atlas);
    assert.ok(material.map && material.bumpMap);
    const uv = geometry.attributes.uv1.array;
    assert.ok(uv.every(value => value >= 0 && value <= 1), name);
    assert.ok(uv.some(value => value < .99), name);
  }
  for (const name of ['chicken', 'green', 'ceramic', 'citrus', 'herb']) {
    const { geometry, material } = surface(name);
    assert.equal(material.color.getHex(), 0xffffff);
    assert.ok(geometry.attributes.color, name);
  }
  assert.ok(surface('glass').material.clearcoat > 0);
  assert.ok(surface('lamp').children.some(child => child.isPointLight));
});

test('prep board rests on the island and leaves the meals clear', () => {
  const model = createArtifact(T);
  const vertices = model.getObjectByName('elunch-oak').geometry.attributes.position;
  const board = new T.Box3();
  for (let i = 0; i < vertices.count; i++) {
    const point = new T.Vector3().fromBufferAttribute(vertices, i);
    if (point.z > 0 && point.y > 1) board.expandByPoint(point);
  }
  const counter = new T.Box3().setFromObject(model.getObjectByName('elunch-counter'));
  assert.ok(Math.abs(board.min.y - counter.max.y) < .001);
  const citrus = new T.Box3().setFromObject(model.getObjectByName('elunch-citrus'));
  assert.ok(Math.abs(citrus.min.y - board.max.y) < .005);
  assert.ok(citrus.min.x > board.min.x && citrus.max.x < board.max.x);
  const meals = new T.Box3().setFromObject(model.getObjectByName('elunch-rice'));
  assert.ok(board.max.x < meals.min.x);
});

async function portraitSampler(head) {
  const { default: sharp } = await import('sharp');
  const image = new URL('../../public/landing/assets/projects/086-elunch-portrait-printedreality.webp', import.meta.url);
  const { data, info } = await sharp(image.pathname).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // Sample the actual packed triangles. A flipped UV set or a stale neutral
  // portrait can have valid indices while missing the artwork's expression.
  return function sample(x, y) {
    const ray = new T.Raycaster(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1));
    const [hit] = ray.intersectObject(head);
    assert.ok(hit);
    const col = Math.floor(hit.uv.x * info.width);
    const row = Math.floor((1 - hit.uv.y) * info.height);
    const start = (row * info.width + col) * info.channels;
    return { z: hit.point.z, green: data[start+1], rgb: data.subarray(start, start+3) };
  };
}

test('both grips stay compact from the front and side with thumbs on the rim', () => {
  const pos = createArtifact(T).getObjectByName('elunch-skin').geometry.attributes.position;
  for (const side of [-1, 1]) {
    const grip = new T.Box3(), thumb = new T.Box3();
    for (let i = 0; i < pos.count; i++) {
      const p = new T.Vector3().fromBufferAttribute(pos, i);
      p.x *= side;
      if (p.x <= 0 || p.z < .15) continue;
      // Measure the palm and fingers within the tray base. The forearm
      // also extends inside the rim when the wrist turns toward the dish.
      if (p.x < .58) grip.expandByPoint(p);
      if (p.y > 2.31 && p.z > .45) thumb.expandByPoint(p);
    }
    // Leave the centre of the 1.235-wide dish clear and limit how far
    // the palm and fingertips spread along its depth in profile.
    assert.ok(grip.min.x > .26 && grip.min.x < .36, 'reach beneath the dish');
    assert.ok(grip.max.z - grip.min.z < .34, 'side silhouette');
    assert.ok(thumb.min.x > .56 && thumb.min.x < .64 && thumb.max.y > 2.35, 'thumb contact');
  }
});

test('the packed wrists retain volume and the four fingers support each side of the dish', () => {
  const skin = createArtifact(T).getObjectByName('elunch-skin');
  const vertical = (x, z, up) => new T.Raycaster(
    new T.Vector3(x, up ? 1.85 : 2.8, z),
    new T.Vector3(0, up ? 1 : -1, 0),
  ).intersectObject(skin)[0]?.point.y;
  for (const side of [-1, 1]) {
    for (const z of [.26, .32, .38]) {
      const x = side * (.973 - .205 * (z + .584));
      assert.ok(vertical(x, z, false) - vertical(x, z, true) > .13, 'collapsed wrist');
    }
    // Sample a cross section below the tray, away from the webbing.
    let fingers = 0, inside = false;
    for (let i = 0; i < 96; i++) {
      const hit = vertical(side * .43, .38 + .005 * i, true) !== undefined;
      if (hit && !inside) fingers++;
      inside = hit;
    }
    assert.equal(fingers, 4, 'distinct finger silhouettes under the tray');
  }
});

test('the collar covers the lower neck and both sleeves have bound hems', () => {
  const model = createArtifact(T);
  const surfaces = ['skin', 'shirt', 'shirt-seam'].map(name => model.getObjectByName('elunch-' + name));
  const front = (x, y) => new T.Raycaster(
    new T.Vector3(x, y, 0), new T.Vector3(0, 0, -1),
  ).intersectObjects(surfaces)[0]?.object.name;
  for (const x of [-.14, -.07, 0, .07, .14]) {
    for (const y of [2.88, 2.90, 2.915]) assert.equal(front(x, y), 'elunch-shirt');
    assert.equal(front(x, 3.01), 'elunch-skin');
  }
  assert.equal(model.userData.nativeObjects.filter(name => name.startsWith('Cotton sleeve hem')).length, 2);
});

test('contact shadows vary across the neck, sleeves and hands independently of skin colour', () => {
  const { position, shade } = createArtifact(T).getObjectByName('elunch-skin').geometry.attributes;
  assert.equal(shade.count, position.count);
  const regions = [[], [], []];
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(position.getX(i)), y = position.getY(i), z = position.getZ(i);
    if (y > 2.98 && x < .18 && z > -.71) regions[0].push(shade.getX(i));
    if (x > .8 && y < 2.4) regions[1].push(shade.getX(i));
    if (z > .41) regions[2].push(shade.getX(i));
  }
  for (const values of regions) {
    assert.ok(Math.max(...values) - Math.min(...values) > .25);
  }
});

test('the anatomical neck, arms and hands match the portrait midtones', async () => {
  const model = createArtifact(T);
  const portrait = model.getObjectByName('elunch-portrait');
  const skin = model.getObjectByName('elunch-skin');
  const sample = await portraitSampler(portrait);
  const patches = [[0,3.705], [-.102,3.69], [.102,3.69], [-.16,3.455], [.16,3.455], [-.17,3.395], [.17,3.395]];
  const face = [];
  for (const [x,y] of patches) {
    for (const dx of [-.016,0,.016]) for (const dy of [-.016,0,.016]) face.push(sample(x+dx,y+dy).rgb);
  }
  const median = [0,1,2].map(c => face.map(rgb => rgb[c]).sort((a,b) => a-b)[Math.floor(face.length/2)]);
  const { position, color } = skin.geometry.attributes;
  const regions = { neck: [], left: [], right: [], hands: [] };
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const rgb = new T.Color().fromBufferAttribute(color, i).convertLinearToSRGB().toArray();
    if (y > 2.98 && Math.abs(x) < .18) regions.neck.push(rgb);
    if (Math.abs(x) > .77 && y > 2.06 && y < 2.38) regions[x < 0 ? 'left' : 'right'].push(rgb);
    if (z > .15 && Math.abs(x) < .7) regions.hands.push(rgb);
  }
  for (const [region, samples] of Object.entries(regions)) {
    assert.ok(samples.length, region);
    median.forEach((target,c) => {
      const mean = 255 * samples.reduce((sum,rgb) => sum + rgb[c],0) / samples.length;
      assert.ok(Math.abs(mean-target) < 8, region + ' skin tone differs from the face');
    });
  }
  assert.equal(skin.material.roughness, portrait.material.roughness);
  assert.equal(skin.material.specularIntensity, portrait.material.specularIntensity);
});

test('the fitted smile and eyes line up with the web texture after simplification', async () => {
  const sample = await portraitSampler(createArtifact(T).getObjectByName('elunch-portrait'));
  for (const x of [-.132, .132]) {
    assert.ok(sample(x, 3.57).green + 45 < sample(x, 3.495).green, 'iris above cheek');
  }
  // Follow the actual recess between the lips as the head pitch changes.
  const upper = sample(0, 3.30), lower = sample(0, 3.25);
  const smile = [3.27, 3.275, 3.28, 3.285, 3.29].map(y => sample(0, y))
    .reduce((a, b) => a.z < b.z ? a : b);
  assert.ok(smile.z < Math.min(upper.z, lower.z) - .01, 'opening recessed between lips');
  assert.ok(smile.green > Math.max(upper.green, lower.green) + 20, 'visible teeth');
});

test('the neck blend leaves the chin texture intact', () => {
  const portrait = createArtifact(T).getObjectByName('elunch-portrait');
  const { position, normal, neckBlend } = portrait.geometry.attributes;
  let chin = 0, neck = 0;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > 3.14) continue;
    // Include only the visible face of the chin. The underside tapers into the neck.
    if (position.getZ(i) > -.44 && Math.abs(position.getX(i)) < .07 && normal.getZ(i) > .4) {
      assert.ok(neckBlend.getX(i) < .05, 'the chin should retain its stubble');
      chin++;
    }
    if (position.getZ(i) < -.65 && neckBlend.getX(i) > .7) neck++;
  }
  assert.ok(chin > 0 && neck > 0, 'sample both sides of the transition');
});
