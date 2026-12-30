// Where things are drawn: in the middle, unless the script says otherwise or it is a Reel.
import assert from "node:assert/strict";
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {sheet} from "../src/render.js";
import {TEMPLATES} from "../src/templates.js";
import {launchBrowser} from "../src/tools.js";

const home = mkdtempSync(join(tmpdir(), "makevid-position-test-"));
after(() => rmSync(home, {recursive: true, force: true, maxRetries: 5}));

const theme = {dark: "#000000", light: "#ffffff", accent: "#ffffff", motion: "fade"};
const look = {seconds: 4, background: "dark"};
const scenes = [
  {type: "text", title: "Nothing leaves", text: "Not even the logs"},
  {type: "hook", lines: ["It failed", "again"]},
  {type: "list", title: "Included", items: ["Search", "Share it"]},
  {type: "quote", quote: "It saved me an entire afternoon", author: "Ana"},
  {type: "end", title: "Try it", text: "Today", button: "acme.example"},
].map(scene => ({...scene, ...look}));

/** For each scene, how far what is drawn starts and ends, as parts of the width and height. */
async function boxes(name, video, at = 3) {
  const dir = join(home, name);
  mkdirSync(dir);
  writeFileSync(join(dir, "video.json"), JSON.stringify({theme, scenes, ...video}));
  const {file} = await sheet(
    dir,
    scenes.map((_, i) => i * 4 + at),
  );
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    return await page.evaluate(
      async ([src, count]) => {
        const i = new Image();
        i.src = src;
        await i.decode();
        const c = document.createElement("canvas");
        c.width = i.width;
        c.height = i.height;
        const g = c.getContext("2d");
        g.drawImage(i, 0, 0);
        const all = g.getImageData(0, 0, i.width, i.height);
        // The sheet has a grey gap between the moments, and as many columns as fit in a row.
        const grey = x => all.data[x * 4] > 90 && all.data[x * 4] < 170;
        let w = 0;
        while (w < i.width && !grey(w)) w++;
        const columns = Math.round((i.width + 6) / (w + 6));
        const rows = Math.ceil(count / columns);
        const h = (i.height - 6 * (rows - 1)) / rows;
        return Array.from({length: count}, (_, n) => {
          const left = (n % columns) * (w + 6);
          const top = Math.floor(n / columns) * (h + 6);
          const box = [1, 1, 0, 0];
          for (let y = 3; y < h - 3; y++) {
            for (let x = 3; x < w - 3; x++) {
              if (all.data[(Math.floor(top + y) * i.width + left + x) * 4] < 110) continue;
              box[0] = Math.min(box[0], x / w);
              box[1] = Math.min(box[1], y / h);
              box[2] = Math.max(box[2], x / w);
              box[3] = Math.max(box[3], y / h);
            }
          }
          return box;
        });
      },
      [`data:image/jpeg;base64,${readFileSync(file).toString("base64")}`, scenes.length],
    );
  } finally {
    await browser.close();
  }
}
const middle = ([a, b, c, d]) => [(a + c) / 2, (b + d) / 2];

test("everything is in the middle, in every format", async () => {
  for (const format of ["vertical", "square", "horizontal"]) {
    for (const [i, box] of (await boxes(format, {format})).entries()) {
      const [x, y] = middle(box);
      const where = `${format} ${scenes[i].type} ${box}`;
      assert.ok(Math.abs(x - 0.5) < 0.03 && Math.abs(y - 0.5) < 0.04, where);
    }
  }
});

test("a typed hook is in the middle in any font and any writing", async () => {
  // The last of each scene, when the cursor is hidden and only the letters are left.
  const typed = lines => ({type: "hook", effect: "typed", seconds: 4, background: "dark", lines});
  const lines = [
    ["It failed", "again"],
    ["失敗した", "もう一度"],
    ["Webhook が"],
    ["illicit"],
    ["WWW"],
  ];
  for (const [i, box] of (await boxes("typed", {scenes: lines.map(typed)}, 3.45)).entries())
    assert.ok(Math.abs(middle(box)[0] - 0.5) < 0.03, `${lines[i]} ${box}`);
});

test("position moves it, for the video or for one scene", async () => {
  const [text, hook, list, quote, end] = await boxes("moved", {
    position: "bottom",
    scenes: scenes.map((s, i) => (i === 3 ? {...s, position: "left"} : s)),
  });
  for (const box of [text, hook, list, end]) assert.ok(box[3] > 0.88 && box[3] < 0.96, `${box}`);
  assert.ok(quote[0] < 0.1 && Math.abs(middle(quote)[1] - 0.5) < 0.04, `${quote}`);
});

test("only a Reel has margins", async () => {
  for (const box of await boxes("reel", {safe: "reels"})) {
    const [left, top, right, bottom] = box.map((x, i) => x * (i % 2 ? 1920 : 1080));
    assert.ok(left >= 55 && right <= 940 && top >= 250 && bottom <= 1580, `${box}`);
  }
  for (const {video} of Object.values(TEMPLATES)) assert.equal(video.safe, undefined);
});
