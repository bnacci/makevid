// The soundtrack, synthesized from the timeline: no samples and no third-party
// music, so there is nothing to license. The music is one piece from beginning to
// end, whatever the scenes are; the cuts of the video fall on its beats. Effects
// are apart from it, and in its key.
import {writeFileSync} from "node:fs";
import {effects as kit} from "./sounds.js";

/** Samples a second. */
const RATE = 48000;

/** A whole turn, in radians. */
const TAU = 2 * Math.PI;

/** Frequency of a MIDI note: 69 is the A of 440 Hz. */
const hz = note => 440 * 2 ** ((note - 69) / 12);

/**
 * Deterministic noise (mulberry32): the same video always sounds the same.
 * @param {number} seed
 * @returns {() => number} Numbers from 0 to 1
 */
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A sound of some seconds, from a function of time and sample number.
 * @param {number} seconds
 * @param {(t: number, i: number) => number} f
 * @returns {Float32Array<ArrayBuffer>}
 */
const make = (seconds, f) =>
  Float32Array.from({length: Math.round(seconds * RATE)}, (_, i) => f(i / RATE, i));

/**
 * Low-pass filter: two state-variable stages of 12 dB per octave each.
 * @param {Float32Array} x
 * @param {number | ((k: number) => number)} cutoff In Hz, or a function of how far the sound is,
 *   0…1
 * @returns {Float32Array<ArrayBuffer>}
 */
function lowpass(x, cutoff) {
  const out = new Float32Array(x.length);
  const state = [0, 0, 0, 0];
  let g = 0;
  let a1 = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % 64 === 0) {
      const c = typeof cutoff === "function" ? cutoff(i / x.length) : cutoff;
      g = Math.tan((Math.PI * Math.min(c, 20000)) / RATE);
      a1 = 1 / (1 + g * (g + 1.4));
    }
    let v = x[i];
    for (let s = 0; s < 4; s += 2) {
      const band = a1 * (state[s] + g * (v - state[s + 1]));
      const low = state[s + 1] + g * band;
      state[s] = 2 * band - state[s];
      state[s + 1] = 2 * low - state[s + 1];
      v = low;
    }
    out[i] = v;
  }
  return out;
}

/** One period of a saw wave per number of harmonics, made when first needed. */
const tables = new Map();

/**
 * A saw wave whose harmonics stop at 15 kHz, so that high notes do not sound harsh.
 * @param {number} frequency
 * @param {number} t Seconds
 * @returns {number}
 */
function saw(frequency, t) {
  const top = Math.max(1, Math.min(40, Math.floor(15000 / frequency)));
  if (!tables.has(top)) {
    tables.set(
      top,
      Float32Array.from({length: 2049}, (_, i) => {
        let y = 0;
        for (let k = 1; k <= top; k++) y += Math.sin((TAU * k * i) / 2048) / k;
        return y;
      }),
    );
  }
  const p = ((frequency * t) % 1) * 2048;
  const i = p | 0;
  const table = tables.get(top);
  return table[i] + (table[i + 1] - table[i]) * (p - i);
}

/**
 * Harmony, one chord per bar: [root of the bass, triad], in MIDI notes.
 * @type {any[]}
 */
const MINOR = [
  [
    [38, [57, 62, 65]],
    [46, [58, 62, 65]],
    [41, [57, 60, 65]],
    [48, [55, 60, 64]],
  ],
  [
    [45, [57, 60, 64]],
    [41, [57, 60, 65]],
    [48, [55, 60, 64]],
    [43, [55, 59, 62]],
  ],
  [
    [40, [55, 59, 64]],
    [48, [55, 60, 64]],
    [43, [55, 59, 62]],
    [38, [57, 62, 66]],
  ],
  [
    [43, [58, 62, 67]],
    [39, [58, 63, 67]],
    [46, [58, 62, 65]],
    [41, [57, 60, 65]],
  ],
];
const MAJOR = [
  [
    [48, [55, 60, 64]],
    [43, [55, 59, 62]],
    [45, [57, 60, 64]],
    [41, [57, 60, 65]],
  ],
  [
    [41, [57, 60, 65]],
    [48, [55, 60, 64]],
    [46, [58, 62, 65]],
    [48, [55, 60, 64]],
  ],
  [
    [38, [57, 62, 66]],
    [45, [57, 61, 64]],
    [47, [59, 62, 66]],
    [43, [55, 59, 62]],
  ],
];

