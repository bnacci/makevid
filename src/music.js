// The soundtrack, synthesized from the timeline: no samples and no third-party
// music, so there is nothing to license. The music is one piece from beginning to
// end; the cuts of the video fall on its beats, and it only follows the scenes that
// say what they are with `moment`. Effects are apart from it, and in its key.
import {writeFileSync} from "node:fs";
import {band, lowpass, make, random, RATE} from "./instruments.js";
import {effects as kit} from "./sounds.js";
import {STYLES} from "./spec.js";

/** Semitones of each scale above its first note. */
const SCALES = {minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11]};
const KEYS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

/** Harmony, one chord per bar, as degrees of the scale from 0. Each list ends in its home. */
const PROGRESSIONS = {
  minor: [
    [0, 5, 2, 6],
    [0, 3, 5, 6],
    [0, 6, 5, 6],
    [0, 2, 6, 3],
    [5, 6, 0, 0],
    [0, 3, 6, 2],
    [0, 5, 3, 6],
    [3, 5, 0, 6],
    [0, 0, 5, 6, 0, 2, 5, 6],
    [0, 6, 3, 5, 0, 6, 2, 6],
  ],
  major: [
    [0, 4, 5, 3],
    [3, 0, 4, 5],
    [0, 5, 3, 4],
    [0, 3, 0, 4],
    [3, 4, 2, 5],
    [0, 2, 3, 4],
    [5, 3, 0, 4],
    [0, 3, 5, 4],
    [0, 4, 1, 3, 0, 4, 5, 3],
    [1, 4, 0, 5, 1, 4, 0, 0],
  ],
};

/** Orders in which the notes of a chord are played. 3 is the first one, an octave higher. */
const ARPS = [
  [0, 2, 1, 3, 0, 2, 3, 1],
  [0, 1, 2, 3, 2, 1, 2, 3],
  [3, 1, 2, 0, 3, 2, 1, 2],
  [0, 3, 1, 3, 2, 3, 1, 2],
  [0, 1, 3, 1, 2, 1, 3, 2],
  [2, 0, 3, 0, 1, 0, 3, 2],
];

/**
 * Rhythms of a bar, in sixteenths. Drums: x is a hit and o a soft one. Bass: r is the root, f the
 * fifth and o the octave. Chords: x. Each style has several, and the seed picks one of each.
 */
const GROOVES = {
  drive: {
    kick: ["x...x...x...x...", "x...x...x...x.x.", "x..x..x...x.x...", "x.....x...x....."],
    back: ["....x.......x...", "....x.......x..o", "........x......."],
    hat: ["..x...x...x...x.", "x.x.x.x.x.x.x.x.", "..x..xx...x..xx."],
    bass: ["ro.rro.rro.rro.r", "r..r..r.r..r..r.", "r.r.r.r.r.r.r.o.", "..rr..rr..rr..ro"],
    comp: ["x...............", "x..x..x.........", "x.....x...x....."],
  },
  bright: {
    kick: ["x...x...x...x...", "x.....x.x.......", "x...x..xx...x..."],
    back: ["....x.......x...", "....x..o....x.o."],
    hat: ["..x...x...x...x.", "..x...x...x.x.x.", "x.o.x.o.x.o.x.o."],
    bass: ["r...f...r...f...", "r..r..o.r..r..f.", "r.o.r.o.r.o.r.o."],
    comp: ["x..x..x.x..x..x.", "..x...x...x...x.", "x...............", "x..x......x....."],
  },
  calm: {
    kick: ["x.......x.......", "x..............."],
    back: ["....x.......x...", "............x..."],
    hat: ["..x...x...x...x.", "......x.......x."],
    bass: ["r.......f.......", "r...............", "r.....r.f......."],
    comp: ["x..............."],
  },
  lofi: {
    kick: ["x.........x.....", "x......x..x.....", "x..x......x....."],
    back: ["....x.......x...", "....x.......x..o"],
    hat: ["x.x.x.x.x.x.x.x.", "x.xxx.x.x.x.x.xx"],
    bass: ["r.........f.....", "r......r..f.....", "r.....o...f...r."],
    comp: ["x.........x.....", "x.....x.........", "..x.....x......."],
  },
  piano: {
    kick: ["x.......x......."],
    back: ["....x.......x..."],
    hat: ["x...x...x...x..."],
    bass: ["r...............", "r.......f.......", "r.......o......."],
    comp: ["x...............", "x.......x.......", "....x.......x..."],
  },
  cinematic: {
    kick: ["x.......x.......", "x.....x.x.......", "x..x..x........."],
    back: ["............x...", "......o...o.x.oo"],
    hat: ["................"],
    bass: ["r...............", "r.......r......."],
    comp: ["x..............."],
    arp: ["x.x.x.x.x.x.x.x.", "x.xxx.xxx.xxx.xx", "x..x..x.x..x..x."],
  },
  funk: {
    kick: ["x..x......x.....", "x.....x...x..x..", "x.......x.x....."],
    back: ["....x..o.o..x..o", "....x.......x..o"],
    hat: ["x.x.x.x.x.x.x.x.", "xxxxxxxxxxxxxxxx", "x.xxx.xxx.xxx.xx"],
    bass: ["r..o..r...ro..f.", "r.r..o....f.ro..", "r...o.rr..r.f.o.", "r..r..f.o..r...o"],
    comp: ["..x..x....x..x..", "......x..x....x.", "..x...x.x..x..x."],
  },
  ambient: {
    kick: ["x..............."],
    back: ["................"],
    hat: ["......x.......x."],
    bass: ["r..............."],
    comp: ["x..............."],
  },
  chiptune: {
    kick: ["x...x...x...x...", "x..x..x.x..x..x.", "x.....x.x......."],
    back: ["....x.......x...", "....x.......x.xx"],
    hat: ["..x...x...x...x.", "x.x.x.x.x.x.x.x."],
    bass: ["r.o.r.o.r.o.r.o.", "r..r..r.o..o..f.", "rrr.rrr.ooo.fff."],
    comp: ["................"],
    arp: ["xxxxxxxxxxxxxxxx", "x.x.x.x.x.x.x.x.", "x.xxx.xxx.xxx.xx"],
  },
  bossa: {
    kick: ["x......xx......x", "x.......x......."],
    back: ["x..x..x...x..x..", "x..x..x....x..x.", "..x..x..x..x..x."],
    hat: ["x.x.x.x.x.x.x.x.", "x.oox.oox.oox.oo"],
    bass: ["r.....ff......rr", "r.....f.f.....r.", "r...f...r...f..."],
    comp: ["x..x..x...x..x..", "x...x..x..x.x...", "..x..x..x...x..x"],
  },
  trap: {
    kick: ["................"],
    back: ["........x.......", "........x.....o."],
    hat: ["x.x.x.x.x.x.x.x.", "x.x.xxx.x.x.x.xx", "x.xxx.x.x.xxx.x."],
    bass: ["r.....r...r.....", "r..r......r...f.", "r.........r..r..", "r......r..o....."],
    comp: ["x..............."],
  },
};

