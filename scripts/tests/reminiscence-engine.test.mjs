import test from 'node:test';
import assert from 'node:assert/strict';
import { flipPose } from '../../public/landing/artifacts/reminiscence-engine.js';

const at = beat => flipPose(5.8 - 1.575 + beat);
const close = (a,b,tolerance=1e-5) => assert.ok(Math.abs(a-b) < tolerance, a+' ≠ '+b);

test('one airborne revolution ends upright on the counter', () => {
  const start=at(.80001), apex=at(1.575), landing=at(2.34999), settled=at(3.6);
  assert.ok(start.x < apex.x && apex.x < landing.x);
  assert.ok(apex.y > start.y + .9 && apex.y > landing.y + .9);
  close(apex.angle,-Math.PI);
  close(landing.angle,-2*Math.PI,.001);
  close(settled.y-.45,1.16);
  close(settled.angle,0);
});

test('bottle stays in place until retrieved and the action loops continuously', () => {
  close(at(3.4).x,at(4.5).x);
  close(at(4.5).y,at(3.4).y);
  for (const t of [.8,2.35,4.6,5.8]) {
    const a=at(t-.00001), b=at(t+.00001);
    close(a.x,b.x,.001); close(a.y,b.y,.001);
    close(Math.cos(a.angle),Math.cos(b.angle),.001);
  }
  close(flipPose(0).angle,-Math.PI);
  assert.ok(at(5.2).grip === 1 && at(5.2).y > at(4.5).y);
});

import { chapterAt, chartAt, totalViews, growth } from '../../public/landing/artifacts/reminiscence-tour.js';

test('animated bars accumulate the same months in both years', () => {
  for (const [seconds, expected] of [[0,[0,0]],[.30,[1244,1791]],[.60,[2671,4394]],[.90,totalViews]]) {
    assert.deepEqual(chartAt(seconds).counts,expected);
  }
  assert.deepEqual(totalViews,[4641,6085]);
  assert.equal(growth,'31.1');
});

test('the live tour loops and visitors can hold a chapter', () => {
  assert.deepEqual([0,5,9,15,21].map(t=>chapterAt(t).index),[0,1,2,3,0]);
  assert.deepEqual(chapterAt(30,1),{index:1,seconds:4});
  assert.equal(chartAt(.9).completed,3);
});

import * as T from '../../public/landing/vendor/three.module.js';
import { createArtifact } from '../../public/landing/artifacts/reminiscence-engine.js';

function renderModel(t) {
  // Exercise the actual object transforms without loading an image or creating a GPU context.
  const original = globalThis.document;
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  const context = new Proxy({}, { get: () => () => ({addColorStop() {}}) });
  globalThis.document = {createElement: () => ({getContext: () => context})};
  return createArtifact({...T, TextureLoader: class { load() { return new T.Texture(); } }});
}

test('the raised water surface settles and the snack clears the landed bottle', t => {
  const model = renderModel(t);
  const bottle = model.getObjectByName('Flipping water bottle');
  const water = model.getObjectByName('Bottle water').geometry.attributes.position;
  const plate = model.getObjectByName('Kaya toast saucer');
  const toast = model.getObjectByName('Kaya toast');
  const cup = model.getObjectByName('Kopi and saucer');
  const sign = model.getObjectByName('Reward sign');
  const counter = new T.Box3().setFromObject(model.getObjectByName('Kopitiam counter'),true);
  const { animate, setStep } = model.userData;
  const settled = water.array.slice();
  setStep(2,0,false);
  animate(1/1.15);
  assert.notDeepEqual(water.array,settled);
  animate(3.6/1.15);
  for (let i=0;i<settled.length;i++) close(water.array[i],settled[i],.001);

  setStep(3,0,false);
  for(let frame=0;frame<=180;frame++) {
    animate(frame/60/1.15);
    const clearance=Math.hypot(plate.position.x-bottle.position.x,plate.position.z-bottle.position.z);
    assert.ok(clearance > .28+.154, 'saucer must pass in front of the bottle');
    assert.ok(plate.position.z-.28>=counter.min.z && plate.position.z+.28<=counter.max.z,
      'the full saucer should stay supported by the counter');
    if(sign.visible) {
      const spacing=Math.hypot(cup.position.x-sign.position.x,cup.position.z-sign.position.z);
      assert.ok(spacing>.374+.151*sign.scale.x, 'reward sign overlaps the kopi saucer');
    }
    close(bottle.position.y-.45,1.16);
    // Only draw the toast inward once the bottom crust clears the rim.
    if(toast.position.y-plate.position.y<.138) {
      close(toast.position.x,plate.position.x);
      close(toast.position.z,plate.position.z);
    }
  }
  assert.ok(toast.position.y>plate.position.y+.6);
});

