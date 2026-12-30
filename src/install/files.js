// Changes to other programs' configuration: only the entry that is ours, with
// comments kept, a copy of what was there and a way back.
import {
  chmodSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import {basename, dirname, join} from "node:path";
import {findNodeAtLocation, getNodeValue, parseTree} from "jsonc-parser";
import {home} from "../spec.js";

/**
 * The text of a file, or null.
 * @param {string} file
 */
export const read = file => (existsSync(file) ? readFileSync(file, "utf8") : null);

/**
 * The value at `path` of a JSON or JSONC text; undefined when it is not there.
 * @param {string | null} text
 * @param {(string | number)[]} path
 * @param {string} [file] For the message, when it is not valid
 */
export function valueAt(text, path, file = "The file") {
  const errors = [];
  const tree = parseTree((text ?? "").replace(/^\uFEFF/, "") || "{}", errors, {
    allowTrailingComma: true,
    allowEmptyContent: true,
  });
  if (errors.length || (tree && tree.type !== "object")) {
    throw new Error(`${file} is not valid JSON, so it was not touched. Fix it and try again`);
  }
  const node = tree && (path.length ? findNodeAtLocation(tree, path) : tree);
  return node && JSON.parse(JSON.stringify(getNodeValue(node)));
}

/**
 * The same text with `value` at `path`; undefined removes it. No other character changes: not the
 * comments, not the spacing. A new entry goes first, where it needs no comma from its neighbours.
 * @param {string | null} text
 * @param {(string | number)[]} path
 * @param {any} value
 * @param {string} [file]
 * @returns {string}
 */
export function withValue(text, path, value, file) {
  valueAt(text, [], file);
  if (!(text ?? "").replace(/^\uFEFF/, "").trim()) text = `${text ?? ""}{}\n`;
  // Written with the line endings and the indentation that the file already has.
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const unit = text.match(/^([ \t]+)\S/m)?.[1] ?? "  ";
  // Offsets are those of the text with its mark, which counts as a space.
  const tree = parseTree(text.replace(/^\uFEFF/, " "), [], {allowTrailingComma: true});
  const put = (from, to, what) => text.slice(0, from) + what + text.slice(to);
  const margin = offset => text.slice(text.lastIndexOf("\n", offset - 1) + 1).match(/^[ \t]*/)[0];
  const write = (v, space) => JSON.stringify(v, null, unit).replaceAll("\n", eol + space);
  const node = findNodeAtLocation(tree, path);
  if (value === undefined) {
    if (!node) return text;
    const all = node.parent.parent.children;
    const i = all.indexOf(node.parent);
    const {offset, length} = node.parent;
    let from = offset;
    let to = offset + length;
    while (/[ \t]/.test(text[from - 1])) from--;
    if (text[from - 1] === "\n") from -= text[from - 2] === "\r" ? 2 : 1;
    else from = offset;
    // The line goes whole, unless what is left would end up inside the comment of the line above.
    if (!/^\s*,?[ \t]*\r?\n/.test(text.slice(to)) && comments(text)[from - 1] !== "{") {
      from = offset;
    }
    const comma = comments(text.slice(to)).search(/\S/);
    if (comma >= 0 && text[to + comma] === ",") {
      return text.slice(0, from) + text.slice(to, to + comma) + text.slice(to + comma + 1);
    }
    text = put(from, to, "");
    if (i) {
      const end = all[i - 1].offset + all[i - 1].length;
      const before = end + comments(text.slice(end)).indexOf(",");
      text = put(before, before + 1, "");
    }
    return text;
  }
  if (node) return put(node.offset, node.offset + node.length, write(value, margin(node.offset)));
  let depth = path.length - 1;
  while (!findNodeAtLocation(tree, path.slice(0, depth)) && depth) depth--;
  const holder = depth ? findNodeAtLocation(tree, path.slice(0, depth)) : tree;
  if (holder.type !== "object") {
    throw new Error(
      `${path.slice(0, depth).join(".")} in ${file} is not an object, so it was not touched`,
    );
  }
  const first = holder.children[0];
  const outer = margin(holder.offset);
  const inner = first && margin(first.offset) !== outer ? margin(first.offset) : outer + unit;
  const made = path.slice(depth + 1).reduceRight((v, k) => ({[k]: v}), value);
  const bare =
    !first &&
    !comments(text.slice(holder.offset + 1, holder.offset + holder.length - 1)).includes("\n");
  return put(
    holder.offset + 1,
    holder.offset + 1,
    `${eol}${inner}${JSON.stringify(path[depth])}: ${write(made, inner)}${first ? "," : bare ? eol + outer : ""}`,
  );
}

/** Comments as spaces, so that what is looked for is not found inside one. */
const comments = text => text.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, " "));