/** Rhythms of the tune, by how busy it is. */
const TUNES = {
  slow: ["x.......x.......", "x.....x.........", "....x.......x...", "x...........x..."],
  even: ["x...x...x.x.....", "x.....x.x...x...", "..x...x...x.x...", "x...x.x.....x..."],
  busy: ["x..x..x.x.x.....", "x.x...x..x..x...", "..x.x.x...x.x.x.", "x..x..x...x..x.."],
};
/** Where the tune goes, in steps of the scale over the root of the chord. */
const CONTOURS = [
  [4, 2, 0, 1, 2, 4],
  [0, 2, 4, 7, 4, 2],
  [7, 6, 4, 2, 4, 0],
  [2, 4, 2, 0, -1, 0],
  [4, 5, 4, 2, 0, 2],
  [0, 4, 2, 5, 4, 2],
  [2, 0, 4, 2, 7, 4],
  [7, 4, 5, 2, 4, 0],
];

/**
 * Who can play what in each style, and how it can end. The seed forms a band with one of each, so
 * that two pieces of the same style do not sound like the same recording. The first ones are the
 * most typical. `arp` and `pad` can be nobody.
 */
const BANDS = {
  drive: {
    lead: ["pulse", "brass", "bell", "organ", "strings"],
    arp: ["pluck", "spiccato", "marimba", "pulse", ""],
    pad: ["chord", "strings", "organ"],
    bass: ["bass", "sub", "slap"],
    back: ["clap", "snap", "crunch"],
    hat: ["hat", "shaker"],
    ends: ["stop", "echo", "cadence", "fade", "chord"],
  },
  bright: {
    lead: ["pulse", "marimba", "whistle", "nylon", "organ", "bell"],
    arp: ["pluck", "marimba", "nylon", ""],
    comp: ["pluck", "keys", "nylon", "organ", "piano"],
    bass: ["bass", "round", "slap"],
    back: ["clap", "snap", "rim"],
    hat: ["hat", "shaker"],
    ends: ["stop", "alone", "cadence", "echo", "chord"],
  },
  calm: {
    lead: ["pluck", "keys", "piano", "whistle", "bell"],
    arp: ["pluck", "marimba", "nylon", ""],
    pad: ["chord", "strings", "organ"],
    bass: ["bass", "round"],
    back: ["clap", "rim", "snap"],
    hat: ["hat", "shaker"],
    ends: ["swell", "alone", "fade", "cadence"],
  },
  lofi: {
    lead: ["keys", "whistle", "nylon", "marimba", "bell"],
    comp: ["keys", "nylon", "piano"],
    bass: ["round"],
    back: ["snap", "rim"],
    hat: ["hat", "shaker"],
    ends: ["fade", "echo", "alone", "cadence"],
  },
  piano: {
    lead: ["piano"],
    arp: ["piano", ""],
    comp: ["piano"],
    bass: ["piano"],
    back: ["snap", "rim"],
    hat: ["hat"],
    ends: ["alone", "cadence", "chord"],
  },
  cinematic: {
    lead: ["strings", "brass", "piano"],
    arp: ["spiccato", "piano", "marimba"],
    pad: ["strings"],
    bass: ["bass", "sub"],
    back: ["taiko"],
    hat: ["hat"],
    ends: ["swell", "stop", "cadence", "chord"],
  },
  funk: {
    lead: ["pulse", "brass", "organ", "whistle"],
    comp: ["clav", "organ", "brass"],
    bass: ["slap", "slap", "bass"],
    back: ["snap", "clap"],
    hat: ["hat", "shaker"],
    ends: ["stop", "echo", "cadence", "fade"],
  },
  ambient: {
    lead: ["bell", "piano", "whistle", "marimba", "keys"],
    pad: ["strings", "chord", "organ"],
    bass: ["round"],
    back: ["rim"],
    hat: ["hat", "shaker"],
    ends: ["swell", "fade", "alone"],
  },
  chiptune: {
    lead: ["pulse", "triangle"],
    arp: ["pulse"],
    bass: ["triangle", "pulse"],
    back: ["crunch"],
    hat: ["hat"],
    ends: ["stop", "alone", "cadence"],
  },
  bossa: {
    lead: ["nylon", "whistle", "marimba", "keys"],
    comp: ["nylon", "nylon", "keys"],
    bass: ["round"],
    back: ["rim"],
    hat: ["shaker", "hat"],
    ends: ["stop", "alone", "cadence", "fade"],
  },
  trap: {
    lead: ["bell", "marimba", "nylon", "piano", "whistle"],
    pad: ["chord", "strings"],
    bass: ["sub"],
    back: ["clap", "snap"],
    hat: ["hat"],
    ends: ["echo", "stop", "fade", "alone"],
  },
};
/** On which sixteenths the notes of the chord are played. */
const RUNS = [
  "xxxxxxxxxxxxxxxx",
  "x.x.x.x.x.x.x.x.",
  "x..x..x...x..x..",
  "x.xx.xx.x.xx.xx.",
  "..x.x.x...x.x.x.",
];
/**
 * Who waits in the first bars, two and then two more. Everybody at once is only one of the ways to
 * start.
 */
