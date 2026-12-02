/** A small seven-spot ladybug. Local +Z points toward its head; feet rest at Y=0. */
export function createLadybug(T) {
  const ladybug = new T.Group();
  ladybug.name = 'Seven-spot ladybug';

  const red = new T.MeshPhysicalMaterial({
    color: 0xd91c16,
    roughness: .24,
    metalness: .02,
    clearcoat: 1,
    clearcoatRoughness: .14,
  });
  const black = new T.MeshStandardMaterial({ color: 0x111716, roughness: .44 });
  const ivory = new T.MeshStandardMaterial({ color: 0xf5e7c9, roughness: .65 });
  const sphere = new T.SphereGeometry(1, 16, 12);
  const vec = (x, y, z) => new T.Vector3(x, y, z);

  function ellipsoid(material, position, scale) {
    const item = new T.Mesh(sphere, material);
    item.position.set(...position);
    item.scale.set(...scale);
    ladybug.add(item);
    return item;
  }

  ellipsoid(black, [0, .023, 0], [.081, .019, .09]);
  const shell = new T.Mesh(new T.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), red);
  shell.position.y = .027;
  shell.scale.set(.085, .055, .095);
  ladybug.add(shell);

  // Project spots onto the same dome so their edges follow the wing casing.
  function shellPoint(x, z) {
    const dome = Math.sqrt(Math.max(0, 1 - (x / .085) ** 2 - (z / .095) ** 2));
    return [x, .027 + .055 * dome + .00055, z];
  }
  const spotVertices = [], spotIndices = [];
  for (const [x, z, radius] of [
    [-.039, -.043, .014], [.039, -.043, .014],
    [-.052, .002, .014], [.052, .002, .014],
    [-.035, .042, .012], [.035, .042, .012],
    [0, -.071, .013],
  ]) {
    const start = spotVertices.length / 3;
    spotVertices.push(...shellPoint(x, z));
    for (let i = 0; i <= 24; i++) {
      const angle = i * Math.PI / 12;
      spotVertices.push(...shellPoint(x + Math.cos(angle) * radius, z + Math.sin(angle) * radius));
      if (i > 0) spotIndices.push(start, start + i + 1, start + i);
    }
  }
  // A fine seam separates the two red elytra.
  const seamStart = spotVertices.length / 3;
  for (let i = 0; i <= 36; i++) {
    const z = -.094 + i / 36 * .168;
    spotVertices.push(...shellPoint(-.0012, z), ...shellPoint(.0012, z));
    if (i > 0) {
      const k = seamStart + i * 2;
      spotIndices.push(k - 2, k, k - 1, k, k + 1, k - 1);
    }
  }
  const markings = new T.BufferGeometry();
  markings.setAttribute('position', new T.Float32BufferAttribute(spotVertices, 3));
  markings.setIndex(spotIndices);
  markings.computeVertexNormals();
  ladybug.add(new T.Mesh(markings, black));

  ellipsoid(black, [0, .044, .078], [.046, .024, .026]);
  ellipsoid(black, [0, .038, .108], [.027, .02, .024]);
  for (const side of [-1, 1]) {
    ellipsoid(ivory, [side * .03, .058, .089], [.009, .005, .01]);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    for (let index = 0; index < 3; index++) {
      const leg = new T.Group();
      leg.position.set(side * .05, .024, (index - 1) * .05);
      const reach = (index - 1) * .026;
      const curve = new T.CatmullRomCurve3([
        vec(0, 0, 0),
        vec(side * .034, .002, reach * .65),
        vec(side * .052, -.019, reach),
        vec(side * .061, -.024, reach + .006),
      ]);
      leg.add(new T.Mesh(new T.TubeGeometry(curve, 10, .0028, 5, false), black));
      ladybug.add(leg);
      legs.push({ leg, side, phase: (index + (side === 1 ? 1 : 0)) % 2 * Math.PI });
    }
    const antenna = new T.CatmullRomCurve3([
      vec(side * .014, .044, .12),
      vec(side * .024, .05, .136),
      vec(side * .034, .048, .145),
    ]);
    ladybug.add(new T.Mesh(new T.TubeGeometry(antenna, 10, .0018, 5, false), black));
    ellipsoid(black, [side * .034, .048, .145], [.0032, .0032, .0045]);
  }

  ladybug.userData.animate = (time, moving = true, strideScale = 1) => {
    for (const { leg, side, phase } of legs) {
      const stride = moving ? Math.sin(time * 14 + phase) * strideScale : 0;
      leg.rotation.y = stride * .3;
      leg.rotation.z = side * Math.max(0, stride) * .2;
    }
  };
  return ladybug;
}
