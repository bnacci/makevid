// The Community edition of the plugin: skills and nothing that runs, for
// directories that refuse a local MCP server. sync.mjs generates part of it;
// here is what may be in it. Run directly, it checks the folder. Passing here is not an approval: each directory runs
// its own checks and decides.
import {lstatSync, readFileSync, readdirSync} from "node:fs";
import {basename, join, posix, relative, sep} from "node:path";
import {fileURLToPath} from "node:url";
import {crc32} from "node:zlib";
import spawn from "cross-spawn";
import * as z from "zod/v4";
import {BACKDROPS, FAMILIES, GRAPHICS, Video} from "../src/spec.js";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Where it is, and the limits that a directory sets on its texts. */
export const FOLDER = "plugins/makevid-community";
export const MAX_TEXT = 500 * 1024;
export const MAX_FILE = 256 * 1024;

/** The reference that sync.mjs writes in the skills that need it. */
const SPEC = "references/video-json.md";

/** Every skill, with the files it has besides SKILL.md. What is not here is not accepted. */
export const SKILLS = {
  "app-showcase": [],
  "brand-video": [],
  "create-reel": [SPEC],
  "create-video": [SPEC, "references/captions.md", "references/editing-spec.md"],
  "edit-video": [SPEC],
  "feature-highlight": [],
  "product-demo": [SPEC],
  "release-video": [],
  storyboard: [SPEC, "references/framing.md"],
  tutorial: [],
  "video-review": [],
  "website-showcase": [],
};

/** What sync.mjs writes; the rest is written by hand. */
export const GENERATED = {
  manifest: ".claude-plugin/plugin.json",
  icon: ".claude-plugin/icon.png",
  license: "LICENSE",
  spec: Object.keys(SKILLS)
    .filter(s => SKILLS[s].includes(SPEC))
    .map(s => `skills/${s}/${SPEC}`),
};

/** Every file that may be in the folder. */
export const FILES = [
  GENERATED.manifest,
  GENERATED.icon,
  "README.md",
  GENERATED.license,
  ...Object.entries(SKILLS).flatMap(([s, more]) =>
    ["SKILL.md", ...more].map(f => `skills/${s}/${f}`),
  ),
];

/** The fields of its manifest: all of them, and no other. */
const FIELDS = [
  "name",
  "displayName",
  "version",
  "description",
  "author",
  "homepage",
  "repository",
  "license",
  "keywords",
  "icon",
  "documentationUrl",
  "supportUrl",
  "privacyPolicyUrl",
];

/** The languages that a block of code may have. None of them runs. */
const FENCES = ["", "json", "text", "srt"];

/** The only section of a skill that may speak of makevid's tools. */
const SECTION = "Recording and rendering";

/**
 * What nobody should find in a text of an edition without programs: commands and invisible
 * characters.
 */
const COMMAND =
  /\b(?:npx|npm|pnpm|yarn|bunx|deno|uvx|pipx?|brew|apt-get|curl|wget|sudo|chmod|powershell|node -e|git clone)\b/i;
const HIDDEN =
  /[\0\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]|[\u{E0000}-\u{E007F}]/u;

/** The signature of a PNG, and the parts that only have the picture. */
const PNG = Buffer.from("\x89PNG\r\n\x1a\n", "latin1");
const CHUNKS = ["IHDR", "PLTE", "tRNS", "IDAT", "IEND"];

/** The parts of a PNG, [type, bytes]. */
function* chunks(data) {
  if (!data.subarray(0, 8).equals(PNG)) throw new Error("is not a PNG");
  for (let at = 8; at < data.length;) {
    const size = 12 + (at + 12 <= data.length ? data.readUInt32BE(at) : Infinity);
    if (at + size > data.length) throw new Error("is cut");
    yield [data.toString("latin1", at + 4, at + 8), data.subarray(at, (at += size))];
  }
}
/** The same picture without texts, dates, profiles and the like. */
export const cleanPng = data =>
  Buffer.concat([
    PNG,
    ...[...chunks(data)].filter(([type]) => CHUNKS.includes(type)).map(([, chunk]) => chunk),
  ]);

