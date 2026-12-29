// The user's own colours, fonts and logo.
import {copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {homedir} from "node:os";
import {basename, extname, join, resolve} from "node:path";
import {download} from "./deps.js";

const KINDS = /^\.(svg|png|jpe?g|webp|gif|mp4|mov|mkv|webm|avi|mp3|wav|m4a|aac|ogg|flac|woff2?|ttf|otf)$/i;
export const isFont = file => /\.(woff2?|ttf|otf)$/i.test(file);

/** Copies a file, from this computer or an address, into the project's assets. */
export async function bring(dir, from, name) {
  const folder = join(dir, "assets"), remote = /^https?:\/\//i.test(from);
  const file = (name ?? basename(remote ? decodeURIComponent(new URL(from).pathname) : from)).replace(/[^\w.-]/g, "-");
  if (!KINDS.test(extname(file))) throw new Error("Only images, videos, audio and fonts can be added; give a name with the extension");
  const to = join(folder, file);
  if (remote) {
    const data = await download(from);
    mkdirSync(folder, {recursive: true});
    writeFileSync(to, data);
  } else {
    const path = resolve(from.replace(/^~(?=[\\/])/, homedir()));
    if (!existsSync(path) || !statSync(path).isFile()) throw new Error(`${path} does not exist`);
    mkdirSync(folder, {recursive: true});
    if (path !== to) copyFileSync(path, to);
  }
  return `assets/${file}`;
}

/** A family of Google Fonts by its name, saved so that the video never depends on the network. */
export async function googleFont(dir, family) {
  const clean = family.trim().replace(/\s+/g, " ");
  if (!/^[\p{L}\p{N} ]{2,60}$/u.test(clean)) throw new Error(`"${family}" is not the name of a font family`);
  let css;
  // Without a browser's User-Agent, Google answers with whole files, every language included.
  for (const weights of [":wght@500;700", ":wght@400;700", ""]) {
    try { css = String(await download(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(clean)}${weights}`)); break; }
    catch (error) { if (!/answered 4/.test(error.message)) throw error; }
  }
  if (!css) throw new Error(`Google Fonts has no "${clean}". Check the name, or ask the user for the font file`);
  const faces = [...css.matchAll(/font-weight:\s*(\d+)[\s\S]*?url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.(ttf|otf|woff2?))\)/g)];
  if (!faces.length) throw new Error(`Google Fonts did not send "${clean}"`);
  const slug = clean.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/[^\w-]/g, "x");
  return Promise.all(faces.slice(0, 2).map(async ([, weight, url, extension]) => ({file: await bring(dir, url, `${slug}-${weight}.${extension}`), weight: Number(weight)})));
}

/** A font as a user gives it: file, address or family name. */
export async function font(dir, value) {
  const local = value.replace(/^~(?=[\\/])/, homedir());
  if (/^https?:\/\//i.test(value) || isFont(value) || existsSync(local)) {
    const file = await bring(dir, value);
    if (!isFont(file)) throw new Error(`${value} is not a font (woff2, woff, ttf or otf)`);
    return file;
  }
  return googleFont(dir, value);
}

const stylePath = dir => join(dir, "style.json");
export const chosen = dir => (existsSync(stylePath(dir)) ? JSON.parse(readFileSync(stylePath(dir), "utf8")) : {});
export function keep(dir, style) {
  mkdirSync(dir, {recursive: true});
  writeFileSync(stylePath(dir), JSON.stringify(style, null, 2) + "\n");
}
