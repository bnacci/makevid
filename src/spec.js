// video.json: what a video is made of. The same schema validates files and
// tool calls, and its descriptions are what the agent reads.
import {existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync} from "node:fs";
import {homedir} from "node:os";
import {isAbsolute, join, normalize, resolve} from "node:path";
import * as z from "zod/v4";
import {note} from "./history.js";

/** A moment of the scene and a value: [second, image number]. */
const pair = z.tuple([z.number().min(0), z.number()]);

// Fields that several scenes share. Each description is read by agents, so it says when to use
// the field and not only what it is.
const seconds = z
  .number()
  .min(0.5)
  .max(60)
  .optional()
  .describe("Length. Rounded to the beat; left out, it follows the content");

// The colours that are accepted: #rgb, #rrggbb, rgb() and hsl(). Nothing else reaches the page's
// CSS.
const NUMBER = String.raw`\s*[\d.]+(?:%|deg)?\s*`;
const FORMS = String.raw`#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})|(?:rgb|hsl)\(${NUMBER}[, ]${NUMBER}[, ]${NUMBER}\)`;
export const colour = z
  .string()
  .regex(
    new RegExp(`^(?:${FORMS})$`),
    "must be a colour such as #2F6BFF, #26f, rgb(47, 107, 255) or hsl(223, 100%, 59%)",
  );
const background = z
  .string()
  .regex(
    new RegExp(`^(?:accent|dark|light|alert|${FORMS})$`),
    "must be accent, dark, light, alert or a colour such as #2F6BFF",
  )
  .optional()
  .describe(
    "accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes",
  );
const color = colour
  .optional()
  .describe("Colour of the text, when the automatic one is not what the user wants");

/** A path inside the project. Absolute paths, `..` and URLs are refused. */
export const file = z
  .string()
  .min(1)
  .refine(
    p => !isAbsolute(p) && !normalize(p).startsWith("..") && !/^[a-z]+:/i.test(p),
    "must be a path inside the project, such as assets/logo.svg",
  );

/** One font file, or one per weight. */
const fonts = z.union([
  file,
  z
    .array(z.strictObject({file, weight: z.number().int().min(100).max(900)}))
    .min(1)
    .max(9),
]);

const voice = z
  .strictObject({
    file: file.describe(
      "An audio file: a recording of a person, or a synthetic voice the user has the right to use",
    ),
    text: z
      .string()
      .min(1)
      .max(600)
      .optional()
      .describe("Exactly what the file says. Captions, if the user asked for them, come from here"),
    captions: file.optional().describe("Or an .srt or .vtt of that file, for exact times"),
  })
  .optional()
  .describe(
    "Narration of the scene. The music goes down under it, and without seconds the scene lasts as long as the voice",
  );

/** One side of a `compare` scene: a picture or a text. */
const side = z.strictObject({
  image: file.optional(),
  text: z
    .string()
    .min(1)
    .max(60)
    .optional()
    .describe("Instead of a picture, such as: 3 hours by hand"),
  label: z
    .string()
    .max(20)
    .optional()
    .describe("Default: Before and After, in the language of the video"),
});

/** The only place an animation can be in: a file name, without folders or dots. */
const ANIMATION = String.raw`animations/[\w-]{1,60}\.js`;

/** What can move behind a scene. All but `none`, `code` and `shapes` are drawn by engine/backdrops.js. */
export const BACKDROPS = [
  "none",
  "glow",
  "grid",
  "dots",
  "waves",
  "particles",
  "rays",
  "rings",
  "streaks",
  "grain",
  "confetti",
  "shapes",
  "aurora",
  "paper",
  "pulse",
  "orb",
  "logo",
  "screen",
  "terminal",
  "chat",
  "code",
];
const backing = z
  .string()
  .regex(
    new RegExp(`^(?:${BACKDROPS.join("|")}|${ANIMATION})$`),
    `must be ${BACKDROPS.join(", ")} or an animation of the project, such as animations/rain.js`,
  )
  .optional();
const backdrop = backing.describe("What moves behind this scene, instead of theme.backdrop");

/** How a scene gives way to the next. Drawn by `between` in engine/stage.html. */
export const TRANSITIONS = [
  "cut",
  "fade",
  "blur",
  "slide",
  "push",
  "whip",
  "zoom",
  "wipe",
  "light",
  "morph",
  "melt",
  "square",
  "circle",
  "bars",
  "curtain",
  "turn",
];

/** How a title comes in. Drawn by `enter` in engine/stage.html. */
export const MOTIONS = [
  "rise",
  "fade",
  "slide",
  "stamp",
  "wave",
  "mask",
  "flip",
  "scramble",
  "track",
  "drop",
];
const motion = z
  .enum(MOTIONS)
  .optional()
  .describe("How the title of this scene comes in, instead of theme.motion");
const emphasis = z
  .strictObject({
    text: z
      .string()
      .min(1)
      .max(40)
      .describe("Words of the title or of the lines, exactly as they are there"),
    style: z
      .enum(["marker", "underline", "sketch", "circle", "color"])
      .optional()
      .describe("Default marker"),
  })
  .optional()
  .describe("Marks the words that matter, after they come in. One scene in three, at most");
const position = z
  .enum(["center", "top", "bottom", "left", "right"])
  .optional()
  .describe("Where the content of this scene goes, instead of the position of the video");
