import { sculpture } from './sculpture.js';
import { applyGrain } from './agent-finishes.js';

// Guardian is an absent colleague's decision proxy, represented by a working office.
export function createArtifact(THREE) {
  const { root, materials, mesh, box, disk, ball, line, finish } = sculpture(THREE);
  materials.brass = new THREE.MeshStandardMaterial({ color: 0xbb9154, metalness: .65, roughness: .3 });
  materials.leaf = new THREE.MeshStandardMaterial({ color: 0x687855, roughness: .9 });
  materials.proxy = new THREE.MeshPhysicalMaterial({ color: 0x2869dd, emissive: 0x1356d9, emissiveIntensity: .2, metalness: .15, roughness: .25, clearcoat: 1 });
  materials.signal = new THREE.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x64c8ff, emissiveIntensity: .7 });
  materials.bulb = new THREE.MeshStandardMaterial({ color: 0xffe5b6, emissive: 0xffbf62, emissiveIntensity: .2 });
  materials.oak = new THREE.MeshStandardMaterial({ color: 0xbb875b, roughness: .51 });
  materials.skin = new THREE.MeshStandardMaterial({ color: 0xc58c69, roughness: .71 });
  materials.hair = new THREE.MeshStandardMaterial({ color: 0x3b241c, roughness: .65 });
  materials.trousers = new THREE.MeshStandardMaterial({ color: 0x484757, roughness: .84 });
  materials.blue.color.setHex(0x143677);
  // A luminous silhouette keeps the proxy distinct from the human visitor.
  materials.proxy.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = 1.0 - max(0.0, dot(normalize(vViewPosition), normal));
      outgoingLight += vec3(0.09, 0.57, 1.0) * pow(edge, 2.3);
      #include <opaque_fragment>
    `);
  };
  const preserved = [], lights = [];
  const keep = (name, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); root.add(g); preserved.push(g); return g;
  };
  const group = (x, y, z, parent = root) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  function round(w, h, d, x, y, z, color = 'ivory', parent = root, radius = .06) {
    const r = Math.min(radius, w / 3, h / 3, d / 3);
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelSize: r / 2, bevelThickness: r / 2, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, 0, -(d - r) / 2);
    const m = mesh(g, color, parent); m.position.set(x, y, z); return m;
  }
  function ring(r, t, x, y, z, color = 'brass', parent = root) {
    const m = mesh(new THREE.TorusGeometry(r, t, 8, 40), color, parent); m.position.set(x, y, z); return m;
  }
  function limb(a, b, radius, color, parent) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), delta = q.clone().sub(p);
    const m = mesh(new THREE.CylinderGeometry(radius * .86, radius, delta.length(), 12), color, parent);
    m.position.copy(p.add(q).multiplyScalar(.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    ball(radius, ...b, color, parent); return m;
  }
  function chair(x, z, angle = 0, color = 'blue', parent = root) {
    const g = group(x, .25, z, parent); g.rotation.y = angle;
    disk(.045, .44, 0, .33, 0, 'ink', g);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 2 / 5, dx = Math.cos(a) * .4, dz = Math.sin(a) * .4;
      limb([0, .15, 0], [dx, .12, dz], .024, 'brass', g);
      const wheel = disk(.065, .065, dx, .08, dz, 'ink', g); wheel.rotation.z = Math.PI / 2;
    }
    round(.67, .12, .66, 0, .57, 0, color, g);
    round(.64, .86, .14, 0, 1.0, -.3, color, g);
    for (let j = 0; j < 4; j++) box(.51, .011, .012, 0, .75 + j * .16, -.222, 'shade', g);
    for (const side of [-1, 1]) {
      line([[side * .36, .59, -.27], [side * .38, .87, -.16], [side * .38, .87, .22], [side * .34, .60, .25]], .022, 'brass', g);
      round(.09, .045, .35, side * .38, .89, .03, 'ink', g);
    }
    return g;
  }
  function seated(x, z, color, angle = 0) {
    const g = keep(`${color}-colleague`, x, .25, z); g.rotation.y = angle;
    const human = color !== 'proxy', skin = human ? 'skin' : color, pants = human ? 'trousers' : color;
    const torso = ball(.28, 0, 1.10, 0, color, g); torso.scale.set(1, 1.45, .65);
    disk(.09, .12, 0, 1.47, 0, color, g);
    const head = group(0, 1.69, -.01, g);
    const face = ball(.22, 0, 0, 0, skin, head); face.scale.set(.87, 1.12, .88);
    ball(.039, 0, -.026, .184, skin, head);
    for (const side of [-1,1]) {
      const eye = ball(.017, side * .072, .022, .18, human ? 'hair' : 'signal', head);
      eye.scale.set(1,.84,.5);
      line([[side*.04,.061,.179],[side*.075,.074,.17],[side*.108,.063,.15]],.009,human?'hair':'blue',head);
    }
    line([[-.046,-.09,.175],[0,-.102,.18],[.046,-.09,.175]],.006,human?'hair':'blue',head);
    if (human) {
      ball(.202, 0, .079, -.045, 'hair', head).scale.set(1,1.01,.93);
      for (let j=0;j<22;j++) {
        const a=j*2.4, r=.165*Math.sqrt((j+1)/22);
        const curl=ball(.062+.011*(j%3),r*Math.sin(a),.245-r*.7,r*Math.cos(a)-.035,'hair',head);
        curl.scale.y=.81;
      }
      for(let j=0;j<9;j++){
        const a=j*.37;
        ball(.069,.15*Math.cos(a),.029-.061*Math.sin(a),-.16*Math.sin(a),'hair',head);
      }
      const collar = ring(.13,.027,0,1.453,0,'paper',g);
      collar.rotation.x=Math.PI/2;
    } else {
      const fringe = ball(.214, 0, .114, -.052, 'proxy', head);
      fringe.scale.set(.98,.78,.96);
      fringe.rotation.z=.14;
    }
    for (const side of [-1, 1]) {
      ball(.046, side * .182, -.02, 0, skin, head);
      limb([side * .15, .82, 0], [side * .18, .74, .40], .1, pants, g);
      limb([side * .18, .74, .40], [side * .19, .17, .43], .075, pants, g);
      round(.17, .10, .30, side * .19, .075, .5, color, g);
    }
    const arm = group(-.24, 1.28, 0, g);
    const elbow = human ? [-.11, -.24, .27] : [-.16,-.106,.24];
    const wrist = human ? [-.09,.005,.47] : [.13,.238,.232];
    limb([0,0,0],elbow,.091,color,arm);
    limb(elbow,wrist,.071,skin,arm);
    ball(.075,...wrist,skin,arm).scale.y=1.1;
    for(let j=0;j<4;j++) {
      const [x,y,z]=wrist;
      const finger=ball(.019,x-.046+j*.031,y+.063,z+.024,skin,arm);
      finger.scale.y=2.7-.27*Math.abs(j-1);
      finger.rotation.z=human?.19:-.34;
    }
    if (human) limb([-.11,-.24,.27],[-.105,-.15,.343],.083,color,arm);
    limb([.25, 1.29, 0], [.39, 1.05, .2], .076, color, g);
    limb([.39, 1.05, .2], [.23, 1.16, .49], .067, color, g);
    ball(.07,.215,1.165,.525,skin,g).scale.set(.94,.64,1.55);
    return { g, head, arm };
  }
  function plant(x, z, scale = 1) {
    const p = group(x, .25, z); p.scale.setScalar(scale);
    const pot = mesh(new THREE.CylinderGeometry(.19, .14, .34, 24), 'paper', p); pot.position.y = .17;
    disk(.17, .02, 0, .34, 0, 'wood', p);
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4, y = .53 + j * .055;
      line([[0, .32, 0], [Math.cos(a) * .1, y, Math.sin(a) * .1]], .012, 'leaf', p);
      const leaf = ball(.13, Math.cos(a) * .18, y, Math.sin(a) * .18, 'leaf', p);
      leaf.scale.set(.5, 1.7, .35); leaf.rotation.z = Math.cos(a) * .8; leaf.rotation.x = Math.sin(a) * .8;
    }
  }
  function paper(x, y, z, parent = root) {
    round(.38, .022, .48, x, y, z, 'ivory', parent, .015);
    for (let j = 0; j < 3; j++) round(.25 - j * .035, .006, .013, x, y + .016, z - .13 + j * .075, 'shade', parent, .004);
  }
  function portrait(x, y, z, parent = root, color = 'blue') {
    round(.32, .43, .045, x, y, z, 'ivory', parent);
    const body = ball(.10, x, y - .09, z + .035, color, parent); body.scale.set(1, .8, .24);
    const head = ball(.063, x, y + .06, z + .035, 'wood', parent); head.scale.z = .28;
  }
  function practical(x, y, z, power, color = 0xffc77d) {
    const g = keep('practical-light', x, y, z); const l = new THREE.PointLight(color, 0, 3.5, 2); g.add(l); lights.push({ l, power });
  }

  // A real workspace: wall fluting, floorboards, cabinetry and an empty seat.
  function floorPlate(w, d, h, y, color, radius) {
    const slab=round(w,d,h,0,y,0,color,root,radius);
    slab.rotation.x=-Math.PI/2;
  }
  floorPlate(6.64,4.86,.15,.075,'oak',.15);
  floorPlate(6.65,4.87,.024,.16,'brass',.024);
  floorPlate(6.62,4.84,.074,.202,'paper',.07);
  for (let j = 0; j < 14; j++) box(6.55, .006, .007, 0, .24, -2.15 + j * .33, 'shade');
  round(6.25, 2.20, .13, 0, 1.35, -2.23, 'paper');
  for (let j = 0; j < 55; j++) disk(.042, 2.16, -3.04 + j * .113, 1.35, -2.14, 'wood');
  round(6.28,.055,.23,0,2.46,-2.20,'oak');
  round(6.23,.022,.03,0,2.431,-2.066,'brass');
  round(1.55, .08, .72, -2.20, 1.16, -1.66,'oak');
  for (const x of [-2.86, -1.54]) round(.10, .88, .58, x, .68, -1.66, 'wood');
  round(.65, .042, .44, -2.24, 1.23, -1.70, 'shade');box(.05, .009, .045, -2.24, 1.256, -1.70);
  chair(-2.55, -.85, .23);
  // Small physical AWAY sign, drawn with strokes so no font or texture dependency.
  const away = group(-1.67, 1.43, -1.28);
  away.scale.setScalar(1.32);
  away.rotation.x=-.14;
  round(.50, .20, .045, 0, 0, 0, 'ivory', away);
  round(.54,.033,.19,0,-.132,0,'brass',away);
  const glyphs = [ [[0,0],[.04,.12],[.08,0],null,[.02,.05],[.06,.05]], [[0,.12],[.02,0],[.04,.07],[.06,0],[.08,.12]], [[0,0],[.04,.12],[.08,0],null,[.02,.05],[.06,.05]], [[0,.12],[.04,.06],[.08,.12],null,[.04,.06],[.04,0]] ];
  glyphs.forEach((points, i) => { let run = []; for (const p of [...points, null]) { if (p) run.push([-.20 + i * .105 + p[0], p[1] - .06, .03]); else { if (run.length > 1) line(run, .008, 'ink', away); run = []; } } });
  plant(-1.23, -1.92, 1.25); plant(2.90, -1.81, .82);
  round(1.25, .73, .54, 2.04, .72, -1.85, 'oak');
  for (const x of [1.5, 2.58]) for (const z of [-2.04, -1.65]) disk(.022, .17, x, .33, z, 'brass');
  for (let j = 0; j < 10; j++) box(.012, .56, .01, 1.52 + j * .115, .72, -1.568, 'shade');
  for (let j = 0; j < 4; j++) round(.075, .22 + j % 2 * .04, .17, 1.71 + j * .087, 1.22, -1.82, j % 2 ? 'paper' : 'ivory');
  const clock = disk(.35, .05, 2.05, 1.96, -2.08); clock.rotation.x = Math.PI / 2; ring(.35, .018, 2.05, 1.96, -2.04);
  for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6; const tick = box(.014, .043, .016, 2.05 + Math.sin(a) * .29, 1.96 + Math.cos(a) * .29, -2.039, 'brass'); tick.rotation.z = -a; }
  line([[1.88, 2.1, -2.025], [2.05, 1.96, -2.025], [2.23, 2.07, -2.025]], .014, 'brass');

  // Rounded fluted decision desk and a blue, human-shaped stand-in.
  const deskX = .16, deskZ = -.55;
  const desk = disk(1, .09, deskX, 1.28, deskZ); desk.scale.set(1.46, 1, .76);
  const base = disk(1, .96, deskX, .75, deskZ, 'oak'); base.scale.set(1.34, 1, .66);
  for (let j = 0; j < 74; j++) { const a = j * Math.PI * 2 / 74; disk(.028, .88, deskX + Math.sin(a) * 1.33, .8, deskZ + Math.cos(a) * .66, 'wood'); }
  for(const y of [.32,1.218])disk(1,.042,deskX,y,deskZ,'brass').scale.set(1.38,1,.70);
  chair(.12, -1.3);
  const proxy = seated(.12, -1.3, 'proxy');
  const shield = new THREE.Shape(); shield.moveTo(0, .12); shield.lineTo(.11, .065); shield.lineTo(.09, -.07); shield.quadraticCurveTo(.055, -.13, 0, -.17); shield.quadraticCurveTo(-.055, -.13, -.09, -.07); shield.lineTo(-.11, .065); shield.closePath();
  const badge = mesh(new THREE.ExtrudeGeometry(shield, { depth: .016, bevelEnabled: false }), 'signal', proxy.g); badge.position.set(0, 1.19, .18);
  round(.86,.034,.58,-.17,1.35,-.62,'oak');
  for (const x of [-.37, .03]) {
    const page = round(.39, .035, .53, x, 1.397, -.62); page.rotation.z = x < 0 ? -.06 : .06;
    for (let j = 0; j < 5; j++) box(.27-j%2*.04, .008, .014, x, 1.421, -.78 + j * .07, 'wood');
  }
  box(.047,.009,.26,-.10,1.423,-.415,'red');
  for (let j = 0; j < 3; j++) {
    const frame=group(-.75+j*.46,1.51,-.08);
    frame.scale.setScalar(.82);
    frame.rotation.x=-.21;
    round(.35,.47,.024,0,0,-.026,'brass',frame);
    portrait(0,0,0,frame,j===1?'red':'blue');
    const hair=ball(.065,0,.087,.04,'hair',frame);
    hair.scale.set(1,.70,.3);
    ball(.049,0,.058,.056,'skin',frame).scale.set(1,1.12,.36);
  }
  round(.46, .022, .19, .86, 1.344, -.38, 'ink');
  for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) box(.031, .006, .025, .69 + a * .046, 1.36, -.44 + b * .043, 'shade');
  disk(.16, .04, .98, 1.34, -.94, 'brass');disk(.025, .20, .98, 1.45, -.94, 'brass');
  round(.65, .44, .065, .98, 1.70, -.94, 'brass'); round(.59, .38, .018, .98, 1.70, -.897, 'ink');
  const bars = [];
  const screen = keep('voice-waveform', .98, 1.70, -.879);
  for (let j = 0; j < 17; j++) bars.push(round(.017, .20, .01, -.24 + j * .03, 0, 0, 'signal', screen, .004));
  disk(.13, .035, -.94, 1.35, -.81, 'brass');
  line([[-.94, 1.36, -.81], [-.94, 1.78, -.81], [-.72, 1.98, -.79], [-.48, 1.97, -.77]], .024, 'brass');
  const shade = mesh(new THREE.SphereGeometry(.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 'brass'); shade.position.set(-.48, 1.95, -.77);
  disk(.15, .013, -.48, 1.952, -.77, 'bulb'); practical(-.48, 1.87, -.69, 2.8);
  practical(.15, 1.7, -.86, .34, 0x669dff);
  for (const x of [-2.7, -.7, 1.2, 2.7]) practical(x, 1.34, -1.78, 1.55, 0xffa046);

  // A teammate consulting by voice. The empty chair stays visibly unoccupied.
  chair(-2.20, 1.12, 2.17, 'paper');
  // Face the decision desk, with a round conversation table between them.
  const teammate = seated(-2.20, 1.12, 'ivory', 2.17);
  disk(.60, .065, -1.37, 1.05, .60, 'oak');
  disk(.59, .022, -1.37, 1.014, .60, 'brass');
  for (let j = 0; j < 3; j++) { const a = j * Math.PI * 2 / 3; disk(.032, .79, -1.37 + Math.cos(a) * .43, .63, .60 + Math.sin(a) * .43, 'brass'); }
  paper(-1.50, 1.10, .71);
  disk(.10, .033, -1.07, 1.10, .53, 'red');line([[-1.07, 1.10, .53], [-1.07, 1.30, .53], [-1.20, 1.38, .53]], .02, 'brass');
  const microphone = ball(.085, -1.21, 1.40, .53, 'red'); microphone.scale.set(1.4, 1, 1);
  for (let j = 0; j < 3; j++) ring(.052, .006, -1.22 + j * .023, 1.4, .582, 'shade').rotation.y = Math.PI / 2;
  disk(.09, .015, -1.05, 1.103, .82);disk(.06, .12, -1.05, 1.17, .82);disk(.05, .008, -1.05, 1.233, .82, 'wood');ring(.037, .010, -.978, 1.18, .82, 'ivory');
  const bubble = keep('consultation-bubble', -1.77, 2.8, 1.03);
  round(.57, .31, .07, 0, 0, 0, 'blue', bubble);
  const tail = mesh(new THREE.ConeGeometry(.075, .16, 3), 'blue', bubble); tail.rotation.z = Math.PI; tail.position.set(-.17, -.17, 0);
  const dots = [-.15, 0, .15].map(x => ball(.031, x, 0, .049, 'ivory', bubble));

  // Three legible outcomes, physically connected to the same decision desk.
  const medallions = [], routes = [], accents=[];
  const outcomes = ['blue', 'red', 'brass'];
  for (let i = 0; i < 3; i++) {
    const x = -.09 + i * 1.07, z = 1.52;
    const accent=materials['outcome'+i]=materials[outcomes[i]].clone();
    accent.emissive.setHex([0x326eff,0xf44222,0xffb339][i]);
    const lamp = new THREE.PointLight(accent.emissive,0,1.15,2);
    keep('tray-light-'+i,x,.68,z+.14).add(lamp);
    accents.push({accent,lamp});
    round(.91,.028,1.00,x,.266,z,'outcome'+i);
    round(.83, .075, .91, x, .30, z, 'paper');
    for (const side of [-1, 1]) round(.065, .19, .91, x + side * .39, .4, z);
    for (const side of [-1, 1]) round(.77, .19, .065, x, .4, z + side * .43);
    paper(x, .365, z + .07);paper(x + .03, .397, z + .04);
    round(.70,.03,.016,x,.434,z+.465,'outcome'+i);
    const badgeGroup = keep(`decision-${i}`, x, .75, z - .27);
    badgeGroup.rotation.x=-.27;
    const disc = disk(.25, .065, 0, 0, 0, 'outcome'+i, badgeGroup); disc.rotation.x = Math.PI / 2;ring(.227, .009, 0, 0, .04, 'wood', badgeGroup);
    if (i === 0) line([[-.12, .015, .05], [-.035, -.08, .05], [.13, .09, .05]], .026, 'ivory', badgeGroup);
    if (i === 1) for (const sign of [-1, 1]) line([[-.095, sign * .095, .05], [.095, -sign * .095, .05]], .026, 'ivory', badgeGroup);
    if (i === 2) { line([[0, -.12, .05], [0, .11, .05]], .03, 'ivory', badgeGroup);line([[-.10, .015, .05], [0, .12, .05], [.10, .015, .05]], .03, 'ivory', badgeGroup); }
    medallions.push(badgeGroup);
    const points = [[.51 + i * .32, 1.24, -.23], [.60 + i * .52, 1.05, .23], [x, .50, .70], [x, .405, z-.44]];
    line(points, .028, 'brass');
    // The tunnel ends at the back wall. Only the slip enters the tray.
    const route = [...points.slice(0,2),[x,.65,.70],[x,.586,z-.27],[x,.44,z+.1]];
    routes.push(new THREE.CatmullRomCurve3(route.map(p => new THREE.Vector3(...p))));
  }
  round(.49, .86, .085, 2.58, .90, .76, 'brass');round(.43, .78, .018, 2.58, .90, .813, 'blue');
  portrait(2.58, .94, .83, root, 'ivory');box(.12, .012, .01, 2.58, .558, .836, 'signal');
  const ringSignal = keep('human-handoff-ring', 2.58, .96, .859);ring(.30, .013, 0, 0, 0, 'signal', ringSignal);
  // A small trail links the voice request to the proxy, then to one outcome at a time.
  const inputPoints = [[-1.18, 1.48, .51], [-.70, 1.66, .38], [-.22, 1.70, -.05], [.1, 1.52, -.57]];
  const inputCurve = new THREE.CatmullRomCurve3(inputPoints.map(p => new THREE.Vector3(...p)));
  const request = keep('travelling-request'); round(.20, .025, .25, 0, 0, 0, 'signal', request);
  const resultCard = keep('routed-decision'); paper(0, 0, 0, resultCard); resultCard.scale.setScalar(.60);
  request.position.copy(inputCurve.getPoint(0));
  resultCard.position.copy(routes[0].getPoint(0));
  const result = finish(60, preserved);
  applyGrain(THREE,result,materials.oak,'oak');
  const framingPoints=[];
  for(const x of [-3.38,3.38]){
    for(const z of [-2.45,2.45])framingPoints.push(new THREE.Vector3(x,0,z));
    framingPoints.push(new THREE.Vector3(x,2.5,-2.25));
    framingPoints.push(new THREE.Vector3(x*.78,3.01,1.1));
  }
  Object.assign(result.userData,{displayBase:false,groundLevel:0,initialYaw:.16,initialElevation:.405,
    framingPoints,cameraFitSway:0,autoOrbit:false});
  // finish() recentres direct children; preserve that offset when following world paths.
  const offset = request.position.clone().sub(inputCurve.getPoint(0)), bubbleY = bubble.position.y;
  let night = false;
  result.userData.setTheme = theme => {
    night = theme === 'dark';
    lights.forEach(({ l, power }) => { l.intensity = power * (night ? .89 : .13); });
    materials.proxy.emissiveIntensity = night ? .48 : .12;
    materials.signal.emissiveIntensity = night ? 1.25 : .5;
    materials.bulb.emissiveIntensity = night ? 1.5 : .15;
    result.userData.studioLightScale = night ? .36 : .89;
  };
  result.userData.showStill = () => result.userData.animate(5);
  result.userData.animate = elapsed => {
    const cycle = elapsed % 18, active = Math.floor(cycle / 6), phase = cycle % 6;
    request.visible = phase < 2.1;
    request.position.copy(inputCurve.getPoint(Math.min(phase / 2.1, 1))).add(offset);
    request.rotation.y = elapsed * 1.2;
    resultCard.visible = phase >= 2.8 && phase < 5.25;
    resultCard.position.copy(routes[active].getPoint(THREE.MathUtils.clamp((phase - 2.8) / 2.0, 0, 1))).add(offset);
    const landed = phase > 4.5 ? Math.sin((phase - 4.5) / 1.5 * Math.PI) : 0;
    const selected = THREE.MathUtils.smoothstep(phase,2.75,3.5) * (1-THREE.MathUtils.smoothstep(phase,5.45,6));
    medallions.forEach((g, i) => {
      const glow=i===active?selected:0;
      g.position.y=.75+offset.y+glow*.23;
      g.scale.setScalar(1+glow*.09+(i===active?landed*.15:0));
      accents[i].accent.emissiveIntensity=glow*.48;
      accents[i].lamp.intensity=glow*(night?.25:.46);
    });
    bars.forEach((bar, i) => { bar.scale.y = .15 + Math.abs(Math.sin(elapsed * 4 + i * .73)) * (.32 + .68 * Math.sin((i + 1) / 18 * Math.PI)); });
    dots.forEach((dot, i) => dot.scale.setScalar(.72 + .28 * Math.sin(elapsed * 3.5 - i * .8)));
    bubble.position.y = bubbleY + Math.sin(elapsed * 1.6) * .035;
    proxy.head.rotation.y = -.36 + Math.sin(elapsed * .65) * .08 + selected*(.36+active*.21);
    proxy.arm.rotation.x = -.04 + Math.sin(elapsed * 1.5) * .06;
    teammate.head.rotation.x = Math.sin(elapsed * 1.3) * .055;
    teammate.arm.rotation.z = Math.sin(elapsed * 1.4) * .14;
    ringSignal.visible = active === 2 && phase > 4.25;
    ringSignal.scale.setScalar(1 + landed * .35);
  };
  result.userData.setTheme('light'); result.userData.animate(0);
  return result;
}
