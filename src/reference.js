// A video that the user likes, measured: how it is cut, how much it moves, its colours and its
// music. What is taken from it is the pace and the feeling, never what it shows.
import {execFile} from "node:child_process";
import {mkdirSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {inWorkFolder, study} from "./render.js";
import {ffmpeg, ffmpegPath, probe} from "./tools.js";

/** Side of the small square that each frame becomes, and frames a second that are looked at. */
const SIDE = 48;
const FPS = 12;

/** Seconds of a long video that are looked at. */
const MOST = 180;

const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
const two = x => Math.round(x * 100) / 100;

/** Every frame, very small, as RGB. */
async function frames(file) {
  const program = await ffmpegPath();
  const data = await new Promise((done, fail) =>
    execFile(
      program,
      [
        ...["-hide_banner", "-nostdin", "-loglevel", "error", "-i", file, "-t", String(MOST)],
        ...["-vf", `fps=${FPS},scale=${SIDE}:${SIDE}:flags=area`, "-pix_fmt", "rgb24"],
        ...["-f", "rawvideo", "-"],
      ],
      {encoding: "buffer", maxBuffer: 1 << 28, windowsHide: true},
      (error, out, err) =>
        error ? fail(new Error(String(err).trim() || error.message)) : done(out),
    ),
  );
  const size = SIDE * SIDE * 3;
  return Array.from({length: Math.floor(data.length / size)}, (_, i) =>
    data.subarray(i * size, (i + 1) * size),
  );
}

/** The share of each of 64 colours in a frame. */
function histogram(frame) {
  const h = new Float32Array(64);
  for (let i = 0; i < frame.length; i += 3) {
    h[((frame[i] >> 6) << 4) | ((frame[i + 1] >> 6) << 2) | (frame[i + 2] >> 6)] += 1;
  }
  return h.map(n => n / (SIDE * SIDE));
}

/** The colours that fill the most, as #rrggbb, without near repetitions. */
function palette(list, count) {
  const bins = new Map();
  for (const f of list) {
    for (let i = 0; i < f.length; i += 12) {
      const key = ((f[i] >> 4) << 8) | ((f[i + 1] >> 4) << 4) | (f[i + 2] >> 4);
      const b = bins.get(key) ?? [0, 0, 0, 0];
      b[0]++;
      b[1] += f[i];
      b[2] += f[i + 1];
      b[3] += f[i + 2];
      bins.set(key, b);
    }
  }
  const found = [];
  for (const [n, r, g, b] of [...bins.values()].sort((a, b) => b[0] - a[0])) {
    const c = [r / n, g / n, b / n];
    if (found.every(o => Math.hypot(...o.map((v, i) => v - c[i])) > 60)) found.push(c);
    if (found.length === count) break;
  }
  return found.map(c => `#${c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("")}`);
}

/**
 * Where a video changes of shot: a jump of the picture that its neighbours do not have, or a blend
 * that lasts some frames and ends in other colours.
 * @param {Buffer[]} list
 * @returns {{cuts: {at: number, soft: boolean}[], motion: number}} `motion`: how much moves inside the shots, from 0 to 1
 */
export function shots(list) {
  const step = list.map((f, i) => {
    if (!i) return 0;
    let sum = 0;
    for (let k = 0; k < f.length; k++) sum += Math.abs(f[k] - list[i - 1][k]);
    return sum / f.length / 255;
  });
  const colours = list.map(histogram);
  const apart = (a, b) => {
    if (!colours[a] || !colours[b]) return 0;
    return colours[a].reduce((n, x, i) => n + Math.abs(x - colours[b][i]), 0) / 2;
  };
  const cuts = [];
  for (let i = 1; i < list.length; i++) {
    const near = [];
    for (let k = i - 6; k <= i + 6; k++) if (k !== i && step[k] !== undefined) near.push(step[k]);
    const usual = median(near);
    const last = cuts.at(-1)?.frame ?? -FPS;
    if (i - last < 3) continue;
    if (step[i] > 0.06 && step[i] > usual * 3.5 && step[i] >= Math.max(...near) * 0.98) {
      cuts.push({frame: i, soft: false});
      continue;
    }
    // A fade: six frames later it is another picture, and no single step explains it.
    if (
      i > 3 &&
      i - last > FPS * 0.6 &&
      apart(i - 4, i + 4) > 0.45 &&
      Math.max(...step.slice(i - 3, i + 4)) < 0.3 &&
      Math.min(...step.slice(i - 1, i + 2)) > 0.012 &&
      apart(i - 4, i + 4) >= apart(i - 3, i + 5)
    ) {
      cuts.push({frame: i, soft: true});
    }
  }
  const inside = step.filter((_, i) => i && !cuts.some(c => Math.abs(c.frame - i) < 3));
  const motion = inside.reduce((a, b) => a + b, 0) / (inside.length || 1);
  return {
    cuts: cuts.map(({frame, soft}) => ({at: two(frame / FPS), soft})),
    motion: two(Math.min(1, motion / 0.06)),
  };
}

/**
 * Measures a video and writes what it is like in reference.json.
 * @param {string} dir The project
 * @param {string} file The video, wherever it is
 * @returns {Promise<{about: any, sheet: string, times: number[]}>} `sheet`: one frame of each shot
 */
export async function studyVideo(dir, file) {
  const {width, height, seconds: whole, audio} = await probe(file);
  if (!width || !whole) throw new Error("That is not a video that ffmpeg can read");
  const list = await frames(file);
  if (list.length < FPS) throw new Error("It has less than a second");
  const seconds = two(Math.min(whole, list.length / FPS));
  const {cuts, motion} = shots(list);
  const edges = [0, ...cuts.map(c => c.at), seconds];
  const parts = edges.slice(1).map((to, i) => ({from: edges[i], to, seconds: two(to - edges[i])}));
  const lengths = parts.map(p => p.seconds);
  const light =
    list.reduce((n, f) => n + f.reduce((a, b) => a + b, 0) / f.length, 0) / list.length / 255;
  const ratio = width / height;
  const song = audio
    ? await study(file).catch(() => null) // a track that cannot be read is as if there were none
    : null;
  const about = {
    seconds: two(whole),
    ...(whole > MOST && {looked: MOST}),
    format: ratio > 1.2 ? "horizontal" : ratio < 0.85 ? "vertical" : "square",
    shots: parts.length,
    // Of how it is cut, these are what a script can follow.
    pace: {
      usual: median(lengths),
      shortest: Math.min(...lengths),
      longest: Math.max(...lengths),
      opening: lengths[0],
      cutsPerMinute: Math.round((cuts.length / seconds) * 60),
    },
    softCuts: cuts.length ? two(cuts.filter(c => c.soft).length / cuts.length) : 0,
    motion,
    brightness: two(light),
    colours: palette(list, 5),
    sound: song
      ? {
          ...(song.steady && {bpm: song.bpm}),
          steady: song.steady,
          opensUpAt: song.rises.slice(0, 3).map(r => two(r.at)),
        }
      : null,
  };
  mkdirSync(join(dir, "out"), {recursive: true});
  writeFileSync(join(dir, "reference.json"), JSON.stringify(about, null, 2) + "\n");
  const every = Math.max(1, Math.ceil(parts.length / 18));
  const times = parts.filter((_, i) => i % every === 0).map(p => two((p.from + p.to) / 2));
  const sheet = join(dir, "out", "reference.jpg");
  await inWorkFolder(async work => {
    for (const [i, t] of times.entries()) {
      await ffmpeg([
        ...["-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1"],
        ...["-vf", "scale=300:-2", "-q:v", "4", join(work, `f-${String(i).padStart(3, "0")}.jpg`)],
      ]);
    }
    const columns = Math.min(ratio > 1.2 ? 4 : 6, times.length);
    await ffmpeg([
      ...["-loglevel", "error", "-framerate", "1", "-i", join(work, "f-%03d.jpg"), "-vf"],
      `tile=${columns}x${Math.ceil(times.length / columns)}:padding=6:color=0x888888`,
      ...["-frames:v", "1", "-q:v", "3", sheet],
    ]);
  });
  return {about, sheet, times};
}

/** What to do with a reference, in the fields of video.json. */
export function advice({pace, softCuts, motion, sound, format, brightness}) {
  const slow = pace.usual > 3;
  return [
    `format: "${format}", if the place asks for nothing else`,
    `scenes of about ${pace.usual} s, from ${pace.shortest} to ${pace.longest}; the first one ${pace.opening} s`,
    softCuts > 0.4
      ? 'soft changes: transition "fade", "blur" or "melt"'
      : 'hard cuts: transition "cut", with "whip" or "push" at most once or twice',
    motion < 0.2
      ? "little movement: depth near 0, quiet titles (fade, mask), backdrop none"
      : motion > 0.55
        ? "a lot of movement: titles that hit (stamp, drop), depth up to 1"
        : "some movement, never all the time",
    sound?.bpm
      ? `bpm: ${Math.min(160, Math.max(70, sound.bpm))}, and energy ${slow ? "0.3 to 0.5" : "0.6 to 0.9"}`
      : "no steady beat: calm, ambient or piano, or no music",
    brightness < 0.35 ? "dark backgrounds" : brightness > 0.65 ? "light backgrounds" : "",
  ].filter(Boolean);
}
