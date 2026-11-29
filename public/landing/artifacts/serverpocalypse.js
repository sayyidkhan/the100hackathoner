// A miniature battlefield built into a cutaway circuit board.
import { sculpture } from './sculpture.js';
import { createBattlefieldRoute } from './serverpocalypse-route.js';
import { createDroneWaves, DC_CONTACT, laserTowerX } from './serverpocalypse-waves.js';
import { createTowerFire } from './serverpocalypse-tower-fire.js';
import { createRackImpact } from './serverpocalypse-rack-impact.js';
import { RUNWAY } from './serverpocalypse-layout.js';
import { buildRunway } from './serverpocalypse-runway.js';
import { createCounterattack } from './serverpocalypse-counterattack.js';

export function createArtifact(THREE) {
  const { root, materials, mesh, box, disk, ball, finish } = sculpture(THREE);
  const colours = {
    chassis: 0x253341, board: 0x344851, tile: 0x465c65, lane: 0x2a3740,
    steel: 0xa1bac4, port: 0x132632, brass: 0xca9961, white: 0xe9ece0,
    blue: 0x23539a, ice: 0x82e3ee, signal: 0x45ecee, coil: 0xad8ef3,
    orange: 0xd64b21, ember: 0xff9a3c, copper: 0x894333, obsidian: 0x332d36,
    grille: 0x47545b, trim: 0x58727e, red: 0x8f3028, glass: 0x12485c,
  };
  for (const [name, color] of Object.entries(colours)) {
    materials[name] = new THREE.MeshStandardMaterial({ color, metalness: .32, roughness: .42 });
  }
  for (const name of ['signal', 'ice', 'coil', 'ember']) {
    materials[name].emissive.setHex(colours[name]);
    materials[name].emissiveIntensity = .5;
  }
  for (const name of ['steel', 'grille', 'brass']) {
    materials[name].metalness = .71;
    materials[name].roughness = .39;
  }
  materials.glass.metalness = .64;
  materials.glass.roughness = .19;
  materials.port.roughness = .75;
  materials.lane.roughness = .86;
  materials.tile.roughness = .82;
  materials.rackShell = materials.blue.clone();
  materials.rackTrim = materials.steel.clone();
  const rackLamps = Array.from({ length: 4 }, (_, i) => {
    const lamp = materials.signal.clone();
    lamp.name = 'rack-status-' + i;
    materials[lamp.name] = lamp;
    return lamp;
  });
  const articulated = [];
  function part(name, x, y, z, parent = root) {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }
  function moving(name, x, y, z) {
    const group = part(name, x, y, z);
    articulated.push(group);
    return group;
  }
  function cylinder(top, bottom, height, x, y, z, colour, sides = 12, parent = root) {
    const item = mesh(new THREE.CylinderGeometry(top, bottom, height, sides), colour, parent);
    item.position.set(x, y, z);
    return item;
  }
  function plate(width, depth, thickness, cut, x, y, z, colour, parent = root) {
    const w = width / 2, d = depth / 2;
    const outline = new THREE.Shape();
    const corners = [[-w + cut, -d], [w - cut, -d], [w, -d + cut], [w, d - cut],
      [w - cut, d], [-w + cut, d], [-w, d - cut], [-w, -d + cut]];
    outline.moveTo(...corners[0]);
    for (const corner of corners.slice(1)) outline.lineTo(...corner);
    outline.closePath();
    const geometry = new THREE.ExtrudeGeometry(outline, {
      depth: thickness, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 1,
    });
    geometry.rotateX(-Math.PI / 2);
    const item = mesh(geometry, colour, parent);
    item.position.set(x, y, z);
    return item;
  }
  const up = new THREE.Vector3(0, 1, 0);
  function strut(a, b, radius, colour, parent = root) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start);
    const item = cylinder(radius, radius, direction.length(), 0, 0, 0, colour, 8, parent);
    item.position.copy(start).lerp(end, .5);
    item.quaternion.setFromUnitVectors(up, direction.normalize());
    return item;
  }
  // A face-on polygon keeps insignia and stamped armour edges crisp at close range.
  function panel(points, depth, x, y, z, colour, parent) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    const face = mesh(new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: false, curveSegments: 1,
    }), colour, parent);
    face.position.set(x, y, z);
    return face;
  }
  // Moving pieces cannot join the board's static batch. Bake their rigid detail
  // by material, leaving joints such as the turret's rotating head untouched.
  function batchRigidDetails(group) {
    const batches = new Map();
    for (const piece of [...group.children]) {
      if (!piece.isMesh) continue;
      const geometry = piece.geometry.index ? piece.geometry.toNonIndexed() : piece.geometry.clone();
      piece.updateMatrix();
      geometry.applyMatrix4(piece.matrix);
      const batch = batches.get(piece.material) ?? { positions: [], normals: [] };
      batches.set(piece.material, batch);
      batch.positions.push(...geometry.attributes.position.array);
      batch.normals.push(...geometry.attributes.normal.array);
      group.remove(piece);
      geometry.dispose();
      piece.geometry.dispose();
    }
    for (const [material, batch] of batches) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3));
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(batch.normals,3));
      const piece = new THREE.Mesh(geometry,material);
      piece.castShadow = piece.receiveShadow = true;
      group.add(piece);
    }
  }

  const { baseOffset } = RUNWAY;
  const deckY = .48;
  buildRunway(THREE, { part, mesh, box, plate, cylinder, strut }, deckY);
  // Printed board traces fan out from the route to the contacts at the edge.
  for (let i = 0; i < 4; i++) {
    const x = .62 + i * .22, z = 1.33 + i * .065;
    strut([x, .46, 1.27], [x, .46, z], .012, 'brass');
    strut([x, .46, z], [x + .35, .46, z + .32], .012, 'brass');
    strut([x + .35, .46, z + .32], [x + .63, .46, z + .32], .012, 'brass');
    cylinder(.036, .036, .012, x + .63, .464, z + .32, 'brass');
  }

  // Server magazines are layered individual hot-swap drawers with metal ears and status lights.
  function rack(x, z, units) {
    const height = .28 + units * .205;
    const g = part('server-magazine', x, deckY, z);
    plate(.90, .94, .12, .13, 0, .014, 0, 'chassis', g);
    box(.73, height, .67, 0, height / 2 + .13, 0, 'rackShell', g);
    box(.68, height - .05, .055, 0, height / 2 + .13, .345, 'port', g);
    for (const dx of [-.32, .32]) box(.049, height, .07, dx, height / 2 + .13, .381, 'rackTrim', g);
    for (let j = 0; j < units; j++) {
      const y = .31 + j * .205;
      box(.55, .155, .077, 0, y, .386, 'chassis', g);
      box(.15, .033, .02, -.135, y + .011, .433, 'steel', g);
      for (let vent = 0; vent < 3; vent++) {
        box(.016, .065, .014, -.013 + vent * .044, y, .434, 'grille', g);
      }
      const bank = Math.floor(j * rackLamps.length / units);
      box(.061, .038, .02, .188, y + .011, .433, rackLamps[bank].name, g);
      for (const side of [-1, 1]) box(.018, .113, .33, side * .373, y, 0, 'board', g);
    }
    const roof = height + .15;
    plate(.85, .80, .095, .09, 0, roof, 0, 'rackTrim', g);
    disk(.242, .04, 0, roof + .12, 0, 'port', g);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      box(.14, .022, .068, .10 * Math.cos(a), roof + .155, .10 * Math.sin(a), 'steel', g).rotation.y = -.5 - a;
    }
    disk(.055, .036, 0, roof + .16, 0, 'blue', g);
    for (const dx of [-.30, .30]) box(.037, .026, .41, dx, roof + .11, 0, rackLamps[3].name, g);
    for (const side of [-1, 1]) {
      for (const z of [-.25, .24]) {
        box(.045, height * .80, .055, side * .378, height * .52 + .145, z, 'chassis', g);
      }
      for (let j = 0; j < units - 1; j++) {
        box(.03,.045,.24,side*.390,.42+j*.204,0,'trim',g).rotation.x = -.15;
      }
      box(.026,height*.48,.028,side*.408,height*.62,.223,rackLamps[1].name,g);
    }
    return g;
  }
  rack(-2.68 - baseOffset, -.76, 7);
  rack(-1.72 - baseOffset, -.99, 9);
  const struckRack = rack(DC_CONTACT.x - .365, DC_CONTACT.z, 4);
  struckRack.name = 'struck-server-rack';
  batchRigidDetails(struckRack);
  articulated.push(struckRack);

  // Armoured copper conduits feed the chilled water manifold behind the home racks.
  for (const offset of [-3.02,-2.82,-2.62]) {
    const x = offset - baseOffset;
    strut([x,.55,-1.05], [x,.55,-1.62], .058,'steel');
    strut([x,.55,-1.62], [x+.16,.55,-1.78],.058,'blue');
    strut([x+.16,.55,-1.78], [x+.91,.55,-1.78],.058,'blue');
    for (const dz of [-1.29,-1.50]) box(.14,.13,.045,x,.55,dz,'chassis');
  }

  // The opposing data center is a fortified foundry. The black racks flank an open
  // reactor vault so the containment rings remain visible under the front lintel.
  const gate = moving('opposing-data-center', RUNWAY.enemyX, deckY, -.77);
  plate(1.87,1.62,.105,.22,0,.012,-.09,'obsidian',gate);
  plate(1.73,1.48,.072,.18,0,.114,-.09,'copper',gate);
  plate(.98,.98,.062,.14,0,.182,.025,'port',gate);
  cylinder(.29,.35,.10,0,.292,.045,'steel',16,gate);
  cylinder(.246,.269,.055,0,.363,.045,'ember',20,gate);
  cylinder(.202,.228,.047,0,.405,.045,'obsidian',20,gate);
  // A pair of crooked, heat-shielded cooling stacks silhouette the roof.
  for (const [x, z, height] of [[-.52,-.42,1.47],[.48,-.48,1.83]]) {
    const stack = part('exhaust-stack', x, .19, z, gate);
    box(.43,height,.40,0,height/2,0,'obsidian',stack);
    for (let i=0; i<4; i++) {
      box(.47,.059,.45,0,height*(.58+i*.087),0, i%2 ? 'grille' : 'red',stack);
      box(.24,.028,.017,0,height*(.58+i*.087)-.048,.21,'ember',stack);
    }
    cylinder(.25,.29,.13,0,height+.032,0,'copper',8,stack);
    cylinder(.202,.202,.035,0,height+.107,0,'ember',12,stack);
    cylinder(.151,.151,.018,0,height+.133,0,'port',12,stack);
    for (const shift of [-.08,.08]) box(.030,.020,.29,shift,height+.149,0,'grille',stack);
  }
  for (const side of [-1, 1]) {
    const x = side * .56;
    const bank = part('enemy-server-bank',x,.19,.08,gate);
    const armour = [[-.20,0],[.20,0],[.20,1.14],[.12,1.32],[-.12,1.32],[-.20,1.14]];
    panel(armour,.62,0,0,-.32,'red',bank);
    box(.32,1.04,.055,0,.61,.316,'obsidian',bank);
    for (let j=0; j<5; j++) {
      const y=.18+j*.186;
      box(.27,.139,.04,0,y,.357,'chassis',bank);
      box(.105,.027,.023,-.048,y+.015,.384,'ember',bank);
      box(.044,.051,.016,.069,y,.385,'grille',bank);
    }
    for (const outer of [-1,1]) {
      box(.037,1.04,.068,outer*.166,.62,.337,'copper',bank);
    }
    const shield = panel([[-.15,0],[.15,0],[.15,.72],[.068,.91],[-.15,.86]],.095,
      side*.22,.23,-.04,'orange',bank);
    shield.rotation.y=side*Math.PI/2;
    strut([side*.22,.17,-.19],[side*.22,.98,-.19],.037,'brass',bank);
    plate(.47,.67,.063,.069,0,1.22,0,'obsidian',bank);
    strut([x,1.38,.20],[side*.33,1.65,.20],.105,'copper',gate);
    strut([x,1.38,-.19],[side*.33,1.65,-.19],.105,'copper',gate);
    box(.035,.77,.044,side*.357,.81,.235,'ember',gate);
    // Rail-mounted landing lamps guide newly launched drones into the lane.
    for (let j=0; j<3; j++) {
      box(.056,.027,.092,side*.375,.20-j*.044,.47+j*.105,'ember',gate);
    }
  }
  for (let step=0; step<3; step++) {
    box(.69,.069-step*.014,.113,0,.179-step*.050,.48+step*.112,'grille',gate);
  }
  plate(.90,.65,.14,.12,0,1.55,0,'obsidian',gate);
  panel([[-.41,.11],[-.33,0],[.33,0],[.41,.11],[.31,.19],[-.30,.19]],.06,
    0,1.49,.285,'orange',gate);
  panel([[-.115,.12],[0,.01],[.115,.12],[.076,.12],[0,.059],[-.075,.12]],.025,
    0,1.50,.351,'ember',gate);
  for (const x of [-.29,.29]) {
    box(.12,.028,.032,x,1.592,.356,'obsidian',gate);
  }
  const portal = moving('opposing-core-crystal', RUNWAY.enemyX, deckY + .955, -.72);
  const coreStone = mesh(new THREE.OctahedronGeometry(.275), 'ember', portal);
  coreStone.scale.set(.74,1.46,.74);
  for (const tilt of [-.57,.57]) {
    const ring=mesh(new THREE.TorusGeometry(.286,.019,7,40),'brass',portal);
    ring.rotation.set(tilt,.31,tilt);
  }

  // A pair of continuous tracks carries the laser tower. Each belt wraps four hubs.
  const turret = moving('mobile-laser-tower', -.92, deckY, .69);
  const belt = new THREE.Shape();
  belt.moveTo(-.26, -.14);
  belt.lineTo(.26, -.14);
  belt.absarc(.26, 0, .14, -Math.PI / 2, Math.PI / 2, false);
  belt.lineTo(-.26, .14);
  belt.absarc(-.26, 0, .14, Math.PI / 2, Math.PI * 1.5, false);
  for (const side of [-1, 1]) {
    const tread = mesh(new THREE.ExtrudeGeometry(belt, { depth: .15, bevelEnabled: false, curveSegments: 8 }), 'port', turret);
    tread.position.set(0, .155, side * .32 - .075);
    for (const x of [-.255, -.085, .085, .255]) {
      const wheel = cylinder(.077, .077, .036, x, .155, side * .399, 'steel', 12, turret);
      wheel.rotation.x = Math.PI / 2;
      const bearing = cylinder(.033, .033, .014, x, .155, side * .423, 'board', 8, turret);
      bearing.rotation.x = Math.PI / 2;
      box(.062, .029, .156, x, .293, side * .32, 'steel', turret);
    }
  }
  plate(.76, .64, .13, .14, 0, .23, 0, 'blue', turret);
  for (const side of [-1,1]) {
    plate(.75,.14,.035,.04,-.012,.286,side*.323,'blue',turret);
    box(.14,.033,.048,.216,.336,side*.322,'ice',turret);
  }
  cylinder(.19, .25, .18, 0, .40, 0, 'steel', 12, turret);
  cylinder(.233,.233,.04,0,.48,0,'port',16,turret);
  const optic = part('tracking-optics', 0, .54, 0, turret);
  plate(.39,.34,.25,.08,-.024,.015,0,'blue',optic);
  plate(.24,.20,.030,.036,-.069,.28,0,'chassis',optic);
  box(.095,.021,.086,-.066,.319,0,'glass',optic);
  const cheek = [[-.21,.02],[.08,.02],[.22,.105],[.22,.205],[.13,.245],[-.16,.245],[-.24,.17]];
  for (const side of [-1,1]) {
    panel(cheek,.052,.012,0,side*.166-.026,'blue',optic);
    box(.126,.040,.013,-.074,.164,side*.197,'white',optic).rotation.z=-.25;
    for (let j=0; j<3; j++) box(.03,.079,.016,.025+j*.045,.12,side*.198,'grille',optic).rotation.z=-.25;
    strut([.10,.139,side*.101],[.53,.139,side*.101],.064,'chassis',optic);
    strut([.40,.139,side*.101],[.54,.139,side*.101],.079,'steel',optic);
    strut([.53,.139,side*.101],[.56,.139,side*.101],.059,'port',optic);
    strut([.55,.139,side*.101],[.569,.139,side*.101],.033,'signal',optic);
  }

  const frost = part('frost-tower', -.57, deckY, -.99);
  cylinder(.28, .36, .12, 0, .08, 0, 'chassis', 8, frost);
  cylinder(.282,.29,.035,0,.15,0,'signal',8,frost);
  cylinder(.19, .26, .33, 0, .29, 0, 'steel', 8, frost);
  for (let i = 0; i < 3; i++) {
    const a=i*Math.PI*2/3+.27, dx=Math.cos(a), dz=Math.sin(a);
    strut([dx*.29,.14,dz*.29],[dx*.183,.49,dz*.183],.043,'chassis',frost);
    strut([dx*.183,.49,dz*.183],[dx*.155,.59,dz*.155],.028,'ice',frost);
  }
  for (const [x, z, scale, tilt] of [[0, 0, .48, 0], [-.16, .04, .29, -.34], [.16, .075, .32, .32]]) {
    const shard = mesh(new THREE.OctahedronGeometry(1), 'ice', frost);
    shard.scale.set(.14, scale, .13);
    shard.position.set(x, .44 + scale * .57, z);
    shard.rotation.z = -tilt;
  }
  const coil = part('lightning-tower', .83, deckY, -.93);
  cylinder(.31, .38, .15, 0, .09, 0, 'chassis', 8, coil);
  cylinder(.10, .21, .82, 0, .54, 0, 'steel', 8, coil);
  for (let i = 0; i < 4; i++) {
    const ring=mesh(new THREE.TorusGeometry(.195-i*.013,.037,8,28),'brass',coil);
    ring.position.y=.39+i*.155;
    ring.rotation.x=Math.PI/2;
  }
  for (const side of [-1,1]) {
    strut([side*.28,.13,0],[side*.33,.84,0],.047,'chassis',coil);
    strut([side*.33,.84,0],[side*.24,1.06,0],.035,'steel',coil);
    ball(.047,side*.24,1.06,0,'coil',coil);
  }
  ball(.19, 0, 1.04, 0, 'coil', coil);

  // Faceted swept wings have a raised spar and a recessed trailing edge.
  // Their silhouette stays legible above the grid at the default camera distance.
  function droneWing(side) {
    const corners = [
      [-.25, .028, .065], [-.11, .068, .34], [.22, -.005, .54],
      [.084, .004, .30], [.29, -.025, .245], [.12, .004, .075],
    ];
    const ridge = [-.036, .128, .225];
    const positions = [];
    for (let i = 0; i < corners.length; i++) {
      for (const [x, y, z] of [ridge, corners[i], corners[(i + 1) % corners.length]]) {
        positions.push(x, y, z * side);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  const wingGeometry = [-1, 1].map(droneWing);
  materials.orange.side = THREE.DoubleSide;
  function dronePrototype() {
    const craft = new THREE.Group();
    const hull = mesh(new THREE.OctahedronGeometry(.29), 'copper', craft);
    hull.scale.set(1.42, .48, .62);
    for (const side of [-1, 1]) {
      mesh(wingGeometry[(side + 1) / 2], 'orange', craft);
      strut([-.14, .072, side * .24], [.09, .057, side * .405], .018, 'copper', craft);
      strut([-.10,.102,side*.215],[.087,.052,side*.349],.012,'brass',craft);
      strut([.125,.015,side*.14],[.235,.015,side*.14],.051,'obsidian',craft);
      strut([.224,.015,side*.14],[.263,.015,side*.14],.037,'ember',craft);
    }
    const canopy = mesh(new THREE.SphereGeometry(1, 10, 6), 'glass', craft);
    canopy.scale.set(.158, .076, .107);
    canopy.position.set(-.082, .088, 0);
    const tail=panel([[0,0],[.15,0],[.132,.116],[.081,.13]],.023,.106,.038,-.012,'red',craft);
    tail.rotation.x=.09;
    const eye = cylinder(.069, .069, .039, -.31, .021, 0, 'ember', 12, craft);
    eye.rotation.z = Math.PI / 2;
    batchRigidDetails(craft);
    return craft;
  }
  const fleet = moving('enemy-drone-flights', 0, 0, 0);
  const droneWaves = createDroneWaves(THREE, dronePrototype(), fleet);

  // This meter sits inside its own instrument housing at the front of the game board.
  const microphone = part('voice-input-microphone', -2.99 - baseOffset, .453, 1.59);
  microphone.rotation.y = .1;
  plate(.50, .44, .065, .065, 0, .018, 0, 'chassis', microphone);
  plate(.42, .36, .061, .055, 0, .083, 0, 'steel', microphone);
  cylinder(.081, .126, .12, 0, .192, 0, 'port', 16, microphone);
  cylinder(.048, .064, .19, 0, .32, 0, 'steel', 12, microphone);
  strut([-.214, .465, 0], [-.15, .399, 0], .029, 'steel', microphone);
  strut([-.15, .399, 0], [.15, .399, 0], .029, 'steel', microphone);
  strut([.15, .399, 0], [.214, .465, 0], .029, 'steel', microphone);
  for (const side of [-1, 1]) {
    strut([side * .214, .465, 0], [side * .214, .67, 0], .029, 'steel', microphone);
    strut([side * .156, .66, 0], [side * .233, .66, 0], .046, 'chassis', microphone);
  }
  const capsule = part('silver-capsule', 0, .699, 0, microphone);
  capsule.rotation.x = -.19;
  const shell = mesh(new THREE.CapsuleGeometry(.163, .154, 5, 16), 'steel', capsule);
  shell.scale.z = .76;
  const grille = mesh(new THREE.CapsuleGeometry(.131, .130, 5, 16), 'port', capsule);
  grille.scale.z = .22;
  grille.position.z = .116;
  for (let i = -2; i <= 2; i++) {
    box(.208 - Math.abs(i) * .012, .019, .020, 0, i * .052, .145, 'white', capsule);
  }
  const meterX = -1.66 - baseOffset;
  plate(2.25, .45, .09, .072, meterX, .452, 1.75, 'steel');
  plate(2.11, .36, .04, .054, meterX, .546, 1.75, 'port');
  const voiceMeter = moving('voice-command-meter', meterX, .59, 1.75);
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(.046,.011,.22),materials.signal,21);
  const barTransform = new THREE.Object3D();
  for (let i=0; i<bars.count; i++) {
    barTransform.position.set((i-10)*.089,.006,0);
    barTransform.updateMatrix();
    bars.setMatrixAt(i,barTransform.matrix);
  }
  bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bars.computeBoundingSphere();
  voiceMeter.add(bars);

  // Keep the fortress independently pickable after the rest of the board is
  // batched. Its stacks and server banks are rigid parts of the same target.
  for (const module of [...gate.children]) {
    if (!module.isGroup) continue;
    for (const piece of [...module.children]) gate.attach(piece);
    gate.remove(module);
  }
  for (const assembly of [optic,turret,portal,gate]) batchRigidDetails(assembly);
  const model = finish(84, articulated);
  const towerFire = createTowerFire(THREE, model, {
    frostOrigin: frost.position.clone().add(new THREE.Vector3(0, 1.19, 0)),
    lightningOrigin: coil.position.clone().add(new THREE.Vector3(0, 1.04, 0)),
  });
  // Short-range practical lights pick out nearby vents, stair treads and deck
  // seams without requiring additional shadow passes as the scout moves.
  const reactorGlow = new THREE.PointLight(0xff741f,2.8,2.05,2);
  reactorGlow.name = 'reactor-spill';
  reactorGlow.position.set(RUNWAY.enemyX,1.33,-.43);
  const serverGlow = new THREE.PointLight(0x39e4f1,1.75,1.76,2);
  serverGlow.name = 'server-cooling-spill';
  serverGlow.position.set(-2.18-baseOffset,.76,-.07);
  model.add(reactorGlow,serverGlow);
  const rackImpact = createRackImpact(THREE, model, struckRack, DC_CONTACT, materials, rackLamps, serverGlow);
  let coolingLightPower = 1.75;
  const counterattack = createCounterattack(THREE, model);
  const route = createBattlefieldRoute(THREE, model);
  model.name = 'serverpocalypse-voice-defense';
  const muzzle = new THREE.Vector3();
  function animate(elapsed) {
    let damage = droneWaves.damageAt(elapsed);
    let battleTime = damage.offlineAt ?? elapsed;
    const offense = counterattack.update(battleTime);
    if (offense.defeatedAt !== null && offense.defeatedAt < battleTime) {
      battleTime = offense.defeatedAt;
      damage = droneWaves.damageAt(battleTime);
    }
    model.userData.offenseState = offense;
    model.userData.dcDamage = damage;
    const phase = battleTime % 12;
    turret.position.x = laserTowerX(battleTime);
    portal.rotation.y = battleTime * .53;
    const impact = offense.lastHitTime === null ? 0 : Math.max(0, 1 - (elapsed - offense.lastHitTime) / .45);
    portal.scale.setScalar(offense.health === 0 ? .38 : 1 + impact * .24);
    const attacks = droneWaves.advance(battleTime);
    model.userData.creepsStopped = attacks.kills;
    if (attacks.laser && battleTime - attacks.laser.time < .6) {
      const target = attacks.laser.hits[0].position;
      const dx = target.x - turret.position.x, dz = target.z - turret.position.z;
      optic.rotation.y = -Math.atan2(dz, dx);
      optic.rotation.z = Math.atan2(target.y - turret.position.y - .68, Math.hypot(dx, dz));
    } else {
      optic.rotation.y = Math.sin(battleTime * .6) * .28;
      optic.rotation.z = .06;
    }
    // Use the barrel tip in board space, the same space as the confirmed hit.
    turret.updateMatrix();
    optic.updateMatrix();
    muzzle.set(.569, .139, .101).applyMatrix4(optic.matrix).applyMatrix4(turret.matrix);
    towerFire.update(battleTime, attacks, muzzle, damage.health > 0 && offense.health > 0);
    rackImpact.update(elapsed, damage, coolingLightPower);
    route.update(elapsed);
    const speech = Math.max(0, 1 - Math.abs(phase - 1.45) / 1.05, 1 - Math.abs(phase - 8.15) / 1.05);
    for (let i = 0; i < bars.count; i++) {
      const envelope = .24 + .76 * Math.sin(Math.PI * (i + .5) / bars.count);
      barTransform.position.x = (i - 10) * .089;
      barTransform.scale.z = damage.health === 0 ? .04 : .15 + (.20 + speech) * envelope * Math.abs(Math.sin(i * 1.8 + battleTime * 3.1) * Math.cos(i * .47 - battleTime));
      barTransform.updateMatrix();
      bars.setMatrixAt(i,barTransform.matrix);
    }
    bars.instanceMatrix.needsUpdate = true;
  }

  Object.assign(model.userData, {
    displayBase: false, groundLevel: 0, realTimeAnimation: true,
    initialYaw: .36, initialElevation: .55, autoOrbit: false, cameraFitSway: 0,
    animate, scoutRoute: route, counterattack, enemyBaseTargets: [gate, portal],
    setTheme(theme) {
      const dark = theme === 'dark';
      materials.board.color.setHex(dark ? 0x2b454d : colours.board);
      materials.signal.emissiveIntensity = dark ? .94 : .42;
      materials.ember.emissiveIntensity = dark ? .76 : .38;
      materials.coil.emissiveIntensity = dark ? .70 : .28;
      reactorGlow.intensity = dark ? 2.8 : 1.95;
      coolingLightPower = dark ? 1.75 : 1.12;
      route.setTheme(theme);
    },
  });
  animate(0);
  return model;
}
