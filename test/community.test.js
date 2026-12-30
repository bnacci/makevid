// The Community edition: what is in the repository passes, and what must not be there is refused.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import {tmpdir} from "node:os";
import {dirname, join} from "node:path";
import {after, test} from "node:test";
import {fileURLToPath} from "node:url";
import {
  FILES,
  FOLDER,
  GENERATED,
  SKILLS,
  cleanPng,
  packages,
  reference,
  toolNames,
  validate,
  zip,
} from "../scripts/community.mjs";
import {manifests, openai} from "../scripts/sync.mjs";
import {Video} from "../src/spec.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const folder = join(root, FOLDER);
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const base = mkdtempSync(join(tmpdir(), "makevid-community-"));
const look = dir => validate(dir, {version: pkg.version, tools: toolNames()});
const win = process.platform === "win32";
after(() => rmSync(base, {recursive: true, force: true, maxRetries: 5}));

test("the edition in the repository passes", () => {
  const r = look(folder);
  assert.deepEqual(r.problems, []);
  assert.equal(r.files, FILES.length);
  assert.ok(r.text < 500 * 1024);
});

test("what must not be there is refused", () => {
  let n = 0;
  const copy = () => {
    const dir = join(base, `${n++}`);
    cpSync(folder, dir, {recursive: true});
    return dir;
  };
  const put = (path, text) => dir => {
    mkdirSync(dirname(join(dir, path)), {recursive: true});
    writeFileSync(join(dir, path), text);
  };
  const change = (path, f) => dir => {
    const old = readFileSync(join(dir, path), "utf8");
    const next = f(old);
    assert.notEqual(next, old, `${path} did not change`);
    writeFileSync(join(dir, path), next);
  };
  const manifest = f =>
    change(GENERATED.manifest, t => {
      const m = JSON.parse(t);
      f(m);
      return JSON.stringify(m);
    });
  const skill = "skills/tutorial/SKILL.md";
  const add = text => change(skill, t => `${t}\n${text}\n`);
  const png = readFileSync(join(folder, GENERATED.icon));
  const cases = {
    "a server": [
      manifest(m => {
        m.mcpServers = {x: {command: "node"}};
      }),
      /field mcpServers is not accepted/,
    ],
    "a hook in the manifest": [
      manifest(m => {
        m.hooks = "./h.json";
      }),
      /field hooks is not accepted/,
    ],
    "another version": [
      manifest(m => {
        m.version = "9.9.9";
      }),
      /is version 9\.9\.9/,
    ],
    "an icon elsewhere": [
      manifest(m => {
        m.icon = "./assets/icon.png";
      }),
      /icon must be/,
    ],
    "a plain http address": [
      manifest(m => {
        m.homepage = "http://a.example";
      }),
      /not an https/,
    ],
    "a broken manifest": [put(GENERATED.manifest, "{"), /not a JSON object/],
    "a script": [put("skills/tutorial/scripts/run.sh", "echo"), /run\.sh: is not in the list/],
    JavaScript: [put("server/launch.mjs", "1"), /launch\.mjs: has a type/],
    "MCP configuration": [put(".mcp.json", "{}"), /\.mcp\.json: is not in the list/],
    "Codex and Gemini": [
      dir => {
        put("plugin.json", "{}")(dir);
        put("gemini-extension.json", "{}")(dir);
      },
      /plugin\.json: is not[^]*gemini-extension|gemini-extension\.json: is not[^]*plugin\.json: is not/,
    ],
    dependencies: [
      dir => {
        put("package.json", "{}")(dir);
        put("node_modules/a/index.js", "")(dir);
        put("pnpm-lock.yaml", "")(dir);
      },
      /package\.json: is not/,
    ],
    "instructions for agents": [put("AGENTS.md", "x"), /AGENTS\.md: is not/],
    "a skill that is not listed": [
      put("skills/setup/SKILL.md", "x"),
      /skills\/setup\/SKILL\.md: is not/,
    ],
    "a file that is missing": [dir => rmSync(join(dir, "LICENSE")), /LICENSE: is missing/],
    "another spelling": [
      dir => {
        renameSync(join(dir, skill), join(dir, "skills/tutorial/t"));
        renameSync(join(dir, "skills/tutorial/t"), join(dir, "skills/tutorial/skill.md"));
      },
      /SKILL\.md: is missing/,
    ],
    "a command when loading": [add("!`date`"), /runs when the skill is loaded/],
    "a block of shell": [add("```sh\nls\n```"), /has a block of sh/],
    "a shell command in the text": [add("Use npx something."), /has a command: npx/],
    "permissions in the front matter": [
      change(skill, t => t.replace("license:", "allowed-tools: Bash\nlicense:")),
      /"allowed-tools", which is not accepted/,
    ],
    "no front matter": [change(skill, t => t.replace("---\n", "")), /has no front matter/],
    "another name": [
      change(skill, t => t.replace("name: tutorial", "name: Tutorial")),
      /must be the folder's/,
    ],
    "a description that YAML breaks": [
      change(skill, t => t.replace("description: ", "description: a: ")),
      /plain for YAML/,
    ],
    "a tool taken for granted": [
      change(skill, t => t.replace("## Steps", "## Steps\n\nCall `render`.")),
      /counts on the tool render/,
    ],
    "a tool that does not exist": [
      change(skill, t => t.replace("`render`", "`publish`")),
      /there is no tool publish/,
    ],
    "silence about the server": [
      change(skill, t => t.replace("## Recording and rendering", "## Other")),
      /has no section/,
    ],
    "a link that leads nowhere": [add("[x](../../../src/cli.js)"), /cli\.js does not exist here/],
    "a video.json that makevid refuses": [
      add('```json\n{"scenes": [{"type": "magic"}]}\n```'),
      /video\.json is not valid/,
    ],
    "a NUL": [add("a\0b"), /NUL or an invisible/],
    "an invisible character": [add("a\u200Bb"), /NUL or an invisible/],
    "another encoding": [put(skill, Buffer.from([0x63, 0xe9])), /is not UTF-8/],
    "too much": [
      put("README.md", "word ".repeat(110_000)),
      /smaller than 256 KiB[^]*the limit is 512000/,
    ],
    "a short README": [put("README.md", "Hello"), /at least 40 words/],
    "something that is not a picture": [put(GENERATED.icon, "MZ"), /is not a PNG/],
    "a picture with metadata": [
      put(
        GENERATED.icon,
        Buffer.concat([
          png.subarray(0, 33),
          Buffer.from([0, 0, 0, 1]),
          Buffer.from("tEXtA\0\0\0\0"),
          png.subarray(33),
        ]),
      ),
      /has metadata: tEXt/,
    ],
    "a picture with something after it": [
      put(GENERATED.icon, Buffer.concat([png, Buffer.from("PK\x03\x04 a hidden archive")])),
      /icon\.png: (?:is cut|has metadata|is not)/,
    ],
    ...(win
      ? {}
      : {
          "a link to outside": [
            dir => {
              rmSync(join(dir, "README.md"));
              symlinkSync(join(root, "README.md"), join(dir, "README.md"));
            },
            /README\.md: is a symbolic link/,
          ],
          "an executable": [
            dir => chmodSync(join(dir, "README.md"), 0o755),
            /README\.md: is executable/,
          ],
        }),
  };
  for (const [name, [spoil, expected]] of Object.entries(cases)) {
    const dir = copy();
    spoil(dir);
    assert.match(look(dir).problems.join("\n"), expected, name);
  }
});

