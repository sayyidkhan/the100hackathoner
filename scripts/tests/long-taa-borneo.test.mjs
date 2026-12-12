import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../public/landing/vendor/three.module.js';
import {createArtifact} from '../../public/landing/artifacts/long-taa-borneo.js';

test('Long Taa keeps its layered island, indexed foliage and mobile framing finite',()=>{
  const model=createArtifact(T);
  assert.equal(model.userData.displayBase,false);
  assert.equal(model.userData.artifactId,79);
  assert.ok(model.userData.framingPoints.length>0);
  assert.ok(model.userData.framingPoints.every(p=>p.toArray().every(Number.isFinite)));
  let meshes=0,vertices=0;
  model.traverse(object=>{
    if(!object.isMesh)return;
    const {attributes,index}=object.geometry;
    assert.ok(index);
    assert.equal(attributes.normal.count,attributes.position.count);
    assert.equal(attributes.uv.count,attributes.position.count);
    assert.ok(attributes.position.array.every(Number.isFinite));
    assert.ok(index.array.every(i=>i<attributes.position.count));
    vertices+=attributes.position.count;
    meshes++;
  });
  assert.ok(meshes<180,meshes+' meshes');
  assert.ok(vertices<450000,vertices+' vertices');
});

test('the greeting, palms and river pause and loop on one clock across themes',()=>{
  const model=createArtifact(T);
  const {animate,setTheme,animationDuration}=model.userData;
  const arm=model.getObjectByName('veranda-greeting');
  const crown=model.getObjectByName('palm-frond-0');
  const water=model.getObjectByName('river-current');
  const lamp=model.getObjectByName('longhouse-lamp-4');
  const pose=t=>{
    animate(t);
    return [arm.rotation.z,...crown.quaternion.toArray(),...water.instanceMatrix.array];
  };
  const light=lamp.intensity,first=pose(1.5);
  assert.notDeepEqual(first,pose(3));
  assert.deepEqual(first,pose(1.5));
  setTheme('dark');
  assert.ok(lamp.intensity>light);
  assert.deepEqual(first,pose(1.5+animationDuration));
  setTheme('light');
  assert.equal(lamp.intensity,light);
  assert.deepEqual(first,pose(1.5));
});