const ENTRANCES = [
  [[], []],
  [["comp", "arp", "lead"], ["lead"]],
  [["drums", "bass"], []],
  [["drums"], ["lead"]],
  [["bass", "pad", "arp"], []],
];
/** Who is silent in a bar halfway, before coming back. */
const BREAKS = [[], [], ["drums"], ["drums", "bass"], ["comp", "arp", "lead"]];

/** The name of a chord, from its triad and its scale. */
const named = (pc, scale, degree) => {
  const at = i => scale[(degree + i) % 7] + (degree + i >= 7 ? 12 : 0) - scale[degree];
  return KEYS[(pc + scale[degree]) % 12] + (at(4) === 6 ? "dim" : at(2) === 3 ? "m" : "");
};

/** One of a list, by a number from 0 to 1. */
const one = (list, k) => list[Math.min(list.length - 1, Math.floor(k * list.length))];

/**
 * The beats per minute of a project whose script does not say them. Each beat lasts a whole number
 * of frames: then a scene that did not change is the same, frame by frame, wherever it goes, and
 * does not have to be drawn again.
 * @param {string} style
 * @param {number} seed
 * @param {number} [fps]
 */
export function tempo(style, seed, fps = 30) {
  const [slow, fast] = (STYLES[style] ?? STYLES.drive).tempo;
  const all = [];
  for (let n = Math.ceil((60 * fps) / fast); (60 * fps) / n >= slow; n++) all.push((60 * fps) / n);
  return one(all, random(Math.imul(Math.trunc(seed) + 5, 1597334677))());
}

/**
 * What the seed and the script decide about the piece, before a note is played: key, harmony,
 * rhythms, and how much happens on each beat.
 * @param {any} timeline
 * @param {{style?: string, seed?: number, energy?: number, mode?: string, ending?: string}} [options] `music` of video.json
 */
export function compose(timeline, {style = "drive", seed = 0, energy, mode, ending} = {}) {
  const {seconds, beat, scenes = []} = timeline;
  const made = STYLES[style] ?? STYLES.drive;
  // The style counts too: the same project in another one is another tune, not a cover.
  const kind = [...style].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0), 7);
  const next = random(Math.imul(Math.trunc(seed) + 11, 2654435761) ^ kind);
  // One number for each decision, always in the same order.
  const pick = list => list[Math.floor(next() * list.length)];
  mode ??= made.mode;
  const scale = SCALES[mode];
  const pc = Math.floor(next() * 12);
  const degrees = pick(PROGRESSIONS[mode]);
  const groove = Object.fromEntries(
    Object.entries(GROOVES[style] ?? GROOVES.drive).map(([k, v]) => [k, pick(v)]),
  );
  const pace = TUNES[made.tune];
  const tune = {
    rhythms: [pick(pace), pick(pace)],
    contours: [pick(CONTOURS), pick(CONTOURS)],
    // Which bar of each four has the second idea, and whether one of them rests.
    second: pick([1, 3]),
    rest: pick([2, -1, -1]),
  };
  const arp = pick(ARPS);
  // The band, and how the piece starts and ends.
  const {ends, ...parts} = BANDS[style] ?? BANDS.drive;
  const players = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, pick(v)]));
  const size = 0.84 + 0.36 * next();
  const run = pick(RUNS);
  // Where nobody strikes chords, the one that holds them never leaves; and where the bass is what
  // there is to hear, it does not either.
  const stays = [!players.comp && "pad", ["funk", "chiptune"].includes(style) && "bass"];
  const entrance = pick(ENTRANCES).map(part => part.filter(who => !stays.includes(who)));
  const rests = pick(BREAKS).filter(who => !stays.includes(who));
  const chosen = pick(ends);
  const lively = energy ?? made.energy;

  const beats = Math.max(1, Math.round(seconds / beat));
  // The end is kept free for what closes the piece. What closes nothing goes on until the last beat.
  const closes = beats < 8 && !ending ? "chord" : (ending ?? chosen);
  const room = {fade: 0, loop: 0, stop: 2}[closes] ?? 4;
  const last = Math.max(0, beats - (beats >= 12 || !room ? room : beats >= 4 ? 2 : 1));
  // What the scenes said they are, in beats.
  const said = scenes
    .filter(s => s.moment)
    .map(s => ({
      kind: s.moment,
      from: Math.round(s.a / beat),
      to: Math.min(last, Math.round(s.b / beat)),
    }))
    .filter(m => m.from < last);
  const reveals = said.filter(m => m.kind === "reveal").map(m => m.from);
  // Between 0 and 1, for each beat. After a reveal the music stays open.
  const level = Array.from({length: last}, (_, i) => {
    const opened = reveals.some(r => r <= i);
    // Without moments, a long piece takes one bar to open.
    const start = beats >= 24 && i < 4 && !said.length ? 0.6 : 1;
    return opened ? Math.min(1, Math.max(lively + 0.3, 0.7)) : lively * start;
  });
  /** How close the music is to opening up, from 0 to 1, on each beat. */
  const tension = new Array(last).fill(0);
  for (const m of said) {
    for (let i = m.from; i < m.to; i++) {
      if (m.kind === "quiet") level[i] = Math.min(level[i], lively) * 0.3;
      if (m.kind === "build") {
        tension[i] = (i - m.from + 1) / (m.to - m.from);
        level[i] = Math.min(level[i], lively) * (0.5 + 0.6 * tension[i]);
      }
    }
  }
  // A reveal without a build before it gets one of up to a bar, when there is room.
  for (const r of reveals) {
    const long = Math.min(4, r);
    if (long < 2 || tension[r - 1]) continue;
    for (let i = r - long; i < r; i++) tension[i] = (i - r + long + 1) / long;
  }
  // Bars of four beats. They start again at a reveal, so that it falls on a first beat.
  const bars = [];
  for (const [k, from] of [0, ...reveals.filter(r => r > 0)].entries()) {
    const to = reveals.filter(r => r > 0)[k] ?? last;
    for (let i = from, n = 0; i < to; i += 4, n++) {
      bars.push({from: i, beats: Math.min(4, to - i), n, opens: k > 0 && n === 0 && i === from});
    }
  }
  if (reveals.includes(0) && bars[0]) bars[0].opens = true;
  // Who is silent in each bar. A short piece has no time for it, and a climax has everybody.
  const before = bars.findIndex(b => b.opens);
  const calmly = before < 0 ? bars.length : before;
  const halfway = Math.floor(calmly / 2 / 2) * 2 + 1;
  bars.forEach((b, i) => {
    const part = calmly >= 8 ? i >> 1 : i;
    b.silent =
      calmly < 5 || i >= calmly
        ? []
        : part < 2
          ? entrance[part]
          : i === halfway && calmly >= 7
            ? rests
            : [];
  });
  return {
    style,
    seed,
    bpm: Math.round(600 / beat) / 10,
    key: `${KEYS[pc]} ${mode}`,
    mode,
    pc,
    scale,
    degrees,
    chords: degrees.map(d => named(pc, scale, d)),
    groove,
    tune,
    arp,
    run,
    players,
    size,
    ending: closes,
    lively,
    beats,
    last,
    level,
    tension,
    reveals,
    bars,
  };
}

