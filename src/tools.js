// Finds and runs the programs of deps.js.
import {execFile} from "node:child_process";
import {existsSync, readdirSync, statSync} from "node:fs";
import {homedir} from "node:os";
import {delimiter, join} from "node:path";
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
  // A phone films lying down and writes how to turn it; ffmpeg turns it when it reads the frames.
  const turned =
    Math.abs(Number(text.match(/rotation of (-?[\d.]+) degrees/)?.[1] ?? 0)) % 180 === 90;
  const [w, h] = turned ? [2, 1] : [1, 2];
  return {
    ...(video && {width: Number(video[w]), height: Number(video[h])}),
    ...(time && {seconds: Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3])}),
    audio: /Stream #.*Audio:/.test(text),
  };
}

/**
 * Browsers that may be on this computer besides the one of this Playwright: those of other
 * versions of it, and the ones of the system. A cloud machine often has only one of these.
 * @returns {string[]}
 */
function otherBrowsers() {
  const places = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    "/opt/pw-browsers",
    process.platform === "win32" && process.env.LOCALAPPDATA
      ? join(process.env.LOCALAPPDATA, "ms-playwright")
      : process.platform === "darwin"
        ? join(homedir(), "Library/Caches/ms-playwright")
        : join(homedir(), ".cache/ms-playwright"),
  ].filter(p => p && existsSync(p));
  const inside = [
    "chrome-linux/chrome",
    "chrome-linux64/chrome",
    "chrome-headless-shell-linux64/chrome-headless-shell",
    "chrome-linux/headless_shell",
    "chrome-win/chrome.exe",
    "chrome-win64/chrome.exe",
    "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
    "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  ];
  const downloaded = [...new Set(places)].flatMap(place =>
    readdirSync(place)
      .filter(n => /^chromium/.test(n))
      // The newest first.
      .sort((a, b) => b.localeCompare(a, "en", {numeric: true}))
      .flatMap(n => [join(place, n), ...inside.map(x => join(place, n, x))]),
  );
  const system = (process.env.PATH ?? "")
    .split(delimiter)
    .filter(Boolean)
    .flatMap(p => ["chromium", "chromium-browser", "google-chrome"].map(n => join(p, n)));
  const file = p => {
    try {
      return statSync(p).isFile();
    } catch {
      return false;
    }
  };
  return [...downloaded, ...(process.platform === "win32" ? [] : system)].filter(file);
}

/** What was tried and did not work in the last search for a browser, for `makevid doctor`. */
export let tried = [];

/** The options with which a browser opened, once one did. */
let opens;

/**
 * The browser of MAKEVID_CHROMIUM, Playwright's Chromium, the Chrome or Edge that is already
 * installed, or another Chromium of this computer: the first one that really opens.
 * @param {(options: any) => Promise<any>} launch Called with the options of each candidate until
 *   one works
 */
export async function withBrowser(launch) {
  if (opens) return launch(opens);
  const chosen = process.env.MAKEVID_CHROMIUM;
  const first = [
    ...(chosen ? [{executablePath: chosen}] : []),
    {},
    {channel: "chrome"},
    {channel: "msedge"},
  ];
  const failed = [];
  let libraries = false;
  let broken;
  const attempt = async options => {
    const named = options.executablePath ?? options.channel ?? "Playwright's Chromium";
    try {
      const browser = await launch(options);
      opens = options;
      tried = failed;
      return browser;
    } catch (error) {
      const why = error.message.split("\n")[0];
      failed.push(`${named}: ${why}`);
      if (/missing dependencies|error while loading shared libraries/i.test(error.message)) {
        libraries = true;
      } else if (
        !/Executable doesn't exist|is not found|not found at|ENOENT|EACCES/i.test(error.message)
      ) {
        broken ??= error;
      }
    }
  };
  for (const options of first) {
    const browser = await attempt(options);
    if (browser) return browser;
    // It is there and does not open: another one would only hide why.
    if (broken) break;
  }
  if (!broken || chosen) {
    for (const executablePath of otherBrowsers()) {
      const browser = await attempt({executablePath});
      if (browser) return browser;
    }
  }
  tried = failed;
  if (libraries) {
    throw new Error(
      "Chromium is installed, but this Linux lacks libraries it uses. The user can run in a terminal: sudo pnpm dlx playwright install-deps chromium",
    );
  }
  if (broken) throw broken;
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
    report.browserPath = opens?.executablePath ?? opens?.channel ?? chromium.executablePath();
    if (tried.length) report.browserTried = tried;
    return version;
  });
  if (!report.browser && tried.length) report.browserTried = tried;
  report.optional = {adb: await adbPath().catch(() => null)};
  if (process.platform === "linux") {
    report.optional.window =
      (await works("xdotool", ["version"])) && (await works("import", ["-version"]));
  }
  if (process.platform === "darwin") report.optional.idb = await idbPath();
  return report;
}
