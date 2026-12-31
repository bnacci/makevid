// The instruments of the soundtrack and what they are made of: waves, noise and filters. No
// samples, so there is nothing to license. src/music.js decides what they play.

/** Samples a second. */
export const RATE = 48000;

/** A whole turn, in radians. */
export const TAU = 2 * Math.PI;

/** Frequency of a MIDI note: 69 is the A of 440 Hz. */
export const hz = note => 440 * 2 ** ((note - 69) / 12);

/**
 * Deterministic noise (mulberry32): the same video always sounds the same.
 * @param {number} seed
 * @returns {() => number} Numbers from 0 to 1
 */
export function random(seed) {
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
export const make = (seconds, f) =>
  Float32Array.from({length: Math.round(seconds * RATE)}, (_, i) => f(i / RATE, i));

/**
 * Low-pass filter: two state-variable stages of 12 dB per octave each.
 * @param {Float32Array} x
 * @param {number | ((k: number) => number)} cutoff In Hz, or a function of how far the sound is,
 *   0…1
 * @returns {Float32Array<ArrayBuffer>}
 */
export function lowpass(x, cutoff) {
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
export function saw(frequency, t) {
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
 * Every instrument, for one piece. Each one returns a sound; the notes are MIDI numbers and the
 * lengths, seconds.
 * @param {() => number} next Numbers from 0 to 1, from the seed of the piece
 */
export function band(next) {
  const noise = () => next() * 2 - 1;
  // Making a note is slow and pieces repeat theirs.
  const cache = new Map();
  const cached = (key, build) => cache.get(key) ?? cache.set(key, build()).get(key);
  /** Starts in `a` and ends in `b` seconds, so that nothing clicks. */
  const edge = (t, d, a = 0.003, b = 0.03) => Math.min(1, t / a, (d - t) / b);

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

  // Cinematic: strings that take their time, short ones, a drum as wide as a room.
  const strings = (notes, d, swell = 0.5) => {
    const s = lowpass(
      make(
        d,
        t =>
          notes.reduce(
            (y, n, i) =>
              y +
              saw(hz(n) * (0.997 + 0.0004 * Math.sin(TAU * 5.1 * t + i)), t + i * 0.13) +
              saw(hz(n) * (1.003 + 0.0004 * Math.sin(TAU * 4.7 * t + i)), t + i * 0.31),
            0,
          ) / notes.length,
      ),
      k => 1100 + 900 * Math.sin(Math.PI * k),
    );
    return s.map((y, i) => y * edge(i / RATE, d, Math.min(swell, d / 2), Math.min(0.5, d / 2)));
  };
  const spiccato = (note, d = 0.22) =>
    cached(`s${note},${d}`, () =>
      lowpass(
        make(
          d,
          t =>
            (saw(hz(note) * 0.998, t) + saw(hz(note) * 1.002, t + 0.2)) *
            0.5 *
            Math.exp(-t * 12) *
            edge(t, d, 0.008),
        ),
        3200,
      ),
    );
  const taiko = cached("taiko", () =>
    make(
      0.9,
      (t, i) =>
        Math.sin(TAU * (52 * t + 1.6 * (1 - Math.exp(-t * 20)))) * Math.exp(-t * 5) +
        (dull[i] ?? 0) * Math.exp(-t * 26) * 1.2,
    ),
  );
  // Funk: a bass that is hit with the thumb, and a keyboard with a short bite.
  const slap = (note, d) =>
    cached(`l${note},${d}`, () =>
      lowpass(
        make(
          d,
          t =>
            Math.tanh(saw(hz(note), t) * (0.8 + 1.6 * Math.exp(-t * 28))) *
            Math.exp(-t * 3.5) *
            edge(t, d, 0.002),
        ),
        k => 700 + 2600 * Math.exp(-k * 7),
      ),
    );
  const clav = (note, d = 0.16) =>
    cached(`c${note},${d}`, () =>
      make(d, t => {
        const p = (hz(note) * t) % 1;
        return (
          ((p < 0.18 ? 1 : -0.22) * 0.6 + Math.sin(TAU * hz(note) * 3 * t) * 0.25) *
          Math.exp(-t * 16) *
          edge(t, d)
        );
      }),
    );
  // Chiptune: the three voices of an old console. Few harmonics are left out, on purpose.
  const pulse = (note, d, duty = 0.25) =>
    cached(`q${note},${d},${duty}`, () =>
      make(d, t => {
        // Two saws, one behind the other, are a pulse without the aliasing.
        const f = hz(note);
        return (saw(f, t) - saw(f, t + duty / f)) * 0.4 * Math.exp(-t * 2.5) * edge(t, d, 0.002);
      }),
    );
  const triangle = (note, d) =>
    cached(`t${note},${d}`, () =>
      make(d, t => {
        const p = (hz(note) * t) % 1;
        return (Math.round((4 * Math.abs(p - 0.5) - 1) * 8) / 8) * edge(t, d, 0.002, 0.01);
      }),
    );
  const zap = make(
    0.12,
    t =>
      Math.sign(Math.sin(TAU * (60 * t + 4 * (1 - Math.exp(-t * 40))))) * Math.exp(-t * 26) * 0.7,
  );
  const crunch = make(0.1, t => {
    // Noise at a low rate: the same value for eight samples.
    const k = Math.floor(t * 6000);
    return (((Math.imul(k + 1, 2654435761) >>> 0) / 4294967296) * 2 - 1) * Math.exp(-t * 34) * 0.6;
  });
  // Bossa: a nylon string (Karplus-Strong), a stick on the edge and a shaker.
  const nylon = (note, d = 0.9) =>
    cached(`y${note},${d}`, () => {
      // A loop of n samples sounds with a period of n + 0.5: it is played a little faster or
      // slower to be in tune.
      const period = RATE / hz(note);
      const n = Math.floor(period);
      const rate = (n + 0.5) / period;
      const loop = lowpass(make(n / RATE, noise), 2600);
      const plucked = new Float32Array(Math.ceil(d * RATE * rate) + 2);
      let before = 0;
      for (let i = 0; i < plucked.length; i++) {
        const y = loop[i % n];
        loop[i % n] = 0.5 * (y + before) * 0.997;
        before = y;
        plucked[i] = y;
      }
      return make(d, (t, i) => {
        const p = i * rate;
        const k = p | 0;
        return (
          (plucked[k] + (plucked[k + 1] - plucked[k]) * (p - k)) * 1.6 * edge(t, d, 0.002, 0.06)
        );
      });
    });
  const rim = make(
    0.05,
    t => (Math.sin(TAU * 1720 * t) + 0.5 * Math.sin(TAU * 640 * t)) * Math.exp(-t * 95) * 0.6,
  );
  const shaker = make(
    0.09,
    (t, i) => (raw[i] - dull[i]) * Math.sin((Math.PI * Math.min(t, 0.09)) / 0.09) ** 2 * 0.5,
  );
  // Trap: a kick that is also the bass, and a bell.
  const sub = (note, d) =>
    cached(`8${note},${d}`, () =>
      make(
        d,
        t =>
          Math.tanh(
            Math.sin(TAU * (hz(note) * t + 0.9 * (1 - Math.exp(-t * 45)))) *
              1.7 *
              Math.exp(-t * 1.6),
          ) * edge(t, d, 0.002, 0.05),
      ),
    );
  const bell = (note, d = 1.4) =>
    cached(`e${note},${d}`, () =>
      make(
        d,
        t =>
          (Math.sin(TAU * hz(note) * t) * Math.exp(-t * 3) +
            0.35 * Math.sin(TAU * hz(note) * 2.76 * t) * Math.exp(-t * 7) +
            0.12 * Math.sin(TAU * hz(note) * 5.4 * t) * Math.exp(-t * 14)) *
          edge(t, d, 0.003, 0.08),
      ),
    );
  // Voices that any style can borrow, so that two pieces of the same one are not the same band.
  const marimba = (note, d = 0.9) =>
    cached(`m${note},${d}`, () =>
      make(
        d,
        t =>
          (Math.sin(TAU * hz(note) * t) * Math.exp(-t * 6) +
            0.3 * Math.sin(TAU * hz(note) * 3.93 * t) * Math.exp(-t * 22) +
            0.1 * Math.sin(TAU * hz(note) * 9.2 * t) * Math.exp(-t * 60)) *
          edge(t, d, 0.002, 0.05),
      ),
    );
  const whistle = (note, d = 0.6) =>
    cached(`w${note},${d}`, () => {
      const breath = lowpass(make(d, noise), 3000);
      return make(d, (t, i) => {
        // The vibrato comes in late, as when somebody sings.
        const bend = 0.0009 * Math.min(1, t * 3) * Math.sin(TAU * 5.4 * t);
        return (
          (Math.sin(TAU * hz(note) * (t + bend)) +
            0.12 * Math.sin(2 * TAU * hz(note) * (t + bend)) +
            breath[i] * 0.06) *
          edge(t, d, 0.05, 0.1)
        );
      });
    });
  const organ = (note, d = 0.5) =>
    cached(`o${note},${d}`, () =>
      make(d, t => {
        const f = hz(note) * t;
        const turn = 1 + 0.12 * Math.sin(TAU * 6.2 * t);
        return (
          (Math.sin(TAU * f) +
            0.6 * Math.sin(2 * TAU * f) +
            0.35 * Math.sin(3 * TAU * f) +
            0.2 * Math.sin(4 * TAU * f)) *
          0.5 *
          turn *
          edge(t, d, 0.006, 0.04)
        );
      }),
    );
  const brass = (note, d = 0.5) =>
    cached(`z${note},${d}`, () =>
      lowpass(
        make(d, t => (saw(hz(note) * 0.998, t) + saw(hz(note) * 1.003, t + 0.3)) * 0.5),
        k => 500 + 2600 * Math.min(1, k * 6) * (1 - 0.5 * k),
      ).map((y, i) => y * edge(i / RATE, d, 0.025, 0.06)),
    );
  /** The same sound, higher or lower: a drum of another size. */
  const sized = (sound, by) =>
    make(sound.length / RATE / by, (_, i) => {
      const p = i * by;
      const k = p | 0;
      return (sound[k] ?? 0) + ((sound[k + 1] ?? 0) - (sound[k] ?? 0)) * (p - k);
    });
  // Where the music opens up: air that rises until it, and a cymbal on it.
  const rise = d =>
    lowpass(
      make(d, t => noise() * (t / d) ** 2 * edge(t, d, 0.01, 0.02)),
      k => 300 + 7000 * k ** 2,
    );
  const crash = cached("crash", () =>
    make(1.8, () => noise()).map(
      (y, i, all) => (y - (all[i - 1] ?? 0)) * Math.exp((-i / RATE) * 2.6) * 0.5,
    ),
  );
  return {
    noise,
    kick,
    clap,
    hat,
    open,
    snap,
    key,
    bass,
    pluck,
    chord,
    keys,
    piano,
    round,
    strings,
    spiccato,
    taiko,
    slap,
    clav,
    pulse,
    triangle,
    zap,
    crunch,
    nylon,
    rim,
    shaker,
    sub,
    bell,
    marimba,
    whistle,
    organ,
    brass,
    sized,
    rise,
    crash,
  };
}
