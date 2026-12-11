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