test('toast fits the palm and turns with the wrist throughout the bite', t => {
  const model=renderModel(t);
  const toast=model.getObjectByName('Kaya toast');
  const palm=model.getObjectByName('Receiving hand');
  const thumb=model.getObjectByName('Toast thumb');
  const {animate,setStep}=model.userData;
  setStep(3,0,false);
  // Compare widths in the grip frame so the angle of the plate doesn't affect the ratio.
  const localWidth=object=>{
    const copy=object.clone();
    copy.quaternion.identity();
    return new T.Box3().setFromObject(copy).getSize(new T.Vector3()).x;
  };
  const ratio=localWidth(toast)/localWidth(palm.children[0]);
  assert.ok(ratio>1.6 && ratio<2, 'toast width in palms: '+ratio);
  for (let frame=108;frame<=360;frame++) {
    animate(frame/60/1.15);
    const grip=toast.worldToLocal(palm.getWorldPosition(new T.Vector3()));
    const tip=toast.worldToLocal(thumb.getWorldPosition(new T.Vector3()));
    assert.ok(grip.x<-.284 && grip.x>-.43);
    close(grip.z,0);
    assert.ok(tip.x>-.284 && tip.x<0 && tip.y>.19);
    close(palm.quaternion.angleTo(toast.quaternion),0);
  }
});

test('both hands support opposite edges through the bite and pullback without stretching', t => {
  const model=renderModel(t);
  const {animate,setStep}=model.userData;
  const toast=model.getObjectByName('Kaya toast');
  const arms=['Receiving','Throwing'].map((pose,i)=>({
    side:i ? 1 : -1,
    shoulder:new T.Vector3(i ? .31 : -.31,1.65,.015),
    elbow:model.getObjectByName(pose+' elbow'),
    palm:model.getObjectByName(pose+' hand'),
    thumb:model.getObjectByName(i ? 'Throwing thumb' : 'Toast thumb')
  }));
  const local=part=>toast.worldToLocal(part.getWorldPosition(new T.Vector3()));
  setStep(3,0,false);
  for(let frame=96;frame<360;frame++) {
    animate(frame/60/1.15);
    for(const {side,shoulder,elbow,palm,thumb} of arms) {
      close(elbow.position.distanceTo(shoulder),.484);
      close(elbow.position.distanceTo(palm.position),.484);
      if(frame/60 < (side===1 ? 2.51 : 1.8)) continue;
      const grip=local(palm), tip=local(thumb);
      assert.ok(grip.x*side>.284 && grip.x*side<.43);
      assert.ok(tip.x*side>0 && tip.x*side<.284 && tip.y>.19 && tip.y<.26);
      if(side===1) assert.ok(tip.z>0 && tip.z<.195,'thumb stays off the bitten corner');
    }
  }
});

test('the hand releases smoothly and the water spreads along the walls in flight', t => {
  const model = renderModel(t);
  const bottle = model.getObjectByName('Flipping water bottle');
  const hand = model.getObjectByName('Throwing hand');
  const water = model.getObjectByName('Bottle water').geometry.attributes.position;
  const { animate, setStep } = model.userData;
  setStep(2,0,false);
  const wrist = seconds => {
    animate(seconds/1.15);
    return hand.getWorldPosition(new T.Vector3());
  };
  const before = wrist(.79999);
  assert.ok(before.distanceTo(bottle.position)<.27);
  assert.ok(before.distanceTo(wrist(.80001))<.001);
  const released = wrist(1.575);
  assert.ok(released.distanceTo(bottle.position)>1);
  let rim=-Infinity, center=-Infinity;
  for(let i=0;i<water.count;i++) {
    const radius = Math.hypot(water.getX(i),water.getZ(i));
    if (radius>.13) rim=Math.max(rim,water.getY(i));
    if (radius<.001) center=Math.max(center,water.getY(i));
  }
  assert.ok(rim-center>.25);
  assert.ok(rim<.6 && center>0);
});

test('fingers clear the counter and the bottle grip opens and relaxes', t => {
  const model=renderModel(t);
  const {animate,setStep}=model.userData;
  const hands=['Receiving','Throwing','Filming','Cheering'].map(name=>model.getObjectByName(name+' fingers'));
  const bounds=new T.Box3();
  for (const chapter of [2,3]) {
    setStep(chapter,0,false);
    for(let frame=0;frame<=180;frame++) {
      animate(frame/30/1.15);
      model.updateMatrixWorld(true);
      for(const hand of hands) {
        bounds.setFromObject(hand,true);
        assert.ok(bounds.min.y>1.16, hand.name+' touched the counter at frame '+frame);
      }
    }
  }
  setStep(2,0,false);
  const reach=seconds=>{
    animate(seconds/1.15);
    return new T.Box3().setFromBufferAttribute(hands[1].geometry.attributes.position).max.x;
  };
  const grip=reach(.6), extended=reach(1), relaxed=reach(1.8);
  assert.ok(extended>grip+.02 && extended>relaxed+.04);
});

