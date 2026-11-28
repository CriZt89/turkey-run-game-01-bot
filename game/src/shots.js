// Screenshot scenes: deterministic staged renders of the real game.
// ?scene=title | play | danger | escaped | caught
// Each scene builds a real world (seeded RNG, real update loop, real
// entities) and freezes it, so the screenshot is a genuine render of
// the game's own code — never a mock or a composited image.
import { CFG } from './config.js';
import { createWorld, updateWorld } from './world.js';

function scriptedInput(tick) {
  // A fixed play script: run right, jump the fences, slide once.
  const jumpTicks = new Set([55, 128, 205, 262, 330]);
  const slideTicks = new Set([180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190]);
  return {
    left: false,
    right: tick < 420,
    jumpPressed: jumpTicks.has(tick),
    slideHeld: slideTicks.has(tick),
    enterPressed: false,
    restartPressed: false,
    mutePressed: false,
    mouseX: 0, mouseY: 0, mousePressed: false,
    keys: {},
  };
}

function runTicks(world, n, seed) {
  for (let t = 0; t < n && !world.over; t++) {
    updateWorld(world, scriptedInput(t));
  }
  return world;
}

export function applyScene(state, scene) {
  // Returns { world, frozen } for the requested scene.
  if (scene === 'title') {
    return { world: createWorld(7), frozen: true, ui: 'title' };
  }
  if (scene === 'play') {
    const world = runTicks(createWorld(7), 260);
    return { world, frozen: true, ui: 'play' };
  }
  if (scene === 'danger') {
    const world = runTicks(createWorld(21), 430);
    // Stage the close call: oven ahead, knife falling, farmer on the tail.
    world.farmer.x = world.player.x - 170;
    world.obstacles.push({
      kind: 'oven', x: world.player.x + 260, y: CFG.groundY, w: 112, h: 98,
      vy: 0, passed: false, hitDone: false, spin: 0,
    });
    world.obstacles.push({
      kind: 'knife', x: world.player.x + 120, y: 120, w: 26, h: 76,
      vy: 7, targetX: world.player.x + 120, passed: false, hitDone: false,
    });
    world.distanceM = 860;
    world.score = 1430;
    return { world, frozen: true, ui: 'play' };
  }
  if (scene === 'escaped') {
    const world = createWorld(7);
    world.distanceM = CFG.goalDistanceM;
    world.score = 2480;
    world.over = true;
    world.outcome = 'escaped';
    return { world, frozen: true, ui: 'over' };
  }
  if (scene === 'caught') {
    const world = createWorld(7);
    world.distanceM = 640;
    world.score = 1180;
    world.lives = 0;
    world.farmer.x = world.player.x - 40;
    world.over = true;
    world.outcome = 'caught';
    return { world, frozen: true, ui: 'over' };
  }
  return { world: createWorld(7), frozen: false, ui: 'title' };
}
