import { RUNWAY } from './serverpocalypse-layout.js';

// All fixtures use the same tile and machine scale as the original base.
// The sculpture's final material pass batches these fixed parts with the deck.
export function buildRunway(THREE, { part, mesh, box, plate, cylinder, strut }, deckY) {
  const { boardWidth, tileSize, halfColumns, coolingX, relayX } = RUNWAY;
  const half = boardWidth / 2;
  plate(boardWidth, 4.28, .18, .32, 0, .10, 0, 'chassis');
  plate(boardWidth - .05, 4.23, .04, .31, 0, .29, 0, 'brass');
  plate(boardWidth - .08, 4.20, .10, .30, 0, .34, 0, 'board');
  for (const x of [-half + .68, coolingX, 0, relayX, half - .68]) {
    for (const z of [-1.64, 1.64]) cylinder(.24, .20, .09, x, .045, z, 'port');
  }
  for (const x of [-half + .34, coolingX, 0, relayX, half - .34]) {
    for (const z of [-1.79, 1.79]) {
      cylinder(.083, .083, .022, x, .463, z, 'steel', 8);
      box(.088, .009, .014, x, .478, z, 'port').rotation.y = -.65;
    }
  }
  for (let col = -halfColumns; col <= halfColumns; col++) {
    const x = col * tileSize;
    for (let row = -2; row <= 2; row++) {
      const z = row * tileSize;
      const lane = row === 0 || row === 1;
      box(tileSize - .018, .039, tileSize - .018, x, .46, z, lane ? 'lane' : 'tile');
      if (!lane && (col + row) % 3 === 0) {
        box(.13, .009, .016, x - .18, deckY + .004, z - .21, 'trim');
        box(.016, .009, .08, x - .24, deckY + .004, z - .174, 'trim');
      }
    }
    const cold = x < 0;
    for (const z of [-.24, .84]) {
      box(.33, .009, .020, x, deckY + .004, z, cold ? 'ice' : 'brass');
      if (col % 2 === 0) {
        box(.18, .027, .077, x, .492, z, 'port');
        box(.095, .014, .038, x, .513, z, cold ? 'signal' : 'ember');
      }
    }
    if (col % 4 === 0) {
      for (const side of [-1, 1]) {
        box(.23, .010, .04, x, .488, .30 + side * .058, 'steel').rotation.y = -side * .55;
      }
    }
    // The plated edge is divided into connector banks and recessed service vents.
    if (col % 6 === 0) {
      box(.94, .113, .029, x, .202, 2.142, 'port');
      for (let j = -3; j <= 3; j++) {
        box(.043, .08, .024, x + j * .115, .204, 2.165, 'grille').rotation.z = -.35;
      }
    } else if (col % 3 === 0) {
      for (let j = -3; j <= 3; j++) box(.085, .035, .11, x + j * .125, .354, 2.093, 'brass');
    }
  }

  // Low curbs and chequered transfer pads leave open sight lines across the road.
  for (const x of [-11.1, -8.7, -5.7, -3.7, 2.6, 4.65, 9.7, 12.1]) {
    const cold = x < 0;
    box(1.26, .13, .16, x, .547, 1.44, 'chassis');
    for (const dx of [-.49, .49]) box(.15, .17, .19, x + dx, .568, 1.44, cold ? 'trim' : 'copper');
    box(.82, .025, .04, x, .62, 1.44, cold ? 'signal' : 'ember');
    box(.67, .02, .15, x - .32, .491, 1.12, 'port');
    for (let j = -2; j <= 2; j++) {
      box(.056, .015, .115, x - .32 + j * .112, .508, 1.12, 'brass').rotation.y = -.43;
    }
  }

  // Flanged supply pipes link the home equipment to its heat exchangers. On
  // the hostile approach, ceramic insulators carry a pair of exposed busbars.
  for (let i = 0; i < 9; i++) {
    const x = -12.1 + i * 1.04;
    for (const z of [-1.49, -1.72]) {
      strut([x, .65, z], [x + 1.04, .65, z], .075, 'trim');
      strut([x, .65, z], [x + .081, .65, z], .111, 'blue');
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = 3.5 + i * 1.14;
    box(.23, .105, .58, x, .544, -1.61, 'chassis');
    for (const z of [-1.79, -1.43]) {
      cylinder(.102, .12, .14, x, .65, z, 'white', 8);
      cylinder(.12, .12, .035, x, .707, z, 'red', 8);
      box(1.145, .078, .079, x + .57, .778, z, 'copper');
    }
  }

  const cooling = part('cooling-yard', coolingX, deckY, -.96);
  plate(3.12, 1.32, .11, .13, 0, .015, -.04, 'chassis', cooling);
  for (const [dx, height] of [[-.77, 1.26], [.22, 1.65]]) {
    // Flared forced-draft cooling towers with open fan mouths.
    const profile = [[.44, .14], [.47, .23], [.43, .37], [.31, height * .64],
      [.29, height * .82], [.395, height], [.395, height + .062], [.34, height + .062], [.33, height - .01]];
    const shell = mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 20), 'trim', cooling);
    shell.position.x = dx;
    cylinder(.477, .477, .052, dx, .235, 0, 'blue', 20, cooling);
    cylinder(.329, .332, .032, dx, height * .68, 0, 'ice', 20, cooling);
    cylinder(.337, .34, .037, dx, height + .005, 0, 'port', 20, cooling);
    for (let blade = 0; blade < 7; blade++) {
      const angle = blade * 2 * Math.PI / 7;
      box(.20, .023, .074, dx + .173 * Math.cos(angle), height + .043,
        .173 * Math.sin(angle), 'steel', cooling).rotation.y = -.56 - angle;
    }
    cylinder(.065, .08, .074, dx, height + .052, 0, 'blue', 12, cooling);
    for (const rail of [-1, 1]) {
      strut([dx + rail * .39, .17, .26], [dx + rail * .26, height * .75, .17], .036, 'blue', cooling);
    }
  }
  const pump = part('pump-manifold', 1.07, .19, -.04, cooling);
  cylinder(.26, .30, .63, 0, .34, 0, 'blue', 16, pump);
  for (const y of [.16, .38, .60]) cylinder(.295, .295, .045, 0, y, 0, 'steel', 16, pump);
  strut([0,.50,.16], [0,.50,.43], .074, 'ice', pump);
  strut([0,.50,.43], [-1.94,.50,.43], .074, 'steel', pump);
  for (const x of [-.34, -.93, -1.55]) strut([x,.50,.43], [x+.075,.50,.43], .106, 'blue', pump);
  // The condensers discharge through louvred channels below the foreground walkway.
  for (const dx of [-1, 0, 1]) {
    box(.88, .035, .65, coolingX + dx, .495, 1.48, 'port');
    for (let i = -2; i <= 2; i++) {
      box(.09, .075, .58, coolingX + dx + i * .15, .525, 1.48, 'steel').rotation.z = -.30;
    }
  }

  // Two low banks of blast deflectors flank the mobile defenses at the front.
  for (const x of [-2.38, -1.64, .94, 1.68]) {
    plate(.68, .36, .12, .05, x, deckY, 1.39, 'chassis');
    box(.59, .26, .14, x, .714, 1.35, 'trim').rotation.x = -.23;
    box(.34, .037, .025, x, .751, 1.442, 'white');
  }

  const crossing = part('relay-crossing', relayX, deckY, 0);
  // A diagonal portal leaves the roadway open beneath a suspended relay drum.
  for (const side of [-1, 1]) {
    const px = side * .36, pz = side * 1.43;
    plate(.67, .64, .14, .085, px, .017, pz, 'obsidian', crossing);
    for (const dx of [-.18,.18]) {
      box(.10, 1.63, .14, px + dx, .99, pz, 'orange', crossing);
      box(.037, .76, .025, px + dx, 1.07, pz + .08, 'ember', crossing);
    }
    for (let j = 0; j < 4; j++) {
      const y = .25 + .35 * j;
      const a = j % 2 === 0 ? -.16 : .16;
      strut([px+a,y,pz], [px-a,y+.33,pz], .04, 'steel', crossing);
    }
    box(.57,.16,.40,px,1.87,pz,'obsidian',crossing);
  }
  for (const edge of [-.22, .22]) {
    strut([-.36+edge,1.89,-1.43],[.36+edge,1.89,1.43],.065,'copper',crossing);
    strut([-.36+edge,2.16,-1.43],[.36+edge,2.16,1.43],.052,'orange',crossing);
    for (let bay = 0; bay < 6; bay++) {
      const t = bay / 6, next = (bay + 1) / 6;
      const y = bay % 2 === 0 ? 1.89 : 2.16;
      strut([-.36+edge+.72*t,y,-1.43+2.86*t],
        [-.36+edge+.72*next,4.05-y,-1.43+2.86*next],.031,'steel',crossing);
    }
  }
  for (const z of [-1.25, -.64, .64, 1.25]) {
    const x = .36 * z / 1.43;
    box(.49, .09, .12, x, 1.90, z, 'obsidian', crossing);
    box(.25, .027, .088, x, 1.85, z, 'ember', crossing);
  }
  cylinder(.33,.25,.21,0,2.02,0,'obsidian',12,crossing);
  cylinder(.31,.31,.055,0,2.14,0,'ember',12,crossing);
  cylinder(.20,.28,.11,0,2.218,0,'red',12,crossing);
  strut([0,2.22,0],[0,2.64,0],.027,'steel',crossing);

  // Auxiliary boxes vary the long stretches between the five major landmarks.
  for (const [x, dz, height] of [[-10.42, -.82, .52], [-4.01, -.89, .77], [3.43, -.88, .56], [10.98, -.92, .88]]) {
    const cabinet = part('service-switchgear', x, deckY, dz);
    const paint = x < 0 ? 'blue' : 'red';
    plate(.83, .58, .09, .055, 0, .008, 0, 'chassis', cabinet);
    box(.67, height, .39, 0, .10 + height / 2, 0, paint, cabinet);
    for (let j = 0; j < 4; j++) box(.38, .037, .034, -.055, .19 + j * .082, .212, 'port', cabinet);
    box(.063, .12, .037, .219, .23, .212, x < 0 ? 'signal' : 'ember', cabinet);
    plate(.78, .51, .047, .05, 0, height + .10, 0, 'steel', cabinet);
  }
}
