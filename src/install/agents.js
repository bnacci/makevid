// The agents makevid connects to: how each is found, and what connecting it
// means. Formats and places come from each agent's own documentation; docs/
// says which were tried with the real program.
import {existsSync, readFileSync, readdirSync, statSync} from "node:fs";
import {homedir} from "node:os";
import {delimiter, isAbsolute, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import spawn from "cross-spawn";
import {backups, read, valueAt, withValue} from "./files.js";

/** Folders and files of this copy of makevid. */
export const ROOT = fileURLToPath(new URL("../..", import.meta.url));
export const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
export const PLUGIN = join(ROOT, "plugins", "makevid");
export const CLI = join(ROOT, "src", "cli.js");

// The plugin and its marketplace, as Claude Code and Codex call them.
const ID = "makevid@bnacci";
const MARKET = "bnacci";
const market = () => process.env.MAKEVID_MARKETPLACE || "bnacci/makevid";
const win = process.platform === "win32";

// Places: the home folder, ~/.config and %APPDATA%.
const at = (...p) => join(homedir(), ...p);
const config = (...p) => join(process.env.XDG_CONFIG_HOME || at(".config"), ...p);
const appdata = (...p) => join(process.env.APPDATA || at("AppData", "Roaming"), ...p);

/** Full path of a program, or null. */
export function which(name) {
  const ends = win ? (process.env.PATHEXT || ".EXE;.CMD;.BAT").split(";") : [""];
  for (const folder of (process.env.PATH ?? process.env.Path ?? "").split(delimiter)) {
    if (isAbsolute(folder)) {
      for (const end of ends) {
        const path = join(folder, name + end);
        try {
          if (statSync(path).isFile() && (win || statSync(path).mode & 0o111)) return path;
        } catch {
          /* the next one */
        }
      }
    }
  }
  return null;
}

/**
 * Runs an agent's own command. `cross-spawn` quotes for the .cmd files of Windows.
 * @param {string} cwd
 * @returns {(program: string, args: string[]) => Promise<string>}
 */
export const command = cwd => (program, args) =>
  new Promise((done, fail) => {
    const child = spawn(program, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      timeout: 180000,
    });
    let out = "";
    let err = "";
    child.stdout.on("data", d => {
      out += d;
    });
    child.stderr.on("data", d => {
      err += d;
    });
    child.on("error", error =>
      fail(error.code === "ENOENT" ? new Error(`${program} was not found`) : error),
    );
    child.on("close", code =>
      code
        ? fail(
            new Error(
              `${[program, ...args].join(" ")}\n${(err || out).trim().split("\n").slice(-6).join("\n") || `ended with ${code}`}`,
            ),
          )
        : done(out),
    );
  });

