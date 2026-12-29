#!/usr/bin/env node
import {copyFileSync, existsSync, readFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 12)) { console.error(`makevid needs Node.js 20.12 or newer; this is ${process.version}`); process.exit(1); }

const HELP = `makevid: promo videos of your website or app, made by your AI agent

  makevid install [agent…]           connects it to Claude Code, Codex, Cursor and others
  makevid uninstall [agent…]         disconnects it
  makevid agents                     the agents found, and which have it
  makevid doctor                     finds out what is wrong
  makevid update                     updates makevid and what it added to the agents
  makevid version

  makevid mcp                        the MCP server (what your agent runs)
  makevid setup [adb|window|idb]     checks the programs it uses and offers to
                                     install the missing ones (--yes: no question)
  makevid preview <project> [times]  moments of a video on one image: 1.5,4,7
  makevid still <project> <second>   one full-size frame, for a cover
  makevid render <project>           the final MP4
  makevid eject <project>            copies the animation page to edit by hand
  makevid config                     the configuration for a desktop app, with full paths

Each of the first five has more options: makevid install --help

<project> is a folder with a video.json, or a name in ~/makevid (MAKEVID_HOME).`;

const [command, name, value] = process.argv.slice(2);
try {
  if (command === "mcp") await (await import("./server.js")).serve();
  else if (["install", "uninstall", "agents", "doctor", "update"].includes(command)) await (await import("./install/index.js")).main(command, process.argv.slice(3));
  else if (["version", "--version", "-v"].includes(command)) {
    const {name: called, version} = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    console.log(name === "--json" ? JSON.stringify({name: called, version, node: process.version}) : version);
  } else if (command === "config") console.log(JSON.stringify({mcpServers: {makevid: {command: process.execPath, args: [fileURLToPath(import.meta.url), "mcp"]}}}, null, 2));
  else if (command === "setup") {
    const {check, missing} = await import("./tools.js"), {DEPS, install, question} = await import("./deps.js");
    const extra = process.argv.slice(3).filter(a => a !== "--yes" && a !== "-y"), yes = process.argv.slice(3).length > extra.length;
    for (const n of extra) if (!DEPS[n]) throw new Error(`setup knows ${Object.keys(DEPS).join(", ")}; not ${n}`);
    const absent = await missing(["ffmpeg", "browser", ...extra]);
    if (absent.length) {
      let agreed = yes;
      if (!yes && process.stdin.isTTY) {
        const ask = (await import("node:readline/promises")).createInterface({input: process.stdin, output: process.stderr});
        agreed = /^(y|yes|s|sim)$/i.test((await ask.question(`${question(absent)} [y/N] `)).trim());
        ask.close();
      } else console.error(question(absent) + (yes ? " yes" : "\nRun this in a terminal to answer, or add --yes."));
      if (agreed) for (const n of absent) { console.error(`Installing ${DEPS[n].title}…`); await install(n).promise; } else process.exitCode = 1;
    }
    const report = await check();
    console.log(`ffmpeg:  ${report.ffmpeg ?? report.ffmpegProblem ?? "missing"}\nbrowser: ${report.browser ?? report.browserProblem ?? "missing"}`);
    if (!report.ffmpeg || !report.browser) process.exitCode = 1;
  } else if (["preview", "still", "render", "eject"].includes(command) && name) {
    const {projectDir} = await import("./spec.js"), {ENGINE, render, sheet, still} = await import("./render.js");
    const dir = existsSync(join(resolve(name), "video.json")) ? resolve(name) : projectDir(name);
    const warn = ({timeline}) => timeline.warnings.forEach(w => console.error(`warning: ${w}`));
    if (command === "eject") {
      const to = join(dir, "stage.html");
      if (existsSync(to)) throw new Error(`${to} already exists`);
      copyFileSync(join(ENGINE, "stage.html"), to);
      console.log(to);
    } else {
      if (command === "still" && !(Number(value) >= 0)) throw new Error("still needs a second, such as 5.3");
      const done = command === "preview" ? await sheet(dir, value?.split(",").map(Number)) : command === "still" ? await still(dir, Number(value))
        : await render(dir, {progress: k => process.stderr.isTTY && process.stderr.write(`\r${Math.round(k * 100)} % ${k === 1 ? "\n" : ""}`)});
      warn(done);
      console.log(done.file);
    }
  } else { console.log(HELP); if (command && !["help", "--help", "-h"].includes(command)) process.exitCode = 1; }
} catch (error) {
  console.error(error.dependency ? `${error.message}. Run: makevid setup` : error.message);
  process.exitCode = 1;
}
