// The soundtrack: every video has its own, and it follows the scenes that say what they are.
import assert from "node:assert/strict";
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {band, random, RATE} from "../src/instruments.js";
import {compose, describe, synthesize, tempo} from "../src/music.js";
import {hear, plan, suggestions} from "../src/render.js";
import {ENDINGS, STYLES, Video} from "../src/spec.js";
import {build} from "../src/timeline.js";

const home = mkdtempSync(join(tmpdir(), "makevid-music-"));
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
const rms = (x, a, b) => {
  const part = x.subarray(Math.round(a * RATE), Math.round(b * RATE));
  return Math.sqrt(part.reduce((n, y) => n + y * y, 0) / part.length);
};
const scenes = [
  {type: "text", title: "a", seconds: 8},
  {type: "text", title: "b", seconds: 6},
  {type: "end", title: "c", seconds: 6},
];
const project = (name, video) => {
  const dir = join(home, name);
  mkdirSync(dir, {recursive: true});
  writeFileSync(join(dir, "video.json"), JSON.stringify(video));
  return dir;
};

test("two videos do not have the same tune, unless somebody asks for it", async () => {
  const video = {music: {style: "drive"}, scenes};
  const pieces = await Promise.all(
    ["bakery", "bank", "game", "school"].map(async name => {
      const {video: v, timeline} = await plan(project(name, video));
      return JSON.stringify(compose(timeline, v.music));
    }),
  );
  assert.equal(new Set(pieces.map(p => JSON.stringify({...JSON.parse(p), seed: 0}))).size, 4);
  // The same project keeps its own.
  const again = await plan(join(home, "bakery"));
  assert.equal(JSON.stringify(compose(again.timeline, again.video.music)), pieces[0]);
  // The same number on purpose is said.
  project("bank", {...video, music: {style: "drive", seed: 3}});
  const {timeline} = await plan(project("game", {...video, music: {style: "drive", seed: 3}}));
  const twin = timeline.problems.find(p => p.code === "same-tune");
  assert.match(twin.message, /"bank"/);
  assert.deepEqual(twin.edits, [{path: "music.seed"}]);
});

test("a seed changes the key, the chords, the rhythm and the melody", () => {
  const t = build(Video.parse({scenes}));
  for (const style of Object.keys(STYLES)) {
    const all = Array.from({length: 60}, (_, seed) => compose(t, {style, seed}));
    const kinds = f => new Set(all.map(p => JSON.stringify(f(p)))).size;
    assert.ok(kinds(p => p.key) >= 10, style);
    assert.ok(kinds(p => p.degrees) >= 6, style);
    assert.ok(kinds(p => p.tune) >= 40, style);
    assert.equal(
      kinds(({key, degrees, groove, tune, arp}) => [key, degrees, groove, tune, arp]),
      60,
    );
  }
});

test("the music opens up on the reveal, and holds its breath before it", () => {
  for (const style of Object.keys(STYLES)) {
    const video = Video.parse({
      music: {style},
      scenes: [scenes[0], {...scenes[1], moment: "reveal"}, scenes[2]],
    });
    const t = build(video);
    const {a} = t.scenes[1];
    const [l] = synthesize(t, {style, seed: 5});
    assert.ok(l.every(Number.isFinite), style);
    assert.ok(rms(l, a, a + 3) > rms(l, a - 5, a - 2) * 1.25, `${style} does not open up`);
    assert.ok(rms(l, a - t.beat, a) < rms(l, a, a + t.beat), `${style} has no breath`);
    const about = describe(t, {style, seed: 5});
    assert.ok(Math.abs(about.opensUpAt[0] - a) < 0.02);
    assert.ok(about.intensity[1] > about.intensity[0]);
    // The reveal is always the first beat of a bar.
    assert.ok(compose(t, {style, seed: 5}).bars.some(b => b.opens && b.beats === 4));
  }
  const quiet = build(
    Video.parse({scenes: [scenes[0], {...scenes[1], moment: "quiet"}, scenes[2]]}),
  );
  const {intensity} = describe(quiet, {});
  assert.ok(intensity[1] < intensity[0] / 2);
});

