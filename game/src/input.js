// Keyboard + mouse input. One shared state object the loop reads.
// Arrow keys / WASD move, Space / Up / W jumps, Down / S slides,
// Enter starts, R restarts, M mutes. Clicking the canvas jumps;
// on-screen buttons are hit-tested by main.js through click zones.
export const input = {
  left: false,
  right: false,
  jumpPressed: false, // edge-triggered: true for one frame after a press
  slideHeld: false,
  enterPressed: false,
  restartPressed: false,
  mutePressed: false,
  mouseX: 0,
  mouseY: 0,
  mousePressed: false, // edge-triggered click
  keys: {},
};

const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const SLIDE_KEYS = ['ArrowDown', 'KeyS'];
const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];

export function bindInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (JUMP_KEYS.includes(e.code) || SLIDE_KEYS.includes(e.code) || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
    }
    if (e.repeat) return;
    input.keys[e.code] = true;
    if (JUMP_KEYS.includes(e.code)) input.jumpPressed = true;
    if (e.code === 'Enter') input.enterPressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'KeyM') input.mutePressed = true;
    syncHeld();
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
    syncHeld();
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
    input.mouseY = ((e.clientY - r.top) / r.height) * 720;
    input.mousePressed = true;
    input.jumpPressed = true; // tap the game to jump
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
    input.mouseY = ((e.clientY - r.top) / r.height) * 720;
  });
}

function syncHeld() {
  input.left = LEFT_KEYS.some((k) => input.keys[k]);
  input.right = RIGHT_KEYS.some((k) => input.keys[k]);
  input.slideHeld = SLIDE_KEYS.some((k) => input.keys[k]);
}

// Called by the loop after it has consumed the edge triggers.
export function clearEdges() {
  input.jumpPressed = false;
  input.enterPressed = false;
  input.restartPressed = false;
  input.mutePressed = false;
  input.mousePressed = false;
}
