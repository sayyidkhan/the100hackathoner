import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../../public/landing/vendor/three.module.js';
import { createArtifact as district } from '../../public/landing/artifacts/gigradar.js';
import { createArtifact as cinema } from '../../public/landing/artifacts/sceneverse.js';

function poseAt(model, time) {
  model.userData.animate(time);
  model.updateMatrixWorld(true);
  const pose = [];
  model.traverse(object => {
    assert.ok(object.matrixWorld.elements.every(Number.isFinite), object.name);
    pose.push(...object.matrixWorld.elements, object.visible);
  });
  return pose;
}

test('Gigradar opens facing the bridge across the canal toward the radar', () => {
  const model = district(THREE);
  poseAt(model, 0);
  assert.equal(model.userData.initialYaw, 0);
  assert.equal(model.userData.autoOrbit, false);
  const world = node => node.getWorldPosition(new THREE.Vector3());
  const dial = world(model.getObjectByName('radar-sweep'));
  const water = model.getObjectByName('entrance-canal').children[0];
  const { innerRadius, outerRadius } = water.geometry.parameters;
  const studs = model.getObjectByName('front-bridge').children.filter(o => o.isMesh).map(world);
  assert.ok(studs[0].z > world(water).z + outerRadius);
  assert.ok(studs.at(-1).z < world(water).z + innerRadius);
  for (const [i, p] of studs.entries()) {
    assert.ok(Math.abs(p.x - dial.x) < .001 && p.z > dial.z);
    if (i) assert.ok(p.z < studs[i - 1].z);
  }
  assert.ok(studs[Math.floor(studs.length / 2)].y > studs[0].y);
});

test('Gigradar stage and route animation are seekable in autoplay and manual steps', () => {
  const model = district(THREE);
  const { setStep, setTheme } = model.userData;
  const lighting = model.getObjectByName('marquee-lighting');
  const route = model.getObjectByName('travelling-signals');
  const initial = poseAt(model, 1);
  const rotation = lighting.children.find(child => child.isMesh).rotation.clone();
  const bead = route.children[0].position.clone();
  poseAt(model, 6.5);
  assert.notDeepEqual(route.children[0].position, bead);
  assert.notDeepEqual(lighting.children.find(child => child.isMesh).rotation, rotation);
  assert.deepEqual(poseAt(model, 1), initial);
  for (let step = 0; step < 4; step++) {
    poseAt(model, step * 5);
    assert.equal(model.userData.story.index, step);
  }
  setStep(2, 20);
  setTheme('dark');
  poseAt(model, 40);
  assert.equal(model.userData.story.index, 2);
  setStep(null, 40);
  setTheme('light');
  poseAt(model, 40);
  assert.equal(model.userData.story.index, 0);
});

test('SceneVerse keeps the viewer seated and synchronizes gestures with the current speaker', () => {
  const model = cinema(THREE);
  const viewer = model.getObjectByName('viewer');
  const seat = viewer.position.clone();
  const first = poseAt(model, 0);
  poseAt(model, 5.8);
  assert.equal(model.getObjectByName('scene-scan').visible, true);
  for (const [name, start] of [['Maya', 7], ['Riven', 14]]) {
    const actor = model.getObjectByName(name);
    const hand = actor.getObjectByName('palm');
    poseAt(model, start + 1);
    const listening = hand.matrixWorld.clone();
    assert.equal(model.userData.story.speaker, 'viewer');
    assert.equal(actor.getObjectByName('reply-wave').visible, false);
    poseAt(model, start + 4);
    assert.equal(model.userData.story.speaker, name.toLowerCase());
    assert.equal(actor.getObjectByName('reply-wave').visible, true);
    assert.ok(!hand.matrixWorld.equals(listening));
    assert.ok(viewer.position.equals(seat));
  }
  assert.deepEqual(poseAt(model, 24), first);
});
