// What the user asked for, item by item, and whether the video has it. Each item says if the user
// said it or if somebody supposed it, so that a guess is never taken for a wish.
import {createHash} from "node:crypto";
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import * as z from "zod/v4";
import {avoided} from "./brands.js";
import {plan} from "./render.js";
import {Name, recordings} from "./spec.js";
import {same, texts} from "./timeline.js";

/** What an item is about, with the question that settles it, by how much it changes a video. */
export const TOPICS = {
  message: "What is the one thing people should remember?",
  audience: "Who is it for?",
  place: "Where will it be posted?",
  goal: "What should people do, or know, after watching?",
  ending: "Should something be written at the end (an address, a handle, a date), or nothing?",
  length: "How long should it be?",
  tone: "How should it feel?",
  must: "Is there something that has to appear?",
  avoid: "Is there something that must not appear?",
  sound: "What should it sound like?",
  other: "",
};

/** One thing that was asked for. */
export const Item = z.strictObject({
  topic: z.enum(Object.keys(TOPICS)),
  text: z.string().min(1).max(200).describe("What it is, in one line"),
  said: z
    .string()
    .min(1)
    .max(300)
    .optional()
    .describe("The words of the user that say it, copied. Without it, it is your guess"),
  seconds: z
    .tuple([z.number().min(1), z.number().max(600)])
    .optional()
    .describe("length: the least and the most"),
  format: z.enum(["vertical", "square", "horizontal"]).optional().describe("place"),
  words: z
    .array(z.string().min(1).max(60))
    .min(1)
    .max(8)
    .optional()
    .describe("must, ending: what has to be written. avoid: what must not. makevid looks for it"),
  scene: z
    .union([z.number().int().min(0), z.string().max(40)])
    .optional()
    .describe("After looking at the preview: the scene that shows it, by number or id"),
  was: z
    .string()
    .optional()
    .describe("Written by makevid: how that scene was when it was looked at"),
});

/** The whole file. */
export const Brief = z.strictObject({
  request: z.string().max(3000).optional(),
  material: z.string().min(1).max(500).optional(),
  brand: Name.optional(),
  items: z.array(Item).max(40).default([]),
});

const path = dir => join(dir, "brief.json");

/**
 * The brief of a project, or an empty one.
 * @param {string} dir
 * @returns {{request?: string, material?: string, brand?: string, items: any[]}}
 */
export function brief(dir) {
  if (!existsSync(path(dir))) return {items: []};
  let data;
  try {
    data = JSON.parse(readFileSync(path(dir), "utf8"));
  } catch (error) {
    throw new Error(`${path(dir)} is not valid JSON: ${error.message}`);
  }
  const parsed = Brief.safeParse(data);
  if (!parsed.success) {
    const [first] = parsed.error.issues;
    throw new Error(`brief.json, ${first.path.join(".") || "whole"}: ${first.message}`);
  }
  return parsed.data;
}

/** How a scene is now, in a few letters. */
const print = scene => createHash("sha1").update(JSON.stringify(scene)).digest("hex").slice(0, 10);

/** The place of a scene in the script, by number or id. */
const placed = (script, scene) => {
  const i =
    typeof scene === "number" || /^\d+$/.test(scene)
      ? Number(scene)
      : script.scenes.findIndex(s => s.id === scene);
  return script.scenes[i] ? i : -1;
};

/**
 * Writes the brief.
 * @param {string} dir
 * @param {any} data
 */
export function write(dir, data) {
  const clean = Brief.parse(data);
  mkdirSync(dir, {recursive: true});
  writeFileSync(path(dir), JSON.stringify(clean, null, 2) + "\n");
  return clean;
}

/**
 * Changes the brief: new items, others in the place of some, and which scene shows each one.
 * @param {string} dir
 * @param {{request?: string, material?: string, items?: any[], remove?: number[], shown?: {item: number, scene: number | string}[]}} change `remove` and
 *   `item` are numbers of the list, from 1
 */
export function update(dir, {request, material, items = [], remove = [], shown = []}) {
  const now = brief(dir);
  const script = existsSync(join(dir, "video.json"))
    ? JSON.parse(readFileSync(join(dir, "video.json"), "utf8"))
    : null;
  const find = n => {
    if (!now.items[n - 1]) {
      throw new Error(`There is no item ${n}; they go from 1 to ${now.items.length}`);
    }
    return now.items[n - 1];
  };
  for (const {item, scene} of shown) {
    const i = script ? placed(script, scene) : -1;
    if (i < 0) throw new Error(`There is no scene ${scene} yet`);
    Object.assign(find(item), {scene, was: print(script.scenes[i])});
  }
  remove.forEach(find);
  const kept = now.items.filter((_, i) => !remove.includes(i + 1));
  // The same thing said again is the same item, now with more to go by.
  for (const x of items) {
    const i = kept.findIndex(k => k.topic === x.topic && same(k.text) === same(x.text));
    if (i < 0) kept.push(x);
    else kept[i] = {...kept[i], ...x};
  }
  return write(dir, {...now, ...(request && {request}), ...(material && {material}), items: kept});
}

/**
 * What is worth asking the user: what changes the video most and nobody said. At most three, since
 * a questionnaire is not a conversation.
 * @param {{items: any[]}} brief
 * @returns {string[]}
 */
export function questions({items}) {
  return Object.keys(TOPICS)
    .slice(0, 5)
    .filter(t => !items.some(i => i.topic === t && i.said))
    .slice(0, 3)
    .map(t => {
      const guess = items.find(i => i.topic === t);
      return guess ? `${TOPICS[t]} (supposed: ${guess.text})` : TOPICS[t];
    });
}

