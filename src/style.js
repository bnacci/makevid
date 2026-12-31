// The user's own colours, fonts and logo.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import {execFileSync} from "node:child_process";
import {homedir} from "node:os";
import {basename, extname, join, resolve} from "node:path";
import {download} from "./deps.js";

/** The only files that can be added to a project. */
export const KINDS =
  /^\.(svg|png|jpe?g|hei[cf]|webp|gif|mp4|m4v|mov|mkv|webm|avi|mp3|wav|m4a|aac|ogg|flac|woff2?|ttf|otf)$/i;

/** Whether a file name is that of a font. */
export const isFont = file => /\.(woff2?|ttf|otf)$/i.test(file);

/**
 * The file that a user means, with ~ for their folder.
 * @param {string} from
 */
export function localPath(from) {
  const path = resolve(from.replace(/^~(?=[\\/])/, homedir()));
  if (!existsSync(path) || !statSync(path).isFile()) throw new Error(`${path} does not exist`);
  return path;
}

/**
 * Copies a file, from this computer or an address, into the project's assets.
 * @param {string} dir
 * @param {string} from A path or an address
 * @param {string} [name] How to call it
 * @returns {Promise<string>} Its path inside the project
 */
export async function bring(dir, from, name) {
  const folder = join(dir, "assets");
  const remote = /^https?:\/\//i.test(from);
  const file = (
    name ?? basename(remote ? decodeURIComponent(new URL(from).pathname) : from)
  ).replace(/[^\w.-]/g, "-");
  if (!KINDS.test(extname(file))) {
    throw new Error(
      "Only images, videos, audio and fonts can be added; give a name with the extension",
    );
  }
  const to = join(folder, file);
  if (remote) {
    const data = await download(from);
    mkdirSync(folder, {recursive: true});
    writeFileSync(to, data);
  } else {
    const path = localPath(from);
    mkdirSync(folder, {recursive: true});
    if (/\.hei[cf]$/i.test(file)) return photo(path, folder, file);
    if (path !== to) copyFileSync(path, to);
  }
  return `assets/${file}`;
}

/** An iPhone photo as a JPEG. Only macOS can open them without another program. */
function photo(path, folder, file) {
  if (process.platform !== "darwin") {
    throw new Error(
      `${basename(path)} is an iPhone photo (HEIC), which only a Mac converts by itself. Ask the user for a JPEG: sent by e-mail or exported, it becomes one`,
    );
  }
  const jpeg = file.replace(/\.hei[cf]$/i, ".jpg");
  execFileSync("sips", ["-s", "format", "jpeg", path, "--out", join(folder, jpeg)], {
    stdio: "ignore",
  });
  return `assets/${jpeg}`;
}

/** The name of a font family as part of a file name. */
const slugOf = name =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/[^\w-]/g, "x");

/**
 * A family of Google Fonts by its name, saved so that the video never depends on the network.
 * @param {string} dir
 * @param {string} family
 * @returns {Promise<{file: string, weight: number}[]>}
 */
export async function googleFont(dir, family) {
  const clean = family.trim().replace(/\s+/g, " ");
  if (!/^[\p{L}\p{N} ]{2,60}$/u.test(clean)) {
    throw new Error(`"${family}" is not the name of a font family`);
  }
  let css;
  // Without a browser's User-Agent, Google answers with whole files, every language included.
  for (const weights of [":wght@500;700", ":wght@400;700", ""]) {
    try {
      css = String(
        await download(
          `https://fonts.googleapis.com/css2?family=${encodeURIComponent(clean)}${weights}`,
        ),
      );
      break;
    } catch (error) {
      if (!/answered 4/.test(error.message)) throw error;
    }
  }
  if (!css) {
    throw new Error(
      `Google Fonts has no "${clean}". Check the name, or ask the user for the font file`,
    );
  }
  const faces = [
    ...css.matchAll(
      /font-weight:\s*(\d+)[\s\S]*?url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.(ttf|otf|woff2?))\)/g,
    ),
  ];
  if (!faces.length) throw new Error(`Google Fonts did not send "${clean}"`);
  const slug = slugOf(clean);
  // All or none: half a family would later pass for the whole one.
  const files = await Promise.all(
    faces.slice(0, 2).map(async ([, weight, url, extension]) => ({
      file: `assets/${slug}-${weight}.${extension}`,
      weight: Number(weight),
      data: await download(url),
    })),
  );
  mkdirSync(join(dir, "assets"), {recursive: true});
  return files.map(({file, weight, data}) => {
    writeFileSync(join(dir, file), data);
    return {file, weight};
  });
}

/**
 * theme.font and theme.mono: a family's name becomes its files, downloaded only the first time.
 * Anything else is returned as it is.
 * @param {string} dir
 * @param {any} value
 */
export async function family(dir, value) {
  if (
    typeof value !== "string" ||
    isFont(value) ||
    /[\\/]/.test(value) ||
    existsSync(join(dir, value))
  ) {
    return value;
  }
  const folder = join(dir, "assets");
  const pattern = new RegExp(`^${slugOf(value)}-(\\d{3})\\.(?:woff2?|ttf|otf)$`);
  const saved = existsSync(folder)
    ? readdirSync(folder)
        .flatMap(f => {
          const m = f.match(pattern);
          return m ? [{file: `assets/${f}`, weight: Number(m[1])}] : [];
        })
        .sort((a, b) => a.weight - b.weight)
    : [];
  return saved.length ? saved : googleFont(dir, value);
}

/**
 * A font as a user gives it: file, address or family name.
 * @param {string} dir
 * @param {string} value
 */
export async function font(dir, value) {
  const local = value.replace(/^~(?=[\\/])/, homedir());
  if (/^https?:\/\//i.test(value) || isFont(value) || existsSync(local)) {
    const file = await bring(dir, value);
    if (!isFont(file)) throw new Error(`${value} is not a font (woff2, woff, ttf or otf)`);
    return file;
  }
  return googleFont(dir, value);
}

/** Where the user's choices are kept, apart from the script. */
const stylePath = dir => join(dir, "style.json");

/**
 * The colours, fonts and logo that the user chose for this project.
 * @param {string} dir
 * @returns {Record<string, any>}
 */
export const chosen = dir =>
  existsSync(stylePath(dir)) ? JSON.parse(readFileSync(stylePath(dir), "utf8")) : {};

/**
 * Saves them.
 * @param {string} dir
 * @param {any} style
 */
export function keep(dir, style) {
  mkdirSync(dir, {recursive: true});
  writeFileSync(stylePath(dir), JSON.stringify(style, null, 2) + "\n");
}
