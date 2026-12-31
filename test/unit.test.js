// What needs neither a browser nor ffmpeg: the format, the timeline and the drivers' parsers.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {parseAndroid} from "../src/drivers/phone.js";
import {themeOf, visible} from "../src/drivers/web.js";
import {synthesize} from "../src/music.js";
import {edit, explain, issues, STYLES, Video} from "../src/spec.js";
import {build, contrast, direct, moments} from "../src/timeline.js";

const recording = {
  width: 1000,
  height: 900,
  device: "window",
  steps: [
    {image: "screens/a-0.jpg"},
    {kind: "type", click: [500, 100], box: [400, 80, 200, 40]},
    {image: "screens/a-1.jpg", changed: [400, 80, 200, 40]},
    {image: "screens/a-2.jpg", changed: [400, 80, 200, 40]},
    {kind: "click", click: [900, 800], box: [860, 780, 80, 40]},
    {image: "screens/a-3.jpg", changed: [100, 300, 500, 300]},
  ],
};
const scenes = [
  {type: "hook", lines: ["Lost", "again?"], highlight: 1},
  {type: "logo", name: "Acme"},
  {type: "screen", title: "Find", recording: "a", result: "success"},
  {type: "words", words: ["One.", "Two.", "Three."]},
  {type: "end", title: "Try it", button: "acme.example"},
];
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
  for (const length of [1, 2, 3.5, 6]) {
    for (const aspect of [0.6, 0.9, 1.3, 2]) {
      const {camera, shots, clicks} = direct(recording, length, aspect);
      for (const [, x, y, w] of camera) {
        assert.ok(
          x >= -0.01 && y >= -0.01 && x + w <= 1000.01 && y + w / aspect <= 900.01,
          `${length} ${aspect} ${x},${y},${w}`,
        );
      }
      for (const list of [camera, shots]) {
        list.forEach(
          (k, i) => i && assert.ok(k[0] >= list[i - 1][0], `out of order at ${length} s`),
        );
      }
      assert.deepEqual(
        shots.map(s => s[1]),
        [0, 1, 2, 3],
      );
      assert.equal(clicks.length, 2);
      assert.ok(shots.at(-1)[0] > clicks[1][0] && shots.at(-1)[0] < length);
    }
  }
});

test("the camera goes to words that are on the screen", () => {
  const elements = [
    {text: "Export everything", box: [10, 10, 200, 40]},
    {text: "Export", box: [700, 600, 90, 40]},
  ];
  const end = focus => {
    const t = build(
      Video.parse({
        theme: {logo: "a.svg"},
        scenes: [{type: "screen", title: "x", recording: "a", focus}],
      }),
      {a: {...recording, elements}},
    );
    const [, x, y, w] = t.scenes[0].camera.at(-1);
    return {t, near: 745 > x && 745 < x + w && 620 > y};
  };
  const words = end("export!");
  assert.ok(words.near);
  assert.deepEqual(words.t.scenes[0].camera, end([700, 600, 90, 40]).t.scenes[0].camera);
  const [lost] = end("Import").t.problems;
  assert.deepEqual([lost.code, lost.edits], ["no-such-element", [{path: "scenes[0].focus"}]]);
  assert.match(lost.suggestion, /"Export"/);
});

test("the highlight has the colour of the user, and can be read", () => {
  const alarm = (theme, background) =>
    build(
      Video.parse({theme, scenes: [{type: "hook", lines: ["a", "b"], highlight: 1, background}]}),
    ).scenes[0];
  assert.equal(alarm({accent: "#ffd400"}).alarm, "#ffd400");
  assert.equal(alarm({accent: "#ffd400", alert: "#ff0000"}).alarm, "#ff0000");
  assert.equal(
    alarm({accent: "#ffd400"}, "accent").alarm,
    alarm({accent: "#ffd400"}, "accent").ink,
  );
  for (const accent of ["#101030", "#ffd400", "#888888"]) {
    for (const background of ["dark", "light"]) {
      const s = alarm({accent}, background);
      assert.ok(contrast(s.alarm, s.bg) >= 3, `${accent} on ${background}`);
    }
  }
});

