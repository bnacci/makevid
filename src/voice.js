// Narration files: where there is voice in them, and how they join the music.
import {execFile} from "node:child_process";
import {statSync} from "node:fs";
import {ffmpegPath} from "./tools.js";

export const RATE = 48000;
/** Any audio file as two channels of samples. */
export async function decode(file, {seconds, loop = false} = {}) {
  const program = await ffmpegPath();
  const data = await new Promise((done, fail) => execFile(program, ["-hide_banner", "-nostdin", "-loglevel", "error", ...(loop ? ["-stream_loop", "-1"] : []), "-i", file, ...(seconds ? ["-t", String(seconds)] : []), "-vn", "-ac", "2", "-ar", String(RATE), "-f", "f32le", "-"], {encoding: "buffer", maxBuffer: 1 << 30, windowsHide: true},
    (error, out, err) => (error ? fail(new Error(`${String(err).trim().split("\n").at(-1) || error.message}`)) : done(out))));
  const n = Math.floor(data.length / 8), out = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) { out[0][i] = data.readFloatLE(i * 8); out[1][i] = data.readFloatLE(i * 8 + 4); }
  return out;
}

/** The stretches with voice, [[from, to]…] in seconds, and how loud it is. */
export function speech([left, right]) {
  const hop = RATE / 100, levels = [];
  for (let i = 0; i + hop <= left.length; i += hop) {
    let sum = 0;
    for (let k = i; k < i + hop; k++) sum += ((left[k] + right[k]) / 2) ** 2;
    levels.push(Math.sqrt(sum / hop));
  }
  const sorted = [...levels].sort((a, b) => a - b), loud = sorted[Math.floor(sorted.length * 0.95)] ?? 0, floor = sorted[Math.floor(sorted.length * 0.05)] ?? 0;
  if (loud < 0.001) return {segments: [], level: 0};
  const gate = Math.max(loud * 0.07, Math.min(floor * 2.5, loud * 0.3)), found = [];
  levels.forEach((v, i) => {
    if (v < gate) return;
    const last = found.at(-1);
    // Shorter silences belong to the words.
    if (last && i - last[1] <= 16) last[1] = i + 1; else found.push([i, i + 1]);
  });
  const kept = found.filter(([a, b]) => b - a >= 5).map(([a, b]) => [Math.max(0, a - 2) / 100, Math.min(levels.length, b + 4) / 100]);
  const spoken = levels.filter(v => v >= gate);
  return {segments: kept, level: Math.sqrt(spoken.reduce((s, v) => s + v * v, 0) / spoken.length)};
}

const heard = new Map();
/** Heard once per version of the file: a plan is made many times. */
export async function listen(file) {
  const {mtimeMs, size} = statSync(file), key = `${file}|${mtimeMs}|${size}`;
  if (!heard.has(key)) {
    const job = decode(file, {seconds: 90}).then(speech);
    heard.set(key, job);
    job.catch(() => heard.delete(key));
  }
  return heard.get(key);
}

/** Lowers the music while somebody speaks, and puts the voices on top. voices: [{at, skip, seconds, level, sound}]. */
export function narrate(bed, voices) {
  const length = bed[0].length, quiet = new Float32Array(length).fill(1), LOW = 0.22, IN = 0.25, OUT = 0.5;
  for (const {at, seconds} of voices) {
    const from = Math.max(0, Math.round((at - IN) * RATE)), to = Math.min(length, Math.round((at + seconds + OUT) * RATE));
    for (let i = from; i < to; i++) {
      const t = i / RATE - at, k = t < 0 ? -t / IN : t > seconds ? (t - seconds) / OUT : 0;
      quiet[i] = Math.min(quiet[i], LOW + (1 - LOW) * k * k * (3 - 2 * k));
    }
  }
  const out = bed.map(ch => ch.map((y, i) => y * quiet[i]));
  for (const {at, skip, seconds, level, sound} of voices) {
    // The same loudness for all, whoever recorded them.
    const gain = Math.min(12, 0.16 / Math.max(level, 1e-4)), start = Math.round(at * RATE), from = Math.round(skip * RATE), n = Math.min(Math.round(seconds * RATE), sound[0].length - from, length - start), edge = RATE * 0.02;
    for (const c of [0, 1]) for (let i = 0; i < n; i++) out[c][start + i] += sound[c][from + i] * gain * Math.min(1, i / edge, (n - i) / edge);
  }
  // Loud syllables are rounded off, not cut.
  return out.map(ch => ch.map(y => (Math.abs(y) <= 0.7 ? y : Math.sign(y) * (0.7 + 0.25 * Math.tanh((Math.abs(y) - 0.7) / 0.25)))));
}
