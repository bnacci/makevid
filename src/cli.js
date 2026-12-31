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
  makevid listen <project> [what…]   samples to hear: styles, as lofi or
                                     drive:0.8, and effects, as pop. Without
                                     them, three different ones
  makevid brief <project>            what was asked for, in brief.json, and whether
                                     the video has it
  makevid add <project> [files…]     brings your pictures, videos, music or a whole
                                     folder, and says what each one is. Without
                                     files, what is in the project's inbox/
  makevid gallery <project> <family> motion graphics, to choose by looking: social,
                                     messages, actions, numbers, information, frame
  makevid storyboard <project>       one frame of each scene, before filming
  makevid reference <project> <file> measures a video that you like: pace, colours,
                                     music
  makevid at <project> <second>      what there is at a second, and how to change it
  makevid product [name]             what is known of a product, for the next video
  makevid brand-profile [name]       the brands that are kept. --save <project>,
                                     --use <project>
  makevid song <project> <words…>    real songs that may be used for free. Then
                                     --use <id>: downloads one and puts it in the
                                     video, on its beats
  makevid preferences [add|remove]   what you want in every video
  makevid check <project> [--json]   what is wrong and how to fix it, and how long
                                     the render takes
  makevid inspect <project> [--json] measures the video as it is drawn: contrast,
                                     size, what is cut or has no time to be read
  makevid fix <project>              applies the corrections of check and inspect
  makevid preview <project> [times]  moments of a video on one image: 1.5,4,7. Takes
                                     seconds; look at it before rendering.
                                     --scene 2: how that scene moves
  makevid compare <project> <files…> several versions on one image, to choose: each
                                     file is a video.json or a list of edits
  makevid history <project> [undo|redo]  the versions of a video, back and forward
  makevid still <project> <second>   one full-size frame, for a cover
  makevid render <project>           the final MP4. --draft: small and fast, to see
                                     it move. --kit: also cover, text and .srt;
                                     with --formats vertical,square,horizontal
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
      graphics: "guide/graphics.md",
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
        (await import("./preferences.js")).reminder() +
        (["video", "terminal", "direction"].includes(topic)
          ? (await import("./recent.js")).earlier()
          : ""),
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
    const {hear, hearSounds, suggestions} = await import("./render.js");
    const {projectDir, SOUNDS} = await import("./spec.js");
    const wanted = process.argv.slice(4);
    if (!name) {
      throw new Error(
        `Use: makevid listen <project> lofi drive:0.8, or names of effects: ${SOUNDS.join(", ")}`,
      );
    }
    const dir = existsSync(join(resolve(name), "video.json")) ? resolve(name) : projectDir(name);
    const sounds = wanted.filter(w => SOUNDS.includes(w));
    /** @type {any[]} */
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
    if (!wanted.length) {
      const {music = {}} = JSON.parse(readFileSync(join(dir, "video.json"), "utf8"));
      styles.push(...suggestions(music, name));
    }
    for (const {file, music, about} of await hear(dir, styles)) {
      console.log(file);
      console.error(`  ${JSON.stringify(music)}${about ? ` ${about.key}, ${about.bpm} BPM` : ""}`);
    }
    if (sounds.length) console.log(await hearSounds(dir, sounds));
  } else if (command === "product") {
    const {describeProduct, product, products} = await import("./product.js");
    console.log(name ? describeProduct(product(name)) : products().join("\n") || "None yet.");
  } else if (command === "brand-profile") {
    const {brandOf, brands, describeBrand, saveBrand, useBrand} = await import("./brands.js");
    const {projectDir} = await import("./spec.js");
    const target = process.argv[5];
    if (!name) console.log(brands().join("\n") || "None yet.");
    else {
      if (value && (!["--save", "--use"].includes(value) || !target)) {
        throw new Error("Use: makevid brand-profile <name> --save <project>, or --use <project>");
      }
      if (value === "--save") saveBrand(name, projectDir(target));
      if (value === "--use") {
        const {brief, write} = await import("./brief.js");
        useBrand(name, projectDir(target));
        write(projectDir(target), {...brief(projectDir(target)), brand: name});
      }
      console.log(describeBrand(brandOf(name)));
    }
  } else if (
    ["add", "gallery", "brief", "storyboard", "reference", "at"].includes(command) &&
    name
  ) {
    const {projectDir} = await import("./spec.js");
    const dir =
      /[\\/]/.test(name) || existsSync(join(resolve(name), "video.json"))
        ? resolve(name)
        : projectDir(name);
    if (command === "add") {
      const {gather} = await import("./material.js");
      const {files, left, sheet} = await gather(dir, process.argv.slice(4));
      for (const f of files) console.log(JSON.stringify(f));
      for (const l of left) console.error(`not used: ${l}`);
      if (sheet) console.log(sheet.file);
    } else if (command === "gallery") {
      const {gallery} = await import("./gallery.js");
      const {FAMILIES} = await import("./spec.js");
      for (const family of value ? [value] : Object.keys(FAMILIES)) {
        console.log((await gallery(dir, family)).file);
      }
    } else if (command === "brief") {
      const missing = (await import("./material.js")).unasked(dir);
      if (missing) console.log(`${missing}\n`);
      const {told, verify} = await import("./brief.js");
      const found = await verify(dir);
      console.log(
        process.argv.includes("--json") ? JSON.stringify(found.results, null, 2) : told(found),
      );
      if (found.results.some(r => r.state === "not")) process.exitCode = 1;
    } else if (command === "storyboard") {
      console.log((await (await import("./render.js")).storyboard(dir)).file);
    } else if (command === "reference") {
      if (!value) throw new Error("Use: makevid reference <project> <video file>");
      const {advice, studyVideo} = await import("./reference.js");
      const {about, sheet} = await studyVideo(dir, (await import("./style.js")).localPath(value));
      console.log(
        `${JSON.stringify(about, null, 2)}\n\n- ${advice(about).join("\n- ")}\n\n${sheet}`,
      );
    } else {
      if (!(Number(value) >= 0)) throw new Error("at needs a second, such as 7");
      console.log(
        JSON.stringify(await (await import("./moment.js")).moment(dir, Number(value)), null, 2),
      );
    }
  } else if (command === "song") {
    const {find, line, take} = await import("./songs.js");
    const {projectDir, save} = await import("./spec.js");
    const args = process.argv.slice(4);
    const at = args.indexOf("--use");
    if (!name || !args.length || (at >= 0 && !args[at + 1])) {
      throw new Error("Use: makevid song <project> ambient piano, and then --use <id>");
    }
    const dir =
      /[\\/]/.test(name) || existsSync(join(resolve(name), "video.json"))
        ? resolve(name)
        : projectDir(name);
    if (at < 0) {
      const {found, silent} = await find(args.join(" "));
      for (const s of found) {
        console.log(
          `${s.id}\n  "${s.title}" by ${s.author}, ${s.license}${s.seconds ? `, ${s.seconds} s` : ""}${s.bpm ? `, ${s.bpm} BPM` : ""}\n  ${s.page}`,
        );
      }
      if (!found.length) console.log("Nothing was found. Try one word, or another genre.");
      for (const s of silent) console.error(s);
    } else {
      const {study} = await import("./render.js");
      const {file, song} = await take(dir, args[at + 1], args[at + 2]);
      const about = await study(join(dir, file), song.bpm);
      const {title, author, page, license, licenseUrl} = song;
      const music = {
        file,
        sync: true,
        credit: {title, author, page, license, licenseUrl},
      };
      const path = join(dir, "video.json");
      const change = {...(about.steady && {bpm: about.bpm}), music};
      if (existsSync(path)) save(dir, {...JSON.parse(readFileSync(path, "utf8")), ...change});
      console.log(join(dir, file));
      console.error(
        `${existsSync(path) ? "It is in the video." : `For video.json: ${JSON.stringify(change)}`}${song.credit ? ` Publish it with this credit: ${line(song)}` : ""}`,
      );
    }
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
  } else if (command === "history" && name) {
    const {changes, move, story} = await import("./history.js");
    const {projectDir} = await import("./spec.js");
    const dir = existsSync(join(resolve(name), "video.json")) ? resolve(name) : projectDir(name);
    if (!value) console.log(story(dir));
    else {
      if (value !== "undo" && value !== "redo") throw new Error("history knows undo and redo");
      const path = join(dir, "video.json");
      const before = JSON.parse(readFileSync(path, "utf8"));
      const {data, commit} = move(dir, value);
      writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
      commit();
      console.log(changes(before, data));
    }
  } else if (command === "compare" && name) {
    const {board} = await import("./render.js");
    const {projectDir} = await import("./spec.js");
    const files = process.argv.slice(4);
    if (files.length < 2 || files.length > 4) {
      throw new Error("Use: makevid compare <project> calm.json fast.json, with two to four files");
    }
    const dir =
      /[\\/]/.test(name) || existsSync(join(resolve(name), "video.json"))
        ? resolve(name)
        : projectDir(name);
    const {file, rows} = await board(
      dir,
      files.map(f => {
        const data = JSON.parse(readFileSync(f, "utf8"));
        return {name: f, ...(Array.isArray(data) ? {edits: data} : {video: data})};
      }),
    );
    console.log(file);
    rows.forEach((r, i) => console.error(`Row ${i + 1}: ${r.name}, ${r.timeline.seconds} s`));
  } else if (command === "inspect" && name) {
    const {inspect} = await import("./inspect.js");
    const {sentence} = await import("./check.js");
    const {projectDir} = await import("./spec.js");
    const dir = existsSync(join(resolve(name), "video.json")) ? resolve(name) : projectDir(name);
    const found = await inspect(dir);
    if (process.argv.includes("--json")) console.log(JSON.stringify(found, null, 2));
    else {
      console.log(`Score: ${found.score} of 100`);
      for (const p of found.problems) console.log(`problem: ${sentence(p)}`);
      for (const p of found.suggestions) console.log(`suggestion: ${sentence(p)}`);
      console.log(found.file);
    }
  } else if (command === "fix" && name) {
    const {fix} = await import("./check.js");
    const {projectDir} = await import("./spec.js");
    const dir = existsSync(join(resolve(name), "video.json")) ? resolve(name) : projectDir(name);
    const {applied, left} = await fix(dir);
    for (const x of applied) console.log(`corrected: ${x}`);
    for (const x of left) console.log(`left: ${x}`);
    if (!applied.length && !left.length) console.log("Everything is fine");
  } else if (["check", "preview", "still", "render", "eject"].includes(command) && name) {
    const {projectDir} = await import("./spec.js");
    const {check, sentence} = await import("./check.js");
    const {forecast} = await import("./estimate.js");
    const {deliver, ENGINE, plan, render, sheet, still} = await import("./render.js");
    const {strip} = await import("./timeline.js");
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
      const has = flag => process.argv.includes(flag);
      const after = flag => (has(flag) ? process.argv[process.argv.indexOf(flag) + 1] : undefined);
      if (has("--draft") && has("--kit")) throw new Error("A draft has no kit");
      const formats = after("--formats")?.split(",");
      for (const f of formats ?? []) {
        if (!["vertical", "square", "horizontal"].includes(f)) {
          throw new Error(`formats are vertical, square and horizontal; not ${f}`);
        }
      }
      const progress = k =>
        process.stderr.isTTY &&
        process.stderr.write(`\r${Math.round(k * 100)} % ${k === 1 ? "\n" : ""}`);
      if (command === "render" && !has("--draft"))
        console.error(forecast((await plan(dir)).timeline));
      /** @type {any} */
      const done =
        command === "preview"
          ? await sheet(
              dir,
              has("--scene")
                ? t => strip(t, after("--scene") ?? "")
                : value?.split(",").map(Number),
            )
          : command === "still"
            ? await still(dir, Number(value))
            : has("--kit") || formats
              ? await deliver(dir, {formats, progress})
              : await render(dir, {draft: has("--draft"), progress});
      warn(done);
      if (command === "render") {
        const missing = await (await import("./brief.js")).pending(dir);
        if (missing) console.error(missing);
      }
      console.log((done.files ?? [done.file]).join("\n"));
      if (done.reused) {
        console.error(`${done.reused} of ${done.scenes} scenes had not changed`);
      }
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