test("moments, ids and backdrops that cannot be are said", () => {
  const t = build(
    Video.parse({
      theme: {backdrop: "chat"},
      scenes: [
        {type: "text", title: "a", moment: "reveal"},
        {type: "text", title: "b", moment: "reveal", backdrop: "logo"},
      ],
    }),
  );
  assert.deepEqual(
    t.problems.map(p => [p.code, p.edits]),
    [
      ["many-reveals", [{path: "scenes[1].moment"}]],
      ["empty-backdrop", [{path: "theme.backdrop", value: "none"}]],
      ["empty-backdrop", [{path: "scenes[1].backdrop", value: "none"}]],
    ],
  );
  assert.throws(
    () => Video.parse({scenes: [1, 2].map(() => ({type: "text", id: "same", title: "a"}))}),
    /already the id/,
  );
});

test("mistakes are explained", () => {
  assert.throws(() => build(video(), {}), /no recording "a"/);
  assert.throws(
    () => build(Video.parse({scenes: [{type: "screen", title: "x"}]})),
    /exactly one of/,
  );
  assert.throws(
    () => Video.parse({scenes: [{type: "end", title: "x"}], theme: {logo: "../../secret.png"}}),
    e => /inside the project/.test(explain(e)),
  );
  assert.throws(() => Video.parse({scenes: [{type: "end", title: "x", colour: "red"}]}));
  assert.ok(build(video(), {a: recording}).problems.some(p => p.code === "no-logo"));
});

test("the change a warning proposes solves it", () => {
  const bad = [
    {
      type: "hook",
      seconds: 2.7,
      lines: ["Where on earth did I", "ever write that down", "for my next meeting?"],
      highlight: 4,
    },
    {type: "screen", title: "Find", recording: "a", seconds: 1},
    {type: "text", title: "x", background: "#ffff00", color: "#ffffff"},
    {type: "end", title: "x", button: "acme.example", seconds: 1},
  ];
  for (const bpm of [83, 120, 160]) {
    const data = {bpm, theme: {logo: "assets/a.svg"}, scenes: bad};
    const first = build(Video.parse(data), {a: recording});
    assert.deepEqual(
      first.problems.map(p => p.code),
      ["no-such-line", "too-fast", "too-many-clicks", "low-contrast", "too-short"],
    );
    // A length that moves to the beat is not a problem.
    assert.ok(first.notes.some(n => n.path === "scenes[0].seconds"));
    assert.ok(first.problems.every(p => p.path && p.message && p.suggestion && p.edits));
    assert.deepEqual(
      build(
        Video.parse(
          edit(
            data,
            first.problems.flatMap(p => p.edits),
          ),
        ),
        {a: recording},
      ).problems,
      [],
    );
  }
});

test("a wrong field gets the right one", () => {
  const data = {
    format: "verticle",
    bpm: 200,
    theme: {acent: "#fff"},
    scenes: [
      {type: "hok", lines: ["a"]},
      {type: "text", titel: "Hi"},
      {type: "end", title: "x".repeat(50), zzz: 1},
    ],
  };
  const found = issues(Video.safeParse(data).error, data);
  const at = path => found.find(i => i.path === path);
  assert.match(at("scenes[2].title").message, /50 characters; the most is 40/);
  assert.deepEqual(at("scenes[2].zzz").edits, [{path: "scenes[2].zzz"}]);
  assert.match(at("scenes[2].zzz").suggestion, /^Fields: type, id, moment, graphics, seconds/);
  const next = edit(
    data,
    found.flatMap(i => i.edits ?? []),
  );
  assert.deepEqual(next, {
    format: "vertical",
    bpm: 160,
    theme: {accent: "#fff"},
    scenes: [
      {type: "hook", lines: ["a"]},
      {type: "text", title: "Hi"},
      {type: "end", title: "x".repeat(50)},
    ],
  });
  assert.equal(Video.safeParse({...next, scenes: next.scenes.slice(0, 2)}).success, true);
});

test("what a page shows becomes a theme, without guesses", () => {
  const page = {
    buttonColours: ["#222222", "#0a7a5a"],
    linkColours: ["#0000ee"],
    background: "#ffffff",
    text: "#111111",
  };
  assert.deepEqual(themeOf(page, "assets/logo-1.svg"), {
    accent: "#0a7a5a",
    dark: "#111111",
    light: "#ffffff",
    logo: "assets/logo-1.svg",
  });
  assert.deepEqual(
    themeOf({
      buttonColours: [],
      linkColours: ["#777777"],
      themeColor: "var(--x)",
      background: null,
      text: "#888888",
    }),
    {},
  );
});

