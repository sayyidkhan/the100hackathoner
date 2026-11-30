import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../public/landing/vendor/three.module.js';
import { createArtifact } from '../../public/landing/artifacts/opc-relate.js';

test('OPC Relate tours four stages, holds selections, and resets without animation drift', () => {
  const model=createArtifact(T);
  const snapshot=time=>{
    model.userData.animate(time);model.updateMatrixWorld(true);
    const values=[];model.traverse(o=>values.push(Number(o.visible),...o.matrixWorld.elements));
    assert.ok(values.every(Number.isFinite));return values;
  };
  for(let i=0;i<4;i++){
    snapshot(([0,7,10.5,17.5][i]+1)/1.5);assert.equal(model.userData.story.index,i);
  }
  const before=snapshot(9);snapshot(25);assert.deepEqual(snapshot(9),before);
  for(let i=0;i<4;i++){
    model.userData.setStep(i,30);snapshot(100);assert.equal(model.userData.story.index,i);
  }
  model.userData.setStep(null,100);snapshot(100);assert.equal(model.userData.story.index,0);
  model.userData.setStep(null,0);
  assert.deepEqual(snapshot(0),snapshot(24.5/1.5));
  assert.equal(model.userData.animationDuration,24.5/1.5);
});

test('Review progressively reveals a draft and never sends it',()=>{
  const model=createArtifact(T);
  model.userData.animate(10.5/1.5);assert.equal(model.userData.reviewState.draftLines,0);
  model.userData.animate(12.5/1.5);const early=model.userData.reviewState.characters;assert.ok(early>0);
  model.userData.animate(14.5/1.5);assert.ok(model.userData.reviewState.characters>early);
  model.userData.animate(16.5/1.5);assert.equal(model.userData.reviewState.draftLines,4);
  const complete=model.userData.reviewState.characters;
  model.userData.setStep(3,21);model.userData.animate(27.9);assert.equal(model.userData.reviewState.characters,complete);
  model.userData.animate(27.9);assert.equal(model.userData.reviewState.sent,false);
  assert.match(model.userData.story.detail,/remains unsent/);
  model.traverse(o=>{if(o.isMesh)for(const a of Object.values(o.geometry.attributes))assert.ok([...a.array].every(Number.isFinite));});
});

test('Arrival and connection signals follow the story stages',()=>{
  const model=createArtifact(T),enquiry=model.getObjectByName('incoming-enquiry'),draft=model.getObjectByName('follow-up-preview');
  const arrivalX=enquiry.position.x,draftZ=draft.position.z;
  model.userData.animate(3/1.5);assert.ok(enquiry.position.x>arrivalX+.2);
  assert.equal(model.getObjectByName('connection-signal-4').visible,true);
  assert.equal(model.getObjectByName('connection-signal-5').visible,false);
  model.userData.animate(7.75/1.5);assert.ok(model.getObjectByName('profile-JS').scale.x>1);
  assert.equal(model.getObjectByName('connection-signal-0').visible,true);
  model.userData.animate(12.5/1.5);assert.equal(draft.position.z,draftZ);
  assert.equal(model.getObjectByName('connection-signal-5').visible,false);
  const trace=model.getObjectByName('connection-trace-5');
  assert.ok(trace.geometry.drawRange.count>0);
  assert.equal(trace.geometry.drawRange.count,trace.geometry.index.count);
  model.userData.animate(17.75/1.5);assert.equal(trace.geometry.drawRange.count,trace.geometry.index.count);
  model.userData.setStep(null,30);model.userData.animate(30);
  assert.equal(enquiry.position.x,arrivalX);assert.equal(draft.position.z,draftZ);
  assert.equal(trace.geometry.drawRange.count,0);
});

test('Spatial workspace remains lightweight and supports both themes',()=>{
  const model=createArtifact(T);let meshes=0;
  model.traverse(o=>{if(o.isMesh){meshes++;assert.equal(o.geometry.attributes.uv.count,o.geometry.attributes.position.count);}});
  assert.ok(meshes<50,`Expected fewer than 50 draw objects, found ${meshes}`);
  for(const name of ['light','dark','light']){model.userData.setTheme(name);model.userData.animate(17.75/1.5);assert.equal(model.userData.story.index,3);}
  assert.ok(model.getObjectByName('relationship-workspace'));
  assert.ok(model.getObjectByName('follow-up-preview'));
});


test('Relationship map runs at double pace and hands off to the draft sooner',()=>{
  const model=createArtifact(T);
  model.userData.animate(9.1/1.5);
  assert.equal(model.userData.story.index,1);
  for(let i=0;i<4;i++){
    const trace=model.getObjectByName(`connection-trace-${i}`);
    assert.equal(trace.geometry.drawRange.count,trace.geometry.index.count);
    assert.equal(model.getObjectByName(`connection-signal-${i}`).visible,false);
  }
  model.userData.animate(10.5/1.5);assert.equal(model.userData.story.index,2);
  model.userData.setStep(1,10);model.userData.animate(10+2.1/1.5);
  const trace=model.getObjectByName('connection-trace-3');
  assert.equal(trace.geometry.drawRange.count,trace.geometry.index.count);
});


test('Draft screen stays visible while response waits for signal impact',()=>{
  const model=createArtifact(T),draft=model.getObjectByName('follow-up-preview');
  const trace=model.getObjectByName('connection-trace-5'),signal=model.getObjectByName('connection-signal-5');
  // At 1.5× playback, the line arrives half a second into the draft stage.
  model.userData.animate(10.5/1.5);assert.equal(draft.visible,true);assert.equal(model.userData.reviewState.characters,0);
  model.userData.animate(10.9/1.5);
  assert.equal(signal.visible,true);assert.equal(draft.visible,true);assert.equal(model.userData.reviewState.characters,0);
  assert.ok(trace.geometry.drawRange.count>0&&trace.geometry.drawRange.count<trace.geometry.index.count);
  model.userData.animate(11.25/1.5);
  assert.equal(trace.geometry.drawRange.count,trace.geometry.index.count);
  assert.equal(signal.visible,false);assert.equal(draft.visible,true);assert.equal(model.userData.reviewState.characters,0);
  model.userData.animate(11.5/1.5);assert.equal(draft.visible,true);assert.ok(model.userData.reviewState.characters>0);
  assert.equal(trace.geometry.drawRange.count,trace.geometry.index.count);
  model.userData.setStep(2,20);model.userData.animate(20+.4/1.5);assert.equal(draft.visible,true);assert.equal(model.userData.reviewState.characters,0);
  model.userData.animate(20+1/1.5);assert.equal(draft.visible,true);assert.ok(model.userData.reviewState.characters>0);
  model.userData.setStep(null,30);model.userData.animate(30);assert.equal(draft.visible,true);assert.equal(model.userData.reviewState.characters,0);
});