/**
 * A piece in words and numbers, for somebody who cannot hear it.
 * @param {any} timeline
 * @param {any} [options] `music` of video.json
 */
export function describe(timeline, options = {}) {
  if (options.style === "none" || options.file) return null;
  const piece = compose(timeline, options);
  const at = b => Math.round(b * timeline.beat * 100) / 100;
  return {
    style: piece.style,
    seed: piece.seed,
    bpm: piece.bpm,
    key: piece.key,
    chords: piece.chords,
    energy: piece.lively,
    instruments: [...new Set(Object.values(piece.players).filter(Boolean))],
    opensUpAt: piece.reveals.map(at),
    ending: piece.ending,
    endsAt: at(piece.last),
    // How much happens in each scene, from 0 to 1.
    intensity: (timeline.scenes ?? []).map(s => {
      const part = piece.level.slice(
        Math.round(s.a / timeline.beat),
        Math.max(Math.round(s.a / timeline.beat) + 1, Math.round(s.b / timeline.beat)),
      );
      return part.length
        ? Math.round((part.reduce((a, b) => a + b, 0) / part.length) * 100) / 100
        : 0;
    }),
  };
}

/**
 * The soundtrack of a timeline.
 * @param {any} timeline `seconds`, `beat` and `events`, and of the scenes only their `moment`
 * @param {{style?: string, seed?: number, effects?: boolean, energy?: number, mode?: string, ending?: string, samples?: Record<string, Float32Array[]>}} [options] `samples` has the decoded files that the events name
 * @returns {Float32Array<ArrayBuffer>[]} Left and right
 */