test("ink is readable on any colour", () => {
  for (const accent of [
    "#ff7427",
    "#0a7a5a",
    "#ffd54a",
    "#2f6bff",
    "#808080",
    "#000000",
    "#ffffff",
  ]) {
    for (const background of ["accent", "dark", "light", "alert"]) {
      const s = build(
        Video.parse({theme: {accent}, scenes: [{type: "text", title: "x", background}]}),
      ).scenes[0];
      assert.ok(contrast(s.bg, s.ink) >= 3, `${s.ink} on ${s.bg}`);
    }
  }
});

test("edits change, insert, remove and refuse", () => {
  const data = {scenes: [{type: "end", title: "a"}]};
  const next = edit(data, [
    {path: "scenes[0]+", value: {type: "logo"}},
    {path: "scenes[1].title", value: "b"},
    {path: "theme.accent", value: "#ffffff"},
  ]);
  assert.deepEqual(next, {
    scenes: [{type: "logo"}, {type: "end", title: "b"}],
    theme: {accent: "#ffffff"},
  });
  assert.deepEqual(data, {scenes: [{type: "end", title: "a"}]});
  assert.deepEqual(edit(next, [{path: "scenes[0]"}, {path: "theme"}]), {
    scenes: [{type: "end", title: "b"}],
  });
  assert.throws(() => edit(data, [{path: "scenes[5].title", value: "x"}]), /Nothing at/);
  assert.throws(() => edit(data, [{path: "__proto__.x", value: 1}]), /Bad path/);
});

test("music has the length of the video, never clips and is repeatable", () => {
  const t = build(video(), {a: recording});
  for (const style of Object.keys(STYLES)) {
    const [l, r] = synthesize(t, {style, seed: 4});
    assert.equal(l.length, Math.round(t.seconds * 48000));
    const peak = Math.max(
      l.reduce((m, y) => Math.max(m, Math.abs(y)), 0),
      r.reduce((m, y) => Math.max(m, Math.abs(y)), 0),
    );
    assert.ok(peak > 0.5 && peak < 0.95 && !l.some(Number.isNaN), `${style} ${peak}`);
  }
  assert.ok(synthesize(t, {style: "none"})[0].every(y => y === 0));
  assert.deepEqual(synthesize(t, {seed: 1})[0], synthesize(t, {seed: 1})[0]);
  assert.notDeepEqual(synthesize(t, {seed: 1})[0], synthesize(t, {seed: 2})[0]);
});

test("the element list keeps only what can be seen", () => {
  const tree =
    '- main [box=0,0,100,900]:\n  - link "In" [box=0,0,10,10]:\n    - /url: /x\n    - text: in\n  - link "Below" [box=0,500,10,10]:\n    - text: below\n  - nav [aria-hidden] [box=0,0,10,10]:\n    - link "Hidden" [box=0,0,10,10]\n  - text: last';
  assert.equal(
    visible(tree, 100, 100),
    '- main [box=0,0,100,900]:\n  - link "In" [box=0,0,10,10]:\n    - text: in\n  - text: last',
  );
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
  const {timeline} = await plan(
    new URL("../examples/locdev/", import.meta.url).pathname
      .replace(/^\/([A-Z]:)/, "$1")
      .replace(/\/$/, ""),
  );
  assert.deepEqual(timeline.problems, []);
  // On the beats of its own tempo.
  assert.ok(Math.abs(timeline.seconds - 30) < 1.5, String(timeline.seconds));
});

test("a picture that the browser could not take is asked again", async () => {
  const {shoot} = await import("../src/render.js");
  const page = (times, message) => {
    let asked = 0;
    return {
      asked: () => asked,
      screenshot: async () => {
        if (asked++ < times) throw new Error(message);
        return "picture";
      },
    };
  };
  const busy = "Protocol error (Page.captureScreenshot): Unable to capture screenshot";
  const once = page(2, busy);
  assert.equal(await shoot(once, {}), "picture");
  assert.equal(once.asked(), 3);
  // Not for ever, and not what asking again does not solve.
  await assert.rejects(shoot(page(9, busy), {}), /Unable to capture/);
  const closed = page(1, "Target page has been closed");
  await assert.rejects(shoot(closed, {}), /closed/);
  assert.equal(closed.asked(), 1);
});