test("the reference of video.json is the real one", () => {
  const text = reference();
  const example = JSON.parse(text.match(/```json\n([^]*?)```/)[1]);
  assert.ok(Video.safeParse(example).success);
  for (const type of ["hook", "logo", "screen", "image", "text", "words", "end"]) {
    assert.match(text, new RegExp(`^### ${type}$`, "m"));
  }
  assert.doesNotMatch(text, /undefined|null|\[object/);
});

test("pictures lose their metadata and nothing else", () => {
  const png = readFileSync(join(folder, GENERATED.icon));
  const dirty = Buffer.concat([
    png.subarray(0, 33),
    Buffer.from([0, 0, 0, 1]),
    Buffer.from("tEXtA\0\0\0\0"),
    png.subarray(33),
  ]);
  assert.deepEqual(cleanPng(dirty), png);
});

test("the marketplace and npm still give the full plugin, and only that", () => {
  const market = manifests[".claude-plugin/marketplace.json"];
  assert.equal(market.name, "bnacci");
  assert.deepEqual(
    market.plugins.map(p => [p.name, p.source]),
    [["makevid", "./plugins/makevid"]],
  );
  assert.ok(manifests["plugins/makevid/.claude-plugin/plugin.json"].mcpServers.makevid);
  assert.ok(pkg.files.includes("plugins/makevid") && !pkg.files.includes("plugins"));
});

test("the manifests for other directories follow their limits", () => {
  const server = manifests["server.json"];
  const cursor = manifests["plugins/makevid/.cursor-plugin/plugin.json"];
  assert.equal(server.name, pkg.mcpName);
  assert.ok(server.description.length <= 100);
  assert.deepEqual(
    [server.version, server.packages[0].version, server.packages[0].identifier],
    [pkg.version, pkg.version, pkg.name],
  );
  assert.match(cursor.mcpServers.makevid.args[0], /^\$\{CURSOR_PLUGIN_ROOT\}\//);
  for (const ui of [
    openai.extensions["com.openai"].interface,
    manifests["plugins/makevid/plugin.json"].extensions["com.openai"].interface,
  ]) {
    assert.ok(ui.displayName.length <= 30 && ui.shortDescription.length <= 30, ui.shortDescription);
    assert.ok(ui.defaultPrompt.length <= 3 && ui.defaultPrompt.every(p => p.length <= 128));
  }
  assert.equal(openai.mcpServers, undefined);
});

test(
  "the ZIPs open, are always the same and have no server",
  {
    skip: spawnSync("tar", ["--version"], {encoding: "utf8"}).stdout?.includes("bsdtar")
      ? false
      : spawnSync("unzip", ["-v"]).error && "needs unzip or bsdtar",
  },
  () => {
    for (const [name, data] of Object.entries(packages(openai))) {
      assert.deepEqual(packages(openai)[name], data);
      const file = join(base, name);
      const dir = join(base, `${name}-out`);
      writeFileSync(file, data);
      mkdirSync(dir);
      const unzip = spawnSync("unzip", ["-q", file, "-d", dir]);
      const r = unzip.error ? spawnSync("tar", ["-xf", file, "-C", dir]) : unzip;
      assert.equal(r.status, 0, `${r.stderr}`);
      if (name.includes("claude")) assert.deepEqual(look(dir).problems, []);
      else {
        assert.deepEqual(JSON.parse(readFileSync(join(dir, "plugin.json"), "utf8")), openai);
        for (const s of Object.keys(SKILLS)) {
          assert.deepEqual(
            readFileSync(join(dir, "skills", s, "SKILL.md")),
            readFileSync(join(folder, "skills", s, "SKILL.md")),
          );
        }
      }
    }
    assert.equal(zip({}).length, 22);
  },
);
