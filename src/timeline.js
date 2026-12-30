// From video.json and the recordings to a timeline in seconds: when each scene
// starts, which image is on screen, where the camera and the pointer are and
// what makes a sound. The page only draws it and the music only plays it.

import {hex} from "./spec.js";

const LAYOUTS = {
  vertical: {width: 1080, height: 1920, head: [70, 255, 940], title: 190, text: 48, window: [35, 620, 1010, 1130], phone: [150, 620, 780], mid: 1},
  square: {width: 1080, height: 1080, head: [60, 60, 960], title: 120, text: 38, window: [60, 290, 960, 740], phone: [280, 290, 520], mid: 0.66},
  horizontal: {width: 1920, height: 1080, head: [100, 0, 620], title: 130, text: 42, window: [780, 110, 1060, 860], phone: [1090, 70, 460], mid: 0.72},
};
const FRAME = 16;  // border and padding around the picture
const clamp = (x, a, b) => Math.min(Math.max(x, a), Math.max(a, b));
const round = x => Math.round(x * 1000) / 1000;

export const luminance = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Splits a recording into its first state and one group per action. */
function groups(steps) {
  const first = [], list = [];
  let n = 0;
  for (const step of steps) {
    if (step.image) (list.length ? list.at(-1).images : first).push({n: n++, changed: step.changed});
    else list.push({...step, images: []});
  }
  // A state nobody clicked for (a wait) still needs its moment.
  return {first, list: [...first.slice(1).map(image => ({kind: "wait", images: [image]})), ...list]};
}

const weight = group => (group.kind === "wait" ? 0.8 : group.images.length > 2 ? 1.6 : 1);

/** Camera, images and clicks of a recorded screen that lasts `length` seconds. */
export function direct(recording, length, aspect, {zoom = true, focus} = {}) {
  const {width: W, height: H, steps} = recording;
  const wide = Math.min(W, H * aspect);
  const crop = (cx, cy, w) => [clamp(cx - w / 2, 0, W - w), clamp(cy - w / aspect / 2, 0, H - w / aspect), w];
  const around = ([x, y, w, h], pad, least) => zoom
    ? crop(x + w / 2, y + h / 2, clamp(Math.max(w, h * aspect) * pad, wide * least, wide)) : crop(W / 2, 0, wide);
  const {list} = groups(steps);
  const box = g => g.box ?? (g.click ? [g.click[0] - 40, g.click[1] - 20, 80, 40] : null);

  const lead = 0.6, hold = Math.max(0.8, length * 0.28), span = Math.max(0.2, length - lead - hold);
  const total = list.reduce((sum, g) => sum + weight(g), 0) || 1;
  let done = 0;
  const times = list.map(g => {
    const at = lead + span * (done + weight(g) / 2) / total;
    done += weight(g);
    return at;
  });

  const shots = [[0, 0]], clicks = [], camera = [];
  const start = list.map(box).find(Boolean);
  let view = start ? crop(start[0] + start[2] / 2, start[1] + start[3] / 2, wide) : crop(W / 2, 0, wide);
  const key = (at, next = view) => {
    camera.push([Math.max(at, (camera.at(-1)?.[0] ?? 0) + (camera.length ? 0.01 : 0)), ...next]);
    view = next;
  };
  key(0);
  list.forEach((group, i) => {
    const at = times[i], next = times[i + 1] ?? length - 0.4, target = box(group);
    if (target && zoom) {
      // Do not move for something already well inside the picture.
      const [x, y, w] = view, h = w / aspect, m = 0.12;
      const inside = target[0] > x + w * m && target[0] + target[2] < x + w * (1 - m) && target[1] > y + h * m && target[1] + target[3] < y + h * (1 - m);
      if (!inside || w > wide * 0.8) {
        const from = Math.max(camera.at(-1)[0] + 0.05, at - 0.6);
        key(from);
        key(Math.max(from + 0.2, at - 0.12), around(target, 2, 0.55));
      }
    }
    if (group.click) clicks.push([at, ...group.click]);
    const late = group.click || group.kind === "press" ? 0.1 : 0;
    const spread = group.images.length > 1 ? Math.min(group.kind === "scroll" ? 1.5 : 0.9, (next - at) * 0.65) : 0;
    group.images.forEach((image, k) => shots.push([at + late + spread * k / Math.max(1, group.images.length - 1), image.n]));
    key(Math.max(camera.at(-1)[0] + 0.05, at + late + spread + 0.05));
  });

  // The eye sees the result, then the camera goes to it and drifts in.
  // A blinking icon is not the result: tiny changes give way to the one before.
  const areas = steps.filter(s => s.changed).slice(-3).map(s => s.changed), changed = areas.findLast(c => c[2] * c[3] > W * H * 0.015) ?? areas.at(-1);
  const end = focus ?? (list.length ? changed : null);
  const arrive = Math.min(length - 0.3, camera.at(-1)[0] + 0.55);
  if (end && arrive > camera.at(-1)[0]) key(arrive, around(end, 1.12, focus ? 0.2 : 0.45));
  const [x, y, w] = view, h = w / aspect, drift = zoom ? (list.length ? 0.96 : 0.86) : 1;
  if (length > camera.at(-1)[0] + 0.05) key(length, [x + w * (1 - drift) / 2, y + h * (1 - drift) / 2, w * drift]);

  const rest = view;
  const last = clicks.at(-1);
  const point = (fx, fy) => [clamp(rest[0] + rest[2] * fx, 0, W), clamp(rest[1] + rest[2] / aspect * fy, 0, H)];
  const idle = last ? [[0.05, clamp(last[1] + W * 0.25, 0, W), clamp(last[2] + H * 0.25, 0, H)], [Math.min(length - 0.1, last[0] + 0.8), ...point(0.86, 0.8)], [length, ...point(0.83, 0.83)]]
    : [[0, W * 0.8, H * 0.8], [length, W * 0.6, H * 0.62]];
  return {shots, clicks, camera, idle};
}

