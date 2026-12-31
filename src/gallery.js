// The motion graphics as they look, to choose by seeing them. The samples are plainly examples:
// nothing here is a number or a person of anybody.
import {existsSync, readFileSync} from "node:fs";
import {join} from "node:path";
import {sheet} from "./render.js";
import {FAMILIES, GRAPHICS, Video} from "./spec.js";

const DATA = [
  {label: "A", value: 24},
  {label: "B", value: 41},
  {label: "C", value: 68},
];

/** What each one shows in the gallery, besides what all of them have. */
const SAMPLES = {
  like: {value: 128, from: 90},
  follow: {title: "@example", text: "Example"},
  profile: {
    title: "@example",
    text: "Example",
    data: [
      {label: "followers", value: 128},
      {label: "posts", value: 24},
    ],
  },
  people: {value: 128, prefix: "+"},
  send: {text: "Share"},
  bell: {value: 3},
  comment: {title: "Example", text: "A comment looks like this"},
  poll: {title: "Which one?", data: DATA.slice(0, 2)},
  ask: {title: "Ask me", text: "How does it work?"},
  live: {value: 128},
  messages: {items: ["Is it ready?", "> It is!", "On my way"]},
  speech: {text: "Something to say"},
  notification: {title: "Example", text: "Something arrived"},
  search: {text: "something"},
  button: {text: "Try it"},
  link: {text: "acme.example"},
  swipe: {text: "More below"},
  install: {title: "Example", text: "An app"},
  price: {value: 49, from: 79, prefix: "$ "},
  coupon: {title: "Your code", text: "EXAMPLE", value: 10, suffix: "%"},
  cart: {value: 2},
  sticker: {text: "New"},
  counter: {value: 1280, title: "examples"},
  rating: {value: 4.5},
  progress: {value: 72, title: "done"},
  gauge: {value: 72, suffix: "%"},
  trend: {value: 24, prefix: "+", suffix: "%"},
  crowd: {value: 7, title: "7 of 10"},
  bars: {data: DATA},
  line: {data: DATA},
  pie: {data: DATA},
  ranking: {data: DATA},
  versus: {data: DATA.slice(1)},
  name: {title: "Example Name", text: "What they do"},
  callout: {text: "Here", to: [0.75, 0.75]},
  timeline: {items: ["Mon: First", "Wed: Second", "Fri: Third"]},
  steps: {items: ["First", "Second", "Third"], value: 3},
  checklist: {items: ["First thing", "Second thing", "Third thing"]},
  pin: {title: "Example Street", text: "Opens at eight"},
  date: {title: "24", text: "October"},
  timer: {value: 90},
  toggle: {text: "Turn it on"},
  loading: {title: "Working"},
  award: {title: "Example award", text: "2026"},
  icon: {icon: "bolt", title: "Fast"},
  player: {title: "Example song", text: "Example artist"},
  code: {items: ["$ acme deploy", "→ building", "✓ online"]},
  arrow: {text: "This one", to: [0.4, 0.45]},
  ring: {to: [0.5, 0.5]},
  spotlight: {to: [0.5, 0.5]},
  ticker: {text: "Something that goes by"},
};

/**
 * A sample of a graphic, with all it needs.
 * @param {string} kind
 * @returns {any}
 */
export const sample = kind => ({kind, at: 0.1, ...SAMPLES[kind]});

/**
 * One image with the graphics of a family, in the colours of the project if there is one.
 * @param {string} dir
 * @param {string} family
 * @returns {Promise<{file: string, kinds: string[]}>}
 */
export async function gallery(dir, family) {
  if (!Object.hasOwn(FAMILIES, family)) {
    throw new Error(`Families: ${Object.keys(FAMILIES).join(", ")}; not ${family}`);
  }
  const path = join(dir, "video.json");
  const now = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
  // The ones that need pictures of the user cannot have a sample.
  const kinds = FAMILIES[family].filter(k => !GRAPHICS[k].includes("images"));
  const video = Video.parse({
    format: "square",
    language: now.language,
    theme: {...now.theme, backdrop: "none", transition: "cut"},
    scenes: kinds.map((kind, i) => ({
      type: "graphic",
      seconds: 3,
      background: i % 2 ? "light" : "dark",
      graphics: [sample(kind)],
    })),
  });
  const {file, timeline} = await sheet(
    dir,
    t =>
      // A count that ended, or a heart that left, has nothing left to show.
      t.scenes.map(
        s => s.a + s.length * (["countdown", "heart"].includes(s.graphics[0].kind) ? 0.3 : 0.72),
      ),
    join(dir, "out", `gallery-${family}.jpg`),
    video,
    undefined,
    i => kinds[i],
  );
  return {file, kinds: timeline.scenes.map(s => s.graphics[0].kind)};
}
