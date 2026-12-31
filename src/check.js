// Whether a video.json can be rendered well: what is wrong, where, and the
// change that solves it, in the format edit_video takes.
import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {estimate} from "./estimate.js";
import {plan} from "./render.js";
import {edit, issues, save, Video} from "./spec.js";

/** One problem as a line of text. */
export const sentence = p =>
  `${p.message}${p.suggestion ? `. ${p.suggestion}` : ""}${p.edits ? `. Fix: ${JSON.stringify(p.edits)}` : ""}`;

/**
 * Everything that is wrong with the video of a project. It does not throw because of the script:
 * a problem of severity `error` means that it cannot be rendered.
 * @param {string} dir
 * @returns {Promise<any>} {ok, file, problems, notes} and, when it can be rendered, {estimate,
 *   scenes}
 */
export async function check(dir) {
  const path = join(dir, "video.json");
  const fail = problems => ({ok: false, file: path, problems, notes: []});
  const error = (code, where, message, more) => ({
    severity: "error",
    code,
    path: where,
    message,
    ...more,
  });
  if (!existsSync(path)) {
    return fail([
      error("missing-file", "", `There is no video.json in ${dir}`, {
        suggestion:
          "Write one; `makevid schema` prints its format and `makevid guide` explains the steps",
      }),
    ]);
  }
  let data;
  try {
    data = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    return fail([error("invalid-json", "", `video.json is not valid JSON: ${e.message}`)]);
  }
  const parsed = Video.safeParse(data);
  if (!parsed.success) {
    return fail(
      issues(parsed.error, data).map(({code, ...i}) => error(code, i.path, i.message, i)),
    );
  }
  let timeline;
  try {
    ({timeline} = await plan(dir));
  } catch (e) {
    if (e.dependency) throw e;
    const [, where = ""] =
      e.message.match(/^((?:scenes|theme|music)[\w.[\]]*)(?: \(\w+\))?: /) ?? [];
    return fail([error("cannot-build", where, e.message)]);
  }
  return {
    ok: true,
    file: path,
    estimate: estimate(timeline),
    scenes: timeline.scenes.map(s => ({
      index: s.index,
      type: s.type,
      from: Math.round(s.a * 1000) / 1000,
      to: Math.round(s.b * 1000) / 1000,
    })),
    problems: timeline.problems,
    notes: timeline.notes,
  };
}

/**
 * Applies the corrections that the problems bring, the ones of `inspect` too, until none is left.
 * Words are never written or cut: that is for whoever knows what they should say.
 * @param {string} dir
 * @returns {Promise<{applied: string[], left: string[]}>}
 */
export async function fix(dir) {
  const {inspect} = await import("./inspect.js");
  const path = join(dir, "video.json");
  const applied = [];
  // A length that grows can uncover something else; it settles in one or two rounds.
  for (let round = 0; round < 4; round++) {
    const found = await check(dir);
    // What stops the video comes first, and until then there is nothing to look at.
    const {problems} = found.ok ? await inspect(dir) : found;
    const ready = problems.filter(p => p.edits?.length);
    if (!ready.length) return {applied, left: problems.map(sentence)};
    const data = JSON.parse(readFileSync(path, "utf8"));
    const done = new Set();
    let next = data;
    for (const p of ready) {
      // Two corrections of the same place: the second one in the next round.
      if (p.edits.some(e => done.has(e.path))) continue;
      // Removing something of a list moves what comes after it: also the next round.
      if (p.edits.some(e => e.value === undefined && /\]$/.test(e.path)) && done.size) continue;
      try {
        next = edit(next, p.edits);
      } catch {
        continue;
      }
      p.edits.forEach(e => done.add(e.path));
      applied.push(
        `${p.message}: ${p.edits.map(e => `${e.path}${e.value === undefined ? " removed" : ` = ${JSON.stringify(e.value)}`}`).join(", ")}`,
      );
      if (p.edits.some(e => e.value === undefined && /\]$/.test(e.path))) break;
    }
    if (JSON.stringify(next) === JSON.stringify(data)) break;
    if (found.ok) save(dir, next);
    // What was not valid may still not be, with one mistake less.
    else writeFileSync(path, JSON.stringify(next, null, 2) + "\n");
  }
  const end = await check(dir);
  return {applied, left: end.problems.map(sentence)};
}
