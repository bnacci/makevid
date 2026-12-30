// Writes every manifest from package.json, so that version, texts and links
// have one source. With --check, only says whether something is out of date;
// with --community, also packs that edition in dist/, for uploading by hand.
import {ALWAYS} from "../src/skills.js";
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import {jsonSchema} from "../src/spec.js";
import {
  FOLDER,
  GENERATED,
  cleanPng,
  packages,
  reference,
  toolNames,
  validate,
} from "./community.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const check = process.argv.includes("--check");
const repository = pkg.repository.url.replace(/^git\+|\.git$/g, "");
const author = {name: pkg.author, url: "https://github.com/bnacci"};
const short = "Give your AI agent a video studio";
const long =
  "Makes promo videos, reels, demos and tutorials of your website or app. The agent opens the real product, records it, writes the script and renders an MP4 with moving camera, 3D frames, titles and original music. Everything runs on your computer: no account, no key, no telemetry.";
const prompts = [
  "Make a promo video of my website",
  "Make a 20-second reel of the new features",
  "Record localhost:3000 and make a demo",
];

/** What the manifests of the full plugin share. */
const base = {
  name: "makevid",
  version: pkg.version,
  description: `${short}: ${long}`,
  author,
  homepage: pkg.homepage,
  repository,
  license: pkg.license,
  keywords: pkg.keywords,
};
// The Community edition has no server, so its texts promise none of what needs it.
const plan =
  "Plans and reviews videos of your website or app: scripts, storyboards, shot lists, captions, posts and editing specs, and notes on footage you share. It writes text and video.json files. Recording and MP4 rendering are not included: they need the makevid MCP server, installed separately.";
const planned = {
  name: "makevid-community",
  displayName: "Makevid Community",
  version: pkg.version,
  description: plan,
  author,
  homepage: `${repository}/tree/main/${FOLDER}`,
  repository,
  license: pkg.license,
  keywords: [
    "video",
    "storyboard",
    "script",
    "reels",
    "captions",
    "product-demo",
    "video-review",
    "social-media",
  ],
};
const privacy = `${repository}/blob/main/docs/privacy.md`;
const schemaPath = "schema/video.schema.json";

/**
 * The command that starts the server. Each agent has its own variable for the plugin's folder.
 */
const server = variable => ({command: "node", args: [`\${${variable}}/server/launch.mjs`]});

