// Installing what is missing, only when the user allows it. Nothing here
// touches the network but the font test, which is skipped without it.
import assert from "node:assert/strict";
import {existsSync, mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {crc32, deflateRawSync} from "node:zlib";
import {unzip} from "../src/deps.js";
import {connect} from "./client.js";

const home = mkdtempSync(join(tmpdir(), "makevid-setup-"));
after(() => rmSync(home, {recursive: true, force: true}));
// No PATH, so no ffmpeg and no adb.
const bare = {MAKEVID_HOME: home, PATH: "", Path: "", MAKEVID_FFMPEG: "", MAKEVID_ADB: ""};

test("a client that can ask shows the question, and a no is respected", async t => {
  const client = await connect(bare, "decline");
  t.after(() => client.close());
  const first = await client.call("setup", {programs: ["ffmpeg"]});
  assert.ok(first.error);
  assert.match(client.questions[0], /ffmpeg.*30 MB.*github\.com/s);
  assert.match(first.text, /did not allow/);
  const next = await client.call("add_file", {project: "a", from: join(home, "x.png")});
  assert.match(next.text, /did not allow/);
  assert.equal(client.questions.length, 1, "asked again after a no");
  assert.equal(existsSync(join(home, ".tools")), false);
});

test("any other client brings the question to the chat", async t => {
  const client = await connect(bare);
  t.after(() => client.close());
  const {error, text} = await client.call("add_file", {project: "a", from: join(home, "x.png")});
  assert.ok(error);
  assert.match(text, /Nothing was installed\. Ask the user/);
  assert.match(text, /user_agreed: true/);
  assert.equal(existsSync(join(home, ".tools")), false);
});

function zip(name, data) {
  const packed = deflateRawSync(data);
  const n = Buffer.from(name);
  const local = Buffer.alloc(30);
  const central = Buffer.alloc(46);
  const end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(8, 8);
  local.writeUInt16LE(n.length, 26);
  central.writeUInt32LE(0x02014b50);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(crc32(data), 16);
  central.writeUInt32LE(packed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(n.length, 28);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(30 + n.length + packed.length, 16);
  return Buffer.concat([local, n, packed, central, n, end]);
}
test("archives stay in their folder", () => {
  unzip(zip("tool/adb", Buffer.from("hello")), join(home, "zip"));
  assert.equal(readFileSync(join(home, "zip", "tool", "adb"), "utf8"), "hello");
  for (const name of ["../out", "a/../../out", "/etc/out", "C:\\out", "..\\out"]) {
    assert.throws(
      () => unzip(zip(name, Buffer.from("x")), join(home, "zip")),
      /outside its folder/,
    );
  }
});

test("the user's colours and fonts win and stay", async t => {
  const client = await connect({MAKEVID_HOME: home});
  const project = "style";
  const scenes = [
    {type: "text", title: "Olá", background: "#fa0"},
    {type: "end", title: "x"},
  ];
  t.after(() => client.close());
  const read = () => JSON.parse(readFileSync(join(home, project, "video.json"), "utf8")).theme;
  await client.ok("set_style", {project, accent: "rgb(47, 107, 255)", dark: "#123"});
  await client.ok("brief", {project, material: "Only the colours"});
  await client.ok("save_video", {project, video: {scenes}});
  assert.match(
    (await client.ok("save_video", {project, video: {scenes, theme: {accent: "#ff0000"}}})).text,
    /not what the user chose/,
  );
  await client.ok("set_style", {
    project,
    accent: "hsl(120, 100%, 25%)",
    mono: new URL("../engine/fonts/instrument-sans.woff2", import.meta.url).pathname.replace(
      /^\/([A-Z]:)/,
      "$1",
    ),
  });
  assert.deepEqual(read(), {
    accent: "#008000",
    dark: "#112233",
    mono: "assets/instrument-sans.woff2",
  });
  assert.ok((await client.call("set_style", {project, accent: "blue-ish"})).error);
  assert.ok((await client.call("set_style", {project, font: "/nowhere/x.ttf"})).error);
  const online = await fetch("https://fonts.googleapis.com/css2?family=Lobster", {
    signal: AbortSignal.timeout(8000),
  }).then(
    r => r.ok,
    () => false,
  );
  if (online) {
    await client.ok("set_style", {project, font: "Montserrat"});
    assert.deepEqual(
      read().font.map(f => f.weight),
      [500, 700],
    );
    assert.match(
      (await client.call("set_style", {project, font: "Not A Real Family"})).text,
      /Google Fonts has no/,
    );
    // By name in the script itself, once: the second time it is already in the project.
    await client.ok("set_style", {project, reset: ["font"]});
    assert.doesNotMatch(
      (await client.ok("save_video", {project, video: {scenes, theme: {font: "Montserrat"}}})).text,
      /not what the user chose/,
    );
    assert.equal(read().font, "Montserrat");
    assert.match(
      (
        await client.call("save_video", {
          project,
          video: {scenes, theme: {font: "Not A Real Family"}},
        })
      ).text,
      /theme\.font: Google Fonts has no/,
    );
    await client.ok("save_video", {
      project,
      video: {scenes, theme: {accent: "#008000", dark: "#112233"}},
    });
  } else t.diagnostic("Google Fonts is out of reach: not checked");
  assert.equal((await client.ok("preview", {project, times: [1]})).images.length, 1);
  await client.ok("set_style", {project, reset: ["font", "mono"]});
  assert.deepEqual(read(), {accent: "#008000", dark: "#112233"});
});
