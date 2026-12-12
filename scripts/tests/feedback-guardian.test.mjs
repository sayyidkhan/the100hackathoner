import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/landing/vendor/three.module.js';
import { createArtifact as feedback } from '../../public/landing/artifacts/bryan-feedback.js';
import { createArtifact as guardian } from '../../public/landing/artifacts/guardian-agent.js';

function checkFraming(model) {
  assert.equal(model.userData.displayBase, false);
  assert.equal(model.userData.autoOrbit, false);
  assert(model.userData.framingPoints.every(p => p.toArray().every(Number.isFinite)));
  assert(Math.abs(new THREE.Box3().setFromObject(model).min.y) < .001);
  model.traverse(part => {
    if (!part.isMesh || !part.material.bumpMap) return;
    const {position,uv}=part.geometry.attributes;
    assert.equal(uv.count,position.count);
    assert(uv.array.every(Number.isFinite));
  });
}

test('Bryan keeps three feedback cards and the report clear of the visor', () => {
  const model = feedback(THREE);
  checkFraming(model);
  for (let t=0;t<12;t+=.25) {
    model.userData.animate(t);
    model.updateMatrixWorld(true);
    const visor = model.getObjectByName('bryan').position.clone().add(new THREE.Vector3(0,.76,.55));
    for (const id of ['spoken-feedback','event-rating','follow-up','insights-panel']) {
      const panel = new THREE.Box3().setFromObject(model.getObjectByName(id));
      assert(panel.distanceToPoint(visor)>.48);
    }
  }
});

test('Guardian lights one matching tray per decision and resets for the next request', () => {
  const model = guardian(THREE);
  checkFraming(model);
  const lights=[0,1,2].map(i=>model.getObjectByName('tray-light-'+i));
  const slip=model.getObjectByName('routed-decision');
  for(const theme of ['light','dark']){
    model.userData.setTheme(theme);
    for(const i of [2,0,1,0]){
      model.userData.animate(6*i);
      assert(lights.every(g=>g.children[0].intensity===0));
      assert.equal(slip.visible,false);
      model.userData.animate(6*i+5);
      assert.equal(slip.visible,true);
      assert.equal(lights.filter(g=>g.children[0].intensity>0).length,1);
      assert(lights[i].children[0].intensity>0);
      assert(Math.abs(slip.position.x-lights[i].position.x)<.01);
      assert.equal(model.getObjectByName('human-handoff-ring').visible,i===2);
    }
  }
});
