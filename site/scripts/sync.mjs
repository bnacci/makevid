// Brings the documentation of the repository to the site.
//
//   pnpm sync           writes content/ from docs/, README.md, the schema and CHANGELOG.md,
//                       takes from translations/ what the documentation no longer says, and
//                       lists what is left to translate
//   pnpm sync --check   writes nothing, and ends with 1 if content/ is behind or a translation
//                       lost code or an address
//
// The version in package.json is copied from the files of this folder, as they are now. The
// earlier ones come from their git tags, so what they say never changes. Without the tags
// (`git fetch --tags` gets them), the copies already in content/ are kept.
import {execFileSync} from "node:child_process";
import {existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import {anchor, broken, pieces} from "../lib/translate.mjs";

const site = fileURLToPath(new URL("..", import.meta.url));
const repository = join(site, "..");
const content = join(site, "content");
const check = process.argv.includes("--check");

const git = (...args) =>
  execFileSync("git", args, {
    cwd: repository,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
const read = path => readFileSync(join(repository, path), "utf8").replaceAll("\r\n", "\n");
const committed = name => {
  const file = join(content, name);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
};

/** The part of the README about making videos, as a page. docs/ does not repeat it. */
function makingVideos(readme) {
  const from = readme.indexOf("\n## Your first video");
  const to = readme.indexOf("\n## Commands", from);
  if (from < 0 || to < 0)
    throw new Error("README.md: no part from “Your first video” to “Commands”");
  const part = readme.slice(from, to).trim();
  const here = new Set([...part.matchAll(/^## (.+)$/gm)].map(m => anchor(m[1])));
  const links = part
    .replace(/\]\((?!https?:|#|docs\/)/g, "](../")
    .replaceAll("](docs/", "](")
    .replace(/\]\(#([\w-]+)\)/g, (link, id) => (here.has(id) ? link : `](../README.md#${id})`));
  return `# Making videos\n\nWhat you can ask, what can be filmed, and the file behind each video.\n\n${links}\n`;
}

/** What a field of the schema takes, in a few words. */
function kind(field) {
  if (field.const !== undefined) return `\`${JSON.stringify(field.const)}\``;
  if (field.enum) return field.enum.map(value => `\`${value}\``).join(", ");
  const options = field.anyOf ?? field.oneOf;
  if (options) return [...new Set(options.map(kind))].join(" or ");
  if (field.type === "array") return `list of ${field.items ? kind(field.items) : "values"}`;
  if (field.type === "object") {
    const names = Object.keys(field.properties ?? {});
    return names.length ? `object: ${names.map(name => `\`${name}\``).join(", ")}` : "object";
  }
  if (field.pattern?.includes("[0-9a-fA-F]")) return "colour";
  const {minimum, maximum} = field;
  const limits = minimum !== undefined && maximum !== undefined && maximum < 1e9;
  return limits ? `${field.type}, ${minimum} to ${maximum}` : String(field.type ?? "any");
}

function fields(object, skip = []) {
  const cell = text => text.replaceAll("|", "\\|").replaceAll("\n", " ");
  const rows = Object.entries(object.properties)
    .filter(([name]) => !skip.includes(name))
    .map(([name, field]) => {
      const required = object.required?.includes(name) && field.default === undefined;
      const starts = field.default;
      const about = [
        field.description,
        starts !== undefined && typeof starts !== "object" && `Default \`${starts}\``,
      ].filter(Boolean);
      return `| \`${name}\`${required ? " (required)" : ""} | ${cell(kind(field))} | ${cell(about.join(". "))} |`;
    });
  return ["| Field | Takes | |", "| --- | --- | --- |", ...rows].join("\n");
}

/** Every field of video.json, from the schema that editors use. */
function reference(schema) {
  const {theme, music, scenes} = schema.properties;
  const kinds = scenes.items.anyOf ?? scenes.items.oneOf;
  const shared = Object.keys(kinds[0].properties).filter(
    name => name !== "type" && kinds.every(scene => name in scene.properties),
  );
  const common = {
    properties: Object.fromEntries(shared.map(name => [name, kinds[0].properties[name]])),
  };
  const title = scene => `\`${scene.properties.type.const}\``;
  return (
    [
      "# video.json reference",
      "Every field of the file behind a video. The agent writes it; this page is for when you want to change something by hand. `makevid check` finds mistakes, and [Making videos](making-videos.md#videojson) has an example.",
      "## The video",
      fields(schema, ["$schema", "theme", "music", "scenes"]),
      "Three more have fields of their own: [`theme`](#theme), with the colours, fonts and movement; [`music`](#music); and `scenes`, a list of [scenes](#fields-of-every-scene) in the order they appear, which is required.",
      "## theme",
      fields(theme),
      "## music",
      fields(music),
      "## Fields of every scene",
      fields(common),
      ...kinds.flatMap(scene => [
        `## ${title(scene)} scene`,
        ...(scene.description ? [scene.description] : []),
        fields(scene, ["type", ...shared]),
      ]),
    ].join("\n\n") + "\n"
  );
}

/** The sidebar: the tables of docs/README.md, in their order. */
function groups(index, pages) {
  const found = [];
  for (const table of index.split(/\n\n+/)) {
    const title = /^\| ([^|]+) \| *\|\n\| ---/.exec(table)?.[1];
    if (!title) continue;
    const slugs = [...table.matchAll(/\]\(([\w-]+)\.md\)/g)].map(m => m[1]);
    found.push({title, slugs: slugs.filter(slug => slug in pages)});
  }
  if (!found.length) throw new Error("docs/README.md: no table of pages found");
  const [start] = found;
  start.slugs.splice(1, 0, ...["making-videos", "video-json"].filter(slug => slug in pages));
  const listed = new Set(found.flatMap(group => group.slugs));
  const lost = Object.keys(pages).filter(slug => slug !== "index" && !listed.has(slug));
  if (lost.length) throw new Error(`docs/README.md does not list: ${lost.join(", ")}`);
  return found.map(({title, slugs}) => ({
    title,
    pages: slugs.map(slug => ({slug, title: /^# (.+)$/m.exec(pages[slug])[1]})),
  }));
}

/** The pages of one version, from its files. `list` and `get` read them. */
function collect(list, get) {
  const pages = {};
  for (const path of list) {
    const slug = /^docs\/([\w-]+)\.md$/.exec(path)?.[1];
    if (slug) pages[slug === "README" ? "index" : slug] = get(path);
  }
  pages["making-videos"] = makingVideos(get("README.md"));
  const schema = "schema/video.schema.json";
  if (list.includes(schema)) pages["video-json"] = reference(JSON.parse(get(schema)));
  return {pages, groups: groups(pages.index, pages)};
}

const newer = (a, b) => b.localeCompare(a, "en", {numeric: true});
const current = JSON.parse(read("package.json")).version;
const before = committed("versions.json");
let tags = [];
try {
  tags = git("tag", "--list", "v*", "--format=%(refname:short) %(creatordate:short)")
    .split("\n")
    .map(line => /^v(\d+\.\d+\.\d+) (\S+)$/.exec(line))
    .filter(Boolean)
    .map(([, version, date]) => ({version, date}));
} catch {
  // Not a git repository, as in a ZIP from GitHub: as if there were no tags.
}
const tagged = new Map(tags.map(tag => [tag.version, tag.date]));
const names = new Set([current, ...tagged.keys(), ...before.map(entry => entry.version)]);

const files = new Map();
const versions = [...names].sort(newer).map(version => {
  const old = before.find(entry => entry.version === version);
  const date = tagged.get(version) ?? old?.date ?? null;
  let made;
  if (version === current) {
    const docs = readdirSync(join(repository, "docs")).map(name => `docs/${name}`);
    made = collect([...docs.sort(), "schema/video.schema.json"], read);
  } else if (tagged.has(version)) {
    const tag = `v${version}`;
    const list = git("ls-tree", "-r", "--name-only", tag, "docs", "schema").trim().split("\n");
    made = collect(list, path => git("show", `${tag}:${path}`));
  } else return old;
  for (const [slug, text] of Object.entries(made.pages))
    files.set(`docs/${version}/${slug}.md`, text);
  return {version, date, groups: made.groups};
});

const changelog = read("CHANGELOG.md")
  .split(/^## /m)
  .slice(1)
  .map(part => {
    const line = part.indexOf("\n");
    return {version: part.slice(0, line).trim(), body: part.slice(line).trim()};
  });
const silent = versions.filter(({version}) => !changelog.some(entry => entry.version === version));
if (silent.length)
  throw new Error(
    `CHANGELOG.md has nothing about ${silent.map(entry => entry.version).join(", ")}`,
  );

const json = data => JSON.stringify(data, null, 2) + "\n";
files.set("changelog.json", json(changelog));
files.set("versions.json", json(versions));

// A date appears when the version gets its tag, which is not a change in the documentation.
const undated = text => text.replace(/"date": (null|"[^"]*")/g, "");
const wrong = [];
for (const [name, text] of files) {
  const file = join(content, name);
  const is = existsSync(file) ? readFileSync(file, "utf8").replaceAll("\r\n", "\n") : null;
  if (check ? is === null || undated(is) !== undated(text) : is !== text) wrong.push(name);
}
for (const {version} of versions) {
  const folder = join(content, "docs", version);
  const made = [...files.keys()].some(name => name.startsWith(`docs/${version}/`));
  if (!made || !existsSync(folder)) continue;
  for (const name of readdirSync(folder))
    if (!files.has(`docs/${version}/${name}`)) wrong.push(`docs/${version}/${name}`);
}

/** Every piece of text of the site's documentation, in reading order. */
const wanted = new Set();
for (const {version, groups} of versions)
  for (const slug of ["index", ...groups.flatMap(group => group.pages.map(page => page.slug))]) {
    const name = `docs/${version}/${slug}.md`;
    for (const piece of pieces(files.get(name) ?? readFileSync(join(content, name), "utf8")))
      wanted.add(piece);
  }
for (const {body} of changelog) for (const piece of pieces(body)) wanted.add(piece);

const translations = join(site, "translations");
const same = new Set(JSON.parse(readFileSync(join(translations, "same.json"), "utf8")));
const lost = [];
const missing = [];
for (const name of readdirSync(translations)) {
  if (name === "same.json") continue;
  const language = name.replace(".json", "");
  const file = join(translations, name);
  const before = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  const dictionary = JSON.parse(before);
  for (const [text, translated] of Object.entries(dictionary))
    if (wanted.has(text) && broken(text, translated)) lost.push(`${language}: ${translated}`);
  for (const text of wanted)
    if (!(text in dictionary) && !same.has(text)) missing.push(`${language}: ${text}`);
  const kept = [...wanted].filter(text => text in dictionary);
  const after = json(Object.fromEntries(kept.map(text => [text, dictionary[text]])));
  if (!check && after !== before) {
    writeFileSync(file, after);
    console.log(`Updated translations/${name}.`);
  }
}
if (missing.length)
  console.log(
    `Still in English, until somebody translates them in site/translations/:\n${missing.join("\n")}`,
  );
if (lost.length) {
  console.error(
    `Translations whose code or addresses are not the ones of the English text:\n${lost.join("\n")}`,
  );
  process.exitCode = 1;
}

if (check) {
  if (wrong.length) {
    console.error(
      `The site is behind the documentation. Run \`pnpm sync\` in site/:\n${wrong.join("\n")}`,
    );
    process.exit(1);
  }
  console.log(
    `The site has the documentation of ${versions.map(entry => entry.version).join(", ")}.`,
  );
} else {
  for (const name of wrong) {
    const file = join(content, name);
    if (files.has(name)) {
      mkdirSync(dirname(file), {recursive: true});
      writeFileSync(file, files.get(name));
    } else rmSync(file);
  }
  console.log(wrong.length ? `Updated:\n${wrong.join("\n")}` : "Nothing to update.");
}
