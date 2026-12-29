import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {parseAndroid} from "../src/drivers/phone.js";
import {visible} from "../src/drivers/web.js";
import {synthesize} from "../src/music.js";
import {edit, explain, Video} from "../src/spec.js";
import {build, contrast, direct, moments} from "../src/timeline.js";

const recording = {width: 1000, height: 900, device: "window", steps: [
  {image: "screens/a-0.jpg"}, {kind: "type", click: [500, 100], box: [400, 80, 200, 40]},
  {image: "screens/a-1.jpg", changed: [400, 80, 200, 40]}, {image: "screens/a-2.jpg", changed: [400, 80, 200, 40]},
  {kind: "click", click: [900, 800], box: [860, 780, 80, 40]}, {image: "screens/a-3.jpg", changed: [100, 300, 500, 300]},
]};
const scenes = [{type: "hook", lines: ["Lost", "again?"], highlight: 1}, {type: "logo", name: "Acme"}, {type: "screen", title: "Find", recording: "a", result: "success"},
  {type: "words", words: ["One.", "Two.", "Three."]}, {type: "end", title: "Try it", button: "acme.example"}];
const video = extra => Video.parse({scenes, ...extra});

test("every cut falls on a beat and scenes follow each other", () => {
  for (const bpm of [90, 120, 133]) {
    const t = build(video({bpm}), {a: recording});
    t.scenes.forEach((s, i) => {
      assert.ok(Math.abs(s.a / t.beat - Math.round(s.a / t.beat)) < 1e-6);
      assert.equal(s.a, i ? t.scenes[i - 1].b : 0);
    });
    assert.ok(moments(t).every(m => m >= 0 && m < t.seconds));
  }
});

test("the direction stays inside the picture and in order", () => {
  for (const length of [1, 2, 3.5, 6]) for (const aspect of [0.6, 0.9, 1.3, 2]) {
    const {camera, shots, clicks} = direct(recording, length, aspect);
    for (const [, x, y, w] of camera) assert.ok(x >= -0.01 && y >= -0.01 && x + w <= 1000.01 && y + w / aspect <= 900.01, `${length} ${aspect} ${x},${y},${w}`);
    for (const list of [camera, shots]) list.forEach((k, i) => i && assert.ok(k[0] >= list[i - 1][0], `out of order at ${length} s`));
    assert.deepEqual(shots.map(s => s[1]), [0, 1, 2, 3]);
    assert.equal(clicks.length, 2);
    assert.ok(shots.at(-1)[0] > clicks[1][0] && shots.at(-1)[0] < length);
  }
});

test("mistakes are explained", () => {
  assert.throws(() => build(video(), {}), /no recording "a"/);
  assert.throws(() => build(Video.parse({scenes: [{type: "screen", title: "x"}]})), /exactly one of/);
  assert.throws(() => Video.parse({scenes: [{type: "end", title: "x"}], theme: {logo: "../../secret.png"}}), e => /inside the project/.test(explain(e)));
  assert.throws(() => Video.parse({scenes: [{type: "end", title: "x", colour: "red"}]}));
  assert.match(build(video(), {a: recording}).warnings.join("\n"), /logo/);
});

test("ink is readable on any colour", () => {
  for (const accent of ["#ff7427", "#0a7a5a", "#ffd54a", "#2f6bff", "#808080", "#000000", "#ffffff"]) for (const background of ["accent", "dark", "light", "alert"]) {
    const s = build(Video.parse({theme: {accent}, scenes: [{type: "text", title: "x", background}]})).scenes[0];
    assert.ok(contrast(s.bg, s.ink) >= 3, `${s.ink} on ${s.bg}`);
  }
});

test("edits change, insert, remove and refuse", () => {
  const data = {scenes: [{type: "end", title: "a"}]};
  const next = edit(data, [{path: "scenes[0]+", value: {type: "logo"}}, {path: "scenes[1].title", value: "b"}, {path: "theme.accent", value: "#ffffff"}]);
  assert.deepEqual(next, {scenes: [{type: "logo"}, {type: "end", title: "b"}], theme: {accent: "#ffffff"}});
  assert.deepEqual(data, {scenes: [{type: "end", title: "a"}]});
  assert.deepEqual(edit(next, [{path: "scenes[0]"}, {path: "theme"}]), {scenes: [{type: "end", title: "b"}]});
  assert.throws(() => edit(data, [{path: "scenes[5].title", value: "x"}]), /Nothing at/);
  assert.throws(() => edit(data, [{path: "__proto__.x", value: 1}]), /Bad path/);
});

test("music has the length of the video, never clips and is repeatable", () => {
  const t = build(video(), {a: recording});
  for (const style of ["drive", "bright", "calm", "none"]) {
    const [l, r] = synthesize(t, {style, seed: 4});
    assert.equal(l.length, Math.round(t.seconds * 48000));
    const peak = Math.max(l.reduce((m, y) => Math.max(m, Math.abs(y)), 0), r.reduce((m, y) => Math.max(m, Math.abs(y)), 0));
    assert.ok(peak > 0.5 && peak < 0.95 && !l.some(Number.isNaN), `${style} ${peak}`);
  }
  assert.deepEqual(synthesize(t, {seed: 1})[0], synthesize(t, {seed: 1})[0]);
  assert.notDeepEqual(synthesize(t, {seed: 1})[0], synthesize(t, {seed: 2})[0]);
});

test("the element list keeps only what can be seen", () => {
  const tree = '- main [box=0,0,100,900]:\n  - link "In" [box=0,0,10,10]:\n    - /url: /x\n    - text: in\n  - link "Below" [box=0,500,10,10]:\n    - text: below\n  - nav [aria-hidden] [box=0,0,10,10]:\n    - link "Hidden" [box=0,0,10,10]\n  - text: last';
  assert.equal(visible(tree, 100, 100), '- main [box=0,0,100,900]:\n  - link "In" [box=0,0,10,10]:\n    - text: in\n  - text: last');
});

test("Android's screen description becomes elements", () => {
  const xml = readFileSync(new URL("./fixtures/android.xml", import.meta.url), "utf8");
  assert.deepEqual(parseAndroid(xml, 0.5), [
    {role: "Button", name: "Sign in & go", box: [50, 100, 200, 50], secret: false},
    {role: "EditText", name: "password", box: [50, 200, 200, 50], secret: true},
  ]);
});

test("the example is valid and only uses files that exist", async () => {
  const {plan} = await import("../src/render.js");
  const {timeline} = await plan(new URL("../examples/locdev/", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1").replace(/\/$/, ""));
  assert.deepEqual([timeline.seconds, timeline.warnings], [30, []]);
});
