// The versions of a video.json, to go back and forward. They are in .history.json, in the project.
import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";

/** How many versions are kept. */
const MOST = 50;

/** @param {string} dir */
const file = dir => join(dir, ".history.json");

/**
 * What is kept: the versions before the current one, the last one nearest, and those undone.
 * @param {string} dir
 * @returns {{undo: any[], redo: any[]}}
 */
function read(dir) {
  try {
    const {undo, redo} = JSON.parse(readFileSync(file(dir), "utf8"));
    if (Array.isArray(undo) && Array.isArray(redo)) return {undo, redo};
  } catch {
    /* there is none yet, or it is broken: start again */
  }
  return {undo: [], redo: []};
}

/** @param {string} dir @param {{undo: any[], redo: any[]}} kept */
const write = (dir, {undo, redo}) =>
  writeFileSync(file(dir), JSON.stringify({undo: undo.slice(-MOST), redo: redo.slice(-MOST)}));

/**
 * Where two versions differ, as paths of `edit_video`: [{path, from, to}, …].
 * @param {any} a
 * @param {any} b
 * @param {string} [path]
 * @returns {{path: string, from?: any, to?: any}[]}
 */
export function differences(a, b, path = "") {
  if (a === b) return [];
  const plain = x => x !== null && typeof x === "object";
  if (!plain(a) || !plain(b) || Array.isArray(a) !== Array.isArray(b)) {
    return [{path, from: a, to: b}];
  }
  if (Array.isArray(a) && a.length !== b.length) {
    // Something came in or went out: what is the same at both ends does not count.
    const equal = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    let start = 0;
    while (start < Math.min(a.length, b.length) && equal(a[start], b[start])) start++;
    let end = 0;
    while (
      end < Math.min(a.length, b.length) - start &&
      equal(a[a.length - 1 - end], b[b.length - 1 - end])
    ) {
      end++;
    }
    return [
      {
        path: `${path}[${start}]`,
        from: a.slice(start, a.length - end),
        to: b.slice(start, b.length - end),
      },
    ];
  }
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k =>
    differences(a[k], b[k], Array.isArray(a) ? `${path}[${k}]` : path ? `${path}.${k}` : k),
  );
}

/**
 * Keeps the version that is about to be replaced. Something new ends what could be redone.
 * @param {string} dir
 * @param {string} before The text of the file
 * @param {any} data What replaces it
 */
export function note(dir, before, data) {
  let old;
  try {
    old = JSON.parse(before);
  } catch {
    return; // edited by hand and broken: video.previous.json still has it
  }
  if (JSON.stringify(old) === JSON.stringify(data)) return;
  const {undo} = read(dir);
  write(dir, {undo: [...undo, old], redo: []});
}

/**
 * Goes back or forward. What is in the file now, by hand or not, is never lost.
 * @param {string} dir
 * @param {"undo" | "redo"} way
 * @returns {{data: any, commit: () => void}} The version to write, and what to call once it is written
 */
export function move(dir, way) {
  const now = JSON.parse(readFileSync(join(dir, "video.json"), "utf8"));
  const kept = read(dir);
  const other = way === "undo" ? "redo" : "undo";
  const data = kept[way].pop();
  if (!data) throw new Error(way === "undo" ? "This is the first version" : "Nothing was undone");
  kept[other].push(now);
  return {data, commit: () => write(dir, kept)};
}

/**
 * One change as a line of text.
 * @param {{path: string, from?: any, to?: any}} change
 */
const line = ({path, from, to}) => {
  const short = v => {
    const t = v === undefined ? "nothing" : JSON.stringify(v);
    return t.length > 90 ? `${t.slice(0, 90)}…` : t;
  };
  return `${path || "video"}: ${short(from)} → ${short(to)}`;
};

/**
 * What changed between two versions, in words.
 * @param {any} a
 * @param {any} b
 */
export const changes = (a, b) => differences(a, b).map(line).join("\n") || "Nothing changed";

/**
 * The last versions, and what each change did.
 * @param {string} dir
 * @param {number} [most]
 */
export function story(dir, most = 10) {
  const path = join(dir, "video.json");
  if (!existsSync(path)) throw new Error(`There is no video.json in ${dir}`);
  const {undo, redo} = read(dir);
  const all = [...undo, JSON.parse(readFileSync(path, "utf8"))];
  const lines = all
    .slice(1)
    .map((v, i) => `${undo.length - i} back:\n${changes(all[i], v).replace(/^/gm, "  ")}`)
    .slice(-most);
  return `${undo.length} versions to go back to, ${redo.length} to go forward.${lines.length ? `\n\nWhat each one changed, the last one at the end:\n${lines.join("\n")}` : ""}`;
}
