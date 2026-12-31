// The user's own files: how they come in, what is said of each, and how they look and sound.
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
import {after, before, test} from "node:test";
import {gallery} from "../src/gallery.js";
import {gather, orientation, unasked, waiting} from "../src/material.js";
import {brief} from "../src/brief.js";
import {render, still} from "../src/render.js";
import {edit, FAMILIES, Video} from "../src/spec.js";
import {build} from "../src/timeline.js";
import {ffmpeg, probe} from "../src/tools.js";
import {connect} from "./client.js";

const home = mkdtempSync(join(tmpdir(), "makevid-material-"));
const user = join(home, "user");
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));

/** A JPEG as a phone writes it: lying down, with a note that says how to turn it. */
function turned(file, to, value) {
  const data = readFileSync(file);
  const exif = Buffer.concat([
    Buffer.from("Exif\0\0II*\0", "latin1"),
    Buffer.from([8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, value, 0, 0, 0, 0, 0, 0, 0]),
  ]);
  const head = Buffer.from([0xff, 0xe1, 0, exif.length + 2]);
  writeFileSync(to, Buffer.concat([data.subarray(0, 2), head, exif, data.subarray(2)]));
}

before(async () => {
  mkdirSync(join(user, "other"), {recursive: true});
  const make = (input, ...rest) => ffmpeg(["-loglevel", "error", ...input, ...rest]);
  // Left half red, right half blue.
  await make(
    ["-f", "lavfi", "-i", "color=red:s=600x800,pad=1200:800:0:0:blue"],
    ...["-frames:v", "1", join(user, "photo 1.jpg")],
  );
  turned(join(user, "photo 1.jpg"), join(user, "phone.jpg"), 6);
  copyFileSync(join(user, "photo 1.jpg"), join(user, "other", "phone.jpg"));
  await make(
    ["-f", "lavfi", "-i", "color=green:s=640x360:r=30", "-f", "lavfi", "-i", "sine=440"],
    ...["-t", "3", "-pix_fmt", "yuv420p", join(user, "shop.mp4")],
  );
  await make(["-f", "lavfi", "-i", "sine=800:d=1"], join(user, "ding.wav"));
  writeFileSync(join(user, "notes.txt"), "x");
  writeFileSync(join(user, "broken.png"), "not a picture");
});

test("files, folders and the inbox come in, each with what it is", async () => {
  const dir = join(home, "shop");
  assert.match(unasked(dir), /First ask the user this/);
  assert.ok(existsSync(join(dir, "inbox")));
  copyFileSync(join(user, "ding.wav"), join(dir, "inbox", "ding.wav"));
  assert.match(unasked(dir), /left 1 file in .*ding\.wav/);
  assert.equal(waiting(dir).length, 1);
  const own = await gather(dir);
  assert.deepEqual([own.files[0].kind, own.sheet], ["sound", undefined]);
  assert.equal(waiting(dir).length, 0);
  assert.equal(brief(dir).material, "Sent ding.wav");
  assert.equal(unasked(dir), "");

  const {files, left, sheet} = await gather(dir, [user, join(user, "other")]);
  const of = name => files.find(f => f.file === `assets/${name}`);
  assert.equal(of("photo-1.jpg").stands, "horizontal");
  assert.deepEqual([of("phone.jpg").width, of("phone.jpg").height], [800, 1200]);
  // The other one with the same name does not erase it.
  assert.equal(of("phone-2.jpg").stands, "horizontal");
  assert.deepEqual([of("shop.mp4").seconds, of("shop.mp4").sound], [3, true]);
  assert.equal(left.length, 2, left.join());
  assert.ok(existsSync(sheet?.file ?? ""));
  await assert.rejects(gather(dir, [join(home, "none.png")]), /does not exist/);
  mkdirSync(join(home, "empty"));
  await assert.rejects(gather(dir, [join(home, "empty")]), /There are no files/);
  if (process.platform !== "darwin") {
    writeFileSync(join(home, "a.heic"), "x");
    await assert.rejects(gather(dir, [join(home, "a.heic")]), /JPEG/);
  }
});

test("a photo is read as the phone held it", () => {
  assert.equal(orientation(readFileSync(join(user, "phone.jpg"))), 6);
  assert.equal(orientation(readFileSync(join(user, "photo 1.jpg"))), 1);
  assert.equal(orientation(Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 9, 1, 2, 3, 4, 5, 6])), 1);
});

