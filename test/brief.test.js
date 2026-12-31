// Understanding the request: the brief and its comparison, a reference, a comment about a second, a
// storyboard, what is known of a product and the identity of a brand.
import assert from "node:assert/strict";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {fileURLToPath} from "node:url";
import {pending, questions, told, update, verify} from "../src/brief.js";
import {brandOf, saveBrand, useBrand} from "../src/brands.js";
import {moment} from "../src/moment.js";
import {bare, describeProduct, known, learnProduct, product} from "../src/product.js";
import {advice, studyVideo} from "../src/reference.js";
import {render, storyboard} from "../src/render.js";
import {synthesize, writeWav} from "../src/music.js";
import {ffmpeg, ffmpegPath} from "../src/tools.js";
import {connect} from "./client.js";

const home = mkdtempSync(join(tmpdir(), "makevid-brief-"));
// Found before the folder changes: it may be installed in the real one.
process.env.MAKEVID_FFMPEG = await ffmpegPath();
process.env.MAKEVID_HOME = home;
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
const save = (name, video) => {
  const dir = join(home, name);
  mkdirSync(join(dir, "assets"), {recursive: true});
  writeFileSync(join(dir, "video.json"), JSON.stringify(video));
  return dir;
};
const states = async dir => (await verify(dir)).results.map(r => `${r.topic} ${r.state}`);

test("a brief tells what was said from what was supposed, and what is worth asking", async () => {
  const dir = join(home, "asked");
  const now = update(dir, {
    request: "A 15 second reel for my bakery, showing the bread at eight",
    items: [
      {topic: "length", text: "15 s", said: "15 second", seconds: [13, 17]},
      {topic: "place", text: "Instagram Reel", said: "reel", format: "vertical"},
      {topic: "audience", text: "People of the street"},
    ],
  });
  const open = questions(now);
  assert.equal(open.length, 3);
  assert.match(open[0], /one thing people should remember/);
  assert.match(open[1], /supposed: People of the street/);
  assert.ok(!open.some(q => /posted/.test(q)));
  assert.match(told(await verify(dir)), /People of the street \[supposed\][\s\S]*Worth asking/);
  // Said again, with more to go by: it is the same item.
  const again = update(dir, {
    items: [{topic: "audience", text: "people of the street", said: "my neighbours"}],
  });
  assert.equal(again.items.length, 3);
  assert.equal(again.items[2].said, "my neighbours");
  assert.throws(() => update(dir, {remove: [9]}), /no item 9/);
  assert.throws(() => update(dir, {shown: [{item: 1, scene: 0}]}), /no scene 0 yet/);
});