const typedAt = (scene, chars) => Array.from({length: chars}, (_, i) => scene.a + scene.typing * (i + 1) / chars);

export function build(video, recordings = {}, clips = {}) {
  const layout = LAYOUTS[video.format], beat = 60 / video.bpm;
  const theme = {accent: "#5B5BF6", dark: "#121216", light: "#F5F3EF", alert: "#C2123E", transition: "square", ...video.theme};
  for (const key of ["accent", "dark", "light", "alert"]) theme[key] = hex(theme[key]);
  theme.backdrop ??= theme.snippets?.length ? "code" : "shapes";
  const paint = (name, fallback, color) => {
    const bg = theme[name ?? fallback] ?? hex(name);
    if (color) return {bg, ink: hex(color)};
    // White on a strong colour reads better than the bare ratio says, but only down to 3:1.
    const ink = contrast(bg, theme.light) >= Math.min(4.5, contrast(bg, theme.dark)) ? theme.light : theme.dark;
    return {bg, ink: contrast(bg, ink) < 3 ? (luminance(bg) > 0.18 ? "#000000" : "#FFFFFF") : ink};
  };
  const problems = [], notes = [], events = [], scenes = [];
  /** `edits` is the change that solves it, ready for edit_video. */
  const warn = (code, path, message, more) => problems.push({severity: "warning", code, path, message, ...more});
  // The next beat, so that what is suggested is what the scene will last.
  const enough = seconds => round(Math.min(60, Math.ceil(seconds / beat - 1e-6) * beat));
  const cycle = ["accent", "dark", "light"];
  let time = 0, screens = 0;
  const [, , ww, wh] = layout.window;

  video.scenes.forEach((source, index) => {
    const at = `scenes[${index}]`, where = `${at} (${source.type})`;
    const longer = seconds => ({edits: [{path: `${at}.seconds`, value: enough(seconds)}]});
    const s = {...source, index, a: time};
    let natural = 3, recording;
    if (s.type === "hook") {
      natural = Math.max(2.5, s.lines.join("").length * 0.08 + 1);
      if (s.highlight >= s.lines.length) warn("no-such-line", `${at}.highlight`, `${where}: there is no line ${s.highlight} to highlight`, {suggestion: `Lines go from 0 to ${s.lines.length - 1}`, edits: [{path: `${at}.highlight`, value: s.lines.length - 1}]});
    } else if (s.type === "screen") {
      if ([s.recording, s.image, s.clip].filter(Boolean).length !== 1) throw new Error(`${where}: give exactly one of recording, image or clip`);
      if (s.recording) {
        recording = recordings[s.recording];
        if (!recording) throw new Error(`${where}: there is no recording "${s.recording}". Recordings: ${Object.keys(recordings).join(", ") || "none yet"}`);
        if (!recording.steps.some(step => step.image)) throw new Error(`${where}: the recording "${s.recording}" has no image`);
        natural = clamp(2 + 0.75 * groups(recording.steps).list.length, 2.5, 6);
      } else {
        const size = clips[s.image ?? s.clip] ?? {width: 1000, height: 900};
        recording = {...size, steps: s.image ? [{image: s.image}] : []};
        if (size.seconds) natural = clamp((size.seconds - (s.from ?? 0)) / (s.speed ?? 1), 1, 6);
      }
    } else if (s.type === "words") natural = beat * s.words.length;
    else if (s.type === "end") natural = 5;
    else if (s.type === "text") natural = 2 + (s.text ? 1 : 0);
    s.length = Math.max(1, Math.round((s.seconds ?? natural) / beat)) * beat;
    if (s.seconds && Math.abs(s.seconds - s.length) > 0.01) notes.push({code: "on-the-beat", path: `${at}.seconds`, message: `${where}: ${s.seconds} s became ${round(s.length)} s, to cut on the beat`});
    s.b = time + s.length;

    if (s.type === "hook") Object.assign(s, paint(s.background, "dark", s.color));
    else if (s.type === "logo" || s.type === "end") Object.assign(s, paint(s.background, "dark", s.color));
    else if (s.type === "words") s.colours = s.words.map((_, i) => paint(s.backgrounds?.[i % s.backgrounds.length] ?? cycle[(i * 2) % 3], "accent"));
    else Object.assign(s, paint(s.background, cycle[screens++ % 3], s.color));
    if (s.color && contrast(s.bg, s.ink) < 3) warn("low-contrast", `${at}.color`, `${where}: ${s.ink} on ${s.bg} is hard to read`, {suggestion: "Without color, a readable one is chosen", edits: [{path: `${at}.color`}]});

    if (s.type === "hook") {
      s.typing = Math.max(0.6, s.length - 0.9);
      s.keys = typedAt(s, s.lines.join("\n").length);
      s.keys.forEach(at => events.push({at, type: "key"}));
      const through = s.lines.slice(0, (s.highlight ?? -1) + 1).join("\n").length;
      if (through) events.push({at: s.keys[through - 1], type: "error"});
      if (s.keys.length / s.typing > 18) warn("too-fast", `${at}.lines`, `${where}: ${s.keys.length} characters in ${round(s.typing)} s is hard to follow`, {suggestion: `Give it ${enough(s.keys.length / 18 + 0.9)} s, or cut it to ${Math.floor(s.typing * 18)} characters`, ...longer(s.keys.length / 18 + 0.9)});
    }
    if (s.type === "logo") events.push({at: s.a, type: "logo"});
    if (s.type === "end") {
      events.push({at: s.a, type: "end"});
      if (s.length < 3) warn("too-short", `${at}.seconds`, `${where}: under 3 s there is no time to read the address`, {suggestion: `Give it ${enough(4)} s`, ...longer(4)});
    }
    if (s.type === "words") s.words.forEach((_, i) => events.push({at: s.a + i * s.length / s.words.length, type: "word"}));
    if (s.type === "screen") {
      s.device ??= recording.device ?? (recording.height > recording.width * 1.4 ? "phone" : "window");
      s.source = {width: recording.width, height: recording.height, images: recording.steps.filter(step => step.image).map(step => step.image),
        moves: recording.steps.filter(step => step.image).map(step => (step.scroll ? {by: step.scroll, pinned: step.pinned ?? 0} : null))};
      const phone = s.device === "phone";
      const aspect = phone ? recording.width / recording.height : (ww - FRAME * 2) / (wh - FRAME * 2);
      const auto = direct(recording, s.length, aspect, {zoom: s.zoom ?? !phone, focus: s.focus});
      const images = s.source.images.length;
      for (const [, n] of s.shots ?? []) if (!Number.isInteger(n) || n < 0 || n >= images) throw new Error(`${where}: there is no image ${n}; the recording has 0 to ${images - 1}`);
      const sorted = list => [...list].sort((a, b) => a[0] - b[0]);
      s.shots = s.shots ? sorted(s.shots) : auto.shots;
      s.clicks = s.clicks ? sorted(s.clicks) : auto.clicks;
      s.camera = s.camera ? sorted(s.camera) : auto.camera;
      s.idle = auto.idle;
      s.clicks.forEach(([at]) => events.push({at: s.a + at, type: "tap"}));
      if (s.result) events.push({at: s.a + s.shots.at(-1)[0], type: s.result});
      const actions = s.clicks.length;
      if (actions > s.length * 1.5) warn("too-many-clicks", `${at}.seconds`, `${where}: ${actions} clicks in ${round(s.length)} s`, {suggestion: `Give it ${enough(actions / 1.5)} s, or record fewer steps`, ...longer(actions / 1.5)});
    }
    if (s.type === "screen" && s.title.length > 22) warn("long-title", `${at}.title`, `${where}: a title of one or two words reads faster than "${s.title}"`, {suggestion: `Cut it to 22 characters or fewer${s.text ? "" : ", and move the rest to text"}`});
    if (index && s.type !== "logo") events.push({at: s.a, type: "cut"});
    time = s.b;
    scenes.push(s);
  });
  // The last word never has the colour of the scene it cuts to.
  scenes.forEach((s, i) => {
    const after = scenes[i + 1]?.bg;
    if (s.type === "words" && !s.backgrounds && s.colours.at(-1).bg === after) s.colours[s.colours.length - 1] = paint(cycle.find(c => theme[c] !== after && theme[c] !== s.colours.at(-2)?.bg), "accent");
  });
  const needsLogo = scenes.some(s => s.type === "logo" || s.type === "end");
  if (needsLogo && !theme.logo) warn("no-logo", "theme.logo", "theme.logo is not set: the logo and end scenes only show text", {suggestion: "Put an SVG or a large PNG in the project's assets and name it there"});
  if (scenes.at(-1).type !== "end") warn("no-end", `scenes[${scenes.length}]`, "The video does not finish with an end scene, so nothing says where to go", {suggestion: "Add one with title, and the address in button"});
  if (time > 90) warn("too-long", "scenes", `${round(time)} s is long for a promo; 20 to 40 s keeps people watching`, {suggestion: `Remove about ${Math.ceil(time - 40)} s, starting with the scenes that prove the least`});
  events.sort((a, b) => a.at - b.at);
  return {seconds: round(time), fps: video.fps, beat, format: video.format, language: video.language, layout, theme, scenes, events, problems, notes};
}

/** Moments worth looking at: every scene once settled, and its result. */
export const moments = timeline => timeline.scenes.flatMap(s =>
  s.type === "words" ? s.words.map((_, i) => s.a + (i + 0.6) * s.length / s.words.length)
    : s.type === "hook" ? [s.a + s.length * 0.72]
    : s.type === "screen" && s.clicks.length ? [s.a + s.clicks[0][0] - 0.02, s.a + s.length * 0.9]
    : [s.a + s.length * 0.75]).map(round);
