import test from 'node:test';import assert from 'node:assert/strict';import {raceMoment} from '../../public/landing/artifacts/f1-timing.js';import {createArtifact} from '../../public/landing/artifacts/f1-degens.js';import * as T from '../../public/landing/vendor/three.module.js';
test('buy precedes racing, overtake precedes sale, sale precedes finish',()=>{assert.equal(raceMoment(5).phase,1);assert.equal(raceMoment(5).running,false);assert.equal(raceMoment(15).running,true);assert.ok(raceMoment(17).price>raceMoment(13).price);assert.equal(raceMoment(24).sold,true);assert.ok(raceMoment(24).progress<1);assert.equal(raceMoment(28).progress,1);assert.deepEqual(raceMoment(32),raceMoment(0));});
test('geometry remains finite when seeking and restarting',()=>{const m=createArtifact(T);for(const t of [0,8,16,24,31,32,15,0]){m.userData.animate(t);m.updateMatrixWorld(true);m.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));}let n=0;m.traverse(o=>{if(o.isMesh)n++;});assert.ok(n<80);});

test('cars move during the race and settle after the finish',()=>{const model=createArtifact(T),car=model.getObjectByName('race-car-0');model.userData.animate(8);const start=car.position.clone();model.userData.animate(12);assert.ok(start.distanceTo(car.position)>.5);model.userData.animate(28);const end=car.position.clone();model.userData.animate(30);assert.ok(end.distanceTo(car.position)<1e-8);model.userData.animate(0);const reset=car.position.clone();model.userData.animate(32);assert.ok(reset.distanceTo(car.position)<1e-8);});

test('three independent markets remain visible and ranks match car progress',()=>{const before=raceMoment(0);assert.equal(before.drivers.length,3);assert.ok(before.drivers.every(d=>!d.selected));const bet=raceMoment(5);assert.deepEqual(bet.drivers.filter(d=>d.selected).map(d=>d.id),['07']);assert.equal(raceMoment(14).drivers.find(d=>d.position===1).id,'16');assert.equal(raceMoment(18).drivers.find(d=>d.position===1).id,'07');for(const t of [0,8,14,16.5,18,24,28]){const s=raceMoment(t);assert.equal(new Set(s.drivers.map(d=>d.price)).size,3);assert.deepEqual([...s.drivers].sort((a,b)=>b.travel-a.travel).map(d=>d.position),[1,2,3]);assert.ok(s.drivers.every(d=>Number.isFinite(d.price)&&d.price>0));}assert.equal(raceMoment(25).drivers.length,3);});

test('cars stay separated around the circuit and cross for the lead on the visible straight',()=>{
  const model=createArtifact(T);
  const cars=[0,1,2].map(i=>model.getObjectByName('race-car-'+i));
  // Test the two axes of both oriented chassis, including the rear and front wings.
  const radius=(car,axis)=>{
    const angle=car.rotation.y-axis;
    return .677*Math.abs(Math.cos(angle))+.348*Math.abs(Math.sin(angle));
  };
  const gap=new T.Vector3();
  for(let frame=8*60;frame<=27*60;frame++){
    model.userData.animate(frame/60);
    for(const [a,b] of [[cars[0],cars[1]],[cars[0],cars[2]],[cars[1],cars[2]]]){
      gap.subVectors(a.position,b.position);
      const axes=[a.rotation.y,b.rotation.y,a.rotation.y+Math.PI/2,b.rotation.y+Math.PI/2];
      assert.ok(axes.some(axis=>Math.abs(gap.x*Math.sin(axis)+gap.z*Math.cos(axis))>radius(a,axis)+radius(b,axis)),
        'cars overlap at '+frame/60);
    }
  }
  model.userData.animate(16.3);
  const cue=model.userData.cameraCue;
  assert.ok(cue.distance<.5 && cue.z>1.8);
  assert.ok(Math.abs(cue.x-(cars[0].position.x+cars[1].position.x)/2)<.01);
  model.userData.animate(24);
  assert.equal(model.userData.cameraCue.distance,1);
  model.userData.animate(16.3);
  assert.deepEqual(model.userData.cameraCue,cue);
});
