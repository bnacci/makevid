// Finds and runs the programs of deps.js.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {chromium} from "playwright";
import {Missing, ownAdb, ownFfmpeg, ownIdb} from "./deps.js";

export const run = (command, args, options = {}) => promisify(execFile)(command, args, {maxBuffer: 256 << 20, windowsHide: true, ...options});

let found;
export async function ffmpegPath() {
  if (found) return found;
  for (const candidate of [process.env.MAKEVID_FFMPEG, "ffmpeg", ownFfmpeg()].filter(Boolean)) {
    try {
      const {stdout} = await run(candidate, ["-hide_banner", "-encoders"]);
      if (stdout.includes("libx264")) return (found = candidate);
    } catch { /* try the next one */ }
  }
  throw new Missing("ffmpeg");
}

export async function ffmpeg(args, options) {
  try {
    return await run(await ffmpegPath(), ["-hide_banner", "-y", "-nostdin", ...args], options);
  } catch (error) {
    if (error.stderr) error.message = `ffmpeg: ${error.stderr.trim().split("\n").slice(-4).join("\n")}`;
    throw error;
  }
}

/** Width, height, seconds and whether there is video, read from ffmpeg's own report. */
export async function probe(file) {
  // Outside the try: without ffmpeg, every file would look broken.
  const program = await ffmpegPath();
  let text = "";
  try { await run(program, ["-hide_banner", "-i", file]); } catch (error) { text = error.stderr ?? ""; }
  const video = text.match(/Stream #.*Video:.*?(\d{2,5})x(\d{2,5})/), time = text.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return {
    ...(video && {width: Number(video[1]), height: Number(video[2])}),
    ...(time && {seconds: Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3])}),
    audio: /Stream #.*Audio:/.test(text),
  };
}

/** Playwright's Chromium, or the Chrome or Edge that is already installed. */
export async function withBrowser(launch) {
  if (process.env.MAKEVID_CHROMIUM) return launch({executablePath: process.env.MAKEVID_CHROMIUM});
  for (const options of [{}, {channel: "chrome"}, {channel: "msedge"}]) {
    try { return await launch(options); } catch (error) {
      if (/missing dependencies|error while loading shared libraries/i.test(error.message)) throw new Error("Chromium is installed, but this Linux lacks libraries it uses. The user can run in a terminal: sudo pnpm dlx playwright install-deps chromium");
      if (!/Executable doesn't exist|is not found|not found at/i.test(error.message)) throw error;
    }
  }
  throw new Missing("browser");
}

export const launchBrowser = options => withBrowser(found => chromium.launch({...options, ...found}));

const works = async (program, args) => run(program, args, {timeout: 8000}).then(() => true, error => error.code !== "ENOENT" && error.code !== "EACCES");

export const adbPath = async () => {
  for (const candidate of [process.env.MAKEVID_ADB, "adb", ownAdb()].filter(Boolean)) if (await works(candidate, ["version"])) return candidate;
  throw new Missing("adb");
};
export const idbPath = async () => {
  for (const candidate of ["idb", ownIdb()]) if (await works(candidate, ["--help"])) return candidate;
  return null;
};

let browserSeen = false;
/** Those of `names` that are not on this computer. */
export async function missing(names) {
  const find = {
    ffmpeg: ffmpegPath, adb: adbPath,
    browser: async () => { if (!browserSeen) { await (await launchBrowser()).close(); browserSeen = true; } },
    window: async () => { if (!(await works("xdotool", ["version"]) && await works("import", ["-version"]))) throw new Missing("window"); },
    idb: async () => { if (!await idbPath()) throw new Missing("idb"); },
  };
  const absent = await Promise.all(names.map(n => find[n]().then(() => null, error => { if (error instanceof Missing) return n; throw error; })));
  return absent.filter(Boolean);
}

/** Which programs are here. The last three only matter for what they film. */
export async function check() {
  const report = {node: process.version, missing: []};
  const look = async (name, find) => { try { report[name] = await find(); } catch (error) { if (!(error instanceof Missing)) report[`${name}Problem`] = error.message; report[name] = null; if (error instanceof Missing) report.missing.push(name); } };
  await look("ffmpeg", ffmpegPath);
  await look("browser", async () => { const browser = await launchBrowser(); const version = `Chromium ${browser.version()}`; await browser.close(); return version; });
  report.optional = {adb: await adbPath().catch(() => null)};
  if (process.platform === "linux") report.optional.window = await works("xdotool", ["version"]) && await works("import", ["-version"]);
  if (process.platform === "darwin") report.optional.idb = await idbPath();
  return report;
}
