// Animations, backdrops, transitions, movements of the titles, endings and music.
import assert from "node:assert/strict";
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {animate} from "../src/animation.js";
import {synthesize, writeWav} from "../src/music.js";
import {plan, sheet, soundtrack} from "../src/render.js";
import {BACKDROPS, MOTIONS, SOUNDS, STYLES, TRANSITIONS, Video} from "../src/spec.js";
import {build} from "../src/timeline.js";
import {launchBrowser} from "../src/tools.js";
import {ALWAYS, body} from "../src/skills.js";
import {connect} from "./client.js";

const home = mkdtempSync(join(tmpdir(), "makevid-motion-test-"));
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
const GOOD =
  "function draw(ctx, s) { ctx.fillStyle = s.colours.mark; ctx.fillRect(0, 0, s.width * s.k, s.height); }";

test("nothing is typed, coloured or moved by default", () => {
  const {scenes, theme, notes} = build(
    Video.parse({
      scenes: [
        {type: "hook", lines: ["Hot bread", "at eight"]},
        {type: "end", title: "x"},
      ],
    }),
  );
  assert.equal(scenes[0].typing, undefined);
  assert.equal(scenes[0].effect, "rise");
  assert.equal(scenes[0].backdrop, "none");
  assert.equal(theme.backdrop, "none");
  const note = notes.find(n => n.code === "undecided");
  assert.match(
    note.message,
    /direction, theme\.backdrop, theme\.motion, theme\.transition, music\.style/,
  );
  const decided = Video.parse({
    direction: "Warm",
    theme: {backdrop: "none", motion: "wave", transition: "bars"},
    music: {style: "piano"},
    scenes: [
      {type: "hook", lines: ["a"]},
      {type: "hook", effect: "typed", lines: ["b"]},
      {type: "text", title: "x", backdrop: "waves", leave: "fade"},
    ],
  });
  const t = build(decided);
  assert.ok(!t.notes.some(n => n.code === "undecided"));
  assert.deepEqual(
    t.scenes.map(s => [s.effect, s.backdrop, s.leave]),
    [
      ["wave", "none", "bars"],
      ["typed", "none", "bars"],
      [undefined, "waves", "fade"],
    ],
  );
  assert.ok(t.scenes[1].typing > 0);
});

test("the guides name what exists, and their animation works", async () => {
  const motion = read("guide/motion.md");
  const sound = read("guide/sound.md");
  for (const b of BACKDROPS) assert.ok(motion.includes(`\`${b}\``), b);
  for (const m of [...MOTIONS, ...TRANSITIONS]) assert.ok(motion.includes(`\`${m}\``), m);
  for (const s of [...SOUNDS, ...Object.keys(STYLES)]) {
    assert.ok(sound.includes(`\`${s}\``), s);
  }
  assert.ok(
    (
      await animate(home, "routes", motion.match(/```js\n([\s\S]*?)\n```/)[1], {
        data: {orders: 1240},
      })
    ).times.length === 6,
  );
  for (const text of [read("guide.md"), motion, sound]) {
    assert.doesNotMatch(text, /`speak`|makevid speak/);
  }
  assert.match(sound, /\*\*makevid does not generate voices\.\*\*/);
});

test("an animation that cannot be drawn is not kept, and the previous one stays", async t => {
  let asked = 0;
  const server = createServer((_, res) => {
    asked++;
    res.end("x");
  }).listen(0, "127.0.0.1");
  await new Promise(ok => server.once("listening", ok));
  t.after(() => server.close());
  const dir = join(home, "bad");
  const {port} = server.address();
  mkdirSync(dir);
  await animate(dir, "a", GOOD, {});
  for (const [code, why] of [
    ["function draw(ctx, s) { ctx.fillRect(", /not valid JavaScript/],
    ["export function draw(ctx, s) {}", /no import, export/],
    ["const paint = 1; // nothing here", /called draw/],
    [
      "function draw(ctx, s) { ctx.fillRect(Math.random() * 9, 0, 1, 1); }",
      /Math\.random changes.*s\.random/,
    ],
    ["function draw(ctx, s) { ctx.fillText(Date.now(), 0, 0); }", /Date/],
    ["function draw(ctx, s) { setTimeout(() => {}, 1); }", /setTimeout does not work here/],
    ["async function draw(ctx, s) { ctx.fillRect(0, 0, 1, 1); }", /cannot be async/],
    ["function draw(ctx, s) { s.data.words.map(w => w); }", /animations\/a\.js at \d\.\d+ s/],
  ]) {
    await assert.rejects(animate(dir, "a", code, {}), why, code);
  }
  assert.equal(readFileSync(join(dir, "animations/a.js"), "utf8"), GOOD);
  assert.ok(!existsSync(join(dir, "animations/a.js.previous")));
  // It has no way out of the page, not even to this computer.
  await animate(
    dir,
    "net",
    `function draw(ctx, s) { for (const h of ["127.0.0.1", "localhost"]) { fetch("http://" + h + ":${port}/", {mode: "no-cors"}).catch(() => {}); new Image().src = "http://" + h + ":${port}/i"; const x = new XMLHttpRequest(); try { x.open("GET", "http://" + h + ":${port}/x", false); x.send(); } catch {} } }`,
    {},
  );
  assert.equal(asked, 0);
});