/** The format of video.json for who writes it by hand, from the schema that validates it. */
export function reference() {
  // Only make sense after a recording, or are filled in by the server.
  const skip = new Set([
    "recording",
    "camera",
    "shots",
    "clicks",
    "focus",
    "font",
    "mono",
    "$schema",
  ]);
  const common = [
    "id",
    "moment",
    "graphics",
    "seconds",
    "voice",
    "leave",
    "sounds",
    "backdrop",
    "background",
    "color",
  ];
  /** @type {any} */
  const schema = z.toJSONSchema(Video, {io: "input"});
  const kind = p => {
    if (p.anyOf) {
      return p.anyOf.every(o => o.const !== undefined)
        ? p.anyOf.map(o => o.const).join(", ")
        : kind(p.anyOf[0]);
    }
    if (p.enum) return p.enum.join(", ");
    if (p.type === "object") {
      return `object: ${Object.entries(p.properties)
        .map(
          ([k, v]) =>
            `\`${k}\` (${kind(v)}${v.description ? `; ${v.description[0].toLowerCase()}${v.description.slice(1)}` : ""})`,
        )
        .join(", ")}`;
    }
    if (p.prefixItems) return p.prefixItems.map(kind).join(" and ");
    if (p.type === "array") return `list of ${p.minItems ?? 0} to ${p.maxItems}: ${kind(p.items)}`;
    if (p.type === "string") {
      return p.pattern?.includes("animations")
        ? BACKDROPS.join(", ")
        : p.pattern
          ? p.pattern.includes("hsl")
            ? "colour"
            : "letters and digits, without spaces"
          : p.maxLength
            ? `text, up to ${p.maxLength} characters`
            : "file in the project";
    }
    if (p.minimum > -1e9 && p.maximum < 1e9) return `${p.minimum} to ${p.maximum}`;
    return {integer: "whole number", number: "number", boolean: "true or false"}[p.type];
  };
  const table = o =>
    [
      "| Field | Value | What it is |",
      "| --- | --- | --- |",
      ...Object.entries(o.properties)
        .filter(
          ([k]) =>
            !skip.has(k) &&
            !["type", "theme", "music", "scenes"].includes(k) &&
            !(o.properties.type && common.includes(k)),
        )
        .map(
          ([k, p]) =>
            `| \`${k}\`${o.required?.includes(k) ? " (required)" : ""} | ${p.pattern?.startsWith("^(?:accent") ? "accent, dark, light, alert or a colour" : kind(p)}${p.default !== undefined ? `. Default ${p.default}` : ""} | ${p.description ?? ""} |`,
        ),
    ].join("\n");
  const {theme, music, scenes} = schema.properties;
  return `<!-- Generated from src/spec.js by scripts/sync.mjs. -->
# video.json

The script of a video as makevid reads it. Unknown fields are refused, so use only these. Files are paths inside the project, such as \`assets/logo.svg\`, and colours look like \`#2F6BFF\`.

## The video

${table(schema)}

## theme

${table(theme)}

## music

${table(music)}

## scenes

A list of ${scenes.minItems} to ${scenes.maxItems}. Each one has a \`type\`, and can have these (\`words\`, only the first seven):

${table({properties: Object.fromEntries(common.map(k => [k, scenes.items.oneOf[0].properties[k]]))})}

### graphics

Motion graphics over the scene, or alone in a \`graphic\`. What each \`kind\` cannot do without is in brackets. Their numbers, names and comments are true, and come from the user.

${Object.entries(FAMILIES)
  .map(
    ([family, kinds]) =>
      `- ${family}: ${kinds.map(k => `\`${k}\`${GRAPHICS[k].length ? ` (${GRAPHICS[k].join(", ")})` : ""}`).join(", ")}`,
  )
  .join("\n")}

${scenes.items.oneOf
  .filter(s => s.properties.type.const !== "animation")
  .map(s => `### ${s.properties.type.const}\n\n${s.description}.\n\n${table(s)}`)
  .join("\n\n")}

