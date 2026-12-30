# Changelog

## 0.2.0

"The agent checks, and gets it right", and more to tell a story with.

- **`makevid check`**, with `--json`: every problem of a video says where it is, what to do and the exact edits. The tools of the MCP server answer the same way. A misspelled field gets "did you mean".
- **JSON Schema** of `video.json`, in `schema/video.schema.json` and with `makevid schema`. The file can name it in `$schema`.
- **`makevid guide`** teaches agents that only have a terminal, without the MCP server.
- **Fonts by name in `video.json`**: `"font": "Montserrat"` is downloaded from Google Fonts once and kept with the video.
- **`makevid brand`** reads the colours, fonts and logo of a website. In both, `theme` comes ready to use.
- **An estimate before rendering**: frames, time and size. After the first render, it comes from that computer's own speed.
- **Preferences** that go from one video to the next, in `~/makevid/preferences.md`: a file you can read and edit.
- **Three new scenes**: `compare` (before and after, with pictures or numbers), `list` (items that enter one by one) and `quote` (somebody's words, with name and picture).
- **Narration**: a voice file per scene. The scene lasts as long as the voice, the music goes down under it, and list items enter when they are said. `speak` makes the voice with the computer's own, and the guide says how the agent finds a better one.
- **Captions** that follow the voice, only when you ask for them; exact with an `.srt` or `.vtt`.
- **Music**: styles `lofi` and `piano`, and `energy` from 0 to 1 for all of them.
- **Templates** for launches, before and after, tutorials, profiles, testimonials and tips: `makevid new` and the `template` tool.
- **`safe: "reels"`** keeps texts and pictures away from the buttons and the caption of Reels, TikTok and Shorts.
- Without ffmpeg, makevid says so, instead of saying that a picture is broken.
- A length rounded to the beat is no longer a warning, only a note in `makevid check`.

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
