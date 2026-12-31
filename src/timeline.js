// From video.json and the recordings to a timeline in seconds: when each scene starts, which
// image is on screen, where the camera and the pointer are and what makes a sound. The page only
// draws it and the music only plays it. No browser and no files here, so it is fast to test.

import {align, fromSubtitles, group, words} from "./captions.js";
import {GRAPHICS, hex, STYLES} from "./spec.js";
import {TEMPLATES} from "./templates.js";

/**
 * Where things go in each format, in pixels. The stage stacks a title and what goes under it, and
 * puts both together in the middle, or where `position` says.
 *
 * - left, right, top: free margins. end: where the content stops.
 * - title, text: font sizes.
 * - window: [width, height] of a screen. phone: the width of a phone, at most.
 * - beside: the same in a wide video, with the title at one side: its width and the window.
 * - mid: how far the scenes without a device shrink.
 * - caption: [left, top, width, height].
 */
const LAYOUTS = {
  vertical: {
    width: 1080,
    height: 1920,
    left: 70,
    right: 70,
    top: 110,
    end: 1810,
    title: 190,
    text: 48,
    window: [1010, 1130],
    phone: 780,
    mid: 1,
    caption: [70, 1640, 940, 170],
  },
  square: {
    width: 1080,
    height: 1080,
    left: 60,
    right: 60,
    top: 60,
    end: 1020,
    title: 120,
    text: 38,
    window: [960, 730],
    phone: 520,
    mid: 0.66,
    caption: [60, 900, 960, 120],
  },
  horizontal: {
    width: 1920,
    height: 1080,
    left: 100,
    right: 100,
    top: 70,
    end: 1010,
    title: 130,
    text: 42,
    window: [1180, 700],
    phone: 460,
    beside: {head: 620, window: [1060, 860]},
    mid: 0.72,
    caption: [360, 900, 1200, 120],
  },
};
// What the apps draw over a vertical video: their buttons on the right, the caption below.
const REELS = {
  ...LAYOUTS.vertical,
  left: 65,
  right: 150,
  top: 275,
  end: 1500,
  title: 172,
  window: [865, 890],
  phone: 640,
  mid: 0.84,
  shift: -42,
  caption: [65, 1360, 865, 150],
};

/** Default labels of a `compare` scene, by language. */
const LABELS = {
  pt: ["Antes", "Depois"],
  es: ["Antes", "Después"],
  fr: ["Avant", "Après"],
  de: ["Vorher", "Nachher"],
  it: ["Prima", "Dopo"],
};

/** Seconds of silence before a voice. */
export const LEAD = 0.2;

/** Seconds of silence after a voice. */
export const TAIL = 0.35; // silence around a voice

/** Characters a second that are still read at ease. */
const READ = 16;

/** Seconds after which a graphic is pressed. engine/graphics.js draws it then. */
const PRESSED = {
  like: 0.45,
  subscribe: 1,
  follow: 1.1,
  profile: 1.3,
  button: 1,
  toggle: 0.95,
  install: 1,
};

/** Border and padding around the picture of a window, in pixels. */
const FRAME = 16; // border and padding around the picture

/** `x` between `a` and `b`. When they are crossed, `a` wins. */
const clamp = (x, a, b) => Math.min(Math.max(x, a), Math.max(a, b));

/** To the millisecond, so that the numbers people read are short. */
const round = x => Math.round(x * 1000) / 1000;

/**
 * Relative luminance of a #rrggbb colour, from 0 to 1, as WCAG defines it.
 * @param {string} hex
 * @returns {number}
 */
export const luminance = hex =>
  [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);

/**
 * Contrast ratio between two #rrggbb colours, from 1 to 21, as WCAG defines it.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** What is `k` of the way, from 0 to 1, between two #rrggbb colours. */
