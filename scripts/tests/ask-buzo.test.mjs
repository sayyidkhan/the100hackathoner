import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/landing/vendor/three.module.js';
import {createArtifact,itineraryMoment,ITINERARY_CYCLE} from '../../public/landing/artifacts/ask-buzo.js';

test('itinerary holds each destination, crossfades lights and wraps to the café',()=>{
  const venues=['cafe','concert','rooftop','fallback'];
  const model=createArtifact(THREE);
  assert.equal(model.userData.displayBase,false);
  assert.equal(model.userData.framingPoints.every(p=>p.toArray().every(Number.isFinite)),true);
  const lights=venues.map(name=>model.getObjectByName('venue-light-'+name).children[0]);
  for(const theme of ['light','dark']){
    model.userData.setTheme(theme);
    venues.forEach((name,i)=>{
      model.userData.animate(i*6);
      assert.equal(model.userData.itinerary.venue,name);
      assert.equal(lights[i].intensity,Math.max(...lights.map(l=>l.intensity)));
      assert.equal(itineraryMoment(i*6+4).weights[i],.5);
    });
  }
  assert.deepEqual(itineraryMoment(0),itineraryMoment(ITINERARY_CYCLE));
  const marker=model.getObjectByName('itinerary-progress').children[0];
  for(const t of [0,2,6,8,12,14,18,20,24]){
    model.userData.animate(t-.001);
    const before=marker.position.clone();
    model.userData.animate(t+.001);
    assert.ok(before.distanceTo(marker.position)<.001, 'continuous route at '+t+'s');
  }
  for(let t=0;t<ITINERARY_CYCLE;t+=.125){
    model.userData.animate(t);
    const point=marker.position.clone();
    assert.ok(Math.abs(point.x)<3.3 && Math.abs(point.z)<2.55 && point.y>.25);
    model.userData.animate(t+ITINERARY_CYCLE);
    assert.ok(point.distanceTo(marker.position)<1e-6);
  }
});

test('evening lights follow the same journey and restore the daylight palette',()=>{
  const model=createArtifact(THREE);
  const {animate,setTheme}=model.userData;
  const glow=model.getObjectByName('ask-buzo-evening-glow');
  const materials=new Map();
  model.traverse(o=>{ if(o.material?.name)materials.set(o.material.name,o.material); });
  const snapshot=()=>[...materials.values()].map(m=>[m.color.getHex(),m.emissive.getHex(),m.emissiveIntensity]);
  const marker=model.getObjectByName('itinerary-progress').children[0];
  animate(9);
  const daylight=snapshot(),position=marker.position.clone();
  assert.equal(glow.visible,false);
  setTheme('dark');
  assert.equal(glow.visible,true);
  assert.ok(materials.get('ask-buzo-route').emissiveIntensity>1);
  assert.ok(materials.get('ask-buzo-moon').emissiveIntensity>1);
  assert.ok([...glow.geometry.attributes.bulbPosition.array].every(Number.isFinite));
  for(const t of [0,3.5,6,12,18,22,ITINERARY_CYCLE]){
    animate(t);
    const weights=glow.material.uniforms.stopMix.value.toArray();
    assert.deepEqual(weights,itineraryMoment(t).weights);
    animate(t);
    assert.deepEqual(glow.material.uniforms.stopMix.value.toArray(),weights);
  }
  animate(9);
  setTheme('light');
  assert.equal(glow.visible,false);
  assert.deepEqual(snapshot(),daylight);
  assert.deepEqual(marker.position,position);
});