test("the instruments are in tune", () => {
  const play = band(random(3));
  for (const name of ["nylon", "pulse", "triangle", "slap", "bell"]) {
    for (const note of [45, 60, 72]) {
      const x = play[name](note, 1);
      const want = (RATE / (440 * 2 ** ((note - 69) / 12))) * 8;
      let best = [0, 0];
      for (let lag = Math.floor(want * 0.97); lag <= want * 1.03; lag++) {
        let sum = 0;
        for (let i = 4000; i < 12000; i++) sum += x[i] * x[i + lag];
        if (sum > best[0]) best = [sum, lag];
      }
      const cents = 1200 * Math.log2(want / best[1]);
      assert.ok(Math.abs(cents) < 6, `${name} ${note}: ${cents.toFixed(1)} cents`);
    }
  }
});

test("three samples to choose from, in words too", async () => {
  const dir = project("choose", {
    music: {style: "lofi"},
    scenes: [scenes[0], {...scenes[1], moment: "reveal"}, scenes[2]],
  });
  const versions = suggestions({style: "lofi"}, "choose");
  assert.equal(versions[0].style, "lofi");
  assert.equal(new Set(versions.map(v => v.style)).size, 3);
  assert.deepEqual(suggestions({style: "lofi"}, "choose"), versions);
  const [one] = await hear(dir, versions.slice(0, 1), 5);
  assert.equal(one.about.loudness.length, 3);
  assert.equal(one.about.loudness[1], 1);
  assert.equal(one.music.seed, versions[0].seed);
});

test("two projects do not share the band, the pace, the start or the end", () => {
  const t = build(Video.parse({scenes}));
  for (const style of Object.keys(STYLES)) {
    const all = Array.from({length: 40}, (_, seed) => compose(t, {style, seed}));
    const kinds = f => new Set(all.map(p => JSON.stringify(f(p)))).size;
    assert.ok(kinds(p => p.ending) >= 3, `${style} ends in one way`);
    assert.ok(kinds(p => p.players) >= (style === "piano" ? 2 : 4), `${style} has one band`);
    assert.ok(kinds(p => p.bars.map(b => b.silent)) >= 5, `${style} starts in one way`);
    const paces = all.map((_, seed) => tempo(style, seed));
    assert.ok(new Set(paces).size >= 4, `${style} has one pace`);
    assert.ok(
      paces.every(p => p >= STYLES[style].tempo[0] && p <= STYLES[style].tempo[1]),
      style,
    );
    assert.ok(!all.some(p => p.ending === "loop"), "a loop is asked for");
  }
});

test("each ending does what it says", () => {
  const t = build(Video.parse({bpm: 120, scenes}));
  const last = t.seconds;
  for (const style of ["drive", "lofi", "cinematic", "piano", "chiptune", "trap"]) {
    const sounds = Object.fromEntries(
      ENDINGS.map(ending => [ending, synthesize(t, {style, seed: 5, ending})[0]]),
    );
    for (const [ending, l] of Object.entries(sounds)) {
      assert.ok(l.every(Number.isFinite) && rms(l, 2, last - 4) > 0.01, `${style} ${ending}`);
    }
    const end = (name, a, b) => rms(sounds[name], last - a, last - b);
    // The loop goes on as before until the last moment; the fade leaves; the stop is silence.
    assert.ok(end("loop", 0.5, 0.02) > rms(sounds.loop, last - 6, last - 2) * 0.4, `${style} loop`);
    assert.ok(end("fade", 0.4, 0) < end("fade", 5, 4) * 0.25, `${style} fade`);
    assert.ok(end("stop", 0.3, 0) < rms(sounds.stop, last - 6, last - 2) * 0.35, `${style} stop`);
    assert.equal(new Set(Object.values(sounds).map(l => l.slice(-96000, -48000).join())).size, 8);
  }
});

test("the same project in another style is another tune", () => {
  const t = build(Video.parse({scenes}));
  const tunes = Object.keys(STYLES).map(style => compose(t, {style, seed: 77}));
  assert.ok(new Set(tunes.map(p => `${p.pc} ${p.degrees}`)).size >= 9);
});
