# Plugins

One folder, [`plugins/makevid`](../plugins/makevid), is the plugin of every agent:

```text
.claude-plugin/marketplace.json     the marketplace "bnacci", for Claude Code
.agents/plugins/marketplace.json    the same, for Codex
plugins/makevid/
  .claude-plugin/plugin.json        Claude Code
  plugin.json, mcp.json             Codex, and others with the Agent Plugins standard
  gemini-extension.json             Gemini CLI
  server/launch.mjs                 starts the server
  skills/                           shared by all
  assets/                           icon and logo, from branding/
```

The JSON files and `assets/` are generated: change `package.json`, `branding/` or [`scripts/sync.mjs`](../scripts/sync.mjs), and run `pnpm sync`. The skills are written by hand.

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

- **Claude.** Sign in to claude.ai and submit the repository at `claude.ai/directory/manage`. It needs a paid plan, and a plugin with a local MCP server, as this one, is only accepted from a verified organisation. The bundle for Claude Desktop is submitted there too.
- **Codex.** `platform.openai.com/plugins`. Plugins with a local MCP server are limited to approved partners for now.
- **Gemini CLI.** Its gallery finds public repositories with the topic `gemini-cli-extension` and the manifest at the root of the repository or of the release's file; the releases here have it.
- **Cursor.** Has its own marketplace, with review. makevid has not been prepared for it.
- **MCP Registry.** `registry.modelcontextprotocol.io` lists servers published on npm; it asks for a `server.json` and an `mcpName` in `package.json`, which can be added after the first version is on npm.

Without any of them, `bnacci/makevid` already works as a marketplace of its own.
