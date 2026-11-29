import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/landing/vendor/three.module.js';
import { createDroneWaves, DC_CONTACT } from '../../public/landing/artifacts/serverpocalypse-waves.js';
import { createCombat } from '../../public/landing/artifacts/serverpocalypse-combat.js';

test('each breach is a full-size nose contact and costs exactly one HP', () => {
  const prototype = new THREE.Group();
  const noseLength = .4;
  prototype.add(new THREE.Mesh(new THREE.OctahedronGeometry(noseLength), new THREE.MeshStandardMaterial()));
  const fleet = new THREE.Group();
  const waves = createDroneWaves(THREE, prototype, fleet);
  const body = fleet.children[0];
  const turret = new THREE.Vector3(), target = new THREE.Vector3();
  const contact = new THREE.Vector3(DC_CONTACT.x, DC_CONTACT.y, DC_CONTACT.z);
  const matrix = new THREE.Matrix4();
  const final = waves.damageAt(1000);
  assert.equal(final.health, 0);
  assert.equal(final.hits, 20);

  // Inspect backwards from the last event. This also exercises skipped frames,
  // rewind, and the second time a particular drone instance reaches the rack.
  let state = final;
  for (let hp = 0; hp < 20; hp++) {
    const time = state.lastHitTime;
    assert.equal(waves.damageAt(time).health, hp);
    const before = waves.damageAt(time - 1e-5);
    assert.equal(before.health, hp + 1);
    waves.advance(time - 1e-5, turret, target);
    let hitIndex = -1;
    for (let i = 0; i < body.count; i++) {
      body.getMatrixAt(i, matrix);
      const tip = new THREE.Vector3(-noseLength, 0, 0).applyMatrix4(matrix);
      if (tip.distanceTo(contact) < .0001) {
        assert.equal(hitIndex, -1);
        assert.ok(new THREE.Vector3().setFromMatrixScale(matrix).x > .75);
        hitIndex = i;
      }
    }
    assert.ok(hitIndex >= 0, 'one incoming drone should touch the server');
    waves.advance(time, turret, target);
    body.getMatrixAt(hitIndex, matrix);
    assert.ok(new THREE.Vector3().setFromMatrixScale(matrix).x < .0001);
    assert.deepEqual(waves.damageAt(time), state);
    state = before;
  }
  assert.deepEqual(waves.damageAt(0), { hits: 0, health: 20, maxHealth: 20, lastHitTime: null, offlineAt: null });
  waves.advance(final.offlineAt, turret, target);
  const frozenFleet = body.instanceMatrix.array.slice();
  waves.advance(1000, turret, target);
  assert.deepEqual(body.instanceMatrix.array, frozenFleet);
  assert.deepEqual(waves.damageAt(1000), final);
});

test('tower hits damage live creeps, frost slows survivors, and a killed creep never leaks', () => {
  const origin = new THREE.Vector3();
  const prototype = new THREE.Group();
  prototype.add(new THREE.Mesh(new THREE.OctahedronGeometry(.4), new THREE.MeshStandardMaterial()));
  const nose = -new THREE.Box3().setFromObject(prototype).min.x;
  const combat = createCombat(THREE, nose, origin);
  const fleet = new THREE.Group();
  const waves = createDroneWaves(THREE, prototype, fleet);
  const body = fleet.children[0], matrix = new THREE.Matrix4();
  function scaleX(slot) {
    body.getMatrixAt(slot, matrix);
    return new THREE.Vector3().setFromMatrixScale(matrix).x;
  }
  assert.deepEqual(waves.advance(0), { laser: null, frost: null, lightning: null, kills: 0 });
  const hitPoints = new Map();
  let destroyed = 0, firstKill, firstSlow;
  const examples = new Set();
  const end = combat.damageAt(1000).offlineAt;
  for (let tick = 0; tick / 12 <= end; tick++) {
    const time = tick / 12;
    const attacks = combat.attacksAt(time);
    for (const name of ['laser', 'frost', 'lightning']) {
      const shot = attacks[name];
      if (shot?.time !== time) continue;
      examples.add(name);
      assert.equal(new Set(shot.hits.map(hit => hit.slot)).size, shot.hits.length);
      for (const [index, hit] of shot.hits.entries()) {
        const creep = combat.creepAt(hit.slot, time);
        assert.equal(creep.life, hit.life);
        const key = hit.slot + '/' + hit.life;
        const previous = hitPoints.get(key) ?? hit.maxHp;
        assert.ok(previous > 0, 'a dead target cannot take another hit');
        const base = name === 'laser' ? 5 : name === 'frost' ? 20 : index === 0 ? 80 : 68;
        assert.equal(hit.hp, Math.max(0, previous - Math.max(1, base - creep.kind.armor)));
        hitPoints.set(key, hit.hp);
        if (index > 0) {
          examples.add(name + '-secondary');
          const delta = hit.position.clone().sub(shot.hits[0].position);
          assert.ok(Math.hypot(delta.x, delta.z) <= 1.35 + 1e-8);
        }
        if (hit.killed) {
          destroyed++;
          firstKill ??= { hit, creep, time };
        } else if (name === 'frost') {
          firstSlow ??= { creep, time };
        }
      }
    }
    assert.equal(attacks.kills, destroyed);
  }
  assert.deepEqual(examples, new Set(['laser','frost','lightning','frost-secondary','lightning-secondary']));
  // A surviving frost target travels at 60% speed during the slow.
  const p = new THREE.Vector3();
  const slowedDistance = combat.positionAt(firstSlow.creep, firstSlow.time + .5, p) - combat.positionAt(firstSlow.creep, firstSlow.time, p);
  assert.ok(Math.abs(slowedDistance - .88 * .60 * .5) < 1e-8);
  // The kill takes effect on the shot boundary, vacates the original slot,
  // and leaves DC HP unchanged when that flight would otherwise arrive.
  const { hit, creep, time } = firstKill;
  waves.advance(time - 1e-6);
  assert.ok(scaleX(hit.slot) > .7);
  waves.advance(time);
  assert.equal(scaleX(hit.slot), 0);
  waves.advance(creep.arrival - 1e-6);
  assert.equal(scaleX(hit.slot), 0);
  assert.equal(waves.damageAt(creep.arrival).health, waves.damageAt(creep.arrival - 1e-6).health);
  assert.equal(combat.creepAt(hit.slot, creep.arrival).life, hit.life + 1);

  const snapshot = waves.advance(end);
  const skipped = createCombat(THREE, nose, origin);
  assert.deepEqual(skipped.attacksAt(end), snapshot);
  assert.deepEqual(waves.advance(0), {laser: null, frost: null, lightning: null, kills: 0});
  assert.deepEqual(waves.advance(end + 100), snapshot);
});
