#!/usr/bin/env node
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

// Said before anything newer than this Node.js knows is loaded.
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 12)) {
  console.error(`makevid needs Node.js 20.12 or newer; this is ${process.version}`);
  process.exit(1);
}

/** What `makevid` says without a command. The README and docs/ describe the same ones. */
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
  makevid guide [topic]              how to make a video from the terminal, without
                                     the MCP server. Agents: start here
  makevid schema                     the JSON Schema of video.json
  makevid brand <project> <address>  colours, fonts and logo of a website, as JSON
  makevid new <project> [template]   starts a video.json; without a template, says
                                     which ones there are
  makevid animation <project> <name> shows moments of animations/<name>.js
  makevid listen <project> <what…>   samples to hear: styles, as lofi or
                                     drive:0.8, and effects, as pop
  makevid preferences [add|remove]   what you want in every video
  makevid check <project> [--json]   what is wrong and how to fix it, and how long
                                     the render takes
  makevid preview <project> [times]  moments of a video on one image: 1.5,4,7. Takes
                                     seconds; look at it before rendering
  makevid still <project> <second>   one full-size frame, for a cover
  makevid render <project>           the final MP4
  makevid eject <project>            copies the animation page to edit by hand
  makevid config                     the configuration for a desktop app, with full paths

Each of the first five has more options: makevid install --help

