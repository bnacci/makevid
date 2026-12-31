// What the user has for the video: their pictures, videos, music, logo and fonts. Asking for it is
// the first question of every video, and this is what brings it in and says what each file is for.
import {existsSync, mkdirSync, readdirSync, readFileSync, statSync} from "node:fs";
import {homedir} from "node:os";
import {basename, extname, join, resolve} from "node:path";
import {brief, write} from "./brief.js";
import {inWorkFolder, study} from "./render.js";
import {bring, isFont, KINDS} from "./style.js";
import {ffmpeg, probe} from "./tools.js";

/** Files that one call takes: more than this is a folder given by mistake. */
const MOST = 60;

const PICTURE = /\.(svg|png|jpe?g|webp|gif|hei[cf])$/i;
const SOUND = /\.(mp3|wav|m4a|aac|ogg|flac)$/i;

/** Where the user can leave files for a project, without writing a path. */
export const inbox = dir => join(dir, "inbox");

/** The files of a folder that can be in a video, without the hidden ones. */
const inside = folder =>
  readdirSync(folder, {withFileTypes: true})
    .filter(f => f.isFile() && !f.name.startsWith("."))
    .map(f => join(folder, f.name))
    .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));

/**
 * The files waiting in the inbox that are not in the project yet.
 * @param {string} dir
 * @returns {string[]}
 */
export function waiting(dir) {
  if (!existsSync(inbox(dir))) return [];
  return inside(inbox(dir)).filter(path => {
    const kept = join(dir, "assets", clean(path));
    return KINDS.test(extname(path)) && !(existsSync(kept) && same(path, kept));
  });
}

/** The name that a file has in the project. */
const clean = path => basename(path).replace(/[^\w.-]/g, "-");

/** Whether two files have the same content. */
const same = (a, b) =>
  statSync(a).size === statSync(b).size && readFileSync(a).equals(readFileSync(b));

/**
 * How a photo has to be turned, from its EXIF: phones save them lying down with a note.
 * @param {Buffer} data
 * @returns {number} From 1, as it is, to 8
 */
export function orientation(data) {
  if (data.readUInt16BE(0) !== 0xffd8) return 1;
  let at = 2;
  while (at + 10 < data.length && data[at] === 0xff) {
    const size = data.readUInt16BE(at + 2);
    if (data[at + 1] === 0xe1 && data.toString("latin1", at + 4, at + 8) === "Exif") {
      const start = at + 10;
      const little = data.toString("latin1", start, start + 2) === "II";
      const end = Math.min(data.length, at + 2 + size);
      const two = i => (i + 2 > end ? 0 : little ? data.readUInt16LE(i) : data.readUInt16BE(i));
      const four = i => (i + 4 > end ? 0 : little ? data.readUInt32LE(i) : data.readUInt32BE(i));
      const table = start + four(start + 4);
      for (let i = 0; i < two(table); i++) {
        if (two(table + 2 + i * 12) === 0x0112) {
          const found = two(table + 10 + i * 12);
          return found >= 1 && found <= 8 ? found : 1;
        }
      }
      return 1;
    }
    if (data[at + 1] === 0xda) break;
    at += 2 + size;
  }
  return 1;
}

/** The ffmpeg filter that turns a photo as its EXIF says. */
const TURNS = {
  2: "hflip,",
  3: "hflip,vflip,",
  4: "vflip,",
  5: "transpose=0,",
  6: "transpose=1,",
  7: "transpose=3,",
  8: "transpose=2,",
};

/** How a picture or a video stands. */
const stands = (w, h) =>
  Math.abs(w / h - 1) < 0.08 ? "square" : w > h ? "horizontal" : "vertical";

/**
 * What a file of the project is, and what it is good for.
 * @param {string} dir
 * @param {string} file
 */
async function describe(dir, file) {
  const path = join(dir, file);
  if (isFont(file)) return {file, kind: "font", use: "set_style with `font`"};
  if (/\.svg$/i.test(file)) {
    return {file, kind: "drawing", use: "set_style with `logo`, or an `image`"};
  }
  const {width = 0, height = 0, seconds, audio} = await probe(path);
  if (SOUND.test(file)) {
    if (!audio) throw new Error("there is no sound in it, or it cannot be read");
    if (seconds && seconds < 8) {
      return {
        file,
        kind: "sound",
        seconds,
        use: `an effect: sounds: [{"at": 1, "sound": "${file}"}]`,
      };
    }
    const {steady, bpm, rises} = await study(path);
    return {
      file,
      kind: "music or voice",
      seconds,
      ...(steady && {bpm}),
      ...(rises.length && {opensUpAt: rises.map(r => Math.round(r.at * 10) / 10)}),
      use: `if it is a song: ${JSON.stringify({...(steady && {bpm}), music: {file, sync: true}})}. If somebody speaks: \`voice\` in a scene (topic sound)`,
    };
  }
  if (!width) throw new Error("it cannot be read: it may be damaged");
  if (PICTURE.test(file)) {
    const turned = /\.jpe?g$/i.test(file) ? orientation(readFileSync(path)) : 1;
    const [w, h] = turned > 4 ? [height, width] : [width, height];
    const small = Math.max(w, h) < 700;
    return {
      file,
      kind: "picture",
      width: w,
      height: h,
      stands: stands(w, h),
      turned,
      use: /logo|brand|marca|icon/i.test(file)
        ? "set_style with `logo`, if it is the logo"
        : small
          ? "small: in the grid or the stack of `photos`, in an `animation` or as the `image` of a graphic, not over the whole frame"
          : "a scene `image`, or several in `photos`. If it is of the product's screen, `image` in a `screen`",
    };
  }
  return {
    file,
    kind: "video",
    width,
    height,
    stands: stands(width, height),
    seconds,
    sound: audio,
    use: `a scene {"type": "video", "clip": "${file}"}${audio ? ', with "volume": 1 for its own sound to be heard' : ""}. If it is a recording of the product's screen, \`clip\` in a \`screen\``,
  };
}

