// The other videos on this computer, so that the next one is not a copy of them.
import {existsSync, readFileSync, readdirSync, statSync} from "node:fs";
import {join} from "node:path";
import {home} from "./spec.js";

/** How a last scene looks, in a word or two: two ends with the same one look alike. */
export const endOf = s => (s?.type === "end" ? `end, ${s.layout ?? "center"}` : (s?.type ?? ""));

/**
 * The last videos and the choices that make one look and sound like another.
 * @param {{folder?: string, except?: string, most?: number}} [options] `except`: the name of a project
 * @returns {{name: string, music: string, seed?: number, backdrop?: string, motion?: string, transition?: string, opens: string, ends: string}[]}
 */
export function recent({folder = home(), except, most = 5} = {}) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, {withFileTypes: true})
    .filter(d => d.isDirectory() && !d.name.startsWith(".") && d.name !== except)
    .map(d => ({name: d.name, path: join(folder, d.name, "video.json")}))
    .filter(d => existsSync(d.path))
    .map(d => ({...d, when: statSync(d.path).mtimeMs}))
    .sort((a, b) => b.when - a.when)
    .slice(0, most)
    .flatMap(({name, path}) => {
      try {
        const {music = {}, theme = {}, scenes} = JSON.parse(readFileSync(path, "utf8"));
        return [
          {
            name,
            music: music.file ? "a file" : (music.style ?? "drive"),
            seed: music.seed,
            backdrop: theme.backdrop,
            motion: theme.motion,
            transition: theme.transition,
            opens: scenes?.[0]?.type ?? "",
            ends: endOf(scenes?.at(-1)),
          },
        ];
      } catch {
        return []; // somebody is editing it
      }
    });
}

/** Goes at the end of the guide: what was made before, as facts. */
export function earlier() {
  const list = recent();
  if (!list.length) return "";
  const line = v =>
    `- ${v.name}: opens with \`${v.opens}\`, ends with \`${v.ends}\`, music \`${v.music}\`${[
      ["backdrop", v.backdrop],
      ["motion", v.motion],
      ["transition", v.transition],
    ]
      .filter(([, x]) => x)
      .map(([k, x]) => `, ${k} \`${x}\``)
      .join("")}`;
  return `\n\n## The last videos made here\n\nDo not make the next one like them, unless the user wants a series. Look above all at how they end: it is what people notice first when it repeats. What repeats because the user keeps choosing it is their taste: offer to keep it with \`preferences\`.\n\n${list.map(line).join("\n")}\n`;
}
