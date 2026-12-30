// Draws the timeline in a browser, frame by frame, and joins it with the music.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import {availableParallelism, tmpdir} from "node:os";
import {basename, dirname, join} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {load, recordings, Theme, Video} from "./spec.js";
import {learn} from "./estimate.js";
import {chosen, family} from "./style.js";
import {subtitles} from "./captions.js";
import {gentle, synthesize, writeWav} from "./music.js";
import {RATE, decode, listen, narrate} from "./voice.js";
import {build, moments} from "./timeline.js";
import {ffmpeg, launchBrowser, probe} from "./tools.js";

/** The folder with the page that draws, and its fonts. */
export const ENGINE = fileURLToPath(new URL("../engine", import.meta.url));

/**
 * The timeline of a project, with every file it names checked. An error says which scene and
 * which file.
 * @param {string} dir
 * @param {any} [video] Instead of the one in video.json
 * @returns {Promise<{video: any, timeline: any}>}
 */
export async function plan(dir, video = load(dir)) {
  const clips = {};
  const picked = chosen(dir);
  const changed = [];
  // A font can be the name of a family, which is downloaded once.
  for (const key of ["font", "mono"]) {
    if (video.theme[key]) {
      try {
        video.theme[key] = await family(dir, video.theme[key]);
      } catch (error) {
        throw new Error(`theme.${key}: ${error.message}`);
      }
    }
  }
  for (const [key, value] of Object.entries(picked)) {
    if (
      video.theme[key] !== undefined &&
      JSON.stringify(video.theme[key]).toLowerCase() !== JSON.stringify(value).toLowerCase()
    ) {
      changed.push([key, value]);
    }
  }
  // What the user chose fills in what the script leaves out.
  video.theme = Theme.parse({...picked, ...video.theme});
  for (const [i, s] of video.scenes.entries()) {
    for (const file of [
      s.image,
      s.clip,
      s.before?.image,
      s.after?.image,
      ...(s.images ?? []),
    ].filter(Boolean)) {
      if (!existsSync(join(dir, file))) {
        throw new Error(`scenes[${i}] (${s.type}): ${file} does not exist in the project`);
      }
      clips[file] ??= await size(join(dir, file));
    }
  }
  // The code of the animations travels in the timeline: the page does not read files.
  const animations = {};
  for (const file of [
    video.theme.backdrop,
    ...video.scenes.flatMap(s => [s.backdrop, s.file]),
  ].filter(f => /^animations\//.test(f ?? ""))) {
    if (!existsSync(join(dir, file))) {
      throw new Error(
        `${file} does not exist in the project. Write it with the animation tool, or by hand: makevid guide motion`,
      );
    }
    animations[file] ??= readFileSync(join(dir, file), "utf8");
  }
  for (const [i, s] of video.scenes.entries()) {
    for (const x of s.sounds ?? []) {
      if (x.file && !existsSync(join(dir, x.file))) {
        throw new Error(`scenes[${i}] (${s.type}): ${x.file} does not exist in the project`);
      }
    }
  }
  // Where there is voice in each narration.
  const voices = {};
  await Promise.all(
    video.scenes.map(async ({voice}, i) => {
      if (!voice) return;
      const where = `scenes[${i}].voice`;
      for (const key of ["file", "captions"]) {
        if (voice[key] && !existsSync(join(dir, voice[key]))) {
          throw new Error(`${where}: ${voice[key]} does not exist in the project`);
        }
      }
      let found;
      try {
        found = await listen(join(dir, voice.file));
      } catch (error) {
        if (error.dependency) throw error;
        throw new Error(`${where}: ${voice.file} is not audio ffmpeg can read (${error.message})`);
      }
      if (!found.segments.length) throw new Error(`${where}: there is no sound in ${voice.file}`);
      const cues = voice.captions && subtitles(readFileSync(join(dir, voice.captions), "utf8"));
      if (cues && !cues.length) {
        throw new Error(`${where}: ${voice.captions} has no subtitles in the SRT or WebVTT format`);
      }
      voices[i] = {...found, cues};
    }),
  );
  for (const key of ["logo", "font", "mono", "pointer"]) {
    for (const file of [video.theme[key] ?? []].flat().map(f => f.file ?? f)) {
      if (!existsSync(join(dir, file))) {
        throw new Error(`theme.${key}: ${file} does not exist in the project`);
      }
    }
  }
  if (video.music.file && !existsSync(join(dir, video.music.file))) {
    throw new Error(`music.file: ${video.music.file} does not exist in the project`);
  }
  const timeline = {...build(video, recordings(dir), clips, voices), animations};
  for (const s of timeline.scenes) {
    for (const image of s.source?.images ?? []) {
      if (!existsSync(join(dir, image))) {
        throw new Error(`${image} is missing: record "${s.recording}" again`);
      }
    }
  }
  for (const [key, value] of changed) {
    timeline.problems.push({
      severity: "warning",
      code: "not-the-users",
      path: `theme.${key}`,
      message: `theme.${key} is not what the user chose (${JSON.stringify(value)})`,
      suggestion: "Leave it out to use theirs; if they changed their mind, use set_style",
      edits: [{path: `theme.${key}`}],
    });
  }
  return {video, timeline};
}

/**
 * Width and height of a picture or video, and its seconds.
 * @param {string} file
 */
async function size(file) {
  if (/\.svg$/i.test(file)) {
    const box = readFileSync(file, "utf8").match(
      /viewBox=["']\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/,
    );
    return box ? {width: Number(box[1]), height: Number(box[2])} : {width: 1000, height: 1000};
  }
  const found = await probe(file);
  if (!found.width) throw new Error(`${basename(file)} is not an image or video ffmpeg can read`);
  return found;
}

/** Pages that draw may run code that came with a project: they never reach the network. */
const OFFLINE = ["--host-resolver-rules=MAP * ~NOTFOUND", "--no-proxy-server"];

/**
 * Draws moments of a timeline into `work`, as frame-00000.jpg and so on. Several pages share the
 * list: `window.render(t)` depends on `t` alone, so the order does not matter.
 * @param {string} dir
 * @param {any} timeline
 * @param {number[]} times In seconds
 * @param {string} work A temporary folder
 * @param {{progress?: (k: number) => void, signal?: AbortSignal, quality?: number}} [options]
 */
async function draw(dir, timeline, times, work, {progress = () => {}, signal, quality = 95} = {}) {
  for (const s of timeline.scenes) {
    if (s.clip) {
      // Only the part that will be seen becomes images.
      const long = s.length * (s.speed ?? 1) + 0.2;
      await ffmpeg(
        [
          "-loglevel",
          "error",
          "-ss",
          String(s.from ?? 0),
          "-t",
          String(long),
          "-i",
          join(dir, s.clip),
          "-vf",
          `fps=${timeline.fps},scale='min(1600,iw)':-2`,
          "-q:v",
          "2",
          join(work, `clip-${s.index}-%05d.jpg`),
        ],
        {signal},
      );
      s.source.frames = readdirSync(work).filter(f => f.startsWith(`clip-${s.index}-`)).length;
      if (!s.source.frames) {
        throw new Error(`scenes[${s.index}]: ${s.clip} has nothing after second ${s.from}`);
      }
    }
  }
  const {width, height} = timeline.layout;
  // A project can have its own page: see `makevid eject`.
  const custom = join(dir, "stage.html");
  // The page lives in the engine; <base> makes the project's paths work in it.
  const url = pathToFileURL(existsSync(custom) ? custom : join(ENGINE, "stage.html"));
  const folders = {engine: pathToFileURL(ENGINE).href, frames: pathToFileURL(work).href};
  // Copies made by makevid 0.2 and before read them from the address.
  if (existsSync(custom)) url.search = new URLSearchParams(folders).toString();
  const browser = await launchBrowser({args: ["--allow-file-access-from-files", ...OFFLINE]});
  const stop = () => browser.close().catch(() => {});
  signal?.addEventListener("abort", stop, {once: true});
  try {
    let next = 0;
    let done = 0;
    const workers = Math.min(
      times.length,
      Number(process.env.MAKEVID_WORKERS) || Math.max(1, Math.min(8, availableParallelism())),
    );
    await Promise.all(
      Array.from({length: workers}, async () => {
        const page = await browser.newPage({viewport: {width, height}});
        let broken;
        page.on("pageerror", error => (broken ??= error));
        await page.goto(url.href);
        await page.evaluate(
          async ([base, v, folders]) => {
            const tag = document.createElement("base");
            tag.href = base;
            document.head.append(tag);
            await window.setup(v, folders);
          },
          [pathToFileURL(dir + "/").href, timeline, folders],
        );
        while (next < times.length) {
          const i = next++;
          await page.evaluate(t => window.render(t), times[i]);
          if (broken) throw broken;
          await page.screenshot({
            path: join(work, `frame-${String(i).padStart(5, "0")}.jpg`),
            type: "jpeg",
            quality,
          });
          progress(++done / times.length);
        }
      }),
    );
  } catch (error) {
    signal?.throwIfAborted();
    throw error;
  } finally {
    signal?.removeEventListener("abort", stop);
    await stop();
  }
}

/**
 * Runs a job with a temporary folder, removed whatever happens.
 * @template T
 * @param {(work: string) => Promise<T>} job
 * @returns {Promise<T>}
 */
async function inWorkFolder(job) {
  const work = mkdtempSync(join(tmpdir(), "makevid-"));
  try {
    return await job(work);
  } finally {
    rmSync(work, {recursive: true, force: true, maxRetries: 5});
  }
}

/**
 * One image with several moments, left to right, top to bottom.
 * @param {string} dir
 * @param {number[]} [times] Up to 24. Without them, the ones worth looking at
 * @param {string} [file]
 * @param {any} [video] Instead of the one in video.json
 * @param {AbortSignal} [signal]
 */
export const sheet = (dir, times, file = join(dir, "out", "preview.jpg"), video, signal) =>
  inWorkFolder(async work => {
    const {timeline} = await plan(dir, video);
    times = (times?.length ? times : moments(timeline))
      .filter(t => t >= 0 && t <= timeline.seconds)
      .slice(0, 24);
    if (!times.length) throw new Error(`The video goes from 0 to ${timeline.seconds} s`);
    await draw(dir, timeline, times, work, {quality: 90, signal});
    const wide = timeline.format === "horizontal";
    const most = wide ? 3 : timeline.format === "square" ? 4 : 6;
    const columns = Math.min(most, times.length);
    mkdirSync(dirname(file), {recursive: true});
    await ffmpeg([
      "-loglevel",
      "error",
      "-framerate",
      "1",
      "-i",
      join(work, "frame-%05d.jpg"),
      "-vf",
      `scale=${times.length === 1 ? (wide ? 1280 : 720) : wide ? 500 : timeline.format === "square" ? 370 : 256}:-2,tile=${columns}x${Math.ceil(times.length / columns)}:padding=6:color=0x888888`,
      "-frames:v",
      "1",
      "-q:v",
      "3",
      file,
    ]);
    return {file, times, timeline};
  });

/**
 * One frame, in full size.
 * @param {string} dir
 * @param {number} time
 * @param {string} [file]
 */
export const still = (dir, time, file) =>
  inWorkFolder(async work => {
    const {timeline} = await plan(dir);
    file ??= join(dir, "out", `still-${time}.jpg`);
    mkdirSync(dirname(file), {recursive: true});
    await draw(dir, timeline, [time], work);
    renameOrCopy(join(work, "frame-00000.jpg"), file);
    return {file, timeline};
  });

/**
 * Music, effects and voices, as they are heard.
 * @param {string} dir
 * @param {any} timeline
 * @param {any} music `music` of video.json
 * @returns {Promise<Float32Array[]>} Left and right
 */
export async function soundtrack(dir, timeline, music) {
  const {seconds} = timeline;
  const said = timeline.scenes.filter(s => s.voice);
  const [own, ...sounds] = await Promise.all([
    music.file && decode(join(dir, music.file), {seconds, loop: true}),
    ...said.map(s => decode(join(dir, s.voice.file))),
  ]);
  const samples = Object.fromEntries(
    await Promise.all(
      [...new Set(timeline.events.map(e => e.file).filter(Boolean))].map(async f => [
        f,
        await decode(join(dir, f), {seconds: 30}),
      ]),
    ),
  );
  let bed;
  if (own) {
    const effects = synthesize(timeline, {...music, style: "none", samples});
    const length = Math.round(seconds * RATE);
    if (!own[0].length) throw new Error(`music.file: ${music.file} has no sound`);
    bed = own.map((ch, c) =>
      Float32Array.from(
        {length},
        (_, i) => gentle((ch[i] ?? 0) * 0.85 + effects[c][i]) * Math.min(1, (length - i) / RATE),
      ),
    );
  } else bed = synthesize(timeline, {...music, samples});
  return said.length
    ? narrate(
        bed,
        said.map((s, i) => ({...s.voice, sound: sounds[i]})),
      )
    : bed;
}

/**
 * Samples of the soundtrack, one file per version, to choose by ear.
 * @param {string} dir
 * @param {any[]} versions What changes in `music`
 * @returns {Promise<string[]>}
 */
export const hear = (dir, versions) =>
  inWorkFolder(async work => {
    const files = [];
    const script = versions.length && load(dir);
    for (const [i, version] of versions.entries()) {
      const video = Video.parse({
        ...structuredClone(script),
        music: {...script.music, file: undefined, ...version},
      });
      const {timeline} = await plan(dir, video);
      files.push(
        await audio(
          await soundtrack(dir, timeline, video.music),
          join(work, "a.wav"),
          join(dir, "out", `music-${i + 1}-${video.music.style ?? "drive"}.m4a`),
        ),
      );
    }
    return files;
  });

/**
 * Effects one after the other, every 1.8 s.
 * @param {string} dir
 * @param {string[]} names
 */
export const hearSounds = (dir, names) =>
  inWorkFolder(async work => {
    const seconds = names.length * 1.8 + 0.5;
    const events = names.map((name, i) => ({at: i * 1.8 + 0.05, type: "sound", name, volume: 0.6}));
    return audio(
      synthesize({seconds, beat: 0.5, scenes: [], events}, {style: "none"}),
      join(work, "a.wav"),
      join(dir, "out", "sounds.m4a"),
    );
  });

/**
 * Writes samples as an .m4a, and returns its path.
 * @param {Float32Array[]} samples
 * @param {string} wav Where to put the uncompressed version
 * @param {string} file
 */
async function audio(samples, wav, file) {
  mkdirSync(dirname(file), {recursive: true});
  writeWav(wav, samples);
  await ffmpeg(["-loglevel", "error", "-i", wav, "-c:a", "aac", "-b:a", "160k", file]);
  return file;
}

/**
 * The video, as an MP4 that plays everywhere: H.264, BT.709 and AAC.
 * @param {string} dir
 * @param {{file?: string, progress?: (k: number) => void, signal?: AbortSignal}} [options]
 */
export const render = (dir, {file, progress = () => {}, signal} = {}) =>
  inWorkFolder(async work => {
    const {video, timeline} = await plan(dir);
    const {fps, seconds} = timeline;
    const started = Date.now();
    file ??= join(dir, "out", `${basename(dir)}.mp4`);
    mkdirSync(dirname(file), {recursive: true});
    const times = Array.from({length: Math.round(seconds * fps)}, (_, i) => i / fps);
    await draw(dir, timeline, times, work, {signal, progress: k => progress(k * 0.9)});

    const {music} = video;
    const wav = join(work, "sound.wav");
    writeWav(wav, await soundtrack(dir, timeline, music));
    progress(0.93);
    const partial = join(work, "video.mp4");
    await ffmpeg(
      [
        "-loglevel",
        "error",
        "-framerate",
        String(fps),
        "-i",
        join(work, "frame-%05d.jpg"),
        "-i",
        wav,
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-vf",
        "scale=out_color_matrix=bt709:out_range=tv",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-ar",
        "48000",
        "-t",
        String(seconds),
        "-movflags",
        "+faststart",
        partial,
      ],
      {signal},
    );
    renameOrCopy(partial, file);
    learn(timeline, Date.now() - started, statSync(file).size);
    progress(1);
    return {file, timeline};
  });

/**
 * Moves a file. The temporary folder and the project can be on different disks.
 * @param {string} from
 * @param {string} to
 */
function renameOrCopy(from, to) {
  // Temporary folder and project can be on different disks.
  try {
    renameSync(from, to);
  } catch (error) {
    if (error.code !== "EXDEV") throw error;
    copyFileSync(from, to);
  }
}