/** Run through npx or dlx, this copy is temporary and nothing can point to it. */
export const temporary = () => /[\\/](_npx|dlx|dlx-[^\\/]+|bunx-[^\\/]+)[\\/]/.test(CLI);
/** Whether what is written has to work without this copy: a project's file is shared by several people. */
export const portable = scope => scope === "project" || temporary();
/** What an agent runs. `ctx.source` is where npx finds makevid. */
function entry(ctx) {
  if (!portable(ctx.scope)) return {command: process.execPath, args: [CLI, "mcp"]};
  const args = ["-y", ctx.source, "mcp"];
  return win ? {command: "cmd", args: ["/c", "npx", ...args]} : {command: "npx", args};
}
/** Whether a server somebody registered is makevid, by whatever way it was installed. */
export function ours(value) {
  const words = [value?.command ?? [], value?.args ?? []].flat().map(String);
  return words.at(-1) === "mcp" && words.some(w => /(^|[\\/@:+])makevid(\.cmd|[\\/@#]|$)/i.test(w));
}
/** Paths in an entry that no longer exist, after an update of Node.js or makevid. */
const gone = value =>
  [value?.command ?? [], value?.args ?? []]
    .flat()
    .filter(
      w => typeof w === "string" && isAbsolute(w) && !(win && w.startsWith("/")) && !existsSync(w),
    );

/** In the front matter of our skills. Only a file that has it is ever replaced or removed. */
const MARK = /^ {2}source: makevid\r?$/m;

/** The skills of the plugin. */
export const skillNames = () =>
  readdirSync(join(PLUGIN, "skills")).filter(n =>
    existsSync(join(PLUGIN, "skills", n, "SKILL.md")),
  );
/** Outside a plugin there is no `makevid:` before the names, so they say it themselves. */
const skillFiles = folder =>
  skillNames().map(n => ({
    file: join(folder, `makevid-${n}`, "SKILL.md"),
    text: readFileSync(join(PLUGIN, "skills", n, "SKILL.md"), "utf8").replace(
      /^name: .*$/m,
      `name: makevid-${n}`,
    ),
  }));

/**
 * An agent configured by a JSON file, with skills in a folder.
 * @param {{file: (ctx: any) => string, path?: (ctx: any, text: string | null) => any, shape?: (entry: any) => any, skills?: (ctx: any) => string}} places Its file, where the servers are inside it, how it writes one, and its folder of skills
 * @returns {any}
 */
function byFile({file, path = () => ["mcpServers"], shape = e => e, skills}) {
  const where = async ctx => {
    const f = file(ctx);
    return {f, text: read(f), base: await path(ctx, read(f))};
  };
  return {
    async state(ctx) {
      const {f, text, base} = await where(ctx);
      const servers = valueAt(text, base, f) ?? {};
      const mine = servers.makevid;
      const other = Object.keys(servers).find(n => n !== "makevid" && ours(servers[n]));
      if (mine && !ours(mine)) {
        return {state: "conflict", file: f, note: `${f} has another server named makevid`};
      }
      if (mine) {
        return {
          state: "installed",
          via: "mcp",
          file: f,
          broken: gone(mine),
          note: other && `also registered as "${other}"`,
        };
      }
      return other
        ? {
            state: "manual",
            via: "mcp",
            file: f,
            note: `registered by hand as "${other}"`,
            broken: gone(servers[other]),
          }
        : {state: "none"};
    },
    async install(ctx) {
      const now = await this.state(ctx);
      if (now.state === "conflict") throw new Error(`${now.note}. Rename or remove it first`);
      const steps = [];
      const notes = [];
      if (now.state === "manual") notes.push(`Kept as it was: ${now.note}`);
      else {
        // What the user added to the entry (variables, permissions) stays.
        const {f, text, base} = await where(ctx);
        const wanted = shape(entry(ctx));
        const before = valueAt(text, [...base, "makevid"], f);
        const {args, ...kept} = before ?? {};
        const next = before
          ? {
              ...kept,
              ...Object.fromEntries(
                Object.entries(wanted).filter(
                  ([k]) => ["command", "args"].includes(k) || !(k in before),
                ),
              ),
            }
          : wanted;
        if (JSON.stringify(sorted(next)) !== JSON.stringify(sorted(before))) {
          steps.push({file: f, text: withValue(text, [...base, "makevid"], next, f)});
        }
      }
      if (skills && !ctx.mcp) {
        for (const s of skillFiles(skills(ctx))) {
          const old = read(s.file);
          if (old !== null && !MARK.test(old)) notes.push(`Kept yours: ${s.file}`);
          else if (old !== s.text) steps.push(s);
        }
      }
      return {steps, notes};
    },
    async uninstall(ctx) {
      const now = await this.state(ctx);
      const steps = [];
      const notes = [];
      if (now.state === "installed") {
        const {f, text, base} = await where(ctx);
        steps.push({file: f, text: withValue(text, [...base, "makevid"], undefined, f)});
      }
      if (now.state === "conflict") notes.push(`Not touched: ${now.note}`);
      if (now.state === "manual" || now.note?.startsWith("also")) {
        notes.push(`Not touched, it was not added by makevid install: ${now.note}`);
      }
      if (skills) {
        for (const {file: f} of skillFiles(skills(ctx))) {
          if (MARK.test(read(f) ?? "")) steps.push({file: f, text: null});
        }
      }
      return {steps, notes};
    },
  };
}

/** An object with its keys in order, to compare two of them. */
const sorted = o => o && Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));

/** The word that Claude Code uses for a scope. */
const scoped = ctx => (ctx.scope === "project" ? "project" : "user");

/**
 * Claude Code and Codex: a marketplace, and a plugin from it, through their own commands.
 * @param {string} program
 * @param {any} parts How to ask it what it has, and `words`: its commands
 * @returns {any}
 */
function byPlugin(program, {file, installed, marketplaces, manual, words}) {
  /** Takes out the server registered by hand; its variables stay in the copy of the file. */
  const forget = (ctx, old) => ({
    run: [program, words.forget(ctx)],
    copy: file(ctx),
    undo: [program, words.register(ctx, [old.command, ...(old.args ?? [])])],
  });
  const need = () => {
    if (!which(program)) throw new Error(`The command ${program} was not found`);
  };
  return {
    async state(ctx) {
      const byHand = manual(ctx);
      const hand = byHand && {via: "mcp", broken: gone(byHand)};
      const plugin = which(program) ? await installed(ctx) : null;
      if (plugin) {
        return {
          state: "installed",
          via: "plugin",
          version: plugin.version,
          note: byHand && "also registered as an MCP server, so its tools appear twice",
        };
      }
      if (byHand && !ours(byHand)) {
        return {state: "conflict", note: "it has another server named makevid"};
      }
      return byHand ? {state: "installed", ...hand} : {state: "none"};
    },
    async install(ctx) {
      need();
      const now = await this.state(ctx);
      const {command: c, args} = entry(ctx);
      const steps = [];
      if (now.state === "conflict") {
        throw new Error(`${program}: ${now.note}. Rename or remove it first`);
      }
      const byHand = manual(ctx);
      if (ctx.mcp) {
        if (now.via === "plugin") {
          throw new Error(
            "The plugin is installed and already brings the server. Uninstall it first",
          );
        }
        if (byHand && !ctx.refresh && !now.broken.length) return {steps, notes: []};
        if (byHand) steps.push(forget(ctx, byHand));
        return {steps: [...steps, {run: [program, words.register(ctx, [c, ...args])]}], notes: []};
      }
      // Fetching may fail: a marketplace that is a local folder has nothing to fetch.
      if (now.via === "plugin") {
        if (ctx.refresh) {
          steps.push(...words.refresh(ctx).map((a, i) => ({run: [program, a], optional: !i})));
        }
      } else {
        if (!(await marketplaces(ctx)).includes(MARKET)) {
          steps.push({
            run: [program, words.trust(ctx, market())],
            undo: [program, words.untrust(ctx)],
          });
        }
        steps.push({run: [program, words.add(ctx)], undo: [program, words.drop(ctx)]});
      }
      // Last, so that a failure above leaves what was working.
      if (byHand && ours(byHand)) steps.push(forget(ctx, byHand));
      return {
        steps,
        notes: byHand
          ? [
              "The server registered by hand is replaced by the plugin, which brings it",
              ...(byHand.env
                ? [
                    `It had variables of yours. If they are still needed, set them in your system; the old file is in ${backups()}`,
                  ]
                : []),
            ]
          : [],
      };
    },
    async uninstall(ctx) {
      const now = await this.state(ctx);
      const steps = [];
      if (now.state === "conflict") return {steps, notes: [`Not touched: ${now.note}`]};
      if (now.state === "none") return {steps, notes: []};
      need();
      if (now.via === "plugin") {
        steps.push(
          {run: [program, words.drop(ctx)]},
          {run: [program, words.untrust(ctx)], optional: true},
        );
      }
      if (manual(ctx)) steps.push(forget(ctx, manual(ctx)));
      return {steps, notes: []};
    },
  };
}

/** The JSON that a command prints, or null. */
const asked = async (ctx, program, args) => {
  try {
    return JSON.parse(await ctx.run(program, args));
  } catch {
    return null;
  }
};

/** The names in a list of marketplaces. The two programs write it differently. */
const names = found =>
  (Array.isArray(found) ? found : (found?.marketplaces ?? [])).map(m => m.name);

/** Where Claude Code keeps the servers registered by hand. */
const claudeFile = ctx =>
  ctx.scope === "project"
    ? join(ctx.cwd, ".mcp.json")
    : process.env.CLAUDE_CONFIG_DIR
      ? join(process.env.CLAUDE_CONFIG_DIR, ".claude.json")
      : at(".claude.json");
const codexHome = (...p) => join(process.env.CODEX_HOME || at(".codex"), ...p);
const geminiHome = (...p) => join(process.env.GEMINI_CLI_HOME || homedir(), ".gemini", ...p);

const claude = byPlugin("claude", {
  file: claudeFile,
  installed: async ctx =>
    ((await asked(ctx, "claude", ["plugin", "list", "--json"])) ?? []).find(
      p =>
        p.id === ID &&
        p.scope === scoped(ctx) &&
        (p.scope === "user" || !p.projectPath || resolve(p.projectPath) === resolve(ctx.cwd)),
    ),
  marketplaces: async ctx =>
    names(await asked(ctx, "claude", ["plugin", "marketplace", "list", "--json"])),
  manual: ctx => valueAt(read(claudeFile(ctx)), ["mcpServers", "makevid"], claudeFile(ctx)),
  words: {
    trust: (ctx, source) => ["plugin", "marketplace", "add", source, "--scope", scoped(ctx)],
    untrust: ctx => ["plugin", "marketplace", "remove", MARKET, "--scope", scoped(ctx)],
    add: ctx => ["plugin", "install", ID, "--scope", scoped(ctx)],
    drop: ctx => ["plugin", "uninstall", ID, "--scope", scoped(ctx)],
    refresh: ctx => [
      ["plugin", "marketplace", "update", MARKET],
      ["plugin", "update", ID, "--scope", scoped(ctx)],
    ],
    register: (ctx, words) => ["mcp", "add", "--scope", scoped(ctx), "makevid", "--", ...words],
    forget: ctx => ["mcp", "remove", "--scope", scoped(ctx), "makevid"],
  },
});

const codex = byPlugin("codex", {
  file: () => codexHome("config.toml"),
  installed: async ctx =>
    (await asked(ctx, "codex", ["plugin", "list", "--json"]))?.installed?.find(
      p => (p.pluginId ?? p.id) === ID,
    ),
  marketplaces: async ctx =>
    names(await asked(ctx, "codex", ["plugin", "marketplace", "list", "--json"])),
  // Only looked at: Codex itself writes its TOML.
  manual: () => {
    const block = read(codexHome("config.toml"))?.match(
      /^\[mcp_servers\.(?:makevid|"makevid")\][^\S\n]*\n((?:(?!\[).*\n?)*)/m,
    )?.[1];
    return (
      block && {
        command: block.match(/^command\s*=\s*["'](.*)["']/m)?.[1]?.replaceAll("\\\\", "\\"),
        args: [
          ...(block.match(/^args\s*=\s*\[([^\]]*)\]/m)?.[1] ?? "").matchAll(
            /"((?:[^"\\]|\\.)*)"|'([^']*)'/g,
          ),
        ].map(m => m[2] ?? m[1].replaceAll("\\\\", "\\")),
      }
    );
  },
  words: {
    trust: (_, source) => ["plugin", "marketplace", "add", source],
    untrust: () => ["plugin", "marketplace", "remove", MARKET],
    add: () => ["plugin", "add", ID],
    drop: () => ["plugin", "remove", ID],
    refresh: () => [
      ["plugin", "marketplace", "upgrade", MARKET],
      ["plugin", "add", ID],
    ],
    register: (_, words) => ["mcp", "add", "makevid", "--", ...words],
    forget: () => ["mcp", "remove", "makevid"],
  },
});