export function synthesize(
  timeline,
  {style = "drive", seed = 0, effects = false, energy, mode, ending, samples = {}} = {},
) {
  const {seconds, beat, events, scenes = []} = timeline;
  const size = Math.ceil((seconds + 6) * RATE);
  // Three buses, left and right. Only `music` goes down when the kick hits.
  const fx = [new Float32Array(size), new Float32Array(size)];
  const drums = [new Float32Array(size), new Float32Array(size)];
  const music = [new Float32Array(size), new Float32Array(size)];
  const duck = new Float32Array(size).fill(1);
  const next = random(seed * 7919 + 7);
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
  const play = band(next);
  const {noise, pluck, key} = play;
  const piece = compose(timeline, {style, seed, energy, mode, ending});
  const {pc, scale, degrees, groove, tune, arp, players} = piece;
  /** A step of the scale as a MIDI note, from the octave that starts at `base`. */
  const step = (n, base) => base + pc + scale[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7);
  /** Moves a note by octaves until it is at `low` or in the octave over it. */
  const fold = (note, low) => low + ((((note - low) % 12) + 12) % 12);
  const chordOf = degree => {
    const rich = ["lofi", "bossa", "funk"].includes(style) ? [0, 2, 4, 6] : [0, 2, 4];
    return {
      root: fold(step(degree, 36), style === "trap" ? 31 : 34),
      // Close to the middle of the keyboard, whatever the chord: the hand hardly moves.
      triad: rich.map(i => fold(step(degree + i, 48), 55)).sort((a, b) => a - b),
    };
  };
  /**
   * A note of any instrument. `like` is the one that the style was balanced with: the others come
   * out as loud as it.
   */
  const heard = new Map();
  const voice = (name, note, d, like) => {
    const make = who => {
      const by = {
        pulse: n => play.pulse(n, Math.min(d, beat * 0.7), style === "chiptune" ? 0.5 : 0.3),
        triangle: n => play.triangle(n, Math.min(d, beat * 0.7)),
        strings: n => play.strings([n, n + 12], Math.max(d, beat * 1.2), 0.08),
        spiccato: n => play.spiccato(n),
        clav: n => play.clav(n),
      }[who];
      return by ?? (n => play[who](n, d));
    };
    if (!like || like === name) return make(name)(note);
    const id = `${name} ${like} ${d}`;
    if (!heard.has(id)) {
      const power = who => {
        const y = make(who)(note).subarray(0, 0.3 * RATE);
        return Math.sqrt(y.reduce((n, v) => n + v * v, 0) / y.length);
      };
      heard.set(id, Math.min(3, Math.max(0.3, power(like) / (power(name) || 1))));
    }
    const k = heard.get(id);
    return make(name)(note).map(y => y * k);
  };
  /** The drums of this piece: the ones of the style, of another size. */
  const drum = Object.fromEntries(
    ["kick", "zap", "clap", "snap", "rim", "crunch"].map(k => [
      k,
      play.sized(play[k], k === "kick" || k === "zap" ? piece.size : 0.7 + 0.35 * piece.size),
    ]),
  );
  const home = chordOf(0);
  const swing = {lofi: 0.1, bossa: 0.02, funk: 0.05}[style] ?? 0;
  const r2 = d => Math.round(d * 100) / 100;

  if (style !== "none") {
    const {last} = piece;
    const end = last * beat;
    const quarter = beat / 4;
    const high = {cinematic: 62, lofi: 67, piano: 70, bossa: 64, trap: 72}[style] ?? 69;
    // How the style's own voice sings: which one it is, for how long, and how loud.
    const [singer, breath, loudly] = {
      lofi: ["keys", 1.4, 0.2],
      piano: ["piano", 2.2, 0.25],
      bossa: ["nylon", 1.2, 0.34],
      calm: ["pluck", 1.2, 0.2],
      ambient: ["bell", 3, 0.15],
      cinematic: ["strings", beat * 1.6, 0.2],
      funk: ["pulse", 0.22, 0.17],
      chiptune: ["pulse", beat * 0.6, 0.2],
      trap: ["bell", 1.4, 0.2],
    }[style] ?? ["pulse", beat * 0.7, 0.12];
    // What is blown or bowed does not ring as long as what is struck.
    const held = ["whistle", "organ", "brass", "strings"].includes(players.lead);
    const sing = (note, d = held ? Math.min(breath, beat * 1.4) : breath) =>
      voice(players.lead, note, r2(d), singer);
    /** Several notes at once, as a hand plays them: not exactly together. */
    const strum = (at, notes, gain, sound, spread = 0.012) =>
      notes.forEach((n, i) =>
        put(
          at + i * spread,
          sound(n),
          gain * (1 - i * 0.06),
          (i / Math.max(1, notes.length - 1) - 0.5) * 0.5,
          music,
        ),
      );
    for (const bar of piece.bars) {
      const {root, triad} = chordOf(degrees[bar.n % degrees.length]);
      const notes = [...triad.slice(0, 3), triad[0] + 12];
      const start = bar.from * beat;
      const long = Math.min(bar.beats * beat, end - start);
      const steps = bar.beats * 4;
      const now = piece.level[bar.from] ?? 0;
      if (bar.opens) {
        put(start, play.crash, 0.2, 0.1);
        put(start, play.taiko, 0.4);
      }
      // The harmony that lies under everything.
      const quiet = new Set(bar.silent);
      // Without drums the rest comes closer, so that a start is quiet and never weak.
      const near = quiet.has("bass")
        ? 2.3
        : quiet.has("drums")
          ? 1.7
          : quiet.has("comp")
            ? 1.25
            : 1;
      const gain = {
        drive: 0.17,
        calm: 0.24,
        ambient: 0.34,
        cinematic: 0.24 + 0.16 * now,
        trap: 0.13,
      }[style];
      // A start without a bass still needs something that holds.
      if (quiet.has("bass") && ["drive", "bright"].includes(style)) {
        put(
          start,
          play.chord(triad, long, k => 1000 + 900 * k),
          0.24,
          0,
          music,
        );
      } else if (
        players.pad &&
        gain &&
        !quiet.has("pad") &&
        (style !== "drive" || groove.comp[3] === ".")
      ) {
        const wide = ["ambient", "cinematic"].includes(style) ? [root + 12, ...triad] : triad;
        if (players.pad === "strings") {
          const swell = {ambient: 1.2, cinematic: 0.35}[style] ?? 0.25;
          put(start, play.strings(wide, long, swell), gain, 0, music);
        } else if (players.pad === "organ") {
          for (const n of triad) put(start, play.organ(n, r2(long)), gain * 0.3, 0, music);
        } else {
          const bright = style === "trap" ? k => 700 + 500 * k : k => 900 + (600 + 1100 * now) * k;
          put(start, play.chord(wide, long, bright), gain, 0, music);
        }
      }
      // The tune of this bar: two ideas that take turns, and a silence to breathe.
      const four = bar.n % 4;
      const idea = four === tune.second ? 1 : 0;
      const sings =
        four !== tune.rest &&
        !quiet.has("lead") &&
        (now >= {ambient: 0.05, piano: 0.05, lofi: 0.1, calm: 0.1}[style] ||
          (now >= 0.35 && (bar.n >= 2 || piece.bars.length < 5 || piece.reveals.length > 0)));
      let sung = 0;
      for (let q = 0; q < steps; q++) {
        const at = start + q * quarter + (q % 2 ? swing * beat : 0);
        if (at >= end - 1e-6) break;
        const b = bar.from + (q >> 2);
        const now = piece.level[b] ?? 0;
        const tense = piece.tension[b] ?? 0;
        const first = q % 4 === 0;
        const soft = c => (c === "o" ? 0.4 : 1);

        // Drums. While the music holds its breath the kick steps aside for a roll.
        const drummer = quiet.has("drums") ? 0 : now - ({piano: 0.45, ambient: 0.55}[style] ?? 0);
        const kick = groove.kick[q % 16];
        if (kick !== "." && drummer >= 0.15 && tense < 0.5) {
          const deep = {cinematic: play.taiko, chiptune: drum.zap}[style] ?? drum.kick;
          const gain =
            {calm: 0.5, lofi: 0.45 + 0.4 * now, piano: 0.5, bossa: 0.42, funk: 0.85, ambient: 0.4}[
              style
            ] ?? 0.92;
          put(at, deep, gain * soft(kick));
          // The music makes room for each kick and comes back.
          const depth = {drive: 0.65, bright: 0.5, calm: 0.3, chiptune: 0.15}[style] ?? 0;
          const from = Math.round(at * RATE);
          const length = depth ? Math.round(0.3 * RATE) : 0;
          for (let i = 0; i < length && from + i < size; i++) {
            duck[from + i] = Math.min(duck[from + i], 1 - depth + depth * (i / length) ** 0.7);
          }
        }
        const back = groove.back[q % 16];
        if (
          back !== "." &&
          drummer >= (["lofi", "bossa"].includes(style) ? 0.2 : 0.38) &&
          tense < 0.75
        ) {
          const hit = drum[players.back] ?? play[players.back];
          const gain = {calm: 0.3, lofi: 0.45, piano: 0.4, bossa: 0.32, funk: 0.75}[style] ?? 0.55;
          put(at, hit, gain * soft(back), style === "bossa" ? 0.3 : 0);
        }
        const hat = groove.hat[q % 16];
        if (hat !== "." && drummer >= 0.12) {
          const tip = play[players.hat];
          const gain = {bossa: 0.28, lofi: 0.1, calm: 0.1, piano: 0.08, trap: 0.16}[style] ?? 0.19;
          put(
            at,
            tip,
            gain * soft(hat) * (0.6 + 0.6 * now) * (first ? 1 : 0.8),
            q % 4 === 2 ? 0.25 : -0.2,
          );
          // The rolls that make trap what it is.
          if (style === "trap" && now >= 0.4 && q % 16 === 14 && bar.n % 2) {
            for (let i = 1; i < 6; i++) put(at + (i * quarter) / 3, tip, 0.09 + 0.015 * i, 0.2);
          }
        }
        if (now >= 0.75 && drummer >= 0.3 && q % 4 === 2 && !tense) {
          if (!["bossa", "lofi", "cinematic", "piano"].includes(style))
            put(at, play.open, 0.18, -0.2);
        }
        if (tense) {
          // The roll: eighths, then sixteenths, louder and louder.
          if (tense > 0.6 || q % 2 === 0) {
            const quiet = ["piano", "ambient", "calm", "bossa"].includes(style);
            const roll =
              style === "cinematic" ? play.taiko : style === "chiptune" ? drum.crunch : drum.snap;
            put(at, roll, (quiet ? 0.12 : 0.3) * (0.25 + 0.75 * (tense + (q % 4) / 16)));
          }
        }

        // Bass.
        const low = groove.bass[q % 16];
        if (
          low !== "." &&
          !quiet.has("bass") &&
          (style !== "ambient" || q === 0) &&
          (now >= 0.2 || low === "r")
        ) {
          const rest = groove.bass.slice((q % 16) + 1).search(/[^.]/);
          const held = Math.min((rest < 0 ? 16 - (q % 16) : rest + 1) * quarter, end - at);
          const note = root + {r: 0, f: 7, o: 12}[low];
          const d = r2(Math.max(0.12, held * 0.95));
          // What the style is balanced with, how long it may be held, and how loud.
          const [usual, most, gain] = {
            lofi: ["round", 9, 0.42],
            piano: ["piano", 9, 0.32],
            bossa: ["round", 9, 0.5],
            calm: ["bass", 9, 0.24],
            ambient: ["round", 4, 0.3],
            cinematic: ["bass", 9, 0.2 + 0.12 * now],
            funk: ["slap", 0.4, 0.5],
            chiptune: ["triangle", 9, 0.4],
            trap: ["sub", 1.2, 0.62],
          }[style] ?? ["bass", beat * 0.45, 0.33];
          const time = style === "piano" ? 3 : style === "ambient" ? long : d;
          const pitch = style === "chiptune" ? note + 12 : note;
          put(
            at,
            voice(players.bass, pitch, r2(Math.min(time, most)), usual),
            gain * (tense >= 0.5 ? 0.6 : 1),
            0,
            music,
          );
        }

        // Chords that are struck.
        if (groove.comp[q % 16] === "x" && !quiet.has("comp")) {
          const hold = r2(Math.min(beat * 3.8, end - at));
          const [usual, gain, d, spread] =
            {
              lofi: ["keys", 0.18, r2(beat * 1.8), 0.012],
              piano: ["piano", 0.16, hold, 0.012],
              bossa: ["nylon", 0.24, 0.7, 0.006],
              funk: ["clav", 0.13, 0.16, 0.002],
              bright: ["pluck", 0.11, 0.5, 0.004],
            }[style] ?? [];
          if (usual && (style !== "funk" || now >= 0.3)) {
            strum(at, triad, gain * near, n => voice(players.comp, n, d, usual), spread);
          } else if (style === "drive" && groove.comp[3] === "x") {
            put(
              at,
              play.chord(triad, r2(beat * 0.6), k => 2600 - 1600 * k),
              0.2,
              0,
              music,
            );
          }
        }

        // Notes of the chord, one after the other.
        const turn = notes[arp[(q + 4 * (bar.n % 2)) % 8]];
        const runs = players.arp && !quiet.has("arp");
        if (runs && ["drive", "bright"].includes(style)) {
          if (piece.run[q % 16] === "x" && (now >= 0.25 || q % 2 === 0)) {
            put(
              at,
              voice(players.arp, turn + 12, 0.3, "pluck"),
              0.11 * near,
              q % 2 ? -0.5 : 0.5,
              music,
            );
          }
        } else if (runs && style === "calm" && q % 2 === 0) {
          put(at, voice(players.arp, turn + 12, 0.8, "pluck"), 0.13, q % 4 ? -0.5 : 0.5, music);
        } else if (runs && style === "piano" && q % 2 === 0 && (now >= 0.2 || first)) {
          put(at, play.piano(turn, 1.6), 0.09 + 0.05 * now, -0.3, music);
          if (now >= 0.55 && q % 4) put(at + quarter, play.piano(turn + 12, 1.2), 0.07, 0.1, music);
        } else if (runs && groove.arp?.[q % 16] === "x" && now >= 0.2) {
          if (style === "chiptune") {
            const duty = [0.125, 0.25, 0.5][arp[1] % 3];
            put(at, play.pulse(turn + 12, 0.14, duty), 0.13, q % 2 ? -0.4 : 0.4, music);
          } else {
            const note = voice(players.arp, turn, 0.5, "spiccato");
            put(at, note, (0.16 + 0.14 * now) * near, q % 2 ? -0.4 : 0.4, music);
          }
        }
        if (runs && now >= 0.8 && ["drive", "bright", "calm"].includes(style) && q % 2 === 0) {
          put(at, pluck(turn + 24, 0.25), 0.07, q % 4 ? -0.6 : 0.6, music);
        }

        // The tune.
        if (sings && tense < 0.5 && tune.rhythms[idea][q % 16] === "x") {
          const contour = tune.contours[idea];
          const degree = degrees[bar.n % degrees.length] + contour[sung++ % contour.length];
          const note = fold(step(degree, 60), high) + (style === "chiptune" ? 12 : 0);
          const gain = style === "cinematic" ? 0.14 + 0.14 * now : loudly;
          put(at, sing(note), gain * near, 0.15, music);
        }
      }
    }
    // Air that rises into each reveal, for as long as the music holds its breath.
    for (const r of piece.reveals) {
      let from = r;
      while (from > 0 && piece.tension[from - 1]) from--;
      if (from < r) {
        const d = Math.min(8, (r - from) * beat);
        const quiet = ["piano", "ambient", "calm", "lofi", "bossa"].includes(style);
        put(r * beat - d, play.rise(d), quiet ? 0.12 : 0.26, 0, drums);
      }
    }
    // Under a reveal, the music waits a step further back. Without moments nothing changes.
    if (scenes.some(s => s.moment)) {
      const loud = i => {
        const opened = piece.reveals.some(r => r <= i);
        const waits = piece.reveals.length && !opened;
        return (waits ? 0.62 : 1) * (1 - 0.35 * (piece.tension[i] ?? 0) * (waits ? 1 : 0));
      };
      const curve = Array.from({length: last + 1}, (_, i) => loud(Math.min(i, last - 1)));
      for (const bus of [drums, music]) {
        for (const ch of bus) {
          for (let i = 0; i < ch.length; i++) {
            const x = i / RATE / beat;
            const b = Math.min(last, Math.floor(x));
            // It goes down along the beat, and comes back at once: that is the reveal.
            const to = curve[Math.min(last, b + 1)];
            ch[i] *= to < curve[b] ? curve[b] + (to - curve[b]) * Math.min(1, x - b) : curve[b];
          }
        }
      }
    }
    // How it ends, on what is left of the video.
    const at = end;
    const ring = Math.max(0.4, seconds - at);
    const {root, triad} = home;
    const notes = [...triad.slice(0, 3), triad[0] + 12];
    const soft = ["lofi", "piano", "bossa"].includes(style);
    const wide = ["ambient", "cinematic"].includes(style);
    const fall = x => (y, i) => y * Math.exp((-i / RATE) * x);
    /** A chord of the band, struck and left to ring. */
    const strike = (when, {root, triad}, d, gain = 1, hit = true) => {
      if (soft) {
        const who = players.comp;
        const time = r2(Math.min(5, d + 0.5));
        const usual = {lofi: "keys", piano: "piano", bossa: "nylon"}[style];
        const loud = (style === "bossa" ? 0.36 : 0.28) * gain;
        strum(when, [root, root + 12, ...triad], loud, n => voice(who, n, time, usual));
      } else if (wide) {
        const all = [root, root + 12, ...triad, triad[0] + 12];
        put(when, play.strings(all, d, 0.12), 0.4 * gain, 0, music);
        if (hit && style === "cinematic") put(when, play.taiko, 0.9 * gain);
      } else {
        const full = [...triad.slice(0, 3), triad[0] + 12];
        const body =
          players.pad === "strings" && d > 0.6
            ? play.strings(full, d, 0.03)
            : play.chord(full, d, k => 3200 - 2600 * k);
        put(when, body.map(fall(0.6)), 0.26 * gain, 0, music);
        const low = style === "trap" ? play.sub : play.bass;
        put(when, low(root, r2(Math.min(3, d))).map(fall(1.2)), 0.36 * gain, 0, music);
        if (hit && piece.lively >= 0.15) {
          put(when, drum.kick, (style === "calm" ? 0.4 : 0.8) * gain);
        }
      }
    };
    const how = piece.ending;
    if (how === "chord") {
      strike(at, home, ring);
      // Its notes, one by one, in the order that this piece plays them.
      arp.slice(0, 4).forEach((n, i) => {
        const x = ((i + 1) * beat) / 2;
        if (x < ring - 0.2) {
          put(at + x, sing(notes[n] + 12, 1.4), loudly * (0.8 - i * 0.1), (-1) ** i * 0.3, music);
        }
      });
    } else if (how === "stop") {
      strike(at, home, r2(Math.min(ring, beat * 0.45)), 1.15);
      if (!soft && !wide) put(at, drum[players.back] ?? play[players.back], 0.5);
    } else if (how === "cadence") {
      // From the fourth or the fifth step, home.
      const half = Math.min(ring / 2, beat * (piece.beats >= 12 ? 1.5 : 1));
      strike(at, chordOf(degrees.at(-1) === 4 ? 3 : 4), r2(half), 0.8, false);
      strike(at + half, home, ring - half);
    } else if (how === "alone") {
      // The first idea of the tune, slower and without anybody else, down to its home.
      const steps = [...tune.contours[0].slice(0, 3), 0];
      const gap = Math.min(ring / 4.6, beat * 0.8);
      steps.forEach((n, i) => {
        const time = at + gap * i * (1 + i * 0.06);
        const note = fold(step(n, 60), high) + (style === "chiptune" ? 12 : 0);
        put(time, sing(note, i === 3 ? 2.4 : breath), loudly * 1.5, 0, music);
        if (i === 3) put(time, voice(players.bass, root + 12, 1.5), 0.2, 0, music);
      });
    } else if (how === "echo") {
      strike(at, home, r2(beat * 0.6));
      for (let i = 1; at + i * beat * 0.75 < seconds; i++) {
        const gain = 0.5 * 0.55 ** (i - 1);
        const far = lowpass(
          play.chord(notes, r2(beat * 0.4), k => 2200 - 1500 * k),
          2600 * 0.7 ** i,
        );
        put(at + i * beat * 0.75, far, 0.26 * gain, (-1) ** i * 0.6, music);
      }
    } else if (how === "swell") {
      const air = players.pad === "chord" ? null : [root + 12, ...notes];
      const body = air ? play.strings(air, ring, ring * 0.4) : play.chord(notes, ring, 1500);
      const wave = y => (_, i) =>
        y[i] * Math.sin(Math.PI * Math.min(1, (i / y.length) * 0.96 + 0.04)) ** 0.8;
      put(at, body.map(wave(body)), 0.4, 0, music);
      put(at, play.round(root, r2(Math.min(4, ring))), 0.3, 0, music);
    }
    if (style === "lofi") {
      // The dust of an old record, and its lack of treble.
      const dust = make(seconds, () => noise() * 0.006 + (next() < 0.00012 ? noise() * 0.35 : 0));
      put(0, lowpass(dust, 5000), 0.5, 0, music);
      for (const ch of music) ch.set(lowpass(ch, 4200));
    }
  }

  // Effects, in the key of the last chord.
  const effect = kit({make, noise, lowpass, pluck, key, notes: home.triad.slice(0, 3)});
  // What the script asked for, on its second.
  for (const {at, type, name, file, volume} of events) {
    if (type === "sound") {
      if (name) put(at, effect(name), volume, 0, fx);
      else {
        samples[file]?.forEach((ch, c) => {
          const start = Math.round(at * RATE);
          for (let i = 0; i < ch.length && start + i < size; i++) {
            fx[c][start + i] += ch[i] * volume;
          }
        });
      }
    } else if (type === "cut") {
      if (name && name !== "none")
        put(at - (name === "whoosh" ? 0.3 : 0), effect(name), 0.35, 0, fx);
    } else if (effects) {
      if (type === "key") put(at, key, 0.35 + 0.15 * next(), next() * 0.6 - 0.3, fx);
      else if (type === "tap") put(at, key, 0.5, 0, fx);
      else if (type === "item") put(at, effect("pop"), 0.3, 0, fx);
      else if (type === "turn") put(at - 0.1, effect("swish"), 0.3, 0, fx);
      else if (type === "error" || type === "success") put(at, effect(type), 0.35, 0, fx);
    }
  }

  // The music is levelled by itself, so that no effect makes it go up or down.
  const length = Math.round(seconds * RATE);
  // A loop is heard again from the start: going down would be the hole between both.
  const loops = style !== "none" && piece.ending === "loop";
  const goes = style !== "none" && piece.ending === "fade" ? Math.max(3, beat * 6) : 0.8;
  const fade = Math.min(length, Math.round(goes * RATE));
  const out = [0, 1].map(c =>
    Float32Array.from({length}, (_, i) => drums[c][i] + music[c][i] * duck[i]),
  );
  const peak = list => list.reduce((m, ch) => ch.reduce((n, y) => Math.max(n, Math.abs(y)), m), 0);
  // First some warmth, then the level: the loudest point is always 0.6.
  const drive = 1.8 / (peak(out) || 1);
  for (const ch of out) for (let i = 0; i < length; i++) ch[i] = Math.tanh(ch[i] * drive);
  const level = 0.6 / (peak(out) || 1);
  return out.map((ch, c) =>
    ch.map((y, i) => {
      const left = loops ? Math.min(1, (length - i) / (0.004 * RATE)) : (length - i) / fade;
      return gentle(y * level + fx[c][i] * 0.6) * Math.min(1, left);
    }),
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
