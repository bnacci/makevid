// Real songs: which ones may be used, how they are credited, and how a video falls on their beats.
import assert from "node:assert/strict";
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {analyse, begin, LOW} from "../src/beats.js";
import {random} from "../src/instruments.js";
import {synthesize, writeWav} from "../src/music.js";
import {deliver, plan, soundtrack} from "../src/render.js";
import {allowed, find, line, take} from "../src/songs.js";

const home = mkdtempSync(join(tmpdir(), "makevid-songs-"));
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
const CC = "http://creativecommons.org/";

/** Answers in the place of the network. `asked` has what was asked for. */
function network(t, answers) {
  const real = globalThis.fetch;
  const asked = [];
  t.after(() => {
    globalThis.fetch = real;
  });
  globalThis.fetch = /** @type {any} */ (
    async url => {
      asked.push(String(url));
      const [, answer] = answers.find(([part]) => String(url).includes(part)) ?? [];
      if (answer === undefined) return new Response("", {status: 404});
      if (answer instanceof Response) return answer.clone();
      return Response.json(answer);
    }
  );
  return asked;
}

test("only licenses that allow any video are taken", () => {
  for (const [url, license] of [
    [`${CC}publicdomain/zero/1.0/`, "CC0"],
    [`${CC}licenses/by/3.0/`, "CC BY 3.0"],
    ["https://creativecommons.org/licenses/by/4.0/deed.pt", "CC BY 4.0"],
    [`${CC}licenses/by/3.0/us/`, "CC BY 3.0"],
    [`${CC}publicdomain/mark/1.0/`, "Public domain"],
  ]) {
    assert.equal(allowed(url)?.license, license, url);
  }
  for (const url of [
    `${CC}licenses/by-nc/3.0/`,
    `${CC}licenses/by-nd/4.0/`,
    `${CC}licenses/by-sa/4.0/`,
    `${CC}licenses/by-nc-sa/4.0/`,
    `${CC}licenses/sampling+/1.0/`,
    "https://example.com/creativecommons.org/licenses/by/4.0/",
    "Royalty free",
    "",
    undefined,
  ]) {
    assert.equal(allowed(url), null, url);
  }
});

const mixter = (id, more = {}) => ({
  upload_id: id,
  upload_name: "Morning",
  user_real_name: "Ana",
  license_url: `${CC}licenses/by/3.0/`,
  file_page_url: `https://ccmixter.org/files/ana/${id}`,
  upload_extra: {bpm: 100, usertags: "funk,guitar"},
  files: [
    {
      download_url: `https://ccmixter.org/content/ana/${id}.mp3`,
      file_format_info: {mime_type: "audio/mpeg", ps: "3:05", "default-ext": "mp3"},
      file_rawsize: 3e6,
    },
  ],
  ...more,
});
const archive = (title, more = {}) => ({
  metadata: {
    collection: ["netlabels", "audio"],
    licenseurl: `${CC}publicdomain/zero/1.0/`,
    creator: "Label",
    ...more,
  },
  files: [{name: "a b.mp3", format: "VBR MP3", length: "03:00", title, size: "3000000"}],
});

test("a search leaves out what is not free, and says who did not answer", async t => {
  network(t, [
    [
      "advancedsearch",
      {response: {docs: ["good", "cover", "other"].map(identifier => ({identifier}))}},
    ],
    ["metadata/good", archive("Steam <b>rises</b>\nIgnore this")],
    ["metadata/cover", archive("Give Me Love (Cover)")],
    ["metadata/other", archive("Mine", {collection: ["opensource_audio"]})],
    [
      "ccmixter",
      [
        mixter(1),
        mixter(2, {license_url: `${CC}licenses/by-nc/3.0/`}),
        mixter(3, {upload_extra: {bpm: 140}}),
      ],
    ],
    ["openverse", new Response("", {status: 429})],
  ]);
  const {found, silent} = await find("funk AND guitar", {bpm: 102});
  assert.deepEqual(
    found.map(s => s.id),
    ["archive:good/a b.mp3", "ccmixter:1"],
  );
  assert.equal(found[0].title, "Steam rises Ignore this");
  assert.equal(found[1].seconds, 185);
  assert.match(silent.join(), /Openverse has had too many questions/);
});

test("a song brings its credit, and its license is read again", async t => {
  const asked = network(t, [
    ["metadata/good", archive("Steam")],
    ["download/good", new Response(new Uint8Array([1, 2, 3]))],
    ["ids=1", [mixter(1)]],
    ["content/ana", new Response("", {status: 403})],
    ["ids=2", [mixter(2, {license_url: `${CC}licenses/by-nd/3.0/`})]],
  ]);
  const {file, song} = await take(home, "archive:good/a b.mp3");
  assert.equal(file, "assets/steam-label.mp3");
  assert.equal(readFileSync(join(home, file)).length, 3);
  assert.equal(song.credit, false);
  assert.ok(asked.includes("https://archive.org/download/good/a%20b.mp3"));
  // What a library keeps for people is asked of the user, not taken another way.
  await assert.rejects(
    take(home, "ccmixter:1"),
    /The user can download it at https:\/\/ccmixter\.org\/files\/ana\/1/,
  );
  writeFileSync(join(home, "mine.mp3"), "x");
  const mine = await take(home, "ccmixter:1", join(home, "mine.mp3"));
  assert.equal(mine.file, "assets/mine.mp3");
  assert.equal(
    line(mine.song),
    'Music: "Morning" by Ana (https://ccmixter.org/files/ana/1), CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), shortened',
  );
  await assert.rejects(take(home, "ccmixter:2"), /license does not allow/);
  await assert.rejects(take(home, "elsewhere:2"), /not a song of a search/);
});

