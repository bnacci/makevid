// The soundtrack, synthesized from the timeline: no samples and no third-party
// music, so there is nothing to license. Beats and effects land on the cuts,
// clicks and keys of the video.
import {writeFileSync} from "node:fs";

const RATE = 48000, TAU = 2 * Math.PI;
const hz = note => 440 * 2 ** ((note - 69) / 12);

/** Deterministic noise: the same video always sounds the same. */
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const make = (seconds, f) => Float32Array.from({length: Math.round(seconds * RATE)}, (_, i) => f(i / RATE, i));

/** Low-pass, 12 dB per octave twice; `cutoff` is a number or a function of 0…1. */
function lowpass(x, cutoff) {
  const out = new Float32Array(x.length);
  const state = [0, 0, 0, 0];
  let g = 0, a1 = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % 64 === 0) {
      const c = typeof cutoff === "function" ? cutoff(i / x.length) : cutoff;
      g = Math.tan(Math.PI * Math.min(c, 20000) / RATE);
      a1 = 1 / (1 + g * (g + 1.4));
    }
    let v = x[i];
    for (let s = 0; s < 4; s += 2) {
      const band = a1 * (state[s] + g * (v - state[s + 1])), low = state[s + 1] + g * band;
      state[s] = 2 * band - state[s];
      state[s + 1] = 2 * low - state[s + 1];
      v = low;
    }
    out[i] = v;
  }
  return out;
}

// A saw wave without harsh harmonics, one table per octave.
const tables = new Map();
function saw(frequency, t) {
  const top = Math.max(1, Math.min(40, Math.floor(15000 / frequency)));
  if (!tables.has(top)) tables.set(top, Float32Array.from({length: 2049}, (_, i) => {
    let y = 0;
    for (let k = 1; k <= top; k++) y += Math.sin(TAU * k * i / 2048) / k;
    return y;
  }));
  const p = (frequency * t % 1) * 2048, i = p | 0, table = tables.get(top);
  return table[i] + (table[i + 1] - table[i]) * (p - i);
}

// Roots and triads, one chord per bar.
const MINOR = [
  [[38, [57, 62, 65]], [46, [58, 62, 65]], [41, [57, 60, 65]], [48, [55, 60, 64]]],
  [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]]],
  [[40, [55, 59, 64]], [48, [55, 60, 64]], [43, [55, 59, 62]], [38, [57, 62, 66]]],
  [[43, [58, 62, 67]], [39, [58, 63, 67]], [46, [58, 62, 65]], [41, [57, 60, 65]]],
];
const MAJOR = [
  [[48, [55, 60, 64]], [43, [55, 59, 62]], [45, [57, 60, 64]], [41, [57, 60, 65]]],
  [[41, [57, 60, 65]], [48, [55, 60, 64]], [46, [58, 62, 65]], [48, [55, 60, 64]]],
  [[38, [57, 62, 66]], [45, [57, 61, 64]], [47, [59, 62, 66]], [43, [55, 59, 62]]],
];
const ARPS = [[0, 2, 1, 3, 0, 2, 3, 1], [0, 1, 2, 3, 2, 1, 2, 3], [3, 1, 2, 0, 3, 2, 1, 2], [0, 3, 1, 3, 2, 3, 1, 2]];

