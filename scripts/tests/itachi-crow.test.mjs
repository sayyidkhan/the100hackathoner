import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/landing/vendor/three.module.js';
import {createCrowBird} from '../../public/landing/artifacts/itachi-crow-bird.js';

test('moonlit paper edges survive motion and theme switches without changing the wing pose',()=>{
  const bird=createCrowBird(THREE);
  for(const name of ['raised-wing-paper','receding-wing-paper']){
    const wing=bird.getObjectByName(name);
    bird.userData.animate(7);
    bird.userData.setTheme('dark');
    const {position,color}=wing.geometry.attributes;
    const pose=position.array.slice(), night=color.array.slice();
    const shader={uniforms:{},fragmentShader:''};
    wing.material.onBeforeCompile(shader);
    const rim=shader.uniforms.crowMoonlight.value;
    bird.userData.setTheme('light');
    assert.ok(shader.uniforms.crowMoonlight.value<rim);
    assert.deepEqual(position.array,pose);
    assert.ok(night.some((v,i)=>i%3===2 && v>color.array[i]+.1));
    bird.userData.animate(2);
    assert.notDeepEqual(position.array,pose);
    bird.userData.setTheme('dark');
    bird.userData.animate(7);
    assert.deepEqual(position.array,pose);
    assert.deepEqual(color.array,night);
  }
});
