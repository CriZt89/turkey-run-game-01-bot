// All drawing lives here: background, turkey, farmer, hazards, HUD,
// title and end screens. Every pixel is drawn in code — no image assets.
import { CFG, zoneAt } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(43,29,18,0.85)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function drawBackground(ctx, world) {
  const zone = zoneAt(world.distanceM);
  const { canvasW: W, canvasH: H, groundY: GY } = CFG;
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, GY);
  sky.addColorStop(0, zone.skyTop);
  sky.addColorStop(1, zone.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GY + 2);
  // Sun
  ctx.fillStyle = zone.sun;
  ellipse(ctx, 1080, 96, 52, 52);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ellipse(ctx, 1080, 96, 66, 66);
  ctx.fillStyle = zone.sun;
  ellipse(ctx, 1080, 96, 52, 52);
  // Clouds drift with distance
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 340 - world.distanceM * 6) % 1500 + 1500) % 1500 - 110;
    const cy = 60 + i * 34;
    ellipse(ctx, cx, cy, 62, 20);
    ellipse(ctx, cx + 44, cy + 8, 46, 16);
    ellipse(ctx, cx - 46, cy + 8, 40, 14);
  }
  // Rolling hills (slow parallax)
  ctx.fillStyle = zone.hill;
  for (let i = 0; i < 3; i++) {
    const hx = ((i * 520 - world.distanceM * 14) % 1560 + 1560) % 1560 - 140;
    ctx.beginPath();
    ctx.ellipse(hx, GY + 30, 420, 130, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Barn silhouette in the barn zone, trees elsewhere
  if (zone.name === 'BARN' || world.distanceM > 300) {
    const bx = 900 - ((world.distanceM * 22) % 1400);
    ctx.fillStyle = '#8a3b2e';
    ctx.fillRect(bx, GY - 150, 190, 150);
    ctx.beginPath();
    ctx.moveTo(bx - 14, GY - 150);
    ctx.lineTo(bx + 95, GY - 215);
    ctx.lineTo(bx + 204, GY - 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fbe3b0';
    ctx.fillRect(bx + 78, GY - 62, 34, 62);
  }
  // Ground
  ctx.fillStyle = zone.ground;
  ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = zone.groundDark;
  ctx.fillRect(0, GY, W, 10);
  // Grass tufts + pebbles scrolling with the world
  ctx.fillStyle = zone.grass;
  for (let i = 0; i < 24; i++) {
    const gx = ((i * 97 - world.distanceM * 50) % 1400 + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.moveTo(gx, GY + 26);
    ctx.lineTo(gx + 6, GY + 10);
    ctx.lineTo(gx + 12, GY + 26);
    ctx.closePath();
    ctx.fill();
  }
  // Fence posts scrolling past
  ctx.fillStyle = '#7a5230';
  for (let i = 0; i < 8; i++) {
    const fx = ((i * 190 - world.distanceM * 50) % 1520 + 1520) % 1520 - 40;
    ctx.fillRect(fx, GY - 44, 10, 44);
  }
  ctx.fillStyle = '#8a5f38';
  ctx.fillRect(0, GY - 34, W, 6);
}

// ---------- characters ----------

export function drawTurkey(ctx, x, y, phase, sliding, invuln, flip = false) {
  if (invuln > 0 && Math.floor(invuln / 5) % 2 === 0) return; // blink while hurt
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const legSwing = Math.sin(phase) * 10;
  const bob = Math.abs(Math.sin(phase)) * 3;
  if (sliding) {
    // Low slide: body horizontal, legs tucked
    ctx.fillStyle = '#6b4423';
    ellipse(ctx, 0, -18, 40, 16);
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, -30, -26, 22, 12);
    ctx.fillStyle = '#e8a33d';
    ellipse(ctx, 34, -20, 12, 9);
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath(); ctx.arc(38, -26, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Tail feathers (fan)
  ctx.fillStyle = '#a0662c';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-26, -46 - bob);
    ctx.rotate(i * 0.38);
    ctx.beginPath();
    ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#c97e35' : '#a0662c';
    ctx.restore();
  }
  // Legs
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, -16 - bob);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, -16 - bob);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Body
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 0, -38 - bob, 34, 30);
  ctx.fillStyle = '#a9743f';
  ellipse(ctx, 6, -30 - bob, 24, 20);
  // Wing
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(-4, -36 - bob, 20, 13, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head
  ctx.fillStyle = '#7a4a22';
  ellipse(ctx, 30, -66 - bob, 15, 14);
  // Beak + wattle
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(42, -68 - bob);
  ctx.lineTo(56, -63 - bob);
  ctx.lineTo(42, -59 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d63a2f';
  ellipse(ctx, 40, -54 - bob, 5, 8);
  // Eye
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(33, -70 - bob, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d1208';
  ctx.beginPath(); ctx.arc(35, -70 - bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawFarmer(ctx, x, y, phase, spotted) {
  ctx.save();
  ctx.translate(x, y);
  const legSwing = Math.sin(phase) * 12;
  const bob = Math.abs(Math.sin(phase)) * 2;
  // Legs (blue overalls)
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-4, -52 - bob); ctx.lineTo(-4 + legSwing, 0);
  ctx.moveTo(8, -52 - bob); ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Body: red shirt + overalls
  ctx.fillStyle = '#b03a2e';
  rr(ctx, -20, -96 - bob, 44, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-16, -62 - bob, 36, 14);
  // Arm + pitchfork
  ctx.strokeStyle = '#b03a2e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(18, -84 - bob);
  ctx.lineTo(38, -66 - bob);
  ctx.stroke();
  ctx.strokeStyle = '#8a6b3f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -108 - bob);
  ctx.lineTo(52, -44 - bob);
  ctx.stroke();
  ctx.strokeStyle = '#cfd6dd';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(34 + i * 6, -108 - bob);
    ctx.lineTo(38 + i * 6, -124 - bob);
    ctx.stroke();
  }
  // Head + straw hat
  ctx.fillStyle = '#f0c297';
  ellipse(ctx, 4, -108 - bob, 14, 14);
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, 4, -118 - bob, 26, 7);
  ctx.fillRect(-8, -138 - bob, 24, 16);
  // Angry eyes
  ctx.fillStyle = '#1d1208';
  ctx.beginPath(); ctx.arc(8, -110 - bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, -110 - bob, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1d1208';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(4, -116 - bob); ctx.lineTo(12, -113 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -113 - bob); ctx.lineTo(12, -116 - bob); ctx.stroke();
  // Shout bubble when he spots the turkey
  if (spotted) {
    ctx.fillStyle = '#fff';
    rr(ctx, 26, -168 - bob, 92, 30, 10);
    ctx.fill();
    ctx.fillStyle = '#b03a2e';
    ctx.font = 'bold 17px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THIEF!', 72, -148 - bob);
  }
  ctx.restore();
}

// ---------- hazards & pickups ----------

function drawFence(ctx, o) {
  const top = o.y - o.h;
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(o.x - o.w / 2, top, 8, o.h);
  ctx.fillRect(o.x + o.w / 2 - 8, top, 8, o.h);
  ctx.fillStyle = '#8a5f38';
  ctx.fillRect(o.x - o.w / 2 - 6, top + 10, o.w + 12, 8);
  ctx.fillRect(o.x - o.w / 2 - 6, top + 30, o.w + 12, 8);
}

function drawHaybale(ctx, o) {
  const top = o.y - o.h;
  ctx.fillStyle = '#d9a441';
  ellipse(ctx, o.x, top + o.h / 2, o.w / 2, o.h / 2);
  ctx.strokeStyle = '#a8763e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(o.x, top + o.h / 2, o.w / 2 - 8, o.h / 2 - 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(o.x, top + o.h / 2, o.w / 2 - 18, o.h / 2 - 16, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPin(ctx, o) {
  const cy = o.y - o.h / 2;
  ctx.save();
  ctx.translate(o.x, cy);
  ctx.rotate(o.spin || 0);
  ctx.fillStyle = '#c98f5f';
  rr(ctx, -o.w / 2, -11, o.w, 22, 10);
  ctx.fill();
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(-o.w / 2 - 8, -6, 10, 12);
  ctx.fillRect(o.w / 2 - 2, -6, 10, 12);
  ctx.restore();
}

function drawOven(ctx, o) {
  const top = o.y - o.h;
  ctx.fillStyle = '#7d4a35';
  rr(ctx, o.x - o.w / 2, top, o.w, o.h, 8);
  ctx.fill();
  ctx.fillStyle = '#5d3626';
  ctx.fillRect(o.x - o.w / 2, top + o.h - 18, o.w, 18);
  // Fire glow in the door
  ctx.fillStyle = '#ff7b2f';
  ctx.beginPath();
  ctx.arc(o.x, top + 62, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(o.x, top + 66, 16, 0, Math.PI * 2);
  ctx.fill();
  // Chimney + heat waves
  ctx.fillStyle = '#5d3626';
  ctx.fillRect(o.x + 28, top - 26, 18, 26);
  ctx.strokeStyle = 'rgba(255,123,47,0.7)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const hx = o.x - 34 + i * 26;
    ctx.beginPath();
    ctx.moveTo(hx, top - 8);
    ctx.quadraticCurveTo(hx + 8, top - 26, hx, top - 42);
    ctx.stroke();
  }
  text(ctx, 'HOT!', o.x, top - 34, 22, '#ff5a2f');
}

function drawKnife(ctx, o) {
  // Shadow telegraph on the ground while it falls
  if (o.y < CFG.groundY - 40) {
    ctx.fillStyle = 'rgba(43,29,18,0.35)';
    ellipse(ctx, o.x, CFG.groundY + 8, 26, 7);
  }
  ctx.save();
  ctx.translate(o.x, o.y + o.h / 2);
  ctx.fillStyle = '#cfd6dd';
  ctx.beginPath();
  ctx.moveTo(0, -o.h / 2);
  ctx.lineTo(10, -o.h / 2 + 34);
  ctx.lineTo(10, o.h / 2 - 16);
  ctx.lineTo(-10, o.h / 2 - 16);
  ctx.lineTo(-10, -o.h / 2 + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5f38';
  ctx.fillRect(-11, o.h / 2 - 18, 22, 18);
  ctx.fillStyle = '#fff';
  ctx.fillRect(-6, -o.h / 2 + 8, 3, 26);
  ctx.restore();
}

function drawHaystack(ctx, o) {
  const top = o.y - o.h;
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.moveTo(o.x - o.w / 2, o.y);
  ctx.quadraticCurveTo(o.x - o.w / 2, top + 10, o.x, top);
  ctx.quadraticCurveTo(o.x + o.w / 2, top + 10, o.x + o.w / 2, o.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b8933f';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(o.x + i * 16, top + 12);
    ctx.lineTo(o.x + i * 12, o.y - 6);
    ctx.stroke();
  }
  text(ctx, 'HIDE!', o.x, top - 12, 20, '#7a5a1d');
}

function drawCorn(ctx, c) {
  const bobY = Math.sin(c.bob) * 4;
  ctx.save();
  ctx.translate(c.x, c.y + bobY);
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, 0, 0, 13, 18);
  ctx.fillStyle = '#e8a33d';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(i * 6, -6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(i * 6, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5da244';
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.lineTo(-18, 22);
  ctx.lineTo(-4, 14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.lineTo(18, 22);
  ctx.lineTo(4, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawObstacles(ctx, world) {
  for (const o of world.obstacles) {
    if (o.kind === 'fence') drawFence(ctx, o);
    else if (o.kind === 'haybale') drawHaybale(ctx, o);
    else if (o.kind === 'pin') drawPin(ctx, o);
    else if (o.kind === 'oven') drawOven(ctx, o);
    else if (o.kind === 'knife') drawKnife(ctx, o);
    else if (o.kind === 'haystack') drawHaystack(ctx, o);
  }
  for (const c of world.corns) drawCorn(ctx, c);
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 40);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD ----------

export function drawHUD(ctx, world) {
  const zone = zoneAt(world.distanceM);
  // Top bar
  ctx.fillStyle = 'rgba(43,29,18,0.55)';
  rr(ctx, 16, 14, 560, 64, 12);
  ctx.fill();
  text(ctx, `SCORE ${Math.floor(world.score)}`, 36, 52, 28, '#fff', 'left');
  text(ctx, `${Math.floor(world.distanceM)} m / ${CFG.goalDistanceM} m`, 36, 76, 18, '#ffe9a8', 'left');
  // Distance progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 300, 30, 240, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#7bc96a';
  const prog = Math.min(1, world.distanceM / CFG.goalDistanceM);
  rr(ctx, 300, 30, Math.max(16, 240 * prog), 16, 8);
  ctx.fill();
  text(ctx, '🌲', 552, 48, 20, '#fff');
  text(ctx, zone.name, 712, 52, 26, '#fff');
  // Hearts
  for (let i = 0; i < CFG.lives; i++) {
    const hx = 1180 - i * 44;
    const hy = 46;
    ctx.fillStyle = i < world.lives ? '#e63946' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 10);
    ctx.bezierCurveTo(hx - 16, hy - 4, hx - 8, hy - 16, hx, hy - 6);
    ctx.bezierCurveTo(hx + 8, hy - 16, hx + 16, hy - 4, hx, hy + 10);
    ctx.fill();
  }
  // Farmer proximity warning
  const gap = world.player.x - world.farmer.x;
  if (gap < 260 && !world.over) {
    const blink = Math.floor(world.time / 12) % 2 === 0;
    if (blink) text(ctx, '⚠ THE FARMER IS CLOSE! ⚠', 640, 120, 30, '#ff5a2f');
  }
  // Mute hint
  text(ctx, 'M: sound  •  R: restart', 1264, 700, 15, 'rgba(255,255,255,0.75)', 'right');
}

// ---------- screens ----------

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(43,29,18,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, "GIBLET'S", 640, 150, 92, '#ffd94d');
  text(ctx, 'GREAT ESCAPE', 640, 238, 92, '#fff');
  text(ctx, 'A turkey\'s Thanksgiving getaway', 640, 292, 30, '#ffe9a8');
  drawTurkey(ctx, 640, 470, 2.4, false, 0);
  drawFarmer(ctx, 240, 600, 1.2, true);
  text(ctx, 'The farmer wants Thanksgiving dinner. YOU are the dinner.', 640, 540, 24, '#fff');
  text(ctx, 'Run 1200 m to the forest!  Jump fences, dodge knives,', 640, 576, 22, '#ffe9a8');
  text(ctx, 'duck the oven, grab corn — and don\'t let him catch you.', 640, 604, 22, '#ffe9a8');
  const pulse = 0.75 + Math.sin(world.time / 14) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO START', 640, 668, 30, '#ffd94d');
  ctx.globalAlpha = 1;
  text(ctx, 'Move: ← → / A D      Jump: SPACE (twice = double jump)      Slide: ↓ / S', 640, 700, 18, 'rgba(255,255,255,0.85)');
}

export function drawEnd(ctx, world) {
  const escaped = world.outcome === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(20,60,25,0.55)' : 'rgba(60,10,10,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  if (escaped) {
    text(ctx, 'ESCAPED!', 640, 170, 100, '#7bc96a');
    text(ctx, 'Giblet made it to the forest. No Thanksgiving dinner today!', 640, 232, 28, '#fff');
    drawTurkey(ctx, 640, 460, 1.5, false, 0);
    // Confetti
    for (let i = 0; i < 40; i++) {
      const cx = (i * 173 + 60) % 1280;
      const cy = 300 + ((i * 97) % 260);
      ctx.fillStyle = ['#ffd94d', '#7bc96a', '#ff7b54', '#7ec8f7'][i % 4];
      ctx.fillRect(cx, cy, 10, 10);
    }
  } else {
    text(ctx, 'CAUGHT!', 640, 170, 100, '#ff6b5a');
    text(ctx, 'The farmer got his Thanksgiving dinner…', 640, 232, 28, '#fff');
    drawFarmer(ctx, 560, 600, 0.5, false);
    drawTurkey(ctx, 700, 590, 0.5, true, 0);
  }
  text(ctx, `SCORE ${Math.floor(world.score)}    •    DISTANCE ${Math.floor(world.distanceM)} m`, 640, 520, 30, '#ffd94d');
  const pulse = 0.75 + Math.sin(world.time / 14) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', 640, 580, 30, '#fff');
  ctx.globalAlpha = 1;
}
