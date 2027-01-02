<!-- Read [Contributing](https://github.com/bnacci/makevid/blob/main/CONTRIBUTING.md) and [Code of Conduct](https://github.com/bnacci/makevid/blob/main/CODE_OF_CONDUCT.md). Use English for the PR and commits. Remove tokens, browser profiles, private media and agent configuration. Use a sample project. -->

## What changed and why

<!-- Link the issue if applicable (Fixes #123). Explain the problem, the change and any compatibility impact. -->

## How to verify

<!-- Give reproducible steps, expected and observed results. Include the agent, OS, Node.js version and a sample command or project. -->

## Validation

<!-- Keep relevant checks only. Mark a box after completing every item on that line. Note partial runs, failures and anything left to CI below. -->

- [ ] Reviewed the diff for unrelated files, private data and credentials.
- [ ] Added or updated regression tests for changed behaviour, or explained why tests do not apply.

### CLI, server and rendering

- [ ] Ran `pnpm format`, reviewed the diff, then ran `pnpm lint` and `pnpm check`.
- [ ] Checked browser and FFmpeg availability with `node src/cli.js setup`. Ran `pnpm test` or `pnpm coverage` (includes tests).
- [ ] For engine changes, inspected `node src/cli.js preview examples/locdev` around the affected frame. Included a timestamp and safe before/after samples.
- [ ] For recording changes, tested the affected driver. The desktop test moves the real mouse. Use an isolated session for `MAKEVID_TEST_DESKTOP=1 node --test test/desktop.test.js` or leave it to CI.

### Plugins, agents and distribution

- [ ] Updated generated manifests or schemas with `pnpm sync`, then ran `pnpm check` and `pnpm check:schemas` (network required).
- [ ] Checked `pnpm check:licenses`, `pnpm bundle` and `pnpm build:community` for package or plugin changes.
- [ ] Verified agent setup in a temporary home and named only clients actually tested. Checked that server stdout contains only MCP messages.

### Documentation and site

- [ ] Updated the agent guide, both READMEs and relevant docs for user-facing changes.
- [ ] In `site/`, ran `pnpm install`, `pnpm sync` when sources changed, `pnpm check`, `node ../scripts/licenses.mjs` and `pnpm build`. Included generated updates.

[CI](https://github.com/bnacci/makevid/blob/main/.github/workflows/ci.yml) covers Linux, Windows, macOS, plugin validation, real client smoke tests and the site. Review applicable security checks (audits, actionlint, zizmor and CodeQL). For phone drivers, record emulator or device coverage separately.

## Results and remaining gaps

<!-- Summarize local results, platforms tested, CI-only checks and any skipped steps with reasons. Include redacted evidence when useful. -->
