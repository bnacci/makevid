// Narration files, captions, before and after, and templates.
import assert from "node:assert/strict";
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {align, fromSubtitles, group, subtitles, words} from "../src/captions.js";
import {synthesize, writeWav} from "../src/music.js";
import {deliver, plan, soundtrack} from "../src/render.js";
import {STYLES, Video} from "../src/spec.js";
import {catalogue, TEMPLATES} from "../src/templates.js";
import {build} from "../src/timeline.js";
import {listen} from "../src/voice.js";

const home = mkdtempSync(join(tmpdir(), "makevid-voice-test-"));
const RATE = 48000;
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
/** Something that hums where there would be words. */
const hum = (path, seconds, spoken, level = 0.1) => {
  const ch = Float32Array.from({length: seconds * RATE}, (_, i) => {
    const t = i / RATE;
    return spoken.some(([a, b]) => t >= a && t < b)
      ? level * Math.sin(t * 1200) * (0.7 + 0.3 * Math.sin(t * 25))
      : 0;
  });
  writeWav(path, [ch, ch]);
};
const near = (a, b, by = 0.06) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const rms = (x, a, b) => {
  let sum = 0;
  const from = Math.round(a * RATE);
  const to = Math.round(b * RATE);
  for (let i = from; i < to; i++) sum += x[i] ** 2;
  return Math.sqrt(sum / (to - from));
};

test("words follow the pauses of the voice", () => {
  const list = align(words("First, connect your bank. Then send the report."), [
    [0.5, 1],
    [1.4, 2.6],
    [3.2, 4.6],
  ]);
  assert.equal(list.length, 8);
  near(list[0].from, 0.5);
  near(list[0].to, 1);
  near(list[1].from, 1.4);
  near(list[3].to, 2.6);
  near(list[4].from, 3.2);
  near(list[7].to, 4.6);
  list.forEach((w, i) => assert.ok(w.to >= w.from && (!i || w.from >= list[i - 1].from)));
  // More silences than punctuation is no trouble.
  for (const segments of [
    [
      [0, 1],
      [1.2, 2],
      [2.4, 2.6],
      [3, 5],
    ],
    [[0, 9]],
  ]) {
    assert.ok(
      align(words("One two three. Four"), segments).every(
        w => Number.isFinite(w.from) && Number.isFinite(w.to),
      ),
    );
  }
  assert.deepEqual(
    words("これは猫です。", "ja")
      .map(w => w.text)
      .join(""),
    "これは猫です。",
  );
  const groups = group(list);
  assert.deepEqual(
    groups.map(g => g.words.map(w => w.text).join(" ")),
    ["First,", "connect your bank.", "Then send the report."],
  );
  assert.ok(groups.every((g, i) => !i || g.from >= groups[i - 1].to));
});

test("subtitle files are exact", () => {
  const cues = subtitles(
    "WEBVTT\r\n\r\n1\r\n00:00:01,500 --> 00:00:02.500 align:start\r\n<b>Hello</b>\r\nthere\r\n\r\n00:03.000 --> 00:04.000\r\nBye",
  );
  assert.deepEqual(cues, [
    {from: 1.5, to: 2.5, text: "Hello there"},
    {from: 3, to: 4, text: "Bye"},
  ]);
  assert.deepEqual(
    group(fromSubtitles(cues)).map(g => g.from),
    [1.5, 3],
  );
});