test("an animation that never ends is stopped", async () => {
  const {spawn} = await import("node:child_process");
  const code = `import {animate} from ${JSON.stringify(new URL("../src/animation.js", import.meta.url).href)}; await animate(${JSON.stringify(join(home, "loop"))}, "loop", "function draw(ctx, s) { while (true) {} }", {}).then(() => console.log("kept"), e => console.log(e.message));`;
  mkdirSync(join(home, "loop"));
  const child = spawn(process.execPath, ["--input-type=module", "-e", code], {
    env: {...process.env, MAKEVID_ANIMATION_LIMIT: "8000", MAKEVID_WORKERS: "1"},
  });
  let out = "";
  child.stdout.on("data", d => (out += d));
  assert.equal(await new Promise(ok => child.on("close", ok)), 0);
  assert.match(out, /did not finish drawing in 8 s/);
});

test("sounds are heard where the script puts them", async () => {
  const quiet = {music: {style: "none", effects: false}};
  const rms = (x, a, b) =>
    Math.sqrt(x.slice(a * 48000, b * 48000).reduce((n, y) => n + y * y, 0) / ((b - a) * 48000));
  for (const sound of SOUNDS) {
    const t = build(
      Video.parse({
        ...quiet,
        scenes: [{type: "text", title: "x", seconds: 5, sounds: [{at: 2, sound}]}],
      }),
    );
    const [l, r] = synthesize(t, {style: "none", effects: false});
    assert.ok(l.every(Number.isFinite) && r.every(y => Math.abs(y) <= 1), sound);
    assert.ok(rms(l, 0.5, 1.9) < 1e-4, `${sound} is early`);
    assert.ok(
      l.slice(2 * 48000, 4 * 48000).some(y => Math.abs(y) > 0.05),
      `${sound} is not heard`,
    );
  }
  const dir = join(home, "door");
  const bell = Float32Array.from({length: 24000}, (_, i) => 0.5 * Math.sin(i / 10));
  mkdirSync(dir);
  writeWav(join(dir, "door.wav"), [bell, bell]);
  const write = sounds =>
    writeFileSync(
      join(dir, "video.json"),
      JSON.stringify({
        ...quiet,
        scenes: [
          {type: "text", title: "x", seconds: 4, sounds},
          {type: "end", title: "x"},
        ],
      }),
    );
  write([{at: 1, file: "door.wav", volume: 1}]);
  const {video, timeline} = await plan(dir);
  const [l] = await soundtrack(dir, timeline, video.music);
  assert.ok(rms(l, 0, 0.9) < 1e-4 && rms(l, 1.05, 1.4) > 0.1);
  write([{at: 1, file: "none.wav"}]);
  await assert.rejects(plan(dir), /none\.wav does not exist/);
  write([{at: 1}]);
  await assert.rejects(plan(dir), /needs sound or file/);
  write([{at: 9, sound: "ding"}]);
  assert.equal(
    (await plan(dir)).timeline.problems.find(p => p.code === "late-sound").edits[0].path,
    "scenes[0].sounds[0]",
  );
});

