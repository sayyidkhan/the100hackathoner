import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/landing/vendor/three.module.js';
import { createArtifact } from '../../public/landing/artifacts/serverpocalypse.js';

test('the exhibit renders confirmed tower hits, creep losses and rack breaches on the same clock', () => {
  const model = createArtifact(THREE);
  const fx = model.getObjectByName('tower-fire');
  const signals = ['laser-core', 'frost-lance', 'lightning-core', 'drone-wreck-sparks', 'creep-health'];
  const seen = new Set();
  let rackHit = false;
  for (let tick = 0; tick <= 12 * 12; tick++) {
    model.userData.animate(tick / 12);
    for (const name of signals) {
      if (model.getObjectByName(name).count > 0) seen.add(name);
    }
    if (model.userData.dcDamage.health < 20 && model.getObjectByName('rack-impact-sparks').visible) rackHit = true;
  }
  assert.deepEqual(seen, new Set(signals));
  assert.ok(rackHit);
  assert.ok(model.userData.creepsStopped > 0);
  model.userData.animate(1000);
  assert.equal(model.userData.dcDamage.health, 0);
  assert.equal(fx.visible, false);
  model.userData.animate(0);
  assert.equal(model.userData.dcDamage.health, 20);
  assert.equal(model.userData.creepsStopped, 0);
  assert.equal(model.getObjectByName('rack-impact-sparks').visible, false);
});