/** One picture with all that can be seen, in the order of the list, for the agent to look at. */
async function contact(dir, list) {
  const seen = list.filter(f => f.width).slice(0, 24);
  if (!seen.length) return undefined;
  const to = join(dir, "out", "material.jpg");
  mkdirSync(join(dir, "out"), {recursive: true});
  await inWorkFolder(async work => {
    await Promise.all(
      seen.map((f, i) =>
        ffmpeg([
          ...["-loglevel", "error"],
          // From the first third: videos often start in black.
          ...(f.kind === "video" ? ["-ss", String((f.seconds ?? 0) / 3)] : ["-noautorotate"]),
          ...["-i", join(dir, f.file), "-frames:v", "1", "-vf"],
          `${TURNS[f.turned] ?? ""}scale=360:360:force_original_aspect_ratio=decrease,pad=360:360:-1:-1:color=0x888888`,
          ...["-pix_fmt", "yuvj420p", join(work, `seen-${String(i).padStart(3, "0")}.jpg`)],
        ]),
      ),
    );
    const columns = Math.min(4, seen.length);
    await ffmpeg([
      ...["-loglevel", "error", "-framerate", "1", "-i", join(work, "seen-%03d.jpg"), "-vf"],
      `tile=${columns}x${Math.ceil(seen.length / columns)}:padding=8:color=0x444444`,
      ...["-frames:v", "1", "-q:v", "3", "-y", to],
    ]);
  });
  return {file: to, shown: seen.map(f => f.file)};
}

/**
 * Brings files into a project and says what each one is.
 * @param {string} dir
 * @param {string[]} [sources] Files, folders or addresses. Without them, what is in the inbox
 * @param {string} [name] What to call it, when it is only one
 * @returns {Promise<{files: any[], left: string[], sheet?: {file: string, shown: string[]}}>}
 *   `left`: the ones that could not be used, with the reason
 */
export async function gather(dir, sources, name) {
  const from = sources?.length ? sources : [inbox(dir)];
  const paths = from.flatMap(source => {
    if (/^https?:\/\//i.test(source)) return [source];
    const path = resolve(source.replace(/^~(?=[\\/]|$)/, homedir()));
    if (!existsSync(path) || !statSync(path).isDirectory()) return [source];
    return inside(path);
  });
  if (!paths.length) {
    throw new Error(
      `There are no files in ${from.join(", ")}. Ask the user for the path, or to put them in ${inbox(dir)}`,
    );
  }
  if (paths.length > MOST) {
    throw new Error(`${paths.length} files are too many: ask which ones, up to ${MOST}`);
  }
  const files = [];
  const left = [];
  const taken = new Map();
  for (const path of paths) {
    try {
      // Two phones call their photos the same: the second does not erase the first.
      let to = name;
      const called = path.startsWith("http") ? "" : clean(path);
      if (called && !name) {
        const times = taken.get(called) ?? 0;
        taken.set(called, times + 1);
        const end = extname(called);
        if (times) to = `${called.slice(0, -end.length || undefined)}-${times + 1}${end}`;
      }
      files.push(await describe(dir, await bring(dir, path, to)));
    } catch (error) {
      // One bad file does not stop the others, but alone it is the answer.
      if (paths.length === 1) throw error;
      left.push(`${basename(path)}: ${error.message}`);
    }
  }
  const sheet = await contact(dir, files);
  if (files.length) {
    const now = brief(dir);
    if (!now.material) {
      write(dir, {
        ...now,
        material: `Sent ${files.map(f => basename(f.file)).join(", ")}`.slice(0, 500),
      });
    }
  }
  return {files: files.map(({turned, ...f}) => f), left, ...(sheet && {sheet})};
}

/**
 * The question that comes before anything else.
 * @param {string} [dir] The project, when it is known
 */
export const question = dir =>
  `Do you have pictures, videos, music, a logo or anything else that should be in the video? Send me the files or their paths${dir ? `, or put them in ${inbox(dir)}` : ""}. If not, I go on without.`;

/**
 * Nothing when the user has already answered; otherwise what the agent has to do first. It also
 * makes the folder that the question names.
 * @param {string} dir
 */
export function unasked(dir) {
  if (brief(dir).material) return "";
  mkdirSync(inbox(dir), {recursive: true});
  const there = waiting(dir);
  return there.length
    ? `The user left ${there.length} ${there.length === 1 ? "file" : "files"} in ${inbox(dir)}: ${there.map(f => basename(f)).join(", ")}. Bring them with add_file, without \`from\`, and look at them first.`
    : `First ask the user this, in their language, and wait for the answer: "${question(dir)}" Then write it with brief, in \`material\`, in their words; files they send go in with add_file. If they already said it in this conversation, do not ask again: write it.`;
}