## Example

\`clip\` and \`image\` are footage the user still has to supply under those names.

\`\`\`json
${JSON.stringify(
  {
    title: "Acme Notes",
    language: "en",
    format: "vertical",
    theme: {accent: "#2F6BFF", dark: "#0E1220", light: "#F4F6FB"},
    music: {style: "bright"},
    scenes: [
      {type: "hook", seconds: 3, lines: ["Where did", "I write", "that down?"]},
      {type: "logo", seconds: 2.5, name: "Acme Notes", text: "Every note, one search away"},
      {
        type: "screen",
        seconds: 3.5,
        clip: "assets/search.mp4",
        title: "Search",
        text: "Finds words inside pictures too",
        background: "accent",
      },
      {
        type: "screen",
        seconds: 3,
        image: "assets/share.png",
        title: "Share",
        text: "A link, and it is done",
        background: "light",
      },
      {
        type: "end",
        seconds: 5,
        title: "Try it free",
        text: "Works in your browser",
        button: "acme.example",
      },
    ],
  },
  null,
  2,
)}
\`\`\`
`;
}

/** Everything in the folder, links included and not followed. */
function walk(dir, from = dir) {
  return readdirSync(dir, {withFileTypes: true}).flatMap(e =>
    e.isDirectory()
      ? walk(join(dir, e.name), from)
      : [relative(from, join(dir, e.name)).split(sep).join("/")],
  );
}

/**
 * What is wrong with a folder, and how big it is.
 * @param {string} dir
 * @param {{version: string, tools: Set<string>}} expected
 * @returns {{problems: string[], files: number, text: number, total: number}}
 */