test('the figures stand behind the counter and their arms clear the worktop', t => {
  const model=renderModel(t);
  const counter=new T.Box3().setFromObject(model.getObjectByName('Kopitiam counter'),true);
  const people=['Boy','Friend'].map(name=>model.getObjectByName(name));
  const bounds=new T.Box3();
  for(let frame=0;frame<=360;frame++) {
    model.userData.animate((9+frame/30)/1.15);
    model.updateMatrixWorld(true);
    for(const person of people) {
      for(const part of person.children) {
        // Check each limb individually. A bounding box around the entire
        // figure would also contain the empty space under the outstretched arm.
        if(part.position.y>2) continue;
        bounds.setFromObject(part,true);
        assert.ok(bounds.max.z<counter.min.z || bounds.min.y>counter.max.y,
          person.name+' intersects the counter at frame '+frame+' '+part.name);
      }
    }
  }
});

test('the spinning bottle clears the wrist and the returning hand clears the saucer', t => {
  const model=renderModel(t);
  const {animate,setStep}=model.userData;
  const point=new T.Vector3(), relative=new T.Matrix4(), inverse=new T.Matrix4();
  function check(chapter,start,end,pose,target,intersects) {
    const prop=model.getObjectByName(target);
    const parts=['hand','wrist','forearm'].map(part=>model.getObjectByName(pose+' '+part));
    setStep(chapter,0,false);
    for(let frame=start;frame<=end;frame++) {
      animate(frame/120/1.15);
      model.updateMatrixWorld(true);
      inverse.copy(prop.matrixWorld).invert();
      for(const part of parts) part.traverseVisible(mesh=>{
        if(!mesh.isMesh) return;
        relative.multiplyMatrices(inverse,mesh.matrixWorld);
        const vertices=mesh.geometry.attributes.position;
        for(let i=0;i<vertices.count;i++) {
          point.fromBufferAttribute(vertices,i).applyMatrix4(relative);
          if(intersects(point)) assert.fail(part.name+' intersects '+target+' at '+frame/120);
        }
      });
    }
  }
  check(2,102,282,'Throwing','Flipping water bottle',({x,y,z})=>
    Math.abs(y)<.45 && x*x+z*z<.15**2);
  for(const pose of ['Receiving','Throwing']) {
    check(3,0,300,pose,'Kaya toast saucer',({x,y,z})=>{
      const r=Math.hypot(x,z);
      return r<.28 && y<.053+.035*Math.max(0,(r-.20)/.08);
    });
    // Allow slight compression at the crust, but no fingers through the bread.
    check(3,180,540,pose,'Kaya toast',({x,y,z})=>
      Math.abs(x)<.275 && Math.abs(z)<.186 && Math.abs(y-.071)<.11);
  }
});

test('automatic camera returns from the reward close-up before looping', t => {
  const {animate,cameraCue} = renderModel(t).userData;
  animate(20.99999/1.15);
  const end = {...cameraCue};
  animate(21.00001/1.15);
  for (const key of Object.keys(end)) close(end[key],cameraCue[key]);
});

test('the toast meets the mouth, loses a corner through every layer and resets on replay', t => {
  const model=renderModel(t);
  const {animate,setStep}=model.userData;
  const toast=model.getObjectByName('Kaya toast');
  const whole=model.getObjectByName('Whole toast');
  const bitten=model.getObjectByName('Bitten toast');
  const mouth=model.getObjectByName('Player mouth');
  const crumbs=model.getObjectByName('Falling toast crumbs');
  const distanceToMouth=()=>toast.localToWorld(new T.Vector3(.18,.071,-.15))
    .distanceTo(mouth.getWorldPosition(new T.Vector3()));
  const layerCount=(stack,x,z)=>{
    const start=toast.localToWorld(new T.Vector3(x,.4,z));
    const down=new T.Vector3(0,-1,0).applyQuaternion(toast.quaternion);
    const ray=new T.Raycaster(start,down);
    return stack.children.filter(layer=>ray.intersectObject(layer).length).length;
  };
  setStep(3,0,false);
  animate(3.42/1.15);
  assert.ok(whole.visible && !bitten.visible && !crumbs.visible);
  close(distanceToMouth(),0);
  const open=mouth.scale.y;
  animate(3.54/1.15);
  close(distanceToMouth(),0);
  assert.ok(mouth.scale.y<open*.2);
  assert.ok(!whole.visible && bitten.visible && crumbs.visible);
  animate(4.36/1.15);
  model.updateMatrixWorld(true);
  assert.ok(distanceToMouth()>.3);
  assert.equal(layerCount(whole,.18,-.15),whole.children.length);
  assert.equal(layerCount(bitten,.18,-.15),0);
  assert.equal(layerCount(bitten,-.12,-.08),bitten.children.length);
  setStep(null,0,false);
  animate(0);
  assert.ok(whole.visible && !bitten.visible && !crumbs.visible);
});
