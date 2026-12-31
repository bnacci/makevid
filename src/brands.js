// The identity of a brand, for all its videos: colours, fonts, logo, how it speaks and what it
// never says. Each one is a folder in ~/makevid/.brands, with its files.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import {basename, join} from "node:path";
import {home, Name} from "./spec.js";
import {chosen, keep} from "./style.js";

const root = () => join(home(), ".brands");
const folder = name => join(root(), Name.parse(name));

/** The names of the brands that are kept. */
export const brands = () =>
  existsSync(root())
    ? readdirSync(root()).filter(n => existsSync(join(root(), n, "brand.json")))
    : [];

/**
 * A brand, with the paths of its files inside its folder.
 * @param {string} name
 * @returns {{name: string, style: any, tone?: string, says: string[], avoids: string[]}}
 */
export function brandOf(name) {
  const file = join(folder(name), "brand.json");
  if (!existsSync(file)) {
    throw new Error(`There is no brand "${name}". There are: ${brands().join(", ") || "none yet"}`);
  }
  return {name, says: [], avoids: [], ...JSON.parse(readFileSync(file, "utf8"))};
}

/** What a brand never says. Nothing if it is not on this computer: the project may have travelled. */
export const avoided = name => {
  try {
    return brandOf(name).avoids;
  } catch {
    return [];
  }
};

/** A style with each of its files copied from one folder to another by `move`. */
const moved = (style, move) =>
  Object.fromEntries(
    Object.entries(style).map(([key, value]) => {
      if (["logo", "pointer"].includes(key)) return [key, move(value)];
      if (["font", "mono"].includes(key)) {
        return [
          key,
          Array.isArray(value)
            ? value.map(f => ({...f, file: move(f.file)}))
            : /[\\/]/.test(value)
              ? move(value)
              : value,
        ];
      }
      return [key, value];
    }),
  );

/**
 * Keeps the identity of a project as a brand, or changes one. What is not given stays.
 * @param {string} name
 * @param {string | null} dir The project whose colours, fonts and logo are taken
 * @param {{tone?: string, says?: string[], avoids?: string[]}} [more]
 */
export function saveBrand(name, dir, more = {}) {
  const to = folder(name);
  const now = existsSync(join(to, "brand.json")) ? brandOf(name) : {style: {}};
  mkdirSync(to, {recursive: true});
  let style = now.style;
  if (dir) {
    const script = join(dir, "video.json");
    const theme = existsSync(script) ? (JSON.parse(readFileSync(script, "utf8")).theme ?? {}) : {};
    // The look of one video, such as its transitions, is not the identity of the brand.
    const own = Object.fromEntries(
      ["accent", "dark", "light", "alert", "logo", "font", "mono", "pointer"]
        .map(k => [k, chosen(dir)[k] ?? theme[k]])
        .filter(([, v]) => v !== undefined),
    );
    style = {
      ...style,
      ...moved(own, file => {
        if (!existsSync(join(dir, file))) throw new Error(`${file} does not exist in the project`);
        copyFileSync(join(dir, file), join(to, basename(file)));
        return basename(file);
      }),
    };
  }
  const given = Object.fromEntries(Object.entries(more).filter(([, v]) => v !== undefined));
  const {name: _, ...kept} = /** @type {any} */ (now);
  const data = {...kept, ...given, style};
  writeFileSync(join(to, "brand.json"), JSON.stringify(data, null, 2) + "\n");
  return brandOf(name);
}

/**
 * Gives a project the identity of a brand, as if the user had chosen it there.
 * @param {string} name
 * @param {string} dir
 * @returns {any} The style, with paths of the project
 */
export function useBrand(name, dir) {
  const {style} = brandOf(name);
  mkdirSync(join(dir, "assets"), {recursive: true});
  const own = moved(style, file => {
    // `move` also gets values that are not files of the brand, such as the name of a font.
    if (!existsSync(join(folder(name), file))) throw new Error(`${file} is missing in the brand`);
    copyFileSync(join(folder(name), file), join(dir, "assets", file));
    return `assets/${file}`;
  });
  const all = {...chosen(dir), ...own};
  keep(dir, all);
  return all;
}

/** A brand in words. */
export const describeBrand = b =>
  [
    `${b.name}: ${JSON.stringify(b.style)}`,
    b.tone && `Speaks: ${b.tone}`,
    b.says.length && `Says: ${b.says.join(", ")}`,
    b.avoids.length && `Never says: ${b.avoids.join(", ")}`,
  ]
    .filter(Boolean)
    .join("\n");
