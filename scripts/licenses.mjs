// What reaches people may only have these licenses. Run it in a folder with a
// pnpm-lock.yaml, after `pnpm install`: here, and in site/.
import {execSync} from "node:child_process";

const allowed = new Set([
  "0BSD",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "BlueOak-1.0.0",
  "CC-BY-4.0",
  "CC0-1.0",
  "ISC",
  "MIT",
  "OFL-1.1",
  "Unlicense",
  "Zlib",
]);
/** Looked at one by one, and why they are fine. The start of the name. */
const exceptions = {
  "@img/sharp-libvips": "LGPL library of sharp, unchanged; it runs on the site's server",
  "nucleo-flags":
    "declares none; Nucleo's license allows up to 100 icons in public code, and the site has 4",
};

/** @param {string} license One of an "A OR B" is enough; "A AND B" needs both. */
const ok = license =>
  license
    .replace(/[()]/g, "")
    .split(" OR ")
    .some(option => option.split(" AND ").every(id => allowed.has(id.trim())));

const list = JSON.parse(
  execSync("pnpm licenses list --prod --json", {encoding: "utf8", maxBuffer: 64 << 20}),
);
const refused = Object.entries(list)
  .filter(([license]) => !ok(license))
  .flatMap(([license, packages]) => packages.map(p => `${p.name}: ${license}`))
  .filter(line => !Object.keys(exceptions).some(name => line.startsWith(name)));
if (refused.length) {
  console.error(`${refused.join("\n")}\n\nNot in the list of scripts/licenses.mjs`);
  process.exit(1);
}
console.log(`Licenses: ${Object.keys(list).join(", ")}`);
