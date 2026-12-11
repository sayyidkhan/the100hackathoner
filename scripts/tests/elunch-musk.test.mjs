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
