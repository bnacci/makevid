// Validates the manifests against the schemas their stores publish. The agents'
// own validators run in ci.yml; this is for what has none. Needs the network.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import Ajv from "ajv";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import {manifests} from "./sync.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
// Cursor's manifests do not name their schema. A commit, so that a change there
// is a choice here.
const cursor =
  "https://raw.githubusercontent.com/cursor/plugins/af458a9b16b38f5777f6961c27cd628910380dfa/schemas";
const others = {
  ".cursor-plugin/marketplace.json": `${cursor}/marketplace.schema.json`,
  "plugins/makevid/.cursor-plugin/plugin.json": `${cursor}/plugin.schema.json`,
};

let failed = false;
for (const path of Object.keys(manifests)) {
  const manifest = JSON.parse(readFileSync(join(root, path), "utf8"));
  const address = manifest.$schema ?? others[path];
  if (!address) continue;
  const response = await fetch(address);
  if (!response.ok) throw new Error(`${address}: ${response.status}`);
  const schema = await response.json();
  /** @type {any} */
  const Validator = /2020-12/.test(schema.$schema) ? Ajv2020 : Ajv;
  const ajv = new Validator({strict: false, allErrors: true});
  /** @type {any} */ (addFormats)(ajv);
  const ok = ajv.validate(schema, manifest);
  console.log(`${ok ? "ok     " : "FAILED "} ${path}${ok ? "" : `\n${ajv.errorsText()}`}`);
  failed ||= !ok;
}
process.exit(failed ? 1 : 0);
