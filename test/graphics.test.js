// Motion graphics: each one is drawn, says what it should and stays in the frame.
import assert from "node:assert/strict";
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {inspect} from "../src/inspect.js";
import {FAMILIES, GRAPHICS, issues, Video, VideoInput} from "../src/spec.js";
import {build} from "../src/timeline.js";

const home = mkdtempSync(join(tmpdir(), "makevid-graphics-"));
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));
const FULL = {
  title: "Ana",
  text: "Bread at eight",
  value: 4.5,
  data: [
    {label: "Jan", value: 1},
    {label: "Feb", value: 3},
  ],
  to: [0.8, 0.8],
  items: ["2024: Opened", "2025: Grew"],
  images: ["a.png", "a.png"],
};
const needed = kind => Object.fromEntries(GRAPHICS[kind].map(k => [k, FULL[k]]));

/** What is wrong and what is written in a video with these scenes. */
async function drawn(name, format, scenes) {
  const dir = join(home, `${name}-${format}`);
  mkdirSync(dir);
  copyFileSync(new URL("../branding/makevid-icon-128.png", import.meta.url), join(dir, "a.png"));
  const theme = {transition: "cut", accent: "#5b3df6", light: "#f7f2e8"};
  writeFileSync(
    join(dir, "video.json"),
    JSON.stringify({format, language: "pt-BR", theme, scenes}),
  );
  const found = await inspect(dir);
  assert.deepEqual(
    found.problems.map(p => p.message),
    [],
    dir,
  );
  // The colours are the ones of the scene, and their contrast was really measured.
  for (const x of found.scenes.flatMap(s => s.texts)) {
    assert.match(x.colour, /^#[\da-f]{6}$/i, x.path);
    assert.ok(x.contrast >= 3, `${x.path} ${x.contrast}`);
  }
  return found.scenes.map(s => s.texts.map(t => t.text).join(" "));
}

for (const format of ["vertical", "horizontal"]) {
  test(`every graphic is drawn whole and can be read, ${format}`, async () => {
    const families = await Promise.all(
      Object.entries(FAMILIES).map(async ([family, kinds]) => {
        const said = await drawn(
          family,
          format,
          kinds.map((kind, i) => ({
            type: "graphic",
            seconds: 3,
            background: i % 2 ? "light" : "dark",
            graphics: [{kind, ...needed(kind), ...(kind === "countdown" && {for: 3})}],
          })),
        );
        return kinds.map((kind, i) => [kind, said[i]]);
      }),
    );
    const said = Object.fromEntries(families.flat());
    assert.equal(said.subscribe, "Inscrito");
    assert.match(said.follow, /Ana Seguindo/);
    assert.equal(said.rating, "4,5");
    assert.match(said.live, /Ao vivo/);
    const [both] = await drawn("both", format, [
      {
        type: "graphic",
        title: "Like it?",
        seconds: 3,
        graphics: [{kind: "like", value: 1284}, {kind: "subscribe"}],
      },
      // Digits of the same width take more room than they seem to.
      {type: "graphic", seconds: 3, graphics: [{kind: "counter", value: 1284000}]},
    ]);
    assert.match(both, /Like it\? 1\.284 Inscrito/);
  });
}

test("what a graphic lacks, or has too late, is said", () => {
  const video = graphics =>
    Video.parse({scenes: [{type: "text", title: "x", seconds: 4, graphics}]});
  assert.throws(() => build(video([{kind: "counter"}])), /graphics\[0\] \(counter\) needs value/);
  assert.throws(() => build(video([{kind: "callout", text: "a"}])), /needs to/);
  const {problems} = build(video([{kind: "like", at: 3.8}]));
  assert.deepEqual(problems[0].edits, [{path: "scenes[0].graphics[0].at", value: 2}]);
  const {scenes, events} = build(video([{kind: "countdown", at: 0}, {kind: "subscribe"}]));
  assert.equal(scenes[0].graphics[0].until, 1.5);
  assert.equal(scenes[0].graphics[1].until, null);
  assert.ok(events.some(e => e.type === "tap" && Math.abs(e.at - 1.3) < 1e-9));
  const data = {scenes: [{type: "text", title: "x", graphics: [{kind: "like", vaule: 3}]}]};
  // The tools let it in, and the video does not.
  assert.ok(VideoInput.safeParse(data).success);
  const [wrong] = issues(Video.safeParse(data).error, data);
  assert.match(wrong.suggestion, /Did you mean "value"/);
});

test("the guide has every graphic and every field", () => {
  const guide = readFileSync(new URL("../guide/graphics.md", import.meta.url), "utf8");
  for (const [kind, fields] of Object.entries(GRAPHICS)) {
    const row = guide
      .split("\n")
      .find(l => /^\|/.test(l) && l.split("|")[1].includes(`\`${kind}\``));
    assert.ok(row, kind);
    for (const f of fields) assert.ok(row.includes(`\`${f}\``), `${kind} ${f}`);
  }
});
