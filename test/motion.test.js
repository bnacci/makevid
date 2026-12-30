import assert from "node:assert/strict";
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {animate} from "../src/animation.js";
import {synthesize, writeWav} from "../src/music.js";
import {plan, soundtrack} from "../src/render.js";
import {BACKDROPS, SOUNDS, Video} from "../src/spec.js";
import {build} from "../src/timeline.js";
import {connect} from "./client.js";

const home = mkdtempSync(join(tmpdir(), "makevid-motion-test-")), read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
const GOOD = "function draw(ctx, s) { ctx.fillStyle = s.colours.mark; ctx.fillRect(0, 0, s.width * s.k, s.height); }";

test("nothing is typed, coloured or moved by default", () => {
  const {scenes, theme, notes} = build(Video.parse({scenes: [{type: "hook", lines: ["Hot bread", "at eight"]}, {type: "end", title: "x"}]}));
  assert.equal(scenes[0].typing, undefined);
  assert.equal(scenes[0].effect, "rise");
  assert.equal(scenes[0].backdrop, "none");
  assert.equal(theme.backdrop, "none");
  const note = notes.find(n => n.code === "undecided");
  assert.match(note.message, /direction, theme\.backdrop, theme\.motion, theme\.transition, music\.style/);
  const decided = Video.parse({direction: "Warm", theme: {backdrop: "none", motion: "wave", transition: "bars"}, music: {style: "piano"}, scenes: [{type: "hook", lines: ["a"]}, {type: "hook", effect: "typed", lines: ["b"]}, {type: "text", title: "x", backdrop: "waves", leave: "fade"}]}), t = build(decided);
  assert.ok(!t.notes.some(n => n.code === "undecided"));
  assert.deepEqual(t.scenes.map(s => [s.effect, s.backdrop, s.leave]), [["wave", "none", "bars"], ["typed", "none", "bars"], [undefined, "waves", "fade"]]);
  assert.ok(t.scenes[1].typing > 0);
});

test("the guides name what exists, and their animation works", async () => {
  const motion = read("guide/motion.md"), sound = read("guide/sound.md");
  for (const b of BACKDROPS) assert.ok(motion.includes(`\`${b}\``), b);
  for (const s of SOUNDS) assert.ok(sound.includes(`\`${s}\``), s);
  assert.ok((await animate(home, "routes", motion.match(/```js\n([\s\S]*?)\n```/)[1], {data: {orders: 1240}})).times.length === 6);
  for (const text of [read("guide.md"), motion, sound]) assert.doesNotMatch(text, /`speak`|makevid speak/);
  assert.match(sound, /\*\*makevid does not generate voices\.\*\*/);
});

test("an animation that cannot be drawn is not kept, and the previous one stays", async t => {
  let asked = 0;
  const server = createServer((_, res) => { asked++; res.end("x"); }).listen(0, "127.0.0.1");
  await new Promise(ok => server.once("listening", ok));
  t.after(() => server.close());
  const dir = join(home, "bad"), {port} = server.address();
  mkdirSync(dir);
  await animate(dir, "a", GOOD, {});
  for (const [code, why] of [
    ["function draw(ctx, s) { ctx.fillRect(", /not valid JavaScript/], ["export function draw(ctx, s) {}", /no import, export/], ["const paint = 1; // nothing here", /called draw/],
    ["function draw(ctx, s) { ctx.fillRect(Math.random() * 9, 0, 1, 1); }", /Math\.random changes.*s\.random/], ["function draw(ctx, s) { ctx.fillText(Date.now(), 0, 0); }", /Date/],
    ["function draw(ctx, s) { setTimeout(() => {}, 1); }", /setTimeout does not work here/], ["async function draw(ctx, s) { ctx.fillRect(0, 0, 1, 1); }", /cannot be async/],
    ["function draw(ctx, s) { s.data.words.map(w => w); }", /animations\/a\.js at 0\.\d+ s/],
  ]) await assert.rejects(animate(dir, "a", code, {}), why, code);
  assert.equal(readFileSync(join(dir, "animations/a.js"), "utf8"), GOOD);
  assert.ok(!existsSync(join(dir, "animations/a.js.previous")));
  // It has no way out of the page, not even to this computer.
  await animate(dir, "net", `function draw(ctx, s) { for (const h of ["127.0.0.1", "localhost"]) { fetch("http://" + h + ":${port}/", {mode: "no-cors"}).catch(() => {}); new Image().src = "http://" + h + ":${port}/i"; const x = new XMLHttpRequest(); try { x.open("GET", "http://" + h + ":${port}/x", false); x.send(); } catch {} } }`, {});
  assert.equal(asked, 0);
});

