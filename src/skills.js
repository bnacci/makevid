// The skills that every video needs. Agents with plugins find them in their list;
// `guide` gives them to all the others, so that nobody depends on having chosen them.
import {readFileSync} from "node:fs";

/** Folders in plugins/makevid/skills. */
export const ALWAYS = ["unslop", "on-track", "save-tokens"];

/**
 * A skill without its front matter.
 * @param {string} name
 */
export const body = name =>
  readFileSync(new URL(`../plugins/makevid/skills/${name}/SKILL.md`, import.meta.url), "utf8")
    .replace(/^---\n[\s\S]*?\n---\n+/, "")
    .trim();

/** The three together, as `guide` adds them to its text. */
export const always = () =>
  `\n\n---\n\nThe three skills below hold for every video. If you have already read them in this conversation, go on.\n\n${ALWAYS.map(n => body(n).replace(/^#/gm, "##")).join("\n\n")}\n`;