/** Every generated JSON file, by path. */
export const manifests = {
  // Claude Code
  ".claude-plugin/marketplace.json": {
    name: "bnacci",
    description: "makevid: videos made by your AI agent",
    owner: author,
    plugins: [
      {name: "makevid", source: "./plugins/makevid", description: short, category: "media"},
    ],
  },
  "plugins/makevid/.claude-plugin/plugin.json": {
    ...base,
    displayName: "Makevid",
    icon: "./assets/icon-512.png",
    documentationUrl: `${repository}#readme`,
    supportUrl: pkg.bugs.url,
    privacyPolicyUrl: privacy,
    mcpServers: {makevid: server("CLAUDE_PLUGIN_ROOT")},
  },
  // The one for Claude's directory. Not in the marketplace above, which gives the full one.
  [`${FOLDER}/${GENERATED.manifest}`]: {
    ...planned,
    icon: `./${GENERATED.icon}`,
    documentationUrl: `${repository}/blob/main/docs/claude-directory.md`,
    supportUrl: pkg.bugs.url,
    privacyPolicyUrl: privacy,
  },
  // Cursor, which does not know the standard's variable for the plugin's folder
  ".cursor-plugin/marketplace.json": {
    name: "bnacci",
    owner: {name: author.name},
    metadata: {description: short},
    plugins: [{name: "makevid", source: "plugins/makevid", description: short}],
  },
  "plugins/makevid/.cursor-plugin/plugin.json": {
    ...base,
    author: {name: author.name},
    logo: "assets/icon-512.png",
    mcpServers: {makevid: server("CURSOR_PLUGIN_ROOT")},
  },
  // The MCP Registry, and the galleries that read it
  "server.json": {
    $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
    name: pkg.mcpName,
    title: "Makevid",
    description:
      "Films your website or app and renders promo videos, reels and demos on your computer.",
    version: pkg.version,
    repository: {url: repository, source: "github"},
    websiteUrl: pkg.homepage,
    icons: [
      {
        src: `https://raw.githubusercontent.com/bnacci/makevid/main/branding/makevid-icon-512.png`,
        mimeType: "image/png",
        sizes: ["512x512"],
      },
    ],
    packages: [
      {
        registryType: "npm",
        identifier: pkg.name,
        version: pkg.version,
        runtimeHint: "npx",
        transport: {type: "stdio"},
        packageArguments: [{type: "positional", value: "mcp"}],
      },
    ],
  },
  // Codex, and any other that follows the Agent Plugins standard
  ".agents/plugins/marketplace.json": {
    name: "bnacci",
    interface: {displayName: "Makevid"},
    plugins: [
      {
        name: "makevid",
        source: {source: "local", path: "./plugins/makevid"},
        policy: {installation: "AVAILABLE", authentication: "ON_INSTALL"},
        category: "Creativity",
      },
    ],
  },
  "plugins/makevid/plugin.json": {
    $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    ...base,
    extensions: {
      "com.openai": {
        onboardingSkill: "./skills/setup/SKILL.md",
        interface: {
          displayName: "Makevid",
          shortDescription: "A video studio for your agent",
          longDescription: long,
          developerName: author.name,
          category: "Creativity",
          capabilities: ["Read", "Write"],
          websiteURL: repository,
          supportURL: pkg.bugs.url,
          privacyPolicyURL: privacy,
          defaultPrompt: prompts,
          brandColor: "#2F6BFF",
          composerIcon: "./assets/icon-128.png",
          logo: "./assets/icon-512.png",
        },
      },
    },
  },
  "plugins/makevid/mcp.json": {
    $schema: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
    mcpServers: {makevid: {type: "stdio", ...server("PLUGIN_ROOT")}},
  },
  // Gemini CLI
  "plugins/makevid/gemini-extension.json": {
    name: "makevid",
    version: pkg.version,
    description: short,
    mcpServers: {makevid: server("extensionPath")},
  },
};
/** The Community edition for OpenAI's directory. Only goes into the ZIP; see community.mjs. */
export const openai = (({displayName, ...rest}) => ({
  $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  ...rest,
  extensions: {
    "com.openai": {
      interface: {
        displayName,
        shortDescription: "Plan and review product videos",
        longDescription: plan,
        developerName: author.name,
        category: "Creativity",
        capabilities: ["Read", "Write"],
        websiteURL: repository,
        supportURL: pkg.bugs.url,
        privacyPolicyURL: privacy,
        defaultPrompt: [
          "Plan a 20-second reel of my app's new search",
          "Write a storyboard for a product demo",
          "Review these frames of my video before I post it",
        ],
        brandColor: "#2F6BFF",
        composerIcon: "./assets/icon.png",
        logo: "./assets/icon.png",
      },
    },
  },
}))(planned);
/** Claude Desktop. Only goes into the bundle; see bundle.mjs. */
export const mcpb = tools => ({
  manifest_version: "0.3",
  name: "makevid",
  display_name: "Makevid",
  version: pkg.version,
  description: short,
  long_description: long,
  author,
  repository: {type: "git", url: repository},
  homepage: pkg.homepage,
  documentation: `${repository}#readme`,
  support: pkg.bugs.url,
  icon: "icon.png",
  license: pkg.license,
  keywords: pkg.keywords,
  tools,
  server: {
    type: "node",
    entry_point: "src/cli.js",
    mcp_config: {command: "node", args: ["${__dirname}/src/cli.js", "mcp"]},
  },
  compatibility: {platforms: ["darwin", "win32", "linux"], runtimes: {node: pkg.engines.node}},
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  /** @type {[string, Buffer][]} */
  const files = Object.entries(manifests).map(([path, value]) => [
    path,
    Buffer.from(`${JSON.stringify(value, null, 2)}\n`),
  ]);
  for (const [to, from] of [
    ["icon.svg", "makevid-icon.svg"],
    ...[128, 256, 512].map(n => [`icon-${n}.png`, `makevid-icon-${n}.png`]),
    ["logo-light.svg", "makevid-logo-light.svg"],
    ["logo-dark.svg", "makevid-logo-dark.svg"],
  ]) {
    files.push([`plugins/makevid/assets/${to}`, readFileSync(join(root, "branding", from))]);
  }
  for (const path of ["plugins/makevid/LICENSE", `${FOLDER}/${GENERATED.license}`]) {
    files.push([path, readFileSync(join(root, "LICENSE"))]);
  }
  files.push([schemaPath, Buffer.from(`${JSON.stringify(jsonSchema(), null, 2)}\n`)]);
  files.push([
    `${FOLDER}/${GENERATED.icon}`,
    cleanPng(readFileSync(join(root, "branding/makevid-icon-512.png"))),
  ]);
  for (const p of GENERATED.spec) files.push([`${FOLDER}/${p}`, Buffer.from(reference())]);
  const old = files
    .filter(
      ([path, data]) =>
        !existsSync(join(root, path)) || !readFileSync(join(root, path)).equals(data),
    )
    .map(([path]) => path);
  const problems = [];
  if (check) problems.push(...old.map(p => `${p} is out of date: run pnpm sync`));
  else {
    for (const [path, data] of files.filter(([p]) => old.includes(p))) {
      mkdirSync(dirname(join(root, path)), {recursive: true});
      writeFileSync(join(root, path), data);
      console.log(path);
    }
  }

  // Skills: the limits of agentskills.io, and only tools that exist.
  const tools = toolNames();
  const skills = join(root, "plugins/makevid/skills");
  for (const name of readdirSync(skills)) {
    const text = readFileSync(join(skills, name, "SKILL.md"), "utf8");
    const head = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
    const field = k => head.match(new RegExp(`^${k}: (.*)$`, "m"))?.[1];
    const bad = why => problems.push(`skills/${name}: ${why}`);
    if (field("name") !== name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 56) {
      bad("the name must be the folder's, in lowercase");
    }
    if (
      !field("description") ||
      field("description").length > 1024 ||
      /: |^["'[{]/.test(field("description"))
    ) {
      bad("needs a description of up to 1024 characters, plain for YAML");
    }
    if (!/^ {2}source: makevid$/m.test(head)) {
      bad("needs metadata.source: makevid, which uninstall looks for");
    }
    if (!ALWAYS.includes(name)) {
      for (const part of [
        "When to use",
        "Steps",
        "Preferences",
        "If something fails",
        "Before delivering",
        "Examples",
        "Safety",
      ]) {
        if (!text.includes(`\n## ${part}\n`)) bad(`has no section "${part}"`);
      }
    }
    const listed =
      text
        .match(/^Tools: (.*)$/m)?.[1]
        .match(/`(\w+)`/g)
        ?.map(t => t.slice(1, -1)) ?? [];
    if (ALWAYS.includes(name) && text.length > 5000) {
      bad("is read in every video: keep it under 5000 characters");
    }
    if (!listed.length) bad("has no line with its tools");
    for (const t of listed) if (!tools.has(t)) bad(`there is no tool ${t}`);
  }
  problems.push(
    ...validate(join(root, FOLDER), {version: pkg.version, tools}).problems.map(
      p => `${FOLDER}/${p}`,
    ),
  );
  if (!readFileSync(join(root, "CHANGELOG.md"), "utf8").includes(`## ${pkg.version}`)) {
    problems.push(`CHANGELOG.md has no section for ${pkg.version}`);
  }
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  } else if (process.argv.includes("--community")) {
    mkdirSync(join(root, "dist"), {recursive: true});
    for (const [name, data] of Object.entries(packages(openai))) {
      writeFileSync(join(root, "dist", name), data);
      console.log(`dist/${name}`);
    }
  } else if (check) console.log(`Everything agrees with ${pkg.name} ${pkg.version}`);
}
