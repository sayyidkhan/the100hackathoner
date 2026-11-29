import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/landing/vendor/three.module.js';
import { createArtifact } from '../../public/landing/artifacts/serverpocalypse.js';
import { RUNWAY } from '../../public/landing/artifacts/serverpocalypse-layout.js';

test('scouting back restores both the home camera and the fog opening while the battle is paused', () => {
  const model = createArtifact(THREE);
  const route = model.userData.scoutRoute;
  const fog = model.getObjectByName('terrain-fog-of-war').material.uniforms;
  function snapshot(position) {
    route.setPosition(position);
    return { target: route.shot.target.toArray(), scout: fog.scout.value.toArray(), time: fog.clockTime.value };
  }
  model.userData.animate(4);
  const home = snapshot(0);
  const stops = [RUNWAY.homeX, RUNWAY.coolingX, RUNWAY.frontX, RUNWAY.relayX, RUNWAY.enemyX];
  for (const [index, x] of stops.entries()) {
    const view = snapshot(index / (stops.length - 1));
    assert.ok(Math.abs(view.target[0] - x) < 1);
    assert.ok(Math.abs(view.scout[0] - x) < .01);
    assert.equal(view.time, home.time);
  }
  // Moving only the camera would leave the physical bases clustered at the old origin.
  const reactor = model.getObjectByName('reactor-spill');
  const racks = model.getObjectByName('server-cooling-spill');
  assert.ok(reactor.position.x - racks.position.x > 28);
  assert.ok(Math.abs(reactor.position.x - RUNWAY.enemyX) < .5);
  assert.ok(Math.abs(racks.position.x - RUNWAY.homeX) < .5);
  assert.deepEqual(snapshot(0), home);
});

test('a flythrough from any stop reaches the enemy, returns home, and finishes', () => {
  const route = createArtifact(THREE).userData.scoutRoute;
  for (const start of [0, .25, .5, .75, 1]) {
    assert.equal(route.flythroughPosition(0, start), start);
    const positions = Array.from({ length: 600 }, (_, i) => route.flythroughPosition(i / 10, start));
    const stop = positions.indexOf(null);
    assert.ok(stop > 0);
    const path = positions.slice(0, stop);
    if (start === 0) assert.ok(stop / 10 > 40 && stop / 10 < 50);
    assert.equal(Math.max(...path), 1);
    assert.ok(path.every(position => position >= 0 && position <= 1));
    assert.ok(path.at(-1) < .001);
    assert.ok(positions.slice(stop).every(position => position === null));
  }
});

test('the tour frames the enemy reactor through all six grunt hits before returning home', () => {
  const battle = createArtifact(THREE).userData;
  const { counterattack, scoutRoute } = battle;
  const launchedAt = 3;
  assert.equal(counterattack.launch(launchedAt), true);
  const cameraAt = seconds => scoutRoute.flythroughPosition(seconds, 0, counterattack.flight);
  assert.equal(cameraAt(0), 0);
  let health = 20;
  const hits = [];
  for (let frame = 0; frame <= 24 * 60; frame++) {
    const seconds = frame / 60;
    battle.animate(launchedAt + seconds);
    if (battle.offenseState.health === health) continue;
    assert.equal(cameraAt(seconds), 1);
    health = battle.offenseState.health;
    hits.push(health);
  }
  assert.deepEqual(hits, [19, 18, 17, 16, 15, 14]);
  assert.equal(cameraAt(counterattack.flight.lastHit + 2), 1);
  assert.ok(cameraAt(counterattack.flight.lastHit + 5) < 1);
  assert.equal(cameraAt(60), null);
});
