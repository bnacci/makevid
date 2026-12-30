// The programs makevid needs and does not bring. Each one says what it is, how
// big it is and where it comes from, because nothing here is installed before
// the user allows it.
import {createHash} from "node:crypto";
import {spawn} from "node:child_process";
import {chmodSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {homedir} from "node:os";
import {dirname, join} from "node:path";
import {gunzipSync, inflateRawSync} from "node:zlib";
import {home} from "./spec.js";

const require = createRequire(import.meta.url);

/** The extension of programs on this system. */
const exe = process.platform === "win32" ? ".exe" : "";

/** Where the programs that makevid downloads are, and their paths. */
export const toolsDir = () => join(home(), ".tools");
export const ownFfmpeg = () => join(toolsDir(), `ffmpeg${exe}`);
export const ownAdb = () => join(toolsDir(), "platform-tools", `adb${exe}`);
export const ownIdb = () => join(homedir(), ".local", "bin", "idb");

/** Thrown by whatever cannot go on without one of the programs below. */
export class Missing extends Error {
  /**
   * @param {string} name Key of DEPS
   * @param {string} [detail]
   */
  constructor(name, detail) {
    super(detail ?? `${DEPS[name].title} is missing`);
    this.dependency = name;
  }
}

// Pinned: a file that is not exactly this one is thrown away.
const FFMPEG = "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/";
const FFMPEG_SHA256 = {
  "linux-x64": "bfe8a8fc511530457b528c48d77b5737527b504a3797a9bc4866aeca69c2dffa",
  "linux-arm64": "754a678672298bc68156adff58aa7385a592c2b30b1d0ae8750c45c915c4bac0",
  "darwin-x64": "929b375c1182d956c51f7ac25e0b2b0411fb01f6f407aa15c9758efeb4242106",
  "darwin-arm64": "8923876afa8db5585022d7860ec7e589af192f441c56793971276d450ed3bbfa",
  "win32-x64": "8883a3dffbd0a16cf4ef95206ea05283f78908dbfb118f73c83f4951dcc06d77",
};

/**
 * By package manager: [name, command that installs, command to run before].
 * @type {[string, string[], string[]?][]}
 */
const LINUX = [
  ["apt-get", ["apt-get", "install", "-y", "xdotool", "imagemagick"], ["apt-get", "update"]],
  ["dnf", ["dnf", "install", "-y", "xdotool", "ImageMagick"]],
  ["pacman", ["pacman", "-S", "--noconfirm", "xdotool", "imagemagick"]],
  ["zypper", ["zypper", "--non-interactive", "install", "xdotool", "ImageMagick"]],
];
const linuxPackages = () =>
  LINUX.find(([name]) => ["/usr/bin", "/bin", "/usr/sbin"].some(d => existsSync(join(d, name))));

/**
 * Each program, with what the user needs to know to say yes, and how to install it.
 * @type {Record<string, {title: string, why: string, size: string, from: string, to: string, install: (progress: (k: number) => void) => Promise<any>}>}
 */
export const DEPS = {
  browser: {
    title: "Chromium",
    why: "to open and film websites and to draw the video",
    size: "about 360 MB (700 MB on disk)",
    from: "Playwright's official downloads",
    to: "Playwright's folder of browsers",
    install: progress =>
      command(
        process.execPath,
        [
          join(dirname(require.resolve("playwright/package.json")), "cli.js"),
          "install",
          "chromium",
        ],
        text => {
          const p = text.match(/(\d+)%/g)?.at(-1);
          if (p) progress(parseInt(p) / 100);
        },
      ),
  },
  ffmpeg: {
    title: "ffmpeg",
    why: "to write the MP4",
    size: "about 30 MB",
    from: "github.com/eugeneware/ffmpeg-static (GPL license)",
    to: "makevid's own folder, .tools",
    async install(progress) {
      const key = `${process.platform}-${process.arch}`;
      const hash = FFMPEG_SHA256[key];
      if (!hash) {
        throw new Error(
          `There is no ffmpeg to download for ${key}: install it with the system's package manager`,
        );
      }
      const packed = await download(`${FFMPEG}ffmpeg-${key}.gz`, progress);
      if (createHash("sha256").update(packed).digest("hex") !== hash) {
        throw new Error("The ffmpeg that arrived is not the expected file, so it was thrown away");
      }
      place(ownFfmpeg(), gunzipSync(packed));
    },
  },
  adb: {
    title: "Android platform-tools (adb)",
    why: "to film Android apps",
    size: "about 10 MB",
    from: "dl.google.com, under the Android SDK license (developer.android.com/studio/terms)",
    to: "makevid's own folder, .tools",
    async install(progress) {
      const system = {win32: "windows", darwin: "darwin", linux: "linux"}[process.platform];
      if (!system) throw new Error("Google has no platform-tools for this system");
      unzip(
        await download(
          `https://dl.google.com/android/repository/platform-tools-latest-${system}.zip`,
          progress,
        ),
        toolsDir(),
      );
    },
  },
  window: {
    title: "xdotool and ImageMagick",
    why: "to film and use desktop windows on Linux",
    size: "a few MB",
    from: "the system's package manager",
    to: "the system",
    async install() {
      const found = linuxPackages();
      if (!found) {
        throw new Error("Install xdotool and ImageMagick with the system's package manager");
      }
      const [, install, update] = found;
      const root = process.getuid?.() === 0;
      const asRoot = args =>
        command(root ? args[0] : "sudo", root ? args.slice(1) : ["-n", ...args]);
      try {
        if (update) await asRoot(update);
        await asRoot(install);
      } catch (error) {
        // Asking for a password is not something a server without a terminal can do.
        throw new Error(
          `It needs an administrator. The user can run this in a terminal: ${root ? "" : "sudo "}${install.join(" ")}\n(${error.message})`,
        );
      }
    },
  },
  idb: {
    title: "idb",
    why: "to tap and type in iOS simulators",
    size: "about 100 MB",
    from: "Homebrew (facebook/fb/idb-companion, kept by Meta and not by Homebrew, which will trust it) and PyPI (fb-idb)",
    to: "Homebrew's and pipx's folders",
    async install() {
      if (process.platform !== "darwin") throw new Error("iOS simulators only exist on macOS");
      const brew = ["/opt/homebrew/bin/brew", "/usr/local/bin/brew"].find(existsSync);
      if (!brew) {
        throw new Error("It is installed through Homebrew, which is missing: see https://brew.sh");
      }
      // By its full name Homebrew trusts this formula alone, not the whole tap.
      await command(brew, ["install", "facebook/fb/idb-companion"]);
      await command(brew, ["install", "pipx"]);
      await command(join(dirname(brew), "pipx"), ["install", "fb-idb"]);
    },
  },
};

/**
 * The question, in words that let somebody decide.
 * @param {string[]} names
 */
export const question = names =>
  `makevid needs ${names.length > 1 ? "these programs" : "a program"} to go on:\n\n${names
    .map(n => {
      const d = DEPS[n];
      return `• ${d.title}, ${d.why}. ${d.size[0].toUpperCase()}${d.size.slice(1)}, from ${d.from}, into ${d.to}.`;
    })
    .join("\n")}\n\nDownload and install ${names.length > 1 ? "them" : "it"} now?`;

/** The installations that are going, by name. */
const running = new Map();

/**
 * Starts an installation, or joins the one already going.
 * @param {string} name
 * @returns {{progress: number, promise: Promise<any>}}
 */
export function install(name) {
  if (!running.has(name)) {
    const job = {progress: 0};
    job.promise = DEPS[name]
      .install(k => {
        job.progress = k;
      })
      .finally(() => running.delete(name));
    job.promise.catch(() => {});
    running.set(name, job);
  }
  return running.get(name);
}

/**
 * Runs an installer. If it fails, the error has its last lines.
 * @param {string} program
 * @param {string[]} args
 * @param {(text: string) => void} [onText]
 * @returns {Promise<void>}
 */
function command(program, args, onText = () => {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      env: {...process.env, DEBIAN_FRONTEND: "noninteractive"},
    });
    let tail = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.on("data", chunk => {
        tail = (tail + chunk).slice(-3000);
        onText(String(chunk));
      });
    }
    child.on("error", reject);
    child.on("close", code =>
      code
        ? reject(
            new Error(
              tail.trim().split("\n").slice(-3).join("\n") || `${program} ended with ${code}`,
            ),
          )
        : resolve(),
    );
  });
}