/**
 * Compares a video with what was asked.
 * @param {string} dir
 * @returns {Promise<{brief: any, results: {number: number, topic: string, text: string, said: boolean, state: "met" | "not" | "look", why: string}[], built: boolean}>}
 *   `met` and `not` are facts. `look` needs eyes: whoever looks at the preview says which scene shows it
 */
export async function verify(dir) {
  const asked = brief(dir);
  const file = join(dir, "video.json");
  if (!existsSync(file)) {
    return {
      brief: asked,
      built: false,
      results: asked.items.map((i, n) => ({
        number: n + 1,
        topic: i.topic,
        text: i.text,
        said: Boolean(i.said),
        state: "look",
        why: "there is no video yet",
      })),
    };
  }
  const script = JSON.parse(readFileSync(file, "utf8"));
  const {video, timeline} = await plan(dir);
  const {seconds} = timeline;
  // What is written on the video: the script, and the screens that it shows.
  const films = recordings(dir);
  const written = script.scenes.map(s =>
    [
      ...texts({...s, voice: undefined, file: undefined, image: undefined}, "").map(([, x]) => x),
      ...(films[s.recording]?.elements ?? []).map(e => e.text),
    ].map(same),
  );
  const where = word => written.findIndex(list => list.some(x => x.includes(same(word))));
  const results = asked.items.map((i, n) => {
    const say = (state, why) => ({
      number: n + 1,
      topic: i.topic,
      text: i.text,
      said: Boolean(i.said),
      state: /** @type {"met" | "not" | "look"} */ (state),
      why,
    });
    if (i.topic === "length" && i.seconds) {
      const [least, most] = i.seconds;
      // A video ends on a beat: half a second is not another length.
      const fits = seconds >= least - 0.5 && seconds <= most + 0.5;
      return say(fits ? "met" : "not", `it has ${seconds} s, for ${least} to ${most}`);
    }
    if (i.topic === "place" && i.format) {
      if (video.format !== i.format) return say("not", `it is ${video.format}, not ${i.format}`);
      if (/\breels?\b/i.test(i.text) && i.said && video.safe !== "reels") {
        return say("not", 'a Reel needs its margins: safe: "reels"');
      }
      return say("met", `it is ${video.format}`);
    }
    if (i.words) {
      const found = i.words.map(w => [w, where(w)]);
      if (i.topic === "avoid") {
        const bad = found.filter(([, at]) => at >= 0);
        return bad.length
          ? say("not", bad.map(([w, at]) => `"${w}" is in scenes[${at}]`).join(", "))
          : say("met", "it is not written anywhere");
      }
      const lost = found.filter(([, at]) => at < 0).map(([w]) => `"${w}"`);
      if (lost.length) return say("not", `${lost.join(", ")} is not written in any scene`);
      const last = script.scenes.length - 1;
      const early = found.filter(([w]) => !written[last].some(x => x.includes(same(w))));
      if (i.topic === "ending" && early.length) {
        const what = early.map(([w]) => `"${w}"`).join(", ");
        return say("not", `${what} is written, but not in the last scene`);
      }
      return say(
        "met",
        `written in ${[...new Set(found.map(([, at]) => `scenes[${at}]`))].join(", ")}`,
      );
    }
    if (i.scene !== undefined) {
      const at = placed(script, i.scene);
      if (at < 0) return say("look", `the scene that showed it, ${i.scene}, is gone`);
      if (print(script.scenes[at]) !== i.was) {
        return say("look", `scenes[${at}] showed it, and has changed since`);
      }
      return say("met", `seen in scenes[${at}]`);
    }
    return say("look", "look at the preview and say which scene shows it, or correct the video");
  });
  // What the brand never says holds without being asked again.
  for (const word of asked.brand ? avoided(asked.brand) : []) {
    const at = where(word);
    if (at >= 0) {
      results.push({
        number: 0,
        topic: "avoid",
        text: `The brand ${asked.brand} does not say "${word}"`,
        said: true,
        state: "not",
        why: `it is in scenes[${at}]`,
      });
    }
  }
  return {brief: asked, results, built: true};
}

/** The comparison in words, what fails first. */
export function told({brief: asked, results, built}) {
  if (!results.length) {
    return "There is no brief yet. Write down what the user asked for, with their words in `said`, and what you suppose without them.";
  }
  const line = r =>
    `${r.number ? `${r.number}. ` : ""}${r.topic}: ${r.text}${r.said ? "" : " [supposed]"}${built ? ` — ${r.why}` : ""}`;
  const part = (title, state) => {
    const list = results.filter(r => r.state === state);
    return list.length ? `${title}\n${list.map(r => `- ${line(r)}`).join("\n")}` : "";
  };
  const open = questions(asked);
  return [
    built
      ? [
          part("NOT as asked:", "not"),
          part("To look at in the preview:", "look"),
          part("As asked:", "met"),
        ]
      : part("Asked for:", "look"),
    open.length && !built
      ? `Worth asking, in one message with your ideas:\n${open.map(q => `- ${q}`).join("\n")}`
      : "",
  ]
    .flat()
    .filter(Boolean)
    .join("\n\n");
}

/**
 * One line for whoever is about to deliver, or nothing when all is as asked.
 * @param {string} dir
 */
export async function pending(dir) {
  if (!existsSync(path(dir))) return "";
  const {brief: asked, results} = await verify(dir);
  const not = results.filter(r => r.state === "not");
  const look = results.filter(r => r.state === "look");
  return [
    !asked.material &&
      "Nobody asked if the user has pictures, videos, music or a logo for it: `material` in the brief.",
    not.length && `Not as the user asked: ${not.map(r => `${r.text} (${r.why})`).join("; ")}.`,
    look.length && `Nobody checked: ${look.map(r => r.text).join("; ")}. Use brief with \`shown\`.`,
  ]
    .filter(Boolean)
    .join(" ");
}
