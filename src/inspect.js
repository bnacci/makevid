// What can be measured in a video that was drawn: where each text is, how large, how well it is
// read over what is really behind it, and how the scenes follow each other. For an agent, that
// would otherwise have to guess from a picture.
import {mkdirSync} from "node:fs";
import {dirname, join} from "node:path";
import {ffmpeg} from "./tools.js";
import {inWorkFolder, openStage, plan} from "./render.js";
import {contrast, luminance} from "./timeline.js";

/** Pixels, in a frame of 1080 on its short side, under which a text is hard to read on a phone. */
const SMALL = 34;

/** Characters a second that nobody reads at ease while also looking at a picture. */
const FAST = 22;

/** What each finding takes from the score, which starts at 100. */
const COST = {problem: 12, warning: 6, suggestion: 3};

const two = x => Math.round(x * 100) / 100;

/** When a scene is at rest: everything is in, and the next one has not begun to come. */
const settled = s =>
  two(s.a + Math.max(s.length * 0.5, Math.min(s.length * 0.82, s.length - 0.45)));

/** The moments that are measured: one per scene, and one per word. */
const instants = timeline =>
  timeline.scenes.flatMap(s =>
    s.type === "words"
      ? s.words.map((_, i) => two(s.a + ((i + 0.7) * s.length) / s.words.length))
      : [settled(s)],
  );

/** rgb(…) as #rrggbb. The graphics already give theirs so. */
const hex = c =>
  c.startsWith("#")
    ? c
    : `#${(c.match(/[\d.]+/g) ?? [0, 0, 0])
        .slice(0, 3)
        .map(n => Math.round(Number(n)).toString(16).padStart(2, "0"))
        .join("")}`;

/**
 * The colours behind some boxes of a picture, as #rrggbb, on a grid. Runs in the page.
 * @param {any} data [picture, boxes]
 */
const behind = async ([src, boxes]) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  const c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  const g = c.getContext("2d", {willReadFrequently: true});
  g.drawImage(image, 0, 0);
  return boxes.map(([x, y, w, h]) => {
    const list = [];
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 8; j++) {
        const px = Math.round(x + ((i + 0.5) * w) / 24);
        const py = Math.round(y + ((j + 0.5) * h) / 8);
        if (px < 0 || py < 0 || px >= c.width || py >= c.height) continue;
        const [r, v, b] = g.getImageData(px, py, 1, 1).data;
        list.push(`#${[r, v, b].map(n => n.toString(16).padStart(2, "0")).join("")}`);
      }
    }
    return list;
  });
};

/**
 * A box without the air over and under its letters, which neighbouring lines share.
 * @param {any} box
 * @returns {any}
 */
const tight = ([x, y, w, h]) => [x, y + h * 0.16, w, h * 0.68];

/** How much of the smaller of two boxes the other one covers, from 0 to 1. */
function shared([ax, ay, aw, ah], [bx, by, bw, bh]) {
  const w = Math.min(ax + aw, bx + bw) - Math.max(ax, bx);
  const h = Math.min(ay + ah, by + bh) - Math.max(ay, by);
  return w > 0 && h > 0 ? (w * h) / Math.max(1, Math.min(aw * ah, bw * bh)) : 0;
}

/**
 * Looks at a video as it is drawn.
 * @param {string} dir
 * @param {{signal?: AbortSignal}} [options]
 * @returns {Promise<any>} {score, problems, suggestions, times, scenes, file}. `problems` are facts that
 *   were measured; `suggestions` are opinions. `file` is a picture with what was found marked on it
 */