/**
 * The bytes of an address.
 * @param {string} url
 * @param {(k: number) => void} [progress]
 * @param {number} [most] Bytes
 * @returns {Promise<Buffer>}
 */
export async function download(url, progress = () => {}, most = 300e6) {
  let response;
  try {
    response = await fetch(url, {signal: AbortSignal.timeout(20 * 60000)});
  } catch (error) {
    throw new Error(
      `${new URL(url).host} could not be reached: ${error.cause?.message ?? error.message}`,
    );
  }
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`);
  const total = Number(response.headers.get("content-length")) || 0;
  const parts = [];
  let size = 0;
  for await (const part of response.body) {
    parts.push(part);
    size += part.length;
    if (size > most) throw new Error(`Files over ${most / 1e6} MB are not downloaded`);
    if (total) progress(Math.min(1, size / total));
  }
  return Buffer.concat(parts);
}

/**
 * Written aside and moved, so that a half-written program is never found.
 * @param {string} path
 * @param {Buffer} data
 */
function place(path, data) {
  mkdirSync(dirname(path), {recursive: true});
  const aside = `${path}.new`;
  writeFileSync(aside, data);
  if (process.platform !== "win32") chmodSync(aside, 0o755);
  rmSync(path, {force: true});
  renameSync(aside, path);
}

/**
 * Enough of the zip format for the archives above; names never leave `folder`.
 * @param {Buffer} zip
 * @param {string} folder
 */
export function unzip(zip, folder) {
  // The index is at the end of the file, and says where each entry starts.
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("The download is not a zip file");
  let at = zip.readUInt32LE(end + 16);
  for (let i = zip.readUInt16LE(end + 10); i > 0; i--) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const [name, extra, comment] = [28, 30, 32].map(o => zip.readUInt16LE(at + o));
    const local = zip.readUInt32LE(at + 42);
    const path = zip.toString("utf8", at + 46, at + 46 + name);
    at += 46 + name + extra + comment;
    if (path.split(/[\\/]/).includes("..") || /^([\\/]|[a-z]:)/i.test(path)) {
      throw new Error(`Refused a file outside its folder: ${path}`);
    }
    if (path.endsWith("/")) continue;
    const from = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(from, from + size);
    if (method !== 0 && method !== 8) throw new Error("The zip file uses an unknown compression");
    place(join(folder, path), method ? inflateRawSync(data) : data);
  }
}
