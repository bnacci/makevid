// The whole path, as an agent walks it: open, record, write, preview, render.
import assert from "node:assert/strict";
import {createReadStream, existsSync, mkdtempSync, readFileSync, rmSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, before, test} from "node:test";
import {probe} from "../src/tools.js";
import {connect} from "./client.js";

let mcp;
let site;
let url;
const folder = mkdtempSync(join(tmpdir(), "makevid-test-"));
const dir = join(folder, "shop");
const recorded = name => JSON.parse(readFileSync(join(dir, "screens", `${name}.json`), "utf8"));

before(async () => {
  site = createServer((q, s) => {
    const logo = q.url === "/logo.svg";
    s.setHeader("content-type", logo ? "image/svg+xml" : "text/html");
    createReadStream(
      new URL(logo ? "./fixtures/logo.svg" : "./fixtures/shop.html", import.meta.url),
    ).pipe(s);
  }).listen(0, "127.0.0.1");
  await new Promise(r => site.once("listening", r));
  url = `localhost:${site.address().port}`;
  mcp = await connect({MAKEVID_HOME: folder});
});
after(async () => {
  await mcp?.close();
  site?.close();
  rmSync(folder, {recursive: true, force: true, maxRetries: 5});
});

test("introduces itself and its tools", async () => {
  assert.match(mcp.hello.instructions, /guide/);
  const {tools} = await mcp.rpc("tools/list");
  assert.match((await mcp.ok("guide")).text, /^# Making a video/);
  assert.match((await mcp.ok("guide", {topic: "direction"})).text, /^# Direction/);
  assert.match((await mcp.ok("guide", {topic: "review"})).text, /^# Review/);
  for (const t of ["guide", "open", "look", "act", "record", "save_video", "preview", "render"]) {
    assert.ok(
      tools.some(x => x.name === t),
      t,
    );
  }
  assert.match((await mcp.ok("guide")).text, /The steps/);
  assert.match((await mcp.call("act", {action: "click", text: "x"})).text, /open/);
});

test("opens a site, reads its brand and records it", async () => {
  // Not before the user was asked for their files.
  const early = await mcp.call("open", {project: "shop", target: "web", url});
  assert.ok(early.error);
  assert.match(early.text, /pictures, videos, music[\s\S]*inbox/);
  await mcp.ok("brief", {project: "shop", material: "No, only the site"});
  const seen = await mcp.ok("open", {project: "shop", target: "web", url});
  assert.match(seen.text, /Tiny Shop[\s\S]*button "Add to cart" \[ref=/);
  assert.doesNotMatch(seen.text, /About us/);
  assert.equal(seen.images.length, 1);
  const brand = JSON.parse((await mcp.ok("brand")).text);
  assert.equal(brand.buttonColours[0], "#0a7a5a");
  assert.equal(brand.logos.length, 2);
  assert.deepEqual(brand.theme, {
    accent: "#0a7a5a",
    dark: "#222222",
    light: "#ffffff",
    logo: brand.logos[0],
  });
  assert.ok(existsSync(join(dir, brand.logos[0])));

  await mcp.ok("record", {do: "start", name: "search"});
  await mcp.ok("act", {action: "type", text: "Search", value: "red"});
  const ref = (await mcp.ok("look")).text.match(/button "Add to cart" \[ref=(\w+)\]/)[1];
  await mcp.ok("act", {action: "click", ref});
  await mcp.ok("act", {action: "press", value: "F9"});
  assert.equal((await mcp.ok("record", {do: "stop"})).images.length, 1);
  const {steps, width, height, device} = recorded("search");
  assert.deepEqual([width, height, device], [1040, 1160, "window"]);
  assert.deepEqual(
    steps.filter(s => s.kind).map(s => s.kind),
    ["type", "click"],
  );
  assert.equal(steps.filter(s => s.image).length, 5);
  steps
    .filter(s => s.image)
    .forEach((s, n) => {
      assert.equal(s.image, `screens/search-${n}.jpg`);
      assert.ok(existsSync(join(dir, s.image)));
    });
});

test("a scroll knows how far it went and what stayed", async () => {
  await mcp.ok("record", {do: "start", name: "about"});
  await mcp.ok("act", {action: "scroll", text: "About us"});
  await mcp.ok("record", {do: "stop"});
  const moves = recorded("about").steps.filter(s => s.scroll);
  assert.ok(moves.length >= 3 && moves.every(s => s.scroll > 0 && s.pinned > 40 && s.pinned < 90));
  assert.match((await mcp.ok("look")).text, /About us/);
});

test("secrets stay out and failures leave no trace", async () => {
  await mcp.ok("act", {action: "scroll", value: "top"});
  await mcp.ok("record", {do: "start", name: "private"});
  assert.match(
    (await mcp.call("act", {action: "type", text: "Password", value: "hunter2"})).text,
    /never recorded/,
  );
  assert.match(
    (await mcp.call("act", {action: "click", text: "not on this page"})).text,
    /was not found/,
  );
  await mcp.ok("act", {action: "hide", text: "someone@example.com"});
  await mcp.ok("record", {do: "stop"});
  assert.deepEqual(recorded("private").steps, [{image: "screens/private-0.jpg"}]);
  // The words that `focus` can name are kept, but not the ones that were hidden.
  const words = recorded("private").elements.map(e => e.text);
  assert.ok(words.includes("Add to cart"), words.join());
  assert.ok(!words.some(w => /someone@example/.test(w)), words.join());
  assert.match((await mcp.call("open", {project: "../out", target: "web", url})).text, /lowercase/);
  assert.match(
    (await mcp.call("add_file", {project: "shop", from: join(folder, "x.exe")})).text,
    /Only images/,
  );
});

test("writes, edits, previews and renders", async () => {
  const [w] = recorded("search").elements;
  assert.ok(w.text && w.box.length === 4);
  const video = {
    format: "horizontal",
    bpm: 120,
    theme: {accent: "#0a7a5a", logo: "assets/logo-1.svg"},
    music: {style: "bright"},
    scenes: [
      {type: "screen", seconds: 1, recording: "search", title: "Find"},
      {type: "screen", seconds: 1, recording: "about", title: "Read", device: "phone"},
      {type: "image", seconds: 0.5, image: "screens/search-0.jpg", title: "<b>Look</b>"},
      {type: "words", words: ["Now."]},
      {type: "end", seconds: 1, title: "Buy", button: "shop.example"},
    ],
  };
  assert.match((await mcp.ok("save_video", {project: "shop", video})).text, /Total: 4 s/);
  assert.match(
    (
      await mcp.call("edit_video", {
        project: "shop",
        edits: [{path: "scenes[0].recording", value: "gone"}],
      })
    ).text,
    /no recording "gone"/,
  );
  assert.equal(
    JSON.parse(readFileSync(join(dir, "video.json"), "utf8")).scenes[0].recording,
    "search",
    "a broken edit is not kept",
  );
  await mcp.ok("edit_video", {
    project: "shop",
    edits: [
      {path: "scenes[2].text", value: '"quotes" & more'},
      {path: "scenes[0]+", value: {type: "hook", seconds: 1, lines: ["Hi?"]}},
    ],
  });
  assert.equal((await mcp.ok("preview", {project: "shop"})).images.length, 1);
  let {text} = await mcp.ok("render", {project: "shop"});
  while (!text.startsWith("Done")) ({text} = await mcp.ok("render_status", {project: "shop"}));
  const made = await probe(join(dir, "out", "shop.mp4"));
  assert.deepEqual(
    [made.width, made.height, Math.round(made.seconds), made.audio],
    [1920, 1080, 5, true],
  );

  // A recording made with another tool: the rendered video itself will do.
  assert.match(
    (
      await mcp.ok("add_file", {
        project: "shop",
        from: join(dir, "out", "shop.mp4"),
        name: "own.mp4",
      })
    ).text,
    /"width":1920/,
  );
  await mcp.ok("edit_video", {
    project: "shop",
    edits: [
      {
        path: "scenes[1]",
        value: {type: "screen", seconds: 1, title: "Clip", clip: "assets/own.mp4", from: 1},
      },
    ],
  });
  assert.equal((await mcp.ok("preview", {project: "shop", times: [1.5]})).images.length, 1);

  // A render that is stopped does not take the video that was ready.
  assert.match(
    (await mcp.ok("render_cancel", {project: "shop"})).text,
    /Nothing is being rendered/,
  );
  const going = mcp.ok("render", {project: "shop"});
  await new Promise(r => setTimeout(r, 300));
  assert.match((await mcp.ok("render_cancel", {project: "shop"})).text, /Cancelled/);
  assert.match((await going).text, /was cancelled/);
  assert.equal(Math.round((await probe(join(dir, "out", "shop.mp4"))).seconds), 5);
  assert.deepEqual(
    Object.keys(JSON.parse((await mcp.ok("get_video", {project: "shop"})).text).recordings).sort(),
    ["about", "private", "search"],
  );
});