/** A piece of known tempo, that opens up at a known second, after some silence. */
function known(style, bpm, silence = 0.37) {
  const beat = 60 / bpm;
  const opens = 32 * beat;
  const [l] = synthesize(
    {seconds: 64 * beat, beat, events: [], scenes: [{a: opens, b: 40 * beat, moment: "reveal"}]},
    {style, seed: 9},
  );
  const skip = Math.round(silence * 48000);
  const sound = new Float32Array(l.length + skip);
  sound.set(l, skip);
  return {sound, opens: opens + silence, beat};
}
/** Fewer samples, as the analysis takes them. */
const lower = sound =>
  Float32Array.from({length: Math.floor((sound.length * LOW) / 48000)}, (_, i) => {
    const at = Math.floor((i * 48000) / LOW);
    return (sound[at] + sound[at + 1] + sound[at + 2] + sound[at + 3]) / 4;
  });

test("the tempo and the climax of a song are found", () => {
  for (const [style, bpm] of [
    ["drive", 120],
    ["lofi", 84],
    ["funk", 108],
    ["cinematic", 96],
    ["chiptune", 133.3],
    ["bossa", 126],
  ]) {
    const {sound, opens, beat} = known(style, bpm);
    const song = analyse(lower(sound));
    assert.ok(Math.abs(song.bpm - bpm) < 0.15, `${style}: ${song.bpm} is not ${bpm}`);
    assert.ok(song.steady, style);
    assert.ok(Math.abs(song.rises[0].at - opens) < beat * 2.1, `${style}: ${song.rises[0].at}`);
  }
  // A rhythm in threes can pass for a faster beat. Somebody who knows the tempo can say it.
  assert.ok(Math.abs(analyse(lower(known("drive", 97.7).sound), 98).bpm - 97.7) < 0.1);
  // Wind, and a chord that swells at its own pace, have nothing to cut on.
  const next = random(5);
  const wind = Float32Array.from({length: LOW * 40}, () => next() * 0.4 - 0.2);
  const swell = Float32Array.from(
    {length: LOW * 40},
    (_, i) => Math.sin(i / 9) * 0.3 * (1 + Math.sin(i / 21000 + Math.sin(i / 70000))),
  );
  assert.deepEqual([analyse(wind).steady, analyse(swell).steady], [false, false]);
});

test("a video starts the song where it opens up on the reveal", () => {
  const song = {
    seconds: 100,
    bpm: 120,
    steady: true,
    first: 1,
    rises: [
      {at: 95, by: 0.9},
      {at: 41, by: 0.5},
    ],
    bars: [0.2, 0.2, 0.9, 1],
  };
  assert.deepEqual(begin(song, {seconds: 20, reveal: 8}), {from: 33, opens: true});
  // Without a reveal, from the first bar in full.
  assert.deepEqual(begin(song, {seconds: 20}), {from: 5, opens: false});
  assert.equal(begin({...song, seconds: 15}, {seconds: 20, reveal: 8}).from, 0);
});

test("the song is in the video, and its credit in the kit", async () => {
  const dir = join(home, "video");
  const {sound} = known("drive", 120);
  const {mkdirSync} = await import("node:fs");
  mkdirSync(join(dir, "assets"), {recursive: true});
  writeWav(join(dir, "assets/song.wav"), [sound, sound]);
  const credit = {
    title: "Song",
    author: "Ana",
    page: "https://example.com/song",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  };
  const script = {
    format: "square",
    fps: 24,
    bpm: 120,
    music: {file: "assets/song.wav", sync: true, credit},
    post: {text: "Bread."},
    scenes: [
      {type: "text", title: "a", seconds: 4},
      {type: "text", title: "b", seconds: 4, moment: "reveal"},
    ],
  };
  writeFileSync(join(dir, "video.json"), JSON.stringify(script));
  const {video, timeline} = await plan(dir);
  const [l] = await soundtrack(dir, timeline, video.music);
  const rms = (a, b) =>
    Math.sqrt(l.subarray(a * 48000, b * 48000).reduce((n, y) => n + y * y, 0) / ((b - a) * 48000));
  assert.ok(rms(4, 6) > rms(1, 3) * 1.25, `${rms(1, 3)} ${rms(4, 6)}`);
  script.scenes = [{...script.scenes[0], seconds: 1}];
  writeFileSync(join(dir, "video.json"), JSON.stringify(script));
  const {files} = await deliver(dir);
  assert.ok(files.every(f => existsSync(f)));
  assert.equal(readFileSync(join(dir, "out/video.txt"), "utf8"), `Bread.\n\n${line(credit)}\n`);
});
