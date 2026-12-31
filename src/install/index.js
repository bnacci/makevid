// `makevid install`, `uninstall`, `agents`, `doctor` and `update`.
import {spawn} from "node:child_process";
import {join} from "node:path";
import {createInterface} from "node:readline";
import {parseArgs, styleText} from "node:util";
import {AGENTS, CLI, command, pkg, portable, temporary, which} from "./agents.js";
import {apply, writeWhole} from "./files.js";
import {home} from "../spec.js";

/**
 * The options of the five commands, for parseArgs.
 * @type {import("node:util").ParseArgsConfig["options"]}
 */
const OPTIONS = {
  all: {type: "boolean"},
  global: {type: "boolean", short: "g"},
  project: {type: "boolean"},
  mcp: {type: "boolean"},
  yes: {type: "boolean", short: "y"},
  "dry-run": {type: "boolean"},
  json: {type: "boolean"},
  verbose: {type: "boolean"},
  help: {type: "boolean", short: "h"},
};

/** What each command says with --help. */
export const HELP = {
  install: `makevid install [agent…]     connects makevid to your agents

Without a name, shows the agents found and lets you choose.
Agents: ${Object.keys(AGENTS).join(", ")}

  --all        every agent found on this computer
  --project    only the folder you are in (default: --global, everywhere)
  --mcp        only the MCP server, without the plugin or the skills
  --dry-run    says what would change, and changes nothing
  --yes        no questions
  --json       the result as JSON
  --verbose    also shows the commands and the copies of what was there`,
  uninstall: `makevid uninstall [agent…]   disconnects makevid from your agents

Removes only what makevid install added. Your videos stay.
Options: --all, --project, --dry-run, --yes, --json, --verbose`,
  agents:
    "makevid agents               the agents found, and which have makevid (--project, --json)",
  doctor:
    "makevid doctor               checks makevid, its programs and every connection (--project, --json)",
  update:
    "makevid update               updates makevid and what it added to your agents (--yes, --dry-run, --json)",
};

/** Colour, only where the terminal has it. */
const paint = (style, text) => styleText(style, text, {stream: process.stderr});

/** Messages go to stderr: stdout is for results. */
const say = text => console.error(text);

/**
 * What the agents need to know about this run.
 * @returns {any}
 */
const context = o => ({
  scope: o.project ? "project" : "global",
  cwd: process.cwd(),
  run: command(process.cwd()),
  mcp: o.mcp,
  refresh: o.refresh,
});

