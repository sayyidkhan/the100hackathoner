import { createBattlefieldFog } from './serverpocalypse-fog.js';
import { RUNWAY } from './serverpocalypse-layout.js';

export function createBattlefieldRoute(THREE, model) {
  const fog = createBattlefieldFog(THREE, model);
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(RUNWAY.homeX, 1.20, -.24),
    new THREE.Vector3(RUNWAY.coolingX, .99, -.16),
    new THREE.Vector3(RUNWAY.frontX, .98, .28),
    new THREE.Vector3(RUNWAY.relayX, 1.04, -.06),
    new THREE.Vector3(RUNWAY.enemyX, 1.31, -.62),
  ]);
  const shot = { target: new THREE.Vector3(), yaw: 0, elevation: 0, distance: 0 };
  const length = path.getLength();
  const legSeconds = length / 1.4;
  function setPosition(progress) {
    path.getPoint(progress, shot.target);
    fog.setPosition(shot.target.x, shot.target.z);
    // Look down the runway from home, then swing alongside the reactor at the far end.
    const middle = Math.sin(progress * Math.PI);
    const approach = THREE.MathUtils.smoothstep(progress, .70, 1);
    shot.yaw = -1.31 + .50 * middle + .78 * approach;
    shot.elevation = -.13 + .045 * middle + .085 * approach;
    shot.distance = 8.35 - .60 * middle - 1.48 * approach;
    shot.target.x += .68 - .86 * approach;
  }
  setPosition(0);

  // Ease for the first and last tenth of a leg, with steady speed through the middle.
  function cruise(t) {
    if (t < .1) return t * t / .18;
    if (t > .9) return 1 - (1 - t) ** 2 / .18;
    return (t - .05) / .9;
  }
  function flythroughPosition(seconds, start, flight) {
    const outward = Math.min(legSeconds * (1 - start), flight ? Math.max(0, flight.firstHit - .75) : Infinity);
    // Frame the reactor before contact and give visitors time to read its remaining HP.
    const returnAt = flight ? Math.max(outward, flight.lastHit) + 2.5 : outward + 1.8;
    if (seconds < outward) return THREE.MathUtils.lerp(start, 1, cruise(seconds / outward));
    if (seconds < returnAt) return 1;
    if (seconds < returnAt + legSeconds) return 1 - cruise((seconds - returnAt) / legSeconds);
    return null;
  }
  return { shot, setPosition, flythroughPosition, scrollPixels: length * 140, update: fog.update, setTheme: fog.setTheme };
}
