// Whether a video.json can be rendered well: what is wrong, where, and the
// change that solves it, in the format edit_video takes.
import {existsSync, readFileSync} from "node:fs";
import {join} from "node:path";
import {estimate} from "./estimate.js";
import {plan} from "./render.js";
import {issues, Video} from "./spec.js";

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
