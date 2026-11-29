// Each effect uses the impact positions committed by the simulation. Fading
// trails and sparks stay at the point of contact even after a drone is gone.
export function createTowerFire(THREE, model, { frostOrigin, lightningOrigin }) {
  const root = new THREE.Group();
  root.name = 'tower-fire';
  model.add(root);
  const rod = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const crystal = new THREE.OctahedronGeometry(1);
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const spark = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const bend = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const pose = new THREE.Object3D();

  function light(color, opacity = 1) {
    return new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: 1.45, roughness: .4,
      transparent: opacity < 1, opacity, depthWrite: opacity === 1,
    });
  }
  function pool(name, geometry, material, capacity) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.name = name;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.userData.noShadow = true;
    root.add(mesh);
    return mesh;
  }
  const laser = pool('laser-core', rod, light(0xc4fffa), 1);
  const laserHalo = pool('laser-sheath', rod, light(0x16dbed, .36), 1);
  const ice = pool('frost-lance', crystal, light(0xb5eaff), 1);
  const iceTrail = pool('frost-trail', rod, light(0x4aafff, .62), 1);
  const ripple = pool('frost-shock-ring', new THREE.TorusGeometry(1, .05, 5, 24), light(0x9adfff, .78), 1);
  const droneCount = 18;
  const boltSegments = 7;
  const lightning = pool('lightning-core', rod, light(0xefdaff), droneCount * boltSegments);
  const corona = pool('lightning-corona', rod, light(0x8d48ff, .47), droneCount * boltSegments);
  // A drone can be destroyed just once per life.
  const debris = pool('drone-wreck-sparks', crystal, light(0xff9336), droneCount * 6);
  const pools = [laser, laserHalo, ice, iceTrail, ripple, lightning, corona, debris];
  const types = ['laser', 'frost', 'lightning'];

  function stamp(mesh) {
    pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++, pose.matrix);
  }
  function segment(mesh, from, to, width) {
    direction.subVectors(to, from);
    const length = direction.length();
    if (length < .001) return;
    pose.position.copy(from).lerp(to, .5);
    pose.quaternion.setFromUnitVectors(up, direction.multiplyScalar(1 / length));
    pose.scale.set(width, length, width);
    stamp(mesh);
  }
  function bolt(from, to, seed, strength) {
    // Short, relatively thick segments keep the lightning legible on a phone.
    const amount = Math.min(.16, from.distanceTo(to) * .10);
    previous.copy(from);
    for (let i = 1; i <= boltSegments; i++) {
      const t = i / boltSegments;
      bend.copy(from).lerp(to, t);
      if (i < boltSegments) {
        const displacement = amount * Math.sin(t * Math.PI);
        bend.y += displacement * Math.sin(seed + 2.4 * i);
        bend.z += displacement * Math.cos(seed * .71 + 2.9 * i);
      }
      segment(lightning, previous, bend, .021 * strength);
      segment(corona, previous, bend, .048 * strength);
      previous.copy(bend);
    }
  }
  function burst(hit, age) {
    if (!hit.killed || age >= .48) return;
    const t = age / .48;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + hit.slot * .63;
      spark.set(Math.cos(angle), .32 + .42 * (i % 3), Math.sin(angle)).normalize();
      pose.position.copy(hit.position).addScaledVector(spark, .08 + .48 * t);
      pose.position.y -= .16 * t * t;
      pose.quaternion.setFromUnitVectors(up, spark);
      pose.scale.set(.046, .135, .046).multiplyScalar(1 - t);
      stamp(debris);
    }
  }
  function update(elapsed, attacks, muzzle, online) {
    for (const mesh of pools) mesh.count = 0;
    root.visible = online;
    if (!online || !attacks) return;
    for (const type of types) {
      const event = attacks[type];
      if (!event?.hits.length) continue;
      const age = elapsed - event.time;
      if (age < 0 || age >= .48) continue;
      const target = event.hits[0].position;
      if (type === 'laser' && age < .19) {
        const strength = 1 - .78 * age / .19;
        segment(laser, muzzle, target, .024 * strength);
        segment(laserHalo, muzzle, target, .061 * strength);
      } else if (type === 'frost') {
        if (age < .17) {
          segment(iceTrail, frostOrigin, target, .028 * (1 - age / .17));
          tip.copy(frostOrigin).lerp(target, .60 + .40 * age / .17);
          pose.position.copy(tip);
          pose.quaternion.setFromUnitVectors(up, direction.subVectors(target, frostOrigin).normalize());
          pose.scale.set(.080, .23, .080);
          stamp(ice);
        }
        pose.position.copy(target);
        pose.rotation.set(Math.PI / 2, 0, 0);
        pose.scale.setScalar(.13 + .63 * age / .48);
        ripple.material.opacity = .88 * (1 - age / .48);
        stamp(ripple);
      } else if (type === 'lightning' && age < .24) {
        const strength = 1 - .55 * age / .24;
        let origin = lightningOrigin;
        const seed = event.time * 2 + Math.floor(age * 22);
        for (const [index, hit] of event.hits.entries()) {
          bolt(origin, hit.position, seed + index, strength);
          origin = hit.position;
        }
      }
      for (const hit of event.hits) burst(hit, age);
    }
    for (const mesh of pools) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { update };
}
