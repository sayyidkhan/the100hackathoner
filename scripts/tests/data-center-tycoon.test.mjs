import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../../public/landing/vendor/three.module.js';
import { createArtifact as web } from '../../public/landing/artifacts/data-center-tycoon.js';
import { createArtifact as mobile } from '../../public/landing/artifacts/data-center-rivals.js';

// The only browser surface required for a geometry test is counter text.
function createModel(factory) {
  const original = globalThis.document;
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'canvas');
      const context = { clearRect() {}, beginPath() {}, roundRect() {}, fill() {}, stroke() {}, fillText() {} };
      return { getContext: () => context };
    },
  };
  try {
    return factory(THREE);
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
}

test('web campus shows the power trade-off and keeps both pans level', () => {
  const model = createModel(web);
  assert.equal(model.userData.displayBase, false);
  assert.equal(model.getObjectByName('mobile-control'), undefined);
  const beam = model.getObjectByName('power-balance');
  const pans = beam.children.filter(part => part.isGroup);
  assert.equal(pans.length, 2);
  const angles = [];
  for (const t of [0, 4]) {
    model.userData.animate(t);
    model.updateMatrixWorld(true);
    angles.push(beam.rotation.z);
    for (const pan of pans) {
      const up = new THREE.Vector3(0,1,0).transformDirection(pan.matrixWorld);
      assert.ok(Math.abs(up.y - 1) < 1e-6);
    }
    assert.equal(model.getObjectByName('tycoon-revenue').userData.earnedCents, t * 12000);
  }
  assert.ok(angles[0] * angles[1] < 0);
});

test('two live campuses preserve income, comparison and reset across both themes', () => {
  const model = createModel(mobile);
  assert.equal(model.userData.displayBase, false);
  assert.equal(model.getObjectsByProperty('name', 'mobile-control').length, 2);
  assert.equal(model.getObjectsByProperty('name', 'roof-turbine').length, 3);
  assert.equal(model.getObjectsByProperty('name', 'game-revenue-counter').length, 2);
  const counters = ['cobalt','vermilion'].map(name =>
    model.getObjectByName(name+'-data-center').getObjectByName('tycoon-revenue').userData);
  const bars = ['blue','red'].map(name => model.getObjectByName(name+'-performance').children[1]);
  const screens = model.getObjectsByProperty('name','game-revenue-counter').map(plate =>
    plate.children.find(o => o.material.map).material.map);
  for (let frame=660; frame<780; frame++) {
    model.userData.animate(frame/60);
    assert.equal(screens[0].version,screens[1].version,'both signs refresh in the same frame');
  }
  model.userData.showStill();
  assert.ok(counters[0].earnedCents > counters[1].earnedCents);
  assert.ok(bars[0].scale.x > bars[1].scale.x);
  let last = [0, 0];
  for (let t=0; t<=24; t+=.25) {
    if (t === 12) model.userData.setTheme('dark');
    model.userData.animate(t);
    const totals = counters.map(c => c.earnedCents);
    for (let i=0; i<2; i++) assert.ok(totals[i] >= last[i]);
    if (t === 6 || t === 18) {
      assert.equal(totals[0] > totals[1], t === 6);
      assert.equal(bars[0].scale.x > bars[1].scale.x, t === 6);
    }
    last = totals;
  }
  model.userData.animate(0);
  assert.deepEqual(counters.map(c => c.earnedCents), [0,0]);
  model.updateMatrixWorld(true);
  model.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite), node.name));
});
