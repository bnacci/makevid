// Connecting makevid to agents, always in a home folder made for the test.
import assert from "node:assert/strict";
import {execFile, spawnSync} from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import {cp} from "node:fs/promises";
import {tmpdir} from "node:os";
import {delimiter, dirname, join} from "node:path";
import {after, test} from "node:test";
import {fileURLToPath} from "node:url";
import {ours} from "../src/install/agents.js";
import {apply, backups, valueAt, withValue} from "../src/install/files.js";
import {handshake} from "../src/install/index.js";
import {mcpb} from "../scripts/sync.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const cli = join(root, "src", "cli.js");
const win = process.platform === "win32";
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const made = [];
after(() => made.forEach(f => rmSync(f, {recursive: true, force: true, maxRetries: 5})));
/** A computer of its own: a name with spaces and accents, and only the programs the test puts there. */
function computer() {
  const base = mkdtempSync(join(tmpdir(), "makevid-install-"));
  const home = join(base, "João & família");
  const project = join(home, "meu site");
  const bin = join(home, "bin");
  made.push(base);
  for (const d of [project, bin]) mkdirSync(d, {recursive: true});
  const env = {
    HOME: home,
    USERPROFILE: home,
    APPDATA: join(home, "AppData", "Roaming"),
    LOCALAPPDATA: join(home, "AppData", "Local"),
    MAKEVID_HOME: join(home, "makevid"),
    PATH: [bin, ...(win ? [join(process.env.SystemRoot, "System32")] : ["/usr/bin", "/bin"])].join(
      delimiter,
    ),
    PATHEXT: process.env.PATHEXT,
    SystemRoot: process.env.SystemRoot,
    ComSpec: process.env.ComSpec,
    TEMP: base,
    TMPDIR: base,
    NO_COLOR: "1",
    CI: "1",
    MAKEVID_PACKAGE: `${pkg.name}@${pkg.version}`,
  };
  for (const k of Object.keys(env)) if (env[k] === undefined) delete env[k];
  const run = (...args) =>
    new Promise(done =>
      execFile(process.execPath, [cli, ...args], {cwd: project, env}, (error, stdout, stderr) =>
        done({code: error?.code ?? 0, stdout, stderr}),
      ),
    );
  const json = async (...args) => {
    const r = await run(...args, "--json");
    try {
      return JSON.parse(r.stdout);
    } catch {
      throw new Error(r.stderr + r.stdout);
    }
  };
  /** An agent's command, written in Node.js, that keeps what it was asked. */
  const program = (name, code) => {
    writeFileSync(
      join(bin, `${name}.mjs`),
      `import {appendFileSync, readFileSync, writeFileSync, existsSync} from "node:fs";const args = process.argv.slice(2), dir = ${JSON.stringify(home)};appendFileSync(dir + "/${name}.log", JSON.stringify(args) + "\\n");\n${code}`,
    );
    if (win) {
      writeFileSync(join(bin, `${name}.cmd`), `@"${process.execPath}" "%~dp0${name}.mjs" %*\r\n`);
    } else {
      writeFileSync(
        join(bin, name),
        `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/${name}.mjs" "$@"\n`,
      );
      chmodSync(join(bin, name), 0o755);
    }
  };
  const put = (file, text) => {
    mkdirSync(dirname(file), {recursive: true});
    writeFileSync(file, text);
    return file;
  };
  return {
    home,
    project,
    env,
    run,
    json,
    program,
    put,
    log: n =>
      existsSync(join(home, `${n}.log`))
        ? readFileSync(join(home, `${n}.log`), "utf8")
            .trim()
            .split("\n")
            .map(l => JSON.parse(l))
        : [],
  };
}