export const inspect = (dir, {signal} = {}) =>
  inWorkFolder(async work => {
    const {video, timeline} = await plan(dir);
    const {width, height, left, right, top, end} = timeline.layout;
    const problems = timeline.problems.map(p => ({kind: "warning", ...p}));
    const suggestions = [];
    const tell = (list, kind, code, about, message, more) =>
      list.push({kind, code, ...about, message, ...more});
    const times = instants(timeline);
    const scenes = timeline.scenes.map(s => ({
      index: s.index,
      ...(s.id && {id: s.id}),
      type: s.type,
      from: two(s.a),
      to: two(s.b),
      background: s.bg ?? s.colours?.[0].bg,
      backdrop: s.backdrop,
      texts: [],
    }));

    const stage = await openStage(dir, timeline, work, {signal, times});
    try {
      const {page, render} = await stage.page();
      const eye = await stage.browser.newPage();
      for (const [n, t] of times.entries()) {
        signal?.throwIfAborted();
        await render(t);
        const texts = (await page.evaluate(t => window.texts?.(t) ?? [], t)).filter(
          x => x.box[2] > 0 && x.box[3] > 0,
        );
        // The same frame without its letters, to see what they are over.
        await page.evaluate(() => window.blank?.(true));
        const empty = await page.screenshot({type: "jpeg", quality: 90});
        await page.evaluate(() => window.blank?.(false));
        const colours = await eye.evaluate(behind, [
          `data:image/jpeg;base64,${empty.toString("base64")}`,
          texts.map(x => x.box),
        ]);
        const flagged = [];
        for (const [i, x] of texts.entries()) {
          const s = timeline.scenes[x.scene];
          const about = {scene: x.scene, at: t, path: x.path, box: x.box};
          const where = `scenes[${x.scene}] (${s.type}) at ${t} s: "${x.text.slice(0, 50)}"`;
          const bad = (kind, code, message, more) => {
            tell(problems, kind, code, about, `${where} ${message}`, more);
            flagged.push(x.box);
          };
          const ink = hex(x.colour);
          // Behind a text there may be a photo: the worst tenth of it is what counts.
          const ratios = colours[i].map(c => contrast(ink, c)).sort((a, b) => a - b);
          const ratio = two(ratios[Math.floor(ratios.length * 0.1)] ?? 21);
          scenes[x.scene].texts.push({
            path: x.path,
            text: x.text,
            box: x.box,
            size: x.size,
            colour: ink,
            contrast: ratio,
          });
          const [bx, by, bw, bh] = x.box;
          if (x.seen < 0.6) {
            // The dimmed side of a comparison is so on purpose.
            if (s.type !== "compare") {
              bad("problem", "not-there-yet", `is still coming in when the scene should be read`, {
                suggestion: "Give the scene more seconds",
                edits: [
                  {path: `scenes[${x.scene}].seconds`, value: two(s.length + timeline.beat * 2)},
                ],
              });
            }
            continue;
          }
          if (bx < -2 || by < -2 || bx + bw > width + 2 || by + bh > height + 2) {
            bad("problem", "cut", "goes out of the frame", {suggestion: "Shorten it"});
          } else if (
            video.safe === "reels" &&
            timeline.format === "vertical" &&
            s.type !== "words" &&
            (bx < left - 12 || bx + bw > width - right + 12 || by < top - 12 || by + bh > end + 40)
          ) {
            bad("problem", "under-the-app", "is where the app puts its buttons or its caption", {
              suggestion: "Shorten it, or remove the position of the scene",
            });
          }
          if (ratio < 3) {
            bad("problem", "low-contrast", `is hard to read: contrast ${ratio}, and it needs 3`, {
              suggestion:
                luminance(ink) > 0.4 ? "Use a darker background" : "Use a lighter background",
            });
          } else if (ratio < 4.5 && x.size < 60) {
            tell(
              suggestions,
              "suggestion",
              "soft-contrast",
              about,
              `${where} has a contrast of ${ratio}; small text is comfortable from 4.5`,
            );
          }
          if (x.size < SMALL) {
            bad(
              "problem",
              "small-text",
              `is ${x.size} px high, and under ${SMALL} it is not read on a phone`,
              {
                suggestion: "Shorten it, so that it can be larger",
              },
            );
          }
          for (const y of texts.slice(i + 1)) {
            if (
              y.path.split(".")[0] === x.path.split(".")[0] &&
              shared(tight(x.box), tight(y.box)) > 0.12
            ) {
              bad("problem", "overlap", `is over "${y.text.slice(0, 40)}"`, {
                suggestion: "Shorten one of them",
              });
            }
          }
        }
        for (const s of timeline.scenes.filter(s => t >= s.a && t < s.b)) {
          // Titles and lines under them. The other texts are already in the timeline's warnings.
          if (
            !["screen", "text", "image", "animation", "logo", "end"].includes(s.type) ||
            s.voice
          ) {
            continue;
          }
          const letters = texts.reduce((n, x) => n + x.text.length, 0);
          const pace = letters / Math.max(0.5, s.length - 0.6);
          if (pace > FAST) {
            const value = two(Math.ceil((letters / 16 + 0.6) / timeline.beat) * timeline.beat);
            tell(
              problems,
              "problem",
              "no-time-to-read",
              {scene: s.index, at: t, path: `scenes[${s.index}].seconds`},
              `scenes[${s.index}] (${s.type}): ${letters} characters in ${two(s.length)} s`,
              {
                suggestion: `Give it ${value} s, or cut the text`,
                edits: [{path: `scenes[${s.index}].seconds`, value}],
              },
            );
          }
        }
        // The picture that is given back has a frame around each problem.
        await page.evaluate(boxes => {
          for (const [x, y, w, h] of boxes) {
            document.body.insertAdjacentHTML(
              "beforeend",
              `<div class="found" style="position:absolute;z-index:9;left:${x - 8}px;top:${y - 8}px;width:${w + 16}px;height:${h + 16}px;border:8px solid #ff2d55;box-shadow:0 0 0 3px #fff"></div>`,
            );
          }
        }, flagged);
        await page.screenshot({
          path: join(work, `frame-${String(n).padStart(5, "0")}.jpg`),
          type: "jpeg",
          quality: 88,
        });
        await page.evaluate(() => document.querySelectorAll(".found").forEach(e => e.remove()));
      }
    } finally {
      await stage.close();
    }

    style(timeline, video, (code, about, message, more) =>
      tell(suggestions, "suggestion", code, about, message, more),
    );
    const shown = Math.min(times.length, 24);
    const file = join(dir, "out", "inspect.jpg");
    mkdirSync(dirname(file), {recursive: true});
    const wide = timeline.format === "horizontal";
    const columns = Math.min(shown, wide ? 3 : timeline.format === "square" ? 4 : 6);
    await ffmpeg([
      "-loglevel",
      "error",
      "-framerate",
      "1",
      "-i",
      join(work, "frame-%05d.jpg"),
      "-vf",
      `scale=${wide ? 500 : timeline.format === "square" ? 370 : 256}:-2,tile=${columns}x${Math.ceil(shown / columns)}:padding=6:color=0x888888`,
      "-frames:v",
      "1",
      "-q:v",
      "3",
      file,
    ]);
    // The same thing twice is one thing to correct.
    const once = list =>
      list.filter((p, i) => list.findIndex(q => q.code === p.code && q.path === p.path) === i);
    const [wrong, better] = [once(problems), once(suggestions)];
    const lost = [...wrong, ...better].reduce((n, p) => n + COST[p.kind], 0);
    const score = Math.max(0, 100 - lost);
    return {
      score,
      problems: wrong,
      suggestions: better,
      times: times.slice(0, shown),
      scenes,
      file,
    };
  });