const leave = z
  .enum(TRANSITIONS)
  .optional()
  .describe("How this scene gives way to the next, instead of theme.transition");

/** The sound effects, made in src/sounds.js. */
export const SOUNDS = [
  "whoosh",
  "swish",
  "pop",
  "bubble",
  "click",
  "tick",
  "typing",
  "hit",
  "boom",
  "riser",
  "swell",
  "drop",
  "ding",
  "chime",
  "sparkle",
  "coin",
  "notify",
  "success",
  "error",
  "shutter",
  "page",
  "glitch",
  "heartbeat",
];
const sounds = z
  .array(
    z.strictObject({
      at: z.number().min(0).describe("Second in the scene"),
      sound: z.enum(SOUNDS).optional(),
      file: file.optional().describe("Or a sound of the project that the user may use"),
      volume: z.number().min(0).max(1).optional().describe("Default 0.6"),
    }),
  )
  .max(20)
  .optional()
  .describe("Sound effects where something happens. See the guide, topic sound");

/** The motion graphics, drawn by engine/graphics.js, with what each one cannot do without. */
export const GRAPHICS = {
  // Social
  like: [],
  heart: [],
  subscribe: [],
  follow: ["title"],
  profile: ["title"],
  people: ["value"],
  social: [],
  send: [],
  bell: [],
  reactions: [],
  comment: ["title", "text"],
  poll: ["title", "data"],
  ask: ["title"],
  live: [],
  // Messages
  messages: ["items"],
  speech: ["text"],
  notification: ["title"],
  search: ["text"],
  // Calls to action
  button: ["text"],
  link: ["text"],
  swipe: [],
  install: ["title"],
  price: ["value"],
  coupon: ["text"],
  cart: [],
  sticker: ["text"],
  // Numbers
  counter: ["value"],
  rating: ["value"],
  progress: ["value"],
  gauge: ["value"],
  trend: ["value"],
  crowd: ["value"],
  bars: ["data"],
  line: ["data"],
  pie: ["data"],
  ranking: ["data"],
  versus: ["data"],
  // Information
  name: ["title"],
  callout: ["text", "to"],
  timeline: ["items"],
  steps: ["items"],
  checklist: ["items"],
  pin: ["title"],
  date: ["title"],
  timer: ["value"],
  countdown: [],
  toggle: ["text"],
  loading: [],
  award: ["title"],
  icon: [],
  logos: ["images"],
  player: ["title"],
  code: ["items"],
  // Over the whole frame
  arrow: ["to"],
  ring: ["to"],
  spotlight: ["to"],
  rec: [],
  ticker: ["text"],
  timebar: [],
  confetti: [],
  fireworks: [],
  sparkle: [],
  snow: [],
  money: [],
};

/** The families of the graphics, for people to choose from: `makevid gallery`. */
export const FAMILIES = Object.fromEntries(
  [
    ["social", "like", "live"],
    ["messages", "messages", "search"],
    ["actions", "button", "sticker"],
    ["numbers", "counter", "versus"],
    ["information", "name", "code"],
    ["frame", "arrow", "money"],
  ].map(([family, from, to]) => {
    const all = Object.keys(GRAPHICS);
    return [family, all.slice(all.indexOf(from), all.indexOf(to) + 1)];
  }),
);

/** The icons that a graphic can have. Drawn in engine/. */
const ICONS = [
  "heart",
  "thumb",
  "star",
  "comment",
  "share",
  "save",
  "bell",
  "eye",
  "play",
  "cart",
  "check",
  "pin",
  "clock",
  "lock",
  "bolt",
  "gift",
  "phone",
  "mail",
  "calendar",
  "download",
  "globe",
  "fire",
  "trophy",
  "music",
  "plane",
  "shield",
];
const graphics = z
  .array(
    z.strictObject({
      kind: z.enum(Object.keys(GRAPHICS)),
      at: z.number().min(0).optional().describe("Second in the scene. Default 0.3"),
      for: z.number().min(0.5).optional().describe("Seconds. Default: until the scene ends"),
      title: z.string().min(1).max(40).optional(),
      text: z.string().min(1).max(120).optional(),
      done: z.string().max(30).optional().describe("What a button says once pressed"),
      value: z.number().optional().describe("A true number, or one that the user gave"),
      from: z.number().optional().describe("Where a number starts"),
      data: z
        .array(z.strictObject({label: z.string().max(16), value: z.number().min(0)}))
        .min(2)
        .max(6)
        .optional()
        .describe("bars, line, pie, ranking, versus, poll, profile"),
      icon: z.enum(ICONS).optional(),
      items: z
        .array(z.string().min(1).max(70))
        .min(1)
        .max(6)
        .optional()
        .describe("messages (> before ours), checklist, steps, code, timeline (2024: Opened)"),
      images: z.array(file).min(1).max(9).optional().describe("logos, people"),
      total: z.number().int().min(2).max(10).optional().describe("crowd: out of how many"),
      prefix: z.string().max(6).optional().describe("Before a number: R$ "),
      suffix: z.string().max(8).optional().describe("After it: % or k"),
      image: file.optional().describe("follow, comment, notification: the picture"),
      color: color.describe("Default: the accent"),
      position: z
        .enum(["center", "top", "bottom", "top-left", "top-right", "bottom-left", "bottom-right"])
        .optional(),
      size: z.number().min(0.4).max(2).optional().describe("Default 1"),
      to: z
        .tuple([z.number().min(0).max(1), z.number().min(0).max(1)])
        .optional()
        .describe(
          "callout, arrow, ring, spotlight: the point, from 0 to 1 of the width and height",
        ),
    }),
  )
  .min(1)
  .max(5)
  .optional()
  .describe(
    "Motion graphics over the scene, up to five. All of them are in the guide, topic graphics",
  );

