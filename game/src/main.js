// Giblet's Great Escape — main loop, states, scoring, wiring.
// States: title -> play -> over (caught | escaped). Restart with R / click.
import { CFG } from './config.js';
import { createWorld, updateWorld, resetWorld } from './world.js';
import { input, bindInput, clearEdges } from './input.js';
import { sfx, toggleMute } from './audio.js';
import {
  drawBackground, drawTurkey, drawFarmer, drawObstacles, drawHUD,
  drawTitle, drawEnd,
} from './render.js';
import { applyScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

bindInput(canvas);

let ui = 'title'; // 'title' | 'play' | 'over'
let world = createWorld(20261128);
let frozen = false;
let mutedNote = '';

// Screenshot scenes (?scene=title|play|danger|escaped|caught) freeze a
// real staged world so screenshots are genuine renders of the game.
const sceneParam = new URLSearchParams(window.location.search).get('scene');
if (sceneParam) {
  const staged = applyScene(ui, sceneParam);
  world = staged.world;
  frozen = staged.frozen;
  ui = staged.ui;
}

function startGame() {
  resetWorld(world, (Math.random() * 1e9) | 0);
  ui = 'play';
  sfx.click();
}

function toTitle() {
  resetWorld(world, 20261128);
  ui = 'title';
}

function render() {
  drawBackground(ctx, world);
  drawObstacles(ctx, world);
  // The world turkey + farmer only show during play. Title and end
  // screens draw their own staged characters; the live ones would ghost
  // through the overlay (a stray turkey showed bottom-left in v1 shots).
  if (ui === 'play') {
    drawFarmer(ctx, world.farmer.x, world.farmer.y, world.farmer.runPhase, world.farmer.spotted);
    const p = world.player;
    drawTurkey(ctx, p.x, p.y, p.runPhase, p.sliding, p.invuln);
  }
  if (ui === 'play') drawHUD(ctx, world);
  if (ui === 'title') drawTitle(ctx, world);
  if (ui === 'over') drawEnd(ctx, world);
  if (mutedNote) {
    ctx.font = 'bold 18px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.fillText(mutedNote, 1264, 676);
  }
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev === 'jump') sfx.jump();
    else if (ev === 'doubleJump') sfx.doubleJump();
    else if (ev === 'pickup') sfx.pickup();
    else if (ev === 'hit') sfx.hit();
    else if (ev === 'nearMiss') sfx.nearMiss();
    else if (ev === 'hidden') sfx.pickup();
    else if (ev === 'caught') sfx.caught();
    else if (ev === 'escaped') sfx.escaped();
  }
}

function step() {
  if (input.mutePressed) {
    mutedNote = toggleMute() ? 'SOUND OFF' : 'SOUND ON';
    setTimeout(() => { mutedNote = ''; }, 1200);
  }
  if (ui === 'title') {
    if (input.enterPressed || input.mousePressed) startGame();
  } else if (ui === 'over') {
    if (input.restartPressed || input.mousePressed || input.enterPressed) startGame();
  } else if (ui === 'play') {
    const events = updateWorld(world, input);
    handleEvents(events);
    if (world.over) ui = 'over';
    if (input.restartPressed) toTitle();
  }
  clearEdges();
}

let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (frozen) {
    world.time += 1;
    render();
    return;
  }
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    step();
    acc -= 1000 / 60;
  }
  render();
}
requestAnimationFrame(frame);

// Test / playtest handle: the loop, state and world are inspectable.
window.__game = {
  get ui() { return ui; },
  get world() { return world; },
  get frozen() { return frozen; },
  startGame, toTitle,
};
