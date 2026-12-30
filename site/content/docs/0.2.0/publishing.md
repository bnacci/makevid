# Publishing

The version is in `package.json`, and only there. Everything else is generated.

## The first time

npm only lets a package trust a workflow after it exists, so the first version goes by hand.

1. Create an account at [npmjs.com](https://www.npmjs.com/signup) and turn on two-factor authentication.
2. The scope `@triooo` must be yours: either your user is `triooo`, or you create the free organisation `triooo` (profile picture → **Add an Organization** → unlimited public packages).
3. In a clean copy of `main`:

   ```sh
   git clone https://github.com/bnacci/makevid && cd makevid
   pnpm install --frozen-lockfile
   pnpm check
   pnpm test
   npm login
   npm whoami
   npm publish --dry-run --access public
   npm publish --access public
   ```

   The dry run lists what goes in the package and sends nothing. The last command asks for the second factor.
4. Look at it from outside:

   ```sh
   npm view @triooo/makevid
   npx -y @triooo/makevid@0.1.0 version
   ```
5. Tag it. The workflow sees that the version is already on npm, and only prepares a draft release with the files for Claude Desktop and Gemini CLI. Read it and publish it on GitHub.

   ```sh
   git tag v0.1.0 && git push origin v0.1.0
   ```

A version cannot be replaced, only followed by another one.

## The next ones, without a token

On npmjs.com, in the package: **Settings → Trusted publishing → GitHub Actions**.

| Field | Value |
| --- | --- |
| Organization or user | `bnacci` |
| Repository | `makevid` |
| Workflow filename | `release.yml` |
| Environment | `npm` |
| Allowed action | Tick `npm publish` |

Do it when the next release is near: npm discards a configuration that publishes nothing in two days. After it works once, choose **Require two-factor authentication and disallow tokens** in **Publishing access**. In the repository, Settings → Environments → `npm` can ask for your approval before each publication.

Then, for each version:

1. Change `version` in `package.json` and write its section in `CHANGELOG.md`.
2. `pnpm sync`, `pnpm test`, then `pnpm sync` in `site/` as well. Commit, and take it to `main` with a pull request.
3. If the Community edition is in a directory, this push already is its new version: see [Claude's directory](claude-directory.md#changing-it) and [the others](directories.md).
4. `git tag vX.Y.Z && git push origin vX.Y.Z`. [`release.yml`](../.github/workflows/release.yml) tests on the three systems, publishes with provenance and leaves the draft release.

## Protecting the repository

[`.github/rulesets/`](../.github/rulesets) has three rulesets. GitHub does not read them from there: in **Settings → Rules → Rulesets**, choose **New ruleset → Import a ruleset** for each file.

| File | What it does |
| --- | --- |
| `main.json` | `main` changes only by pull request, after `site` and the tests on the three systems pass. It cannot be deleted or have its history rewritten. No approval is asked, since there is one maintainer: raise the number when there are more |
| `tags-create.json` | Only admins create `v*` tags, because a tag publishes to npm |
| `tags-keep.json` | A `v*` tag is never moved or deleted, not even by an admin |
