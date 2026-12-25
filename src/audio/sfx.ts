import { sound } from "./sound";

/*
 * Synthesized sound effects, made on the fly with Web Audio: no files. Built from the Polish game's
 * three primitives (an envelope, a pitched tone, a filtered noise burst). `power` (0–1) makes the
 * hits that matter louder and lower.
 */

let noise: AudioBuffer | undefined;

function noiseBuffer(c: BaseAudioContext): AudioBuffer {
  if (noise && noise.sampleRate === c.sampleRate) return noise;
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

function envelope(c: BaseAudioContext, out: AudioNode, at: number, peak: number, attack: number, decay: number): GainNode {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(out);
  return g;
}

function tone(c: BaseAudioContext, out: AudioNode, type: OscillatorType, from: number, to: number, at: number, peak: number, decay: number, attack = 0.005): void {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(to, 1), at + attack + decay);
  o.connect(envelope(c, out, at, peak, attack, decay));
  o.start(at);
  o.stop(at + attack + decay + 0.05);
}

function burst(c: BaseAudioContext, out: AudioNode, at: number, peak: number, decay: number, from: number, to: number, type: BiquadFilterType = "lowpass", attack = 0.003, q = 1): void {
  const s = c.createBufferSource();
  s.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(Math.max(to, 20), at + attack + decay);
  s.connect(f);
  f.connect(envelope(c, out, at, peak, attack, decay));
  s.start(at, Math.random() * 0.5);
  s.stop(at + attack + decay + 0.05);
}

/** A wobbling tone: vibrato via a second oscillator. */
function wobble(c: BaseAudioContext, out: AudioNode, type: OscillatorType, from: number, to: number, rate: number, depth: number, at: number, peak: number, decay: number, attack = 0.02): void {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.linearRampToValueAtTime(to, at + attack + decay);
  const lfo = c.createOscillator();
  lfo.frequency.value = rate;
  const amt = c.createGain();
  amt.gain.value = depth;
  lfo.connect(amt);
  amt.connect(o.frequency);
  o.connect(envelope(c, out, at, peak, attack, decay));
  o.start(at);
  lfo.start(at);
  o.stop(at + attack + decay + 0.05);
  lfo.stop(at + attack + decay + 0.05);
}

export type Sfx =
  | "whoosh" | "swish" | "hit" | "thud" | "crit" | "ember" | "fireball" | "puff" | "shout" | "bite" | "leaves"
  | "crouch" | "glare" | "boing" | "splash" | "snore" | "dream" | "roar" | "sparkle" | "wave" | "faint" | "heal"
  | "levelUp" | "learn" | "move" | "pick" | "back" | "hop" | "step" | "whistle" | "readRight" | "spring" | "burnTick"
  | "drop" | "blip" | "win" | "rustle" | "bell" | "burst" | "brush" | "run"
  | "paper" | "drum" | "breath" | "inkRun" | "drawn";

/** `pan` −1 (left) to 1 (right) and `gain` 0–1 place a sound in the world: the grass to your left, far away. */
export function playSfx(name: Sfx, power = 0.5, { pan = 0, gain = 1 }: { pan?: number; gain?: number } = {}): void {
  const out = sound.sfxOutput();
  if (!out) return;
  let bus: AudioNode = out.bus;
  if (pan !== 0 || gain !== 1) {
    const c = out.context;
    const g = c.createGain();
    g.gain.value = Math.max(0, Math.min(1, gain));
    const panner = c.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    g.connect(panner);
    panner.connect(out.bus);
    bus = g;
    // Let the nodes go once the sound has died away.
    window.setTimeout(() => (g.disconnect(), panner.disconnect()), 2500);
  }
  renderSfx(name, out.context, bus, power);
}