test("the video is compared with each thing that was asked", async () => {
  const video = {
    format: "vertical",
    scenes: [
      {type: "text", title: "Hot bread", seconds: 4},
      {type: "text", id: "oven", title: "From our oven", seconds: 4},
      {type: "end", title: "See you at eight", button: "@bakery", seconds: 4},
    ],
  };
  const dir = save("compare", video);
  update(dir, {
    items: [
      {topic: "length", text: "10 to 15 s", said: "short", seconds: [10, 15]},
      {topic: "place", text: "A Reel", said: "reel", format: "vertical"},
      {topic: "must", text: "The opening time", said: "say we open at eight", words: ["at Eight"]},
      {topic: "must", text: "The delivery", said: "that we deliver", words: ["delivery"]},
      {topic: "avoid", text: "No price", said: "no price", words: ["$"]},
      {topic: "avoid", text: "Do not say hot", said: "never hot", words: ["hot"]},
      {topic: "ending", text: "The handle", said: "end with @bakery", words: ["@bakery"]},
      {topic: "tone", text: "Warm", said: "cosy"},
    ],
  });
  assert.deepEqual(await states(dir), [
    "length met",
    "place not",
    "must met",
    "must not",
    "avoid met",
    "avoid not",
    "ending met",
    "tone look",
  ]);
  assert.match(
    await pending(dir),
    /The delivery \("delivery" is not written.*Nobody checked: Warm/,
  );
  // Somebody looked, and it holds until that scene changes.
  update(dir, {shown: [{item: 8, scene: "oven"}]});
  assert.equal((await states(dir))[7], "tone met");
  video.scenes.unshift({type: "text", title: "New", seconds: 2});
  save("compare", video);
  assert.equal((await states(dir))[7], "tone met");
  video.scenes[2].title = "Cold steel";
  save("compare", video);
  assert.match((await verify(dir)).results[7].why, /has changed since/);
});

test("the brand of one project is given to another, and what it never says is looked for", async () => {
  const from = save("first", {
    theme: {accent: "#ff0066", motion: "stamp"},
    scenes: [{type: "end", title: "x"}],
  });
  copyFileSync(
    fileURLToPath(new URL("fixtures/logo.svg", import.meta.url)),
    join(from, "assets/logo.svg"),
  );
  writeFileSync(
    join(from, "style.json"),
    JSON.stringify({logo: "assets/logo.svg", dark: "#111111"}),
  );
  saveBrand("acme", from, {tone: "Direct", avoids: ["cheap"]});
  // The style of one video stays there.
  assert.deepEqual(brandOf("acme").style, {accent: "#ff0066", dark: "#111111", logo: "logo.svg"});
  saveBrand("acme", null, {says: ["Studio"]});
  assert.deepEqual([brandOf("acme").tone, brandOf("acme").says], ["Direct", ["Studio"]]);
  const to = save("second", {scenes: [{type: "text", title: "Cheap and good", seconds: 2}]});
  assert.equal(useBrand("acme", to).logo, "assets/logo.svg");
  assert.ok(existsSync(join(to, "assets/logo.svg")));
  writeFileSync(join(to, "brief.json"), JSON.stringify({brand: "acme"}));
  assert.match((await verify(to)).results[0].why, /scenes\[0\]/);
  assert.throws(() => brandOf("other"), /There are: acme/);
  assert.throws(() => brandOf("../x"), /lowercase/);
});

test("a product is remembered, without what is private in its addresses", () => {
  assert.equal(
    bare("https://ana:pass@app.acme.example/reports?token=1#x"),
    "app.acme.example/reports",
  );
  learnProduct("acme", {
    host: "https://app.acme.example/login?next=1",
    facts: ["Invoices for shops"],
    screens: [
      {name: "Reports", where: "https://app.acme.example/reports?token=abc", shows: "The month"},
      {name: "Old", where: "menu"},
    ],
  });
  learnProduct("acme", {
    screens: [{name: "Reports", where: "Menu > Reports", good: "The best proof"}],
    forget: ["Old"],
  });
  const p = product("acme");
  assert.deepEqual(
    p.screens.map(s => [s.name, s.where]),
    [["Reports", "Menu > Reports"]],
  );
  assert.equal(known("https://app.acme.example/any")?.name, "acme");
  assert.equal(known("https://acme.example/"), undefined);
  assert.doesNotMatch(readFileSync(join(home, ".products/acme.json"), "utf8"), /token|next=/);
  assert.match(describeProduct(p, Date.now() + 90 * 864e5), /it may have changed/);
});

test("a reference is measured: its cuts, its colours and its music", async () => {
  const dir = save("like", {scenes: [{type: "end", title: "x"}]});
  const beat = 0.5;
  const sound = synthesize({seconds: 16, beat, events: [], scenes: []}, {style: "drive", seed: 4});
  writeWav(join(home, "song.wav"), sound);
  const file = join(home, "like.mp4");
  // 2 s of red, 1 of blue, 3 that move, and a fade into white.
  await ffmpeg([
    ...["-f", "lavfi", "-i", "color=c=0xc02020:s=360x640:r=24:d=2"],
    ...["-f", "lavfi", "-i", "color=c=0x2020c0:s=360x640:r=24:d=1"],
    ...["-f", "lavfi", "-i", "color=c=0x207020:s=360x640:r=24:d=7"],
    ...["-f", "lavfi", "-i", "color=c=white:s=360x640:r=24:d=6.8"],
    ...["-i", join(home, "song.wav"), "-filter_complex"],
    "[2][3]xfade=transition=fade:duration=0.8:offset=6.2,settb=1/24[x];[0]settb=1/24[a];[1]settb=1/24[b];[a][b][x]concat=n=3:v=1[v]",
    ...["-map", "[v]", "-map", "4:a", "-pix_fmt", "yuv420p", "-shortest", file],
  ]);
  const {about, sheet} = await studyVideo(dir, file);
  assert.equal(about.format, "vertical");
  assert.equal(about.shots, 4, JSON.stringify(about));
  const {pace} = about;
  assert.ok(Math.abs(pace.opening - 2) < 0.15 && Math.abs(pace.shortest - 1) < 0.15);
  assert.ok(about.softCuts > 0.3 && about.softCuts < 0.34);
  assert.ok(about.motion < 0.1);
  assert.ok(Math.abs(about.sound.bpm - 120) < 0.5);
  assert.ok(
    about.colours.some(c => /^#(b|c)\w(1|2)\w(1|2)\w$/.test(c)),
    about.colours.join(),
  );
  assert.ok(existsSync(sheet) && existsSync(join(dir, "reference.json")));
  assert.match(advice(about).join(), /format: "vertical"[\s\S]*bpm: 1(19|20)/);
});

test("before filming, there is a storyboard, and the final video waits for the films", async () => {
  const dir = save("story", {
    fps: 24,
    format: "square",
    scenes: [
      {type: "text", title: "Tired of paper?", seconds: 1},
      {type: "screen", title: "Search", sketch: "The list narrows while they type", seconds: 1.5},
      {type: "end", title: "Done", seconds: 1},
    ],
  });
  const {file, timeline} = await storyboard(dir);
  assert.ok(existsSync(file));
  assert.equal(timeline.problems.find(p => p.code === "sketch").path, "scenes[1].sketch");
  await assert.rejects(render(dir), /Still to be filmed: scenes\[1\]/);
  const draft = await render(dir, {draft: true});
  assert.ok(existsSync(draft.file));
});

test("a comment about a second finds its scene, also after a change", async () => {
  const video = {
    fps: 24,
    bpm: 120,
    format: "square",
    scenes: [
      {type: "text", title: "One", seconds: 2},
      {type: "text", id: "two", title: "Two", seconds: 2, sounds: [{at: 1, sound: "pop"}]},
      {type: "end", title: "Three", seconds: 2},
    ],
  };
  const dir = save("said", video);
  await render(dir, {draft: true});
  const here = await moment(dir, 3);
  assert.deepEqual(
    [here.scene, here.id, here.at, here.during],
    [1, "two", 3, "in the middle of it"],
  );
  assert.deepEqual(here.changes.slower, [{path: "scenes[two].seconds", value: 3}]);
  assert.equal(here.changes["less sound"][0].value, 0.3);
  assert.match((await moment(dir, 1.8)).during, /giving way/);
  assert.match((await moment(dir, 2.1)).during, /coming in, after "fade"/);
  // The script got a scene before it. The user still speaks of the video that they saw.
  video.scenes.unshift({type: "text", title: "New", seconds: 3});
  video.scenes[1].seconds = 4;
  save("said", video);
  const later = await moment(dir, 3);
  assert.deepEqual([later.scene, later.at], [2, 8]);
  assert.match(later.moved, /this is 3 s; in the script as it is now, 8 s/);
  assert.equal((await moment(dir, 3, "script")).at, 3);
  await assert.rejects(moment(dir, 30), /has 6 s/);
});

test("an agent uses all of it", async t => {
  const client = await connect({MAKEVID_HOME: home});
  t.after(() => client.close());
  const first = await client.ok("brief", {
    project: "agent",
    request: "A video",
    items: [{topic: "must", text: "The name", said: "with our name", words: ["Acme"]}],
  });
  assert.match(first.text, /Worth asking/);
  await client.ok("brief", {project: "agent", material: "No"});
  const saved = await client.ok("save_video", {
    project: "agent",
    video: {
      format: "square",
      fps: 24,
      scenes: [{type: "text", title: "Hello there", seconds: 1}],
    },
  });
  assert.match(saved.text, /Saved/);
  assert.match((await client.ok("brief", {project: "agent"})).text, /NOT as asked:[\s\S]*Acme/);
  let {text} = await client.ok("render", {project: "agent", draft: true});
  while (!text.startsWith("Done")) ({text} = await client.ok("render_status", {project: "agent"}));
  assert.match(text, /Not as the user asked: The name/);
  assert.equal((await client.ok("at_second", {project: "agent", second: 0.5})).images.length, 1);
  assert.equal((await client.ok("storyboard", {project: "agent"})).images.length, 1);
  assert.match(
    (await client.ok("brand_profile", {name: "acme", use: "agent"})).text,
    /Never says: cheap/,
  );
  assert.match((await client.ok("brief", {project: "agent"})).text, /Acme/);
  assert.match((await client.ok("product", {name: "acme"})).text, /Reports/);
  assert.match(
    (await client.call("reference", {project: "agent", from: "~/none.mp4"})).text,
    /does not exist/,
  );
});

test("everything that was asked for the end is in the last scene", async () => {
  const dir = save("both", {
    scenes: [
      {type: "text", title: "12 Flower Street", seconds: 2},
      {type: "text", title: "@bread", seconds: 2},
    ],
  });
  const words = ["@bread", "12 Flower Street"];
  update(dir, {items: [{topic: "ending", text: "Handle and address", said: "both", words}]});
  const [one] = (await verify(dir)).results;
  assert.equal(one.state, "not");
  assert.match(one.why, /"12 Flower Street"/);
});
