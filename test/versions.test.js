// Going back, choosing between versions, measuring, and rendering only what changed.
import assert from "node:assert/strict";
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync} from "node:fs";
import {rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {basename, join} from "node:path";
import {after, test} from "node:test";
import {check, fix} from "../src/check.js";
import {recent} from "../src/recent.js";
import {differences} from "../src/history.js";
import {inspect} from "../src/inspect.js";
import {board, deliver, render, sheet} from "../src/render.js";
import {strip} from "../src/timeline.js";
import {ffmpegPath, probe, run} from "../src/tools.js";
import {connect} from "./client.js";

const home = mkdtempSync(join(tmpdir(), "makevid-versions-"));
// Found before the folder changes: it may be installed in the real one.
process.env.MAKEVID_FFMPEG = await ffmpegPath();
process.env.MAKEVID_HOME = home;
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
const project = (name, video) => {
  const dir = join(home, name);
  mkdirSync(join(dir, "assets"), {recursive: true});
  writeFileSync(join(dir, "video.json"), JSON.stringify(video));
  return dir;
};
const read = dir => JSON.parse(readFileSync(join(dir, "video.json"), "utf8"));
/** How alike the pictures of two videos are, in dB, at their worst frame, and how many there are. */
async function alike(a, b) {
  const {stderr} = await run(await ffmpegPath(), [
    "-hide_banner",
    "-i",
    a,
    "-i",
    b,
    "-lavfi",
    "[0:v][1:v]psnr",
    "-an",
    "-f",
    "null",
    "-",
  ]);
  const worst = stderr.match(/min:([\d.]+|inf)/)[1];
  return {
    worst: worst === "inf" ? Infinity : Number(worst),
    frames: Number(stderr.match(/frame=\s*(\d+)(?![\s\S]*frame=)/)[1]),
  };
}

const short = {
  format: "square",
  fps: 24,
  // Each style has its own pace: said here, changing the style moves no cut.
  bpm: 120,
  music: {style: "calm"},
  theme: {accent: "#0a7a5a", transition: "push", backdrop: "waves"},
  scenes: [
    {type: "text", title: "One", seconds: 1.5},
    {type: "text", title: "Two", seconds: 1.5},
    {type: "text", title: "Three", seconds: 1.5},
    {type: "end", title: "Four", seconds: 2},
  ],
};

test("a change draws only its scene and its neighbours, and nobody can tell", async () => {
  const dir = project("some", short);
  assert.equal((await render(dir)).reused, 0);
  assert.equal((await render(dir)).reused, 4);
  const next = structuredClone(short);
  next.scenes[3].title = "Another end";
  // Neither of these is seen.
  next.music.style = "bright";
  next.scenes[0].moment = "quiet";
  writeFileSync(join(dir, "video.json"), JSON.stringify(next));
  const some = await render(dir);
  assert.deepEqual([some.reused, some.scenes], [2, 4]);
  const whole = await render(project("whole", next));
  assert.equal(whole.reused, 0);
  const {worst, frames} = await alike(some.file, whole.file);
  assert.equal(frames, 156);
  assert.ok(worst > 45, `${worst} dB`);
  // Only what the current version uses is kept.
  assert.equal(readdirSync(join(dir, ".cache/square")).length, 4);
  assert.deepEqual([(await probe(some.file)).seconds, (await probe(some.file)).audio], [6.5, true]);
});

test("a render that was stopped goes on from where it was", async () => {
  const dir = project("stopped", short);
  const stop = new AbortController();
  await assert.rejects(
    render(dir, {signal: stop.signal, progress: k => k > 0.6 && stop.abort()}),
    /abort/i,
  );
  assert.ok(!existsSync(join(dir, "out/stopped.mp4")));
  const {reused, file} = await render(dir);
  assert.ok(reused >= 1 && reused < 4, `${reused}`);
  assert.equal((await probe(file)).seconds, 6.5);
});

test("a draft is small, and does not take the place of the video", async () => {
  const dir = project("draft", short);
  const {file} = await render(dir, {draft: true});
  assert.equal(basename(file), "draft-draft.mp4");
  assert.deepEqual([(await probe(file)).width, (await probe(file)).height], [480, 480]);
});

test("the kit has what is needed to publish", async () => {
  const dir = project("kit", {
    ...short,
    cover: 2,
    post: {text: "Bread at eight.", hashtags: ["bread", "pão"]},
    scenes: short.scenes.slice(2),
  });
  const {files} = await deliver(dir, {formats: ["square", "horizontal"]});
  assert.deepEqual(
    files.map(f => basename(f)),
    ["kit.mp4", "kit.jpg", "kit-horizontal.mp4", "kit-horizontal.jpg", "kit.txt"],
  );
  assert.equal(readFileSync(join(dir, "out/kit.txt"), "utf8"), "Bread at eight.\n\n#bread #pão\n");
  assert.equal((await probe(files[3])).width, 1920);
});

test("inspect finds what a picture hides, and fix corrects what it can", async () => {
  const dir = project("bad", {
    theme: {accent: "#ffd400", dark: "#101010", light: "#ffffff"},
    scenes: [
      {type: "hook", lines: ["Cold", "coffee?"], highlight: 1, seconds: 3},
      {type: "text", title: "Grey", color: "#777777", background: "#666666", seconds: 3},
      {
        type: "text",
        title: "Too much",
        text: "A line that goes on and on, with many more words than anybody could read in a second",
        background: "light",
        seconds: 1,
      },
      {type: "end", title: "Bye", seconds: 4},
    ],
  });
  const found = await inspect(dir);
  // The colour of the highlight is the one of the user.
  assert.equal(found.scenes[0].texts[1].colour, "#ffd400");
  assert.ok(found.scenes[0].texts[1].contrast > 10);
  const codes = found.problems.map(p => `${p.code} ${p.path}`);
  assert.ok(codes.includes("low-contrast scenes[1].title"), codes.join());
  assert.ok(codes.includes("no-time-to-read scenes[2].seconds"), codes.join());
  assert.ok(!codes.some(c => c.includes("overlap")), codes.join());
  assert.ok(found.score < 80 && existsSync(found.file));
  assert.ok(found.suggestions.some(s => s.code === "undecided"));
  const {applied} = await fix(dir);
  assert.ok(applied.length >= 2, applied.join());
  const after = await inspect(dir);
  assert.deepEqual(after.problems, []);
  assert.ok(after.score > found.score);
  assert.equal(read(dir).scenes[1].color, undefined);
  // No word was touched.
  assert.equal(read(dir).scenes[2].title, "Too much");
});

test("versions side by side, and a scene as a strip", async () => {
  const dir = project("ideas", short);
  const {file, rows} = await board(dir, [
    {name: "calm", edits: [{path: "theme.motion", value: "fade"}]},
    {name: "other", video: {scenes: [{type: "words", words: ["Now", "or", "never"]}]}},
  ]);
  assert.ok(existsSync(file));
  assert.deepEqual(
    rows.map(r => r.timeline.scenes.length),
    [4, 1],
  );
  assert.deepEqual(read(dir), short);
  await assert.rejects(
    board(dir, [{name: "broken", edits: [{path: "scenes[0].type", value: "x"}]}, {name: "b"}]),
    /broken: /,
  );
  const {times} = await sheet(dir, t => strip(t, 1, 4));
  assert.ok(times.length === 4 && times[0] > 1.5 && times[3] < 3);
  await assert.rejects(
    sheet(dir, t => strip(t, "none")),
    /no scene none/,
  );
});

test("the user can go back, and forward again", async t => {
  const client = await connect({MAKEVID_HOME: home});
  t.after(() => client.close());
  const dir = join(home, "back");
  const scenes = [
    {type: "text", id: "first", title: "A"},
    {type: "end", title: "x"},
  ];
  await client.ok("brief", {project: "back", material: "No"});
  await client.ok("save_video", {project: "back", video: {scenes}});
  const edited = await client.ok("edit_video", {
    project: "back",
    edits: [{path: "scenes[first].title", value: "B"}],
  });
  assert.match(edited.text, /scenes\[0\]\.title: "A" → "B"/);
  await client.ok("edit_video", {
    project: "back",
    edits: [{path: "music.style", value: "trap"}],
  });
  // What was changed by hand is not lost either.
  const mine = read(dir);
  mine.scenes[1].title = "by hand";
  writeFileSync(join(dir, "video.json"), JSON.stringify(mine));
  assert.match((await client.ok("history", {project: "back"})).text, /2 versions to go back to/);
  await client.ok("history", {project: "back", go: "undo", steps: 2});
  assert.equal(read(dir).scenes[0].title, "A");
  await client.ok("history", {project: "back", go: "redo", steps: 2});
  assert.equal(read(dir).scenes[1].title, "by hand");
  assert.match(
    (await client.call("history", {project: "back", go: "redo"})).text,
    /Nothing was undone/,
  );
  assert.match(
    (
      await client.call("edit_video", {
        project: "back",
        edits: [{path: "scenes[nobody].title", value: "x"}],
      })
    ).text,
    /no scene has the id "nobody"/,
  );
  assert.match(
    (await client.ok("guide")).text,
    /The last videos made here[\s\S]*- back: opens with `text`, ends with `end, center`, music `trap`/,
  );
});

test("a list that grows shows only what came in", () => {
  assert.deepEqual(differences({s: ["a", "b"]}, {s: ["a", "c", "b"]}), [
    {path: "s[1]", from: [], to: ["c"]},
  ]);
});

test("a browser that does not open gives way to one that does", async () => {
  const code = `import {check} from ${JSON.stringify(new URL("../src/tools.js", import.meta.url).href)}; console.log(JSON.stringify(await check()));`;
  const gone = join(home, "no-such-chrome");
  const {stdout} = await run(process.execPath, ["--input-type=module", "-e", code], {
    env: {...process.env, MAKEVID_CHROMIUM: gone},
  });
  const {browser, browserPath, browserTried} = JSON.parse(stdout);
  assert.match(browser, /Chromium \d/);
  assert.notEqual(browserPath, gone);
  assert.ok(browserTried[0].startsWith(gone));
});

test("a video that ends like the last ones is said, with a way out", async () => {
  const folder = join(home, "ends");
  const make = (name, last) => {
    mkdirSync(join(folder, name), {recursive: true});
    writeFileSync(
      join(folder, name, "video.json"),
      JSON.stringify({
        bpm: 120,
        scenes: [{type: "text", title: "a"}, {type: "text", title: "b"}, last],
      }),
    );
    return join(folder, name);
  };
  make("one", {type: "end", title: "x"});
  const two = make("two", {type: "end", title: "y"});
  const code = async dir => (await check(dir)).problems.find(p => p.code === "same-ending");
  const problem = await code(two);
  assert.match(problem.message, /"one"/);
  await fix(two);
  assert.equal(
    JSON.parse(readFileSync(join(two, "video.json"), "utf8")).scenes[2].layout,
    "corner",
  );
  assert.equal(await code(two), undefined);
  // Any other last scene is this video's own.
  assert.equal(await code(make("three", {type: "text", title: "z"})), undefined);
  const list = recent({folder}).map(v => v.ends);
  assert.deepEqual(list.sort(), ["end, center", "end, corner", "text"]);
});

test("the ends as pages are whole in every format", async () => {
  await Promise.all(
    ["vertical", "horizontal", "square"].map(async format => {
      const dir = join(home, format, "pages");
      mkdirSync(dir, {recursive: true});
      writeFileSync(
        join(dir, "video.json"),
        JSON.stringify({
          format,
          scenes: ["fill", "corner"].flatMap(layout => [
            {type: "end", layout, title: "Nothing was lost today", seconds: 3},
            {
              type: "end",
              layout,
              title: "Bread at eight",
              text: "12 Flower Street",
              button: "acme.example",
              background: "light",
              seconds: 4,
            },
          ]),
        }),
      );
      const {problems, scenes} = await inspect(dir);
      assert.deepEqual(
        problems.map(p => p.message),
        [],
        format,
      );
      assert.equal(scenes[0].texts[0].text, "Nothing was lost today");
      assert.equal(scenes[3].texts.length, 3);
    }),
  );
});

test("a bar of the whole video is drawn again when the video grows", async () => {
  const script = seconds => ({
    ...short,
    scenes: [
      {type: "text", title: "One", seconds: 1.5, graphics: [{kind: "timebar"}]},
      {type: "text", title: "Two", seconds: 1.5},
      {type: "text", title: "Three", seconds: 1.5},
      {type: "text", title: "Four", seconds},
    ],
  });
  const dir = project("bar", script(1.5));
  await render(dir, {draft: true});
  writeFileSync(join(dir, "video.json"), JSON.stringify(script(3)));
  // The last one is longer, its neighbour sees it, and the bar goes slower in the first two.
  assert.equal((await render(dir, {draft: true})).reused, 0);
});
