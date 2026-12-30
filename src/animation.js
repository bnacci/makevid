// Animations that an agent writes for one video: a file with draw(ctx, s),
// drawn frame by frame in the page. Checked before it is kept, and shown.
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {Script} from "node:vm";
import {sheet} from "./render.js";
import {Video} from "./spec.js";

/** Characters an animation can have. */
const MOST = 60_000;

/** Milliseconds it has to draw its sample. */
const LIMIT = Number(process.env.MAKEVID_ANIMATION_LIMIT) || 60_000;

/**
 * Refuses, with the reason, what cannot be an animation, before drawing anything.
 * @param {string} code
 */
export function inspect(code) {
  if (code.length > MOST) {
    throw new Error(`The animation has ${code.length} characters; the most is ${MOST}`);
  }
  try {
    new Script(`(function(){${code}\n})`);
  } catch (error) {
    throw new Error(
      `The animation is not valid JavaScript: ${error.message}. It is a plain script: no import, export or TypeScript`,
    );
  }
  if (!/\bdraw\b/.test(code)) throw new Error("The animation needs a function called draw(ctx, s)");
}

/**
 * Six moments of an animation alone, with the look of the project.
 * @param {string} dir
 * @param {string} file
 * @param {any} [options] {as: scene or backdrop, data, images, seconds, background, title}
 */
export async function sketch(
  dir,
  file,
  {as = "scene", data, images, seconds = 4, background, title} = {},
) {
  const path = join(dir, "video.json");
  const now = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
  const look = {
    type: as === "scene" ? "animation" : "text",
    seconds,
    ...(background && {background}),
    ...(title && {title}),
    ...(as === "scene"
      ? {file, ...(data && {data}), ...(images && {images})}
      : {title: title ?? "Title", backdrop: file}),
  };
  const video = Video.parse({
    format: now.format,
    fps: now.fps,
    bpm: now.bpm,
    safe: now.safe,
    language: now.language,
    theme: now.theme,
    scenes: [look],
  });
  const limit = AbortSignal.timeout(LIMIT);
  return sheet(
    dir,
    [0.05, 0.2, 0.4, 0.6, 0.8, 0.97].map(k => Math.round(k * seconds * 100) / 100),
    join(dir, "out", `${file.split("/").at(-1).replace(/\.js$/, "")}.jpg`),
    video,
    limit,
  ).catch(error => {
    if (limit.aborted) {
      throw new Error(
        `${file} did not finish drawing in ${LIMIT / 1000} s. Look for a loop that never ends, or draw less`,
      );
    }
    throw error;
  });
}

/**
 * Keeps an animation only if it can be drawn. Otherwise the one that was there stays.
 * @param {string} dir
 * @param {string} name
 * @param {string} code
 * @param {any} [options] The ones of `sketch`
 */
export async function animate(dir, name, code, options) {
  inspect(code);
  const file = `animations/${name}.js`;
  const path = join(dir, file);
  const aside = `${path}.previous`;
  const had = existsSync(path);
  mkdirSync(join(dir, "animations"), {recursive: true});
  if (had) renameSync(path, aside);
  writeFileSync(path, code);
  try {
    return {name: file, ...(await sketch(dir, file, options))};
  } catch (error) {
    rmSync(path, {force: true});
    if (had) renameSync(aside, path);
    throw error;
  } finally {
    rmSync(aside, {force: true});
  }
}
