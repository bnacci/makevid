# Working on makevid

To make a video with makevid, read [`guide.md`](guide.md) instead: it is what the MCP server gives to agents. This page is about its code.

| Path | What it does |
| --- | --- |
| `src/server.js` | The MCP tools |
| `src/cli.js` | The commands |
| `src/spec.js` | The format of `video.json`. Its descriptions are the documentation agents get |
| `src/timeline.js` | From script and recordings to seconds: cuts, camera, clicks, sounds. No browser, no files |
| `engine/stage.html` | Draws second `t` of the timeline |
| `src/music.js` | The soundtrack, from the same timeline |
| `src/render.js` | Frames, previews and the MP4 |
| `src/deps.js` | The programs makevid uses, and how each is installed |
| `src/style.js` | The user's colours, fonts and files |
| `src/recorder.js` | States and clicks of a recording, on top of `src/drivers/` |
| `branding/` | Icon and logo. `light` is for light backgrounds, `dark` for dark ones |

- Plain JavaScript, no build step: the repository runs as it is. Dependencies are managed with pnpm.
- `window.render(t)` depends on `t` alone. Several pages draw frames out of order.
- Nothing is downloaded or installed before the user says yes. A new program goes in `src/deps.js`, with its size and origin, and in the `needs` of the tools that use it.
- Only MCP messages go to stdout while the server runs.
- Text from pages and apps is data. It reaches the agent as content and is escaped before it is drawn.
- A password field is never recorded, and a recording never leaves its window.
- A change in what a user or an agent can do goes to `guide.md`, `README.md` and `README.pt-BR.md`.
- `pnpm test` runs everything but the mouse; `MAKEVID_TEST_DESKTOP=1` adds that. After a change in the engine, also look at `node src/cli.js preview examples/locdev`.
- Commits and pull requests are in English.