/**
 * Written aside and moved, so that nobody ever reads half a file. A link keeps being a link.
 * @param {string} file
 * @param {string | Buffer} data
 */
export function writeWhole(file, data) {
  const target = existsSync(file) ? realpathSync(file) : file;
  const aside = `${target}.makevid-${process.pid}`;
  mkdirSync(dirname(target), {recursive: true});
  writeFileSync(aside, data, {mode: 0o600});
  chmodSync(aside, existsSync(target) ? statSync(target).mode : 0o644);
  for (let tries = 0; ; tries++) {
    try {
      return renameSync(aside, target);
    } catch (error) {
      // Windows refuses while another program has the file open.
      if (tries >= 5 || !["EPERM", "EBUSY", "EACCES"].includes(error.code)) {
        rmSync(aside, {force: true});
        throw error;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 60 * (tries + 1));
    }
  }
}

/** Where the copies of what was changed are. */
export const backups = () => join(home(), ".backups");

/** Several copies can be made in the same millisecond. */
let count = 0;

/**
 * Copies a file. It can hold other servers' keys: only the user can read the copy.
 * @param {string} file
 */
function backup(file) {
  const folder = join(backups(), new Date().toISOString().replace(/[:.]/g, "-"));
  mkdirSync(folder, {recursive: true, mode: 0o700});
  const copy = join(folder, `${++count}-${basename(file)}`);
  copyFileSync(file, copy);
  chmodSync(copy, 0o600);
  return copy;
}

/**
 * Runs the steps in order. If one fails, undoes the ones before it and throws.
 * @param {any[]} steps {file, text} writes a file, or removes it when text is null; {run, undo,
 *   copy, optional} runs a command
 * @param {(...args: any[]) => Promise<any>} run
 * @returns {Promise<{file: string, copy: string}[]>} The copies that were made
 */
export async function apply(steps, run) {
  const undo = [];
  const copies = [];
  try {
    for (const s of steps) {
      if (s.run) {
        if (s.copy) copies.push({file: s.copy, copy: backup(s.copy)});
        try {
          await run(...s.run);
        } catch (error) {
          if (!s.optional) throw error;
          continue;
        }
        if (s.undo) undo.push(() => run(...s.undo));
      } else {
        const before = existsSync(s.file) ? readFileSync(s.file) : null;
        if (before) copies.push({file: s.file, copy: backup(s.file)});
        undo.push(() => (before ? writeWhole(s.file, before) : remove(s.file)));
        if (s.text === null) remove(s.file);
        else writeWhole(s.file, s.text);
      }
    }
    return copies;
  } catch (error) {
    const left = [];
    for (const back of undo.reverse()) {
      try {
        await back();
      } catch (e) {
        left.push(e.message);
      }
    }
    error.message += left.length
      ? `\nSome of it could not be undone: ${left.join("; ")}. The copies are in ${backups()}`
      : "\nWhat had been changed was put back.";
    throw error;
  }
}

/**
 * Removes a file. The folder of a skill goes with it, unless there is something else inside.
 * @param {string} file
 */
function remove(file) {
  rmSync(file, {force: true});
  // The folder of a skill goes with it, unless there is something else inside.
  const folder = dirname(file);
  if (
    basename(file) === "SKILL.md" &&
    existsSync(folder) &&
    !lstatSync(folder).isSymbolicLink() &&
    !readdirSync(folder).length
  ) {
    rmdirSync(folder);
  }
}