test("the agent draws, shows and lets the user hear", async t => {
  const client = await connect({MAKEVID_HOME: home});
  t.after(() => client.close());
  assert.match((await client.ok("guide", {topic: "motion"})).text, /^# Motion/);
  assert.match((await client.ok("guide", {topic: "sound"})).text, /^# Sound/);
  await client.ok("brief", {project: "shop", material: "No, nothing"});
  assert.match(
    (
      await client.ok("save_video", {
        project: "shop",
        video: {
          scenes: [
            {type: "text", title: "Hi"},
            {type: "end", title: "x"},
          ],
        },
      })
    ).text,
    /Nobody chose direction/,
  );
  const made = await client.ok("animation", {
    project: "shop",
    name: "steam",
    code: GOOD,
    as: "backdrop",
    title: "Bread",
  });
  assert.match(made.text, /Kept as animations\/steam\.js/);
  assert.match(
    (await client.call("animation", {project: "shop", name: "../out", code: GOOD})).text,
    /name/,
  );
  await client.ok("edit_video", {
    project: "shop",
    edits: [
      {path: "theme.backdrop", value: "animations/steam.js"},
      {path: "scenes[0]", value: {type: "animation", file: "animations/steam.js", title: "Hi"}},
    ],
  });
  await client.ok("preview", {project: "shop", times: [0.5, 3]});
  const {text} = await client.ok("listen", {
    project: "shop",
    versions: [{style: "lofi", energy: 0.3}, {style: "piano"}],
    sounds: ["ding", "boom"],
  });
  for (const file of ["music-1-lofi.m4a", "music-2-piano.m4a", "sounds.m4a"]) {
    assert.ok(text.includes(file));
    assert.ok(existsSync(join(home, "shop/out", file)));
  }
  // Listening decides nothing.
  assert.equal(
    JSON.parse(readFileSync(join(home, "shop/video.json"), "utf8")).music?.style,
    undefined,
  );
});

test("the music never stops at a scene, and nothing sounds uninvited", () => {
  const scenes = [
    {type: "hook", lines: ["a"], seconds: 4},
    {type: "logo", name: "x", seconds: 4},
    {type: "words", words: ["a", "b", "c", "d"]},
    {type: "list", items: ["a", "b"], seconds: 4},
    {type: "end", title: "x", seconds: 6},
  ];
  const make = (style, list, more) => {
    const t = build(Video.parse({music: {style, ...more}, scenes: list}));
    return [t, synthesize(t, {style, seed: 2, ...more})[0]];
  };
  for (const style of Object.keys(STYLES)) {
    const [t, sound] = make(style, scenes);
    const [plain, same] = make(style, [{type: "text", title: "x", seconds: t.seconds}]);
    assert.equal(t.seconds, plain.seconds);
    assert.deepEqual(sound, same, `${style} changes with the scenes`);
    // From second to second, no hole until the last bar. Some pieces start without the drums.
    const second = Array.from({length: Math.floor(t.seconds) - 3}, (_, k) =>
      Math.hypot(...Array.from({length: 480}, (_, i) => sound[k * 48000 + i * 100])),
    );
    assert.ok(
      Math.min(...second) > Math.max(...second) * 0.2,
      `${style} ${second.map(x => x.toFixed(1))}`,
    );
  }
  // An effect is added over the music, which stays where it was.
  const [, bed] = make("piano", [{type: "text", title: "x", seconds: 10}]);
  const [, both] = make("piano", [
    {type: "text", title: "x", seconds: 10, sounds: [{at: 5, sound: "boom", volume: 1}]},
  ]);
  assert.deepEqual(both.slice(0, 4.9 * 48000), bed.slice(0, 4.9 * 48000));
  assert.notDeepEqual(both.slice(5 * 48000, 6 * 48000), bed.slice(5 * 48000, 6 * 48000));
});

test("the end asks for nothing", () => {
  for (const scene of [
    {type: "end", title: "See you tomorrow"},
    {type: "end", title: "x", logo: false, button: "@shop", style: "underline"},
    {type: "text", title: "x"},
    {type: "quote", quote: "Good", author: "Ana"},
  ]) {
    assert.deepEqual(
      build(Video.parse({scenes: [{type: "text", title: "x"}, scene]})).problems,
      [],
    );
  }
  const [problem] = build(
    Video.parse({scenes: [{type: "text", title: "Ready at eight", emphasis: {text: "at nine"}}]}),
  ).problems;
  assert.equal(problem.code, "no-such-text");
  assert.deepEqual(
    build(
      Video.parse({
        scenes: [{type: "hook", lines: ["Ready", "at Eight!"], emphasis: {text: "at eight"}}],
      }),
    ).problems,
    [],
  );
});

test("both scenes are on screen in a transition, and none is left over", async () => {
  const dir = join(home, "cuts");
  const colours = {accent: "#d02020", light: "#f0f0f0", dark: "#101010"};
  const soft = TRANSITIONS.filter(x => !["cut", "square", "circle", "bars", "curtain"].includes(x));
  mkdirSync(dir);
  const write = scenes =>
    writeFileSync(join(dir, "video.json"), JSON.stringify({bpm: 120, theme: colours, scenes}));
  write(
    soft.flatMap(leave => [
      {type: "text", title: ".", seconds: 2, background: "accent", leave},
      {type: "text", title: ".", seconds: 2, background: "light", leave: "cut"},
    ]),
  );
  // All in one image: a browser per moment takes minutes on a slow computer.
  const cut = name => 2 + soft.indexOf(name) * 4;
  const {file} = await sheet(dir, [
    ...soft.flatMap(name => [cut(name) - 0.6, cut(name) + 0.6]),
    cut("melt"),
    cut("morph"),
  ]);
  const browser = await launchBrowser();
  let moments;
  try {
    const page = await browser.newPage();
    // Of each moment, its colour near the middle and in two corners.
    moments = await page.evaluate(
      async ([src, count]) => {
        const i = new Image();
        i.src = src;
        await i.decode();
        const c = document.createElement("canvas");
        c.width = i.width;
        c.height = i.height;
        const g = c.getContext("2d");
        g.drawImage(i, 0, 0);
        const [columns, rows, gap] = [6, Math.ceil(count / 6), 6];
        const w = (i.width - gap * (columns - 1)) / columns;
        const h = (i.height - gap * (rows - 1)) / rows;
        const at = (n, x, y) => {
          const left = (n % columns) * (w + gap) + x * w;
          const top = Math.floor(n / columns) * (h + gap) + y * h;
          return [...g.getImageData(left | 0, top | 0, 1, 1).data].slice(0, 3);
        };
        return Array.from({length: count}, (_, n) => [
          at(n, 0.5, 0.45),
          at(n, 0.02, 0.02),
          at(n, 0.98, 0.98),
        ]);
      },
      [`data:image/jpeg;base64,${readFileSync(file).toString("base64")}`, soft.length * 2 + 2],
    );
  } finally {
    await browser.close();
  }
  for (const [i, name] of soft.entries()) {
    const [before, after] = moments.slice(i * 2);
    for (const [r, g] of before) assert.ok(r > 190 && g < 60, `${name} before ${r} ${g}`);
    for (const [r, g] of after) assert.ok(r > 220 && g > 220, `${name} after ${r} ${g}`);
  }
  const [melt, morph] = moments.slice(-2);
  // In a melt the background is between both colours, everywhere at once.
  for (const [r, g] of melt) assert.ok(r > 200 && g > 70 && g < 215, `${r} ${g}`);
  // In a morph, the centre has the new colour while the corners keep the old one.
  assert.ok(morph[0][1] > 200 && morph[1][1] < 60, `${morph}`);
});

test("every agent reads the skills that keep a video good", async t => {
  const client = await connect({MAKEVID_HOME: home});
  t.after(() => client.close());
  const main = (await client.ok("guide")).text;
  const other = (await client.ok("guide", {topic: "review"})).text;
  for (const name of ALWAYS) {
    const line = body(name).split("\n").at(-1);
    assert.ok(main.includes(line), name);
    assert.ok(!other.includes(line), name);
  }
  assert.match(main.split("\n\n")[1], /^\*\*Before anything else[\s\S]*pictures, videos, music/);
  await client.ok("brief", {project: "kept", material: "No"});
  await client.ok("save_video", {
    project: "kept",
    video: {
      direction: "Warm",
      decisions: ["Ends without an address"],
      scenes: [{type: "text", title: "Hi"}],
    },
  });
  assert.match((await client.ok("get_video", {project: "kept"})).text, /Ends without an address/);
});