export function validate(dir, {version, tools}) {
  const problems = [];
  const bad = (path, why) => problems.push(`${path}: ${why}`);
  const texts = {};
  const found = walk(dir);
  let text = 0;
  let total = 0;
  for (const path of FILES) if (!found.includes(path)) bad(path, "is missing");
  for (const path of found) {
    const stat = lstatSync(join(dir, path));
    if (stat.isSymbolicLink()) {
      bad(path, "is a symbolic link");
      continue;
    }
    if (!FILES.includes(path)) bad(path, "is not in the list of accepted files");
    if (!/^(?:LICENSE|.*\.(?:md|json|png))$/.test(basename(path))) {
      bad(path, "has a type that is not accepted");
    }
    if (process.platform !== "win32" && stat.mode & 0o111) bad(path, "is executable");
    const data = readFileSync(join(dir, path));
    total += data.length;
    if (path.endsWith(".png")) {
      try {
        const all = [...chunks(data)];
        const extra = all.map(([t]) => t).filter(t => !CHUNKS.includes(t));
        if (extra.length) bad(path, `has metadata: ${extra.join(", ")}`);
        if (all[0][0] !== "IHDR" || all.at(-1)[0] !== "IEND") bad(path, "is not a complete PNG");
        else if (data.readUInt32BE(16) !== data.readUInt32BE(20) || data.readUInt32BE(16) < 128) {
          bad(path, "must be square, of 128 pixels or more");
        }
      } catch (error) {
        bad(path, error.message);
      }
      continue;
    }
    text += data.length;
    if (data.length >= MAX_FILE) bad(path, `must be smaller than ${MAX_FILE / 1024} KiB`);
    let content;
    try {
      content = new TextDecoder("utf-8", {fatal: true, ignoreBOM: true}).decode(data);
    } catch {
      bad(path, "is not UTF-8");
      continue;
    }
    if (HIDDEN.test(content)) bad(path, "has a NUL or an invisible character");
    texts[path] = content;
  }
  if (text >= MAX_TEXT) {
    problems.push(`The texts add up to ${text} bytes; the limit is ${MAX_TEXT}`);
  }

  if (texts[GENERATED.manifest] !== undefined) {
    const no = why => bad(GENERATED.manifest, why);
    let m;
    try {
      m = JSON.parse(texts[GENERATED.manifest]);
    } catch {
      /* said below */
    }
    if (!m || typeof m !== "object" || Array.isArray(m)) no("is not a JSON object");
    else {
      for (const key of Object.keys(m)) {
        if (!FIELDS.includes(key)) no(`the field ${key} is not accepted`);
      }
      for (const key of FIELDS) if (!m[key]) no(`needs ${key}`);
      if (!/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(m.name)) {
        no("the name must have only lowercase letters, digits and hyphens");
      }
      if (m.version !== version) no(`is version ${m.version}, and package.json is ${version}`);
      if (m.icon !== `./${GENERATED.icon}`) no(`icon must be ./${GENERATED.icon}`);
      if (!m.author?.name || Object.keys(m.author).some(k => !["name", "url"].includes(k))) {
        no("author must have name, and at most url");
      }
      for (const url of [
        m.homepage,
        m.repository,
        m.documentationUrl,
        m.supportUrl,
        m.privacyPolicyUrl,
        m.author?.url ?? "https://",
      ]) {
        if (!/^https:\/\//.test(url)) no(`${url} is not an https address`);
      }
    }
  }
  for (const [path, content] of Object.entries(texts)) {
    if (!path.endsWith(".md")) continue;
    if (/!`|```!/.test(content)) bad(path, "has a command that runs when the skill is loaded");
    for (const [, language] of content.matchAll(
      /^ *(?:```|~~~)([^\n`]*)\n[\s\S]*?^ *(?:```|~~~) *$/gm,
    )) {
      if (!FENCES.includes(language.trim())) bad(path, `has a block of ${language.trim()}`);
    }
    const command = content.match(COMMAND);
    if (command) bad(path, `has a command: ${command[0]}`);
    for (const [, link] of content.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (
        !/^(?:https:\/\/|#)/.test(link) &&
        !found.includes(posix.join(posix.dirname(path), link))
      ) {
        bad(path, `${link} does not exist here`);
      }
    }
    for (const [, block] of content.matchAll(/^```json\n([\s\S]*?)^```/gm)) {
      try {
        const r = Video.safeParse(JSON.parse(block));
        if (!r.success) {
          bad(
            path,
            `its video.json is not valid: ${r.error.issues[0].path.join(".")} ${r.error.issues[0].message}`,
          );
        }
      } catch {
        bad(path, "has JSON that does not parse");
      }
    }
    // makevid's tools are an extra: only one section may count on them.
    const [skill, name] = path.match(/^skills\/([^/]+)\/SKILL\.md$/) ?? [];
    const parts = content.split(/^## /m);
    const extra = skill ? parts.find(p => p.startsWith(`${SECTION}\n`)) : "";
    const rest = parts.filter(p => p !== extra).join("");
    for (const [, t] of rest.matchAll(/`(\w+)`/g)) {
      if (tools.has(t)) bad(path, `counts on the tool ${t} outside "${SECTION}"`);
    }
    if (!skill) continue;
    if (!extra) bad(path, `has no section "${SECTION}"`);
    else if (!/separate/.test(extra)) {
      bad(path, `"${SECTION}" does not say that the server is installed separately`);
    }
    for (const [, t] of (extra ?? "").matchAll(/`(\w+)`/g)) {
      if (!tools.has(t)) bad(path, `there is no tool ${t}`);
    }
    const head = content.match(/^---\n([\s\S]*?)\n---\n/)?.[1];
    const fields = Object.fromEntries(
      (head ?? "").split("\n").map(l => l.match(/^([\w-]+): (.+)$/)?.slice(1) ?? [l, ""]),
    );
    if (head === undefined) {
      bad(path, "has no front matter");
      continue;
    }
    for (const key of Object.keys(fields)) {
      if (!["name", "description", "license"].includes(key)) {
        bad(path, `the front matter has "${key}", which is not accepted`);
      }
    }
    if (fields.name !== name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name.length > 64) {
      bad(path, "the name must be the folder's, in lowercase");
    }
    if (
      !fields.description ||
      fields.description.length > 1024 ||
      /: |^["'[{>|&*!%@]| #/.test(fields.description)
    ) {
      bad(path, "needs a description of up to 1024 characters, plain for YAML");
    }
    for (const file of SKILLS[name] ?? []) {
      if (!content.includes(`](${file})`)) bad(path, `does not mention ${file}`);
    }
  }
  const words =
    (texts["README.md"] ?? "").replace(/```[\s\S]*?```/g, "").match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  if (words < 40) bad("README.md", "needs at least 40 words");
  return {problems, files: found.length, text, total};
}

/** The names of the server's tools. */
export const toolNames = () =>
  new Set(
    [...readFileSync(join(root, "src/server.js"), "utf8").matchAll(/^ {2}tool\(\s*"(\w+)"/gm)].map(
      m => m[1],
    ),
  );

/**
 * A ZIP without compression, the same every time.
 * @param {Record<string, Buffer>} entries By path
 */
export function zip(entries) {
  const files = [];
  const index = [];
  let at = 0;
  for (const [path, data] of Object.entries(entries)) {
    const name = Buffer.from(path);
    const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0);
    head.writeUInt16LE(0x0800, 2);
    head.writeUInt16LE(0x21, 8); // names in UTF-8; 1 January 1980
    head.writeUInt32LE(crc32(data), 10);
    head.writeUInt32LE(data.length, 14);
    head.writeUInt32LE(data.length, 18);
    head.writeUInt16LE(name.length, 22);
    const end = Buffer.alloc(14);
    end.writeUInt32LE((0o100644 << 16) >>> 0, 6);
    end.writeUInt32LE(at, 10);
    files.push(Buffer.from("PK\x03\x04"), head, name, data);
    index.push(Buffer.from("PK\x01\x02\x14\x03"), head, end, name);
    at += 30 + name.length + data.length;
  }
  const list = Buffer.concat(index);
  const end = Buffer.alloc(18);
  const count = Object.keys(entries).length;
  end.writeUInt16LE(count, 4);
  end.writeUInt16LE(count, 6);
  end.writeUInt32LE(list.length, 8);
  end.writeUInt32LE(at, 12);
  return Buffer.concat([...files, list, Buffer.from("PK\x05\x06"), end]);
}

/** The ZIPs to upload by hand: Claude's own folder, and the same skills with OpenAI's manifest. */
export function packages(openai) {
  const dir = join(root, FOLDER);
  const read = path => readFileSync(join(dir, path));
  const shared = FILES.filter(p => !p.startsWith(".claude-plugin/"));
  return {
    "makevid-community-claude.zip": zip(Object.fromEntries(FILES.map(p => [p, read(p)]))),
    "makevid-community-openai.zip": zip({
      "plugin.json": Buffer.from(`${JSON.stringify(openai, null, 2)}\n`),
      "assets/icon.png": read(GENERATED.icon),
      ...Object.fromEntries(shared.map(p => [p, read(p)])),
    }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {version} = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const dir = join(root, FOLDER);
  const r = validate(dir, {version, tools: toolNames()});
  if (r.problems.length) {
    console.error(r.problems.join("\n"));
    process.exit(1);
  }
  console.log(
    `${FOLDER} ${version}: ${r.files} files, ${(r.total / 1024).toFixed(1)} KiB, of which ${(r.text / 1024).toFixed(1)} KiB are not images (limit ${MAX_TEXT / 1024})`,
  );
  const claude = spawn.sync(
    "claude",
    ["plugin", "validate", "--profile", "directory", "--strict", dir],
    {encoding: "utf8"},
  );
  if (claude.error) console.log("Claude Code is not installed: its validator was not run");
  else {
    console.log(claude.stdout.trim(), claude.stderr.trim());
    if (claude.status) process.exit(1);
  }
  console.log("These are local checks. The directory runs more, and decides.");
}
