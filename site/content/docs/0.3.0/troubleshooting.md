# Troubleshooting

Start with `makevid doctor`. It checks the server, ffmpeg, the browser and every agent, and says what to do.

| What happens | What to do |
| --- | --- |
| The agent does not see makevid | Open a new session. Then `makevid agents`: if it is not there, `makevid install <agent>` |
| `makevid: command not found` | The global folder of npm is not in the PATH: `npm prefix -g` shows it. Or use `npx @triooo/makevid` |
| It stopped working after updating Node.js | `makevid install <agent>` writes the new paths |
| "It has another server named makevid" | Somebody registered it with another command. Look at the file, rename or remove it, and install again |
| "is not valid JSON, so it was not touched" | Correct the file (a missing comma, usually) |
| The tools appear twice | Plugin and manual registration at the same time. `makevid doctor` says which; remove one |
| Codex or Claude Code: the server did not start in time | The plugin was getting makevid from npm. Open another session, or `npm install -g @triooo/makevid` |
| Gemini CLI: "Disabled" | Open `gemini` in that folder and trust it |
| The browser does not open, on a server or in the cloud | makevid tries `MAKEVID_CHROMIUM`, Playwright's Chromium, Chrome, Edge and any other Chromium it finds. `makevid doctor --json` says which one it uses, in `browserPath`, and which did not open and why, in `browserTried` |
| I want the configuration I had before | The copies are in `~/makevid/.backups`, by date |

About recording and rendering, see [Problems](../README.md#problems) in the README.

When opening an [issue](https://github.com/bnacci/makevid/issues), add `makevid doctor --json`. It has no keys, but it has paths, with your user name: change what you do not want to show.
