import { RUNWAY } from './serverpocalypse-layout.js';
import { createCombat, DC_CONTACT, FLEET_SIZE } from './serverpocalypse-combat.js';
export { DC_CONTACT, laserTowerX } from './serverpocalypse-combat.js';

// Six three-drone flights share the same meshes. The combat timeline drives
// the aircraft, their health strips and the events rendered by the towers.
export function createDroneWaves(THREE, prototype, fleet) {
  const noseReach = -new THREE.Box3().setFromObject(prototype).min.x;
  const combat = createCombat(THREE, noseReach, fleet.position);
  const bounds = new THREE.Box3(new THREE.Vector3(DC_CONTACT.x - .5, .8, -.65), new THREE.Vector3(RUNWAY.enemyX + .5, 2.05, 1.25));
  function instances(geometry, material, count) {
    const surface = new THREE.InstancedMesh(geometry, material, count);
    surface.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    surface.boundingBox = bounds;
    surface.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
    fleet.add(surface);
    return surface;
  }
  const surfaces = prototype.children.map(piece => instances(piece.geometry, piece.material, FLEET_SIZE));
  const health = instances(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .90}), FLEET_SIZE * 2);
  health.name = 'creep-health';
  health.userData.noShadow = true;
  const track = new THREE.Color(0x22232a), healthy = new THREE.Color(0x8ee99a);
  const wounded = new THREE.Color(0xffcf60), critical = new THREE.Color(0xff6553);
  const color = new THREE.Color();
  const transform = new THREE.Object3D(), bar = new THREE.Object3D();
  function advance(elapsed) {
    const damage = combat.damageAt(elapsed);
    const time = damage.offlineAt ?? elapsed;
    let barCount = 0;
    for (let index = 0; index < FLEET_SIZE; index++) {
      const creep = combat.creepAt(index, time);
      const flown = combat.positionAt(creep, time, transform.position);
      const hit = combat.lastHit(creep, time);
      const alive = !hit?.killed;
      const wave = transform.position.x * .86 + Math.floor(index / 3) * 1.17;
      const cruising = THREE.MathUtils.smoothstep(combat.span - flown, 0, 1.4);
      transform.rotation.set(.085 * Math.cos(wave) * cruising, .075 * Math.cos(wave) * cruising, .045 * Math.sin(wave) * cruising);
      const size = alive ? creep.kind.scale * THREE.MathUtils.smoothstep(flown, 0, .65) : 0;
      transform.scale.setScalar(size);
      transform.updateMatrix();
      const flash = hit && alive ? Math.max(0, 1 - (time - hit.time) / .24) : 0;
      color.setRGB(1 + 1.8 * flash, 1 + 2.3 * flash, 1 + 3 * flash);
      for (const surface of surfaces) {
        surface.setMatrixAt(index, transform.matrix);
        surface.setColorAt(index, color);
      }
      if (hit && alive) {
        // Both portions are solid miniatures, visible from any orbit angle.
        const fraction = hit.hp / hit.maxHp;
        const width = .63 * creep.kind.scale;
        const left = transform.position.x - width / 2;
        bar.position.copy(transform.position);
        bar.position.y += .29;
        bar.position.x = left + width * fraction / 2;
        bar.scale.set(width * fraction, .054, .042);
        bar.updateMatrix();
        health.setMatrixAt(barCount, bar.matrix);
        health.setColorAt(barCount++, fraction < .34 ? critical : fraction < .67 ? wounded : healthy);
        bar.position.x = left + width * (1 + fraction) / 2;
        bar.scale.x = width * (1 - fraction);
        bar.updateMatrix();
        health.setMatrixAt(barCount, bar.matrix);
        health.setColorAt(barCount++, track);
      }
    }
    for (const surface of surfaces) {
      surface.instanceMatrix.needsUpdate = true;
      surface.instanceColor.needsUpdate = true;
    }
    health.count = barCount;
    health.instanceMatrix.needsUpdate = true;
    if (health.instanceColor) health.instanceColor.needsUpdate = true;
    return combat.attacksAt(time);
  }
  return { advance, damageAt: combat.damageAt };
}