test("only our entry changes in a file, and it leaves no trace", () => {
  const entry = {command: "node", args: ["a b", "mcp"]};
  const path = ["mcpServers", "makevid"];
  for (const text of [
    '{\n  // mine\n  "mcpServers": {\n    "a": {"url": "https://é"}, // keep, "this"\n    /* and, this */ "b": {"command": "x"},\n  },\n  "z": 1\n}\n',
    '{\r\n\t"mcpServers": {\r\n\t\t"a": {"url": "x"} // y\r\n\t}\r\n}',
    '{"mcpServers":{"a":{"command":"x"}},"k":[1,2]}',
    '\uFEFF{\n    "mcpServers": {\n        "a": {}\n    }\n}\n',
    '{ "mcpServers": {\n    // none yet\n  } }',
  ]) {
    const next = withValue(text, path, entry);
    assert.deepEqual(valueAt(next, path), entry);
    assert.deepEqual(valueAt(next, ["mcpServers", "a"]), valueAt(text, ["mcpServers", "a"]));
    assert.equal(withValue(next, path, undefined), text);
    assert.equal(withValue(next, path, entry), next, "writing the same twice changes something");
    assert.equal(text.includes("\r\n"), !/[^\r]\n/.test(next) && next.includes("\r\n"));
  }
  for (const empty of [null, "", "{}", "{}\n", "\n", '{\n  "theme": "x"\n}']) {
    assert.deepEqual(
      valueAt(withValue(empty, ["mcp", "servers", "makevid"], entry), [
        "mcp",
        "servers",
        "makevid",
      ]),
      entry,
    );
  }
  // By hand it can be anywhere, also last.
  for (const [text, left] of [
    ['{"m": {"a": 1, "makevid": 2}}', {a: 1}],
    ['{"m": {"a": 1, // ,\n "makevid": 2 }}', {a: 1}],
    ['{"m": {"makevid": 2}}', {}],
    ['{"m": {"a": 1, "makevid": 2, "b": 3,}}', {a: 1, b: 3}],
  ]) {
    assert.deepEqual(valueAt(withValue(text, ["m", "makevid"], undefined), ["m"]), left);
  }
  for (const bad of ["{", "[]", '{"a": }', "hello"]) {
    assert.throws(
      () => withValue(bad, path, entry, "x.json"),
      /x\.json is not valid JSON, so it was not touched/,
    );
  }
});

test("what fails half way is put back", async () => {
  const {home, put} = computer();
  const before = process.env.MAKEVID_HOME;
  const file = put(join(home, "a.json"), "old");
  const fresh = join(home, "skill", "SKILL.md");
  const ran = [];
  process.env.MAKEVID_HOME = join(home, "makevid");
  try {
    const run = async (p, args) => {
      ran.push(args[0]);
      if (args[0] === "break") throw new Error("no");
    };
    await assert.rejects(
      apply(
        [
          {file, text: "new"},
          {file: fresh, text: "x"},
          {run: ["p", ["do"]], undo: ["p", ["undo"]]},
          {run: ["p", ["break"]]},
        ],
        run,
      ),
      /no\nWhat had been changed was put back/,
    );
    assert.equal(readFileSync(file, "utf8"), "old");
    assert.equal(existsSync(dirname(fresh)), false);
    assert.deepEqual(ran, ["do", "break", "undo"]);
    const [copy] = await apply([{file, text: "new"}], run);
    assert.equal(readFileSync(copy.copy, "utf8"), "old");
    assert.ok(copy.copy.startsWith(backups()));
    if (!win) {
      symlinkSync(file, join(home, "link.json"));
      await apply([{file: join(home, "link.json"), text: "through"}], run);
      assert.equal(readFileSync(file, "utf8"), "through");
    }
  } finally {
    if (before === undefined) delete process.env.MAKEVID_HOME;
    else process.env.MAKEVID_HOME = before;
  }
});

