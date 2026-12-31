// What is in a song that nobody told us about: its tempo, where its beats and bars fall and where
// it opens up. With it, the cuts of a video fall on a song that was not made for it.

/** Samples a second that are enough to find beats. */
export const LOW = 11025;

/** Samples of each step of the analysis: a hundredth of a second, more or less. */
const HOP = 110;

/** Steps in a second. */
const STEPS = LOW / HOP;

const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);

/**
 * How much starts at each step, and how loud it is.
 * @param {Float32Array} sound One channel, at LOW samples a second
 */
function envelopes(sound) {
  const count = Math.floor(sound.length / HOP);
  const bands = [0, 1, 2].map(() => new Float32Array(count));
  const loud = new Float32Array(count);
  // Two one-pole filters make three bands: a kick and a hat are told apart from a chord.
  let a = 0;
  let b = 0;
  for (let i = 0; i < count; i++) {
    const sum = [0, 0, 0, 0];
    for (let k = 0; k < HOP; k++) {
      const x = sound[i * HOP + k];
      a += 0.08 * (x - a);
      b += 0.55 * (x - b);
      sum[0] += a * a;
      sum[1] += (b - a) ** 2;
      sum[2] += (x - b) ** 2;
      sum[3] += x * x;
    }
    bands.forEach((band, n) => (band[i] = Math.log1p(1e4 * (sum[n] / HOP))));
    loud[i] = Math.sqrt(sum[3] / HOP);
  }
  const rises = bands.map(band => band.map((y, i) => Math.max(0, y - (i > 1 ? band[i - 2] : y))));
  const starts = new Float32Array(count);
  for (let i = 0; i < count; i++) starts[i] = rises[0][i] * 1.4 + rises[1][i] + rises[2][i] * 0.8;
  return {starts, low: rises[0], loud};
}

/** How well a grid of beats falls on what starts: the best phase, in steps, and its score. */
function grid(starts, period) {
  let best = {score: -1, phase: 0};
  const count = Math.floor((starts.length - 2) / period) - 1;
  for (let phase = 0; phase < period; phase++) {
    let sum = 0;
    for (let k = 0; k < count; k++) {
      const x = phase + k * period;
      const i = Math.round(x);
      // A person or a file is not exact to the hundredth.
      sum += Math.max(starts[i], 0.8 * (starts[i - 1] ?? 0), 0.8 * (starts[i + 1] ?? 0));
    }
    const score = sum / Math.max(1, count);
    if (score > best.score) best = {score, phase};
  }
  return best;
}

/**
 * Listens to a song.
 * @param {Float32Array} sound One channel, at LOW samples a second
 * @param {number} [hint] The tempo, when its author said it
 * @returns {{seconds: number, bpm: number, steady: boolean, first: number, rises: {at: number, by: number}[], bars: number[]}}
 *   `steady`: whether it has a beat to cut on. `first`: the second of the first beat of a bar.
 *   `rises`: where it opens up, the clearest first. `bars`: how loud each bar is, 0 to 1
 */