/** The name of a scene, for edits: scenes[pricing].title. */
const id = z
  .string()
  .regex(/^[a-z][\w-]{0,30}$/i, "must be a name such as pricing: letters, digits, - and _")
  .optional()
  .describe(
    "A name of its own, such as pricing. Edits can then say scenes[pricing].title, wherever the scene is",
  );
const moment = z
  .enum(["quiet", "build", "reveal"])
  .optional()
  .describe(
    "What this scene is in the story, for the music to follow. reveal: the music opens up on its first frame, after holding its breath; for the product, the result or the answer, once in the video. build: it grows until the end of the scene. quiet: it steps back",
  );

/**
 * Every kind of scene, told apart by `type`. A field nobody knows is an error, so that a typo is
 * noticed.
 */
const scene = z.discriminatedUnion("type", [
  z
    .strictObject({
      type: z.literal("hook"),
      id,
      moment,
      graphics,
      effect: z
        .enum([...MOTIONS, "typed"])
        .optional()
        .describe(
          "How the lines come in. Default: theme.motion. typed is a cursor writing, with key sounds: only when writing is part of the subject",
        ),
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      emphasis,
      background,
      color,
      lines: z
        .array(z.string().min(1).max(40))
        .min(1)
        .max(5)
        .describe(
          "One short line each. The viewer's problem, question or a surprise; not the product's name",
        ),
      highlight: z
        .number()
        .int()
        .min(0)
        .optional()
        .describe("Line (from 0) in another colour: theme.alert if it is set, or the accent"),
    })
    .describe(
      "An opening made of words. One way to start, not the only one: a screen, a picture, a number, a quote or an animation can open too",
    ),
  z
    .strictObject({
      type: z.literal("logo"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      background,
      color,
      name: z.string().max(40).optional(),
      badge: z.string().max(20).optional().describe("Short tag under the name, such as a version"),
      text: z.string().max(80).optional(),
    })
    .describe("The logo lands, with the product's name"),
  z
    .strictObject({
      type: z.literal("screen"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      title: z.string().max(40).describe("One or two words"),
      text: z.string().max(90).optional().describe("One line that says what the screen shows"),
      recording: z
        .string()
        .optional()
        .describe(
          "Name of a recording made with `record`. Camera, pointer and timing are worked out from it",
        ),
      image: file.optional().describe("Or a single still"),
      clip: file
        .optional()
        .describe("Or a video file (a phone's or desktop's own screen recording)"),
      from: z.number().min(0).optional().describe("clip: second to start at"),
      speed: z.number().min(0.25).max(8).optional().describe("clip: playback speed"),
      sketch: z
        .string()
        .min(1)
        .max(90)
        .optional()
        .describe(
          "Or, before filming, what will be seen: a drawing with these words takes its place in previews and drafts. The final video refuses it",
        ),
      device: z.enum(["window", "phone"]).optional().describe("Frame. Default: from the recording"),
      result: z.enum(["success", "error"]).optional().describe("Sound when the last state appears"),
      focus: z
        .union([
          z.tuple([z.number(), z.number(), z.number(), z.number()]),
          z.string().min(1).max(80),
        ])
        .optional()
        .describe(
          'What the camera ends on: words that are on the screen of the recording, such as "Export", or [x, y, width, height] in its units',
        ),
      zoom: z
        .boolean()
        .optional()
        .describe(
          "false keeps the whole screen in view. Default: true for windows, false for phones",
        ),
      camera: z
        .array(z.tuple([z.number().min(0), z.number(), z.number(), z.number().positive()]))
        .optional()
        .describe(
          "Full control: [second in the scene, x, y, width] keyframes, in the recording's units",
        ),
      shots: z.array(pair).optional().describe("Full control: [second, image number] changes"),
      clicks: z
        .array(z.tuple([z.number().min(0), z.number(), z.number()]))
        .optional()
        .describe("Full control: [second, x, y]"),
    })
    .describe("The real interface in a 3D frame, with moving camera and pointer"),
  z
    .strictObject({
      type: z.literal("image"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      image: file,
      title: z.string().max(40).optional(),
      text: z.string().max(90).optional(),
    })
    .describe("A full-bleed picture with a slow zoom"),
  z
    .strictObject({
      type: z.literal("text"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      title: z.string().max(80),
      text: z.string().max(140).optional(),
    })
    .describe("A statement on a plain background"),
  z
    .strictObject({
      type: z.literal("words"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      leave,
      sounds,
      backgrounds: z
        .array(background.unwrap())
        .min(1)
        .max(8)
        .optional()
        .describe("Colours the words take turns with"),
      words: z.array(z.string().min(1).max(30)).min(1).max(8).describe("One per beat, full screen"),
    })
    .describe("Quick words, one hit each. Good right before the end"),
  z
    .strictObject({
      type: z.literal("animation"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      title: z.string().max(40).optional(),
      text: z.string().max(90).optional(),
      file: z
        .string()
        .regex(
          new RegExp(`^${ANIMATION}$`),
          "must be a file made with the animation tool, such as animations/map.js",
        ),
      data: z
        .record(z.string(), z.any())
        .optional()
        .describe("What the animation reads as s.data: words, numbers"),
      images: z.array(file).max(12).optional().describe("Pictures it reads as s.images"),
    })
    .describe("An animation that you wrote for this video. See the guide, topic motion"),
  z
    .strictObject({
      type: z.literal("video"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      color,
      clip: file.describe("A video of the user"),
      from: z.number().min(0).optional().describe("Second of the clip to start at"),
      speed: z.number().min(0.25).max(8).optional(),
      volume: z
        .number()
        .min(0)
        .max(1)
        .optional()
        .describe("Of its own sound; the music goes down under it. Default 0: silent"),
      title: z.string().max(40).optional(),
      text: z.string().max(90).optional(),
    })
    .describe("A video of the user over the whole frame"),
  z
    .strictObject({
      type: z.literal("photos"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      images: z.array(file).min(2).max(9),
      layout: z
        .enum(["cut", "grid", "stack"])
        .default("cut")
        .describe(
          "cut: one at a time over the whole frame, on the beat. grid: a mosaic. stack: printed photos on a table",
        ),
      title: z.string().max(40).optional(),
      text: z.string().max(90).optional(),
    })
    .describe("Several pictures of the user"),
  z
    .strictObject({
      type: z.literal("graphic"),
      id,
      moment,
      graphics: graphics.unwrap(),
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      title: z.string().max(40).optional(),
      text: z.string().max(90).optional(),
    })
    .describe(
      "Motion graphics alone, large and one under the other: a counter, a subscribe button",
    ),
  z
    .strictObject({
      type: z.literal("compare"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      title: z.string().max(40).optional(),
      text: z.string().max(90).optional(),
      before: side,
      after: side,
    })
    .describe(
      "Before and after. Two pictures of the same place: a line uncovers the second. Or two texts, one against the other. Both sides of the same kind",
    ),
  z
    .strictObject({
      type: z.literal("list"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      title: z.string().max(40).optional(),
      items: z
        .array(z.string().min(1).max(60))
        .min(2)
        .max(6)
        .describe("They come in one by one, on the beat. A few words each"),
      marker: z
        .enum(["check", "number", "cross", "dot"])
        .optional()
        .describe("Default check. number for steps, cross for what is left behind"),
    })
    .describe("Short points that enter one by one"),
  z
    .strictObject({
      type: z.literal("quote"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      background,
      color,
      quote: z
        .string()
        .min(1)
        .max(180)
        .describe(
          "The person's own words, without quotation marks. Only what a real person said and the user gave, or that is public on the product's site: never invented, never improved",
        ),
      author: z.string().min(1).max(40).describe("Who said it"),
      role: z.string().max(60).optional().describe("What they do, or where"),
      image: file.optional().describe("Their picture, if they agreed to it"),
    })
    .describe("Somebody's words about the product"),
  z
    .strictObject({
      type: z.literal("end"),
      id,
      moment,
      graphics,
      seconds,
      voice,
      backdrop,
      position,
      leave,
      sounds,
      motion,
      emphasis,
      background,
      color,
      title: z.string().max(40),
      text: z.string().max(90).optional(),
      button: z
        .string()
        .max(40)
        .optional()
        .describe(
          "Only if the user wants something here: an address, a handle, a phone, a price, a date",
        ),
      style: z
        .enum(["plain", "underline", "button"])
        .optional()
        .describe("How it is drawn. Default plain"),
      logo: z.boolean().optional().describe("false leaves the logo out"),
      layout: z
        .enum(["center", "fill", "corner"])
        .optional()
        .describe(
          "center (default): the logo, and the sentence under it. fill: the words as large as the frame, and the logo small. corner: like a page, with the logo above at the left and the words below",
        ),
    })
    .describe(
      "One way to finish: a sentence, with the logo and one more line if the user wants them. Any other scene can be the last one too",
    ),
]);

/**
 * Any accepted colour as #rrggbb, which is what contrast is measured on.
 * @param {string} value
 * @returns {string}
 */
export function hex(value) {
  if (value.startsWith("#")) {
    return (
      value.length === 4 ? `#${[...value.slice(1)].map(c => c + c).join("")}` : value
    ).toLowerCase();
  }
  const parts = value.match(/[\d.]+%?/g);
  const n = parts.map(parseFloat);
  let rgb = n.map((v, i) => (parts[i].endsWith("%") ? v * 2.55 : v));
  if (value.startsWith("hsl")) {
    const [h, s, l] = [n[0] % 360, Math.min(1, n[1] / 100), Math.min(1, n[2] / 100)];
    const a = s * Math.min(l, 1 - l);
    rgb = [0, 8, 4].map(k => {
      const m = (k + h / 30) % 12;
      return 255 * (l - a * Math.max(-1, Math.min(m - 3, 9 - m, 1)));
    });
  }
  return `#${rgb
    .map(v =>
      Math.round(Math.max(0, Math.min(255, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** The look of the whole video. */
export const Theme = z.strictObject({
  accent: colour.optional(),
  dark: colour.optional(),
  light: colour.optional(),
  alert: colour
    .optional()
    .describe(
      "For errors, and for the highlighted line of a hook. Without it, that line is accent",
    ),
  logo: file.optional().describe("SVG or large PNG, transparent"),
  font: fonts
    .optional()
    .describe(
      "Font of the titles and texts: a file, one per weight, or the name of a Google Fonts family, such as Montserrat, which is downloaded once",
    ),
  mono: fonts
    .optional()
    .describe("Font of the typed hook, the badge and the button, in the same forms"),
  pointer: file
    .optional()
    .describe("Image that guides the eye instead of the arrow, such as a mascot"),
  backdrop: backing.describe(
    "What moves behind the scenes. Default none. Choose for the subject, or write one. logo and screen are the product's own, blurred. terminal types `snippets` and chat shows them as messages; code lights them up around the pointer on dark scenes",
  ),
  snippets: z
    .array(z.string().max(60))
    .max(30)
    .optional()
    .describe("Real commands or phrases of the product"),
  transition: z
    .enum(TRANSITIONS)
    .optional()
    .describe(
      "Between scenes. fade, blur: soft. slide, push, whip: a camera that moves on. zoom: into what matters. wipe: a soft edge. light: a flare. morph: the next colour spreads as a liquid. melt: one colour becomes the other. square, circle, bars, curtain: graphic. turn: a card that shows its other side. Default fade",
    ),
  motion: z
    .enum(MOTIONS)
    .optional()
    .describe(
      "How titles come in. rise: letters from below. fade: out of a blur. slide: words from the side. stamp: words that hit. wave: playful letters. mask: words from behind a line. flip: letters that turn. scramble: decoded, digital. track: letters that come together. drop: words that fall and settle. Default rise",
    ),
  depth: z
    .number()
    .min(0)
    .max(1)
    .optional()
    .describe("How much the screens turn in 3D: 0 flat and still, 1 (default) a lot"),
});

/**
 * The styles of music, made in src/music.js: beats per minute and energy when nobody says others,
 * from which to which each project has its own tempo, the scale, and how busy the tune is.
 * @type {Record<string, {bpm: number, tempo: [number, number], energy: number, mode: "major" | "minor", tune: "slow" | "even" | "busy"}>}
 */
export const STYLES = {
  drive: {bpm: 120, tempo: [105, 140], energy: 0.6, mode: "minor", tune: "even"},
  bright: {bpm: 120, tempo: [99, 130], energy: 0.6, mode: "major", tune: "even"},
  calm: {bpm: 120, tempo: [84, 113], energy: 0.3, mode: "minor", tune: "slow"},
  lofi: {bpm: 84, tempo: [69, 95], energy: 0.5, mode: "minor", tune: "even"},
  piano: {bpm: 92, tempo: [75, 106], energy: 0.3, mode: "minor", tune: "even"},
  cinematic: {bpm: 96, tempo: [78, 113], energy: 0.5, mode: "minor", tune: "slow"},
  funk: {bpm: 108, tempo: [94, 121], energy: 0.65, mode: "minor", tune: "busy"},
  ambient: {bpm: 80, tempo: [66, 91], energy: 0.2, mode: "major", tune: "slow"},
  chiptune: {bpm: 140, tempo: [112, 155], energy: 0.7, mode: "major", tune: "busy"},
  bossa: {bpm: 126, tempo: [105, 140], energy: 0.4, mode: "major", tune: "even"},
  trap: {bpm: 140, tempo: [120, 155], energy: 0.55, mode: "minor", tune: "slow"},
};

/** The ways the music ends, made in src/music.js. */
export const ENDINGS = ["chord", "stop", "cadence", "alone", "echo", "swell", "fade", "loop"];

/** The soundtrack: made by src/music.js, or a file of the user. */
export const Music = z.strictObject({
  style: z
    .enum([...Object.keys(STYLES), "none"])
    .optional()
    .describe(
      "drive: electronic, four on the floor. bright: light, plucked. calm: pads, no clap. lofi: slow swing, electric piano, vinyl. piano: piano alone, more with energy. cinematic: strings and large drums. funk: slapped bass, short chords. ambient: almost no beat. chiptune: old consoles. bossa: nylon guitar, stick and shaker. trap: deep bass, slow and sharp. none: only sound effects",
    ),
  mode: z
    .enum(["major", "minor"])
    .optional()
    .describe(
      "major: open, happy. minor: serious, tense, melancholic. Default: major for bright, ambient, chiptune and bossa",
    ),
  energy: z
    .number()
    .min(0)
    .max(1)
    .optional()
    .describe(
      "How much happens: 0 almost no drums, 1 everything. The default depends on the style, from 0.2 (ambient) to 0.7 (chiptune)",
    ),
  seed: z
    .number()
    .int()
    .optional()
    .describe(
      "Another number is another tune: key, chords, rhythm and melody. Leave it out: each project gets its own. Set it only to change the tune or to keep the one the user chose",
    ),
  ending: z
    .enum(ENDINGS)
    .optional()
    .describe(
      "How it ends. chord: a last chord that rings. stop: one hit, and silence. cadence: two chords that come home. alone: the tune by itself, slower. echo: a last chord that goes away in echoes. swell: a chord that grows and leaves, without a hit. fade: it goes on, lower and lower. loop: it does not end, for a video whose last frame is like the first. Default: one of its own for each project, never loop",
    ),
  file: file
    .optional()
    .describe("An audio file to use instead. The user must have the right to it"),
  from: z
    .number()
    .min(0)
    .optional()
    .describe("file: second of the song at which the video starts. It wins over sync"),
  sync: z
    .boolean()
    .optional()
    .describe(
      "file: true starts the song where its beats fall on the cuts, and where it opens up on the reveal. Needs bpm to be the song's: the song tool sets both",
    ),
  credit: z
    .strictObject({
      title: z.string().max(120),
      author: z.string().max(120),
      page: z.string().max(400),
      license: z.string().max(40),
      licenseUrl: z.string().max(200),
    })
    .optional()
    .describe("Whose song it is, written by the song tool. Do not change it"),
  effects: z
    .boolean()
    .optional()
    .describe(
      "true adds the sound of clicks, keys, results, list items and comparisons. Default false: only the music, and what is in the `sounds` of a scene",
    ),
  cuts: z
    .enum(["whoosh", "swish", "pop", "hit", "tick", "none"])
    .optional()
    .describe("Sound of every change of scene. Default none"),
});

/** The whole video.json. */
export const Video = z.strictObject({
  $schema: z.string().max(300).optional().describe("Where the JSON Schema is, for editors"),
  title: z.string().max(80).optional(),
  language: z.string().max(12).optional().describe("Language of the texts, such as pt-BR"),
  format: z
    .enum(["vertical", "square", "horizontal"])
    .default("vertical")
    .describe("1080x1920 (Reels, Stories, TikTok, Shorts), 1080x1080 or 1920x1080"),
  bpm: z
    .number()
    .min(70)
    .max(160)
    .optional()
    .describe(
      "Tempo of the music; cuts fall on the beat. Default 120, or the one of the style: ambient 80, lofi 84, piano 92, cinematic 96, funk 108, bossa 126, chiptune and trap 140",
    ),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]).default(30),
  direction: z
    .string()
    .max(400)
    .optional()
    .describe(
      "The idea the user agreed to, in a line or two: feeling, opening, movement, sound. Every other choice follows it",
    ),
  decisions: z
    .array(z.string().min(1).max(160))
    .max(30)
    .optional()
    .describe(
      "What the user chose or refused, one line each: Ends without an address. No captions. Never undone or asked again",
    ),
  position: z
    .enum(["center", "top", "bottom", "left", "right"])
    .optional()
    .describe(
      "Where texts and pictures go. Default center: in the middle of the video. Another one only if the user asks. With safe, titles start at the left",
    ),
  safe: z
    .enum(["reels"])
    .optional()
    .describe(
      "reels: margins that keep texts and pictures away from the buttons and the caption that the app puts over a vertical video. Only if the user asks for a Reel by name, or for the margins",
    ),
  captions: z
    .enum(["highlight", "plain", "none"])
    .optional()
    .describe(
      "The text of the voices on screen. Only if the user asked for captions. highlight marks the word being said. Default none",
    ),
  theme: Theme.default({}),
  music: Music.default({}),
  cover: z
    .number()
    .min(0)
    .optional()
    .describe(
      "Second of the frame that is its cover. Default: in the reveal, or in the first scene with a screen or picture",
    ),
  post: z
    .strictObject({
      text: z.string().min(1).max(2200).describe("In the user's words and language, and true"),
      hashtags: z
        .array(z.string().regex(/^[\p{L}\p{M}\p{N}_]{1,60}$/u, "a word without # or spaces"))
        .max(30)
        .optional(),
    })
    .optional()
    .describe("The text to publish with the video. It goes in a file beside it, never on screen"),
  scenes: z
    .array(scene)
    .min(1)
    .max(30)
    .superRefine((list, ctx) => {
      list.forEach((s, i) => {
        if (s.id && list.findIndex(x => x.id === s.id) < i) {
          ctx.addIssue({
            code: "custom",
            path: [i, "id"],
            message: `"${s.id}" is already the id of another scene`,
          });
        }
      });
    }),
});

/**
 * The same, as the tools announce it: what every kind of scene has is only named, and the guide has
 * its fields. With all of them thirteen times, each agent would load as much as a book. `Video` is
 * what validates.
 */
export const VideoInput = Video.extend({
  scenes: z
    .array(
      z.discriminatedUnion(
        "type",
        /** @type {any} */ (
          scene.options.map(o => {
            const has = /** @type {any} */ (o.shape);
            const short = {
              graphics: z
                .array(z.looseObject({kind: z.string()}))
                .describe("Motion graphics. Fields of each kind: guide, topic graphics"),
              sounds: z
                .array(z.looseObject({at: z.number()}))
                .describe("{at, sound or file, volume}: guide, topic sound"),
              voice: z
                .looseObject({file: z.string()})
                .describe("Only if asked for: {file, text}. Guide, topic sound"),
              emphasis: z
                .looseObject({text: z.string()})
                .describe("{text, style}: marks words of the title. Guide, topic motion"),
            };
            /** @type {any} */
            const lighter = Object.fromEntries(
              Object.entries(short)
                .filter(([k]) => has[k])
                .map(([k, v]) => [
                  k,
                  k === "graphics" && has.type.value === "graphic" ? v : v.optional(),
                ]),
            );
            // The names of these are in the theme, once.
            for (const [k, words] of [
              ["backdrop", "Instead of theme.backdrop"],
              ["motion", "Instead of theme.motion"],
              ["leave", "How it gives way to the next one, instead of theme.transition"],
              ["background", "accent, dark, light, alert or any colour"],
            ]) {
              if (has[k]) lighter[k] = z.string().optional().describe(words);
            }
            return o.extend(lighter).describe(o.description ?? "");
          })
        ),
      ),
    )
    .min(1)
    .max(30),
});

/** The folder with every project: ~/makevid, or MAKEVID_HOME. */
export const home = () => resolve(process.env.MAKEVID_HOME || join(homedir(), "makevid"));

/** The name of a project, which is also the name of its folder. */
export const Name = z
  .string()
  .regex(/^[a-z0-9][a-z0-9_-]{0,59}$/, "use lowercase letters, digits, - and _");

/**
 * The folder of a project. A name that could leave the home folder is refused.
 * @param {string} name
 */
export const projectDir = name => join(home(), Name.parse(name));

/** The JSON Schema, for editors and for agents that write the file themselves. */
export const jsonSchema = () => ({
  $id: "https://raw.githubusercontent.com/bnacci/makevid/main/schema/video.schema.json",
  title: "makevid video.json",
  ...z.toJSONSchema(Video, {io: "input"}),
});

/**
 * A path as zod gives it, written as in edits: ["scenes", 2, "title"] is scenes[2].title.
 * @param {PropertyKey[]} path
 */
const written = path =>
  path
    .map(p => (typeof p === "number" ? `[${p}]` : `.${String(p)}`))
    .join("")
    .replace(/^\./, "");

/**
 * How many letters have to change to turn one word into another (Levenshtein).
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    row = b
      .split("")
      .reduce(
        (next, c, j) => [
          ...next,
          Math.min(next[j] + 1, row[j + 1] + 1, row[j] + (a[i - 1] === c ? 0 : 1)),
        ],
        [i],
      );
  }
  return row[b.length];
}

/**
 * The option that somebody meant when they wrote `word`, if one is close enough.
 * @param {string} word
 * @param {string[]} options
 * @returns {string | undefined}
 */
const nearest = (word, options) =>
  options
    .map(o => ({o, d: distance(word.toLowerCase(), o.toLowerCase())}))
    .sort((a, b) => a.d - b.d)
    .find(({o, d}) => d <= Math.max(1, Math.floor(Math.max(word.length, o.length) / 2.5)))?.o;

/**
 * What zod found, with the way out of each problem.
 * @param {any} error A ZodError
 * @param {any} data What was validated
 * @returns {{code: string, path: string, message: string, suggestion?: string, edits?: {path: string, value?: any}[]}[]}
 */
export function issues(error, data) {
  // The schema of each kind of scene, by name.
  const types = Object.fromEntries(scene.options.map(o => [o.shape.type.value, o]));
  return error.issues.flatMap(i => {
    const path = written(i.path);
    const at = i.path.reduce((o, k) => o?.[k], data);
    if (i.code === "unrecognized_keys") {
      // Which object the unknown field is in, to say what its fields are.
      const [first, , deeper] = i.path;
      const shape = !i.path.length
        ? Video.shape
        : first === "theme" && i.path.length === 1
          ? Theme.shape
          : first === "music"
            ? Music.shape
            : first === "scenes" && deeper === undefined
              ? types[at?.type]?.shape
              : deeper === "graphics" && i.path.length === 4
                ? graphics.unwrap().element.shape
                : i.path.length === 3
                  ? (types[data.scenes[i.path[1]]?.type]?.shape[deeper]?.unwrap?.().shape ??
                    (["before", "after"].includes(deeper) ? side.shape : undefined))
                  : undefined;
      const allowed = Object.keys(shape ?? {}).filter(k => k !== "$schema");
      return i.keys.map(key => {
        const from = path ? `${path}.${key}` : key;
        const meant = nearest(
          key,
          allowed.filter(k => at[k] === undefined),
        );
        return {
          code: "unknown-field",
          path: from,
          message: `${from}: there is no field "${key}" here`,
          suggestion:
            `${meant ? `Did you mean "${meant}"? ` : ""}${allowed.length ? `Fields: ${allowed.join(", ")}` : ""}`.trim() ||
            undefined,
          edits: meant
            ? [{path: from}, {path: path ? `${path}.${meant}` : meant, value: at[key]}]
            : [{path: from}],
        };
      });
    }
    const one = {
      code: i.code.replaceAll("_", "-"),
      path,
      message: `${path || "video"}: ${i.message}`,
    };
    if (i.path.length === 3 && i.path[2] === "type" && i.path[0] === "scenes") {
      const meant = typeof at === "string" ? nearest(at, Object.keys(types)) : undefined;
      return {
        ...one,
        message: `${path}: there is no scene ${JSON.stringify(at) ?? "without a type"}`,
        suggestion: `${meant ? `Did you mean "${meant}"? ` : ""}Scenes: ${Object.keys(types).join(", ")}`,
        ...(meant && {edits: [{path, value: meant}]}),
      };
    }
    if (i.code === "too_big" && typeof at === "string") {
      return {
        ...one,
        message: `${path}: ${at.length} characters; the most is ${i.maximum}`,
        suggestion: `Cut ${at.length - i.maximum}`,
      };
    }
    if ((i.code === "too_big" || i.code === "too_small") && typeof at === "number") {
      const value = i.maximum ?? i.minimum;
      return {...one, suggestion: `Use ${value}`, edits: [{path, value}]};
    }
    if (i.code === "invalid_value" && i.values) {
      const meant = typeof at === "string" ? nearest(at, i.values.map(String)) : undefined;
      return {
        ...one,
        message: `${path}: ${JSON.stringify(at)} is not accepted`,
        suggestion: `Use ${i.values.join(", ")}`,
        ...(meant && {edits: [{path, value: meant}]}),
      };
    }
    return at === undefined ? {...one, message: `${path}: is missing`} : one;
  });
}

/**
 * An error in words: one line per problem, or the message of any other error.
 * @param {any} error
 * @param {any} [data] What was validated. With it, the lines have suggestions
 * @returns {string}
 */
export function explain(error, data) {
  if (error instanceof z.ZodError && data) {
    return issues(error, data)
      .map(i => `${i.message}${i.suggestion ? `. ${i.suggestion}` : ""}`)
      .join("\n");
  }
  if (!(error instanceof z.ZodError)) return error.message;
  return error.issues
    .map(
      i =>
        `${
          i.path
            .map(p => (typeof p === "number" ? `[${p}]` : `.${String(p)}`))
            .join("")
            .replace(/^\./, "") || "video"
        }: ${i.message}`,
    )
    .join("\n");
}

/**
 * The video.json of a project, validated and with its defaults.
 * @param {string} dir
 */
export function load(dir) {
  const path = join(dir, "video.json");
  if (!existsSync(path)) {
    throw new Error(
      `There is no video.json in ${dir}. Write one there: makevid schema prints the format, and makevid guide the steps`,
    );
  }
  let data;
  try {
    data = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`${path} is not valid JSON: ${error.message}`);
  }
  try {
    return Video.parse(data);
  } catch (error) {
    throw new Error(explain(error, data));
  }
}

/**
 * Validates, then writes. The previous version stays in video.previous.json and in the history.
 * @param {string} dir
 * @param {any} data
 */
export function save(dir, data) {
  try {
    Video.parse(data);
  } catch (error) {
    throw new Error(explain(error, data));
  }
  mkdirSync(dir, {recursive: true});
  const path = join(dir, "video.json");
  if (existsSync(path)) {
    note(dir, readFileSync(path, "utf8"), data);
    renameSync(path, join(dir, "video.previous.json"));
  }
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
}

/**
 * A copy of the video with some changes. Nothing is validated here: `save` does it.
 * @param {any} data
 * @param {{path: string, value?: any}[]} edits `scenes[2].title`, or `scenes[pricing].title` for the scene with that id, changes a value, and without one removes it; `scenes[1]+` inserts before index 1
 */
export function edit(data, edits) {
  const copy = structuredClone(data);
  for (const {path, value} of edits) {
    // "scenes[2].title" becomes ["scenes", 2, "title"].
    const insert = path.endsWith("+");
    const keys = [...path.replace(/\+$/, "").matchAll(/([^.[\]]+)/g)].map(m =>
      /^\d+$/.test(m[1]) ? Number(m[1]) : m[1],
    );
    if (
      !keys.length ||
      keys.some(k => ["__proto__", "constructor", "prototype"].includes(String(k)))
    ) {
      throw new Error(`Bad path: ${path}`);
    }
    // In a list, a word is the id of one of its scenes.
    const found = (list, key) => {
      if (!Array.isArray(list) || typeof key === "number") return key;
      const i = list.findIndex(x => x?.id === key);
      if (i < 0) throw new Error(`Nothing at ${path}: no scene has the id "${key}"`);
      return i;
    };
    let last = keys.pop();
    let at = copy;
    for (let key of keys) {
      key = found(at, key);
      if (at[key] === undefined && typeof key === "string") at[key] = {};
      at = at[key];
      if (at === null || typeof at !== "object") throw new Error(`Nothing at ${path}`);
    }
    last = found(at, last);
    if (Array.isArray(at)) {
      if (
        typeof last !== "number" ||
        last > at.length ||
        (last === at.length && value === undefined)
      ) {
        throw new Error(`Nothing at ${path}`);
      }
      if (insert) at.splice(last, 0, value);
      else if (value === undefined) at.splice(last, 1);
      else at[last] = value;
    } else if (value === undefined) delete at[last];
    else at[last] = value;
  }
  return copy;
}

/**
 * Every recording of a project, by name.
 * @param {string} dir
 * @returns {Record<string, any>}
 */
export const recordings = dir => {
  const folder = join(dir, "screens");
  if (!existsSync(folder)) return {};
  return Object.fromEntries(
    readdirSync(folder)
      .filter(f => f.endsWith(".json"))
      .map(f => [f.slice(0, -5), JSON.parse(readFileSync(join(folder, f), "utf8"))]),
  );
};