const geminiFile = byFile({
  file: ctx =>
    ctx.scope === "project"
      ? join(ctx.cwd, ".gemini", "settings.json")
      : geminiHome("settings.json"),
  skills: ctx =>
    ctx.scope === "project" ? join(ctx.cwd, ".gemini", "skills") : geminiHome("skills"),
});

/** The manifest of the extension of Gemini CLI, if it is installed. */
const extension = ctx =>
  ctx.scope === "global" && read(geminiHome("extensions", "makevid", "gemini-extension.json"));
/** Gemini CLI. The extension is installed by the user: from a folder, Gemini wants them to trust it first. */
const gemini = {
  async state(ctx) {
    const byHand = await geminiFile.state(ctx);
    const text = extension(ctx);
    return text
      ? {
          state: "installed",
          via: "extension",
          version: JSON.parse(text).version,
          note:
            byHand.state === "installed"
              ? "also registered in settings.json, which wins over the extension"
              : undefined,
        }
      : byHand;
  },
  install: async ctx =>
    extension(ctx)
      ? {
          steps: [],
          notes: [
            "The extension is installed and brings everything. To update it: gemini extensions update makevid",
          ],
        }
      : geminiFile.install(ctx),
  async uninstall(ctx) {
    const {steps, notes} = await geminiFile.uninstall(ctx);
    return {
      steps: extension(ctx)
        ? [...steps, {run: ["gemini", ["extensions", "uninstall", "makevid"]]}]
        : steps,
      notes,
    };
  },
};

