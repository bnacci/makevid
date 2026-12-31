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

/** The name of a chord, from its triad and its scale. */
const named = (pc, scale, degree) => {
  const at = i => scale[(degree + i) % 7] + (degree + i >= 7 ? 12 : 0) - scale[degree];
  return KEYS[(pc + scale[degree]) % 12] + (at(4) === 6 ? "dim" : at(2) === 3 ? "m" : "");
};

/**
 * What the seed and the script decide about the piece, before a note is played: key, harmony,
 * rhythms, and how much happens on each beat.
 * @param {any} timeline
 * @param {{style?: string, seed?: number, energy?: number, mode?: string}} [options] `music` of video.json
 */
export function compose(timeline, {style = "drive", seed = 0, energy, mode} = {}) {
  const {seconds, beat, scenes = []} = timeline;
  const made = STYLES[style] ?? STYLES.drive;
  const next = random(Math.imul(Math.trunc(seed) + 11, 2654435761));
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
  const lively = energy ?? made.energy;

  const beats = Math.max(1, Math.round(seconds / beat));
  // The end is kept free for the last chord.
  const last = Math.max(0, beats - (beats >= 12 ? 4 : beats >= 4 ? 2 : 1));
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
  return {
    style,
    seed,
    bpm: Math.round(60 / beat),
    key: `${KEYS[pc]} ${mode}`,
    mode,
    pc,
    scale,
    degrees,
    chords: degrees.map(d => named(pc, scale, d)),
    groove,
    tune,
    arp,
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
    opensUpAt: piece.reveals.map(at),
    lastChordAt: at(piece.last),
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
 * @param {{style?: string, seed?: number, effects?: boolean, energy?: number, mode?: string, samples?: Record<string, Float32Array[]>}} [options] `samples` has the decoded files that the events name
 * @returns {Float32Array<ArrayBuffer>[]} Left and right
 */
export function synthesize(
  timeline,
  {style = "drive", seed = 0, effects = false, energy, mode, samples = {}} = {},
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
  const piece = compose(timeline, {style, seed, energy, mode});
  const {pc, scale, degrees, groove, tune, arp} = piece;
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
  const home = chordOf(0);
  const swing = {lofi: 0.1, bossa: 0.02, funk: 0.05}[style] ?? 0;
  const r2 = d => Math.round(d * 100) / 100;

  if (style !== "none") {
    const {last} = piece;
    const end = last * beat;
    const quarter = beat / 4;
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
      const pad = {
        drive: () => play.chord(triad, long, k => 1300 + 1700 * k * (0.4 + now)),
        calm: () => play.chord(triad, long, k => 900 + 1500 * k),
        ambient: () => play.strings([root + 12, ...triad], long, 1.2),
        cinematic: () => play.strings([root + 12, ...triad], long, 0.35),
        trap: () => play.chord(triad, long, k => 700 + 500 * k),
      }[style];
      if (pad && (style !== "drive" || groove.comp[3] === ".")) {
        const gain = {calm: 0.24, ambient: 0.34, cinematic: 0.24 + 0.16 * now, trap: 0.13}[style];
        put(start, pad(), gain ?? 0.17, 0, music);
      }
      // The tune of this bar: two ideas that take turns, and a silence to breathe.
      const four = bar.n % 4;
      const idea = four === tune.second ? 1 : 0;
      const sings =
        four !== tune.rest &&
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
        const drummer = now - ({piano: 0.45, ambient: 0.55}[style] ?? 0);
        const kick = groove.kick[q % 16];
        if (kick !== "." && drummer >= 0.15 && tense < 0.5) {
          const deep = {cinematic: play.taiko, chiptune: play.zap}[style] ?? play.kick;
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
          const hit =
            {
              lofi: play.snap,
              piano: play.snap,
              bossa: play.rim,
              cinematic: play.taiko,
              chiptune: play.crunch,
              funk: play.snap,
              trap: play.clap,
            }[style] ?? play.clap;
          const gain = {calm: 0.3, lofi: 0.45, piano: 0.4, bossa: 0.32, funk: 0.75}[style] ?? 0.55;
          put(at, hit, gain * soft(back), style === "bossa" ? 0.3 : 0);
        }
        const hat = groove.hat[q % 16];
        if (hat !== "." && drummer >= 0.12) {
          const tip = style === "bossa" ? play.shaker : play.hat;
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
            const drum =
              style === "cinematic" ? play.taiko : style === "chiptune" ? play.crunch : play.snap;
            put(at, drum, (quiet ? 0.12 : 0.3) * (0.25 + 0.75 * (tense + (q % 4) / 16)));
          }
        }

        // Bass.
        const low = groove.bass[q % 16];
        if (low !== "." && (style !== "ambient" || q === 0) && (now >= 0.2 || low === "r")) {
          const rest = groove.bass.slice((q % 16) + 1).search(/[^.]/);
          const held = Math.min((rest < 0 ? 16 - (q % 16) : rest + 1) * quarter, end - at);
          const note = root + {r: 0, f: 7, o: 12}[low];
          const d = r2(Math.max(0.12, held * 0.95));
          const [sound, gain] = {
            lofi: [() => play.round(note, d), 0.42],
            piano: [() => play.piano(note, 3), 0.32],
            bossa: [() => play.round(note, d), 0.5],
            calm: [() => play.bass(note, d), 0.24],
            ambient: [() => play.round(note, r2(Math.min(4, long))), 0.3],
            cinematic: [() => play.bass(note, d), 0.2 + 0.12 * now],
            funk: [() => play.slap(note, Math.min(d, 0.4)), 0.5],
            chiptune: [() => play.triangle(note + 12, d), 0.4],
            trap: [() => play.sub(note, Math.min(d, 1.2)), 0.62],
          }[style] ?? [() => play.bass(note, Math.min(d, r2(beat * 0.45))), 0.33];
          put(at, sound(), gain * (tense >= 0.5 ? 0.6 : 1), 0, music);
        }

        // Chords that are struck.
        if (groove.comp[q % 16] === "x") {
          const hold = r2(Math.min(beat * 3.8, end - at));
          if (style === "lofi") strum(at, triad, 0.18, n => play.keys(n, r2(beat * 1.8)));
          else if (style === "piano") strum(at, triad, 0.16, n => play.piano(n, hold));
          else if (style === "bossa") strum(at, triad, 0.24, n => play.nylon(n, 0.7), 0.006);
          else if (style === "funk" && now >= 0.3) strum(at, triad, 0.13, n => play.clav(n), 0.002);
          else if (style === "bright") strum(at, triad, 0.11, n => play.pluck(n, 0.5), 0.004);
          else if (style === "drive" && groove.comp[3] === "x") {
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
        if (["drive", "bright"].includes(style) && (now >= 0.25 || q % 2 === 0)) {
          put(at, pluck(turn + 12, 0.3), 0.11, q % 2 ? -0.5 : 0.5, music);
        } else if (style === "calm" && q % 2 === 0) {
          put(at, pluck(turn + 12, 0.8), 0.13, q % 4 ? -0.5 : 0.5, music);
        } else if (style === "piano" && q % 2 === 0 && (now >= 0.2 || first)) {
          put(at, play.piano(turn, 1.6), 0.09 + 0.05 * now, -0.3, music);
          if (now >= 0.55 && q % 4) put(at + quarter, play.piano(turn + 12, 1.2), 0.07, 0.1, music);
        } else if (groove.arp?.[q % 16] === "x" && now >= 0.2) {
          if (style === "chiptune") {
            put(at, play.pulse(turn + 12, 0.14, 0.125), 0.13, q % 2 ? -0.4 : 0.4, music);
          } else put(at, play.spiccato(turn), 0.16 + 0.14 * now, q % 2 ? -0.4 : 0.4, music);
        }
        if (now >= 0.8 && ["drive", "bright", "calm"].includes(style) && q % 2 === 0) {
          put(at, pluck(turn + 24, 0.25), 0.07, q % 4 ? -0.6 : 0.6, music);
        }

        // The tune.
        if (sings && tense < 0.5 && tune.rhythms[idea][q % 16] === "x") {
          const contour = tune.contours[idea];
          const degree = degrees[bar.n % degrees.length] + contour[sung++ % contour.length];
          const high = {cinematic: 62, lofi: 67, piano: 70, bossa: 64, trap: 72}[style] ?? 69;
          const note = fold(step(degree, 60), high);
          const [sound, gain] = {
            lofi: [() => play.keys(note, 1.4), 0.2],
            piano: [() => play.piano(note, 2.2), 0.25],
            bossa: [() => play.nylon(note, 1.2), 0.34],
            calm: [() => pluck(note, 1.2), 0.2],
            ambient: [() => play.bell(note, 3), 0.15],
            cinematic: [
              () => play.strings([note, note + 12], r2(beat * 1.6), 0.08),
              0.14 + 0.14 * now,
            ],
            funk: [() => play.pulse(note, 0.22, 0.4), 0.17],
            chiptune: [() => play.pulse(note + 12, r2(beat * 0.6), 0.5), 0.2],
            trap: [() => play.bell(note), 0.2],
          }[style] ?? [() => play.pulse(note, r2(beat * 0.7), 0.3), 0.12];
          put(at, sound(), gain, 0.15, music);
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
    // It comes home on the last bar, and rings until the video ends.
    const at = end;
    const ring = Math.max(0.4, seconds - at);
    const {root, triad} = home;
    const notes = [...triad.slice(0, 3), triad[0] + 12];
    const tone =
      {
        lofi: play.keys,
        piano: play.piano,
        bossa: play.nylon,
        trap: play.bell,
        ambient: play.bell,
        chiptune: (n, d) => play.pulse(n, Math.min(d, 0.5), 0.5),
      }[style] ?? null;
    if (["lofi", "piano", "bossa"].includes(style)) {
      const d = r2(Math.min(5, ring + 0.5));
      strum(at, [root, root + 12, ...triad], style === "bossa" ? 0.36 : 0.28, n => tone(n, d));
    } else if (["ambient", "cinematic"].includes(style)) {
      put(at, play.strings([root, root + 12, ...notes], ring, 0.15), 0.4, 0, music);
      if (style === "cinematic") put(at, play.taiko, 0.9);
    } else {
      const fall = x => (y, i) => y * Math.exp((-i / RATE) * x);
      put(at, play.chord(notes, ring, k => 3200 - 2600 * k).map(fall(0.6)), 0.26, 0, music);
      const low = style === "trap" ? play.sub : play.bass;
      put(at, low(root, r2(Math.min(3, ring))).map(fall(1.2)), 0.36, 0, music);
      if (piece.lively >= 0.15) put(at, play.kick, style === "calm" ? 0.4 : 0.8);
    }
    [0, 2, 1, 3].forEach((n, i) => {
      const x = ((i + 1) * beat) / 2;
      if (x < ring - 0.2) {
        const note = notes[n] + 12;
        put(
          at + x,
          tone ? tone(note, 2) : pluck(note, 0.9),
          0.15 - i * 0.02,
          (-1) ** i * 0.3,
          music,
        );
      }
    });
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