export function synthesize(timeline, {style = "drive", seed = 0, effects = true} = {}) {
  const {seconds, beat, scenes, events} = timeline;
  const size = Math.ceil((seconds + 6) * RATE);
  const fx = [new Float32Array(size), new Float32Array(size)], music = [new Float32Array(size), new Float32Array(size)];
  const duck = new Float32Array(size).fill(1);
  const next = random(seed * 7919 + 7), noise = () => next() * 2 - 1;
  const put = (at, sound, gain = 1, pan = 0, bus = fx) => {
    const start = Math.round(at * RATE), l = gain * Math.sqrt((1 - pan) / 2) * 1.2, r = gain * Math.sqrt((1 + pan) / 2) * 1.2;
    for (let i = Math.max(0, -start); i < sound.length && start + i < size; i++) {
      bus[0][start + i] += sound[i] * l;
      bus[1][start + i] += sound[i] * r;
    }
  };
  const cache = new Map();
  const cached = (key, build) => cache.get(key) ?? cache.set(key, build()).get(key);

  const kick = make(0.32, (t, i) => Math.sin(TAU * (48 * t + 5.2 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 11) + (i < 200 ? noise() * 0.2 : 0));
  const raw = make(0.2, noise), dull = lowpass(raw, 900);
  const clap = make(0.2, (t, i) => (raw[i] - dull[i]) * [0, 0.011, 0.024].reduce((s, d) => s + (t >= d ? Math.exp(-(t - d) * 60) : 0), 0) * 0.45);
  let before = 0;
  const hiss = decay => make(0.05, t => { const n = noise(), y = (n - before) * Math.exp(-t * decay); before = n; return y; });
  const hat = hiss(90), click = hiss(260);
  const key = make(0.05, (t, i) => click[i] * 0.8 + Math.sin(TAU * 190 * t) * Math.exp(-t * 110) * 0.7);
  const bass = (note, d) => cached(`b${note},${d}`, () => {
    const s = lowpass(make(d, t => saw(hz(note), t)), k => 900 - 600 * k);
    return s.map((y, i) => Math.tanh(y * 1.5) * Math.min(1, (d - i / RATE) * 60) * Math.min(1, i / RATE * 400));
  });
  const pluck = (note, d = 0.4) => cached(`p${note},${d}`, () => {
    const f = hz(note);
    return make(d, t => Math.sin(TAU * f * t + 2.2 * Math.exp(-t * 18) * Math.sin(2 * TAU * f * t)) * Math.exp(-t * 9) * Math.min(1, t * 900) * Math.min(1, (d - t) * 50));
  });
  const chord = (notes, d, cutoff) => {
    const s = lowpass(make(d, t => notes.reduce((y, n) => y + saw(hz(n) * 0.996, t + 0.1) + saw(hz(n) * 1.004, t + 0.7), 0) / notes.length), cutoff);
    return s.map((y, i) => y * Math.min(1, i / RATE * 30) * Math.min(1, (d - i / RATE) * 12));
  };
  const buzz = (at, gain, notes = [46, 41]) => notes.forEach((n, i) =>
    put(at + i * 0.13, make(0.12, t => Math.tanh(saw(hz(n), t) * 2) * Math.min(1, (0.12 - t) * 80) * Math.min(1, t * 500)), gain));
  const whoosh = (at, d = 0.4, gain = 0.42) => {
    const s = lowpass(make(d, noise), k => 300 + 7000 * k * k).map((y, i, all) => y * (i / all.length) ** 2.5);
    put(at - d, s, gain, -0.4);
    put(at - d, s, gain, 0.4);
  };

  const major = style === "bright", calm = style === "calm";
  const set = major ? MAJOR : MINOR, pick = Math.abs(seed);
  const bars = set[pick % set.length], arp = ARPS[(pick >> 1) % ARPS.length], up = [0, 2, -2, 3, -3][pick % 5];
  const home = bars[major ? 0 : 2];
  const tune = notes => notes.map(n => n + up);

  if (style !== "none") {
    for (const s of scenes) {
      const long = s.b - s.a;
      if (s.type === "hook") put(s.a, chord(tune([50, 57, 62]), long, k => 250 + 500 * k), 0.16, 0, music);
      else if (s.type === "logo") {
        put(s.a, chord(tune(major ? [48, 55, 60, 64] : [48, 55, 60, 67]), long, k => 500 + 5000 * k * k), 0.22, 0, music);
        const d = Math.min(1.6, long);
        put(s.b - d, lowpass(make(d, noise), k => 300 + 9000 * k * k).map((y, i, all) => y * (i / all.length) ** 2), 0.35);
        if (!calm) for (let i = 0; i < 12; i++) put(s.b - 2 * beat + i * beat / 6, clap, 0.06 + 0.02 * i);
      } else if (s.type === "words") {
        const each = long / s.words.length;
        s.words.forEach((_, i) => {
          const at = s.a + i * each;
          put(at, chord(tune(bars[i % 4][1]), Math.min(0.3, each), 5000), calm ? 0.35 : 0.5);
          put(at, kick, 0.6);
          if (!calm) put(at, clap, 0.6);
        });
      } else if (s.type === "end") {
        const d = long - 0.1, root = home[0], triad = home[1];
        put(s.a, chord(tune([...triad, triad[0] + 12, triad[1] + 12]), d, k => 4200 - 3600 * k).map((y, i) => y * Math.exp(-i / RATE * 0.35)), 0.32);
        put(s.a, bass(root + up, Math.min(3, d)).map((y, i) => y * Math.exp(-i / RATE * 1.2)), 0.4);
        put(s.a, kick, calm ? 0.5 : 1);
        const notes = tune([triad[0] + 24, triad[1] + 24, triad[2] + 24, triad[0] + 36, triad[2] + 24, triad[1] + 24, triad[2] + 24, triad[1] + 36]);
        notes.forEach((n, i) => { if (0.35 + i * 0.125 < d) put(s.a + 0.35 + i * 0.125, pluck(n, 0.9), 0.2, (-1) ** i * 0.4); });
        for (let i = 0; 2.5 + i * beat < long - 0.8 && i < 6; i++) {
          put(s.a + 2.5 + i * beat, kick, 0.4 * (1 - i / 8));
          put(s.a + 2.5 + (i + 0.5) * beat, hat, 0.14 * (1 - i / 8), 0.2);
          put(s.a + 2.5 + i * beat, pluck(notes[(i * 3) % 8], 0.9), 0.15, (-1) ** i * 0.4);
        }
      }
    }
    // Everything else runs on the beat.
    const running = at => scenes.find(s => at >= s.a - 1e-6 && at < s.b - 1e-6);
    let count = 0;
    for (let n = 0; n * beat < seconds - 1e-6; n++) {
      const at = n * beat, s = running(at);
      if (!["screen", "text", "image"].includes(s?.type)) { count = 0; continue; }
      const [root, triad] = bars[(count >> 2) % 4], notes = tune([...triad, triad[0] + 12]);
      if (!calm || count % 2 === 0) {
        put(at, kick, calm ? 0.5 : 0.95);
        const from = Math.round(at * RATE), length = Math.round(0.3 * RATE);
        for (let i = 0; i < length && from + i < size; i++) duck[from + i] = Math.min(duck[from + i], (calm ? 0.7 : 0.35) + (calm ? 0.3 : 0.65) * (i / length) ** 0.7);
      }
      if (count % 2 && !calm) put(at, clap, 0.55);
      put(at + beat / 2, hat, calm ? 0.1 : 0.22, 0.25);
      if (!calm) for (const q of [0.25, 0.75]) put(at + q * beat, hat, 0.08, -0.3);
      if (calm) put(at, bass(root - 12 + up, beat * 0.9), 0.24, 0, music);
      else [0, 12, 0, 0].forEach((octave, q) => put(at + q * beat / 4, bass(root - 12 + up + octave, beat * (q ? 0.44 : 0.24)), 0.34, 0, music));
      for (let q = 0; q < 4; q += calm ? 2 : 1) put(at + q * beat / 4, pluck(notes[arp[(count * 4 + q) % 8]] + 12, calm ? 0.8 : 0.3), 0.15, (-1) ** (q >> (calm ? 1 : 0)) * 0.5, music);
      if (count % 4 === 0) {
        // A chord never rings past the last scene of the body.
        let limit = at + 4 * beat;
        for (const o of scenes) if (o.a > at && !["screen", "text", "image"].includes(o.type)) { limit = Math.min(limit, o.a); break; }
        put(at, chord(tune(triad), Math.max(0.1, Math.min(limit, seconds) - at), k => (calm ? 900 : 1500) + 1500 * k), calm ? 0.24 : 0.17, 0, music);
      }
      count++;
    }
  }

  if (effects) for (const {at, type} of events) {
    if (type === "key") put(at, key, 0.5 + 0.2 * next(), next() * 0.6 - 0.3);
    else if (type === "tap") put(at, key, 0.7);
    else if (type === "cut") whoosh(at);
    else if (type === "error") buzz(at, 0.26);
    else if (type === "success") { put(at, pluck(86 + up, 0.35), 0.28); put(at + 0.07, pluck(93 + up, 0.5), 0.24); }
    else if (type === "logo") { whoosh(at, 0.5, 0.5); [67, 72, 76, 84].forEach((n, i) => put(at + i * 0.07, pluck(n + up, 0.8), 0.28, -0.3 + i * 0.2)); put(at + 0.75, kick, 0.8); }
  }

  // Glue, soft limit and a short fade at the end.
  const length = Math.round(seconds * RATE), fade = Math.min(length, Math.round(0.8 * RATE));
  const out = [0, 1].map(c => Float32Array.from({length}, (_, i) => fx[c][i] + music[c][i] * duck[i]));
  const peak = list => list.reduce((m, ch) => ch.reduce((n, y) => Math.max(n, Math.abs(y)), m), 0);
  const drive = 1.8 / (peak(out) || 1);
  for (const ch of out) for (let i = 0; i < length; i++) ch[i] = Math.tanh(ch[i] * drive * Math.min(1, (length - i) / fade));
  const level = 0.6 / (peak(out) || 1);
  return out.map(ch => ch.map(y => y * level));
}

export function writeWav(path, [left, right]) {
  const data = Buffer.alloc(44 + left.length * 4);
  data.write("RIFF", 0); data.writeUInt32LE(36 + left.length * 4, 4); data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22);
  data.writeUInt32LE(RATE, 24); data.writeUInt32LE(RATE * 4, 28); data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34);
  data.write("data", 36); data.writeUInt32LE(left.length * 4, 40);
  for (let i = 0; i < left.length; i++) {
    data.writeInt16LE(Math.round(left[i] * 32767), 44 + i * 4);
    data.writeInt16LE(Math.round(right[i] * 32767), 46 + i * 4);
  }
  writeFileSync(path, data);
}