export function analyse(sound, hint) {
  const {starts, low, loud} = envelopes(sound);
  const seconds = sound.length / LOW;
  // The middle of the song, up to a minute and a half: introductions have no beat.
  const long = Math.min(starts.length, Math.round(90 * STEPS));
  const from = Math.round((starts.length - long) / 2);
  const part = starts.subarray(from, from + long);
  const average = mean([...part]) || 1e-9;
  // How alike the song is to itself some steps later. A beat repeats after one, two, four and eight.
  const flat = part.map(x => x - average);
  const same = lag => {
    const at = Math.floor(lag);
    const k = lag - at;
    let sum = 0;
    for (let i = 0; i + at + 1 < flat.length; i += 2) {
      sum += flat[i] * (flat[i + at] * (1 - k) + flat[i + at + 1] * k);
    }
    return sum;
  };
  let best = {bpm: hint ?? 120, value: -Infinity, score: 0};
  let most = 0;
  const [slow, fast] = hint ? [hint * 0.97, hint * 1.03] : [70, 160];
  for (let bpm = slow; bpm <= fast; bpm += 0.5) {
    const lag = (60 / bpm) * STEPS;
    // Of 70 and 140, which fit alike, the one that people tap: not far from 110.
    const prior = Math.exp(-0.5 * (Math.log2(bpm / 112) / 0.8) ** 2);
    const alike = same(lag) + 0.7 * same(lag * 2) + 0.9 * same(lag * 4) + 0.6 * same(lag * 8);
    const value = alike * prior;
    if (value > best.value) best = {bpm, value, score: 0};
    most = Math.max(most, alike);
  }
  // Then to the hundredth, with the grid itself: over a minute, a small error is a whole beat.
  const around = best.bpm;
  best.value = -Infinity;
  for (let d = -0.9; d <= 0.901; d += 0.03) {
    const bpm = around + d;
    const {score} = grid(part, (60 / bpm) * STEPS);
    if (score > best.value) best = {bpm, value: score, score};
  }
  const bpm = Math.round(best.bpm * 100) / 100;
  // It repeats itself (1 would be the same bar again and again), and what starts, starts on the
  // beats. Wind does neither, and a chord that swells only the first.
  const steady = most / (3.2 * same(0) || 1) > 0.12 && best.score / average > 3;
  const period = (60 / bpm) * STEPS;
  // From the middle back to the beginning, on the same grid.
  const found = grid(part, period);
  // On the beat or between two: the kick is on it.
  const kicks = low.subarray(from, from + long);
  const weigh = phase => {
    let sum = 0;
    for (let x = phase; x < kicks.length - 1; x += period) {
      const i = Math.round(x);
      sum += Math.max(kicks[i], kicks[i + 1], kicks[i - 1] ?? 0) + 0.25 * part[i];
    }
    return sum;
  };
  const other = (found.phase + period / 2) % period;
  const phase = weigh(other) > weigh(found.phase) * 1.15 ? other : found.phase;
  const zero = (from + phase) % period;
  // The first beat of the bar is the one where the bass comes in more often.
  const beats = Math.floor((starts.length - zero) / period);
  const weight = [0, 0, 0, 0];
  for (let k = 0; k < beats; k++) {
    const i = Math.round(zero + k * period);
    weight[k % 4] += Math.max(low[i] ?? 0, low[i + 1] ?? 0) + 0.3 * (starts[i] ?? 0);
  }
  const lead = weight.indexOf(Math.max(...weight));
  const first = (zero + lead * period) / STEPS;
  const bar = (4 * 60) / bpm;
  const bars = Array.from({length: Math.max(0, Math.floor((seconds - first) / bar))}, (_, k) =>
    Math.sqrt(
      mean(
        [
          ...loud.subarray(
            Math.round((first + k * bar) * STEPS),
            Math.round((first + (k + 1) * bar) * STEPS),
          ),
        ].map(x => x * x),
      ),
    ),
  );
  const top = Math.max(...bars, 1e-9);
  // It opens up where the next bars are clearly louder than the ones before.
  const rises = [];
  for (let k = 2; k < bars.length - 2; k++) {
    const before = mean(bars.slice(Math.max(0, k - 4), k));
    const after = mean(bars.slice(k, k + 4));
    const by = ((after - before) / top) * (after / top);
    if (by > 0.08) rises.push({at: first + k * bar, by: Math.round(by * 100) / 100});
  }
  rises.sort((a, b) => b.by - a.by);
  // Of the same rise, only its first bar.
  const apart = rises.filter(
    (r, i) => !rises.slice(0, i).some(q => Math.abs(q.at - r.at) < bar * 4),
  );
  return {
    seconds,
    bpm,
    steady,
    first,
    rises: apart.slice(0, 6),
    bars: bars.map(x => Math.round((x / top) * 100) / 100),
  };
}

/**
 * The second of the song at which the video starts, so that the beats fall on the cuts and, with a
 * reveal, so that the song opens up on it.
 * @param {ReturnType<typeof analyse>} song
 * @param {{seconds: number, reveal?: number}} video
 * @returns {{from: number, opens: boolean}} `opens`: whether something in the song falls on the reveal
 */
export function begin(song, {seconds, reveal}) {
  const last = song.seconds - seconds;
  if (last <= 0) return {from: 0, opens: false};
  if (reveal !== undefined) {
    const fits = song.rises.find(r => r.at - reveal >= -0.02 && r.at - reveal <= last);
    if (fits) return {from: Math.max(0, fits.at - reveal), opens: true};
  }
  // From the first bar that is already in full, and never so late that the song ends before.
  const bar = (4 * 60) / song.bpm;
  const k = song.bars.findIndex(x => x > 0.55);
  let from = song.first + Math.max(0, k) * bar;
  while (from > last && from - bar >= 0) from -= bar;
  return {from: Math.min(Math.max(0, from), last), opens: false};
}