test("a voice makes the scene long enough and the music go down, and captions are never uninvited", async () => {
  const dir = join(home, "say");
  const voice = {file: "assets/a.wav", text: "First, connect your bank. Then send the report."};
  mkdirSync(join(dir, "assets"), {recursive: true});
  hum(join(dir, "assets/a.wav"), 6, [
    [1, 1.6],
    [2, 3.2],
    [3.8, 5],
  ]);
  const {segments} = await listen(join(dir, "assets/a.wav"));
  assert.equal(segments.length, 3);
  near(segments[0][0], 1);
  near(segments[2][1], 5);
  const write = more =>
    writeFileSync(
      join(dir, "video.json"),
      JSON.stringify({
        scenes: [
          {type: "text", title: "Hi", voice, ...more.scene},
          {type: "text", title: "x", seconds: 5},
          {type: "end", title: "x"},
        ],
        ...more.video,
      }),
    );
  write({});
  let {video, timeline} = await plan(dir);
  let [s] = timeline.scenes;
  assert.ok(s.length >= 4.4 && s.length <= 5.1);
  assert.equal(s.captions, undefined);
  assert.ok(timeline.problems.every(p => p.code === "no-logo"));
  const mix = await soundtrack(dir, timeline, video.music);
  const silent = {...timeline, scenes: timeline.scenes.map(({voice: _, ...rest}) => rest)};
  const bed = await soundtrack(dir, silent, video.music);
  assert.ok(mix.every(ch => ch.length === bed[0].length && ch.every(y => Math.abs(y) < 0.96)));
  // In a silence of the voice there is only music, and it is lower; far from the voice it is as before.
  assert.ok(rms(mix[0], 2.45, 2.7) < rms(bed[0], 2.45, 2.7) * 0.35);
  near(rms(mix[0], s.b + 1, s.b + 3), rms(bed[0], s.b + 1, s.b + 3), 0.001);
  assert.ok(rms(mix[0], 1.3, 2.2) > 0.1);
  write({video: {captions: "highlight"}});
  ({timeline} = await plan(dir));
  assert.deepEqual(
    timeline.scenes[0].captions.map(g => g.words.length),
    [1, 3, 4],
  );
  near(timeline.scenes[0].captions[0].from, 0.2, 0.02);
  write({scene: {seconds: 2}});
  const [cut] = (await plan(dir)).timeline.problems;
  assert.equal(cut.code, "voice-cut");
  write({scene: {seconds: cut.edits[0].value}});
  assert.ok((await plan(dir)).timeline.problems.every(p => p.code !== "voice-cut"));
  write({video: {captions: "plain"}, scene: {voice: {file: voice.file}}});
  assert.equal((await plan(dir)).timeline.problems[0].code, "no-captions");
  hum(join(dir, "assets/a.wav"), 2, []);
  await assert.rejects(plan(dir), /no sound in assets\/a\.wav/);
  writeFileSync(join(dir, "assets/a.wav"), "not audio");
  await assert.rejects(plan(dir), /not audio ffmpeg can read/);
});

test("music of the user is lowered too", async () => {
  const dir = join(home, "own");
  mkdirSync(dir, {recursive: true});
  hum(join(dir, "song.wav"), 1, [[0, 1]], 0.4);
  hum(
    join(dir, "a.wav"),
    2,
    [
      [0, 0.8],
      [1.6, 2],
    ],
    0.02,
  );
  writeFileSync(
    join(dir, "video.json"),
    JSON.stringify({
      music: {file: "song.wav", effects: false},
      scenes: [
        {type: "text", title: "x", voice: {file: "a.wav"}, seconds: 3},
        {type: "end", title: "x"},
      ],
    }),
  );
  const {video, timeline} = await plan(dir);
  const [left] = await soundtrack(dir, timeline, video.music);
  assert.equal(left.length, Math.round(timeline.seconds * RATE));
  assert.ok(rms(left, 1.2, 1.6) < rms(left, 4, 5) * 0.35);
  assert.ok(rms(left, 0.3, 0.9) > 0.08);
});

test("the new scenes say what is wrong with them", () => {
  const make = (scene, more) =>
    build(
      Video.parse({theme: {logo: "a.svg"}, scenes: [scene, {type: "end", title: "x"}], ...more}),
    );
  assert.throws(
    () => make({type: "compare", before: {text: "a"}, after: {image: "b.png"}}),
    /an image each, or a text each/,
  );
  const pt = make(
    {type: "compare", before: {text: "a"}, after: {text: "b", label: "Hoje"}},
    {language: "pt-BR"},
  ).scenes[0];
  assert.deepEqual([pt.before.label, pt.after.label], ["Antes", "Hoje"]);
  const items = Array.from({length: 6}, () => "A line that is rather long to read here");
  const list = make({type: "list", items}).scenes[0];
  assert.ok(
    list.enters.every((x, i) => (i ? x > list.enters[i - 1] : x > 0)) &&
      list.enters.at(-1) < list.length - 0.8,
  );
  for (const scene of [
    {type: "list", items, seconds: 3},
    {type: "quote", quote: "word ".repeat(30).trim(), author: "x", seconds: 2},
    {type: "compare", before: {text: "a"}, after: {text: "b"}, seconds: 1},
  ]) {
    const [problem] = make(scene).problems;
    assert.deepEqual(
      make({...scene, seconds: problem.edits[0].value}).problems,
      [],
      problem.message,
    );
  }
  const spoken = build(
    Video.parse({
      scenes: [
        {
          type: "list",
          items: ["Connect it", "Send it"],
          voice: {file: "a", text: "First, connect it. Then, send it."},
        },
      ],
    }),
    {},
    {},
    {0: {segments: [[0, 4]], level: 0.1}},
  ).scenes[0];
  assert.ok(spoken.enters[0] > 0.5 && spoken.enters[1] > 2);
});

