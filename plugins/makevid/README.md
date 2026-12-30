# makevid

Gives your AI agent a video studio. It opens your real website or app, records it, writes a script and renders an MP4 with moving camera, 3D frames, titles and original music. This folder is the plugin that Claude Code, Codex, Cursor and others install.

In Claude Code:

```text
/plugin marketplace add bnacci/makevid
/plugin install makevid@bnacci
```

For the other agents, see [the repository](https://github.com/bnacci/makevid#connect-your-agent).

## Use

Ask in your own words:

- "Make a promo video of my website, acme.example."
- "Make a 20-second reel of the new features."
- "Record localhost:3000 and make a demo."

## What it runs

- `server/launch.mjs` starts the makevid MCP server with Node.js 20.12 or newer. If the program is not on the computer yet, it gets exactly this plugin's version of `@triooo/makevid` from npm.
- The server opens browsers, apps and emulators to film them, and keeps the videos in `~/makevid`. When a video needs a program you do not have, such as ffmpeg, it asks before downloading it.
- 13 skills tell the agent how to make each kind of video.

makevid has no account, no server of its own, no key and no telemetry. What the agent sees, screens and page text, goes to the AI service it uses. [Privacy and security](https://github.com/bnacci/makevid/blob/main/docs/privacy.md) · [Problems](https://github.com/bnacci/makevid/blob/main/docs/troubleshooting.md) · [Issues](https://github.com/bnacci/makevid/issues)

Apache-2.0