test("recognises makevid however it was registered", () => {
  for (const v of [
    {command: "makevid", args: ["mcp"]},
    {command: "cmd", args: ["/c", "makevid", "mcp"]},
    {command: "npx", args: ["-y", "@triooo/makevid@0.1.0", "mcp"]},
    {command: "npx", args: ["-y", "github:bnacci/makevid", "mcp"]},
    {command: ["node", "/x/makevid/src/cli.js", "mcp"]},
    {command: "C:\\n\\node.exe", args: ["C:\\p\\@triooo\\makevid\\src\\cli.js", "mcp"]},
  ]) {
    assert.ok(ours(v), JSON.stringify(v));
  }
  for (const v of [
    undefined,
    {},
    {url: "https://makevid"},
    {command: "makevideo", args: ["mcp"]},
    {command: "makevid", args: ["render"]},
    {command: "npx", args: ["other", "mcp"]},
  ]) {
    assert.ok(!ours(v), JSON.stringify(v));
  }
});

test("agents configured by a file: install, again, uninstall", async () => {
  const c = computer();
  const cursor = join(c.home, ".cursor", "mcp.json");
  const text =
    '{\n  "mcpServers": {\n    "other": {"command": "x", "env": {"KEY": "secret"}} // mine\n  }\n}\n';
  const all = ["claude-desktop", "cursor", "vscode", "windsurf", "cline", "opencode", "gemini"];
  c.put(cursor, text);
  const dry = await c.json("install", ...all, "--dry-run");
  assert.ok(dry.every(r => r.status === "dry-run" && r.changes.length));
  assert.equal(readFileSync(cursor, "utf8"), text);
  assert.deepEqual(readdirSync(c.home).sort(), [".cursor", "bin", "meu site"]);

  const first = await c.json("install", ...all);
  assert.deepEqual(
    first.map(r => r.status),
    all.map(() => "installed"),
    JSON.stringify(first),
  );
  const now = JSON.parse(readFileSync(cursor, "utf8").replace(" // mine", ""));
  assert.deepEqual(now.mcpServers.makevid, {command: process.execPath, args: [cli, "mcp"]});
  assert.equal(now.mcpServers.other.env.KEY, "secret");
  assert.ok(!JSON.stringify(first).includes("secret"));
  assert.match(
    readFileSync(join(c.home, ".cursor", "skills", "makevid-create-reel", "SKILL.md"), "utf8"),
    /^name: makevid-create-reel$/m,
  );
  const list = await c.json("agents");
  assert.deepEqual(
    list
      .filter(a => a.state === "installed")
      .map(a => a.id)
      .sort(),
    [...all].sort(),
  );
  // What was configured is what works.
  assert.ok(
    (await handshake([now.mcpServers.makevid.command, ...now.mcpServers.makevid.args])).includes(
      "render",
    ),
  );

  assert.ok(
    (await c.json("install", ...all)).every(r => r.status === "already there" && !r.changes.length),
  );
  assert.ok((await c.json("uninstall", "--all")).every(r => r.status === "removed"));
  assert.equal(readFileSync(cursor, "utf8"), text);
  assert.deepEqual(readdirSync(join(c.home, ".cursor", "skills")), []);
  assert.ok((await c.json("uninstall", ...all)).every(r => r.status === "nothing to remove"));
});

test("in a project, nothing depends on this computer", async () => {
  const c = computer();
  const file = join(c.project, ".mcp.json");
  c.put(file, '{"mcpServers": {"a": {"command": "x"}}}');
  const done = await c.json("install", "vscode", "roo", "cursor", "--project");
  assert.deepEqual(
    done.map(r => r.status),
    ["installed", "installed", "installed"],
  );
  for (const f of [file, join(c.project, ".roo", "mcp.json")]) {
    const t = readFileSync(f, "utf8");
    assert.ok(t.includes(`${pkg.name}@${pkg.version}`) && !t.includes(c.home) && !t.includes(root));
  }
  assert.ok(existsSync(join(c.project, ".github", "skills", "makevid-setup", "SKILL.md")));
  assert.equal(existsSync(join(c.home, ".cursor")), false);
  assert.match((await c.json("install", "codex", "--project"))[0].error, /without --project/);
  assert.match((await c.json("install", "roo"))[0].error, /with --project/);
});