test("templates are valid and ask to be filled in", () => {
  for (const [name, {video, notes}] of Object.entries(TEMPLATES)) {
    assert.ok(catalogue().includes(name));
    assert.equal(notes.length, video.scenes.length, name);
    assert.equal(video.captions, undefined);
    const images = Object.fromEntries(
      video.scenes
        .flatMap(s => [s.image, s.before?.image, s.after?.image])
        .filter(Boolean)
        .map(f => [f, {width: 100, height: 100}]),
    );
    const recordings = Object.fromEntries(
      video.scenes
        .filter(s => s.recording)
        .map(s => [s.recording, {width: 1000, height: 900, steps: [{image: "a.jpg"}]}]),
    );
    const {problems, seconds} = build(Video.parse(video), recordings, images);
    assert.ok(
      problems.some(p => p.code === "placeholder"),
      name,
    );
    assert.ok(seconds >= 12 && seconds <= 40, `${name} ${seconds}`);
  }
});

test("the kit has the words of the voice, and they are not on screen", async () => {
  const dir = join(home, "kit");
  mkdirSync(dir);
  hum(join(dir, "one.wav"), 2, [
    [0.2, 0.8],
    [1.1, 1.8],
  ]);
  writeFileSync(
    join(dir, "video.json"),
    JSON.stringify({
      format: "square",
      fps: 24,
      scenes: [
        {type: "text", title: "a", seconds: 1},
        {type: "text", title: "b", voice: {file: "one.wav", text: "Hot bread. At eight."}},
      ],
    }),
  );
  const {files, timeline} = await deliver(dir);
  assert.ok(files.some(f => f.endsWith("kit.srt")));
  const [first, ...rest] = subtitles(readFileSync(join(dir, "out/kit.srt"), "utf8"));
  assert.match([first, ...rest].map(c => c.text).join(" "), /^Hot bread\. At eight\.$/);
  // On the clock of the video: the first scene lasts one second.
  near(first.from, 1.2, 0.1);
  assert.equal(timeline.scenes[1].captions, undefined);
});

test("each style has its own sound, and energy fills it", () => {
  const drums = (style, energy, seed = 2) => {
    const t = build(
      Video.parse({music: {style}, scenes: [{type: "text", title: "x", seconds: 8}]}),
    );
    const [l] = synthesize(t, {style, energy, seed});
    assert.ok(l.some(y => y) && l.every(y => Number.isFinite(y)), style);
    if (style !== "cinematic") {
      let high = 0;
      let all = 0;
      for (let i = 1; i < l.length; i++) {
        high += (l[i] - l[i - 1]) ** 2;
        all += l[i] ** 2;
      }
      return high / all;
    }
    // Its drums are deep: what says that more happens is how often it gets louder at once.
    const parts = Array.from({length: Math.floor(l.length / 960)}, (_, i) =>
      Math.sqrt(l.subarray(i * 960, i * 960 + 960).reduce((n, y) => n + y * y, 0) / 960),
    );
    return parts.reduce((n, y, i) => n + Math.max(0, y - (parts[i - 1] ?? 0)), 0);
  };
  for (const style of Object.keys(STYLES)) {
    // Each seed has another band: what holds is the style, and not one of its pieces.
    const all = energy => [2, 3, 4].reduce((n, seed) => n + drums(style, energy, seed), 0);
    assert.ok(all(1) > all(0) * 1.1, style);
  }
  assert.equal(drums("drive"), drums("drive", 0.6));
});

test("what is left of a template is said, and code is not taken for it", () => {
  const found = scene =>
    build(Video.parse({scenes: [scene]})).problems.filter(p => p.code === "placeholder").length;
  for (const title of ["<Product>", "Meet <version>", "<Nome do produto>", "<What it does> now"]) {
    assert.equal(found({type: "text", title}), 1, title);
  }
  for (const title of ["The <picture> tag", '<img src="a.svg">', "</b>", "<br />", "1 < 2 > 0"]) {
    assert.equal(found({type: "text", title}), 0, title);
  }
  const items = ["<picture>", '  <img src="./banner.svg">', "Array<User name>"];
  assert.equal(found({type: "graphic", graphics: [{kind: "code", items}]}), 0);
});
