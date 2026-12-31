// A session on something being recorded: a website, a phone or a program.
// Drivers know how to look and act; this keeps the states and the clicks.
import {mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {Name} from "./spec.js";
import {ffmpeg} from "./tools.js";

/** A pause, in milliseconds. */
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * What differs between two images, as [x, y, width, height] in 0…1, or null.
 * @param {string} before
 * @param {string} after
 * @returns {Promise<number[] | null>}
 */
export async function changed(before, after) {
  const {stderr} = await ffmpeg([
    "-i",
    before,
    "-i",
    after,
    "-filter_complex",
    "[0][1]blend=all_mode=difference,format=gray,scale=400:-1:flags=area,bbox=min_val=10,metadata=print",
    "-frames:v",
    "1",
    "-f",
    "null",
    "-",
  ]).catch(() => ({stderr: ""}));
  const box = stderr.match(/x1:(\d+) x2:(\d+) y1:(\d+) y2:(\d+)/);
  const size = stderr.match(/Stream #0:0.*?Video:.*?(\d{2,5})x(\d{2,5})/);
  if (!box || !size) return null;
  const [x1, x2, y1, y2] = box.slice(1).map(Number);
  const w = 400;
  const h = (400 * Number(size[2])) / Number(size[1]);
  return [x1 / w, y1 / h, (x2 - x1 + 1) / w, Math.min(1, (y2 - y1 + 1) / h)];
}

/**
 * Something open, that the agent looks at and uses, and what is being recorded of it.
 *
 * A recording is a list of steps: images, {image, changed, scroll, pinned}, and the actions
 * between them, {kind, click, box}. src/timeline.js turns it into a scene.
 */
export class Session {
  /**
   * @param {any} driver {kind, device, screen(file) → {width, height}, look() → text, words() → [{text, box}], act(action) → {click?, box?, note?}, close()}
   * @param {string} dir The project
   */
  constructor(driver, dir) {
    this.driver = driver;
    this.dir = dir;
    this.temp = mkdtempSync(join(tmpdir(), "makevid-look-"));
    this.recording = null;
  }

  /** Waits until two pictures in a row are the same, or `most` ms. */
  async settle(most = 1500) {
    const until = Date.now() + most;
    let last;
    while (Date.now() < until) {
      const file = join(this.temp, "settle.jpg");
      await this.driver.screen(file, {quick: true});
      const now = readFileSync(file);
      if (last?.equals(now)) return;
      last = now;
      await wait(120);
    }
  }

  /** A picture for the agent, in the units its clicks use, and the list of elements. */
  async look() {
    const full = join(this.temp, "look-full.jpg");
    const file = join(this.temp, "look.jpg");
    const {width, height} = await this.driver.screen(full, {});
    await ffmpeg([
      "-loglevel",
      "error",
      "-i",
      full,
      "-vf",
      `scale=${width}:${height}`,
      "-frames:v",
      "1",
      "-q:v",
      "4",
      file,
    ]);
    return {image: readFileSync(file), width, height, text: await this.driver.look()};
  }

  /**
   * Starts a recording with the screen as it is.
   * @param {string} name
   */
  async start(name) {
    if (this.recording) {
      throw new Error(`"${this.recording.name}" is still being recorded: stop it first`);
    }
    Name.parse(name);
    mkdirSync(join(this.dir, "screens"), {recursive: true});
    this.recording = {name, steps: [], width: 0, height: 0};
    await this.settle();
    await this.state();
  }

  /**
   * Keeps the current screen as a state, unless nothing changed.
   * @param {{scroll?: number, pinned?: number}} [moved] How far the page went, and the height that stayed
   * @returns {Promise<boolean>} Whether it was kept
   */
  async state({scroll, pinned} = {}) {
    const r = this.recording;
    const n = (r.taken = (r.taken ?? -1) + 1);
    const path = `screens/${r.name}-${n}.new.jpg`;
    const file = join(this.dir, path);
    const size = await this.driver.screen(file, {});
    if (!r.width) Object.assign(r, size);
    else if (size.width !== r.width || size.height !== r.height) {
      rmSync(file);
      throw new Error(
        `The screen changed from ${r.width}x${r.height} to ${size.width}x${size.height}; keep one size during a recording`,
      );
    }
    const before = r.steps.filter(s => s.image).at(-1);
    const step = {image: path};
    if (before && readFileSync(join(this.dir, before.image)).equals(readFileSync(file))) {
      rmSync(file);
      return false;
    }
    // How far the page moved, so the video can really scroll.
    if (scroll) {
      Object.assign(step, {
        scroll: Math.round(scroll),
        ...(pinned && {pinned: Math.round(pinned)}),
      });
    }
    r.steps.push(step);
    return true;
  }

  /** Works out what changed in each state, and drops the ones where nothing did. */
  async compare() {
    const r = this.recording;
    const images = r.steps.filter(s => s.image);
    let next = 1;
    await Promise.all(
      Array.from({length: 4}, async () => {
        while (next < images.length) {
          const i = next++;
          const box = await changed(
            join(this.dir, images[i - 1].image),
            join(this.dir, images[i].image),
          );
          if (box) {
            images[i].changed = [
              box[0] * r.width,
              box[1] * r.height,
              box[2] * r.width,
              box[3] * r.height,
            ].map(Math.round);
          }
        }
      }),
    );
    for (const s of images.slice(1)) {
      if (!s.changed && !s.scroll) {
        rmSync(join(this.dir, s.image), {force: true});
        r.steps.splice(r.steps.indexOf(s), 1);
      }
    }
    // An action without a click that changed nothing would be a dead moment.
    r.steps = r.steps.filter((s, i) => s.image || s.click || r.steps[i + 1]?.image);
  }

  /**
   * Does one action and, while recording, keeps what it did to the screen.
   * @param {any} action The one of the `act` tool
   */
  async act(action) {
    const r = this.recording;
    const added = r?.steps.length;
    try {
      const done = await this.driver.act(action, {
        recording: !!r,
        // Called when the target is known and before anything moves.
        before: async info => {
          if (!r) return;
          // Bringing the target into view may have scrolled: that is a state too.
          if (info.scrolled) {
            r.steps.push({kind: "scroll"});
            if (!(await this.state())) r.steps.pop();
          }
          r.steps.push({
            kind: info.kind ?? action.action,
            ...(info.click && {click: info.click.map(Math.round)}),
            ...(info.box && {box: info.box.map(Math.round)}),
          });
        },
        frame: async moved => {
          if (r) await this.state(moved);
        },
      });
      await this.settle(action.action === "wait" ? 200 : undefined);
      if (r && action.action !== "hide") {
        const kept = await this.state(done);
        // An action that changed nothing on screen would be a dead moment, but a click still shows.
        if (!kept && r.steps.at(-1)?.kind && !r.steps.at(-1).click) r.steps.pop();
      } else if (r) {
        // Hidden after the fact: the current state is taken again without it.
        const last = r.steps.findLastIndex(s => s.image);
        await this.driver.screen(join(this.dir, r.steps[last].image), {});
      }
    } catch (error) {
      // A failed action leaves no trace in the recording.
      if (r) {
        for (const s of r.steps.splice(added)) {
          if (s.image) rmSync(join(this.dir, s.image), {force: true});
        }
      }
      throw error;
    }
  }

  /**
   * Ends the recording and writes it in screens/, or throws it away.
   * @param {{discard?: boolean}} [options]
   */
  async stop({discard = false} = {}) {
    const r = this.recording;
    if (!r) throw new Error("Nothing is being recorded");
    if (!discard) await this.compare();
    // The words of the last screen, so that the camera can be sent to one of them.
    const elements = discard ? [] : await this.driver.words().catch(() => []);
    this.recording = null;
    const folder = join(this.dir, "screens");
    if (discard) {
      for (const s of r.steps) if (s.image) rmSync(join(this.dir, s.image), {force: true});
      return null;
    }
    for (const f of readdirSync(folder)) {
      if (new RegExp(`^${r.name}-\\d+\\.jpg$`).test(f)) rmSync(join(folder, f));
    }
    let n = 0;
    for (const s of r.steps) {
      if (s.image) {
        const final = `screens/${r.name}-${n++}.jpg`;
        // Rename through a copy of the bytes: some antivirus tools keep new files open.
        writeFileSync(join(this.dir, final), readFileSync(join(this.dir, s.image)));
        rmSync(join(this.dir, s.image), {force: true});
        s.image = final;
      }
    }
    const data = {
      width: r.width,
      height: r.height,
      device: this.driver.device,
      ...(elements.length && {elements}),
      steps: r.steps,
    };
    writeRecording(this.dir, r.name, data);
    return data;
  }

  /** Closes what was open. A recording that nobody stopped is lost. */
  async close() {
    if (this.recording) await this.stop({discard: true});
    await this.driver.close();
    rmSync(this.temp, {recursive: true, force: true, maxRetries: 5});
  }
}

/**
 * Writes a recording, one step per line so that people can read and edit it.
 * @param {string} dir
 * @param {string} name
 * @param {any} recording
 */
export function writeRecording(dir, name, {steps, ...rest}) {
  const head = JSON.stringify(rest).slice(1, -1);
  writeFileSync(
    join(dir, "screens", `${name}.json`),
    `{\n  ${head},\n  "steps": [\n${steps.map(s => `    ${JSON.stringify(s)}`).join(",\n")}\n  ]\n}\n`,
  );
}

/**
 * All the states of a recording on one image.
 * @param {string} dir
 * @param {string} name
 * @param {any} recording
 * @returns {Promise<{file: string, numbers: number[]}>}
 */
export async function contactSheet(dir, name, recording) {
  const images = recording.steps.filter(s => s.image);
  // Typing makes many near-identical states: show at most twelve, the last included.
  const every = Math.ceil(images.length / 12);
  const shown = images
    .map((s, n) => ({...s, n}))
    .filter((_, n) => (images.length - 1 - n) % every === 0);
  const wide = recording.width > recording.height;
  const columns = Math.min(shown.length, wide ? 3 : 6);
  const file = join(dir, "out", `recording-${name}.jpg`);
  mkdirSync(join(dir, "out"), {recursive: true});
  const cell = `scale=${wide ? 480 : 250}:-2`;
  const rows = Math.ceil(shown.length / columns);
  await ffmpeg([
    "-loglevel",
    "error",
    ...shown.flatMap(s => ["-i", join(dir, s.image)]),
    "-filter_complex",
    `${shown.map((_, i) => `[${i}]${cell},setsar=1[c${i}]`).join(";")};${shown.map((_, i) => `[c${i}]`).join("")}concat=n=${shown.length}:v=1,tile=${columns}x${rows}:padding=6:color=0x888888`,
    "-frames:v",
    "1",
    "-q:v",
    "3",
    file,
  ]);
  return {file, numbers: shown.map(s => s.n)};
}
