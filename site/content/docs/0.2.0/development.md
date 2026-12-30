# Development

```sh
git clone https://github.com/bnacci/makevid
cd makevid
pnpm install
pnpm test
```

JavaScript, no build step: plugins and npm run these files as they are. The types are in JSDoc comments, and TypeScript only checks them. [`AGENTS.md`](../AGENTS.md) has the map of the code and its rules.

| Command | What it does |
| --- | --- |
| `node src/cli.js …` | makevid, as it is in this folder |
| `pnpm test` | The tests, but for the mouse. They use homes in temporary folders, never your configuration |
| `pnpm format` | Formats every file with Prettier |
| `pnpm lint` | Checks the format and the types |
| `pnpm sync` | Writes the manifests from `package.json` |
| `pnpm check` | Whether manifests, skills and changelog agree with it |
| `pnpm check:schemas` | The manifests against the schemas their stores publish. Needs the network |
| `pnpm check:licenses` | Whether the dependencies have a license that is allowed; in `site/`, `node ../scripts/licenses.mjs` |
| `pnpm coverage` | The tests, and how much of `src/` they run. Fails below the minimum in `.c8rc.json` |
| `pnpm build:community` | Generates, validates and packs the [Community edition](claude-directory.md) |
| `pnpm validate:community` | Validates it, also with Claude Code if it is installed |
| `pnpm bundle` | The files of a release, in `dist/` |
| `node test/clients.mjs <folder>` | Installs the package, renders a two-second video with it and connects it to the real Claude Code, Codex, Gemini CLI and OpenCode, in a temporary home. The folder has them in `node_modules/.bin`; `ci.yml` shows how |
| `MAKEVID_TEST_DESKTOP=1 node --test test/desktop.test.js` | Moves the real mouse |

To use this folder in your own agents, `node src/cli.js install`. It points to this copy.

Variables for tests: `MAKEVID_HOME`, `MAKEVID_MARKETPLACE` (folder or repository where Claude Code and Codex look for the plugin) and `MAKEVID_PACKAGE` (what npm installs in the place of `@triooo/makevid`).

## The website

[`site/`](../site) has the landing page, this documentation and the changelog of every version, in Next.js. After changing `docs/`, `README.md`, `CHANGELOG.md` or the fields of `video.json`, bring the change to it:

```sh
cd site
pnpm install
pnpm sync     # copies the documentation, also of earlier versions, from their tags
pnpm dev      # http://localhost:3000/makevid
```

CI fails when `pnpm sync` was forgotten. It also lists what has no translation yet: those parts stay in English on the site, so a change in English alone is fine. [Its README](../site/README.md) explains the rest.

## Another agent

One entry in `AGENTS`, in [`src/install/agents.js`](../src/install/agents.js). If it is configured by a JSON file, `byFile` does everything: say where the file is, the path of the servers in it, the shape of an entry and the folder of the skills. Use only what the agent's own documentation says, add it to `test/install.test.js`, write its page here and say in the [table](README.md#compatibility) how it was checked.
