# Plugins

One folder, [`plugins/makevid`](../plugins/makevid), is the plugin of every agent. Another, [`plugins/makevid-community`](../plugins/makevid-community), is an edition without a server for [directories that refuse one](claude-directory.md).

```text
.claude-plugin/marketplace.json     the marketplace "bnacci", for Claude Code
.agents/plugins/marketplace.json    the same, for Codex
.cursor-plugin/marketplace.json     the same, for Cursor
server.json                         for the MCP Registry
plugins/makevid/
  .claude-plugin/plugin.json        Claude Code
  plugin.json, mcp.json             Codex, and others with the Agent Plugins standard
  gemini-extension.json             Gemini CLI
  .cursor-plugin/plugin.json        Cursor
  server/launch.mjs                 starts the server
  skills/                           shared by all
  assets/                           icon and logo, from branding/
```

The JSON files and `assets/` are generated: change `package.json`, `branding/` or [`scripts/sync.mjs`](../scripts/sync.mjs), and run `pnpm sync`. The skills and `README.md` are written by hand.

**The launcher.** Agents copy the plugin elsewhere, without dependencies. `launch.mjs` looks for the program in the repository it is in, in the one `makevid install` used, in the copy it already got, in the PATH and, at last, on npm, where it asks for exactly the plugin's version.

**A skill** has a front matter with `name`, `description` and `metadata.source: makevid`, a `Tools:` line and seven sections. `pnpm check` verifies that, and that every tool exists. What is common to several belongs in `guide.md` or `guide/`, not in the skill.

## Trying it

```sh
claude plugin validate --strict plugins/makevid
claude plugin validate --strict .
claude --plugin-dir ./plugins/makevid

codex plugin marketplace add .
codex plugin add makevid@bnacci
```

## Official directories

Nothing here is submitted automatically.

- [Claude's directory](claude-directory.md), with the Community edition: only skills, no server.
- [The others](directories.md): OpenAI, Gemini CLI, Cursor, GitHub Copilot, MCP Registry and Cline.

Without any of them, `bnacci/makevid` already works as a marketplace of its own.
