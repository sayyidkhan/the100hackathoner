import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../../public/landing/vendor/three.module.js';
import {createScaleup} from '../../public/landing/artifacts/scaleup-evolution.js';

function signature(model) {
  model.updateMatrixWorld(true);
  const state=[];
  model.traverseVisible(o=>{if(o.isMesh)state.push(...o.matrixWorld.elements);});
  return state;
}
for(let edition=0;edition<3;edition++)test(`edition ${edition+1}: stage selection, deterministic motion and finite geometry`,()=>{
  const model=createScaleup(T,edition);
  assert.equal(model.userData.currentStage,edition);
  assert.equal(model.userData.displayBase,false);
  model.traverse(o=>{if(o.isMesh){assert.ok(o.material);assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));}});
  const counts=[];
  for(let stage=0;stage<3;stage++){
    model.userData.setStep(stage,4);assert.equal(model.userData.story.index,stage);
    const atFour=signature(model);counts.push(atFour.length);
    model.userData.animate(7);assert.notDeepEqual(signature(model),atFour);
    model.userData.animate(4);assert.deepEqual(signature(model),atFour);
  }
  assert.ok(counts[1]>counts[0],'platform adds visible geometry');
  assert.ok(counts[2]>counts[1],'VR adds visible geometry');
  model.userData.setStep(edition,20);model.userData.setStep(null,20);
  model.userData.animate(29.1);assert.equal(model.userData.currentStage,(edition+1)%3);
  model.userData.animate(38.1);assert.equal(model.userData.currentStage,(edition+2)%3);
  model.userData.setStep(0,40);model.userData.animate(100);assert.equal(model.userData.currentStage,0);
  model.userData.setStep(99,100);assert.equal(model.userData.currentStage,0);
});

test('a counter order precedes a left-to-right update, including after replay',()=>{
  const model=createScaleup(T,1);
  const {animate,setStep}=model.userData;
  const order=model.getObjectByName('counter-order');
  const names=['financials','growth','reviews','social','trends','overview'];
  const charts=names.map(name=>model.getObjectByName('dashboard-'+name).getObjectByName('update'));
  const start=order.position.z;
  animate(.85);
  assert.ok(order.position.z>start+.1);
  assert.ok(charts.every(chart=>!chart.visible));
  for(const epoch of [0,23]){
    setStep(1,epoch);
    for(let i=0;i<charts.length;i++){
      animate(epoch+2.7+i*.72);
      const active=charts.map(chart=>chart.visible?chart.scale.y:0);
      assert.equal(active.indexOf(Math.max(...active)),i);
      assert.ok(active[i]>.99);
    }
  }
  animate(0);
  assert.equal(order.position.z,start);
  animate(.85);
  assert.ok(order.position.z>start+.1);
});

test('only the immersive chapter brings in the headset and each chapter fits its own skyline',()=>{
  const model=createScaleup(T);
  const frames=[];
  for(const stage of [0,1,2,0]){
    model.userData.setStep(stage,0);
    frames.push(model.userData.framingPoints);
    const visible=new Set();
    model.traverseVisible(o=>visible.add(o.name));
    assert.ok(visible.has('shop-owner')&&visible.has('open-ledger'));
    assert.equal(visible.has('dashboard-social'),stage!==0);
    assert.equal(visible.has('vr-headset'),stage===2);
  }
  assert.equal(new Set(frames).size,3);
  assert.equal(frames[0],frames[3]);
  const tallest=frame=>Math.max(...frame.map(p=>p.y));
  assert.ok(tallest(frames[0])<tallest(frames[1]));
  assert.ok(tallest(frames[1])<tallest(frames[2]));
});
