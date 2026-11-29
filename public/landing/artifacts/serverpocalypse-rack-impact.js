// The particles, cabinet kick and lamp banks all use the same contact clock.
// A paused frame, a seek, and a return visit therefore show identical damage.
export function createRackImpact(THREE, model, rack, contact, materials, lamps, coolingLight) {
  const origin = new THREE.Vector3(contact.x, contact.y, contact.z);
  const restX = rack.position.x;
  const healthyShell = materials.rackShell.color.clone();
  const healthyTrim = materials.rackTrim.color.clone();
  const soot = new THREE.Color(0x222a30);
  const deadLamp = new THREE.Color(0x293134);
  const cyan = materials.signal.color.clone();
  const amber = new THREE.Color(0xffa037);
  const red = new THREE.Color(0xff462a);
  const hot = new THREE.Color(0xffd281);
  const operatingColor = new THREE.Color();

  const sparkMaterial = new THREE.MeshStandardMaterial({
    color: 0xffcf72, emissive: 0xff7526, emissiveIntensity: 2.4, roughness: .65,
  });
  const sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), sparkMaterial, 12);
  sparks.name = 'rack-impact-sparks';
  sparks.userData.noShadow = true;
  sparks.position.copy(origin);
  sparks.frustumCulled = false;
  sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const sparkTransform = new THREE.Object3D();
  const up = new THREE.Vector3(0,1,0);
  const velocity = new THREE.Vector3();
  model.add(sparks);

  // Fuse banks go dark from the top down. The remaining lamps show the rack's
  // operating state and briefly light the front face when the east panel is hit.
  function update(elapsed, damage, coolingLightPower) {
    const remaining = damage.health / damage.maxHealth;
    const age = damage.lastHitTime === null ? Infinity : elapsed - damage.lastHitTime;
    const burst = age >= 0 && age < .72;
    const kick = burst ? Math.exp(-age * 10) : 0;
    rack.position.x = burst ? restX - .065 * kick * Math.cos(age * 36) : restX;
    rack.rotation.z = burst ? -.052 * kick * Math.sin(age * 31) : 0;
    materials.rackShell.color.copy(healthyShell).lerp(soot, (1 - remaining) * .89);
    materials.rackTrim.color.copy(healthyTrim).lerp(soot, (1 - remaining) * .81);
    materials.rackShell.emissive.copy(red);
    materials.rackShell.emissiveIntensity = .50 * kick;
    operatingColor.copy(cyan);
    if (remaining <= .25) operatingColor.copy(red);
    else if (remaining <= .60) operatingColor.copy(amber);
    operatingColor.lerp(hot, kick);
    for (let i = 0; i < lamps.length; i++) {
      const powered = remaining > i / lamps.length;
      lamps[i].color.copy(powered ? operatingColor : deadLamp);
      lamps[i].emissive.copy(operatingColor);
      lamps[i].emissiveIntensity = powered ? materials.signal.emissiveIntensity + kick : 0;
    }
    coolingLight.color.copy(operatingColor);
    coolingLight.intensity = coolingLightPower * remaining + kick;

    sparks.visible = burst;
    if (!burst) return;
    const fade = 1 - age / .72;
    for (let i = 0; i < sparks.count; i++) {
      // Sparks eject outward from the wall, fan over the front edge and fall.
      const angle = i * 2.40 + damage.hits * .64;
      velocity.set(.48 + .21 * (i % 4), .5 + 1.16 * Math.sin(angle), 1.27 * Math.cos(angle));
      sparkTransform.position.copy(velocity).multiplyScalar(age + .035);
      sparkTransform.position.y -= 1.32 * age * age;
      velocity.y -= 2.64 * age;
      sparkTransform.quaternion.setFromUnitVectors(up, velocity.normalize());
      sparkTransform.scale.set(.025 * fade, (.10 + .022 * (i % 3)) * fade, .025 * fade);
      sparkTransform.updateMatrix();
      sparks.setMatrixAt(i, sparkTransform.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  }
  return { update };
}