/** The folder of Claude Desktop. */
const desktop = () =>
  ({darwin: at("Library", "Application Support", "Claude"), win32: appdata("Claude")})[
    process.platform
  ] ?? config("Claude");

/** The folder of Devin, formerly Windsurf. */
const devin = (...p) => (win ? appdata("devin", ...p) : config("devin", ...p));

/**
 * The configuration of opencode: the file that already has makevid, or the first that exists.
 */
const openFile = ctx => {
  const folder = ctx.scope === "project" ? ctx.cwd : config("opencode");
  const all = ["opencode.jsonc", "opencode.json"].map(n => join(folder, n)).filter(existsSync);
  return all.find(f => /makevid/.test(read(f))) ?? all[0] ?? join(folder, "opencode.jsonc");
};

/**
 * Every agent, by the name used in `makevid install <name>`.
 *
 * state(ctx) says whether it has makevid; install(ctx) and uninstall(ctx) return the steps that
 * `apply` runs, and change nothing by themselves. `again` is what the user does for it to take
 * effect.
 * @type {Record<string, any>}
 */
export const AGENTS = {
  claude: {
    title: "Claude Code",
    kind: "plugin",
    scopes: ["global", "project"],
    found: () => which("claude"),
    ...claude,
    again: "Open a new session, or run /reload-plugins",
  },
  "claude-desktop": {
    title: "Claude Desktop",
    kind: "MCP",
    scopes: ["global"],
    found: () => existsSync(desktop()),
    ...byFile({file: () => join(desktop(), "claude_desktop_config.json")}),
    again: "Quit it completely and open it again",
  },
  codex: {
    title: "Codex",
    kind: "plugin",
    scopes: ["global"],
    found: () => which("codex"),
    ...codex,
    again: "Open a new session",
  },
  cursor: {
    title: "Cursor",
    kind: "MCP + skills",
    scopes: ["global", "project"],
    found: () => which("cursor") || existsSync(at(".cursor")),
    again: "Restart it, and turn makevid on in its MCP settings if it asks",
    ...byFile({
      file: ctx =>
        ctx.scope === "project" ? join(ctx.cwd, ".cursor", "mcp.json") : at(".cursor", "mcp.json"),
      skills: ctx =>
        ctx.scope === "project" ? join(ctx.cwd, ".cursor", "skills") : at(".cursor", "skills"),
    }),
  },
  gemini: {
    title: "Gemini CLI",
    kind: "MCP + skills",
    scopes: ["global", "project"],
    found: () => which("gemini"),
    ...gemini,
    again: "Open a new session",
  },
  vscode: {
    title: "VS Code (GitHub Copilot)",
    kind: "MCP + skills",
    scopes: ["global", "project"],
    found: () =>
      which("code") || which("copilot") || existsSync(at(".vscode")) || existsSync(at(".copilot")),
    again: "Open a new chat, in Copilot's agent mode",
    ...byFile({
      file: ctx =>
        ctx.scope === "project"
          ? join(ctx.cwd, ".mcp.json")
          : join(process.env.COPILOT_HOME || at(".copilot"), "mcp-config.json"),
      shape: e => ({type: "stdio", ...e, tools: ["*"]}),
      skills: ctx =>
        ctx.scope === "project"
          ? join(ctx.cwd, ".github", "skills")
          : join(process.env.COPILOT_HOME || at(".copilot"), "skills"),
    }),
  },
  windsurf: {
    title: "Windsurf (Devin Desktop)",
    kind: "MCP + skills",
    scopes: ["global", "project"],
    found: () =>
      which("windsurf") ||
      which("devin") ||
      existsSync(devin()) ||
      existsSync(at(".codeium", "windsurf")),
    again: "Restart it",
    ...byFile({
      file: ctx =>
        ctx.scope === "project"
          ? join(ctx.cwd, ".devin", "mcp_config.json")
          : devin("mcp_config.json"),
      skills: ctx =>
        ctx.scope === "project"
          ? join(ctx.cwd, ".devin", "skills")
          : at(".config", "devin", "skills"),
    }),
  },
  cline: {
    title: "Cline",
    kind: "MCP + skills",
    scopes: ["global"],
    found: () => which("cline") || existsSync(at(".cline")),
    again: "Open a new task",
    ...byFile({
      file: () =>
        process.env.CLINE_MCP_SETTINGS_PATH ||
        at(".cline", "data", "settings", "cline_mcp_settings.json"),
      skills: () => at(".cline", "skills"),
    }),
  },
  opencode: {
    title: "OpenCode",
    kind: "MCP + skills",
    scopes: ["global", "project"],
    found: () => which("opencode") || existsSync(config("opencode")),
    again: "Open it again",
    ...byFile({
      file: openFile,
      shape: ({command: c, args}) => ({type: "local", command: [c, ...args]}),
      // Version 1 has the servers in `mcp`; version 2, in `mcp.servers`.
      path: async (ctx, text) => {
        const {servers} = valueAt(text, ["mcp"]) ?? {};
        if (servers && !servers.type) return ["mcp", "servers"];
        const version = which("opencode")
          ? await ctx.run("opencode", ["--version"]).catch(() => "1")
          : "1";
        return parseInt(version) >= 2 ? ["mcp", "servers"] : ["mcp"];
      },
      skills: ctx =>
        ctx.scope === "project"
          ? join(ctx.cwd, ".opencode", "skills")
          : config("opencode", "skills"),
    }),
  },
  roo: {
    title: "Roo Code",
    kind: "MCP + skills",
    scopes: ["project"],
    found: ctx => existsSync(at(".roo")) || existsSync(join(ctx.cwd, ".roo")),
    again: "Open a new task",
    ...byFile({
      file: ctx => join(ctx.cwd, ".roo", "mcp.json"),
      skills: ctx => join(ctx.cwd, ".roo", "skills"),
    }),
  },
};
