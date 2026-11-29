import { RUNWAY } from './serverpocalypse-layout.js';

export const DC_CONTACT = Object.freeze({ x: -2.87 - RUNWAY.baseOffset + .365, y: 1.20, z: .37 });
const FLIGHTS = 6;
const SPEED = .88;
const FORMATION = [
  { lag: 0, lane: .32, altitude: 1.16, scale: .95, hp: 400, armor: 15 },
  { lag: .90, lane: .04, altitude: 1.06, scale: .78, hp: 40, armor: 0 },
  { lag: 1.83, lane: .55, altitude: 1.24, scale: .80, hp: 80, armor: 0 },
];
export const FLEET_SIZE = FLIGHTS * FORMATION.length;

function smoothstep(value, low, high) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}
export function laserTowerX(time) {
  const t = time % 12;
  return -.92 + RUNWAY.tileSize * smoothstep(t, 1.5, 3) * (1 - smoothstep(t, 8.2, 9.7));
}

// The existing game rates are all whole multiples of one twelfth of a second.
// A ready tower checks for a target on that clock, independently of paint frames.
const TOWERS = [
  { name: 'laser', cooldown: 3, range: 3.75, z: .69, damage: 5 },
  { name: 'frost', cooldown: 20, range: 3, x: -.57, z: -.99, damage: 20 },
  { name: 'lightning', cooldown: 15, range: 3, x: .83, z: -.93, damage: 80 },
];
const SECONDARY_RADIUS = 2.25 * RUNWAY.tileSize;

function latest(events, time) {
  let low = 0, high = events.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (events[mid].time <= time) low = mid + 1;
    else high = mid;
  }
  return events[low - 1];
}

