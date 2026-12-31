// Narration files: where there is voice in them, and how they join the music.
import {execFile} from "node:child_process";
import {statSync} from "node:fs";
import {ffmpegPath} from "./tools.js";

/** Samples a second. */
export const RATE = 48000;

/**
 * Any audio file as two channels of samples.
 * @param {string} file
 * @param {{seconds?: number, loop?: boolean, from?: number, rate?: number}} [options] At most how long, whether to start again at the end,
 *   from which second, and samples a second
 * @returns {Promise<Float32Array<ArrayBuffer>[]>} Left and right
 */
export async function decode(file, {seconds, loop = false, from = 0, rate = RATE} = {}) {
  const program = await ffmpegPath();
  const data = await new Promise((done, fail) =>
    execFile(
      program,
      [
        "-hide_banner",
        "-nostdin",
        "-loglevel",
        "error",
        ...(loop ? ["-stream_loop", "-1"] : []),
        ...(from ? ["-ss", String(from)] : []),
        "-i",
        file,
        ...(seconds ? ["-t", String(seconds)] : []),
        "-vn",
        "-ac",
        "2",
        "-ar",
        String(rate),
        "-f",
        "f32le",
        "-",
      ],
      {encoding: "buffer", maxBuffer: 1 << 30, windowsHide: true},
      (error, out, err) =>
        error
          ? fail(new Error(`${String(err).trim().split("\n").at(-1) || error.message}`))
          : done(out),
    ),
  );
  const n = Math.floor(data.length / 8);
  const out = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) {
    out[0][i] = data.readFloatLE(i * 8);
    out[1][i] = data.readFloatLE(i * 8 + 4);
  }
  return out;
}

/**
 * Where there is voice and how loud it is, by the energy of each hundredth of a second.
 * @param {Float32Array[]} channels Left and right
 * @returns {{segments: number[][], level: number}} The stretches, [[from, to], …] in seconds
 */
export function speech([left, right]) {
  const hop = RATE / 100;
  const levels = [];
  for (let i = 0; i + hop <= left.length; i += hop) {
    let sum = 0;
    for (let k = i; k < i + hop; k++) sum += ((left[k] + right[k]) / 2) ** 2;
    levels.push(Math.sqrt(sum / hop));
  }
  const sorted = [...levels].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const floor = sorted[Math.floor(sorted.length * 0.05)] ?? 0;
  if (loud < 0.001) return {segments: [], level: 0};
  // Above the noise of the room, but not above the quiet syllables.
  const gate = Math.max(loud * 0.07, Math.min(floor * 2.5, loud * 0.3));
  const found = [];
  levels.forEach((v, i) => {
    if (v < gate) return;
    const last = found.at(-1);
    // Shorter silences belong to the words.
    if (last && i - last[1] <= 16) last[1] = i + 1;
    else found.push([i, i + 1]);
  });
  // A click is not a voice. A little air is left at both ends.
  const kept = found
    .filter(([a, b]) => b - a >= 5)
    .map(([a, b]) => [Math.max(0, a - 2) / 100, Math.min(levels.length, b + 4) / 100]);
  const spoken = levels.filter(v => v >= gate);
  return {segments: kept, level: Math.sqrt(spoken.reduce((s, v) => s + v * v, 0) / spoken.length)};
}

/** What each file has, by path, date and size. */
const heard = new Map();

/**
 * `speech` of a file, once per version of it: a plan is made many times.
 * @param {string} file
 */
export async function listen(file) {
  const {mtimeMs, size} = statSync(file);
  const key = `${file}|${mtimeMs}|${size}`;
  if (!heard.has(key)) {
    const job = decode(file, {seconds: 90}).then(speech);
    heard.set(key, job);
    job.catch(() => heard.delete(key));
  }
  return heard.get(key);
}

/**
 * Lowers the music while somebody speaks, and puts the voices on top.
 * @param {Float32Array[]} bed The music, left and right
 * @param {any[]} voices {at, skip, seconds, level, sound}: when each one starts, what to leave
 *   out of its file, how long it is, how loud it was recorded and its samples
 */
export function narrate(bed, voices) {
  const length = bed[0].length;
  const quiet = new Float32Array(length).fill(1);
  // Level of the music under a voice, and the seconds it takes to go down and to come back.
  const LOW = 0.22;
  const IN = 0.25;
  const OUT = 0.5;
  for (const {at, seconds} of voices) {
    const from = Math.max(0, Math.round((at - IN) * RATE));
    const to = Math.min(length, Math.round((at + seconds + OUT) * RATE));
    for (let i = from; i < to; i++) {
      const t = i / RATE - at;
      const k = t < 0 ? -t / IN : t > seconds ? (t - seconds) / OUT : 0;
      quiet[i] = Math.min(quiet[i], LOW + (1 - LOW) * k * k * (3 - 2 * k));
    }
  }
  const out = bed.map(ch => ch.map((y, i) => y * quiet[i]));
  for (const {at, skip, seconds, level, sound} of voices) {
    // The same loudness for all, whoever recorded them.
    const gain = Math.min(12, 0.16 / Math.max(level, 1e-4));
    const start = Math.round(at * RATE);
    const from = Math.round(skip * RATE);
    const n = Math.min(Math.round(seconds * RATE), sound[0].length - from, length - start);
    const edge = RATE * 0.02;
    for (const c of [0, 1]) {
      for (let i = 0; i < n; i++) {
        out[c][start + i] += sound[c][from + i] * gain * Math.min(1, i / edge, (n - i) / edge);
      }
    }
  }
  // Loud syllables are rounded off, not cut.
  return out.map(ch =>
    ch.map(y =>
      Math.abs(y) <= 0.7 ? y : Math.sign(y) * (0.7 + 0.25 * Math.tanh((Math.abs(y) - 0.7) / 0.25)),
    ),
  );
}
