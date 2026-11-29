import { RUNWAY } from './serverpocalypse-layout.js';

// Hao Ming's grunt_pack and economy rules, sampled on the battle clock.
const GRUNTS = 6;
const COST = 25;
const COOLDOWN = 2.5;
const BASE_HP = 20;
const SPEED = 80 / 36 * RUNWAY.tileSize;
const CONTACT = { x: RUNWAY.enemyX - .77, y: 1.16, z: -.68 };
const nose = .34;
const finishX = CONTACT.x - nose;
const formation = Array.from({ length: GRUNTS }, (_, slot) => {
  const rank = Math.floor(slot / 2);
  const file = slot % 2;
  const startX = RUNWAY.homeX + 1.36 - rank * .70 - file * .20;
  return { startX, lane: file ? -.05 : -.40, flight: (finishX - startX) / SPEED };
});

// A compact twin-pod chassis with an arrow on its nose. Its cyan running
// lights and low, level silhouette distinguish the outbound grunts in fog.
function createGruntMeshes(THREE, parent) {
  const batches = new Map();
  function add(finish, geometry, x, y, z, sx, sy, sz) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.scale(sx, sy, sz);
    part.translate(x, y, z);
    const batch = batches.get(finish) ?? { positions: [], normals: [] };
    batch.positions.push(...part.attributes.position.array);
    batch.normals.push(...part.attributes.normal.array);
    batches.set(finish, batch);
    part.dispose();
    if (part !== geometry) geometry.dispose();
  }
  function panel(finish, x, y, z, length, height, width) {
    add(finish, new THREE.BoxGeometry(1, 1, 1), x, y, z, length, height, width);
  }
  function shell(finish, x, y, z, length, height, width) {
    add(finish, new THREE.OctahedronGeometry(1), x, y, z, length, height, width);
  }
  shell('hulls', .02, .04, 0, nose - .02, .128, .155);
  add('canopies', new THREE.SphereGeometry(1, 12, 8), -.025, .115, 0, .131, .068, .078);
  for (const side of [-1, 1]) {
    shell('pods', -.056, -.012, side * .141, .246, .074, .071);
    panel('hulls', -.042, .032, side * .153, .292, .066, .090);
    panel('lamps', -.048, .073, side * .152, .148, .016, .023);
    panel('lamps', -.269, .000, side * .142, .034, .046, .065);
    shell('exhaust', -.32, .001, side * .142, .068, .027, .022);
    shell('lamps', .185, .093, side * .04, .061, .014, .014);
  }
  const finishes = {
    hulls: { color: 0x379ac5, metalness: .37, roughness: .39 },
    pods: { color: 0x1d4e6a, metalness: .52, roughness: .42 },
    canopies: { color: 0x123d58, metalness: .69, roughness: .16 },
    lamps: { color: 0xb2ffed, emissive: 0x63ffeb, emissiveIntensity: 1.2 },
    exhaust: { color: 0x37c6fd, emissive: 0x22c5fd, emissiveIntensity: 1.6 },
  };
  // No two accepted packs can launch within one cooldown. Allocate enough
  // instances for every pack that could coexist during the longest flight.
  const capacity = GRUNTS * Math.ceil(formation.at(-1).flight / COOLDOWN);
  const bounds = new THREE.Box3(
    new THREE.Vector3(RUNWAY.homeX - .4, .54, -.99),
    new THREE.Vector3(CONTACT.x + .2, 1.43, .32)
  );
  return [...batches.entries()].map(([name, batch]) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(batch.normals, 3));
    const material = new THREE.MeshStandardMaterial(finishes[name]);
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.name = 'friendly-grunt-' + name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.boundingBox = bounds;
    mesh.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
    mesh.count = 0;
    parent.add(mesh);
    return mesh;
  });
}