test("an animation that never ends is stopped", async () => {
  const {spawn} = await import("node:child_process");
  const code = `import {animate} from ${JSON.stringify(new URL("../src/animation.js", import.meta.url).href)}; await animate(${JSON.stringify(join(home, "loop"))}, "loop", "function draw(ctx, s) { while (true) {} }", {}).then(() => console.log("kept"), e => console.log(e.message));`;
  mkdirSync(join(home, "loop"));
  const child = spawn(process.execPath, ["--input-type=module", "-e", code], {env: {...process.env, MAKEVID_ANIMATION_LIMIT: "8000"}});
  let out = "";
  child.stdout.on("data", d => out += d);
  assert.equal(await new Promise(ok => child.on("close", ok)), 0);
  assert.match(out, /did not finish drawing in 8 s/);
});

test("sounds are heard where the script puts them", async () => {
  const quiet = {music: {style: "none", effects: false}}, rms = (x, a, b) => Math.sqrt(x.slice(a * 48000, b * 48000).reduce((n, y) => n + y * y, 0) / ((b - a) * 48000));
  for (const sound of SOUNDS) {
    const t = build(Video.parse({...quiet, scenes: [{type: "text", title: "x", seconds: 5, sounds: [{at: 2, sound}]}]})), [l, r] = synthesize(t, {style: "none", effects: false});
    assert.ok(l.every(Number.isFinite) && r.every(y => Math.abs(y) <= 1), sound);
    assert.ok(rms(l, 0.5, 1.9) < 1e-4, `${sound} is early`);
    assert.ok(l.slice(2 * 48000, 4 * 48000).some(y => Math.abs(y) > 0.05), `${sound} is not heard`);
  }
  const dir = join(home, "door"), bell = Float32Array.from({length: 24000}, (_, i) => 0.5 * Math.sin(i / 10));
  mkdirSync(dir);
  writeWav(join(dir, "door.wav"), [bell, bell]);
  const write = sounds => writeFileSync(join(dir, "video.json"), JSON.stringify({...quiet, scenes: [{type: "text", title: "x", seconds: 4, sounds}, {type: "end", title: "x"}]}));
  write([{at: 1, file: "door.wav", volume: 1}]);
  const {video, timeline} = await plan(dir), [l] = await soundtrack(dir, timeline, video.music);
  assert.ok(rms(l, 0, 0.9) < 1e-4 && rms(l, 1.05, 1.4) > 0.1);
  write([{at: 1, file: "none.wav"}]);
  await assert.rejects(plan(dir), /none\.wav does not exist/);
  write([{at: 1}]);
  await assert.rejects(plan(dir), /needs sound or file/);
  write([{at: 9, sound: "ding"}]);
  assert.equal((await plan(dir)).timeline.problems.find(p => p.code === "late-sound").edits[0].path, "scenes[0].sounds[0]");
});

test("the agent draws, shows and lets the user hear", async t => {
  const client = await connect({MAKEVID_HOME: home});
  t.after(() => client.close());
  assert.match((await client.ok("guide", {topic: "motion"})).text, /^# Motion/);
  assert.match((await client.ok("guide", {topic: "sound"})).text, /^# Sound/);
  assert.match((await client.ok("save_video", {project: "shop", video: {scenes: [{type: "text", title: "Hi"}, {type: "end", title: "x"}]}})).text, /Nobody chose direction/);
  const made = await client.ok("animation", {project: "shop", name: "steam", code: GOOD, as: "backdrop", title: "Bread"});
  assert.match(made.text, /Kept as animations\/steam\.js/);
  assert.match((await client.call("animation", {project: "shop", name: "../out", code: GOOD})).text, /name/);
  await client.ok("edit_video", {project: "shop", edits: [{path: "theme.backdrop", value: "animations/steam.js"}, {path: "scenes[0]", value: {type: "animation", file: "animations/steam.js", title: "Hi"}}]});
  await client.ok("preview", {project: "shop", times: [0.5, 3]});
  const {text} = await client.ok("listen", {project: "shop", versions: [{style: "lofi", energy: 0.3}, {style: "piano"}], sounds: ["ding", "boom"]});
  for (const file of ["music-1-lofi.m4a", "music-2-piano.m4a", "sounds.m4a"]) { assert.ok(text.includes(file)); assert.ok(existsSync(join(home, "shop/out", file))); }
  // Listening decides nothing.
  assert.equal(JSON.parse(readFileSync(join(home, "shop/video.json"), "utf8")).music?.style, undefined);
});
