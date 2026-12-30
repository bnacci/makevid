// Finds and runs the programs of deps.js.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {chromium} from "playwright";
import {Missing, ownAdb, ownFfmpeg, ownIdb} from "./deps.js";

/**
 * Runs a program and returns what it wrote.
 * @param {string} command
 * @param {string[]} args
 * @param {any} [options] The ones of execFile
 * @returns {Promise<{stdout: string, stderr: string}>}
 */
export const run = (command, args, options = {}) =>
  /** @type {any} */ (promisify(execFile))(command, args, {
    maxBuffer: 256 << 20,
    windowsHide: true,
    ...options,
  });

/**
 * The ffmpeg that works, once it is known.
 * @type {string | undefined}
 */
let found;

/**
 * An ffmpeg that can write H.264: the one of MAKEVID_FFMPEG, of the system or ours.
 * @returns {Promise<string>}
 */
export async function ffmpegPath() {
  if (found) return found;
  for (const candidate of [process.env.MAKEVID_FFMPEG, "ffmpeg", ownFfmpeg()].filter(Boolean)) {
    try {
      const {stdout} = await run(candidate, ["-hide_banner", "-encoders"]);
      if (stdout.includes("libx264")) return (found = candidate);
    } catch {
      /* try the next one */
    }
  }
  throw new Missing("ffmpeg");
}

/**
 * Runs ffmpeg. An error has the last lines of what it said, not the whole command.
 * @param {string[]} args
 * @param {any} [options]
 */
export async function ffmpeg(args, options) {
  try {
    return await run(await ffmpegPath(), ["-hide_banner", "-y", "-nostdin", ...args], options);
  } catch (error) {
    if (error.stderr) {
      error.message = `ffmpeg: ${error.stderr.trim().split("\n").slice(-4).join("\n")}`;
    }
    throw error;
  }
}

/**
 * Width, height, seconds and whether there is sound, read from ffmpeg's own report.
 * @param {string} file
 * @returns {Promise<{width?: number, height?: number, seconds?: number, audio: boolean}>}
 */
export async function probe(file) {
  // Outside the try: without ffmpeg, every file would look broken.
  const program = await ffmpegPath();
  let text = "";
  try {
    await run(program, ["-hide_banner", "-i", file]);
  } catch (error) {
    text = error.stderr ?? "";
  }
  const video = text.match(/Stream #.*Video:.*?(\d{2,5})x(\d{2,5})/);
  const time = text.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return {
    ...(video && {width: Number(video[1]), height: Number(video[2])}),
    ...(time && {seconds: Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3])}),
    audio: /Stream #.*Audio:/.test(text),
  };
}

/**
 * Playwright's Chromium, or the Chrome or Edge that is already installed.
 * @param {(options: any) => Promise<any>} launch Called with the options of each candidate until
 *   one works
 */
export async function withBrowser(launch) {
  if (process.env.MAKEVID_CHROMIUM) return launch({executablePath: process.env.MAKEVID_CHROMIUM});
  for (const options of [{}, {channel: "chrome"}, {channel: "msedge"}]) {
    try {
      return await launch(options);
    } catch (error) {
      if (/missing dependencies|error while loading shared libraries/i.test(error.message)) {
        throw new Error(
          "Chromium is installed, but this Linux lacks libraries it uses. The user can run in a terminal: sudo pnpm dlx playwright install-deps chromium",
        );
      }
      if (!/Executable doesn't exist|is not found|not found at/i.test(error.message)) throw error;
    }
  }
  throw new Missing("browser");
}

/**
 * Opens a browser, with the options of Playwright.
 * @param {any} [options]
 * @returns {Promise<import("playwright").Browser>}
 */
export const launchBrowser = options =>
  withBrowser(found => chromium.launch({...options, ...found}));

/** Whether a program is there. One that starts and complains counts. */
const works = async (program, args) =>
  run(program, args, {timeout: 8000}).then(
    () => true,
    error => error.code !== "ENOENT" && error.code !== "EACCES",
  );

/**
 * The adb of MAKEVID_ADB, of the system or ours.
 * @returns {Promise<string>}
 */
export const adbPath = async () => {
  for (const candidate of [process.env.MAKEVID_ADB, "adb", ownAdb()].filter(Boolean)) {
    if (await works(candidate, ["version"])) return candidate;
  }
  throw new Missing("adb");
};

/**
 * idb, or null: simulators can be filmed without it.
 * @returns {Promise<string | null>}
 */
export const idbPath = async () => {
  for (const candidate of ["idb", ownIdb()]) {
    if (await works(candidate, ["--help"])) return candidate;
  }
  return null;
};

let browserSeen = false;

/**
 * Those of `names` that are not on this computer.
 * @param {string[]} names Keys of DEPS
 * @returns {Promise<string[]>}
 */
export async function missing(names) {
  const find = {
    ffmpeg: ffmpegPath,
    adb: adbPath,
    browser: async () => {
      if (!browserSeen) {
        await (await launchBrowser()).close();
        browserSeen = true;
      }
    },
    window: async () => {
      if (!((await works("xdotool", ["version"])) && (await works("import", ["-version"])))) {
        throw new Missing("window");
      }
    },
    idb: async () => {
      if (!(await idbPath())) throw new Missing("idb");
    },
  };
  const absent = await Promise.all(
    names.map(n =>
      find[n]().then(
        () => null,
        error => {
          if (error instanceof Missing) return n;
          throw error;
        },
      ),
    ),
  );
  return absent.filter(Boolean);
}

/**
 * Which programs are here. The optional ones only matter for what they film.
 * @returns {Promise<any>}
 */
export async function check() {
  const report = {node: process.version, missing: []};
  const look = async (name, find) => {
    try {
      report[name] = await find();
    } catch (error) {
      if (!(error instanceof Missing)) report[`${name}Problem`] = error.message;
      report[name] = null;
      if (error instanceof Missing) report.missing.push(name);
    }
  };
  await look("ffmpeg", ffmpegPath);
  await look("browser", async () => {
    const browser = await launchBrowser();
    const version = `Chromium ${browser.version()}`;
    await browser.close();
    return version;
  });
  report.optional = {adb: await adbPath().catch(() => null)};
  if (process.platform === "linux") {
    report.optional.window =
      (await works("xdotool", ["version"])) && (await works("import", ["-version"]));
  }
  if (process.platform === "darwin") report.optional.idb = await idbPath();
  return report;
}
