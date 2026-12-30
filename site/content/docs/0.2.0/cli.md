# Commands

## Agents

| Command | What it does |
| --- | --- |
| `makevid install [agent…]` | Connects makevid. Without names, lets you choose |
| `makevid uninstall [agent…]` | Removes what `install` added, and nothing else |
| `makevid agents` | The agents found, and which have makevid |
| `makevid doctor` | Checks the server, its programs and each connection, with what to do |
| `makevid update` | Updates makevid and what it added to the agents |
| `makevid version` | The version |

Agents: `claude`, `claude-desktop`, `codex`, `cursor`, `gemini`, `vscode`, `windsurf`, `cline`, `opencode` and `roo`.

| Option | |
| --- | --- |
| `--all` | Every agent found (`install`), or every one that has makevid (`uninstall`) |
| `--global`, `-g` | For your user. It is the default |
| `--project` | Only for the folder you are in. What is written works on other computers |
| `--mcp` | Only the server, without plugin or skills |
| `--dry-run` | Shows each change, and makes none |
| `--yes`, `-y` | No questions |
| `--json` | The result as JSON, on stdout |
| `--verbose` | Also the commands that ran and where the copies are |
| `--help`, `-h` | Help of that command |

Without a terminal, or with `CI` set, nothing is asked: say the names, `--all` or `--yes`. `NO_COLOR` is respected. The command ends with 1 if something failed.

```sh
makevid install claude cursor      # these two
makevid install --all --dry-run    # what would change
makevid install vscode --project   # only this repository
makevid agents --json
```

### What happens to your files

- With Claude Code and Codex, makevid uses their own `plugin` commands. With the others, it changes one entry of one file. Comments, spacing and other servers stay as they are.
- A file that is not valid JSON is not touched. Another server that is already called `makevid` is not touched either: you are told.
- Before a change, the file is copied to `~/makevid/.backups`, readable only by you. If a step fails, the previous ones are undone.
- Running it again changes nothing, and corrects paths that no longer exist.

## Videos

| Command | What it does |
| --- | --- |
| `makevid mcp` | The server; your agent runs it |
| `makevid setup [adb] [window] [idb]` | Checks the programs and offers to install the missing ones |
| `makevid guide [topic]` | How to make a video with only a terminal, for agents without the MCP server |
| `makevid schema` | The JSON Schema of `video.json` |
| `makevid new <project> [template]` | Starts a video from a template. Without one, says which there are |
| `makevid animation <project> <name> [backdrop]` | Moments of `animations/<name>.js`, on one image; with `backdrop`, behind a title |
| `makevid listen <project> <what…>` | Samples to hear, in `out/`: styles, as `lofi` or `drive:0.8` (energy) or `drive:0.8:5` (seed), and effects, as `pop` |
| `makevid brand <project> <address>` | Colours, fonts and logo of a website, as JSON with a `theme` ready to use |
| `makevid check <project> [--json]` | What is wrong, how to fix it, and how long the render takes |
| `makevid preferences [add "…"\|remove <number>]` | What you want in every video |
| `makevid preview <project> [times]` | Moments on one image, such as `1.5,4,7` |
| `makevid still <project> <second>` | One full-size frame, for a cover |
| `makevid render <project>` | The MP4 |
| `makevid eject <project>` | Copies the animation page, to edit |
| `makevid config` | The configuration for a desktop app, with full paths |

### `check`

```sh
makevid check acme          # one problem per line
makevid check acme --json   # for agents and scripts
```

Each problem has `severity`, `code`, `path`, `message` and, when there is one, a `suggestion` and the `edits` that solve it, in the format of the `edit_video` tool. An `error` stops the render, and the command ends with 1; a `warning` does not. `notes` need nothing from you. `estimate` has frames, seconds and megabytes, as a range: from common computers at first, and from your own after the first render. [An example](../guide/terminal.md#what-check-answers).

### `brand`

Opens the page in a browser that is not shown. The logo candidates go to the project's `assets/`, and `logosImage` is a picture with all of them. `theme` only has what is clear on the page: colours that are not there were not found.

### `preferences`

They are the lines that start with `- ` in `~/makevid/preferences.md`, at most 40. The rest of the file is left as it is.
