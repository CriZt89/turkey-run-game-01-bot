// World simulation: the turkey, the farmer, obstacles, pickups.
// Pure logic — no drawing here. main.js renders what this produces.
import { CFG, zoneAt } from './config.js';
import { mulberry32, pick, range, chance } from './random.js';

const OBSTACLE_DEFS = {
  // Hitboxes are narrower than the drawings on purpose: a jump that
  // looks like it clears must clear (forgiving collision).
  fence: { w: 30, h: 54, y: 'ground', weight: 3 },
  haybale: { w: 68, h: 58, y: 'ground', weight: 2 },
  pin: { w: 58, h: 26, y: 'ground', weight: 2 },
  oven: { w: 100, h: 98, y: 'ground', weight: 2 },
  knife: { w: 22, h: 76, y: 'sky', weight: 2 },
  haystack: { w: 92, h: 72, y: 'ground', weight: 1 },
};

export function createWorld(seed = 20261128) {
  const rng = mulberry32(seed);
  return {
    rng,
    seed,
    time: 0,
    distanceM: 0,
    scroll: CFG.baseScroll,
    score: 0,
    lives: CFG.lives,
    player: {
      x: 220, y: CFG.groundY, vy: 0, w: 62, h: 74,
      onGround: true, jumps: 0, sliding: false, slideTimer: 0,
      invuln: 0, runPhase: 0,
    },
    farmer: { x: CFG.farmerStartX, y: CFG.groundY, pauseTimer: 0, runPhase: 0, spotted: false },
    obstacles: [],
    corns: [],
    particles: [],
    spawnTimer: 70,
    over: false,
    outcome: null, // 'caught' | 'escaped'
    events: [],
  };
}

function playerBox(p) {
  if (p.sliding) return { x: p.x - 34, y: p.y - 40, w: 78, h: 40 };
  // Standing box is narrower than the drawn bird: forgiveness for jumps.
  return { x: p.x - 24, y: p.y - p.h, w: 48, h: p.h };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function shrink(r, px) {
  return { x: r.x + px, y: r.y + px, w: r.w - px * 2, h: r.h - px * 2 };
}

function spawnObstacle(world) {
  const zone = zoneAt(world.distanceM);
  const kinds = zone.hazards.filter((k) => OBSTACLE_DEFS[k]);
  const bag = [];
  for (const k of kinds) {
    for (let i = 0; i < OBSTACLE_DEFS[k].weight; i++) bag.push(k);
  }
  const kind = pick(world.rng, bag);
  const def = OBSTACLE_DEFS[kind];
  const x = 1280 + 80 + range(world.rng, 0, 120);
  if (kind === 'knife') {
    world.obstacles.push({
      kind, x: x - 300 + range(world.rng, 0, 500), y: -90, w: def.w, h: def.h,
      vy: range(world.rng, 6.5, 8.5), targetX: 0, passed: false, hitDone: false,
    });
    const last = world.obstacles[world.obstacles.length - 1];
    last.targetX = last.x;
  } else {
    world.obstacles.push({
      kind, x, y: CFG.groundY, w: def.w, h: def.h,
      vy: 0, passed: false, hitDone: false, spin: 0,
    });
  }
  // Corn often trails an obstacle, sometimes in a little arc of three.
  if (chance(world.rng, 0.55)) {
    const n = chance(world.rng, 0.4) ? 3 : 1;
    for (let i = 0; i < n; i++) {
      world.corns.push({
        x: x + 90 + i * 46,
        y: CFG.groundY - (i === 1 ? 150 : 78),
        w: 34, h: 42, taken: false, bob: world.rng() * 6.28,
      });
    }
  }
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y, vx: range(world.rng, -3, 3), vy: range(world.rng, -5, -1),
      life: 30 + Math.floor(world.rng() * 20), color,
    });
  }
}