const blend = (a, b, k) =>
  `#${[1, 3, 5]
    .map(i => [a, b].map(c => parseInt(c.slice(i, i + 2), 16)))
    .map(([x, y]) =>
      Math.round(x + (y - x) * k)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/**
 * Splits a recording into what it shows at first and one group per action, with the images that
 * the action produced. `n` is the number of the image in the recording.
 * @param {any[]} steps
 * @returns {{first: any[], list: any[]}}
 */
function groups(steps) {
  const first = [];
  const list = [];
  let n = 0;
  for (const step of steps) {
    if (step.image) {
      (list.length ? list.at(-1).images : first).push({n: n++, changed: step.changed});
    } else list.push({...step, images: []});
  }
  // A state nobody clicked for (a wait) still needs its moment.
  return {
    first,
    list: [...first.slice(1).map(image => ({kind: "wait", images: [image]})), ...list],
  };
}

/** How much of the scene an action takes, compared with the others. */
const weight = group => (group.kind === "wait" ? 0.8 : group.images.length > 2 ? 1.6 : 1);

/**
 * Directs a recorded screen, as a camera operator would: spreads the actions over the scene, goes
 * to where each one happens and ends on what changed.
 * @param {any} recording
 * @param {number} length Seconds the scene lasts
 * @param {number} aspect Width divided by height of the frame that shows it
 * @param {{zoom?: boolean, focus?: number[]}} [options]
 * @returns {{shots: number[][], clicks: number[][], camera: number[][], idle: number[][]}} Keyframes whose first number is a second of the scene
 */
export function direct(recording, length, aspect, {zoom = true, focus} = {}) {
  const {width: W, height: H, steps} = recording;
  // The largest view with the proportions of the frame. A view is [x, y, width].
  const wide = Math.min(W, H * aspect);
  const crop = (cx, cy, w) => [
    clamp(cx - w / 2, 0, W - w),
    clamp(cy - w / aspect / 2, 0, H - w / aspect),
    w,
  ];
  // A view with a box in the middle and some air around it.
  const around = ([x, y, w, h], pad, least) =>
    zoom
      ? crop(x + w / 2, y + h / 2, clamp(Math.max(w, h * aspect) * pad, wide * least, wide))
      : crop(W / 2, 0, wide);
  const {list} = groups(steps);
  // Where an action happens. An old recording may only have the click.
  const box = g => g.box ?? (g.click ? [g.click[0] - 40, g.click[1] - 20, 80, 40] : null);

  // The actions share what is left between the first look and the result, by weight.
  const lead = 0.6;
  const hold = Math.max(0.8, length * 0.28);
  const span = Math.max(0.2, length - lead - hold);
  const total = list.reduce((sum, g) => sum + weight(g), 0) || 1;
  let done = 0;
  const times = list.map(g => {
    const at = lead + (span * (done + weight(g) / 2)) / total;
    done += weight(g);
    return at;
  });

  const shots = [[0, 0]];
  const clicks = [];
  const camera = [];
  // The camera starts wide, near the first action.
  const start = list.map(box).find(Boolean);
  let view = start
    ? crop(start[0] + start[2] / 2, start[1] + start[3] / 2, wide)
    : crop(W / 2, 0, wide);
  // Adds a camera keyframe, always after the last one.
  const key = (at, next = view) => {
    camera.push([Math.max(at, (camera.at(-1)?.[0] ?? 0) + (camera.length ? 0.01 : 0)), ...next]);
    view = next;
  };
  key(0);
  list.forEach((group, i) => {
    const at = times[i];
    const next = times[i + 1] ?? length - 0.4;
    const target = box(group);
    if (target && zoom) {
      // Do not move for something already well inside the picture.
      const [x, y, w] = view;
      const h = w / aspect;
      const m = 0.12;
      const inside =
        target[0] > x + w * m &&
        target[0] + target[2] < x + w * (1 - m) &&
        target[1] > y + h * m &&
        target[1] + target[3] < y + h * (1 - m);
      if (!inside || w > wide * 0.8) {
        const from = Math.max(camera.at(-1)[0] + 0.05, at - 0.6);
        key(from);
        key(Math.max(from + 0.2, at - 0.12), around(target, 2, 0.55));
      }
    }
    if (group.click) clicks.push([at, ...group.click]);
    // The screen answers a moment after the click, and what scrolls or loads takes its time.
    const late = group.click || group.kind === "press" ? 0.1 : 0;
    const spread =
      group.images.length > 1
        ? Math.min(group.kind === "scroll" ? 1.5 : 0.9, (next - at) * 0.65)
        : 0;
    group.images.forEach((image, k) =>
      shots.push([at + late + (spread * k) / Math.max(1, group.images.length - 1), image.n]),
    );
    key(Math.max(camera.at(-1)[0] + 0.05, at + late + spread + 0.05));
  });

  // The eye sees the result, then the camera goes to it and drifts in.
  // A blinking icon is not the result: tiny changes give way to the one before.
  const areas = steps
    .filter(s => s.changed)
    .slice(-3)
    .map(s => s.changed);
  const changed = areas.findLast(c => c[2] * c[3] > W * H * 0.015) ?? areas.at(-1);
  const end = focus ?? (list.length ? changed : null);
  const arrive = Math.min(length - 0.3, camera.at(-1)[0] + 0.55);
  if (end && arrive > camera.at(-1)[0]) key(arrive, around(end, 1.12, focus ? 0.2 : 0.45));
  const [x, y, w] = view;
  const h = w / aspect;
  const drift = zoom ? (list.length ? 0.96 : 0.86) : 1;
  if (length > camera.at(-1)[0] + 0.05) {
    key(length, [x + (w * (1 - drift)) / 2, y + (h * (1 - drift)) / 2, w * drift]);
  }

  // Where the pointer is between clicks: it comes from below and leaves without covering the
  // result.
  const rest = view;
  const last = clicks.at(-1);
  const point = (fx, fy) => [
    clamp(rest[0] + rest[2] * fx, 0, W),
    clamp(rest[1] + (rest[2] / aspect) * fy, 0, H),
  ];
  const idle = last
    ? [
        [0.05, clamp(last[1] + W * 0.25, 0, W), clamp(last[2] + H * 0.25, 0, H)],
        [Math.min(length - 0.1, last[0] + 0.8), ...point(0.86, 0.8)],
        [length, ...point(0.83, 0.83)],
      ]
    : [
        [0, W * 0.8, H * 0.8],
        [length, W * 0.6, H * 0.62],
      ];
  return {shots, clicks, camera, idle};
}

/**
 * Where some words are on the last screen of a recording.
 * @param {{text: string, box: number[]}[]} elements
 * @param {string} words
 * @returns {number[] | undefined}
 */
export function seek(elements, words) {
  const want = same(words);
  if (!want.trim()) return;
  // The whole text wins over a part of it, and among those the shortest.
  const list = elements.filter(e => same(e.text).includes(want));
  list.sort(
    (a, b) =>
      Number(same(b.text) === want) - Number(same(a.text) === want) ||
      a.text.length - b.text.length,
  );
  return list[0]?.box;
}

/** Every text inside a value, with its path: [["scenes[0].title", "Hi"], …]. */
export const texts = (value, path) =>
  typeof value === "string"
    ? [[path, value]]
    : value && typeof value === "object"
      ? Object.entries(value).flatMap(([k, v]) =>
          texts(v, Array.isArray(value) ? `${path}[${k}]` : `${path}.${k}`),
        )
      : [];

/** The second at which each character of a typed hook appears. */
const typedAt = (scene, chars) =>
  Array.from({length: chars}, (_, i) => scene.a + (scene.typing * (i + 1)) / chars);

/** What the templates ask to fill in, such as <Product>. */
const BLANKS = new Set(JSON.stringify(TEMPLATES).match(/<[^<>]+>/g));

/**
 * Whether a text still has a part to fill in: one of the templates, or some words between < and >,
 * in any language. A tag of HTML, such as <picture> or <img src="…">, is something to show.
 * @param {string} text
 */
const unfilled = text =>
  (text.match(/<[^<>]+>/g) ?? []).some(
    part => BLANKS.has(part) || (/\s/.test(part.slice(1, -1).trim()) && !/[=/]/.test(part)),
  );

/**
 * The timeline of a video. It is pure: the files were read before, and what is wrong with the
 * script comes back in `problems` instead of stopping it. Only what cannot be drawn throws.
 * @param {any} video A valid video.json
 * @param {Record<string, any>} [recordings] By name
 * @param {Record<string, any>} [clips] Width, height and seconds of each picture or video, by
 *   path
 * @param {Record<number, any>} [voices] What was heard in the voice of each scene, by index
 */
export function build(video, recordings = {}, clips = {}, voices = {}) {
  const reels = video.safe === "reels" && video.format === "vertical";
  const layout = reels ? REELS : LAYOUTS[video.format];
  const beat = 60 / (video.bpm ?? STYLES[video.music?.style]?.bpm ?? 120);
  const labels = LABELS[video.language?.slice(0, 2).toLowerCase()] ?? ["Before", "After"];
  // The highlight of a hook is the colour of the user, whichever they gave.
  const alarm = video.theme.alert ? "alert" : "accent";
  const theme = {
    accent: "#5B5BF6",
    dark: "#121216",
    light: "#F5F3EF",
    alert: "#C2123E",
    transition: "fade",
    motion: "rise",
    depth: 1,
    ...video.theme,
  };
  for (const key of ["accent", "dark", "light", "alert"]) theme[key] = hex(theme[key]);
  theme.backdrop ??= theme.snippets?.length ? "code" : "none";
  // Background and text colour of a scene. `name` is a theme colour or any other.
  const paint = (name, fallback, color) => {
    const bg = theme[name ?? fallback] ?? hex(name);
    if (color) return {bg, ink: hex(color)};
    // White on a strong colour reads better than the bare ratio says, but only down to 3:1.
    const ink =
      contrast(bg, theme.light) >= Math.min(4.5, contrast(bg, theme.dark))
        ? theme.light
        : theme.dark;
    return {bg, ink: contrast(bg, ink) < 3 ? (luminance(bg) > 0.18 ? "#000000" : "#FFFFFF") : ink};
  };
  /** A colour that can be read on `bg`: the same one, only lighter or darker if it has to be. */
  const legible = (colour, bg) => {
    const to = luminance(bg) > 0.18 ? "#000000" : "#ffffff";
    for (let k = 0; k < 1; k += 0.05) {
      const c = blend(colour, to, k);
      if (contrast(c, bg) >= 3) return c;
    }
    return to;
  };
  // Captions are the user's choice, never ours.
  const captioned = Boolean(video.captions) && video.captions !== "none";
  // problems have a fix and are worth one. notes only explain what makevid decided.
  const problems = [];
  const notes = [];
  const events = [];
  const scenes = [];
  /** `edits` is the change that solves it, ready for edit_video. */
  const warn = (code, path, message, more) =>
    problems.push({severity: "warning", code, path, message, ...more});
  // The next beat, so that what is suggested is what the scene will last.
  const enough = seconds => round(Math.min(60, Math.ceil(seconds / beat - 1e-6) * beat));
  const cycle = ["accent", "dark", "light"];
  let time = 0;
  let screens = 0;

  video.scenes.forEach((source, index) => {
    const at = `scenes[${index}]`;
    const where = `${at} (${source.type})`;
    const longer = seconds => ({edits: [{path: `${at}.seconds`, value: enough(seconds)}]});
    const s = {...source, index, a: time};
    if (s.type !== "words") {
      // Inside the margins of a Reel there is less room, and titles read better from the left.
      const start = reels && !["logo", "end"].includes(s.type) ? "left" : "center";
      s.position ??= video.position ?? start;
    }
    // 1. How long the scene is: what was asked, or what its content needs, on the beat.
    let natural = 3;
    let recording;
    let spoken;
    if (s.type === "hook") {
      natural =
        s.effect === "typed"
          ? Math.max(2.5, s.lines.join("").length * 0.08 + 1)
          : Math.max(2, 1 + s.lines.join("").length / READ);
      if (s.highlight >= s.lines.length) {
        warn(
          "no-such-line",
          `${at}.highlight`,
          `${where}: there is no line ${s.highlight} to highlight`,
          {
            suggestion: `Lines go from 0 to ${s.lines.length - 1}`,
            edits: [{path: `${at}.highlight`, value: s.lines.length - 1}],
          },
        );
      }
    } else if (s.type === "screen") {
      if ([s.recording, s.image, s.clip, s.sketch].filter(Boolean).length !== 1) {
        throw new Error(`${where}: give exactly one of recording, image, clip or sketch`);
      }
      if (s.recording) {
        recording = recordings[s.recording];
        if (!recording) {
          throw new Error(
            `${where}: there is no recording "${s.recording}". Recordings: ${Object.keys(recordings).join(", ") || "none yet"}`,
          );
        }
        if (!recording.steps.some(step => step.image)) {
          throw new Error(`${where}: the recording "${s.recording}" has no image`);
        }
        natural = clamp(2 + 0.75 * groups(recording.steps).list.length, 2.5, 6);
      } else if (s.sketch) {
        recording = s.device === "phone" ? {width: 390, height: 844} : {width: 1000, height: 900};
        recording.steps = [];
        natural = 3;
        warn("sketch", `${at}.sketch`, `${where}: "${s.sketch}" is still to be filmed`, {
          suggestion: "Record it, and put the recording in the place of sketch",
        });
      } else {
        const size = clips[s.image ?? s.clip] ?? {width: 1000, height: 900};
        recording = {...size, steps: s.image ? [{image: s.image}] : []};
        if (size.seconds) natural = clamp((size.seconds - (s.from ?? 0)) / (s.speed ?? 1), 1, 6);
      }
    } else if (s.type === "words") natural = beat * s.words.length;
    else if (s.type === "compare") {
      const kinds = [s.before, s.after].map(x =>
        x.image && !x.text ? "image" : x.text && !x.image ? "text" : "",
      );
      if (!kinds[0] || kinds[0] !== kinds[1]) {
        throw new Error(`${where}: before and after need an image each, or a text each`);
      }
      natural = 4;
    } else if (s.type === "list") {
      natural = 1.6 + s.items.reduce((n, x) => n + Math.max(0.6, x.length / READ), 0);
    } else if (s.type === "quote") natural = 1.4 + s.quote.length / READ;
    else if (s.type === "end") natural = s.button ? 4.5 : 3.5;
    else if (s.type === "text") natural = 2 + (s.text ? 1 : 0);
    else if (s.type === "graphic") natural = 3.5;
    else if (s.type === "photos")
      natural =
        s.layout === "cut" ? s.images.length * Math.max(beat * 2, 0.8) : 3 + s.images.length * 0.35;
    else if (s.type === "video") {
      const size = clips[s.clip] ?? {width: 1920, height: 1080};
      const rest = ((size.seconds ?? 4) - (s.from ?? 0)) / (s.speed ?? 1);
      natural = clamp(rest, 1, 6);
      s.source = {width: size.width, height: size.height, images: [], moves: []};
      if (s.seconds > rest + 0.3) {
        warn(
          "clip-ends",
          `${at}.seconds`,
          `${where}: the clip has ${round(Math.max(0, rest))} s from there, and then it stays still`,
          {
            suggestion: `Give it ${round(Math.max(1, Math.floor(rest / beat) * beat))} s, or a lower speed`,
            edits: [
              {path: `${at}.seconds`, value: round(Math.max(1, Math.floor(rest / beat) * beat))},
            ],
          },
        );
      }
    }
    // 2. The voice: when it sounds, and when each word is said.
    const heard = voices[index];
    const first = heard?.segments[0][0];
    const needed = heard && LEAD + heard.segments.at(-1)[1] - first + TAIL;
    s.length = Math.max(1, Math.round((s.seconds ?? natural) / beat)) * beat;
    // Never shorter than the voice, unless somebody asked for it.
    if (heard && s.seconds === undefined && s.length < needed) {
      s.length = Math.ceil(needed / beat - 1e-6) * beat;
    }
    if (heard) {
      const seconds = Math.min(needed - LEAD - TAIL, s.length - LEAD);
      if (s.length < needed - TAIL) {
        warn(
          "voice-cut",
          `${at}.seconds`,
          `${where}: the voice needs ${round(needed)} s and the scene has ${round(s.length)} s, so its end is cut`,
          {suggestion: `Give it ${enough(needed)} s, or leave seconds out`, ...longer(needed)},
        );
      }
      const {text} = s.voice;
      const told = heard.cues
        ? fromSubtitles(heard.cues, video.language)
        : text
          ? align(words(text, video.language), heard.segments)
          : [];
      s.voice = {file: s.voice.file, at: time + LEAD, skip: first, seconds, level: heard.level};
      if (!told.length && captioned) {
        warn(
          "no-captions",
          `${at}.voice.text`,
          `${where}: the voice has no text, so there is nothing to put in the captions`,
          {
            suggestion:
              "Write in voice.text exactly what it says, or give an .srt in voice.captions",
          },
        );
      }
      // Speech runs at 10 to 20 characters a second. Far from that, text and file do not match.
      const pace =
        text && !heard.cues && text.length / heard.segments.reduce((n, [a, b]) => n + b - a, 0);
      if (pace > 32 || (pace && pace < 5)) {
        warn(
          "voice-text",
          `${at}.voice.text`,
          `${where}: the text has ${text.length} characters for ${round(needed - LEAD - TAIL)} s of voice, so it does not seem to be what the file says`,
          {suggestion: "Check that it is the whole text and the right file"},
        );
      }
      const shift = LEAD - first;
      // From the time of the file to the time of the scene.
      const move = x => ({
        ...x,
        from: round(Math.max(0, x.from + shift)),
        to: round(Math.min(s.length, x.to + shift)),
      });
      spoken = told.map(move);
      if (told.length) {
        // For a file beside the video. On screen, only if the user asked for them.
        s.subtitles = group(told, reels ? 22 : video.format === "horizontal" ? 40 : 24)
          .map(g => ({...move(g), words: g.words.map(move)}))
          .filter(g => g.from < s.length);
        if (captioned) s.captions = s.subtitles;
      }
    }
    if (s.seconds && Math.abs(s.seconds - s.length) > 0.01) {
      notes.push({
        code: "on-the-beat",
        path: `${at}.seconds`,
        message: `${where}: ${s.seconds} s became ${round(s.length)} s, to cut on the beat`,
      });
    }
    // 3. Colours. Screens take turns with the theme's, so that a cut is always seen.
    s.b = time + s.length;

    if (s.type === "hook") {
      Object.assign(s, paint(s.background, "dark", s.color));
      // On its own colour it would not be seen: then the text's, and the words say it.
      s.alarm =
        contrast(theme[alarm], s.bg) < 1.3 && alarm === "accent"
          ? s.ink
          : legible(theme[alarm], s.bg);
    } else if (s.type === "logo" || s.type === "end") {
      Object.assign(s, paint(s.background, "dark", s.color));
    } else if (s.type === "words") {
      s.colours = s.words.map((_, i) =>
        paint(s.backgrounds?.[i % s.backgrounds.length] ?? cycle[(i * 2) % 3], "accent"),
      );
    } else Object.assign(s, paint(s.background, cycle[screens++ % 3], s.color));
    if (s.color && contrast(s.bg, s.ink) < 3) {
      warn("low-contrast", `${at}.color`, `${where}: ${s.ink} on ${s.bg} is hard to read`, {
        suggestion: "Without color, a readable one is chosen",
        edits: [{path: `${at}.color`}],
      });
    }

    // 4. What each kind of scene needs: when its parts come in, and whether they can be read.
    if (s.type === "hook") s.effect ??= theme.motion;
    if (s.effect === "typed") {
      s.typing = Math.max(0.6, s.length - 0.9);
      s.keys = typedAt(s, s.lines.join("\n").length);
      s.keys.forEach(at => events.push({at, type: "key"}));
      const through = s.lines.slice(0, (s.highlight ?? -1) + 1).join("\n").length;
      if (through) events.push({at: s.keys[through - 1], type: "error"});
      if (s.keys.length / s.typing > 18) {
        warn(
          "too-fast",
          `${at}.lines`,
          `${where}: ${s.keys.length} characters in ${round(s.typing)} s is hard to follow`,
          {
            suggestion: `Give it ${enough(s.keys.length / 18 + 0.9)} s, or cut it to ${Math.floor(s.typing * 18)} characters`,
            ...longer(s.keys.length / 18 + 0.9),
          },
        );
      }
    }
    // A voice says it by itself: reading fast is only a problem in silence.
    const unread = (letters, room, path, what, extra) => {
      if (letters / room > READ * 1.4) {
        warn(
          "too-fast",
          path,
          `${where}: ${letters} characters in ${round(room)} s is hard to read`,
          {
            suggestion: `Give it ${enough(letters / READ + extra)} s, or shorten ${what}`,
            ...longer(letters / READ + extra),
          },
        );
      }
    };
    if (s.type === "compare") {
      for (const [i, key] of ["before", "after"].entries()) {
        s[key] = {
          ...s[key],
          label: s[key].label ?? labels[i],
          ...(clips[s[key].image] && {
            width: clips[s[key].image].width,
            height: clips[s[key].image].height,
          }),
        };
      }
      const start = s.length * 0.36;
      s.sweep = [start, start + Math.min(1.1, s.length * 0.3)];
      events.push({at: s.a + start, type: "turn"});
      if (
        s.before.width &&
        Math.abs(Math.log(s.before.width / s.before.height / (s.after.width / s.after.height))) >
          0.06
      ) {
        warn(
          "different-shapes",
          `${at}.before.image`,
          `${where}: the two pictures do not have the same proportions, so they will not match`,
          {suggestion: "Take both with the same window or crop them alike"},
        );
      }
      if (s.length < 2.5) {
        warn(
          "too-short",
          `${at}.seconds`,
          `${where}: under 2.5 s there is no time to see both sides`,
          {suggestion: `Give it ${enough(4)} s`, ...longer(4)},
        );
      }
    }
    if (s.type === "hook" && s.effect !== "typed") {
      const half = beat / 2;
      const step = Math.min(beat, Math.max(0.12, (s.length - 1) / s.lines.length));
      s.enters = s.lines.map((_, i) =>
        round(0.05 + i * (step >= half ? Math.floor(step / half + 1e-6) * half : step)),
      );
      if (!heard) unread(s.lines.join("").length, s.length - 0.4, `${at}.lines`, "the lines", 0.6);
    }
    // 5. The choices of the theme, where the scene has none.
    s.backdrop ??= theme.backdrop;
    s.leave ??= theme.transition;
    s.motion ??= theme.motion;
    if (s.emphasis) {
      const said = [s.title, s.name, ...(s.lines ?? [])].filter(Boolean).join("\n");
      s.emphasis = {style: "marker", ...s.emphasis};
      if (!same(said).includes(same(s.emphasis.text))) {
        warn(
          "no-such-text",
          `${at}.emphasis.text`,
          `${where}: "${s.emphasis.text}" is not in its title or lines, so nothing is marked`,
          {suggestion: "Copy the words from there", edits: [{path: `${at}.emphasis`}]},
        );
      }
    }
    // Motion graphics: when each one is there, and whether it has what it shows.
    if (s.graphics) {
      s.graphics = s.graphics.map((g, i) => {
        const lacks = GRAPHICS[g.kind].filter(k => g[k] === undefined);
        if (lacks.length) {
          throw new Error(`${where}: graphics[${i}] (${g.kind}) needs ${lacks.join(" and ")}`);
        }
        const from = g.at ?? 0.3;
        // A countdown lasts what it counts.
        const own = g.kind === "countdown" ? Math.round(g.value ?? 3) * beat : s.length;
        const long = Math.min(g.for ?? own, s.length - from);
        if (long < 1) {
          const value = Math.max(0, round(s.length - 2));
          warn(
            "late-graphic",
            `${at}.graphics[${i}].at`,
            `${where}: graphics[${i}] (${g.kind}) has ${round(Math.max(0, long))} s, and it is not seen`,
            value + 1 < s.length && value < from
              ? {
                  suggestion: `Start it at ${value} s`,
                  edits: [{path: `${at}.graphics[${i}].at`, value}],
                }
              : {suggestion: "Give the scene more seconds", ...longer(from + 2)},
          );
        }
        if (from < s.length) {
          const press = PRESSED[g.kind];
          events.push({at: s.a + from, type: "item"});
          if (press && long > press) events.push({at: s.a + from + press, type: "tap"});
        }
        // The rest of its time goes on after the cut, for the transitions.
        const stays = from + long >= s.length - 0.01;
        return {...g, at: from, until: stays ? null : round(from + long)};
      });
    }
    // 6. The sounds that the script asks for, on the clock of the video.
    for (const [i, x] of (s.sounds ?? []).entries()) {
      if (Boolean(x.sound) === Boolean(x.file)) {
        throw new Error(`${where}: sounds[${i}] needs sound or file, and only one`);
      }
      if (x.at >= s.length) {
        warn(
          "late-sound",
          `${at}.sounds[${i}].at`,
          `${where}: sounds[${i}] is at ${x.at} s, after the scene ends`,
          {suggestion: `The scene has ${round(s.length)} s`, edits: [{path: `${at}.sounds[${i}]`}]},
        );
      } else {
        events.push({
          at: s.a + x.at,
          type: "sound",
          name: x.sound,
          file: x.file,
          volume: x.volume ?? 0.6,
        });
      }
    }
    if (s.type === "list") {
      const from = Math.min(beat, 0.7);
      const room = s.length - from - Math.min(1, s.length * 0.25);
      const half = beat / 2;
      const step = Math.max(0.2, Math.min(1.6, room / (s.items.length - 1)));
      // On half a beat, when they fit so.
      const paced = step >= half ? Math.floor(step / half + 1e-6) * half : step;
      s.enters = s.items.map((_, i) => round(from + i * paced));
      if (spoken) {
        // When the voice names every item, each one enters with its word.
        const plain = x =>
          x
            .toLowerCase()
            .normalize("NFD")
            .replace(/[^\p{L}\p{N}]/gu, "");
        const times = [];
        let k = 0;
        for (const item of s.items) {
          const first = plain(item.split(" ")[0]);
          const i = spoken.findIndex((w, i) => i >= k && plain(w.text) === first);
          if (i < 0) break;
          times.push(round(Math.max(0, spoken[i].from - 0.1)));
          k = i + 1;
        }
        if (times.length === s.items.length && times.at(-1) < s.length - 0.4) s.enters = times;
      }
      s.enters.forEach(at => events.push({at: s.a + at, type: "item"}));
      if (!heard) {
        unread(
          s.items.join("").length + (s.title?.length ?? 0),
          s.length - 0.4,
          `${at}.items`,
          "the items",
          1,
        );
      }
    }
    if (s.type === "quote" && !heard) {
      unread(
        s.quote.length,
        s.length - 0.4,
        `${at}.quote`,
        "the quote to its strongest sentence, without changing the words",
        0.8,
      );
    }
    if (s.type === "end" && s.button && s.length < 3) {
      warn(
        "too-short",
        `${at}.seconds`,
        `${where}: under 3 s there is no time to read "${s.button}"`,
        {suggestion: `Give it ${enough(4)} s`, ...longer(4)},
      );
    }
    if (s.type === "screen") {
      s.device ??=
        recording.device ?? (recording.height > recording.width * 1.4 ? "phone" : "window");
      s.source = {
        width: recording.width,
        height: recording.height,
        images: recording.steps.filter(step => step.image).map(step => step.image),
        moves: recording.steps
          .filter(step => step.image)
          .map(step => (step.scroll ? {by: step.scroll, pinned: step.pinned ?? 0} : null)),
      };
      // 7. The recorded screen: the direction is automatic, and the script can replace any part.
      const phone = s.device === "phone";
      // In a wide video, a phone or a title at one side stands beside the other.
      const beside = layout.beside && (phone || ["left", "right"].includes(s.position));
      s.window = [...(beside ? layout.beside.window : layout.window)];
      // The captions stay under the window, not over it. What the title takes is about this.
      const title = beside ? 0 : s.title || s.text ? layout.title + layout.text + 90 : 0;
      const free = (s.captions ? layout.caption[1] - 30 : layout.end) - layout.top;
      s.window[1] = Math.min(s.window[1], free - title);
      const [ww, wh] = s.window;
      const aspect = phone
        ? recording.width / recording.height
        : (ww - FRAME * 2) / (wh - FRAME * 2);
      if (typeof s.focus === "string") {
        const words = s.focus;
        const elements = recording.elements ?? [];
        s.focus = seek(elements, words);
        if (!s.focus) {
          const near = elements.slice(0, 12).map(e => `"${e.text}"`);
          warn(
            "no-such-element",
            `${at}.focus`,
            `${where}: "${words}" is not on the last screen of the recording, so the camera chooses`,
            {
              suggestion: near.length
                ? `There is ${near.join(", ")}`
                : "This recording did not keep its words: record it again, or give [x, y, width, height]",
              edits: [{path: `${at}.focus`}],
            },
          );
        }
      }
      const auto = direct(recording, s.length, aspect, {zoom: s.zoom ?? !phone, focus: s.focus});
      const images = s.source.images.length;
      for (const [, n] of s.shots ?? []) {
        if (!Number.isInteger(n) || n < 0 || n >= images) {
          throw new Error(`${where}: there is no image ${n}; the recording has 0 to ${images - 1}`);
        }
      }
      const sorted = list => [...list].sort((a, b) => a[0] - b[0]);
      s.shots = s.shots ? sorted(s.shots) : auto.shots;
      s.clicks = s.clicks ? sorted(s.clicks) : auto.clicks;
      s.camera = s.camera ? sorted(s.camera) : auto.camera;
      s.idle = auto.idle;
      s.clicks.forEach(([at]) => events.push({at: s.a + at, type: "tap"}));
      if (s.result) events.push({at: s.a + s.shots.at(-1)[0], type: s.result});
      const actions = s.clicks.length;
      if (actions > s.length * 1.5) {
        warn(
          "too-many-clicks",
          `${at}.seconds`,
          `${where}: ${actions} clicks in ${round(s.length)} s`,
          {
            suggestion: `Give it ${enough(actions / 1.5)} s, or record fewer steps`,
            ...longer(actions / 1.5),
          },
        );
      }
    }
    if (s.type === "screen" && s.title.length > 22) {
      warn(
        "long-title",
        `${at}.title`,
        `${where}: a title of one or two words reads faster than "${s.title}"`,
        {
          suggestion: `Cut it to 22 characters or fewer${s.text ? "" : ", and move the rest to text"}`,
        },
      );
    }
    if (index && video.music?.cuts) events.push({at: s.a, type: "cut", name: video.music.cuts});
    time = s.b;
    scenes.push(s);
  });
  // The last word never has the colour of the scene it cuts to.
  scenes.forEach((s, i) => {
    const after = scenes[i + 1]?.bg;
    if (s.type === "words" && !s.backgrounds && s.colours.at(-1).bg === after) {
      s.colours[s.colours.length - 1] = paint(
        cycle.find(c => theme[c] !== after && theme[c] !== s.colours.at(-2)?.bg),
        "accent",
      );
    }
  });
  if (video.safe && !reels) {
    notes.push({code: "not-vertical", path: "safe", message: "safe only changes vertical videos"});
  }
  // What the `screen` backdrop shows: a picture of this scene, or of the nearest one that has any.
  const seen = scenes.filter(s => s.source?.images.length || s.image);
  for (const s of scenes) {
    if (s.backdrop !== "screen" || !seen.length) continue;
    const near = seen.reduce((a, b) =>
      Math.abs(b.index - s.index) < Math.abs(a.index - s.index) ? b : a,
    );
    s.still = near.source?.images.at(-1) ?? near.image;
  }
  const reveals = scenes.filter(s => s.moment === "reveal");
  if (reveals.length > 1) {
    warn(
      "many-reveals",
      `scenes[${reveals[1].index}].moment`,
      `${reveals.length} scenes are the reveal, so none of them is`,
      {
        suggestion: "Keep it in the one that matters",
        edits: reveals.slice(1).map(s => ({path: `scenes[${s.index}].moment`})),
      },
    );
  }
  for (const s of scenes) {
    const lacks = {
      logo: !theme.logo && "theme.logo is not set",
      screen: !seen.length && "no scene has a recording or a picture",
      terminal: !theme.snippets?.length && "theme.snippets has no commands",
      chat: !theme.snippets?.length && "theme.snippets has no messages",
    }[s.backdrop];
    if (!lacks) continue;
    const own = video.scenes[s.index].backdrop;
    const path = own ? `scenes[${s.index}].backdrop` : "theme.backdrop";
    if (problems.some(p => p.path === path)) continue;
    warn("empty-backdrop", path, `${path}: ${lacks}, so "${s.backdrop}" has nothing to show`, {
      suggestion: "Set it, or choose another backdrop",
      edits: [{path, value: "none"}],
    });
  }
  const needsLogo = scenes.some(s => s.type === "logo");
  if (needsLogo && !theme.logo) {
    warn("no-logo", "theme.logo", "theme.logo is not set: the logo scene only shows text", {
      suggestion: "Put an SVG or a large PNG in the project's assets and name it there",
    });
  }
  if (time > 90) {
    warn(
      "too-long",
      "scenes",
      `${round(time)} s is long for a promo; 20 to 40 s keeps people watching`,
      {
        suggestion: `Remove about ${Math.ceil(time - 40)} s, starting with the scenes that prove the least`,
      },
    );
  }
  // What is left of a template: <Name of the product>.
  for (const [path, text] of texts(video.scenes, "scenes")) {
    const [, scene, graphic] = path.match(/^scenes\[(\d+)\]\.graphics\[(\d+)\]/) ?? [];
    // Code is shown as it is.
    if (graphic && video.scenes[scene].graphics[graphic].kind === "code") continue;
    if (unfilled(text)) {
      warn("placeholder", path, `${path}: "${text}" still has a part of the template to fill in`, {
        suggestion: "Write what is true of this product",
      });
    }
  }
  // Choices that nobody made: the defaults are neutral, not good.
  const open = [
    ["direction", video.direction],
    ["theme.backdrop", video.theme.backdrop],
    ["theme.motion", video.theme.motion],
    ["theme.transition", video.theme.transition],
    ["music.style", video.music?.style ?? video.music?.file],
  ]
    .filter(([, v]) => v === undefined)
    .map(([k]) => k);
  if (open.length) {
    notes.push({
      code: "undecided",
      path: open[0],
      message: `Nobody chose ${open.join(", ")}, so the video looks and sounds like any other. Choose them for this subject, with the user: guide, topics motion and sound`,
    });
  }
  events.sort((a, b) => a.at - b.at);
  return {
    seconds: round(time),
    fps: video.fps,
    beat,
    format: video.format,
    language: video.language,
    captions: video.captions,
    layout,
    theme,
    scenes,
    events,
    problems,
    notes,
  };
}

/** A text without case, punctuation or extra spaces, to look for one inside another. */
export const same = x =>
  ` ${x
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim()} `;

/** When a scene is at rest: everything is in, and the next one has not begun to come. */
export const settled = s =>
  Math.round((s.a + Math.max(s.length * 0.5, Math.min(s.length * 0.82, s.length - 0.45))) * 100) /
  100;

/**
 * Moments one after the other in a scene, to see it move: from its cut to the next one.
 * @param {any} timeline
 * @param {number | string} which Its number, or its id
 * @param {number} [count]
 * @returns {number[]}
 */
export function strip(timeline, which, count = 12) {
  const s = timeline.scenes.find(x => x.index === Number(which) || x.id === which);
  if (!s) {
    throw new Error(
      `There is no scene ${which}: they go from 0 to ${timeline.scenes.length - 1}, or by id`,
    );
  }
  return Array.from({length: count}, (_, i) => round(s.a + ((i + 0.5) * s.length) / count));
}

/**
 * The second whose frame stands for the video: what the script says, the reveal, or the first
 * scene with something to look at.
 * @param {any} timeline
 * @param {number} [chosen] `cover` of video.json
 * @returns {number}
 */
export function cover(timeline, chosen) {
  if (chosen !== undefined) return Math.min(chosen, timeline.seconds - 0.05);
  const {scenes} = timeline;
  const s =
    scenes.find(x => x.moment === "reveal" && x.type !== "words") ??
    scenes.find(x =>
      ["screen", "image", "video", "photos", "animation", "compare"].includes(x.type),
    ) ??
    scenes.find(x => x.type !== "words") ??
    scenes[0];
  return round(s.a + s.length * 0.75);
}

/**
 * Moments worth looking at: every scene once settled, and its result.
 * @param {any} timeline
 * @returns {number[]}
 */
export const moments = timeline =>
  timeline.scenes
    .flatMap(s =>
      s.type === "words"
        ? s.words.map((_, i) => s.a + ((i + 0.6) * s.length) / s.words.length)
        : s.type === "hook"
          ? [s.a + s.length * (s.effect === "typed" ? 0.72 : 0.85)]
          : ["animation", "graphic"].includes(s.type)
            ? [0.2, 0.55, 0.9].map(k => s.a + s.length * k)
            : s.type === "compare"
              ? [s.a + s.sweep[0] * 0.85, s.a + s.length * 0.92]
              : s.type === "list"
                ? [s.a + s.length * 0.92]
                : s.type === "screen" && s.clicks.length
                  ? [s.a + s.clicks[0][0] - 0.02, s.a + s.length * 0.9]
                  : [s.a + s.length * 0.75],
    )
    .map(round);
