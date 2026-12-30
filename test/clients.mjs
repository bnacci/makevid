// makevid with the real Claude Code, Codex, Gemini CLI and OpenCode, without an
// account: installs the package from a tarball, renders a short video with it,
// connects them, asks each one whether the server answers, and disconnects.
// Everything in a temporary home.
//   node test/clients.mjs <folder with the clients in node_modules/.bin>
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import {tmpdir} from "node:os";
import {delimiter, join, resolve} from "node:path";
import {createInterface} from "node:readline";
import {fileURLToPath} from "node:url";
import spawn from "cross-spawn";
import {ffmpegPath, probe} from "../src/tools.js";

const root = fileURLToPath(new URL("..", import.meta.url));
/** How many skills the plugin has: each agent must see all of them. */
const SKILLS = readdirSync(join(root, "plugins", "makevid", "skills")).length;
const win = process.platform === "win32";
const base = realpathSync(mkdtempSync(join(tmpdir(), "makevid clients-")));
const home = join(base, "José da Silva");
const project = join(home, "projeto");
const prefix = join(base, "npm");
for (const d of [project, prefix, join(home, "AppData", "Roaming")]) {
  mkdirSync(d, {recursive: true});
}
const npm = (...args) =>
  execFileSync(
    "npm",
    args.map(a => (win ? `"${a}"` : a)),
    {cwd: root, shell: win, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"]},
  ).trim();
const tarball = npm("pack", "--silent", "--pack-destination", base).split("\n").pop();
npm("install", "--global", "--prefix", prefix, "--no-audit", "--no-fund", join(base, tarball));
const env = {
  ...process.env,
  HOME: home,
  USERPROFILE: home,
  APPDATA: join(home, "AppData", "Roaming"),
  LOCALAPPDATA: join(home, "AppData", "Local"),
  XDG_CONFIG_HOME: join(home, ".config"),
  XDG_DATA_HOME: join(home, ".local", "share"),
  MAKEVID_HOME: join(home, "makevid"),
  MAKEVID_MARKETPLACE: root,
  NO_COLOR: "1",
  GEMINI_CLI_TRUST_WORKSPACE: "true",
};
for (const k of ["CLAUDE_CONFIG_DIR", "CODEX_HOME", "COPILOT_HOME", "CLAUDECODE"]) delete env[k];
const path = Object.keys(env).find(k => k.toLowerCase() === "path");
env[path] = [
  win ? prefix : join(prefix, "bin"),
  resolve(process.argv[2], "node_modules", ".bin"),
  env[path],
].join(delimiter);
const runWith = (env, program, ...args) =>
  new Promise((done, fail) => {
    const child = spawn(program, args, {
      cwd: project,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 120000,
    });
    let text = "";
    let out = "";
    child.stdout.on("data", d => {
      text += d;
      out += d;
    });
    child.stderr.on("data", d => {
      text += d;
    });
    child.on("error", fail);
    child.on("close", code => done({code, text, out}));
  });
const run = (...command) => runWith(env, ...command);
/** Codex without a model: its server lists the MCP servers and their tools. */
const codexTools = () =>
  new Promise((done, fail) => {
    const child = spawn("codex", ["app-server"], {
      cwd: project,
      env,
      stdio: ["pipe", "pipe", "ignore"],
    });
    const send = m => child.stdin.write(`${JSON.stringify(m)}\n`);
    const late = setTimeout(() => fail(new Error("codex did not answer")), 90000);
    createInterface({input: child.stdout}).on("line", line => {
      const m = JSON.parse(line);
      if (m.id === 1) {
        send({method: "initialized"});
        send({id: 2, method: "mcpServerStatus/list", params: {}});
      }
      if (m.id === 2) {
        clearTimeout(late);
        child.stdin.end();
        child.kill();
        done(Object.keys(m.result?.data.find(s => s.name === "makevid")?.tools ?? {}));
      }
    });
    send({id: 1, method: "initialize", params: {clientInfo: {name: "makevid-test", version: "1"}}});
  });
const agents = ["claude", "codex", "gemini", "opencode"];
/** A two-second video, from the terminal, with the installed package. */
const render = async () => {
  const dir = join(env.MAKEVID_HOME, "curto");
  // The browser is looked for in the real home, where Playwright keeps it.
  const real = {
    ...process.env,
    MAKEVID_HOME: env.MAKEVID_HOME,
    MAKEVID_FFMPEG: await ffmpegPath(),
    [path]: env[path],
  };
  mkdirSync(dir, {recursive: true});
  writeFileSync(
    join(dir, "video.json"),
    JSON.stringify({
      format: "horizontal",
      music: {style: "bright"},
      scenes: [
        {type: "hook", seconds: 1, lines: ["Olá"]},
        {type: "end", seconds: 1, title: "makevid"},
      ],
    }),
  );
  for (const command of ["check", "render"]) {
    const r = await runWith(real, "makevid", command, "curto");
    assert.equal(r.code, 0, r.text);
  }
  const made = await probe(join(dir, "out", "curto.mp4"));
  assert.deepEqual(
    [made.width, made.height, Math.round(made.seconds), made.audio],
    [1920, 1080, 2, true],
  );
};
const failures = [];
const check = async (name, what) => {
  try {
    await what();
    console.log(`ok      ${name}`);
  } catch (error) {
    failures.push(name);
    console.log(`FAILED  ${name}\n${error.message}`);
  }
};
const makevid = async (...args) => {
  const r = await run("makevid", ...args, "--json");
  try {
    return JSON.parse(r.out);
  } catch {
    throw new Error(r.text);
  }
};

try {
  // Claude Code only starts servers in folders that were trusted.
  const trusted = [project, project.replaceAll("\\", "/")];
  writeFileSync(
    join(home, ".claude.json"),
    JSON.stringify({
      hasCompletedOnboarding: true,
      projects: Object.fromEntries(trusted.map(p => [p, {hasTrustDialogAccepted: true}])),
    }),
  );
  await check("the installed package renders a video", render);
  await check("makevid installs in the four", async () => {
    const r = await makevid("install", ...agents);
    assert.deepEqual(
      r.map(a => a.status),
      agents.map(() => "installed"),
      JSON.stringify(r, null, 1),
    );
  });
  await Promise.all([
    check("Claude Code: the plugin's server connects", async () => {
      const {text} = await run("claude", "mcp", "list");
      assert.match(text, /plugin:makevid:makevid.*Connected/, text);
    }),
    check(`Claude Code: ${SKILLS} skills`, async () => {
      const {text} = await run("claude", "plugin", "details", "makevid");
      assert.match(text, new RegExp(`Skills \\(${SKILLS}\\)`), text);
    }),
    check("Codex: the plugin's server answers", async () => {
      const t = await codexTools();
      assert.ok(t.includes("render") && t.includes("guide"), t.join());
    }),
    check("Gemini CLI: the server connects", async () => {
      const {text} = await run("gemini", "mcp", "list");
      assert.match(text, /makevid.*Connected/, text);
    }),
    check(`Gemini CLI: ${SKILLS} skills`, async () => {
      const {text} = await run("gemini", "skills", "list");
      assert.equal(new Set(text.match(/makevid-[a-z-]+(?= )/g)).size, SKILLS, text);
    }),
    check("OpenCode: the server connects", async () => {
      const {text} = await run("opencode", "mcp", "list");
      assert.match(text, /makevid.*connected/, text);
    }),
  ]);
  await check("installing again changes nothing", async () => {
    const r = await makevid("install", ...agents);
    assert.ok(
      r.every(a => a.status === "already there"),
      JSON.stringify(r),
    );
  });
  await check("makevid leaves the four", async () => {
    const r = await makevid("uninstall", "--all");
    assert.deepEqual(
      r.map(a => `${a.agent} ${a.status}`),
      agents.map(a => `${a} removed`),
      JSON.stringify(r),
    );
    assert.ok((await makevid("agents")).every(a => a.state === "none"));
    assert.ok(
      !/makevid/.test(
        (await run("codex", "plugin", "marketplace", "list")).out +
          (await run("claude", "plugin", "marketplace", "list")).out,
      ),
    );
  });
  if (existsSync(join(root, "dist"))) {
    await check("Gemini CLI: the extension of a release", async () => {
      const folder = join(base, "ext");
      mkdirSync(folder);
      execFileSync("tar", [
        "-xzf",
        join(root, "dist", `${process.platform}.makevid.tar.gz`),
        "-C",
        folder,
      ]);
      assert.equal((await run("gemini", "extensions", "validate", folder)).code, 0);
      const {version} = JSON.parse(readFileSync(join(folder, "gemini-extension.json"), "utf8"));
      assert.equal(version, JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version);
    });
  }
} finally {
  rmSync(base, {recursive: true, force: true, maxRetries: 8, retryDelay: 500});
}
process.exit(failures.length ? 1 : 0);
