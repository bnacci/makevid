// "At second 7 it is too fast": which scene that is, what is there, and the edits that change it.
import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {plan} from "./render.js";
import {recordings} from "./spec.js";
import {texts} from "./timeline.js";

/** What a scene says, whatever number it has now. */
const print = scene => createHash("sha1").update(JSON.stringify(scene)).digest("hex").slice(0, 12);

const file = dir => join(dir, ".rendered.json");
const two = x => Math.round(x * 100) / 100;

/**
 * Keeps when each scene was in the video that was just rendered. The user speaks of the seconds of
 * that one, and the script may have changed since.
 * @param {string} dir
 * @param {any} timeline
 * @param {any} script What video.json said
 */
export function remember(dir, timeline, script) {
  writeFileSync(
    file(dir),
    JSON.stringify({
      scenes: timeline.scenes.map(s => ({
        a: two(s.a),
        b: two(s.b),
        id: s.id,
        like: print(script.scenes[s.index]),
      })),
    }),
  );
}

/** The scenes of the last render, or null. */
function rendered(dir) {
  try {
    const {scenes} = JSON.parse(readFileSync(file(dir), "utf8"));
    return Array.isArray(scenes) ? scenes : null;
  } catch {
    return null;
  }
}

/**
 * What there is at a second, and how to change it.
 * @param {string} dir
 * @param {number} second As the user saw it
 * @param {"rendered" | "script"} [of] Which video they saw. Default: the one that was rendered last
 */
export async function moment(dir, second, of = "rendered") {
  const script = JSON.parse(readFileSync(join(dir, "video.json"), "utf8"));
  const {timeline} = await plan(dir);
  const old = of === "rendered" && existsSync(file(dir)) ? rendered(dir) : null;
  let index;
  let at = second;
  let moved = "";
  if (old) {
    const n = old.findIndex(s => second < s.b);
    if (n < 0) throw new Error(`The video that was rendered has ${old.at(-1).b} s`);
    const was = old[n];
    index = script.scenes.findIndex(s => was.id && s.id === was.id);
    if (index < 0) index = script.scenes.findIndex(s => print(s) === was.like);
    if (index < 0 && old.length === script.scenes.length) index = n;
    if (index < 0) {
      throw new Error(
        `At ${second} s the rendered video showed its scene ${n}, which is not in the script any more`,
      );
    }
    const s = timeline.scenes[index];
    // The same part of the scene, wherever it is now.
    at = two(s.a + ((second - was.a) / (was.b - was.a)) * s.length);
    if (Math.abs(at - second) > 0.1 || index !== n) {
      moved = `In the video that was rendered this is ${second} s; in the script as it is now, ${at} s.`;
    }
  } else {
    if (second >= timeline.seconds) throw new Error(`The video has ${timeline.seconds} s`);
    index = timeline.scenes.findIndex(s => second < s.b);
  }
  const s = timeline.scenes[index];
  const own = script.scenes[index];
  const path = `scenes[${own.id ?? index}]`;
  const {beat} = timeline;
  const inside = at - s.a;
  /** A length on the beat. */
  const long = x => two(Math.min(60, Math.max(1, Math.round(x / beat)) * beat));
  const letters = texts(
    {title: s.title, text: s.text, lines: s.lines, items: s.items, quote: s.quote},
    "",
  )
    .map(([, x]) => x)
    .join("").length;
  // Never shorter than what it takes to read it.
  const least = Math.max(2 * beat, letters / 18 + 0.6);
  const faster = long(Math.max(least, s.length * 0.75));
  const near = (own.sounds ?? []).flatMap((x, i) =>
    Math.abs(x.at - inside) < 0.8 ? [{i, ...x}] : [],
  );
  const words = recordings(dir)[own.recording]?.elements?.map(e => e.text) ?? [];
  const soft = {
    push: "fade",
    whip: "blur",
    slide: "fade",
    zoom: "blur",
    turn: "fade",
    bars: "fade",
    curtain: "fade",
    square: "fade",
    circle: "fade",
    cut: "fade",
  };
  const changes = {
    slower: [{path: `${path}.seconds`, value: long(s.length * 1.35 + beat / 2)}],
    ...(faster < s.length - 0.01 && {faster: [{path: `${path}.seconds`, value: faster}]}),
    ...(s.type === "screen" && {
      closer: words.length
        ? [{path: `${path}.focus`, value: "<words of the screen>"}]
        : [{path: `${path}.zoom`, value: true}],
      "whole screen": [{path: `${path}.zoom`, value: false}],
    }),
    ...(at > s.b - 0.6 &&
      soft[s.leave] && {
        "softer change to the next scene": [{path: `${path}.leave`, value: soft[s.leave]}],
      }),
    ...(near.length && {
      "less sound": near.map(x => ({
        path: `${path}.sounds[${x.i}].volume`,
        value: two((x.volume ?? 0.6) / 2),
      })),
      "no sound there": near.map(x => ({path: `${path}.sounds[${x.i}]`})).reverse(),
    }),
    ...(script.scenes.length > 1 && {"without this scene": [{path}]}),
  };
  return {
    scene: index,
    ...(own.id && {id: own.id}),
    type: s.type,
    at,
    from: two(s.a),
    to: two(s.b),
    // Where in the scene it is: what they saw may be an entrance or a transition, not the scene.
    during:
      inside < Math.min(0.7, s.length / 3)
        ? index
          ? `coming in, after "${timeline.scenes[index - 1].leave}"`
          : "coming in"
        : at > s.b - 0.4
          ? `giving way to the next one, with "${s.leave}"`
          : "in the middle of it",
    says: texts(
      {...own, voice: undefined, file: undefined, image: undefined, clip: undefined},
      path,
    ).filter(
      ([p]) =>
        !/\.(type|id|moment|backdrop|background|leave|motion|kind|recording|position|color|style|device|effect|sound|icon|marker|result)$/.test(
          p,
        ),
    ),
    ...(words.length && {words: words.slice(0, 30)}),
    ...(moved && {moved}),
    changes,
  };
}
