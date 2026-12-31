// The commands an agent without the MCP server uses.
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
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
import {estimate, learn} from "../src/estimate.js";
import {ffmpegPath} from "../src/tools.js";
import {connect} from "./client.js";

// Outside this home, which has no programs.
const ffmpeg = await ffmpegPath();

const home = mkdtempSync(join(tmpdir(), "makevid-cli-"));
const dir = join(home, "acme");
const root = fileURLToPath(new URL("..", import.meta.url));
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
const makevid = (...args) => run(args, {MAKEVID_FFMPEG: ffmpeg});
const run = (args, env) =>
  new Promise(done =>
    execFile(
      process.execPath,
      [join(root, "src/cli.js"), ...args],
      {env: {...process.env, MAKEVID_HOME: home, ...env}},
      (error, out, err) => done({code: error?.code ?? 0, out, err}),
    ),
  );
const write = data => {
  mkdirSync(join(dir, "assets"), {recursive: true});
  writeFileSync(join(dir, "video.json"), typeof data === "string" ? data : JSON.stringify(data));
};
const check = async () => {
  const {code, out} = await makevid("check", "acme", "--json");
  return {code, ...JSON.parse(out)};
};

test("the guide and the schema are enough to start", async () => {
  const guide = (await makevid("guide")).out;
  const example = JSON.parse(guide.match(/```json\n([\s\S]*?)\n```/)[1]);
  for (const command of guide.matchAll(/`makevid (\w+)/g)) {
    assert.match((await makevid("help")).out, new RegExp(`makevid ${command[1]}`), command[1]);
  }
  assert.match((await makevid("guide", "review")).out, /^# Review/);
  assert.equal((await makevid("guide", "nothing")).code, 1);
  const schema = (await makevid("schema")).out;
  assert.equal(
    schema.replace(/\r/g, ""),
    readFileSync(join(root, "schema/video.schema.json"), "utf8").replace(/\r/g, ""),
  );
  assert.equal(example.$schema, JSON.parse(schema).$id);
  // The example is a real one; only the font and the clip need more than a file.
  delete example.theme.font;
  example.scenes = example.scenes.filter(s => !s.clip);
  write(example);
  copyFileSync(join(root, "test/fixtures/logo.svg"), join(dir, "assets/logo-1.svg"));
  for (const file of ["desk.jpg", "desk-tidy.jpg", "search.png"]) {
    copyFileSync(join(root, "branding/makevid-icon-128.png"), join(dir, "assets", file));
  }
  const found = await check();
  assert.deepEqual([found.code, found.ok, found.problems], [0, true, []]);
  assert.equal(found.scenes.length, 3);
  assert.ok(found.estimate.renderSeconds[0] < found.estimate.renderSeconds[1]);
});

test("check says what stops a video", async () => {
  write("{");
  assert.deepEqual((({code, ok, problems}) => [code, ok, problems[0].code])(await check()), [
    1,
    false,
    "invalid-json",
  ]);
  write({scenes: [{type: "text", titel: "x"}]});
  assert.equal(
    (await check()).problems.find(p => p.code === "unknown-field").edits[1].path,
    "scenes[0].title",
  );
  write({scenes: [{type: "image", image: "assets/none.png"}]});
  const [missing] = (await check()).problems;
  assert.deepEqual([missing.path, missing.severity], ["scenes[0]", "error"]);
  assert.match((await makevid("check", "acme")).out, /^error: scenes\[0\]/);
  rmSync(join(dir, "video.json"));
  assert.equal((await check()).problems[0].code, "missing-file");
});

test("without ffmpeg, that is what it says", async () => {
  write({scenes: [{type: "image", image: "assets/a.png"}]});
  copyFileSync(join(root, "branding/makevid-icon-128.png"), join(dir, "assets/a.png"));
  const {code, err} = await run(["check", "acme"], {MAKEVID_FFMPEG: "", PATH: "", Path: ""});
  assert.equal(code, 1);
  assert.match(err, /ffmpeg[\s\S]*makevid setup/);
  assert.doesNotMatch(err, /not an image/);
});

test("a template starts a video, and never replaces one", async () => {
  assert.match((await makevid("new")).out, /before-after: /);
  assert.match((await makevid("new", "fresh", "launch")).out, /\[0\] hook: /);
  assert.equal(
    JSON.parse(readFileSync(join(home, "fresh/video.json"), "utf8")).scenes[0].type,
    "hook",
  );
  assert.match((await makevid("new", "fresh", "tips")).err, /already exists/);
  assert.match((await makevid("new", "other", "nothing")).err, /Templates: launch/);
});

test("the estimate learns from this computer", () => {
  const before = process.env.MAKEVID_HOME;
  const video = {format: "square", seconds: 10, fps: 30};
  process.env.MAKEVID_HOME = home;
  try {
    assert.match(estimate(video).basis, /common/);
    learn(video, 30000, 2e6);
    const {
      renderSeconds: [fast, slow],
      megabytes: [small, large],
      basis,
    } = estimate({...video, seconds: 20});
    assert.ok(fast < 60 && slow > 60 && small < 4 && large > 4 && /this computer/.test(basis));
  } finally {
    if (before === undefined) delete process.env.MAKEVID_HOME;
    else process.env.MAKEVID_HOME = before;
  }
});

test("preferences go from one video to the next, and the user can edit them", async t => {
  const file = join(home, "preferences.md");
  const client = await connect({MAKEVID_HOME: home});
  t.after(() => client.close());
  assert.doesNotMatch((await client.ok("guide")).text, /What this user prefers/);
  assert.match(
    (await client.ok("preferences", {remember: "Calm\nmusic"})).text,
    /^1\. Calm music$/,
  );
  await client.ok("preferences", {remember: "calm music"});
  writeFileSync(file, `${readFileSync(file, "utf8")}- Dark backgrounds\n\nA note of mine\n`);
  assert.equal(
    (await makevid("preferences", "add", "No typing")).out.trim(),
    "1. Calm music\n2. Dark backgrounds\n3. No typing",
  );
  assert.match(
    (await client.ok("guide", {topic: "direction"})).text,
    /What this user prefers[\s\S]*2\. Dark backgrounds/,
  );
  await client.ok("preferences", {forget: 1});
  assert.ok((await client.call("preferences", {forget: 9})).error);
  assert.match(
    readFileSync(file, "utf8"),
    /^# Preferences[\s\S]*A note of mine[\s\S]*- Dark backgrounds\n- No typing\n$/,
  );
  assert.match((await makevid("guide")).out, /1\. Dark backgrounds/);
  assert.ok(existsSync(file));
});
