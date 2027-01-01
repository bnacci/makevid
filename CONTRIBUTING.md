# Contributing to makevid

A small example that reproduces a bad cut, a clearer installation step or a translation can help as much as a code change. Please read the [Code of Conduct](CODE_OF_CONDUCT.md) before joining in.

## Report a bug or suggest a change

[Search existing issues](https://github.com/bnacci/makevid/issues) first. If you find the same problem, add any new details there. For a larger feature, describe the video or workflow you want to make possible so others can discuss the approach before you start.

For a bug, include what you expected, what happened and the shortest steps that reproduce it. Useful details include your OS, `node --version`, `makevid --version` and the agent or CLI command you used. For a rendering issue, a small `video.json` with sample data and the timestamp of the first wrong frame are especially helpful.

Check logs and recordings before posting. Leave out credentials, browser profiles, agent configuration and private footage. A project folder can contain older scripts and prompts. For vulnerabilities, follow the [reporting instructions at the end of the privacy guide](docs/privacy.md#installation).

## Run a local copy

Use Node.js 22 for development and the pnpm version pinned in [package.json](package.json). The CLI also supports Node.js 20.12 and newer. [Fork makevid](https://github.com/bnacci/makevid/fork) and replace `YOUR-USERNAME` with your GitHub username.

```sh
git clone https://github.com/YOUR-USERNAME/makevid.git
cd makevid
git switch -c fix/preview-timing
pnpm install
node src/cli.js --version
```

Choose a branch name that describes your change. The CLI runs straight from the checkout without a build or global install. Before running the full tests or rendering a preview, run `node src/cli.js setup`. It checks for a browser and FFmpeg and asks before installing missing programs.

## Make and check your change

[AGENTS.md](AGENTS.md) maps the source files and explains the project conventions. The CLI and server use JavaScript with JSDoc types. Write comments in English. For a bug fix, add a test that reproduces the problem and passes with the fix.

- **Rendering** — Keep frames independent of the order in which they are drawn. Run `node src/cli.js preview examples/locdev` and inspect the result around the affected scene.
- **Agent integrations** — Use a temporary home for tests. Change only makevid's entry in an agent's configuration. Say which agents you actually ran. See [development](docs/development.md) and [plugins](docs/plugin-development.md).
- **Schemas and manifests** — Edit the source, then run `pnpm sync` at the repository root. Include the generated changes. The schema for `video.json` comes from [src/spec.js](src/spec.js).
- **User-facing changes** — Update [guide.md](guide.md), [README.md](README.md), [README.pt-BR.md](README.pt-BR.md) and the relevant page in [docs](docs/README.md).

For code changes, run these checks from the repository root before committing.

```sh
pnpm format
pnpm lint
pnpm check
pnpm test
```

Review the diff for unrelated formatting. The [development guide](docs/development.md) lists commands for measuring test coverage, checking licenses and running optional integration tests. The desktop test takes control of the real mouse, so run it only in a session where that is safe.

### Website and documentation

The site has its own lockfile. After editing `docs/`, `README.md`, `CHANGELOG.md` or the fields of `video.json`, run the following from the repository root.

```sh
cd site
pnpm install
pnpm sync
pnpm check
cd ..
```

Commit the generated changes with the source edits. Avoid editing `site/content/` by hand. The [website guide](site/README.md) explains how to preview pages and contribute a translation in just one language.

## Open a pull request

1. Review `git diff` and `git status`. Include only files needed for this change and any required attribution for assets you have permission to share.
2. Write the commit message in English and push your branch to your fork with `git push -u origin HEAD`.
3. [Open a pull request](https://github.com/bnacci/makevid/compare) against `bnacci/makevid:main` in English. Explain the problem, link any related issue and list the checks you ran or skipped. For a visual change, include a short before-and-after example with sample data.
4. Address review comments and check the CI results for Linux, Windows, macOS and the website.

See the [project license](LICENSE) and [contributors](CONTRIBUTORS.md).