export function updateWorld(world, input) {
  const ev = [];
  if (world.over) return ev;
  world.time += 1;
  const p = world.player;
  const f = world.farmer;

  // Scroll speed grows with distance; the run gets faster.
  world.scroll = Math.min(CFG.maxScroll, CFG.baseScroll + world.distanceM * 0.0035);
  world.distanceM += world.scroll * 0.05;
  world.score += CFG.meterScore * (world.scroll / CFG.baseScroll);

  // --- player movement ---
  if (input.left) p.x -= CFG.moveSpeed;
  if (input.right) p.x += CFG.moveSpeed;
  p.x = Math.max(70, Math.min(560, p.x));
  if (input.jumpPressed) {
    if (p.onGround) {
      p.vy = CFG.jumpVel;
      p.jumps = 1;
      p.onGround = false;
      p.sliding = false;
      ev.push('jump');
    } else if (p.jumps === 1) {
      p.vy = CFG.doubleJumpVel;
      p.jumps = 2;
      ev.push('doubleJump');
    }
  }
  p.sliding = input.slideHeld && p.onGround;
  if (p.sliding) p.slideTimer = Math.max(0, p.slideTimer - 1);
  p.vy += CFG.gravity;
  p.y += p.vy;
  if (p.y >= CFG.groundY) {
    p.y = CFG.groundY;
    p.vy = 0;
    p.onGround = true;
    p.jumps = 0;
  }
  p.runPhase += world.scroll * 0.09;
  if (p.invuln > 0) p.invuln -= 1;

  // --- farmer: chases, pauses when the turkey hides ---
  if (f.pauseTimer > 0) {
    f.pauseTimer -= 1;
    f.spotted = false;
  } else {
    // The farmer keeps pace with the world and gains only a little per
    // frame on his own; stumbles are what let him close the gap.
    f.x += CFG.farmerBaseGain + world.scroll * CFG.farmerGainPerScroll;
    f.spotted = true;
  }
  f.runPhase += world.scroll * 0.085;
  f.y = CFG.groundY;

  // --- spawning ---
  world.spawnTimer -= 1;
  if (world.spawnTimer <= 0) {
    spawnObstacle(world);
    const tighten = Math.min(28, world.distanceM * 0.02);
    world.spawnTimer = Math.floor(range(world.rng, CFG.spawnMin, CFG.spawnMax) - tighten);
  }

  // --- obstacles move, fall, collide ---
  const pBox = playerBox(p);
  for (const o of world.obstacles) {
    o.x -= world.scroll;
    if (o.kind === 'knife') {
      o.y += o.vy;
      if (o.y > CFG.groundY - 10) o.y = CFG.groundY - 10;
    }
    if (o.kind === 'pin') o.spin += 0.25;
    const oBox = o.kind === 'knife'
      ? { x: o.x - o.w / 2, y: o.y, w: o.w, h: o.h }
      : { x: o.x - o.w / 2, y: o.y - o.h, w: o.w, h: o.h };
    if (!o.hitDone && !o.passed && o.x + o.w / 2 < p.x - 40) {
      o.passed = true;
      if (Math.abs((oBox.y + oBox.h / 2) - (pBox.y + pBox.h / 2)) < 90) {
        world.score += CFG.nearMissScore;
        f.x = Math.max(CFG.farmerStartX, f.x - CFG.farmerPushbackDodge);
        ev.push('nearMiss');
      }
    }
    if (!o.hitDone && p.invuln <= 0 && rectsOverlap(shrink(pBox, 6), shrink(oBox, 4))) {
      if (o.kind === 'haystack' && p.sliding) {
        // Slide through the haystack: the farmer loses the trail.
        o.hitDone = true;
        f.pauseTimer = 75;
        world.score += CFG.nearMissScore;
        burst(world, o.x, o.y - 40, '#e8c96a', 14);
        ev.push('hidden');
      } else {
        o.hitDone = true;
        world.lives -= 1;
        p.invuln = 75;
        f.x += CFG.farmerGainOnHit;
        burst(world, p.x, p.y - 40, '#8a5a2b', 16);
        ev.push('hit');
        if (world.lives <= 0) {
          world.over = true;
          world.outcome = 'caught';
          ev.push('caught');
        }
      }
    }
  }
  world.obstacles = world.obstacles.filter((o) => o.x > -160 && !(o.kind === 'knife' && o.y >= CFG.groundY - 10 && o.x < -60));

  // --- corn pickups ---
  for (const c of world.corns) {
    c.x -= world.scroll;
    c.bob += 0.08;
    const cBox = { x: c.x - 14, y: c.y - 18 + Math.sin(c.bob) * 4, w: 28, h: 36 };
    if (!c.taken && rectsOverlap(shrink(pBox, 4), cBox)) {
      c.taken = true;
      world.score += CFG.cornScore;
      f.x = Math.max(CFG.farmerStartX, f.x - CFG.farmerPushbackCorn);
      burst(world, c.x, c.y, '#ffd94d', 8);
      ev.push('pickup');
    }
  }
  world.corns = world.corns.filter((c) => !c.taken && c.x > -60);

  // --- particles ---
  for (const pt of world.particles) {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += 0.25;
    pt.life -= 1;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);

  // --- caught / escaped ---
  if (!world.over && f.x + 62 >= p.x - 8) {
    world.over = true;
    world.outcome = 'caught';
    ev.push('caught');
  }
  if (!world.over && world.distanceM >= CFG.goalDistanceM) {
    world.over = true;
    world.outcome = 'escaped';
    ev.push('escaped');
  }
  return ev;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
}