/** This version on npm; while it is not there, the repository. */
async function source() {
  if (process.env.MAKEVID_PACKAGE) return process.env.MAKEVID_PACKAGE;
  const answer = await fetch(`https://registry.npmjs.org/${pkg.name}/${pkg.version}`, {
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  return answer?.status === 404 ? "github:bnacci/makevid" : `${pkg.name}@${pkg.version}`;
}

/** Every agent, with whether it is here and whether it has makevid. */
export async function survey(ctx) {
  return Promise.all(
    Object.entries(AGENTS).map(async ([id, a]) => {
      const fits = a.scopes.includes(ctx.scope);
      let now;
      try {
        now = fits ? await a.state(ctx) : {state: "none"};
      } catch (error) {
        now = {state: "unreadable", note: error.message};
      }
      return {id, title: a.title, found: Boolean(a.found(ctx)), fits, kind: a.kind, ...now};
    }),
  );
}

/**
 * Starts the server as an agent does, and returns its tools.
 * @param {string[]} [program] With its arguments
 * @param {number} [limit] Milliseconds. A slow machine takes a while the first time
 * @param {(tools: any[]) => any[]} [take] What to keep of the list
 * @returns {Promise<any[]>}
 */
export function handshake(
  [program, ...args] = [process.execPath, CLI, "mcp"],
  limit = 60000,
  take = list => list.map(t => t.name),
) {
  return new Promise((done, fail) => {
    const child = spawn(program, args, {stdio: ["pipe", "pipe", "pipe"], windowsHide: true});
    const send = m => child.stdin.write(`${JSON.stringify({jsonrpc: "2.0", ...m})}\n`);
    let errors = "";
    const end = (act, value) => {
      clearTimeout(late);
      act(value);
      child.stdin.end();
      setTimeout(() => child.kill(), 2000).unref();
    };
    const late = setTimeout(() => {
      end(fail, new Error("The server did not answer"));
      child.kill();
    }, limit);
    child.stdin.on("error", () => {});
    child.stderr.on("data", d => {
      errors = (errors + d).slice(-1500);
    });
    child.on("error", error => end(fail, error));
    child.on("exit", code =>
      end(fail, new Error(`The server stopped (${code}). ${errors.trim()}`)),
    );
    createInterface({input: child.stdout}).on("line", line => {
      let m;
      try {
        m = JSON.parse(line);
      } catch {
        return end(
          fail,
          new Error(`The server wrote something that is not MCP: ${line.slice(0, 200)}`),
        );
      }
      if (m.id === 1) {
        send({method: "notifications/initialized"});
        send({id: 2, method: "tools/list", params: {}});
      }
      if (m.id === 2) end(done, take(m.result.tools));
    });
    send({
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: {name: "makevid-doctor", version: pkg.version},
      },
    });
  });
}

/** A step, for people to read. */
const line = s =>
  s.run
    ? `run    ${[s.run[0], ...s.run[1]].join(" ")}`
    : `${s.text === null ? "delete" : "write "} ${s.file}`;

/**
 * Installs or uninstalls, one agent at a time. One that fails does not stop the others.
 * @param {"install" | "uninstall"} verb
 * @param {string[]} ids
 * @param {any} o The options
 */
async function change(verb, ids, o) {
  const ctx = context(o);
  const results = [];
  if (verb === "install" && portable(ctx.scope)) ctx.source = await source();
  for (const id of ids) {
    const agent = AGENTS[id];
    const result = {agent: id, title: agent.title, scope: ctx.scope};
    results.push(result);
    try {
      if (!agent.scopes.includes(ctx.scope)) {
        throw new Error(
          ctx.scope === "project"
            ? "It has no configuration per project that makevid can write; install it without --project"
            : "It can only be connected per project: run this in the project's folder with --project",
        );
      }
      const {steps, notes} = await agent[verb](ctx);
      Object.assign(result, {changes: steps.map(line), notes});
      if (o["dry-run"]) {
        result.status = "dry-run";
        continue;
      }
      const copies = await apply(steps, ctx.run);
      if (copies.length) result.backups = copies.map(c => c.copy);
      if (steps.length) {
        const after = await agent.state(ctx);
        if (
          verb === "install"
            ? !["installed", "manual"].includes(after.state)
            : after.state === "installed"
        ) {
          throw new Error(
            "The commands ended well, but the result is not there. Try makevid doctor",
          );
        }
        result.next = agent.again;
      }
      result.status = steps.length
        ? {install: ctx.refresh ? "refreshed" : "installed", uninstall: "removed"}[verb]
        : {install: "already there", uninstall: "nothing to remove"}[verb];
    } catch (error) {
      Object.assign(result, {status: "failed", error: error.message});
      process.exitCode = 1;
    }
  }
  return results;
}

/** Prints what `change` did. */
function show(results, o) {
  for (const r of results) {
    const bad = r.status === "failed";
    say(`${bad ? paint("red", "✗") : paint("green", "✓")} ${r.title}: ${r.status}`);
    if (bad) say(r.error.replace(/^/gm, "    "));
    if (o.verbose || o["dry-run"]) for (const c of r.changes ?? []) say(paint("dim", `    ${c}`));
    if (o.verbose) for (const b of r.backups ?? []) say(paint("dim", `    copy   ${b}`));
    for (const n of r.notes ?? []) say(`    ${n}`);
    if (r.next) say(`    ${r.next}`);
  }
}

/** Asks where and in which agents. */
async function choose(verb, found, o) {
  const p = await import("@clack/prompts");
  const output = process.stderr;
  const stop = value => {
    if (p.isCancel(value)) {
      p.cancel("Nothing was changed.", {output});
      process.exit(130);
    }
    return value;
  };
  p.intro("makevid", {output});
  if (verb === "install" && !o.global && !o.project) {
    o.project = stop(
      await p.select({
        message: "Where",
        output,
        options: [
          {value: false, label: "Everywhere", hint: "your user"},
          {value: true, label: "This project", hint: process.cwd()},
        ],
      }),
    );
  }
  const list = (o.project ? await survey(context(o)) : found).filter(
    a => a.fits && (verb === "install" || a.state === "installed"),
  );
  if (!list.length) {
    p.outro("makevid is not installed in any agent.", {output});
    return [];
  }
  return stop(
    await p.multiselect({
      message: verb === "install" ? "Agents to connect" : "Agents to disconnect",
      output,
      required: true,
      options: list.map(a => ({
        value: a.id,
        label: a.title,
        hint:
          [
            a.found ? "" : "not found here",
            a.state === "installed" ? "has makevid" : (a.note ?? ""),
          ]
            .filter(Boolean)
            .join(", ") || a.kind,
      })),
      initialValues:
        verb === "install" ? list.filter(a => a.found && a.state === "none").map(a => a.id) : [],
    }),
  );
}

/** `makevid install` and `makevid uninstall`. */
async function installer(verb, ids, o) {
  const strange = ids.find(i => !AGENTS[i]);
  if (strange) {
    throw new Error(`There is no agent ${strange}. Known: ${Object.keys(AGENTS).join(", ")}`);
  }
  if (o.global && o.project) throw new Error("Choose --global or --project");
  if (!ids.length) {
    const found = await survey(context(o));
    const able = found
      .filter(a => a.fits && (verb === "install" ? a.found : a.state === "installed"))
      .map(a => a.id);
    if (o.all || o.yes) ids = able;
    else if (process.stdin.isTTY && process.stderr.isTTY && !o.json && !process.env.CI) {
      ids = await choose(verb, found, o);
      if (!ids.length) return [];
    } else throw new Error(`Say which: makevid ${verb} ${able.join(" ") || "<agent>"}, or --all`);
    if (!ids.length) {
      say(
        verb === "install"
          ? `No agent was found. Name one: ${Object.keys(AGENTS).join(", ")}`
          : "makevid is not installed in any agent.",
      );
      return [];
    }
  }
  // A server that does not start is not worth connecting.
  if (verb === "install" && !o["dry-run"]) {
    await handshake();
    // Plugins are copied elsewhere, and desktop apps do not see the PATH: they look here.
    if (!temporary()) writeWhole(join(home(), ".tools", "server", "installed.txt"), `${CLI}\n`);
  }
  return change(verb, ids, o);
}

/** `makevid doctor`: everything that can be wrong, each with its fix. */
async function doctor(o) {
  const {check} = await import("../tools.js");
  const {existsSync} = await import("node:fs");
  const {ENGINE} = await import("../render.js");
  const report = {
    version: pkg.version,
    node: process.version,
    system: `${process.platform} ${process.arch}`,
    problems: [],
  };
  const wrong = (what, fix) => report.problems.push({what, fix});
  try {
    report.tools = (await handshake()).length;
  } catch (error) {
    wrong(`The MCP server does not start: ${error.message}`, "Install makevid again");
  }
  if (!existsSync(ENGINE)) wrong("Files of makevid are missing", "Install makevid again");
  const programs = await check();
  Object.assign(report, {
    ffmpeg: programs.ffmpeg,
    browser: programs.browser,
    browserPath: programs.browserPath,
    browserTried: programs.browserTried,
    optional: programs.optional,
  });
  for (const n of ["ffmpeg", "browser"]) {
    if (!programs[n]) {
      wrong(
        programs[`${n}Problem`] ?? `${n} is missing. The first video asks to install it`,
        "makevid setup",
      );
    }
  }
  if (programs.browser && process.env.MAKEVID_CHROMIUM) {
    const asked = programs.browserTried?.find(x => x.startsWith(process.env.MAKEVID_CHROMIUM));
    if (asked) {
      wrong(
        `MAKEVID_CHROMIUM does not open (${asked}). Meanwhile ${programs.browserPath} is used`,
        "Correct MAKEVID_CHROMIUM, or remove it",
      );
    }
  }
  report.agents = (await survey(context(o))).filter(a => a.found || a.state !== "none");
  for (const a of report.agents) {
    if (["conflict", "unreadable"].includes(a.state)) {
      wrong(`${a.title}: ${a.note}`, "Correct that file by hand");
    }
    if (a.state === "installed" && a.note?.startsWith("also")) {
      wrong(`${a.title}: ${a.note}`, "Remove one of the two");
    }
    if (a.broken?.length) {
      wrong(
        `${a.title} points to ${a.broken[0]}, which no longer exists`,
        a.state === "manual" ? "Correct it by hand" : `makevid install ${a.id}`,
      );
    }
    if (a.version && a.via !== "extension" && a.version !== pkg.version) {
      wrong(`${a.title} has makevid ${a.version}; this is ${pkg.version}`, "makevid update");
    }
  }
  if (report.problems.length) process.exitCode = 1;
  return report;
}

/** Whether version a is newer than version b. */
const newer = (a, b) => {
  const [x, y] = [a, b].map(v => v.split("-")[0].split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};
/** The version on npm, or null while there is none. */
async function published() {
  let answer;
  try {
    answer = await fetch(`https://registry.npmjs.org/${pkg.name}/latest`, {
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new Error("registry.npmjs.org could not be reached");
  }
  if (answer.status === 404) return null;
  if (!answer.ok) throw new Error(`registry.npmjs.org answered ${answer.status}`);
  return (await answer.json()).version;
}

/** `makevid update`: the program first, and then what it added to the agents. */
async function update(o) {
  const last = await published();
  const report = {version: pkg.version, latest: last};
  if (last && newer(last, pkg.version)) {
    const pnpm = /[\\/]\.?pnpm[\\/]/.test(CLI);
    const [program, ...args] = pnpm
      ? ["pnpm", "add", "-g", `${pkg.name}@${last}`]
      : ["npm", "install", "-g", `${pkg.name}@${last}`];
    report.command = [program, ...args].join(" ");
    let agreed = o.yes && !temporary();
    if (
      !agreed &&
      !o["dry-run"] &&
      !temporary() &&
      process.stdin.isTTY &&
      process.stderr.isTTY &&
      !o.json
    ) {
      const p = await import("@clack/prompts");
      agreed = (await p.confirm({message: `${report.command}?`, output: process.stderr})) === true;
    }
    if (!agreed) return report;
    await command(process.cwd())(program, args);
    report.updated = true;
    // The new version refreshes what it added, not this one.
    if (which("makevid")) {
      say(await command(process.cwd())("makevid", ["update", "--yes"]));
      return report;
    }
  }
  if (!o["dry-run"] && !temporary()) {
    writeWhole(join(home(), ".tools", "server", "installed.txt"), `${CLI}\n`);
  }
  const ctx = context(o);
  const installed = (await survey(ctx)).filter(a => a.state === "installed").map(a => a.id);
  report.results = await change("install", installed, {...o, refresh: true});
  return report;
}

/**
 * Runs one of the five commands.
 * @param {string} name
 * @param {string[]} args What was written after it
 */
export async function main(name, args) {
  const {values: o, positionals} = parseArgs({args, options: OPTIONS, allowPositionals: true});
  if (o.help) return console.log(HELP[name]);
  const print = value => console.log(JSON.stringify(value, null, 2));
  if (name === "install" || name === "uninstall") {
    const results = await installer(name, positionals, o);
    return o.json ? print(results) : show(results, o);
  }
  if (positionals.length) throw new Error(HELP[name]);
  if (name === "agents") {
    const list = await survey(context(o));
    if (o.json) return print(list);
    const words = {
      installed: a =>
        `has makevid (${{plugin: "plugin", extension: "extension", mcp: "MCP server"}[a.via]})`,
      manual: a => a.note,
      conflict: a => a.note,
      unreadable: a => a.note,
      none: a =>
        !a.fits
          ? o.project
            ? "only for the whole user"
            : "only per project"
          : a.found
            ? "found"
            : "not found",
    };
    for (const a of list) {
      console.log(`${a.id.padEnd(15)} ${a.title.padEnd(25)} ${words[a.state](a)}`);
    }
  } else if (name === "doctor") {
    const r = await doctor(o);
    if (o.json) return print(r);
    console.log(
      `makevid  ${r.version}\nNode.js  ${r.node}, ${r.system}\nServer   ${r.tools ? `answers, ${r.tools} tools` : "does not start"}\nffmpeg   ${r.ffmpeg ?? "missing"}\nBrowser  ${r.browser ?? "missing"}\nAgents   ${
        r.agents
          .filter(a => ["installed", "manual"].includes(a.state))
          .map(a => a.title)
          .join(", ") || "none connected; run makevid install"
      }`,
    );
    for (const p of r.problems) console.log(`\n${p.what}\n  → ${p.fix}`);
  } else if (name === "update") {
    const r = await update(o);
    if (o.json) return print(r);
    say(
      r.latest === null
        ? `${pkg.name} is not on npm yet; this is ${r.version}.`
        : r.updated
          ? `Updated to ${r.latest}.`
          : r.command
            ? `There is a new version, ${r.latest}. Run: ${r.command}`
            : `This is the latest version, ${r.version}.`,
    );
    if (r.results) show(r.results, o);
  }
}
