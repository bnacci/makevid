// What the user likes in every video, in a file they can read and edit.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {home} from "./spec.js";

/** How the file starts. */
const HEAD =
  '# Preferences\n\nWhat your agents read before making a video with makevid. One per line, starting with "- ". Edit or delete at will.\n\n';

/** One file for all projects. */
const path = () => join(home(), "preferences.md");

/**
 * The preferences, one string each.
 * @returns {string[]}
 */
export const preferences = () =>
  existsSync(path())
    ? readFileSync(path(), "utf8")
        .split(/\r?\n/)
        .filter(l => /^\s*- \S/.test(l))
        .map(l => l.replace(/^\s*- /, "").trim())
    : [];

/**
 * Writes the list. Whatever else the user has in the file stays.
 * @param {string[]} list
 */
function write(list) {
  mkdirSync(home(), {recursive: true});
  // Whatever else the user wrote there stays.
  const rest = existsSync(path())
    ? readFileSync(path(), "utf8")
        .split(/\r?\n/)
        .filter(l => !/^\s*- \S/.test(l))
        .join("\n")
        .trimEnd() + "\n\n"
    : HEAD;
  writeFileSync(path(), rest + list.map(l => `- ${l}\n`).join(""));
  return list;
}

/**
 * Adds a preference, unless it is already there.
 * @param {string} text
 */
export function remember(text) {
  const line = text.replace(/\s+/g, " ").trim();
  const list = preferences();
  if (!line || line.length > 200) {
    throw new Error("A preference is one sentence of up to 200 characters");
  }
  if (list.some(l => l.toLowerCase() === line.toLowerCase())) return list;
  if (list.length >= 40) {
    throw new Error(`There are already 40 preferences: forget some first, or tidy ${path()}`);
  }
  return write([...list, line]);
}

/**
 * Removes a preference by its number, from 1.
 * @param {number} number
 */
export function forget(number) {
  const list = preferences();
  if (!Number.isInteger(number) || number < 1 || number > list.length) {
    throw new Error(
      list.length
        ? `There is no preference ${number}; they go from 1 to ${list.length}`
        : "There are no preferences yet",
    );
  }
  return write(list.filter((_, i) => i !== number - 1));
}

/**
 * The list as it is shown.
 * @param {string[]} list
 */
export const numbered = list =>
  list.length ? list.map((l, i) => `${i + 1}. ${l}`).join("\n") : "No preferences yet.";

/** Goes at the end of the guide, so that no video starts from zero. */
export const reminder = () =>
  preferences().length
    ? `\n\n## What this user prefers\n\nThey said it in earlier videos. Follow it unless this request says otherwise, and do not ask again.\n\n${numbered(preferences())}\n`
    : "";
