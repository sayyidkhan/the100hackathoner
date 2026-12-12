import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/landing/vendor/three.module.js';
import {createArtifact as cuisine} from '../../public/landing/artifacts/winwincusine.js';
import {createArtifact as tributes} from '../../public/landing/artifacts/shoeobituaries.js';
import {createArtifact as kitchen} from '../../public/landing/artifacts/pestoverflow.js';
import {createArtifact as recycling} from '../../public/landing/artifacts/kitar-go.js';
import {createArtifact as reader} from '../../public/landing/artifacts/instareadr.js';
import {createArtifact as editor} from '../../public/landing/artifacts/structur3.js';

test('reduced motion shows a complete scene without changing the replay sequence', () => {
  for (const [create, check] of [
    [cuisine, m => m.getObjectByName('cuisine-shared-meal').visible &&
      m.getObjectByName('cuisine-screen').userData.state === 'matched'],
    [kitchen, m => m.getObjectByName('pestoverflow-detection-zone').visible &&
      m.userData.story.phase === 'notified'],
    [recycling, m => m.getObjectByName('kitar-bottle').visible &&
      m.getObjectByName('kitar-bottle-scan').visible && !m.userData.story.reward],
    [reader, m => m.userData.story.cards.every(v => v === 1)],
    [editor, m => m.userData.published && m.userData.story.blocks.every(v => v === 1)],
  ]) {
    const model = create(THREE);
    const state = model.userData;
    assert.ok(!check(model));
    const start = structuredClone(state.story);
    for (const time of [0, 7, 21]) {
      state.animate(time);
      state.showStill();
      assert.ok(check(model), state.studioProfile);
    }
    state.animate(0);
    assert.deepEqual(state.story, start);
    assert.ok(!check(model));
  }
});

test('paused and reduced-motion visitors can open each tribute without waiting', () => {
  const state = tributes(THREE, {bake:true}).userData;
  state.showStill();
  assert.equal(state.story.overview, true);
  for (let i = 0; i < 3; i++) {
    state.setStep(i, 7, true);
    state.animate(7);
    const expected = [0, 1, 2].map(j => Number(i === j));
    assert.deepEqual(state.story.openness, expected);
    state.showStill();
    assert.deepEqual(state.story.openness, expected);
  }
  state.setStep(null, 7);
  state.showStill();
  assert.deepEqual(state.story.openness, [1, 1, 1]);
  state.animate(7);
  assert.deepEqual(state.story.openness, [0, 0, 0]);
});

test('the Instareadr phone and secondary screen have separate footprints', () => {
  const model = reader(THREE);
  model.userData.showStill();
  const bounds = name => new THREE.Box3().setFromObject(model.getObjectByName(name));
  assert.ok(bounds('insta-phone').max.x < bounds('insta-display').min.x);
});
