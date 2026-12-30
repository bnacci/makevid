// The sound effects, synthesized like the music: nothing to license.
const TAU = 2 * Math.PI;
const exp = Math.exp;
const sin = Math.sin;

/**
 * The effects, made when first asked for.
 * @param {any} kit The tools of src/music.js: {make, noise, lowpass, pluck, key, notes}. `notes`
 *   is the home chord of the music: what has a pitch is played in its key
 * @returns {(name: string) => Float32Array}
 */
export function effects({make, noise, lowpass, pluck, key, notes: [one, three, five]}) {
  const hz = note => 440 * 2 ** ((note - 69) / 12);
  // The chord, two octaves up: bells and notices.
  const high = [one, three, five].map(n => n + 24);
  // Filtered noise with a shape: wind, paper, impacts.
  const air = (d, cutoff, shape) =>
    lowpass(make(d, noise), cutoff).map((y, i, all) => y * shape(i / all.length));
  // A sine that goes from one pitch to another.
  const slide = (d, from, to, shape) => {
    let p = 0;
    return make(d, t => {
      p += (from * (to / from) ** (t / d)) / 48000;
      return sin(TAU * p) * shape(t / d);
    });
  };
  // Several sounds in one: [second, sound, gain].
  const join = (d, parts) => {
    const out = make(d, () => 0);
    for (const [at, sound, gain = 1] of parts) {
      const s = Math.round(at * 48000);
      for (let i = 0; i < sound.length && s + i < out.length; i++) out[s + i] += sound[i] * gain;
    }
    return out;
  };
  // Three partials that are not multiples, as in metal.
  const bell = (f, d, fall = 5) =>
    make(
      d,
      t =>
        [1, 2.76, 5.4].reduce(
          (y, k, i) => y + (sin(TAU * f * k * t) * exp(-t * fall * (1 + i * 1.4))) / (1 + i * 1.8),
          0,
        ) *
        Math.min(1, t * 900) *
        Math.min(1, (d - t) * 20) *
        0.6,
    );
  // A low note that falls fast.
  const thud = (f, fall) =>
    make(
      0.6,
      t =>
        sin(TAU * (f * t + 3.5 * (1 - exp(-t * 28)))) *
        exp(-t * fall) *
        Math.min(1, (0.6 - t) * 20),
    );
  // One recipe per name in SOUNDS of src/spec.js.
  const kinds = {
    whoosh: () =>
      air(
        0.5,
        k => 300 + 7000 * sin(Math.PI * k) ** 2,
        k => sin(Math.PI * k) ** 2 * 0.9,
      ),
    swish: () =>
      air(
        0.2,
        k => 2500 + 8000 * k,
        k => sin(Math.PI * k) ** 1.5 * 0.55,
      ),
    pop: () => slide(0.09, 380, 1050, k => sin(Math.PI * k) ** 0.7 * (1 - k) ** 0.5),
    bubble: () =>
      join(0.32, [
        [0, slide(0.1, 300, 800, k => sin(Math.PI * k))],
        [0.09, slide(0.09, 420, 1100, k => sin(Math.PI * k)), 0.8],
        [0.19, slide(0.08, 560, 1500, k => sin(Math.PI * k)), 0.6],
      ]),
    click: () => key,
    tick: () => make(0.04, t => sin(TAU * 2600 * t) * exp(-t * 190) * 0.7),
    typing: () =>
      join(
        0.75,
        [0, 0.09, 0.2, 0.27, 0.4, 0.47, 0.58].map((at, i) => [at, key, 0.7 + (i % 3) * 0.12]),
      ),
    hit: () =>
      join(0.6, [
        [0, thud(62, 9)],
        [0, air(0.12, 2600, k => (1 - k) ** 3), 0.7],
      ]),
    boom: () =>
      join(1.6, [
        [
          0,
          make(
            1.6,
            t =>
              sin(TAU * (34 * t + 4.5 * (1 - exp(-t * 14)))) *
              exp(-t * 2.6) *
              Math.min(1, (1.6 - t) * 8),
          ),
        ],
        [0, air(0.5, 700, k => (1 - k) ** 3), 0.8],
      ]),
    riser: () =>
      join(1.5, [
        [
          0,
          air(
            1.5,
            k => 300 + 8500 * k * k,
            k => k ** 2.2,
          ),
          0.8,
        ],
        [0, slide(1.5, 180, 900, k => k ** 2 * Math.min(1, (1 - k) * 30) * 0.25)],
      ]),
    swell: () =>
      make(
        1.4,
        t =>
          ([one, three, five, one + 12].map(hz).reduce((y, f) => y + sin(TAU * f * t), 0) / 4) *
          sin((Math.PI * t) / 1.4) ** 2,
      ),
    drop: () => slide(0.7, 720, 55, k => (1 - k) ** 0.6 * Math.min(1, k * 40) * 0.8),
    ding: () => bell(hz(high[2]), 1),
    chime: () =>
      join(1.5, [
        [0, bell(hz(high[0]), 1.2)],
        [0.13, bell(hz(high[1]), 1.2), 0.9],
        [0.26, bell(hz(high[2]), 1.2), 0.85],
      ]),
    sparkle: () =>
      join(
        1.1,
        [...high, ...high.map(n => n + 12)].map((n, i) => [i * 0.055, bell(hz(n), 0.7, 8), 0.55]),
      ),
    coin: () =>
      join(0.6, [
        [0, bell(hz(high[2]), 0.1, 6)],
        [0.075, bell(hz(high[0] + 12), 0.5, 6)],
      ]),
    notify: () =>
      join(0.7, [
        [0, pluck(high[0], 0.3)],
        [0.12, pluck(high[2], 0.5)],
      ]),
    success: () =>
      join(0.8, [
        [0, pluck(high[0], 0.3)],
        [0.08, pluck(high[1], 0.3)],
        [0.16, pluck(high[2], 0.6)],
      ]),
    error: () =>
      join(0.32, [
        [
          0,
          make(0.12, t => Math.tanh(4 * sin(TAU * 185 * t)) * Math.min(1, (0.12 - t) * 80) * 0.4),
        ],
        [
          0.14,
          make(0.16, t => Math.tanh(4 * sin(TAU * 139 * t)) * Math.min(1, (0.16 - t) * 60) * 0.4),
        ],
      ]),
    shutter: () =>
      join(0.2, [
        [0, air(0.035, 6000, k => (1 - k) ** 2)],
        [0.075, air(0.06, 4200, k => (1 - k) ** 2), 0.8],
        [0, key, 0.5],
      ]),
    page: () =>
      join(0.45, [
        [
          0,
          air(
            0.3,
            k => 1800 + 3500 * k,
            k => sin(Math.PI * k) * (0.6 + 0.4 * sin(k * 70)),
          ),
          0.6,
        ],
        [0.27, air(0.08, 3000, k => (1 - k) ** 2), 0.5],
      ]),
    glitch: () => {
      let held = 0;
      return make(0.35, (t, i) => {
        if (i % (90 + 60 * (Math.floor(t * 22) % 4)) === 0) held = noise();
        return held * (Math.floor(t * 40) % 3 ? 0.4 : 0) * Math.min(1, (0.35 - t) * 40);
      });
    },
    heartbeat: () =>
      join(0.75, [
        [0, thud(48, 13)],
        [0.2, thud(42, 13), 0.75],
      ]),
  };
  const made = {};
  return name => (made[name] ??= kinds[name]());
}
