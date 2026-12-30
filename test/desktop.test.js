// A real window, clicked and typed in with the real mouse and keyboard; the
// page inside it tells whether it worked. Needs a screen (xvfb-run on Linux).
import assert from "node:assert/strict";
import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, before, test} from "node:test";
import {openDesktop} from "../src/drivers/desktop.js";
import {openPort} from "../src/drivers/web.js";
import {Session} from "../src/recorder.js";
import {launchBrowser} from "../src/tools.js";

const skip = process.env.MAKEVID_TEST_DESKTOP
  ? false
  : "set MAKEVID_TEST_DESKTOP=1 to let it use the mouse";
const page = `<!doctype html><title>makevid test window</title><style>*{margin:0;box-sizing:border-box}body{background:#fff}button,input{position:fixed;left:0;width:100vw;height:50vh;font:40px sans-serif;border:0}main{height:300vh}button{top:0;background:#c00}input{top:50vh;background:#00c;color:#fff}</style><button onclick="this.style.background='#0a0';window.clicked=1">Press</button><input><main></main>`;
let browser;
let tab;
let session;
const dir = mkdtempSync(join(tmpdir(), "makevid-desktop-"));

before(async () => {
  if (skip) return;
  browser = await launchBrowser({
    headless: false,
    args: ["--window-size=900,700", "--window-position=40,40", "--remote-debugging-port=9333"],
  });
  tab = await browser.newPage({viewport: null});
  await tab.goto(`data:text/html,${encodeURIComponent(page)}`);
  await tab.bringToFront();
  await new Promise(r => setTimeout(r, 1500));
});
after(async () => {
  await session?.close();
  await browser?.close();
  rmSync(dir, {recursive: true, force: true, maxRetries: 5});
});

/** Centre of the first area of a colour, in the units of the picture. */
async function middle(rgb, until = Date.now() + 10000) {
  const {image, width, height} = await session.look();
  const helper = await browser.newPage();
  const spot = await helper.evaluate(
    async ([src, [r, g, b]]) => {
      const i = new Image();
      i.src = src;
      await i.decode();
      const c = document.createElement("canvas");
      c.width = i.width;
      c.height = i.height;
      const x = c.getContext("2d");
      x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      let sx = 0;
      let sy = 0;
      for (let p = 0; p < d.length; p += 4) {
        if (Math.abs(d[p] - r) + Math.abs(d[p + 1] - g) + Math.abs(d[p + 2] - b) < 60) {
          n++;
          sx += (p / 4) % c.width;
          sy += Math.floor(p / 4 / c.width);
        }
      }
      return n > 1000 ? [sx / n, sy / n] : null;
    },
    [`data:image/jpeg;base64,${image.toString("base64")}`, rgb],
  );
  await helper.close();
  await tab.bringToFront();
  // A slow machine may not have painted the page yet.
  if (!spot && Date.now() < until) {
    await new Promise(r => setTimeout(r, 500));
    return middle(rgb, until);
  }
  assert.ok(spot, `no ${rgb} in a ${width}x${height} picture`);
  return spot;
}

test("films a window and drives it", {skip}, async () => {
  session = new Session(
    await openDesktop({app: process.platform === "darwin" ? "Chrom" : "makevid test window"}),
    dir,
  );
  const [bx, by] = await middle([204, 0, 0]);
  const [ix, iy] = await middle([0, 0, 204]);
  await session.start("window");
  await session.act({action: "click", x: bx, y: by});
  assert.equal(await tab.evaluate(() => window.clicked), 1);
  await session.act({action: "type", x: ix, y: iy, value: "-a+b (1)%"});
  assert.equal(await tab.evaluate(() => document.querySelector("input").value), "-a+b (1)%");
  await session.act({action: "press", value: "Backspace"});
  assert.equal(await tab.evaluate(() => document.querySelector("input").value), "-a+b (1)");
  await session.act({action: "scroll", value: "600"});
  assert.ok((await tab.evaluate(() => scrollY)) > 0, "did not scroll");
  const {steps} = await session.stop();
  assert.deepEqual(
    steps.filter(s => s.kind).map(s => s.kind),
    ["click", "type", "press", "scroll"],
  );
  assert.ok(readFileSync(join(dir, steps[0].image)).length > 2000);
  await assert.rejects(() => session.act({action: "click", x: 5000, y: 5}), /outside/);
});

test("says when there is no such window", {skip}, () =>
  assert.rejects(() => openDesktop({app: "no such window 42"}), /No (window|program) named/),
);

test("attaches to a program by its debugging port and leaves it running", {skip}, async () => {
  const driver = await openPort({port: "9333", title: "makevid test"});
  assert.match(await driver.look(), /button "Press"/);
  await driver.close();
  assert.equal(await tab.title(), "makevid test window");
});
