// Any program with a window, through each system's own tools: PowerShell on
// Windows, System Events and screencapture on macOS, xdotool and ImageMagick
// on Linux with X11. Only the chosen window is ever captured.
import {rmSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {Missing} from "../deps.js";
import {ffmpeg, probe, run} from "../tools.js";

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Longest side of the coordinates the agent works with. */
const LONG = 1200;

/** A program that is not there becomes a request to install it. */
const need = error => {
  throw error.code === "ENOENT" ? new Missing("window") : error;
};

// The three systems below have the same functions: find(name) gives the id that the others take,
// front, capture(id, file), click, move, text, key and scroll.
const linux = {
  async find(name) {
    if (!process.env.DISPLAY) {
      throw new Error(
        "There is no X11 display. On Wayland, record the window with the system's recorder and use add_file",
      );
    }
    const {stdout} = await run("xdotool", [
      "search",
      "--onlyvisible",
      "--name",
      name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    ]).catch(e => (e.code === 1 ? {stdout: ""} : need(e)));
    const id = stdout.trim().split("\n").at(-1);
    if (!id) throw new Error(`No window named "${name}" is open`);
    return id;
  },
  front: id =>
    run("xdotool", ["windowactivate", "--sync", id], {timeout: 3000}).catch(() =>
      run("xdotool", ["windowraise", id, "windowfocus", id]),
    ),
  capture: (id, file) => run("import", ["-window", id, `png:${file}`]).catch(e => need(e)),
  click: (id, x, y) =>
    run("xdotool", ["mousemove", "--sync", "--window", id, String(x), String(y), "click", "1"]),
  move: (id, x, y) => run("xdotool", ["mousemove", "--window", id, String(x), String(y)]),
  text: (id, value) => run("xdotool", ["type", "--delay", "12", "--", value]),
  key: (id, key) =>
    run("xdotool", [
      "key",
      "--",
      key
        .replace(/Control|Ctrl/gi, "ctrl")
        .replace("Enter", "Return")
        .replace("Backspace", "BackSpace")
        .replace(/Arrow(Up|Down|Left|Right)/, "$1"),
    ]),
  scroll: (id, down, times) =>
    run("xdotool", ["click", "--repeat", String(times), "--delay", "40", down ? "5" : "4"]),
};

/** macOS answers with codes when it has no permission: say where to give it. */
const blocked = e => {
  const said = (e.stderr ?? "").trim().split("\n").at(-1);
  throw /not allowed|assistive|\(1002\)|-25211|-1743/.test(said)
    ? new Error(
        `macOS blocked this. In System Settings, Privacy & Security, allow Accessibility and Screen Recording for the app that runs makevid, then restart it (${said})`,
      )
    : e;
};

/** Runs AppleScript. What comes from outside goes as an argument, never inside the script. */
const osa = (script, ...args) => run("osascript", ["-e", script, "--", ...args]).catch(blocked);

/** The real pointer, which System Events alone cannot move. */
const pointer = (body, ...args) =>
  run("osascript", [
    "-l",
    "JavaScript",
    "-e",
    `ObjC.import("CoreGraphics");
function mouse(type, x, y) { $.CGEventPost($.kCGHIDEventTap, $.CGEventCreateMouseEvent(null, type, $.CGPointMake(x, y), $.kCGMouseButtonLeft)); delay(0.05); }
function run(argv) { const [a, b] = argv.map(Number); ${body} }`,
    "--",
    ...args.map(String),
  ]).catch(blocked);

/** Key codes of macOS. */
const MAC_KEYS = {
  Enter: 36,
  Tab: 48,
  Space: 49,
  Backspace: 51,
  Escape: 53,
  Delete: 117,
  ArrowLeft: 123,
  ArrowRight: 124,
  ArrowDown: 125,
  ArrowUp: 126,
};
const mac = {
  async find(name) {
    const {stdout} = await osa(
      `on run argv
tell application "System Events" to repeat with p in (processes whose background only is false)
if name of p contains (item 1 of argv) and (count of windows of p) > 0 then return name of p
end repeat
return ""
end run`,
      name,
    );
    if (!stdout.trim()) throw new Error(`No program named "${name}" has a window open`);
    return stdout.trim();
  },
  front: name =>
    osa(
      `on run argv\ntell application "System Events" to set frontmost of process (item 1 of argv) to true\nend run`,
      name,
    ),
  async bounds(name) {
    const {stdout} = await osa(
      `on run argv\ntell application "System Events" to tell window 1 of process (item 1 of argv) to return (position & size)\nend run`,
      name,
    );
    return stdout.match(/-?\d+/g).map(Number);
  },
  async capture(name, file) {
    const [x, y, w, h] = await mac.bounds(name);
    await run("screencapture", ["-x", "-t", "png", "-R", `${x},${y},${w},${h}`, file]);
    return {points: [w, h]};
  },
  async click(name, x, y) {
    const [left, top] = await mac.bounds(name);
    return pointer(
      "mouse($.kCGEventMouseMoved, a, b); mouse($.kCGEventLeftMouseDown, a, b); mouse($.kCGEventLeftMouseUp, a, b);",
      left + x,
      top + y,
    );
  },
  async move(name, x, y) {
    const [left, top] = await mac.bounds(name);
    return pointer("mouse($.kCGEventMouseMoved, a, b);", left + x, top + y);
  },
  text: (name, value) =>
    osa(
      `on run argv\ntell application "System Events" to keystroke (item 1 of argv)\nend run`,
      value,
    ),
  key(name, key) {
    const parts = key.split("+");
    const last = parts.pop();
    const using = parts
      .map(
        p =>
          ({
            meta: "command",
            cmd: "command",
            command: "command",
            control: "control",
            ctrl: "control",
            alt: "option",
            option: "option",
            shift: "shift",
          })[p.toLowerCase()],
      )
      .filter(Boolean)
      .map(p => `${p} down`);
    const what = last in MAC_KEYS ? `key code ${MAC_KEYS[last]}` : `keystroke (item 1 of argv)`;
    return osa(
      `on run argv\ntell application "System Events" to ${what}${using.length ? ` using {${using.join(", ")}}` : ""}\nend run`,
      last,
    );
  },
  scroll: (name, down, times) =>
    pointer(
      "for (let i = 0; i < b; i++) { $.CGEventPost($.kCGHIDEventTap, $.CGEventCreateScrollWheelEvent2(null, $.kCGScrollEventUnitLine, 1, a, 0, 0)); delay(0.02); }",
      down ? -5 : 5,
      times,
    ),
};

const script = fileURLToPath(new URL("./window.ps1", import.meta.url));

/** Runs window.ps1, which has the same functions for Windows. */
const ps = async (...args) => {
  try {
    return (
      await run(
        "powershell.exe",
        [
          "-NoProfile",
          "-NonInteractive",
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          script,
          ...args.map(String),
        ],
        {timeout: 30000},
      )
    ).stdout.trim();
  } catch (e) {
    throw new Error((e.stderr || e.message).trim().split("\n")[0]);
  }
};
const windows = {
  find: name => ps("find", 0, name),
  front: id => ps("front", id),
  capture: (id, file) => ps("capture", id, file),
  click: (id, x, y) => ps("click", id, x, y),
  move: (id, x, y) => ps("move", id, x, y),
  text: (id, value) => ps("text", id, Buffer.from(value, "utf16le").toString("base64")),
  key: (id, key) => ps("key", id, key),
  scroll: (id, down, times) => ps("scroll", id, down ? "down" : "up", times),
};

/**
 * Finds a window by its name and brings it to the front.
 * @param {any} options {app}
 */
export async function openDesktop({app}) {
  if (!app) {
    throw new Error(
      "app is needed: part of the window's title (Windows, Linux) or the program's name (macOS)",
    );
  }
  const system = {linux, darwin: mac, win32: windows}[process.platform];
  if (!system) throw new Error(`Desktop windows are not supported on ${process.platform}`);
  const id = await system.find(app);
  await system.front(id);
  await wait(400);
  return new Desktop(system, id);
}

/** A window. There is no list of elements: the agent aims with x and y of the image. */
class Desktop {
  kind = "desktop";
  device = "window";
  constructor(system, id) {
    this.system = system;
    this.id = id;
  }

  async screen(file) {
    const raw = `${file}.png`;
    const {points} = (await this.system.capture(this.id, raw)) ?? {};
    const {width, height} = await probe(raw);
    const k = Math.min(1, LONG / Math.max(width, height));
    await ffmpeg([
      "-loglevel",
      "error",
      "-i",
      raw,
      "-frames:v",
      "1",
      "-q:v",
      "2",
      "-f",
      "mjpeg",
      file,
    ]);
    rmSync(raw, {force: true});
    this.width = Math.round(width * k);
    this.height = Math.round(height * k);
    // macOS clicks in points, half the pixels of a Retina display.
    this.k = this.width / (points?.[0] ?? width);
    return {width: this.width, height: this.height};
  }
  /** Programs do not say what is written on them. */
  async words() {
    return [];
  }
  async look() {
    return "Programs give no element list: use x and y read from the image.";
  }

  /**
   * Does one action. `manual` is one that the user did by hand.
   * @param {any} a
   * @param {any} hooks
   */
  async act(a, {recording, before, frame}) {
    if (!this.width) throw new Error("Look at the window first");
    const {system: s, id} = this;
    // From the image that the agent saw to the units of the system.
    const spot = [a.x, a.y].map(v => Math.round(v / this.k));
    const aimed = a.x !== undefined && a.y !== undefined;
    const aim = async kind => {
      if (!aimed) throw new Error(`${a.action} needs x and y`);
      if (a.x < 0 || a.y < 0 || a.x > this.width || a.y > this.height) {
        throw new Error("That point is outside the window");
      }
      await before({kind, click: [a.x, a.y]});
    };
    if (a.action !== "wait" && a.action !== "manual") await s.front(id);
    switch (a.action) {
      case "click":
        await aim("click");
        await s.click(id, ...spot);
        return void (await wait(350));
      case "hover":
        await aim("hover");
        await s.move(id, ...spot);
        return void (await wait(250));
      case "type": {
        if (aimed) {
          await aim("type");
          await s.click(id, ...spot);
          await wait(200);
        } else await before({kind: "press"});
        const chars = [...(a.value ?? "")];
        const step = recording ? Math.max(1, Math.ceil(chars.length / 12)) : chars.length || 1;
        for (let i = 0; i < chars.length; i += step) {
          await s.text(id, chars.slice(i, i + step).join(""));
          await wait(60);
          if (recording) await frame();
        }
        if (a.submit) await s.key(id, "Enter");
        return;
      }
      case "press":
        await before({kind: "press"});
        await s.key(id, a.value);
        return void (await wait(250));
      case "scroll":
        await before({kind: "scroll"});
        await s.move(
          id,
          ...(aimed ? spot : [this.width / 2 / this.k, this.height / 2 / this.k].map(Math.round)),
        );
        await s.scroll(
          id,
          !(a.value === "top" || Number(a.value) < 0),
          ["top", "bottom"].includes(a.value) ? 60 : 6,
        );
        return void (await wait(400));
      case "wait":
        return void (await wait(Math.min(15000, Number(a.value) || 1000)));
      case "manual":
        if (aimed) await aim("click");
        return;
      default:
        throw new Error(`${a.action} does not exist for desktop programs`);
    }
  }
  async close() {}
}
