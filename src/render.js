// Draws the timeline in a browser, frame by frame, and joins it with the music.
import {createHash} from "node:crypto";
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
  writeFileSync,
} from "node:fs";
import {availableParallelism, tmpdir} from "node:os";
import {basename, dirname, join, resolve} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {edit, explain, load, recordings, STYLES, Theme, Video} from "./spec.js";
import {learn} from "./estimate.js";
import {endOf, recent} from "./recent.js";
import {chosen, family} from "./style.js";
import {subtitles} from "./captions.js";
import {analyse, begin, LOW} from "./beats.js";
import {random} from "./instruments.js";
import {line} from "./songs.js";
import {describe, gentle, synthesize, tempo, writeWav} from "./music.js";
import {RATE, decode, listen, narrate} from "./voice.js";
import {build, cover, moments, settled} from "./timeline.js";
import {remember} from "./moment.js";
import {ffmpeg, launchBrowser, probe} from "./tools.js";

/** The folder with the page that draws, and its fonts. */
export const ENGINE = fileURLToPath(new URL("../engine", import.meta.url));

/**
 * A number for a name, always the same.
 * @param {string} name
 */
export const seedOf = name =>
  Number.parseInt(createHash("sha1").update(name).digest("hex").slice(0, 7), 16);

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
      ...(s.graphics ?? []).flatMap(g => [g.image, ...(g.images ?? [])]),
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
  // The same style and number is the same tune, note by note.
  const {style = "drive", seed, file: song} = video.music;
  const twin =
    seed !== undefined && !song && style !== "none"
      ? recent({folder: dirname(resolve(dir)), except: basename(resolve(dir)), most: 30}).find(
          v => v.music === style && v.seed === seed,
        )
      : null;
  // Without a number, the tune comes from the name of the project: each video has its own.
  video.music.seed ??= seedOf(basename(resolve(dir)));
  // Also its own tempo. A song has the one that it has.
  if (!song && style !== "none") video.bpm ??= tempo(style, video.music.seed, video.fps);
  const timeline = {...build(video, recordings(dir), clips, voices), animations};
  for (const s of timeline.scenes) {
    for (const image of s.source?.images ?? []) {
      if (!existsSync(join(dir, image))) {
        throw new Error(`${image} is missing: record "${s.recording}" again`);
      }
    }
  }
  if (twin) {
    timeline.problems.push({
      severity: "warning",
      code: "same-tune",
      path: "music.seed",
      message: `music: the same style and seed as the video "${twin.name}", so it is the same tune`,
      suggestion: "Without seed, this video has a tune of its own. Leave it only for a series",
      edits: [{path: "music.seed"}],
    });
  }
  // The same card at the end of every video is what makes them look like one.
  const last = video.scenes.length - 1;
  const used = recent({folder: dirname(resolve(dir)), except: basename(resolve(dir)), most: 2});
  const same = used.find(v => v.ends === endOf(video.scenes[last]));
  if (last > 1 && video.scenes[last].type === "end" && same) {
    const other = ["corner", "fill", "center"].find(
      layout => !used.some(v => v.ends === endOf({type: "end", layout})),
    );
    timeline.problems.push({
      severity: "warning",
      code: "same-ending",
      path: `scenes[${last}]`,
      message: `scenes[${last}] (end): it ends like the video "${same.name}"`,
      suggestion:
        "Better than another layout: finish the idea of this video, with the animation of the opening, the result on screen or a last frame like the first. Leave it only for a series",
      edits: [{path: `scenes[${last}].layout`, value: other}],
    });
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

/**
 * A picture of the page. A computer at its limit, such as an old Mac with several pages drawing,
 * sometimes has no picture to give at that instant: the page did not change, so it is asked again
 * instead of losing the whole video. Any other error is said at once.
 * @param {any} page
 * @param {any} options Those of `page.screenshot`
 * @returns {Promise<Buffer>}
 */
export async function shoot(page, options) {
  for (let tries = 1; ; tries++) {
    try {
      return await page.screenshot(options);
    } catch (error) {
      if (tries === 4 || !/Unable to capture screenshot/.test(error.message)) throw error;
      await new Promise(r => setTimeout(r, 250 * tries));
    }
  }
}

/** Pages that draw may run code that came with a project: they never reach the network. */
const OFFLINE = ["--host-resolver-rules=MAP * ~NOTFOUND", "--no-proxy-server"];

/**
 * Opens the page that draws a timeline. `page` gives one that is ready for `window.render(t)`.
 * @param {string} dir
 * @param {any} timeline
 * @param {string} work A temporary folder
 * @param {{signal?: AbortSignal, scale?: number, times?: number[]}} [options] `scale`: pixels of the picture for each pixel of
 *   the video. `times`: the seconds that will be drawn, to prepare only their clips
 */
export async function openStage(dir, timeline, work, {signal, scale = 1, times} = {}) {
  for (const s of timeline.scenes) {
    // A transition shows the clip of a scene a little before and after it.
    if (s.clip && (!times || times.some(t => t > s.a - 1 && t < s.b + 1))) {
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
  const drawer = page(dir);
  // The page lives in the engine; <base> makes the project's paths work in it.
  const url = pathToFileURL(drawer);
  const folders = {engine: pathToFileURL(ENGINE).href, frames: pathToFileURL(work).href};
  // Copies made by makevid 0.2 and before read them from the address.
  if (drawer !== join(ENGINE, "stage.html")) url.search = new URLSearchParams(folders).toString();
  const browser = await launchBrowser({args: ["--allow-file-access-from-files", ...OFFLINE]});
  const stop = () => browser.close().catch(() => {});
  signal?.addEventListener("abort", stop, {once: true});
  return {
    browser,
    /** A page with everything loaded, and `render`, which draws second t in it. */
    async page() {
      const page = await browser.newPage({
        viewport: {width, height},
        deviceScaleFactor: scale,
      });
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
      return {
        page,
        async render(t) {
          await page.evaluate(t => window.render(t), t);
          if (broken) throw broken;
        },
      };
    },
    async close() {
      signal?.removeEventListener("abort", stop);
      await stop();
    },
  };
}

/**
 * The page that draws a project: its own copy, if it has one (`makevid eject`).
 * @param {string} dir
 */
const page = dir => {
  const custom = join(dir, "stage.html");
  return existsSync(custom) ? custom : join(ENGINE, "stage.html");
};

/** The file of frame `i` of a list. */
const frame = i => `frame-${String(i).padStart(5, "0")}.jpg`;

/**
 * Draws moments of a timeline into `work`, as frame-00000.jpg and so on. Several pages share the
 * list: `window.render(t)` depends on `t` alone, so the order does not matter.
 * @param {string} dir
 * @param {any} timeline
 * @param {number[]} times In seconds
 * @param {string} work A temporary folder
 * @param {{progress?: (k: number) => void, signal?: AbortSignal, quality?: number, scale?: number, drawn?: (i: number) => void, badge?: (i: number) => string}} [options]
 *   `drawn` is called with the place in the list of each one that is ready. `badge` is what to write in the corner
 *   of each one
 */
async function draw(
  dir,
  timeline,
  times,
  work,
  {progress = () => {}, signal, quality = 95, scale, drawn = () => {}, badge} = {},
) {
  signal?.throwIfAborted();
  const stage = await openStage(dir, timeline, work, {signal, scale, times});
  try {
    let next = 0;
    let done = 0;
    const workers = Math.min(
      times.length,
      Number(process.env.MAKEVID_WORKERS) || Math.max(1, Math.min(8, availableParallelism())),
    );
    await Promise.all(
      Array.from({length: workers}, async () => {
        const {page, render} = await stage.page();
        while (next < times.length) {
          const i = next++;
          await render(times[i]);
          if (badge) {
            await page.evaluate(text => {
              document.querySelector("#badge")?.remove();
              const e = document.createElement("div");
              e.id = "badge";
              e.textContent = text;
              e.style.cssText =
                "position:absolute;z-index:9;left:28px;bottom:28px;padding:10px 28px 14px;border-radius:24px;background:#111;color:#fff;font:700 62px sans-serif";
              document.body.append(e);
            }, badge(i));
          }
          await shoot(page, {path: join(work, frame(i)), type: "jpeg", quality});
          drawn(i);
          progress(++done / times.length);
        }
      }),
    );
  } catch (error) {
    signal?.throwIfAborted();
    throw error;
  } finally {
    await stage.close();
  }
}

/**
 * Runs a job with a temporary folder, removed whatever happens.
 * @template T
 * @param {(work: string) => Promise<T>} job
 * @returns {Promise<T>}
 */
export async function inWorkFolder(job) {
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
 * @param {number[] | ((timeline: any) => number[])} [wanted] Up to 24, or how to choose them. Without them, the ones worth
 *   looking at
 * @param {string} [file]
 * @param {any} [video] Instead of the one in video.json
 * @param {AbortSignal} [signal]
 * @param {(i: number) => string} [badge] What to write on each one
 */
export const sheet = (dir, wanted, file = join(dir, "out", "preview.jpg"), video, signal, badge) =>
  inWorkFolder(async work => {
    const {timeline} = await plan(dir, video);
    const asked = typeof wanted === "function" ? wanted(timeline) : wanted;
    const times = (asked?.length ? asked : moments(timeline))
      .filter(t => t >= 0 && t <= timeline.seconds)
      .slice(0, 24);
    if (!times.length) throw new Error(`The video goes from 0 to ${timeline.seconds} s`);
    await draw(dir, timeline, times, work, {quality: 90, signal, badge});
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
 * The whole story before it is filmed: one frame of each scene, numbered and with its seconds.
 * @param {string} dir
 */
export const storyboard = dir =>
  inWorkFolder(async work => {
    const {timeline} = await plan(dir);
    const {scenes} = timeline;
    const times = scenes.map(settled);
    await draw(dir, timeline, times, work, {
      quality: 88,
      scale: 0.5,
      badge: i => `${i + 1}  ·  ${Math.round(scenes[i].length * 10) / 10} s`,
    });
    const wide = timeline.format === "horizontal";
    const columns = Math.min(scenes.length, wide ? 3 : timeline.format === "square" ? 4 : 5);
    const file = join(dir, "out", "storyboard.jpg");
    mkdirSync(dirname(file), {recursive: true});
    await ffmpeg([
      ...["-loglevel", "error", "-framerate", "1", "-i", join(work, "frame-%05d.jpg"), "-vf"],
      `scale=${wide ? 500 : 300}:-2,tile=${columns}x${Math.ceil(scenes.length / columns)}:padding=10:color=0x888888`,
      ...["-frames:v", "1", "-q:v", "3", file],
    ]);
    return {file, timeline};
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

/** What was heard in each song, by path, size and tempo: it does not change between renders. */
const heard = new Map();

/**
 * What a song is like: tempo, bars and where it opens up. See src/beats.js.
 * @param {string} path
 * @param {number} [bpm] When it is known
 */
export async function study(path, bpm) {
  const key = `${path} ${statSync(path).size} ${bpm}`;
  if (!heard.has(key)) {
    const [left, right] = await decode(path, {rate: LOW, seconds: 600});
    heard.set(
      key,
      analyse(
        left.map((y, i) => (y + right[i]) / 2),
        bpm,
      ),
    );
  }
  return heard.get(key);
}

/** The second of the user's song at which the video starts. */
async function starts(dir, timeline, music) {
  if (music.from !== undefined || !music.sync) return music.from ?? 0;
  const song = await study(join(dir, music.file), 60 / timeline.beat);
  return begin(song, {
    seconds: timeline.seconds,
    reveal: timeline.scenes.find(s => s.moment === "reveal")?.a,
  }).from;
}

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
    music.file &&
      decode(join(dir, music.file), {
        seconds,
        loop: true,
        from: await starts(dir, timeline, music),
      }),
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
  bed = await withClips(dir, timeline, bed);
  return said.length
    ? narrate(
        bed,
        said.map((s, i) => ({...s.voice, sound: sounds[i]})),
      )
    : bed;
}

/**
 * The sound of the videos of the user, over the music, which goes down while they sound.
 * @param {string} dir
 * @param {any} timeline
 * @param {Float32Array<ArrayBuffer>[]} bed
 */
async function withClips(dir, timeline, bed) {
  const loud = timeline.scenes.filter(s => s.type === "video" && s.volume > 0);
  if (!loud.length) return bed;
  const out = bed.map(ch => Float32Array.from(ch));
  for (const s of loud) {
    const speed = s.speed ?? 1;
    let sound;
    try {
      sound = await decode(join(dir, s.clip), {seconds: s.length * speed, from: s.from ?? 0});
    } catch {
      continue; // it has no sound
    }
    const start = Math.round(s.a * RATE);
    const n = Math.min(Math.round(s.length * RATE), out[0].length - start);
    const edge = 0.18 * RATE;
    for (const c of [0, 1]) {
      for (let i = 0; i < n; i++) {
        const k = Math.min(1, i / edge, (n - i) / edge);
        // At another speed the pitch moves with it, as on a tape.
        const own = (sound[c][Math.floor(i * speed)] ?? 0) * s.volume * k;
        out[c][start + i] = gentle(out[c][start + i] * (1 - 0.7 * s.volume * k) + own);
      }
    }
  }
  return out;
}

/**
 * Samples of the soundtrack, one file per version, to choose by ear.
 * @param {string} dir
 * @param {any[]} versions What changes in `music`
 * @param {number} [most] Seconds of each sample, around the moment it opens up. Default: all of it
 * @returns {Promise<{file: string, music: any, about: any}[]>} `about` is the piece in words
 */
export const hear = (dir, versions, most) =>
  inWorkFolder(async work => {
    const made = [];
    const script = versions.length && load(dir);
    for (const [i, version] of versions.entries()) {
      const video = Video.parse({
        ...structuredClone(script),
        music: {
          ...script.music,
          ...Object.fromEntries(["file", "from", "sync", "credit"].map(k => [k, undefined])),
          ...version,
        },
      });
      const {timeline} = await plan(dir, video);
      const about = describe(timeline, video.music);
      let sound = await soundtrack(dir, timeline, video.music);
      const heard = about ? loudness(sound, timeline) : null;
      if (most && most < timeline.seconds) {
        // Two thirds of it after the music opens up, or from where it is already in full.
        const top = about?.opensUpAt[0] ?? timeline.seconds * 0.3 + most / 3;
        const from = Math.max(0, Math.min(timeline.seconds - most, top - most / 3));
        sound = excerpt(sound, from, most);
      }
      made.push({
        file: await audio(
          sound,
          join(work, "a.wav"),
          join(dir, "out", `music-${i + 1}-${video.music.style ?? "drive"}.m4a`),
        ),
        music: {...version, seed: video.music.seed},
        about: about && {...about, loudness: heard},
      });
    }
    return made;
  });

/** A part of a sound, that comes in and goes away softly. */
const excerpt = (channels, from, seconds) =>
  channels.map(ch => {
    const part = ch.slice(from * RATE, (from + seconds) * RATE);
    const fade = 0.15 * RATE;
    return part.map((y, i) => y * Math.min(1, i / fade, (part.length - i) / fade));
  });

/** How loud each scene is, from 0 to 1, where 1 is the loudest one. */
function loudness(sound, {scenes}) {
  const [left] = sound;
  const levels = scenes.map(({a, b}) => {
    const part = left.subarray(Math.round(a * RATE), Math.round(b * RATE));
    return Math.sqrt(part.reduce((n, y) => n + y * y, 0) / (part.length || 1));
  });
  const most = Math.max(...levels) || 1;
  return levels.map(x => Math.round((x / most) * 100) / 100);
}

/**
 * Three versions of the music that do not sound alike, starting from what the video has.
 * @param {any} music `music` of video.json
 * @param {string} name Of the project: another one gets others
 */
export function suggestions(music, name) {
  const next = random(seedOf(`${name} ${music.style} ${music.seed}`));
  const all = Object.keys(STYLES);
  // Neighbours in energy and mode are the ones that fit the same subject.
  const from = STYLES[music.style] ?? STYLES.drive;
  const far = s =>
    Math.abs(STYLES[s].energy - (music.energy ?? from.energy)) * 2 +
    (STYLES[s].mode === (music.mode ?? from.mode) ? 0 : 0.3) +
    next() * 0.5;
  const others = all
    .filter(s => s !== (music.style === "none" ? undefined : (music.style ?? "drive")))
    .map(s => ({s, d: far(s)}))
    .sort((a, b) => a.d - b.d)
    .map(x => x.s);
  const seed = () => Math.floor(next() * 1e6);
  const {energy, mode} = music;
  return [
    {
      style: STYLES[music.style] ? music.style : "drive",
      ...(energy !== undefined && {energy}),
      ...(mode && {mode}),
      seed: seed(),
    },
    {style: others[0], seed: seed()},
    {style: others[1], seed: seed()},
  ];
}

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

/** Colours of the video as every player expects them. */
const BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];

/** What a scene has that is not seen: changing it does not draw it again. */
const UNSEEN = ["id", "moment", "sounds", "subtitles", "volume"];

/**
 * The scenes of a timeline as pieces of video: which frames each one has, and a key that changes
 * when something that is seen in them does.
 * @param {string} dir
 * @param {any} timeline
 * @param {any} how Size and quality
 * @returns {{key: string, frames: number[], from?: number, left?: number}[]} `frames`: their numbers in the video
 */
function pieces(dir, timeline, how) {
  const {fps, seconds, scenes} = timeline;
  const total = Math.round(seconds * fps);
  const hash = data => createHash("sha256").update(data).digest("hex");
  const files = new Map();
  const content = file => {
    if (!files.has(file)) files.set(file, hash(readFileSync(join(dir, file))));
    return files.get(file);
  };
  const theme = timeline.theme;
  const common = [
    how,
    hash(readFileSync(page(dir))),
    hash(readFileSync(join(ENGINE, "backdrops.js"))),
    hash(readFileSync(join(ENGINE, "graphics.js"))),
    hash(readFileSync(join(ENGINE, "collection.js"))),
    theme,
    [theme.logo, theme.pointer, theme.font, theme.mono]
      .flat()
      .filter(Boolean)
      .map(f => content(f.file ?? f)),
    timeline.layout,
    timeline.beat,
    fps,
    timeline.format,
    timeline.language,
    timeline.captions,
  ];
  const drawn = s => {
    if (!s) return null;
    const {voice, ...seen} = s;
    for (const k of UNSEEN) delete seen[k];
    const used = [
      s.image,
      s.clip,
      s.still,
      s.before?.image,
      s.after?.image,
      ...(s.images ?? []),
      ...(s.graphics ?? []).flatMap(g => [g.image, ...(g.images ?? [])]),
      ...(s.source?.images ?? []),
    ].filter(Boolean);
    return [seen, used.map(content), [s.backdrop, s.file].map(f => timeline.animations[f] ?? null)];
  };
  return scenes.map((s, i) => {
    const frames = [];
    for (let n = Math.ceil(s.a * fps - 1e-6); n < Math.min(total, s.b * fps - 1e-6); n++) {
      frames.push(n);
    }
    // The last scene has whatever rounding left over.
    if (i === scenes.length - 1)
      while ((frames.at(-1) ?? 0) < total - 1) frames.push(frames.at(-1) + 1);
    // A transition shows the neighbours too.
    const seen = [scenes[i - 1], s, scenes[i + 1]].map(drawn);
    // A bar of how much is left depends on the length of the whole video, and only it does.
    const whole = seen.some(x => x && JSON.stringify(x).includes('"timebar"')) ? seconds : 0;
    return {
      key: hash(JSON.stringify([common, seen, frames[0], frames.length, whole])).slice(0, 32),
      frames,
    };
  });
}

/**
 * The video, as an MP4 that plays everywhere: H.264, BT.709 and AAC.
 *
 * Each scene is encoded by itself and kept in the project's .cache, so a change in one of them, or
 * a render that was stopped, does not draw the others again.
 * @param {string} dir
 * @param {{file?: string, format?: string, draft?: boolean, progress?: (k: number) => void, signal?: AbortSignal}} [options]
 *   `format`: instead of the one of the script. `draft`: small and at 15 frames a second, to see
 *   it move before the real one
 * @returns {Promise<{file: string, timeline: any, video: any, scenes: number, reused: number}>}
 */
export const render = (dir, {file, format, draft = false, progress = () => {}, signal} = {}) =>
  inWorkFolder(async work => {
    const script = load(dir);
    const other = format && format !== script.format;
    const {video, timeline} = await plan(dir, other ? {...script, format} : script);
    const unfilmed = timeline.scenes.filter(s => s.sketch);
    if (unfilmed.length && !draft) {
      throw new Error(
        `Still to be filmed: ${unfilmed.map(s => `scenes[${s.index}] ("${s.sketch}")`).join(", ")}. Record them, or render a draft`,
      );
    }
    if (draft) timeline.fps = 15;
    const {fps, seconds} = timeline;
    const started = Date.now();
    const called = [basename(resolve(dir)), other && format, draft && "draft"].filter(Boolean);
    file ??= join(dir, "out", `${called.join("-")}.mp4`);
    mkdirSync(dirname(file), {recursive: true});

    const short = Math.min(timeline.layout.width, timeline.layout.height);
    const how = draft
      ? {scale: 480 / short, quality: 80, preset: "veryfast", crf: 27}
      : {scale: 1, quality: 95, preset: "medium", crf: 18};
    const cache = join(dir, ".cache", `${timeline.format}${draft ? "-draft" : ""}`);
    mkdirSync(cache, {recursive: true});
    const parts = pieces(dir, timeline, how).filter(p => p.frames.length);
    const kept = p => join(cache, `${p.key}.mp4`);
    const fresh = parts.filter(p => !existsSync(kept(p)));

    // The frames of the scenes that are missing, one list after the other.
    let from = 0;
    for (const p of fresh) {
      Object.assign(p, {from, left: p.frames.length});
      from += p.frames.length;
    }
    const owner = fresh.flatMap(p => p.frames.map(() => p));
    // Without the signal: a render that is stopped keeps the scenes that were already drawn.
    const encode = async p => {
      const partial = join(work, `${p.key}.mp4`);
      await ffmpeg([
        "-loglevel",
        "error",
        "-framerate",
        String(fps),
        "-start_number",
        String(p.from),
        "-i",
        join(work, "frame-%05d.jpg"),
        "-frames:v",
        String(p.frames.length),
        "-c:v",
        "libx264",
        "-preset",
        how.preset,
        "-crf",
        String(how.crf),
        "-pix_fmt",
        "yuv420p",
        "-vf",
        "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv",
        ...BT709,
        // The same clock in every piece, so that they join without a seam.
        "-video_track_timescale",
        "90000",
        partial,
      ]);
      for (let i = 0; i < p.frames.length; i++) rmSync(join(work, frame(p.from + i)));
      // It appears whole or not at all, whatever happens in between.
      copyFileSync(partial, `${kept(p)}.new`);
      renameSync(`${kept(p)}.new`, kept(p));
    };
    // One at a time: the pages that draw need the processor too.
    let encoding = Promise.resolve();
    const queue = p => {
      encoding = encoding.then(() => encode(p));
      encoding.catch(() => {}); // it is awaited, and reported, below
    };
    if (fresh.length) {
      await draw(
        dir,
        timeline,
        fresh.flatMap(p => p.frames.map(n => n / fps)),
        work,
        {
          signal,
          scale: how.scale,
          quality: how.quality,
          progress: k => progress(k * 0.9),
          drawn: i => {
            if (!--owner[i].left) queue(owner[i]);
          },
        },
      ).catch(async error => {
        // What was already whole is kept for the next time.
        await encoding.catch(() => {});
        throw error;
      });
      await encoding;
    }

    const wav = join(work, "sound.wav");
    writeWav(wav, await soundtrack(dir, timeline, video.music));
    progress(0.95);
    const list = join(work, "parts.txt");
    writeFileSync(
      list,
      parts
        .map((p, i) => {
          copyFileSync(kept(p), join(work, `part-${i}.mp4`));
          return `file part-${i}.mp4\n`;
        })
        .join(""),
    );
    const partial = join(work, "video.mp4");
    await ffmpeg(
      [
        "-loglevel",
        "error",
        "-f",
        "concat",
        "-i",
        list,
        "-i",
        wav,
        "-map",
        "0:v",
        "-map",
        "1:a",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        draft ? "128k" : "192k",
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
    // In another shape the seconds are the same; what the user will speak of is this one.
    remember(dir, timeline, JSON.parse(readFileSync(join(dir, "video.json"), "utf8")));
    // Pieces of older versions are not needed any more.
    const used = new Set(parts.map(p => `${p.key}.mp4`));
    for (const f of readdirSync(cache)) if (!used.has(f)) rmSync(join(cache, f), {force: true});
    // Only a whole render says how fast this computer is.
    if (!draft && fresh.length === parts.length) {
      learn(timeline, Date.now() - started, statSync(file).size);
    }
    progress(1);
    return {
      file,
      timeline,
      video,
      scenes: parts.length,
      reused: parts.length - fresh.length,
    };
  });

/**
 * Everything to publish: the MP4, in one or more formats, a cover for each, the text of the post
 * and, when there is a voice with its text, an .srt.
 * @param {string} dir
 * @param {{formats?: string[], progress?: (k: number) => void, signal?: AbortSignal}} [options]
 * @returns {Promise<{file: string, files: string[], timeline: any, video: any, scenes: number, reused: number}>} `file` is the first MP4
 */
export async function deliver(dir, {formats, progress = () => {}, signal} = {}) {
  const wanted = formats?.length ? [...new Set(formats)] : [load(dir).format];
  const files = [];
  let first;
  for (const [i, format] of wanted.entries()) {
    const made = await render(dir, {
      format,
      signal,
      progress: k => progress((i + k * 0.97) / wanted.length),
    });
    first ??= made;
    files.push(made.file);
    const picture = made.file.replace(/\.mp4$/, ".jpg");
    await inWorkFolder(async work => {
      await draw(dir, made.timeline, [cover(made.timeline, made.video.cover)], work, {signal});
      renameOrCopy(join(work, frame(0)), picture);
    });
    files.push(picture);
    progress((i + 1) / wanted.length);
  }
  const name = join(dir, "out", basename(resolve(dir)));
  const srt = subtitlesOf(first.timeline);
  if (srt) {
    writeFileSync(`${name}.srt`, srt);
    files.push(`${name}.srt`);
  }
  const {post, music} = first.video;
  // Without its credit, a song that asks for one cannot be used.
  const credit = music.file && music.credit && line(music.credit);
  if (post || credit) {
    const tags = (post?.hashtags ?? []).map(t => `#${t}`).join(" ");
    writeFileSync(`${name}.txt`, `${[post?.text, credit, tags].filter(Boolean).join("\n\n")}\n`);
    files.push(`${name}.txt`);
  }
  return {...first, files};
}

/** The voices of a timeline as an .srt, or nothing when they have no text. */
function subtitlesOf({scenes}) {
  const time = s => {
    const ms = Math.round(s * 1000);
    const two = n => String(Math.floor(n)).padStart(2, "0");
    return `${two(ms / 3.6e6)}:${two((ms / 6e4) % 60)}:${two((ms / 1000) % 60)},${String(ms % 1000).padStart(3, "0")}`;
  };
  return scenes
    .flatMap(s =>
      (s.subtitles ?? []).map(g => ({
        from: s.a + g.from,
        to: s.a + g.to,
        text: g.words.map((w, i) => (i && w.space ? " " : "") + w.text).join(""),
      })),
    )
    .map((g, i) => `${i + 1}\n${time(g.from)} --> ${time(g.to)}\n${g.text}\n`)
    .join("\n");
}

/**
 * Several versions of a video on one image, one row each, to choose by looking. Nothing is saved.
 * @param {string} dir
 * @param {{name: string, edits?: any[], video?: any}[]} versions Changes over the current script, or another one
 * @param {{count?: number, signal?: AbortSignal}} [options] Moments of each one
 * @returns {Promise<{file: string, rows: {name: string, times: number[], timeline: any}[]}>}
 */
export const board = (dir, versions, {count = 6, signal} = {}) =>
  inWorkFolder(async work => {
    const path = join(dir, "video.json");
    const now = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
    const rows = [];
    for (const [i, v] of versions.entries()) {
      if (!v.video && !now)
        throw new Error(`${v.name} has edits, and there is no video to edit yet`);
      let made;
      try {
        const data = v.video ?? edit(now, v.edits ?? []);
        made = await plan(dir, Video.parse(data));
      } catch (error) {
        throw new Error(`${v.name}: ${explain(error, v.video)}`);
      }
      const {timeline} = made;
      const all = moments(timeline);
      // Spread over the whole video, the first and the last included.
      const times = [
        ...new Set(
          Array.from({length: Math.min(count, all.length)}, (_, k) =>
            Math.round((k * (all.length - 1)) / Math.max(1, Math.min(count, all.length) - 1)),
          ),
        ),
      ].map(k => all[k]);
      const own = join(work, String(i));
      mkdirSync(own);
      await draw(dir, timeline, times, own, {quality: 88, signal, scale: 0.4});
      await ffmpeg([
        "-loglevel",
        "error",
        "-framerate",
        "1",
        "-i",
        join(own, "frame-%05d.jpg"),
        "-vf",
        `scale=256:-2,tile=${count}x1:padding=6:color=0x888888`,
        "-frames:v",
        "1",
        "-q:v",
        "3",
        join(work, `row-${i}.jpg`),
      ]);
      rows.push({name: v.name, times, timeline});
    }
    const file = join(dir, "out", "versions.jpg");
    mkdirSync(dirname(file), {recursive: true});
    await ffmpeg([
      "-loglevel",
      "error",
      ...rows.flatMap((_, i) => ["-i", join(work, `row-${i}.jpg`)]),
      "-filter_complex",
      `${rows.map((_, i) => `[${i}]pad=iw:ih+14:0:0:0x888888[r${i}]`).join(";")};${rows.map((_, i) => `[r${i}]`).join("")}${rows.length > 1 ? `vstack=inputs=${rows.length}` : "null"}`,
      "-frames:v",
      "1",
      "-q:v",
      "3",
      file,
    ]);
    return {file, rows};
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
