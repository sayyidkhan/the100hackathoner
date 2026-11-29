import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/landing/vendor/three.module.js';
import { createCounterattack } from '../../public/landing/artifacts/serverpocalypse-counterattack.js';

function setup() {
  const board = new THREE.Group();
  const offense = createCounterattack(THREE, board);
  const hulls = board.getObjectByName('friendly-grunt-hulls');
  const impact = board.getObjectByName('enemy-base-impact');
  return { offense, hulls, impact };
}

test('deploying a pack spends energy, spawns six friendly grunts and follows the newest leader', () => {
  const { offense, hulls } = setup();
  assert.equal(offense.update(47).energy, 248);
  assert.equal(hulls.count, 0);
  assert.equal(offense.update(0).progress, null);
  assert.equal(offense.launch(0), true);
  assert.equal(offense.update(0).energy, 35);
  assert.equal(hulls.count, 6);
  const before = new THREE.Matrix4();
  hulls.getMatrixAt(0, before);
  const marching = offense.update(1.5);
  const after = new THREE.Matrix4();
  hulls.getMatrixAt(0, after);
  assert.ok(after.elements[12] > before.elements[12]);
  assert.ok(marching.progress > 0);
  assert.equal(offense.launch(2.49), false);
  assert.equal(offense.launch(2.5), true);
  assert.equal(offense.update(2.5).progress, 0);
  assert.equal(hulls.count, 12);
  assert.equal(offense.launch(5), true);
  assert.equal(offense.launch(7.5), false);
  assert.equal(offense.stateAt(7.5).energy, 15);
});

test('rival HP, impact geometry and victory use the same arrivals across skips, seeks and restart', () => {
  const { offense, hulls, impact } = setup();
  offense.launch(0);
  const leadHit = offense.update(20);
  assert.equal(leadHit.health, 19);
  assert.equal(leadHit.inFlight, 5);
  assert.equal(hulls.count, 5);
  assert.equal(impact.visible, true);
  const arrived = offense.update(23);
  assert.equal(arrived.health, 14);
  assert.equal(arrived.progress, 1);
  assert.equal(hulls.count, 0);
  assert.equal(impact.visible, false);
  assert.deepEqual(offense.update(20), leadHit);
  for (const time of [2.5, 5, 12.5]) assert.equal(offense.launch(time), true);
  const victory = offense.update(400);
  assert.equal(victory.health, 0);
  assert.equal(victory.defeatedAt, victory.lastHitTime);
  assert.deepEqual(offense.update(victory.defeatedAt), victory);
  assert.equal(offense.launch(401), false);
  offense.reset();
  assert.equal(hulls.count, 0);
  assert.equal(impact.visible, false);
  assert.equal(offense.stateAt(0).energy, 60);
  assert.equal(offense.stateAt(0).sent, 0);
  assert.equal(offense.stateAt(700).health, 20);
  assert.equal(offense.stateAt(700).energy, 250);
});
