# Changelog

## 0.1.1

- **Community edition of the plugin**, with 12 skills and no server, for Anthropic's and OpenAI's directories. It plans and reviews videos; it does not film or render.
- `mcpName`, with which the MCP Registry confirms who owns the package.
- Manifests for Cursor's marketplace and for the MCP Registry.
- The plugin has a `README.md` of its own.

## 0.1.0

First version: "Agent Plugins & Universal Integration".

- **Videos of the real product.** An MCP server with which an agent opens a website, web app, Electron, Android, iOS simulator or desktop program, records it, writes a script and renders an MP4 with moving camera, 3D frames, titles and original music. Vertical, square and horizontal.
- **Your identity.** Colours, fonts, logo and pointer, from the site or from you.
- **One command for every agent.** `makevid install` finds and connects Claude Code, Claude Desktop, Codex, Cursor, Gemini CLI, VS Code, Windsurf, Cline, OpenCode and Roo Code. `uninstall`, `agents`, `doctor`, `update` and `version` complete it. Configuration files keep everything that is not makevid's, with a copy before each change and a way back if something fails.
- **Plugins.** For Claude Code and Codex, from the marketplace `bnacci/makevid`; an extension for Gemini CLI and a bundle for Claude Desktop in each release.
- **13 skills**, from `create-video` to `video-review`, shared by all agents.
- **Direction and review.** The `guide` tool has two new topics, for deciding what to show and for checking a video before delivering it.
- **Rendering.** `render_cancel` stops a render, clients that support it see the progress, and nothing stays running when the session ends.
- **Nothing hidden.** Programs are only downloaded after a yes. No account, no key, no telemetry.