/** Orders in which the notes of a chord are played. 3 is the first one, an octave higher. */
const ARPS = [
  [0, 2, 1, 3, 0, 2, 3, 1],
  [0, 1, 2, 3, 2, 1, 2, 3],
  [3, 1, 2, 0, 3, 2, 1, 2],
  [0, 3, 1, 3, 2, 3, 1, 2],
];

/**
 * The soundtrack of a timeline.
 * @param {any} timeline Only `seconds`, `beat` and `events` are used: the music does not know the
 *   scenes
 * @param {{style?: string, seed?: number, effects?: boolean, energy?: number, samples?: Record<string, Float32Array[]>}} [options] `samples` has the decoded files that the events name
 * @returns {Float32Array<ArrayBuffer>[]} Left and right
 */
export function synthesize(
  timeline,
  {style = "drive", seed = 0, effects = false, energy, samples = {}} = {},
) {
  const {seconds, beat, events} = timeline;
  const size = Math.ceil((seconds + 6) * RATE);
  // Three buses, left and right. Only `music` goes down when the kick hits.
  const fx = [new Float32Array(size), new Float32Array(size)];
  const drums = [new Float32Array(size), new Float32Array(size)];
  const music = [new Float32Array(size), new Float32Array(size)];
  const duck = new Float32Array(size).fill(1);
  const next = random(seed * 7919 + 7);
  const noise = () => next() * 2 - 1;
  // Adds a sound to a bus. `pan` goes from -1, left, to 1, right.
  const put = (at, sound, gain = 1, pan = 0, bus = drums) => {
    const start = Math.round(at * RATE);
    const l = gain * Math.sqrt((1 - pan) / 2) * 1.2;
    const r = gain * Math.sqrt((1 + pan) / 2) * 1.2;
    for (let i = Math.max(0, -start); i < sound.length && start + i < size; i++) {
      bus[0][start + i] += sound[i] * l;
      bus[1][start + i] += sound[i] * r;
    }
  };
  // Making a note is slow and pieces repeat theirs.
  const cache = new Map();
  const cached = (key, build) => cache.get(key) ?? cache.set(key, build()).get(key);

  // Drums.
  const kick = make(
    0.32,
    (t, i) =>
      Math.sin(TAU * (48 * t + 5.2 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 11) +
      (i < 200 ? noise() * 0.2 : 0),
  );
  const raw = make(0.2, noise);
  const dull = lowpass(raw, 900);
  const clap = make(
    0.2,
    (t, i) =>
      (raw[i] - dull[i]) *
      [0, 0.011, 0.024].reduce((s, d) => s + (t >= d ? Math.exp(-(t - d) * 60) : 0), 0) *
      0.45,
  );
  let before = 0;
  const hiss = decay =>
    make(0.05, t => {
      const n = noise();
      const y = (n - before) * Math.exp(-t * decay);
      before = n;
      return y;
    });
  const hat = hiss(90);
  const click = hiss(260);
  const open = make(
    0.19,
    (t, i) => (raw[i] - dull[i]) * Math.exp(-t * 16) * Math.min(1, (0.19 - t) * 40),
  );
  const snap = lowpass(
    make(
      0.18,
      (t, i) =>
        (raw[i] - dull[i]) * Math.exp(-t * 38) * 0.6 +
        Math.sin(TAU * 196 * t) * Math.exp(-t * 45) * 0.5,
    ),
    4500,
  );
  const key = make(
    0.05,
    (t, i) => click[i] * 0.8 + Math.sin(TAU * 190 * t) * Math.exp(-t * 110) * 0.7,
  );
  // Instruments of drive, bright and calm.
  const bass = (note, d) =>
    cached(`b${note},${d}`, () => {
      const s = lowpass(
        make(d, t => saw(hz(note), t)),
        k => 900 - 600 * k,
      );
      return s.map(
        (y, i) =>
          Math.tanh(y * 1.5) * Math.min(1, (d - i / RATE) * 60) * Math.min(1, (i / RATE) * 400),
      );
    });
  const pluck = (note, d = 0.4) =>
    cached(`p${note},${d}`, () => {
      const f = hz(note);
      return make(
        d,
        t =>
          Math.sin(TAU * f * t + 2.2 * Math.exp(-t * 18) * Math.sin(2 * TAU * f * t)) *
          Math.exp(-t * 9) *
          Math.min(1, t * 900) *
          Math.min(1, (d - t) * 50),
      );
    });
  const chord = (notes, d, cutoff) => {
    const s = lowpass(
      make(
        d,
        t =>
          notes.reduce((y, n) => y + saw(hz(n) * 0.996, t + 0.1) + saw(hz(n) * 1.004, t + 0.7), 0) /
          notes.length,
      ),
      cutoff,
    );
    return s.map((y, i) => y * Math.min(1, (i / RATE) * 30) * Math.min(1, (d - i / RATE) * 12));
  };
  // An electric piano, a piano and a round bass, for the quiet styles.
  const keys = (note, d = 1.2) =>
    cached(`k${note},${d}`, () => {
      const f = hz(note);
      return make(d, t => {
        const wobble = t + 0.00035 * Math.sin(TAU * 0.9 * t);
        return (
          (Math.sin(TAU * f * wobble + 1.1 * Math.exp(-t * 5) * Math.sin(TAU * f * wobble)) +
            0.12 * Math.exp(-t * 22) * Math.sin(TAU * f * 7 * t)) *
          Math.exp(-t * 2) *
          (1 - 0.12 * Math.sin(TAU * 4.5 * t)) *
          Math.min(1, t * 250) *
          Math.min(1, (d - t) * 12)
        );
      });
    });
  const piano = (note, d = 2.2) =>
    cached(`h${note},${d}`, () => {
      // Strings are a little stiff: their overtones are sharp, and the high ones die first.
      const f = hz(note);
      const stiff = 0.0004 * 2 ** ((note - 60) / 14);
      const parts = Array.from({length: 9}, (_, i) => i + 1)
        .map(k => [
          f * k * Math.sqrt(1 + stiff * k * k),
          Math.exp(-0.42 * (k - 1)) * (k === 7 ? 0.3 : 1),
          (0.9 + 0.55 * k) * 2 ** ((note - 60) / 24),
        ])
        .filter(([g]) => g < 12000);
      const tap = lowpass(
        make(0.06, (t, i) => raw[i] * Math.exp(-t * 90)),
        1800,
      );
      return make(
        d,
        (t, i) =>
          (parts.reduce(
            (y, [g, a, fall]) =>
              y +
              a *
                Math.sin(TAU * g * t) *
                (0.65 * Math.exp(-t * fall * 1.6) + 0.35 * Math.exp(-t * fall * 0.45)),
            0,
          ) *
            0.62 +
            (tap[i] ?? 0) * 0.35) *
          Math.min(1, t * 700) *
          Math.min(1, (d - t) * 10),
      );
    });
  const round = (note, d) =>
    cached(`r${note},${d}`, () =>
      make(
        d,
        t =>
          (Math.sin(TAU * hz(note) * t) + 0.25 * Math.sin(2 * TAU * hz(note) * t)) *
          Math.exp(-t * 1.4) *
          Math.min(1, t * 200) *
          Math.min(1, (d - t) * 30),
      ),
    );
  const lofi = style === "lofi";
  const alone = style === "piano";
  const quiet = lofi || alone;
  const tone = alone ? piano : keys;
  /** Several notes at once, as a hand plays them: not exactly together. */
  const strum = (at, notes, d, gain, bus = music) =>
    notes.forEach((n, i) =>
      put(
        at + i * 0.012,
        tone(n, Math.round(Math.max(0.3, d) * 100) / 100),
        gain * (1 - i * 0.06),
        (i / Math.max(1, notes.length - 1) - 0.5) * 0.5,
        bus,
      ),
    );
  // The choices of the piece: the seed picks harmony, pattern and key.
  const lively = energy ?? {calm: 0.3, piano: 0.3, lofi: 0.5}[style] ?? 0.6;

  const major = style === "bright";
  const calm = style === "calm";
  const set = major ? MAJOR : MINOR;
  const pick = Math.abs(seed);
  const bars = set[pick % set.length];
  const arp = ARPS[(pick >> 1) % ARPS.length];
  const up = [0, 2, -2, 3, -3][pick % 5];
  const home = bars[major ? 0 : 2];
  const tune = notes => notes.map(n => n + up);

  if (style !== "none") {
    const beats = Math.round(seconds / beat);
    // The end is kept free for the last chord.
    const last = beats - (beats >= 12 ? 4 : beats >= 4 ? 2 : 1);
    for (let count = 0; count < last; count++) {
      const at = count * beat;
      const [root, triad] = bars[(count >> 2) % 4];
      const notes = tune([...triad, triad[0] + 12]);
      // A long piece takes one bar to open.
      const now = beats >= 24 && count < 4 ? lively * 0.6 : lively;
      if (quiet) {
        // Lofi and piano. `third` is the beat of the bar, 0 to 3.
        const third = count % 4;
        const wide = [...tune(triad), ...(lofi ? [triad[2] + up + (triad[1] - triad[0])] : [])];
        const swing = lofi ? 0.6 : 0.5;
        if (third === 0) {
          strum(at, wide, beat * (lofi ? 2.6 : 3.8), lofi ? 0.22 : 0.17);
          put(
            at,
            alone ? piano(root - 12 + up, 3) : round(root - 12 + up, beat * 1.8),
            alone ? 0.34 : 0.4,
            0,
            music,
          );
        } else if (lofi && third === 2) {
          strum(at + swing * beat, wide, beat * 1.2, 0.13);
          put(at + swing * beat, round(root - 12 + up + (pick % 2 ? 7 : 0), beat), 0.3, 0, music);
        }
        // The tune: notes of the chord, a different path per seed.
        const line = arp[(count * 3 + pick) % 8];
        const rest = lofi ? (count + pick) % 3 === 2 : false;
        if (!rest) {
          put(
            at + (lofi && third % 2 ? swing * beat : 0),
            tone(notes[line] + 12, lofi ? 1.4 : 2),
            lofi ? 0.17 : 0.2,
            0.25,
            music,
          );
        }
        if (alone) {
          put(
            at + beat / 2,
            piano(notes[arp[(count * 2 + 1) % 8]], 1.6),
            0.1 + 0.06 * now,
            -0.3,
            music,
          );
          if (now >= 0.55) {
            for (const q of [0.25, 0.75]) {
              put(
                at + q * beat,
                piano(notes[arp[(count * 4 + q * 4) % 8]], 1.2),
                0.09,
                -0.1,
                music,
              );
            }
          }
        }
        // Drums, if there is energy for them. The piano needs more.
        const kit = lofi ? now : now - 0.45;
        if (kit > 0.05) {
          if (third === 0 || (kit > 0.4 && third === 2)) {
            put(at + (third === 2 ? swing * beat : 0), kick, 0.45 + 0.4 * kit);
          }
          if (third % 2 && kit > 0.15) put(at, snap, 0.3 + 0.3 * kit);
          put(at, hat, 0.05 + 0.08 * kit, 0.25);
          if (kit > 0.25) put(at + swing * beat, hat, 0.04 + 0.08 * kit, -0.2);
        }
        continue;
      }
      if (now >= 0.15 && (!calm || count % 2 === 0 || now >= 0.6)) {
        put(at, kick, calm ? 0.5 : 0.95);
        // The music makes room for each kick and comes back.
        const from = Math.round(at * RATE);
        const length = Math.round(0.3 * RATE);
        for (let i = 0; i < length && from + i < size; i++) {
          duck[from + i] = Math.min(
            duck[from + i],
            (calm ? 0.7 : 0.35) + (calm ? 0.3 : 0.65) * (i / length) ** 0.7,
          );
        }
      }
      if (count % 2 && now >= (calm ? 0.75 : 0.4)) put(at, clap, calm ? 0.3 : 0.55);
      if (now >= 0.15) put(at + beat / 2, hat, calm ? 0.1 : 0.22, 0.25);
      if (now >= (calm ? 0.6 : 0.4)) {
        for (const q of [0.25, 0.75]) put(at + q * beat, hat, 0.08, -0.3);
      }
      if (now >= 0.8) {
        // Full: an open hat, the tune an octave higher and a roll into the next phrase.
        put(at + beat / 2, open, 0.2, -0.2);
        for (const q of [0, 2]) {
          put(
            at + (q * beat) / 4,
            pluck(notes[arp[(count * 4 + q) % 8]] + 24, 0.25),
            0.08,
            q ? -0.6 : 0.6,
            music,
          );
        }
        if (count % 16 === 15) {
          for (let i = 0; i < 4; i++) put(at + (i * beat) / 4, clap, 0.2 + 0.1 * i);
        }
      }
      if (calm || now < 0.25) {
        put(at, bass(root - 12 + up, beat * 0.9), calm ? 0.24 : 0.28, 0, music);
      } else {
        [0, 12, 0, 0].forEach((octave, q) =>
          put(
            at + (q * beat) / 4,
            bass(root - 12 + up + octave, beat * (q ? 0.44 : 0.24)),
            0.34,
            0,
            music,
          ),
        );
      }
      for (let q = 0; q < 4; q += calm || now < 0.25 ? 2 : 1) {
        put(
          at + (q * beat) / 4,
          pluck(notes[arp[(count * 4 + q) % 8]] + 12, calm ? 0.8 : 0.3),
          0.15,
          (-1) ** (q >> (calm ? 1 : 0)) * 0.5,
          music,
        );
      }
      if (count % 4 === 0) {
        put(
          at,
          chord(
            tune(triad),
            Math.max(0.1, Math.min(at + 4 * beat, last * beat) - at),
            k => (calm ? 900 : 1500) + 1500 * k,
          ),
          calm ? 0.24 : 0.17,
          0,
          music,
        );
      }
    }
    // It comes home on the last bar, and rings until the video ends.
    const at = last * beat;
    const ring = Math.max(0.4, seconds - at);
    const [root, triad] = home;
    const notes = tune([...triad, triad[0] + 12]);
    if (quiet) {
      strum(at, [root - 12 + up, root + up, ...tune(triad)], Math.min(5, ring + 0.5), 0.28);
    } else {
      put(
        at,
        chord(notes, ring, k => 3200 - 2600 * k).map((y, i) => y * Math.exp((-i / RATE) * 0.6)),
        0.26,
        0,
        music,
      );
      put(
        at,
        bass(root - 12 + up, Math.min(3, ring)).map((y, i) => y * Math.exp((-i / RATE) * 1.2)),
        0.36,
        0,
        music,
      );
      if (lively >= 0.15) put(at, kick, calm ? 0.4 : 0.8);
    }
    [0, 2, 1, 3].forEach((n, i) => {
      const x = ((i + 1) * beat) / 2;
      if (x < ring - 0.2) {
        put(
          at + x,
          quiet ? tone(notes[n] + 12, 2) : pluck(notes[n] + 12, 0.9),
          0.15 - i * 0.02,
          (-1) ** i * 0.3,
          music,
        );
      }
    });
    if (lofi) {
      // The dust of an old record, and its lack of treble.
      const dust = make(seconds, () => noise() * 0.006 + (next() < 0.00012 ? noise() * 0.35 : 0));
      put(0, lowpass(dust, 5000), 0.5, 0, music);
      for (const ch of music) ch.set(lowpass(ch, 4200));
    }
  }

  // Effects, in the key of the last chord.
  const play = kit({make, noise, lowpass, pluck, key, notes: tune(home[1])});
  // What the script asked for, on its second.
  for (const {at, type, name, file, volume} of events) {
    if (type === "sound") {
      if (name) put(at, play(name), volume, 0, fx);
      else {
        samples[file]?.forEach((ch, c) => {
          const start = Math.round(at * RATE);
          for (let i = 0; i < ch.length && start + i < size; i++) {
            fx[c][start + i] += ch[i] * volume;
          }
        });
      }
    } else if (type === "cut") {
      if (name && name !== "none") put(at - (name === "whoosh" ? 0.3 : 0), play(name), 0.35, 0, fx);
    } else if (effects) {
      if (type === "key") put(at, key, 0.35 + 0.15 * next(), next() * 0.6 - 0.3, fx);
      else if (type === "tap") put(at, key, 0.5, 0, fx);
      else if (type === "error" || type === "success") put(at, play(type), 0.35, 0, fx);
    }
  }

  // The music is levelled by itself, so that no effect makes it go up or down.
  const length = Math.round(seconds * RATE);
  const fade = Math.min(length, Math.round(0.8 * RATE));
  const out = [0, 1].map(c =>
    Float32Array.from({length}, (_, i) => drums[c][i] + music[c][i] * duck[i]),
  );
  const peak = list => list.reduce((m, ch) => ch.reduce((n, y) => Math.max(n, Math.abs(y)), m), 0);
  // First some warmth, then the level: the loudest point is always 0.6.
  const drive = 1.8 / (peak(out) || 1);
  for (const ch of out) for (let i = 0; i < length; i++) ch[i] = Math.tanh(ch[i] * drive);
  const level = 0.6 / (peak(out) || 1);
  return out.map((ch, c) =>
    ch.map((y, i) => gentle(y * level + fx[c][i] * 0.6) * Math.min(1, (length - i) / fade)),
  );
}

/**
 * Soft limiter: untouched up to 0.8, and never over 0.95.
 * @param {number} y A sample
 */
export const gentle = y => {
  const a = Math.abs(y);
  return a <= 0.8 ? y : Math.sign(y) * (0.8 + 0.15 * Math.tanh((a - 0.8) / 0.15));
};

/**
 * Writes a stereo WAV of 16 bits.
 * @param {string} path
 * @param {Float32Array[]} channels Left and right
 */
export function writeWav(path, [left, right]) {
  const data = Buffer.alloc(44 + left.length * 4);
  data.write("RIFF", 0);
  data.writeUInt32LE(36 + left.length * 4, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(left.length * 4, 40);
  for (let i = 0; i < left.length; i++) {
    data.writeInt16LE(Math.round(left[i] * 32767), 44 + i * 4);
    data.writeInt16LE(Math.round(right[i] * 32767), 46 + i * 4);
  }
  writeFileSync(path, data);
}