test("somebody else's things are not touched", async () => {
  const c = computer();
  const cursor = c.put(
    join(c.home, ".cursor", "mcp.json"),
    '{"mcpServers": {"makevid": {"command": "other-thing"}}}',
  );
  const broken = c.put(
    join(c.home, ".cline", "data", "settings", "cline_mcp_settings.json"),
    '{"mcpServers": ',
  );
  const hand = c.put(
    join(c.home, ".copilot", "mcp-config.json"),
    '{"mcpServers": {"video": {"command": "makevid", "args": ["mcp"]}}}',
  );
  const skill = c.put(join(c.home, ".copilot", "skills", "makevid-setup", "SKILL.md"), "my own");
  const files = [cursor, broken, hand, skill];
  const before = files.map(f => readFileSync(f, "utf8"));
  const [a, b, v] = await c.json("install", "cursor", "cline", "vscode");
  assert.match(a.error, /another server named makevid/);
  assert.match(b.error, /not valid JSON, so it was not touched/);
  assert.ok(
    v.notes.some(n => /registered by hand as "video"/.test(n)) &&
      v.notes.some(n => /Kept yours/.test(n)),
  );
  await c.json("uninstall", "cursor", "cline", "vscode");
  assert.deepEqual(
    files.map(f => readFileSync(f, "utf8")),
    before,
  );
  // Paths that no longer exist are found and corrected; what the user added to the entry stays.
  writeFileSync(
    cursor,
    JSON.stringify({
      mcpServers: {
        makevid: {
          command: join(c.home, "gone", "node"),
          args: [join(c.home, "gone", "makevid", "cli.js"), "mcp"],
          env: {MAKEVID_WORKERS: "2"},
        },
      },
    }),
  );
  assert.ok(
    (await c.json("doctor")).problems.some(
      p => /no longer exists/.test(p.what) && p.fix === "makevid install cursor",
    ),
  );
  await c.json("install", "cursor");
  assert.deepEqual(JSON.parse(readFileSync(cursor, "utf8")).mcpServers.makevid, {
    command: process.execPath,
    args: [cli, "mcp"],
    env: {MAKEVID_WORKERS: "2"},
  });
});

test("OpenCode 1 and 2 keep their servers in different places", async () => {
  const c = computer();
  const file = join(c.home, ".config", "opencode", "opencode.jsonc");
  for (const [version, path] of [
    ["1.19.6", ["mcp", "makevid"]],
    ["2.0.1", ["mcp", "servers", "makevid"]],
  ]) {
    c.program("opencode", `console.log("${version}")`);
    c.put(file, "{}");
    await c.json("install", "opencode", "--mcp");
    assert.deepEqual(valueAt(readFileSync(file, "utf8"), path), {
      type: "local",
      command: [process.execPath, cli, "mcp"],
    });
  }
});

// A stand-in for the commands of Claude Code and Codex: it remembers a marketplace, a plugin and a server.
const PLUGINS = (
  list,
  fail = "nothing",
) => `const f = dir + "/state.json", s = existsSync(f) ? JSON.parse(readFileSync(f)) : {}, a = args.join(" ");
if (a.includes(${JSON.stringify(fail)})) { console.error("the network is down"); process.exit(1); }
if (a.startsWith("plugin list")) console.log(JSON.stringify(${list}));
else if (a.startsWith("plugin marketplace list")) console.log(JSON.stringify(s.market ? [{name: "bnacci"}] : []));
else { if (a.startsWith("plugin marketplace add")) s.market = args[3]; if (a.startsWith("plugin marketplace remove")) delete s.market; if (/^plugin (install|add)/.test(a)) s.plugin = 1; if (/^plugin (uninstall|remove)/.test(a)) delete s.plugin; writeFileSync(f, JSON.stringify(s)); }`;
const CLAUDE = `s.plugin ? [{id: "makevid@bnacci", scope: "user", version: "0.0.9"}] : []`;
const CODEX = `{installed: s.plugin ? [{pluginId: "makevid@bnacci", version: "0.0.9"}] : []}`;

