import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../public/landing/vendor/three.module.js';
import { createArtifact } from '../../public/landing/artifacts/elunch-musk.js';

test('native rebuild is complete, finite and bounded for the interactive viewer', () => {
  const model = createArtifact(T);
  assert.equal(model.userData.mealCount, 4);
  assert.match(model.userData.source, /anatomical/);
  assert.ok(model.userData.nativeObjects.includes('Anatomical chef · editable body cage'));
  assert.equal(model.userData.nativeObjects.filter(n => /^(Presented|Prepared) lunch base/.test(n)).length, 4);
  assert.ok(model.children.length < 35, 'Batch the scene by physical surface');
  for (const object of model.children) {
    const p = object.geometry.attributes.position;
    assert.ok(p.count > 0);
    for (const attribute of Object.values(object.geometry.attributes)) {
      assert.equal(attribute.count, p.count);
      assert.ok(Array.from(attribute.array).every(Number.isFinite), object.name);
    }
    assert.ok(Array.from(object.geometry.index.array).every(i => i >= 0 && i < p.count));
  }
  const bounds = new T.Box3().setFromObject(model);
  assert.ok(bounds.min.y >= -.02 && bounds.max.y < 5.0);
  assert.ok(bounds.getSize(new T.Vector3()).x < 6.6);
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
  const before = model.children.map(o => ({ color: o.material.color.getHex(), matrix: o.matrix.toArray() }));
  model.userData.setTheme('dark');
  for (const t of [0, 5, 100, NaN]) model.userData.animate(t);
  model.userData.setTheme('light');
  model.children.forEach((o, i) => {
    assert.equal(o.material.color.getHex(), before[i].color);
    assert.deepEqual(o.matrix.toArray(), before[i].matrix);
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