/** What does not stop anybody from reading, and still makes a video look careless. */
function style(timeline, video, say) {
  const {scenes} = timeline;
  const tone = s => s.colours?.at(-1).bg ?? s.bg;
  const start = s => s.colours?.[0].bg ?? s.bg;
  scenes.slice(1).forEach((s, i) => {
    const before = scenes[i];
    if (
      tone(before) === start(s) &&
      !["image"].includes(s.type) &&
      before.type !== "image" &&
      !["melt", "cut"].includes(before.leave)
    ) {
      say(
        "same-background",
        {scene: s.index, path: `scenes[${s.index}].background`},
        `scenes[${before.index}] and scenes[${s.index}] have the same background, so the change is hardly seen`,
      );
    }
  });
  const lengths = scenes.map(s => two(s.length));
  if (scenes.length > 3 && new Set(lengths).size === 1) {
    say(
      "same-length",
      {path: "scenes"},
      `Every scene lasts ${lengths[0]} s: give more to the one that matters`,
    );
  }
  const kinds = new Map();
  for (const s of scenes) kinds.set(s.type, (kinds.get(s.type) ?? 0) + 1);
  const [kind, count] = [...kinds].sort((a, b) => b[1] - a[1])[0];
  if (scenes.length > 4 && count / scenes.length > 0.75) {
    say(
      "one-kind",
      {path: "scenes"},
      `${count} of ${scenes.length} scenes are "${kind}": another kind in the middle rests the eye`,
    );
  }
  if (
    timeline.seconds > 12 &&
    !video.music.file &&
    video.music.style !== "none" &&
    !scenes.some(s => s.moment)
  ) {
    say(
      "no-reveal",
      {path: "scenes"},
      'No scene is the reveal, so the music has no climax. Put moment: "reveal" in the one with the product or the result',
    );
  }
  if (scenes.filter(s => s.emphasis).length > Math.max(1, Math.ceil(scenes.length / 3))) {
    say(
      "much-emphasis",
      {path: "scenes"},
      "More than one scene in three has emphasis, so nothing stands out",
    );
  }
  const undecided = timeline.notes.find(n => n.code === "undecided");
  if (undecided) say("undecided", {path: undecided.path}, undecided.message);
}
