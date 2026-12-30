// The soundtrack, synthesized from the timeline: no samples and no third-party
// music, so there is nothing to license. Beats and effects land on the cuts,
// clicks and keys of the video.
import {writeFileSync} from "node:fs";
import {effects as kit} from "./sounds.js";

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
const BODY = ["screen", "text", "image", "compare", "list", "quote"];
const ARPS = [[0, 2, 1, 3, 0, 2, 3, 1], [0, 1, 2, 3, 2, 1, 2, 3], [3, 1, 2, 0, 3, 2, 1, 2], [0, 3, 1, 3, 2, 3, 1, 2]];

export function synthesize(timeline, {style = "drive", seed = 0, effects = true, energy, samples = {}} = {}) {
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
  const hat = hiss(90), click = hiss(260), open = make(0.19, (t, i) => (raw[i] - dull[i]) * Math.exp(-t * 16) * Math.min(1, (0.19 - t) * 40));
  const snap = lowpass(make(0.18, (t, i) => (raw[i] - dull[i]) * Math.exp(-t * 38) * 0.6 + Math.sin(TAU * 196 * t) * Math.exp(-t * 45) * 0.5), 4500);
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

  // An electric piano, a piano and a round bass, for the quiet styles.
  const keys = (note, d = 1.2) => cached(`k${note},${d}`, () => {
    const f = hz(note);
    return make(d, t => { const wobble = t + 0.00035 * Math.sin(TAU * 0.9 * t); return (Math.sin(TAU * f * wobble + 1.1 * Math.exp(-t * 5) * Math.sin(TAU * f * wobble)) + 0.12 * Math.exp(-t * 22) * Math.sin(TAU * f * 7 * t)) * Math.exp(-t * 2) * (1 - 0.12 * Math.sin(TAU * 4.5 * t)) * Math.min(1, t * 250) * Math.min(1, (d - t) * 12); });
  });
  const piano = (note, d = 2.2) => cached(`h${note},${d}`, () => {
    // Strings are a little stiff: their overtones are sharp, and the high ones die first.
    const f = hz(note), stiff = 0.0004 * 2 ** ((note - 60) / 14), parts = Array.from({length: 9}, (_, i) => i + 1).map(k => [f * k * Math.sqrt(1 + stiff * k * k), Math.exp(-0.42 * (k - 1)) * (k === 7 ? 0.3 : 1), (0.9 + 0.55 * k) * 2 ** ((note - 60) / 24)]).filter(([g]) => g < 12000);
    const tap = lowpass(make(0.06, (t, i) => raw[i] * Math.exp(-t * 90)), 1800);
    return make(d, (t, i) => (parts.reduce((y, [g, a, fall]) => y + a * Math.sin(TAU * g * t) * (0.65 * Math.exp(-t * fall * 1.6) + 0.35 * Math.exp(-t * fall * 0.45)), 0) * 0.62 + (tap[i] ?? 0) * 0.35) * Math.min(1, t * 700) * Math.min(1, (d - t) * 10));
  });
  const round = (note, d) => cached(`r${note},${d}`, () => make(d, t => (Math.sin(TAU * hz(note) * t) + 0.25 * Math.sin(2 * TAU * hz(note) * t)) * Math.exp(-t * 1.4) * Math.min(1, t * 200) * Math.min(1, (d - t) * 30)));
  const lofi = style === "lofi", alone = style === "piano", quiet = lofi || alone;
  const tone = alone ? piano : keys;
  /** Several notes at once, as a hand plays them: not exactly together. */
  const strum = (at, notes, d, gain, bus = music) => notes.forEach((n, i) => put(at + i * 0.012, tone(n, Math.round(Math.max(0.3, d) * 100) / 100), gain * (1 - i * 0.06), (i / Math.max(1, notes.length - 1) - 0.5) * 0.5, bus));
  const lively = energy ?? {calm: 0.3, piano: 0.3, lofi: 0.5}[style] ?? 0.6;

  const major = style === "bright", calm = style === "calm";
  const set = major ? MAJOR : MINOR, pick = Math.abs(seed);
  const bars = set[pick % set.length], arp = ARPS[(pick >> 1) % ARPS.length], up = [0, 2, -2, 3, -3][pick % 5];
  const home = bars[major ? 0 : 2];
  const tune = notes => notes.map(n => n + up);

  if (style !== "none") {
    for (const s of scenes) {
      const long = s.b - s.a;
      if (quiet) {
        const [root, triad] = home, notes = tune(triad), high = notes.map(n => n + 12);
        if (s.type === "hook") { strum(s.a, notes, long + 0.6, 0.2); for (let i = 1; i * 2 * beat < long - 0.4; i++) put(s.a + i * 2 * beat, tone(high[i % 3], 1.6), 0.17, 0.2, music); }
        else if (s.type === "logo") { strum(s.a, [root - 12 + up, ...notes, high[1]], long + 0.5, 0.26); for (let i = 1; i * beat < long - 0.3; i++) put(s.a + i * beat, tone(high[(i * 2) % 3] + (i > 2 ? 12 : 0), 1.5), 0.2, (-1) ** i * 0.3, music); }
        else if (s.type === "words") s.words.forEach((_, i) => { const at = s.a + i * long / s.words.length; strum(at, [bars[i % 4][0] - 12 + up, ...tune(bars[i % 4][1])], long / s.words.length + 0.25, 0.34); if (lively >= 0.3) put(at, kick, 0.35 + 0.3 * lively); });
        else if (s.type === "end") {
          strum(s.a, [root - 12 + up, root + up, ...notes], Math.min(5, long), 0.3);
          [0, 2, 1, 2, 0, 1].forEach((n, i) => { const at = (i + 2) * beat * 0.75; if (at < long - 1) put(s.a + at, tone(high[n] + (i % 3 === 2 ? 12 : 0), 2), 0.22 - i * 0.02, (-1) ** i * 0.35, music); });
        }
        continue;
      }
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
      if (!BODY.includes(s?.type)) { count = 0; continue; }
      const [root, triad] = bars[(count >> 2) % 4], notes = tune([...triad, triad[0] + 12]);
      if (quiet) {
        const third = count % 4, wide = [...tune(triad), ...(lofi ? [triad[2] + up + (triad[1] - triad[0])] : [])], swing = lofi ? 0.6 : 0.5;
        if (third === 0) {
          strum(at, wide, beat * (lofi ? 2.6 : 3.8), lofi ? 0.22 : 0.17);
          put(at, alone ? piano(root - 12 + up, 3) : round(root - 12 + up, beat * 1.8), alone ? 0.34 : 0.4, 0, music);
        } else if (lofi && third === 2) { strum(at + swing * beat, wide, beat * 1.2, 0.13); put(at + swing * beat, round(root - 12 + up + (pick % 2 ? 7 : 0), beat), 0.3, 0, music); }
        // The tune: notes of the chord, a different path per seed.
        const line = arp[(count * 3 + pick) % 8], rest = lofi ? (count + pick) % 3 === 2 : false;
        if (!rest) put(at + (lofi && third % 2 ? swing * beat : 0), tone(notes[line] + 12, lofi ? 1.4 : 2), lofi ? 0.17 : 0.2, 0.25, music);
        if (alone) { put(at + beat / 2, piano(notes[arp[(count * 2 + 1) % 8]], 1.6), 0.1 + 0.06 * lively, -0.3, music); if (lively >= 0.55) for (const q of [0.25, 0.75]) put(at + q * beat, piano(notes[arp[(count * 4 + q * 4) % 8]], 1.2), 0.09, -0.1, music); }
        const drums = lofi ? lively : lively - 0.45;
        if (drums > 0.05) {
          if (third === 0 || (drums > 0.4 && third === 2)) put(at + (third === 2 ? swing * beat : 0), kick, 0.45 + 0.4 * drums);
          if (third % 2 && drums > 0.15) put(at, snap, 0.3 + 0.3 * drums);
          put(at, hat, 0.05 + 0.08 * drums, 0.25);
          if (drums > 0.25) put(at + swing * beat, hat, 0.04 + 0.08 * drums, -0.2);
        }
        count++;
        continue;
      }
      if (lively >= 0.15 && (!calm || count % 2 === 0 || lively >= 0.6)) {
        put(at, kick, calm ? 0.5 : 0.95);
        const from = Math.round(at * RATE), length = Math.round(0.3 * RATE);
        for (let i = 0; i < length && from + i < size; i++) duck[from + i] = Math.min(duck[from + i], (calm ? 0.7 : 0.35) + (calm ? 0.3 : 0.65) * (i / length) ** 0.7);
      }
      if (count % 2 && lively >= (calm ? 0.75 : 0.4)) put(at, clap, calm ? 0.3 : 0.55);
      if (lively >= 0.15) put(at + beat / 2, hat, calm ? 0.1 : 0.22, 0.25);
      if (lively >= (calm ? 0.6 : 0.4)) for (const q of [0.25, 0.75]) put(at + q * beat, hat, 0.08, -0.3);
      if (lively >= 0.8) {
        // Full: an open hat, the tune an octave higher and a roll into the next phrase.
        put(at + beat / 2, open, 0.2, -0.2);
        for (const q of [0, 2]) put(at + q * beat / 4, pluck(notes[arp[(count * 4 + q) % 8]] + 24, 0.25), 0.08, q ? -0.6 : 0.6, music);
        if (count % 16 === 15) for (let i = 0; i < 4; i++) put(at + i * beat / 4, clap, 0.2 + 0.1 * i);
      }
      if (calm) put(at, bass(root - 12 + up, beat * 0.9), 0.24, 0, music);
      else if (lively < 0.25) put(at, bass(root - 12 + up, beat * 0.9), 0.28, 0, music);
      else [0, 12, 0, 0].forEach((octave, q) => put(at + q * beat / 4, bass(root - 12 + up + octave, beat * (q ? 0.44 : 0.24)), 0.34, 0, music));
      for (let q = 0; q < 4; q += calm || lively < 0.25 ? 2 : 1) put(at + q * beat / 4, pluck(notes[arp[(count * 4 + q) % 8]] + 12, calm ? 0.8 : 0.3), 0.15, (-1) ** (q >> (calm ? 1 : 0)) * 0.5, music);
      if (count % 4 === 0) {
        // A chord never rings past the last scene of the body.
        let limit = at + 4 * beat;
        for (const o of scenes) if (o.a > at && !BODY.includes(o.type)) { limit = Math.min(limit, o.a); break; }
        put(at, chord(tune(triad), Math.max(0.1, Math.min(limit, seconds) - at), k => (calm ? 900 : 1500) + 1500 * k), calm ? 0.24 : 0.17, 0, music);
      }
      count++;
    }
    if (lofi) {
      // The dust of an old record, and its lack of treble.
      const dust = make(seconds, () => noise() * 0.006 + (next() < 0.00012 ? noise() * 0.35 : 0));
      put(0, lowpass(dust, 5000), 0.5, 0, music);
      for (const ch of music) ch.set(lowpass(ch, 4200));
    }
  }

  const play = kit({make, noise, lowpass, pluck, key});
  // What the script asked for, on its second.
  for (const {at, type, name, file, volume} of events) if (type === "sound") {
    if (name) put(at, play(name), volume);
    else samples[file]?.forEach((ch, c) => { const start = Math.round(at * RATE); for (let i = 0; i < ch.length && start + i < size; i++) fx[c][start + i] += ch[i] * volume; });
  }
  if (effects) for (const {at, type, name, effect} of events) {
    if (type === "key") put(at, key, 0.5 + 0.2 * next(), next() * 0.6 - 0.3);
    else if (type === "item") put(at, pluck(79 + up, 0.3), 0.2, 0.15);
    else if (type === "reveal") { whoosh(at, 0.5, quiet ? 0.14 : 0.3); [74, 81].forEach((n, i) => put(at + i * 0.08, pluck(n + up, 0.6), 0.24)); }
    else if (type === "tap") put(at, key, 0.7);
    else if (type === "cut" && name === "none") continue;
    else if (type === "cut" && name && name !== "whoosh") put(at, play(name), quiet ? 0.25 : 0.4);
    else if (type === "line") put(at, play({stamp: "hit", slide: "swish"}[effect] ?? "tick"), {stamp: 0.6, slide: 0.35}[effect] ?? 0.12);
    else if (type === "cut") whoosh(at, 0.4, quiet ? 0.16 : 0.42);
    else if (type === "error") buzz(at, 0.26);
    else if (type === "success") { put(at, pluck(86 + up, 0.35), 0.28); put(at + 0.07, pluck(93 + up, 0.5), 0.24); }
    else if (type === "logo") { whoosh(at, 0.5, quiet ? 0.2 : 0.5); [67, 72, 76, 84].forEach((n, i) => put(at + i * 0.07, pluck(n + up, 0.8), 0.28, -0.3 + i * 0.2)); put(at + 0.75, kick, quiet ? 0.4 : 0.8); }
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
