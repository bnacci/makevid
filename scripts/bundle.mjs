// The files of a release, in dist/: the npm package, the bundle for Claude
// Desktop and the extension for Gemini CLI. None of them is published here.
import {execFileSync} from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {handshake} from "../src/install/index.js";
import {mcpb} from "./sync.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");
const work = mkdtempSync(join(tmpdir(), "makevid-bundle-"));
const {version} = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

/** Runs a program and returns what it wrote. */
const run = (program, args, cwd = root) =>
  execFileSync(program, args, {
    cwd,
    shell: process.platform === "win32",
    stdio: ["ignore", "pipe", "inherit"],
    encoding: "utf8",
  }).trim();
rmSync(dist, {recursive: true, force: true});
mkdirSync(dist);
try {
  const tarball = run("npm", ["pack", "--silent", "--pack-destination", "dist"]).split("\n").pop();
  const app = join(work, "package");
  run("tar", ["-xzf", join(dist, tarball), "-C", work]);
  // What Claude Desktop does not use stays out: of the plugin, `guide` only needs the skills.
  for (const name of readdirSync(join(app, "plugins/makevid"))) {
    if (name !== "skills") rmSync(join(app, "plugins/makevid", name), {recursive: true});
  }
  run(
    "npm",
    [
      "install",
      "--omit=dev",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--no-package-lock",
      "--loglevel=error",
    ],
    app,
  );
  const tools = await handshake(
    [process.execPath, join(app, "src", "cli.js"), "mcp"],
    30000,
    list =>
      list.map(t => ({
        name: t.name,
        description: t.description.split(". ")[0].replace(/\.?$/, "."),
      })),
  );
  writeFileSync(join(app, "manifest.json"), JSON.stringify(mcpb(tools), null, 2));
  copyFileSync(join(root, "branding", "makevid-icon-512.png"), join(app, "icon.png"));
  run("npx", ["-y", "@anthropic-ai/mcpb@2.1.2", "pack", app, join(work, "makevid.mcpb")]);
  copyFileSync(join(work, "makevid.mcpb"), join(dist, `makevid-${version}.mcpb`));
  // With several files in a release, Gemini CLI takes the one that starts with the system's name.
  for (const system of ["darwin", "linux", "win32"]) {
    run("tar", [
      "-czf",
      join(dist, `${system}.makevid.tar.gz`),
      "-C",
      join(root, "plugins", "makevid"),
      "gemini-extension.json",
      "plugin.json",
      "server",
      "skills",
      "assets",
      "LICENSE",
    ]);
  }
} finally {
  rmSync(work, {recursive: true, force: true});
}
console.log("dist/ is ready");
process.exit();
