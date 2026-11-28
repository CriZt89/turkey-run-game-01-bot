// Giblet's Great Escape — configuration: one place for every tunable number.
// All art is drawn in code; no borrowed assets. Original game.
export const CFG = {
  canvasW: 1280,
  canvasH: 720,
  groundY: 600,
  // Turkey physics: a high, floaty jump on purpose — the bird must stay
  // above a fence for the whole time the fence passes under it, so the
  // jump window is wide instead of frame-perfect (v1: gravity 0.9 /
  // jump -17.5 gave a 13-frame window; the auto-dodger died at 107 m).
  gravity: 0.7,
  jumpVel: -18,
  doubleJumpVel: -15,
  moveSpeed: 5.2,
  slideTime: 26, // frames of slide
  // Run
  baseScroll: 4.2,
  maxScroll: 9.5,
  goalDistanceM: 1200,
  // Farmer
  farmerStartX: -90,
  farmerCatchGap: 46, // px behind the turkey that means caught
  farmerGainOnHit: 70,
  // Farmer: he keeps pace with the scroll and gains only a little on his
  // own — hits are what let him close in. (A flat px/frame chase caught
  // a standing player in ~3 s in the first playtest: unplayable.)
  farmerBaseGain: 0.45,
  farmerGainPerScroll: 0.02,
  farmerPushbackCorn: 42,
  farmerPushbackDodge: 14,
  // Lives & scoring
  lives: 3,
  cornScore: 50,
  nearMissScore: 25,
  meterScore: 1,
  // Spawning (frames between spawns, shrinks with distance)
  spawnMin: 65,
  spawnMax: 120,
};

// The escape runs through three zones: farmyard, barn, kitchen yard.
// Each zone has its own palette, ground and hazard mix.
export const ZONES = [
  {
    name: 'FARMYARD',
    fromM: 0,
    skyTop: '#7ec8f7',
    skyBot: '#fdf3c4',
    sun: '#ffd94d',
    hill: '#8fc97a',
    ground: '#c98f4e',
    groundDark: '#a96f35',
    grass: '#5da244',
    accent: '#e2703a',
    hazards: ['fence', 'haybale', 'knife', 'corn'],
  },
  {
    name: 'BARN',
    fromM: 400,
    skyTop: '#f7b267',
    skyBot: '#fbe3b0',
    sun: '#ff9e3d',
    hill: '#a8763e',
    ground: '#b07a45',
    groundDark: '#8a5c2e',
    grass: '#c98a3d',
    accent: '#b03a2e',
    hazards: ['fence', 'haybale', 'knife', 'pin', 'corn', 'haystack'],
  },
  {
    name: 'KITCHEN YARD',
    fromM: 800,
    skyTop: '#e88ca0',
    skyBot: '#ffe3c2',
    sun: '#ff7b54',
    hill: '#7a5a72',
    ground: '#9c6b4f',
    groundDark: '#7d5238',
    grass: '#d98e4a',
    accent: '#c0392b',
    hazards: ['fence', 'oven', 'knife', 'pin', 'corn', 'haystack'],
  },
];

export function zoneAt(distanceM) {
  let z = ZONES[0];
  for (const cand of ZONES) if (distanceM >= cand.fromM) z = cand;
  return z;
}