<project> is a folder with a video.json, or a name in ~/makevid (MAKEVID_HOME).`;

// One branch per command. Each one loads only what it uses, so that `makevid version` or the
// start of the server do not wait for the rest.
const [command, name, value] = process.argv.slice(2);
try {
  if (command === "mcp") await (await import("./server.js")).serve();
  else if (["install", "uninstall", "agents", "doctor", "update"].includes(command)) {
    await (await import("./install/index.js")).main(command, process.argv.slice(3));
  } else if (["version", "--version", "-v"].includes(command)) {
    const {name: called, version} = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    );
    console.log(
      name === "--json" ? JSON.stringify({name: called, version, node: process.version}) : version,
    );
  } else if (command === "config") {
    console.log(
      JSON.stringify(
        {
          mcpServers: {
            makevid: {command: process.execPath, args: [fileURLToPath(import.meta.url), "mcp"]},
          },
        },
        null,
        2,
      ),
    );
  } else if (command === "setup") {
    const {check, missing} = await import("./tools.js");
    const {DEPS, install, question} = await import("./deps.js");
    const extra = process.argv.slice(3).filter(a => a !== "--yes" && a !== "-y");
    const yes = process.argv.slice(3).length > extra.length;
    for (const n of extra) {
      if (!DEPS[n]) throw new Error(`setup knows ${Object.keys(DEPS).join(", ")}; not ${n}`);
    }
    const absent = await missing(["ffmpeg", "browser", ...extra]);
    if (absent.length) {
      let agreed = yes;
      if (!yes && process.stdin.isTTY) {
        const ask = (await import("node:readline/promises")).createInterface({
          input: process.stdin,
          output: process.stderr,
        });
        agreed = /^(y|yes|s|sim)$/i.test((await ask.question(`${question(absent)} [y/N] `)).trim());
        ask.close();
      } else {
        console.error(
          question(absent) + (yes ? " yes" : "\nRun this in a terminal to answer, or add --yes."),
        );
      }
      if (agreed) {
        for (const n of absent) {
          console.error(`Installing ${DEPS[n].title}…`);
          await install(n).promise;
        }
      } else process.exitCode = 1;
    }
    const report = await check();
    console.log(
      `ffmpeg:  ${report.ffmpeg ?? report.ffmpegProblem ?? "missing"}\nbrowser: ${report.browser ?? report.browserProblem ?? "missing"}`,
    );
    if (!report.ffmpeg || !report.browser) process.exitCode = 1;
  } else if (command === "guide") {
    const files = {
      terminal: "guide/terminal.md",
      video: "guide.md",
      direction: "guide/direction.md",
      motion: "guide/motion.md",
      sound: "guide/sound.md",
      review: "guide/review.md",
    };
    const topic = name ?? "terminal";
    if (!Object.hasOwn(files, topic)) {
      throw new Error(`guide knows ${Object.keys(files).join(", ")}; not ${topic}`);
    }
    console.log(
      readFileSync(new URL(`../${files[topic]}`, import.meta.url), "utf8").trimEnd() +
        (["video", "terminal"].includes(topic) ? (await import("./skills.js")).always() : "") +
        (await import("./preferences.js")).reminder(),
    );
  } else if (command === "schema") {
    console.log(JSON.stringify((await import("./spec.js")).jsonSchema(), null, 2));
  } else if (command === "preferences") {
    const {forget, numbered, preferences, remember} = await import("./preferences.js");
    if (name === "add" && value) remember(process.argv.slice(4).join(" "));
    else if (name === "remove" && value) forget(Number(value));
    else if (name) {
      throw new Error(
        'Use: makevid preferences, makevid preferences add "Calm music" or makevid preferences remove 1',
      );
    }
    console.log(numbered(preferences()));
  } else if (command === "new") {
    const {brief, catalogue, TEMPLATES} = await import("./templates.js");
    const {projectDir, save} = await import("./spec.js");
    if (!name || !value) console.log(`${catalogue()}\n\nUse: makevid new <project> <template>`);
    else {
      if (!Object.hasOwn(TEMPLATES, value)) {
        throw new Error(
          `There is no template "${value}". Templates: ${Object.keys(TEMPLATES).join(", ")}`,
        );
      }
      const dir = /[\\/]/.test(name) ? resolve(name) : projectDir(name);
      const path = join(dir, "video.json");
      if (existsSync(path)) throw new Error(`${path} already exists: choose another name`);
      save(dir, TEMPLATES[value].video);
      console.log(`${path}\n\n${brief(value)}`);
    }
  } else if (command === "animation") {
    if (!name || !value) {
      throw new Error(
        "Use: makevid animation <project> <name>, for the file animations/<name>.js; add backdrop to see it behind a title",
      );
    }
    const {inspect, sketch} = await import("./animation.js");
    const {projectDir} = await import("./spec.js");
    const dir =
      /[\\/]/.test(name) || existsSync(join(resolve(name), "video.json"))
        ? resolve(name)
        : projectDir(name);
    const file = `animations/${value.replace(/^animations[\\/]|\.js$/g, "")}.js`;
    if (!existsSync(join(dir, file))) {
      throw new Error(
        `${join(dir, file)} does not exist: write it first. makevid guide motion says how`,
      );
    }
    inspect(readFileSync(join(dir, file), "utf8"));
    const {data, images, background} = existsSync(join(dir, "video.json"))
      ? (JSON.parse(readFileSync(join(dir, "video.json"), "utf8")).scenes?.find(
          s => s.file === file,
        ) ?? {})
      : {};
    console.log(
      (
        await sketch(dir, file, {
          as: process.argv[5] === "backdrop" ? "backdrop" : "scene",
          data,
          images,
          background,
        })
      ).file,
    );
  } else if (command === "listen") {
    const {hear, hearSounds} = await import("./render.js");
    const {projectDir, SOUNDS} = await import("./spec.js");
    const wanted = process.argv.slice(4);
    if (!name || !wanted.length) {
      throw new Error(
        `Use: makevid listen <project> lofi drive:0.8, or names of effects: ${SOUNDS.join(", ")}`,
      );
    }
    const dir = existsSync(join(resolve(name), "video.json")) ? resolve(name) : projectDir(name);
    const sounds = wanted.filter(w => SOUNDS.includes(w));
    const styles = wanted
      .filter(w => !SOUNDS.includes(w))
      .map(w => {
        const [style, energy, seed] = w.split(":");
        return {
          style,
          ...(energy && {energy: Number(energy)}),
          ...(seed && {seed: Number(seed)}),
        };
      });
    for (const f of await hear(dir, styles)) console.log(f);
    if (sounds.length) console.log(await hearSounds(dir, sounds));
  } else if (command === "brand") {
    if (!name || !value) throw new Error("Use: makevid brand <project> <address>");
    const {projectDir} = await import("./spec.js");
    const {openWeb} = await import("./drivers/web.js");
    const dir =
      /[\\/]/.test(name) || existsSync(join(resolve(name), "video.json"))
        ? resolve(name)
        : projectDir(name);
    const driver = await openWeb({url: value});
    try {
      const {preview, ...found} = await driver.brand(join(dir, "assets"));
      if (preview) {
        mkdirSync(join(dir, "out"), {recursive: true});
        writeFileSync(join(dir, "out", "logos.jpg"), preview);
      }
      console.log(
        JSON.stringify(
          {...found, folder: dir, ...(preview && {logosImage: join(dir, "out", "logos.jpg")})},
          null,
          2,
        ),
      );
    } finally {
      await driver.close();
    }
  } else if (["check", "preview", "still", "render", "eject"].includes(command) && name) {
    const {projectDir} = await import("./spec.js");
    const {check, sentence} = await import("./check.js");
    const {forecast} = await import("./estimate.js");
    const {ENGINE, plan, render, sheet, still} = await import("./render.js");
    const dir = existsSync(join(resolve(name), "video.json")) ? resolve(name) : projectDir(name);
    // Paths and data go to stdout, for scripts; everything else goes to stderr.
    const warn = ({timeline}) =>
      timeline.problems.forEach(p => console.error(`warning: ${sentence(p)}`));
    if (command === "check") {
      const found = await check(dir);
      if (process.argv.includes("--json")) console.log(JSON.stringify(found, null, 2));
      else {
        for (const p of found.problems) console.log(`${p.severity}: ${sentence(p)}`);
        for (const n of found.notes) console.log(`note: ${n.message}`);
        if (found.ok) {
          console.log(
            `${found.problems.length ? "It can be rendered" : "Everything is fine"}. ${forecast((await plan(dir)).timeline)}`,
          );
        }
      }
      if (!found.ok) process.exitCode = 1;
    } else if (command === "eject") {
      const to = join(dir, "stage.html");
      if (existsSync(to)) throw new Error(`${to} already exists`);
      copyFileSync(join(ENGINE, "stage.html"), to);
      console.log(to);
    } else {
      if (command === "still" && !(Number(value) >= 0)) {
        throw new Error("still needs a second, such as 5.3");
      }
      if (command === "render") console.error(forecast((await plan(dir)).timeline));
      /** @type {any} */
      const done =
        command === "preview"
          ? await sheet(dir, value?.split(",").map(Number))
          : command === "still"
            ? await still(dir, Number(value))
            : await render(dir, {
                progress: k =>
                  process.stderr.isTTY &&
                  process.stderr.write(`\r${Math.round(k * 100)} % ${k === 1 ? "\n" : ""}`),
              });
      warn(done);
      console.log(done.file);
      if (command === "preview") {
        console.error(
          `Moments: ${done.times.join(", ")} s. Open the image and look for cut or unreadable text before rendering. ${forecast(done.timeline)}`,
        );
      }
    }
  } else {
    console.log(HELP);
    if (command && !["help", "--help", "-h"].includes(command)) process.exitCode = 1;
  }
} catch (error) {
  console.error(error.dependency ? `${error.message}. Run: makevid setup` : error.message);
  process.exitCode = 1;
}