test("photos and videos fill the frame, and the video is heard only in its scene", async () => {
  const dir = join(home, "film");
  await gather(dir, [user]);
  const script = {
    format: "square",
    fps: 24,
    music: {style: "none", effects: false},
    theme: {transition: "cut", backdrop: "none"},
    scenes: [
      {type: "photos", images: ["assets/photo-1.jpg", "assets/phone.jpg"], seconds: 2},
      {type: "video", clip: "assets/shop.mp4", volume: 1, seconds: 2},
      {type: "text", title: "x", seconds: 2},
    ],
  };
  writeFileSync(join(dir, "video.json"), JSON.stringify(script));
  const {timeline, file} = await render(dir);
  /** The colour of a point of a moment of the video. */
  const at = async (second, x, y) => {
    const out = join(home, "dot.rgb");
    await ffmpeg([
      ...["-loglevel", "error", "-y", "-ss", String(second), "-i", file, "-frames:v", "1"],
      ...["-vf", `crop=8:8:iw*${x}:ih*${y},scale=1:1,format=rgb24`, "-f", "rawvideo", out],
    ]);
    const [r, g, b] = readFileSync(out);
    return r > 150 ? "red" : b > 150 ? "blue" : g > 80 ? "green" : `${r} ${g} ${b}`;
  };
  assert.deepEqual([await at(0.5, 0.2, 0.5), await at(0.5, 0.8, 0.5)], ["red", "blue"]);
  // Turned to the right: what was on the left is above.
  const second = timeline.scenes[0].length * 0.8;
  assert.deepEqual([await at(second, 0.5, 0.2), await at(second, 0.5, 0.8)], ["red", "blue"]);
  const video = timeline.scenes[1];
  assert.equal(await at(video.a + 1, 0.5, 0.5), "green");
  const loud = async from => {
    const out = join(home, "sound.f32");
    await ffmpeg([
      ...["-loglevel", "error", "-y", "-ss", String(from), "-t", "0.5", "-i", file],
      ...["-ac", "1", "-f", "f32le", out],
    ]);
    const all = readFileSync(out);
    let sum = 0;
    for (let i = 0; i + 4 <= all.length; i += 4) sum += all.readFloatLE(i) ** 2;
    return Math.sqrt(sum / (all.length / 4));
  };
  assert.ok((await loud(video.a + 0.8)) > 0.02);
  assert.ok((await loud(timeline.scenes[2].a + 0.8)) < 0.002);
  assert.ok((await still(dir, 1)).file);
  // A clip that ends before its scene is said, with the way out.
  const long = {scenes: [{type: "video", clip: "assets/shop.mp4", seconds: 6}]};
  const clips = {"assets/shop.mp4": await probe(join(dir, "assets/shop.mp4"))};
  const found = build(Video.parse(long), {}, clips).problems.find(p => p.code === "clip-ends");
  assert.match(found.message, /has 3 s/);
  const better = Video.parse(edit(long, found.edits));
  assert.ok(!build(better, {}, clips).problems.some(p => p.code === "clip-ends"));
});

test("the gallery has every graphic", async () => {
  const all = await Promise.all(
    Object.keys(FAMILIES).map(async f => (await gallery(join(home, "shop"), f)).kinds),
  );
  assert.equal(all.flat().length + 1, Object.values(FAMILIES).flat().length);
  await assert.rejects(gallery(home, "none"), /Families/);
});

test("an agent asks first, and then uses what the user sent", async t => {
  const client = await connect({MAKEVID_HOME: home});
  t.after(() => client.close());
  const video = {scenes: [{type: "image", image: "assets/shop.jpg"}]};
  assert.match(client.hello.instructions, /first thing to ask/);
  const early = await client.call("save_video", {project: "new", video});
  assert.ok(early.error);
  assert.match(early.text, /First ask the user this/);
  assert.match((await client.ok("brief", {project: "new", request: "A video"})).text, /First ask/);
  const seen = await client.ok("add_file", {
    project: "new",
    from: join(user, "photo 1.jpg"),
    name: "shop.jpg",
  });
  assert.equal(seen.images.length, 1);
  assert.match(seen.text, /"stands":"horizontal"/);
  const saved = await client.ok("save_video", {project: "new", video});
  assert.doesNotMatch(saved.text, /earlier video/);
  await client.ok("gallery", {project: "new", family: "messages"});
  // Another conversation, with a video that was there: it is asked once, and nothing stops.
  const next = await connect({MAKEVID_HOME: home});
  t.after(() => next.close());
  assert.match(
    (await next.ok("get_video", {project: "new"})).text,
    /ask the user if they have new/,
  );
  assert.doesNotMatch((await next.ok("get_video", {project: "new"})).text, /ask the user if/);
});
