// Starts the makevid server for a plugin. A plugin is only a folder of files,
// so the program itself comes from, in this order: the repository this folder
// is in, the makevid that `makevid install` said where it is, a copy this
// script got before, the `makevid` in the PATH, or npm (this version exactly,
// once, into makevid's own folder).
import {spawn} from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import {homedir} from "node:os";
import {delimiter, isAbsolute, join} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

/** The package on npm. */
const NAME = "@triooo/makevid";

/** A path relative to this file. */
const here = p => fileURLToPath(new URL(p, import.meta.url));
const win = process.platform === "win32";
const {version} = JSON.parse(readFileSync(here("../plugin.json"), "utf8"));
// The last one is for the time before the first version is published. A test or a mirror can say another.
const sources = process.env.MAKEVID_PACKAGE
  ? [process.env.MAKEVID_PACKAGE]
  : [
      `${NAME}@${version}`,
      `https://codeload.github.com/bnacci/makevid/tar.gz/refs/tags/v${version}`,
      "https://codeload.github.com/bnacci/makevid/tar.gz/refs/heads/main",
    ];

/** Runs makevid in this same process, as if `makevid mcp` had been written. */
const start = cli => {
  process.argv = [process.argv[0], cli, "mcp"];
  return import(pathToFileURL(cli).href);
};
// `shell` finds the .cmd files of Windows; no word here comes from outside.
const run = (program, args, options) =>
  new Promise((done, fail) =>
    spawn(program, args, {shell: win, windowsHide: true, ...options})
      .on("error", fail)
      .on("close", done),
  );

// Where makevid can be.
const repository = here("../../../src/cli.js");
const folder = join(process.env.MAKEVID_HOME || join(homedir(), "makevid"), ".tools", "server");
const own = join(folder, version);
const cli = join(own, "node_modules", ...NAME.split("/"), "src", "cli.js");

/** The path that `makevid install` left, if it was ever run. */
let told = "";
try {
  told = readFileSync(join(folder, "installed.txt"), "utf8").trim();
} catch {
  /* it was never run */
}

/** Whether `makevid` is in the PATH. */
const installed = (process.env.PATH ?? process.env.Path ?? "").split(delimiter).some(
  d =>
    isAbsolute(d) &&
    (win ? ["makevid.cmd", "makevid.exe"] : ["makevid"]).some(n => {
      try {
        return statSync(join(d, n)).isFile();
      } catch {
        return false;
      }
    }),
);

if (existsSync(repository) && existsSync(here("../../../node_modules/playwright"))) {
  await start(repository);
} else if (told && existsSync(told)) await start(told);
else if (existsSync(cli)) await start(cli);
else if (installed) process.exitCode = (await run("makevid", ["mcp"], {stdio: "inherit"})) ?? 1;
else {
  // stdout belongs to the protocol: what npm says goes to stderr.
  console.error(`makevid: getting ${NAME} ${version}, only this once…`);
  // Installed in a folder of its own and moved at the end, so that a half-made copy is never
  // used.
  const aside = `${own}.${process.pid}`;
  let got = false;
  for (const source of sources) {
    rmSync(aside, {recursive: true, force: true});
    mkdirSync(aside, {recursive: true});
    writeFileSync(
      join(aside, "package.json"),
      JSON.stringify({
        private: true,
        dependencies: {[NAME]: source.startsWith(`${NAME}@`) ? version : source},
      }),
    );
    if (
      (await run(
        "npm",
        [
          "install",
          "--omit=dev",
          "--ignore-scripts",
          "--no-audit",
          "--no-fund",
          "--loglevel=error",
        ],
        {cwd: aside, stdio: ["ignore", 2, 2]},
      ).catch(() => 1)) === 0
    ) {
      got = true;
      break;
    }
  }
  // Another agent can have finished the same installation first.
  if (got) {
    try {
      renameSync(aside, own);
    } catch {
      /* theirs is used */
    }
  }
  rmSync(aside, {recursive: true, force: true});
  if (existsSync(cli)) await start(cli);
  else {
    console.error(`makevid could not be downloaded. In a terminal, run: npm install -g ${NAME}`);
    process.exitCode = 1;
  }
}