test("plugins go through the agent's own commands", async () => {
  for (const [name, list] of [
    ["claude", CLAUDE],
    ["codex", CODEX],
  ]) {
    const c = computer();
    c.program(name, PLUGINS(list));
    assert.equal((await c.json("install", name))[0].status, "installed");
    const did = c
      .log(name)
      .map(a => a.join(" "))
      .filter(a => !a.includes("--json"));
    assert.equal(did.length, 2);
    assert.match(did[0], /^plugin marketplace add bnacci\/makevid/);
    assert.match(did[1], /^plugin (install|add) makevid@bnacci/);
    assert.equal((await c.json("install", name))[0].status, "already there");
    assert.ok((await c.json("doctor")).problems.some(p => /has makevid 0\.0\.9/.test(p.what)));
    // `update` asks npm first; without a network it says so, and here only the refresh matters.
    const again = await c.run("update", "--json", "--yes");
    if (!/could not be reached/.test(again.stderr)) {
      assert.ok(c.log(name).some(a => /^plugin (update|add) makevid@bnacci/.test(a.join(" "))));
    }
    assert.equal((await c.json("uninstall", name))[0].status, "removed");
    assert.deepEqual(JSON.parse(readFileSync(join(c.home, "state.json"), "utf8")), {});
  }
});

test("a plugin that fails leaves no marketplace, and the server that worked", async () => {
  const c = computer();
  c.put(
    join(c.home, ".claude.json"),
    '{"mcpServers": {"makevid": {"command": "makevid", "args": ["mcp"]}}}',
  );
  c.program("claude", PLUGINS(CLAUDE, "plugin install"));
  const [r] = await c.json("install", "claude");
  assert.equal(r.status, "failed");
  assert.match(r.error, /the network is down[\s\S]*put back/);
  assert.deepEqual(JSON.parse(readFileSync(join(c.home, "state.json"), "utf8")), {});
  assert.ok(!c.log("claude").some(a => a.join(" ").startsWith("mcp remove")));
});

test("the server registered by hand gives way to the plugin, and is not lost", async () => {
  const c = computer();
  const text =
    '{"mcpServers": {"makevid": {"command": "makevid", "args": ["mcp"], "env": {"MAKEVID_WORKERS": "2"}}}}';
  c.put(join(c.home, ".claude.json"), text);
  c.program("claude", PLUGINS(CLAUDE));
  const [r] = await c.json("install", "claude");
  assert.equal(r.status, "installed");
  assert.equal(c.log("claude").at(-2).join(" "), "mcp remove --scope user makevid");
  assert.equal(readFileSync(r.backups[0], "utf8"), text);
  assert.ok(r.notes.some(n => /variables of yours/.test(n)));
});

test("without a terminal it asks for names, and never waits for an answer", async () => {
  const c = computer();
  mkdirSync(join(c.home, ".cursor"));
  const r = await c.run("install");
  assert.equal(r.code, 1);
  assert.match(r.stderr, /makevid install cursor/);
  assert.match((await c.run("install", "nothing")).stderr, /There is no agent nothing/);
  assert.equal((await c.run("version")).stdout.trim(), pkg.version);
  assert.equal((await c.run("--version")).stdout.trim(), pkg.version);
  assert.match((await c.run("install", "--help")).stdout, /--dry-run/);
  assert.equal((await c.json("install", "--all"))[0].agent, "cursor");
});

test("manifests, skills and versions agree", () => {
  const r = spawnSync(process.execPath, [join(root, "scripts", "sync.mjs"), "--check"], {
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(mcpb([]).version, pkg.version);
});

test("a plugin alone finds the makevid that was installed", async () => {
  const c = computer();
  const plugin = join(c.home, "cache", "makevid");
  const before = {...process.env};
  // Not cpSync: on Windows, that of Node.js 22 gets accents wrong.
  await cp(join(root, "plugins", "makevid"), plugin, {recursive: true});
  await c.json("install", "cursor", "--mcp");
  Object.assign(process.env, c.env);
  try {
    assert.ok(
      (await handshake([process.execPath, join(plugin, "server", "launch.mjs")])).includes("guide"),
    );
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in before)) delete process.env[k];
    Object.assign(process.env, before);
  }
});
