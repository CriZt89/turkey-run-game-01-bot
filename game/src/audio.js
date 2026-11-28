// Tiny WebAudio synth: every sound is generated in code, no audio files.
// A short blip helper plus named effects. Mute toggles with M.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (err) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqFrom, freqTo, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  jump() {
    blip(280, 620, 0.16, 'square', 0.08);
  },
  doubleJump() {
    blip(420, 880, 0.14, 'square', 0.07);
  },
  pickup() {
    blip(880, 1320, 0.1, 'sine', 0.12);
    blip(1320, 1760, 0.12, 'sine', 0.1, 0.07);
  },
  hit() {
    blip(220, 60, 0.25, 'sawtooth', 0.16);
  },
  nearMiss() {
    blip(1200, 900, 0.08, 'triangle', 0.06);
  },
  caught() {
    blip(400, 90, 0.7, 'sawtooth', 0.16);
    blip(300, 70, 0.7, 'square', 0.08, 0.1);
  },
  escaped() {
    [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.18, 'triangle', 0.12, i * 0.11));
  },
  click() {
    blip(700, 700, 0.05, 'square', 0.05);
  },
};