export function createCounterattack(THREE, model) {
  const fleet = new THREE.Group();
  fleet.name = 'friendly-grunt-packs';
  // The board's static batching step recentres its terrain and aircraft.
  const enemyFleet = model.getObjectByName('enemy-drone-flights');
  if (enemyFleet) fleet.position.copy(enemyFleet.position);
  model.add(fleet);
  const meshes = createGruntMeshes(THREE, fleet);
  const transform = new THREE.Object3D();
  const burst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshStandardMaterial({ color: 0xf4e2ac, emissive: 0xffa953, emissiveIntensity: 2.2 }), 12);
  burst.name = 'enemy-base-impact';
  burst.userData.noShadow = true;
  burst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  burst.frustumCulled = false;
  burst.position.set(CONTACT.x, CONTACT.y, CONTACT.z);
  fleet.add(burst);

  const packs = [];
  function energyAt(time, lastPack) {
    return Math.min(250, (lastPack?.energy ?? 60) + (time - (lastPack?.time ?? 0)) * 4);
  }
  function stateAt(elapsed) {
    // All grunts in one formation arrive before the following pack's leader.
    const defeatTime = packs.length >= Math.ceil(BASE_HP / GRUNTS)
      ? packs[Math.floor((BASE_HP - 1) / GRUNTS)].time + formation[(BASE_HP - 1) % GRUNTS].flight : Infinity;
    const time = Math.min(elapsed, defeatTime);
    let sent = 0, hits = 0, lastHitTime = null, lastPack = null;
    for (const pack of packs) {
      if (pack.time > time) break;
      lastPack = pack;
      sent += GRUNTS;
      for (const grunt of formation) {
        const arrival = pack.time + grunt.flight;
        if (arrival > time) break;
        hits++;
        lastHitTime = arrival;
      }
    }
    const sinceLaunch = time - (lastPack?.time ?? 0);
    const energy = Math.floor(energyAt(time, lastPack));
    const cooldown = lastPack ? Math.max(0, COOLDOWN - sinceLaunch) : 0;
    const health = BASE_HP - hits;
    return { health, maxHealth: BASE_HP, inFlight: sent - hits, sent, lastHitTime,
      defeatedAt: time === defeatTime ? defeatTime : null, energy, cooldown,
      canLaunch: health > 0 && energy >= COST && cooldown === 0,
      progress: lastPack ? Math.min(1, sinceLaunch / formation[0].flight) : null };
  }

  function launch(time) {
    if (!Number.isFinite(time) || time < 0 || time < (packs.at(-1)?.time ?? 0)) return false;
    const state = stateAt(time);
    if (!state.canLaunch) return false;
    packs.push({ time, energy: energyAt(time, packs.at(-1)) - COST });
    return true;
  }

  function update(elapsed) {
    const state = stateAt(elapsed);
    const time = state.defeatedAt ?? elapsed;
    let count = 0;
    for (const pack of packs) {
      const age = time - pack.time;
      if (age < 0) break;
      for (const [slot, grunt] of formation.entries()) {
        if (time >= pack.time + grunt.flight) continue;
        const x = grunt.startX + age * SPEED;
        const approach = THREE.MathUtils.smoothstep(x, finishX - 2.0, finishX);
        const bob = .028 * Math.sin(x * 3.1 + slot * 1.7);
        const y = THREE.MathUtils.lerp(.87 + bob, CONTACT.y, approach);
        const z = THREE.MathUtils.lerp(grunt.lane + .026 * Math.sin(x * .8), CONTACT.z, approach);
        transform.position.set(x, y, z);
        transform.rotation.set((1 - approach) * .039 * Math.sin(x * 2.9 + slot), 0, 0);
        transform.scale.setScalar(1);
        transform.updateMatrix();
        for (const mesh of meshes) mesh.setMatrixAt(count, transform.matrix);
        count++;
      }
    }
    for (const mesh of meshes) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    const age = state.lastHitTime === null ? Infinity : time - state.lastHitTime;
    burst.visible = age >= 0 && age < .55;
    if (burst.visible) {
      const size = 1 - age / .55;
      for (let i = 0; i < burst.count; i++) {
        const angle = i * Math.PI * 2 / burst.count;
        const spread = (.05 + age) * (i % 2 ? .72 : 1.07);
        transform.position.set(-.035 - age * (.6 + i % 3 * .31),
          Math.cos(angle) * spread - age * age, Math.sin(angle) * spread);
        transform.scale.set(.085 * size, .033 * size, .033 * size);
        transform.rotation.set(0, .23 * i, angle);
        transform.updateMatrix();
        burst.setMatrixAt(i, transform.matrix);
      }
      burst.instanceMatrix.needsUpdate = true;
    }
    return state;
  }

  function reset() {
    packs.length = 0;
    update(0);
  }
  reset();
  return {
    launch, update, stateAt, reset,
    flight: { firstHit: formation[0].flight, lastHit: formation.at(-1).flight },
  };
}
