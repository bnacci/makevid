// Android devices and emulators through adb; iOS simulators through simctl and,
// to tap and type, idb (https://fbidb.io).
import {mkdtemp, readFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawn} from "node:child_process";
import {writeFileSync} from "node:fs";
import {Missing} from "../deps.js";
import {adbPath, idbPath, run} from "../tools.js";

/** A pause, in milliseconds. */
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** A text as one word of the phone's shell. */
const quote = s => `'${String(s).replace(/'/g, `'\\''`)}'`;

/** Longest side of the coordinates the agent works with. */
const LONG = 1280; // longest side of the coordinates the agent works with

/**
 * Width and height, read from the header of a PNG.
 * @param {Buffer} b
 */
export const pngSize = b => ({width: b.readUInt32BE(16), height: b.readUInt32BE(20)});

/** Output as bytes; execFile would decode them as text. */
function bytes(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {stdio: ["ignore", "pipe", "pipe"], windowsHide: true});
    const out = [];
    let err = "";
    child.stdout.on("data", c => out.push(c));
    child.stderr.on("data", c => {
      err += c;
    });
    child.on("error", reject);
    child.on("close", code =>
      code
        ? reject(new Error(err.trim() || `${command} ended with ${code}`))
        : resolve(Buffer.concat(out)),
    );
  });
}

/** A clearer message when a program is not there. */
const missing = (error, message) => {
  throw error.code === "ENOENT" ? new Error(message) : error;
};

/** What both systems share. Each one adds picture(), tap, swipe, text, key, link and tree(). */
class Phone {
  device = "phone";
  elements = [];

  /** @this {any} */
  async screen(file) {
    const png = await this.picture();
    const {width, height} = pngSize(png);
    const k = Math.min(1, LONG / Math.max(width, height));
    this.k = k;
    writeFileSync(file, png); // ffmpeg and browsers go by the content, not the extension
    this.width = Math.round(width * k);
    this.height = Math.round(height * k);
    if (width > height) this.device = "window";
    return {width: this.width, height: this.height};
  }

  /**
   * The elements on the screen, each with a ref to act on it.
   * @this {any}
   */
  async look() {
    // The first answer after a phone or idb starts often fails: ask twice.
    this.elements = (
      await this.tree().catch(async () => {
        await wait(1500);
        return this.tree().catch(() => []);
      })
    ).map((e, i) => ({...e, ref: `e${i + 1}`}));
    if (!this.elements.length) return "No element list: use x and y read from the image.";
    return this.elements
      .slice(0, 150)
      .map(e => `- ${e.role} "${e.name}" [ref=${e.ref}] [box=${e.box.map(Math.round).join(",")}]`)
      .join("\n");
  }

  /**
   * The texts on the screen and where they are, without the ones of password fields.
   * @this {any}
   * @returns {Promise<{text: string, box: number[]}[]>}
   */
  async words() {
    await this.look();
    return this.elements
      .filter(
        e => !e.secret && !/edittext|textfield|securetext/i.test(e.role) && e.name.length <= 80,
      )
      .slice(0, 80)
      .map(e => ({text: e.name, box: e.box.map(Math.round)}));
  }

  /** Where to tap: at x and y, or in the middle of the element with that ref or text. */
  async find(a) {
    if (a.x !== undefined && a.y !== undefined) return {click: [a.x, a.y]};
    if (!a.ref && !a.text) throw new Error(`${a.action} needs ref, text or x and y`);
    if (a.text) await this.look();
    const want = a.text?.toLowerCase();
    const e = a.ref
      ? this.elements.find(o => o.ref === a.ref)
      : (this.elements.find(o => o.name.toLowerCase() === want) ??
        this.elements.find(o => o.name.toLowerCase().includes(want)));
    if (!e) {
      throw new Error(`${a.ref ?? `"${a.text}"`} is not on the screen; look again or use x and y`);
    }
    return {
      click: [e.box[0] + e.box[2] / 2, e.box[1] + e.box[3] / 2],
      box: e.box,
      secret: e.secret,
    };
  }

  /**
   * Does one action. `manual` is one that the user did by hand.
   * @this {any}
   * @param {any} a
   * @param {any} hooks `before` is told where it will happen, and `frame` keeps a state in the middle of it
   */
  async act(a, hooks) {
    const {recording, before, frame} = hooks;
    if (!this.width) throw new Error("Look at the screen first");
    const real = p => p.map(v => Math.round(v / this.k));
    switch (a.action) {
      case "click": {
        const t = await this.find(a);
        await before({kind: "click", ...t});
        await this.tap(...real(t.click));
        return void (await wait(350));
      }
      case "type": {
        if (a.ref || a.text || a.x !== undefined) {
          const t = await this.find(a);
          if (t.secret && recording) {
            throw new Error(
              "A password field is never recorded. Stop the recording, log in, then record",
            );
          }
          await before({kind: "type", ...t});
          await this.tap(...real(t.click));
          await wait(400);
        } else await before({kind: "press"});
        // Words, not letters: each call to the phone takes a moment.
        const parts = recording ? ((a.value ?? "").match(/.{1,3}/gsu) ?? []) : [a.value ?? ""];
        for (const part of parts) {
          await this.text(part);
          if (recording) await frame();
        }
        if (a.submit) await this.key("Enter");
        return;
      }
      case "press":
        await before({kind: "press"});
        await this.key(a.value);
        return void (await wait(300));
      case "back":
        await before({kind: "press"});
        await this.key("Back");
        return void (await wait(300));
      case "scroll": {
        const up = a.value === "top" || Number(a.value) < 0;
        const far = this.height * 0.45;
        const cx = a.x ?? this.width / 2;
        const cy = this.height / 2;
        await before({kind: "scroll"});
        const [from, to] = up ? [cy - far / 2, cy + far / 2] : [cy + far / 2, cy - far / 2];
        for (let i = 0; i < (["top", "bottom"].includes(a.value) ? 6 : 1); i++) {
          await this.swipe(...real([cx, from]), ...real([cx, to]));
        }
        return void (await wait(500));
      }
      case "goto":
        await before({kind: "wait"});
        await this.link(a.value);
        return void (await wait(1200));
      case "wait":
        return void (await wait(Math.min(15000, Number(a.value) || 1000)));
      case "manual":
        if (a.x !== undefined && a.y !== undefined) {
          await before({kind: "click", click: [a.x, a.y]});
        }
        return;
      default:
        throw new Error(`${a.action} does not exist for ${this.kind}`);
    }
  }
  async close() {}
}

/** Key codes of Android. */
const KEYS = {
  Enter: 66,
  Back: 4,
  Home: 3,
  Tab: 61,
  Backspace: 67,
  Delete: 112,
  Escape: 111,
  ArrowUp: 19,
  ArrowDown: 20,
  ArrowLeft: 21,
  ArrowRight: 22,
  Space: 62,
};

/** A device or emulator, through adb. */
export class Android extends Phone {
  kind = "android";
  constructor(serial, adb) {
    super();
    this.serial = serial;
    this.adbPath = adb;
  }
  args(list) {
    return [...(this.serial ? ["-s", this.serial] : []), ...list];
  }
  adb(...list) {
    return run(this.adbPath, this.args(list), {timeout: 30000});
  }
  shell(command) {
    return this.adb("shell", command);
  }
  picture() {
    return bytes(this.adbPath, this.args(["exec-out", "screencap", "-p"]));
  }
  tap(x, y) {
    return this.shell(`input tap ${x} ${y}`);
  }
  swipe(...p) {
    return this.shell(`input swipe ${p.join(" ")} 350`);
  }
  key(name) {
    const code = KEYS[name] ?? (/^\d+$/.test(name) ? name : null);
    if (code === null) {
      throw new Error(
        `Unknown key. Use one of ${Object.keys(KEYS).join(", ")} or an Android key code`,
      );
    }
    return this.shell(`input keyevent ${code}`);
  }
  text(value) {
    if (!/^[\x20-\x7E]*$/.test(value)) {
      throw new Error(
        "adb can only type plain ASCII letters: use a text without accents, or ask the user to type it and use action manual",
      );
    }
    // `input text` turns %s into a space.
    return this.shell(`input text ${quote(value.replace(/ /g, "%s"))}`);
  }
  link(url) {
    return this.shell(`am start -a android.intent.action.VIEW -d ${quote(url)}`);
  }
  async start(app) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(app)) return this.link(app);
    if (!/^[\w.]+$/.test(app)) {
      throw new Error("app must be a package name, such as com.example.app");
    }
    const {stdout, stderr} = await this.shell(
      `monkey -p ${app} -c android.intent.category.LAUNCHER 1 2>&1`,
    );
    if (/No activities found|aborted/i.test(stdout + stderr)) {
      throw new Error(`${app} is not installed or has no screen to open`);
    }
  }
  async tree() {
    const {stdout} = await this.adb("exec-out", "uiautomator", "dump", "/dev/tty");
    return parseAndroid(stdout, this.k);
  }
}

/** The entities of XML, as text. */
const decode = s =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/**
 * The elements in the XML of uiautomator that can be used or read.
 * @param {string} xml
 * @param {number} [k] From pixels to the agent's units
 */
export function parseAndroid(xml, k = 1) {
  const nodes = [...xml.matchAll(/<node\s([^>]*?)\/?>/g)].map(m =>
    Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(a => [a[1], decode(a[2])])),
  );
  return nodes
    .map(n => {
      const [x1, y1, x2, y2] = (n.bounds?.match(/-?\d+/g) ?? [0, 0, 0, 0]).map(v => v * k);
      return {
        role: (n.class ?? "view").split(".").at(-1),
        name: (n.text || n["content-desc"] || n["resource-id"]?.split("/").at(-1) || "").slice(
          0,
          120,
        ),
        box: [x1, y1, x2 - x1, y2 - y1],
        secret: n.password === "true",
        use: n.clickable === "true" || !!n.text || !!n["content-desc"],
      };
    })
    .filter(e => e.use && e.name && e.box[2] > 0 && e.box[3] > 0)
    .map(({use, ...e}) => e);
}

/**
 * Connects to the only device, or the one with that serial.
 * @param {any} options {app, serial}
 */
export async function openAndroid({app, serial}) {
  const phone = new Android(serial, await adbPath());
  const {stdout} = await run(phone.adbPath, ["devices"]);
  const list = stdout
    .split("\n")
    .slice(1)
    .map(l => l.trim().split(/\s+/))
    .filter(l => l[0]);
  const ready = list.filter(l => l[1] === "device");
  if (!ready.length) {
    throw new Error(
      list.length
        ? `The device is ${list[0][1]}: accept USB debugging on its screen`
        : "No Android device. Start an emulator, or connect a phone with USB debugging on",
    );
  }
  if (!serial && ready.length > 1) {
    throw new Error(
      `More than one device; choose one with serial: ${ready.map(l => l[0]).join(", ")}`,
    );
  }
  if (app) {
    await phone.start(app);
    await wait(2500);
  }
  return phone;
}

/** Key codes of a USB keyboard, which are the ones idb takes. */
const IOS_KEYS = {
  Enter: 40,
  Backspace: 42,
  Tab: 43,
  Space: 44,
  Escape: 41,
  ArrowRight: 79,
  ArrowLeft: 80,
  ArrowDown: 81,
  ArrowUp: 82,
};

/** A simulator, through simctl and idb. */
export class IOS extends Phone {
  kind = "ios";
  constructor(udid, idb) {
    super();
    this.udid = udid;
    this.idb = idb;
  }
  simctl(...args) {
    return run("xcrun", ["simctl", ...args], {timeout: 60000});
  }
  /**
   * Opens a program. The first one after a simulator starts can take minutes on a slow Mac, and
   * sometimes simctl never answers: then it is asked once more.
   * @param {string} app Bundle id
   * @param {number[]} [limits] Milliseconds of each attempt
   */
  async launch(app, limits = [150000, 240000]) {
    for (const timeout of limits) {
      try {
        return await run("xcrun", ["simctl", "launch", this.udid, app], {timeout});
      } catch (error) {
        // Only what ran out of time is worth repeating: a wrong name would fail again.
        if (!error.killed) throw error;
      }
    }
    throw new Error(`The simulator did not open ${app}. Restart the simulator and try again`);
  }
  /** Through a file: with "-", some versions of simctl write nothing to a pipe. */
  async picture() {
    const dir = await mkdtemp(join(tmpdir(), "makevid-ios-"));
    const file = join(dir, "screen.png");
    try {
      await this.simctl("io", this.udid, "screenshot", "--type=png", file);
      return await readFile(file);
    } finally {
      await rm(dir, {recursive: true, force: true});
    }
  }
  async ui(...args) {
    this.idb ??= await idbPath();
    if (!this.idb) {
      throw new Missing(
        "idb",
        'Tapping a simulator needs idb. Without it, ask the user to do the step and use action "manual"',
      );
    }
    return run(this.idb, ["ui", ...args, "--udid", this.udid], {timeout: 30000});
  }
  /** idb counts in points; pictures are in pixels. */
  points(p) {
    return p.map(v => String(Math.round(v / (this.density ?? 3))));
  }
  tap(x, y) {
    return this.ui("tap", ...this.points([x, y]));
  }
  swipe(...p) {
    return this.ui("swipe", ...this.points(p), "--duration", "0.35");
  }
  text(value) {
    return this.ui("text", value);
  }
  key(name) {
    if (name === "Home") return this.ui("button", "HOME");
    if (!(name in IOS_KEYS)) {
      throw new Error(
        `Unknown key. Use one of Home, ${Object.keys(IOS_KEYS).join(", ")}. iOS has no Back: tap the app's own`,
      );
    }
    return this.ui("key", String(IOS_KEYS[name]));
  }
  link(url) {
    return this.simctl("openurl", this.udid, url);
  }
  async tree() {
    if (!this.idb) return [];
    const {stdout} = await this.ui("describe-all");
    const all = JSON.parse(stdout);
    const width = Math.max(...all.map(e => e.frame?.width ?? 0));
    this.density = this.width / this.k / width;
    const s = this.density * this.k;
    return all
      .filter(e => e.AXLabel && e.frame?.width > 0 && e.type !== "Application")
      .map(e => ({
        role: e.type ?? "Element",
        name: String(e.AXLabel).slice(0, 120),
        box: [e.frame.x * s, e.frame.y * s, e.frame.width * s, e.frame.height * s],
        secret: /secure/i.test(e.type ?? ""),
      }));
  }
}

/**
 * Connects to the simulator that is running, or the one with that name or udid.
 * @param {any} options {app, serial}
 */
export async function openIOS({app, serial}) {
  if (process.platform !== "darwin") {
    throw new Error(
      "iOS simulators only exist on macOS. For a physical iPhone, record its screen and add the video with add_file",
    );
  }
  const {stdout} = await run("xcrun", ["simctl", "list", "devices", "booted", "-j"]).catch(e =>
    missing(e, "Xcode was not found"),
  );
  const booted = Object.values(JSON.parse(stdout).devices)
    .flat()
    .filter(d => d.state === "Booted");
  const one = serial ? booted.find(d => d.udid === serial || d.name === serial) : booted[0];
  if (!one) {
    throw new Error(
      serial
        ? `${serial} is not running`
        : "No simulator is running. Open one in Xcode or with `xcrun simctl boot`",
    );
  }
  const phone = new IOS(one.udid, await idbPath());
  if (app) {
    await (/^[a-z][a-z0-9+.-]*:/i.test(app) ? phone.link(app) : phone.launch(app));
    await wait(2500);
  }
  return phone;
}