export function renderSfx(name: Sfx, c: BaseAudioContext, bus: AudioNode, power = 0.5): void {
  const t = c.currentTime + 0.005;
  const p = Math.max(0, Math.min(1, power));
  switch (name) {
    case "whoosh": // the lunge: air rushing past
      burst(c, bus, t, 0.22 + p * 0.15, 0.11, 900, 4200, "bandpass", 0.04, 1.4);
      break;
    case "swish": // a claw through the air, quick and bright
      burst(c, bus, t, 0.35, 0.07, 7000, 1800, "bandpass", 0.01, 2);
      break;
    case "hit": // the contact: a smack with a body
      burst(c, bus, t, 0.55 + p * 0.3, 0.05, 5000, 700, "lowpass");
      tone(c, bus, "sine", 210 - p * 70, 48, t, 0.7 + p * 0.3, 0.12 + p * 0.12);
      tone(c, bus, "triangle", 900, 300, t, 0.18, 0.04);
      break;
    case "thud": // a weak hit: dull, low, no snap
      burst(c, bus, t, 0.3, 0.09, 600, 120);
      tone(c, bus, "sine", 120, 60, t, 0.35, 0.1);
      break;
    case "crit": // a direct hit: a bright crack on top
      burst(c, bus, t, 0.5, 0.18, 9000, 2000, "highpass");
      tone(c, bus, "square", 1300, 650, t, 0.08, 0.12);
      tone(c, bus, "sine", 90, 34, t, 0.9, 0.35);
      break;
    case "ember": // a spark that fizzes
      tone(c, bus, "sawtooth", 380, 900, t, 0.06, 0.18);
      burst(c, bus, t, 0.2, 0.3, 3000, 7000, "highpass", 0.02);
      break;
    case "fireball": // fire landing: a soft boom and crackle
      burst(c, bus, t, 0.5, 0.35, 2400, 200);
      for (let i = 0; i < 6; i++) burst(c, bus, t + 0.04 + i * 0.045 * (1 + Math.random()), 0.15, 0.025, 6000, 3000, "highpass");
      break;
    case "puff": // puffing up: a rising balloon squeak
      wobble(c, bus, "triangle", 220, 660, 18, 14, t, 0.2, 0.5, 0.05);
      burst(c, bus, t, 0.1, 0.45, 500, 1500, "bandpass", 0.1);
      break;
    case "shout": // talking big: a brassy blat
      wobble(c, bus, "sawtooth", 180, 150, 9, 12, t, 0.16, 0.45, 0.02);
      wobble(c, bus, "square", 270, 225, 9, 10, t, 0.06, 0.45, 0.02);
      break;
    case "bite": // two crunches
      for (const dt of [0, 0.09]) {
        burst(c, bus, t + dt, 0.5, 0.05, 4000, 900, "bandpass", 0.002, 1.5);
        tone(c, bus, "square", 260, 120, t + dt, 0.07, 0.04);
      }
      break;
    case "leaves": // a rustling slash
      burst(c, bus, t, 0.25, 0.25, 2500, 6500, "bandpass", 0.04, 0.7);
      burst(c, bus, t + 0.1, 0.3, 0.08, 7000, 2000, "bandpass", 0.01, 2);
      break;
    case "crouch": // sinking low: a soft slide down
      tone(c, bus, "sine", 520, 180, t, 0.12, 0.3, 0.03);
      break;
    case "glare": // a sting: two notes a tritone apart
      tone(c, bus, "triangle", 330, 330, t, 0.14, 0.4);
      tone(c, bus, "triangle", 466, 466, t + 0.02, 0.12, 0.45);
      break;
    case "boing": // a belly bump: a spring
      wobble(c, bus, "sine", 110, 300, 22, 60, t, 0.5, 0.35, 0.005);
      break;
    case "splash": // water hitting: a noisy slap and bubbles
      burst(c, bus, t, 0.5, 0.2, 3000, 600, "lowpass");
      for (let i = 0; i < 4; i++) tone(c, bus, "sine", 500 + Math.random() * 500, 1200 + Math.random() * 600, t + 0.1 + i * 0.06, 0.08, 0.05);
      break;
    case "snore": // a nap: two slow breaths
      for (const dt of [0, 0.7]) burst(c, bus, t + dt, 0.12, 0.45, 400, 900, "bandpass", 0.25, 2);
      break;
    case "dream": // a daydream: a soft chime upwards
      [659.25, 830.61, 987.77, 1318.5].forEach((f, i) => tone(c, bus, "sine", f, f, t + i * 0.09, 0.08, 0.6));
      break;
    case "roar": // the giants: a low growl with noise
      wobble(c, bus, "sawtooth", 85, 60, 28, 8, t, 0.3, 0.9, 0.06);
      burst(c, bus, t, 0.35, 0.9, 900, 200, "lowpass", 0.08);
      break;
    case "sparkle": // blossoms: little glints
      for (let i = 0; i < 7; i++) tone(c, bus, "sine", 1800 + Math.random() * 1500, 2600, t + i * 0.05, 0.05, 0.12);
      break;
    case "wave": // a great wave: a long rising swell and crash
      burst(c, bus, t, 0.5, 0.7, 300, 2500, "lowpass", 0.35);
      burst(c, bus, t + 0.6, 0.55, 0.5, 4000, 300, "lowpass");
      break;
    case "faint": // sitting down tired: a slow sigh downward
      tone(c, bus, "triangle", 392, 196, t, 0.16, 0.7, 0.03);
      burst(c, bus, t + 0.1, 0.06, 0.6, 1200, 400, "bandpass", 0.1);
      break;
    case "heal": // health coming back: a rising shimmer
      [523.25, 659.25, 783.99].forEach((f, i) => tone(c, bus, "sine", f, f * 1.5, t + i * 0.07, 0.2, 0.45));
      break;
    case "levelUp": // four rising notes, the last held
      [392, 493.88, 587.33, 783.99].forEach((f, i) => tone(c, bus, "triangle", f, f, t + i * 0.1, i === 3 ? 0.3 : 0.24, i === 3 ? 0.7 : 0.14));
      break;
    case "learn": // a new move: a bright rolled chord
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(c, bus, "triangle", f, f, t + i * 0.06, 0.16, 1.1 - i * 0.1));
      burst(c, bus, t, 0.05, 1, 9000, 4000, "highpass");
      break;
    case "move": // the cursor moves
      tone(c, bus, "square", 880, 880, t, 0.05, 0.035);
      break;
    case "pick": // confirm
      tone(c, bus, "square", 660, 660, t, 0.06, 0.05);
      tone(c, bus, "square", 990, 990, t + 0.05, 0.06, 0.08);
      break;
    case "back":
      tone(c, bus, "square", 660, 440, t, 0.05, 0.08);
      break;
    case "blip": // a letter of text, very quiet
      tone(c, bus, "square", 520 + Math.random() * 60, 520, t, 0.015, 0.02);
      break;
    case "hop":
      tone(c, bus, "sine", 300, 700, t, 0.2, 0.1);
      break;
    case "step": // a giant's footstep
      tone(c, bus, "sine", 70 + p * 20, 30, t, 0.9, 0.35 + p * 0.2);
      burst(c, bus, t, 0.35, 0.25, 500, 80);
      break;
    case "whistle": // a shout is coming
      tone(c, bus, "sine", 1400, 2100, t, 0.09, 0.12, 0.02);
      break;
    case "readRight": // you understood: a warm two-note ding
      tone(c, bus, "sine", 783.99, 783.99, t, 0.22, 0.4);
      tone(c, bus, "sine", 1174.66, 1174.66, t + 0.09, 0.2, 0.6);
      break;
    case "spring": // bouncing back up
      wobble(c, bus, "sine", 300, 600, 30, 40, t, 0.15, 0.2, 0.005);
      break;
    case "burnTick":
      burst(c, bus, t, 0.2, 0.15, 5000, 9000, "highpass", 0.01);
      tone(c, bus, "sawtooth", 300, 200, t, 0.04, 0.1);
      break;
    case "drop": // landing on the ground
      tone(c, bus, "sine", 160, 50, t, 0.5, 0.15);
      burst(c, bus, t, 0.2, 0.1, 800, 150);
      break;
    case "win": // a short fanfare
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, bus, "square", f, f, t + i * 0.09, 0.07, i === 3 ? 0.6 : 0.1));
      break;
    case "rustle": // something moving in tall grass: a few dry, uneven swishes
      for (let i = 0; i < 4; i++) burst(c, bus, t + i * 0.07 + Math.random() * 0.04, 0.12 + Math.random() * 0.08, 0.06 + Math.random() * 0.05, 3500 + Math.random() * 2500, 1500, "bandpass", 0.015, 1.2);
      break;
    case "bell": // 별난: a faint, high little bell under the rustle
      tone(c, bus, "sine", 2093, 2093, t, 0.05, 1.1, 0.003);
      tone(c, bus, "sine", 5274, 5274, t, 0.015, 0.5, 0.003);
      break;
    case "burst": // the grass bursts open
      burst(c, bus, t, 0.45, 0.22, 6000, 900, "bandpass", 0.005, 0.8);
      tone(c, bus, "sine", 180, 70, t, 0.35, 0.14);
      break;
    case "brush": // a stroke of ink across the screen
      burst(c, bus, t, 0.3, 0.32, 600, 3200, "bandpass", 0.06, 1.8);
      burst(c, bus, t + 0.05, 0.12, 0.3, 7000, 2500, "highpass", 0.04);
      break;
    case "paper": // a paper charm sliding along the ground
      burst(c, bus, t, 0.16, 0.42, 2500, 5200, "bandpass", 0.12, 0.7);
      burst(c, bus, t + 0.38, 0.1, 0.06, 4000, 1500, "lowpass");
      break;
    case "drum": // one syllable: a deep, soft drum (a 북), lower and heavier with power
      tone(c, bus, "sine", 110 - p * 30, 52, t, 0.75, 0.5 + p * 0.3, 0.004);
      tone(c, bus, "triangle", 220 - p * 50, 90, t, 0.18, 0.12);
      burst(c, bus, t, 0.22, 0.06, 1800, 300, "lowpass");
      break;
    case "breath": // a slow breath out, between syllables
      burst(c, bus, t, 0.07, 0.55, 700, 1400, "bandpass", 0.25, 0.6);
      break;
    case "inkRun": // it breaks free: the ink runs
      burst(c, bus, t, 0.25, 0.5, 1200, 180, "lowpass", 0.01);
      wobble(c, bus, "sine", 520, 180, 7, 25, t, 0.1, 0.6, 0.01);
      break;
    case "drawn": // caught: it becomes a drawing of itself
      burst(c, bus, t, 0.2, 0.25, 4000, 9000, "highpass", 0.02);
      [587.33, 880, 1174.66].forEach((f, i) => tone(c, bus, "sine", f, f, t + 0.12 + i * 0.11, 0.16, 0.9));
      break;
    case "run": // scampering away
      for (let i = 0; i < 5; i++) tone(c, bus, "triangle", 500 + i * 60, 260, t + i * 0.06, 0.08, 0.05);
      break;
  }
}