export function createCombat(THREE, noseReach, fleetOffset) {
  const span = RUNWAY.enemyX - DC_CONTACT.x - noseReach;
  function spawn(slot, life, time, distance) {
    const kind = FORMATION[slot % FORMATION.length];
    return { slot, life, kind, time, distance, arrival: time + (span - distance) / SPEED,
      hp: kind.hp, hits: [], slows: [], killedAt: Infinity };
  }
  const lives = Array.from({ length: FLEET_SIZE }, (_, index) => {
    const offset = Math.floor(index / FORMATION.length) * span / FLIGHTS - 2.5 * SPEED - FORMATION[index % FORMATION.length].lag;
    return [spawn(index, 0, 0, (offset + span) % span)];
  });
  const attacks = { laser: [], frost: [], lightning: [] };
  const dc = [{ time: 0, value: { hits: 0, health: 20, maxHealth: 20, lastHitTime: null, offlineAt: null } }];
  const kills = [];
  const cooldowns = [3, 7, 10];
  const positions = lives.map(() => new THREE.Vector3());
  let nextTick = 0, computedThrough = -1;

  // Slows are stored as disjoint intervals so rendering a previous instant
  // samples exactly the same path the towers used when they fired.
  function distanceAt(creep, time) {
    let slowedSeconds = 0;
    for (const interval of creep.slows) {
      slowedSeconds += Math.max(0, Math.min(time, interval.end) - interval.start);
    }
    return Math.max(0, Math.min(span, creep.distance + SPEED * (time - creep.time - .40 * slowedSeconds)));
  }
  function positionAt(creep, time, position) {
    const { slot, kind } = creep;
    const flown = distanceAt(creep, time);
    const x = RUNWAY.enemyX + (DC_CONTACT.x + noseReach * kind.scale - RUNWAY.enemyX) * flown / span;
    const wave = x * .86 + Math.floor(slot / FORMATION.length) * 1.17;
    const crossing = 1 - smoothstep(Math.abs(x - laserTowerX(time)), .45, 1.65);
    const cruising = smoothstep(span - flown, 0, 1.4);
    const altitude = kind.altitude + .07 * Math.sin(wave * 1.4 + slot % FORMATION.length) + .37 * crossing;
    const lane = .28 + smoothstep(flown, 0, 1.5) * (kind.lane - .28 + .105 * Math.sin(wave));
    position.set(x, DC_CONTACT.y + (altitude - DC_CONTACT.y) * cruising, DC_CONTACT.z + (lane - DC_CONTACT.z) * cruising);
    return flown;
  }
  function slow(creep, time) {
    const previous = creep.slows.at(-1);
    const end = time + 2;
    if (previous && time <= previous.end) {
      creep.arrival += .40 * (end - previous.end);
      previous.end = end;
    } else {
      creep.slows.push({ start: time, end });
      creep.arrival += .40 * 2;
    }
  }
  function hit(creep, time, amount, tower) {
    creep.hp = Math.max(0, creep.hp - Math.max(1, amount - creep.kind.armor));
    const result = { slot: creep.slot, life: creep.life, hp: creep.hp, maxHp: creep.kind.hp,
      killed: creep.hp === 0, position: positions[creep.slot].clone().add(fleetOffset), time, tower };
    creep.hits.push(result);
    if (result.killed) {
      creep.killedAt = time;
      kills.push({ time, count: kills.length + 1 });
    } else if (tower === 'frost') slow(creep, time);
    return result;
  }
  function checkTowers(tick, time) {
    const living = lives.map(history => history.at(-1)).filter(creep => creep.hp > 0);
    for (const creep of living) positionAt(creep, time, positions[creep.slot]);
    // The game's frontmost creep is the one nearest the data center (left).
    living.sort((a, b) => positions[a.slot].x - positions[b.slot].x || a.slot - b.slot);
    for (const [index, tower] of TOWERS.entries()) {
      if (tick < cooldowns[index]) continue;
      const x = tower.x ?? laserTowerX(time);
      const rangeSq = (tower.range * RUNWAY.tileSize) ** 2;
      const primary = living.find(creep => {
        const point = positions[creep.slot];
        return creep.hp > 0 && (point.x - x) ** 2 + (point.z - tower.z) ** 2 <= rangeSq;
      });
      if (!primary) continue;
      const hits = [hit(primary, time, tower.damage, tower.name)];
      if (tower.name !== 'laser') {
        const center = positions[primary.slot];
        for (const neighbor of living) {
          if (neighbor === primary || neighbor.hp === 0) continue;
          const p = positions[neighbor.slot];
          if ((p.x - center.x) ** 2 + (p.z - center.z) ** 2 > SECONDARY_RADIUS ** 2) continue;
          hits.push(hit(neighbor, time, tower.name === 'lightning' ? 68 : tower.damage, tower.name));
          if (tower.name === 'lightning') break;
        }
      }
      attacks[tower.name].push({ time, hits });
      cooldowns[index] = tick + tower.cooldown;
    }
  }
  function arrivals(time) {
    const due = lives.map(history => history.at(-1)).filter(creep => creep.arrival <= time);
    due.sort((a, b) => a.arrival - b.arrival || a.slot - b.slot);
    for (const creep of due) {
      if (creep.hp > 0) {
        const hits = dc.length, health = 20 - hits;
        dc.push({ time: creep.arrival, value: { hits, health, maxHealth: 20, lastHitTime: creep.arrival,
          offlineAt: health === 0 ? creep.arrival : null } });
      }
      // A destroyed slot stays empty until its next scheduled departure.
      lives[creep.slot].push(spawn(creep.slot, creep.life + 1, creep.arrival, 0));
      if (dc.at(-1).value.health === 0) break;
    }
  }
  function ensure(time) {
    if (time <= computedThrough || dc.at(-1).value.health === 0) return;
    for (; nextTick / 12 <= time; nextTick++) {
      const tickTime = nextTick / 12;
      arrivals(tickTime);
      if (dc.at(-1).value.health === 0) break;
      checkTowers(nextTick, tickTime);
    }
    if (dc.at(-1).value.health > 0) arrivals(time);
    computedThrough = time;
  }
  function damageAt(time) {
    ensure(time);
    return (latest(dc, time) ?? dc[0]).value;
  }
  function attacksAt(time) {
    ensure(time);
    return { laser: latest(attacks.laser, time) ?? null, frost: latest(attacks.frost, time) ?? null,
      lightning: latest(attacks.lightning, time) ?? null, kills: latest(kills, time)?.count ?? 0 };
  }
  return { span, damageAt, attacksAt, positionAt, creepAt: (slot, time) => latest(lives[slot], time),
    lastHit: (creep, time) => latest(creep.hits, time) };
}
