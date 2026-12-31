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
| `makevid listen <project> [what…]` | Samples to hear, in `out/`: styles, as `lofi` or `drive:0.8` (energy) or `drive:0.8:5` (seed), and effects, as `pop`. Without them, three different ones for that video |
| `makevid brief <project> [--json]` | Compares the video with what was asked, in `brief.json`. Ends with 1 if something is not as asked |
| `makevid add <project> [files…]` | Brings pictures, videos, music, a logo or a whole folder into the project, and says what each one is and how to use it. Without files, what is in its `inbox/` |
| `makevid gallery <project> [family]` | The motion graphics as they look: `social`, `messages`, `actions`, `numbers`, `information` or `frame` |
| `makevid storyboard <project>` | One frame of each scene, before filming |
| `makevid reference <project> <file>` | Measures a video that you like |
| `makevid at <project> <second>` | What there is at a second of the last rendered video, and how to change it |
| `makevid product [name]` | What is known of a product |
| `makevid brand-profile [name] [--save\|--use <project>]` | The identity of a brand, for all its videos |
| `makevid song <project> <words…>` | Real songs that are free to use, with license and page. `--use <id>` downloads one and puts it in the video; `--use <id> <file>`, one that you downloaded |
| `makevid brand <project> <address>` | Colours, fonts and logo of a website, as JSON with a `theme` ready to use |
| `makevid check <project> [--json]` | What is wrong, how to fix it, and how long the render takes |
| `makevid preferences [add "…"\|remove <number>]` | What you want in every video |
| `makevid inspect <project> [--json]` | Measures the video as it is drawn |
| `makevid fix <project>` | Applies the corrections of `check` and `inspect` |
| `makevid preview <project> [times]` | Moments on one image, such as `1.5,4,7`. `--scene 2`, or `--scene pricing` with an id: twelve moments of that scene |
| `makevid compare <project> <files…>` | Two to four versions on one image. Each file is a `video.json`, or a list of edits |
| `makevid history <project> [undo\|redo]` | What each change did; one version back, or forward |
| `makevid still <project> <second>` | One full-size frame, for a cover |
| `makevid render <project>` | The MP4. With `--draft`, `--kit` and `--formats` |
| `makevid eject <project>` | Copies the animation page, to edit |
| `makevid config` | The configuration for a desktop app, with full paths |

### `check`

```sh
makevid check acme          # one problem per line
makevid check acme --json   # for agents and scripts
```

Each problem has `severity`, `code`, `path`, `message` and, when there is one, a `suggestion` and the `edits` that solve it, in the format of the `edit_video` tool. An `error` stops the render, and the command ends with 1; a `warning` does not. `notes` need nothing from you. `estimate` has frames, seconds and megabytes, as a range: from common computers at first, and from your own after the first render. [An example](../guide/terminal.md#what-check-answers).

### `inspect` and `fix`

`check` reads the script; `inspect` also draws it, and measures every text at the moment when its scene is at rest: where it is, how large, its contrast over what is really behind it, whether it is cut, covered or under an app's buttons, and whether there is time to read it. It gives a score, the `problems`, which are facts, and the `suggestions`, which are opinions. `out/inspect.jpg` has the problems framed in red. The score starts at 100 and goes down by 12 for a problem, 6 for a warning and 3 for a suggestion: it does not say whether the idea is good.

`fix` applies the `edits` of both, looks again, and says what it changed and what is left. It never writes or cuts a text. `makevid history <project> undo` takes one round of it back.

### `render`

| Option | |
| --- | --- |
| `--draft` | 480 pixels and 15 frames a second, in `out/<project>-draft.mp4`: to see it move |
| `--kit` | Also a cover (`cover`, or a frame of the reveal), the text of `post` in a `.txt`, and the `.srt` of the voices that have their text |
| `--formats vertical,square,horizontal` | A kit with one MP4 and one cover for each. The scenes are laid out again for each format |

Each scene is kept in the project's `.cache/`. The next render draws only the scenes in which something that is seen changed, and their neighbours, which share a transition with them. A render that was stopped goes on from the last whole scene. The music is always made again. The folder is about as large as the video, and can be deleted.

### `brief`

`brief.json` has the request, and one item for each thing that was asked. `said` keeps the user's words; an item without it is a guess, and is shown as one. makevid checks by itself the length, the format, the margins of a Reel, and the words that must or must not be there, also on the recorded screens. For the rest, whoever looks at the preview says which scene shows it, and that holds until the scene changes. [An example](../guide/terminal.md#briefjson).

### `reference`

Reads the first three minutes of a video file and says how long its shots are, how many changes are soft, how much it moves, its colours, and the tempo and climax of its music. It goes in `reference.json`, with one frame of each shot in `out/reference.jpg`. It is for the pace and the feeling: nothing of that video enters yours. It does not download from YouTube, Instagram or TikTok.

### `at`

The second is the one of the MP4 that was rendered last, even if the script changed since: scenes that moved are followed. It says what is there, whether it is an entrance or a transition, and the edits to make it slower, faster, closer, softer or quieter.

### `product` and `brand-profile`

Kept in `~/makevid/.products` and `~/makevid/.brands`, and written by the agent or by you. Of an address, only the site and the path are kept. A brand has colours, fonts, logo and pointer, with their files, how it speaks (`tone`) and words that it never says (`avoids`), which `brief` looks for in every video that uses it.

### `song`

Searches the Internet Archive's netlabels, ccMixter and Openverse, with one to three words in English. Only public domain, CC0 and CC BY are shown: no license against selling (NC), against changes (ND) or that makes the video free too (SA), and no covers or remixes of somebody else's song. The license is read again before the download. ccMixter gives its files to people, not to programs: download it on its page and give the file.

The tempo of the song is worked out from its sound. The video takes it, so that its cuts fall on the beats, and with a `reveal` the song starts where it opens up on it. A CC BY song has to be credited where you publish: `render --kit` writes the line in the text.

makevid does not check who really owns a song: the license is what the uploader declared, with the page kept in `music.credit`. A platform can still claim a free song by mistake; that page is the answer.

### `brand`

Opens the page in a browser that is not shown. The logo candidates go to the project's `assets/`, and `logosImage` is a picture with all of them. `theme` only has what is clear on the page: colours that are not there were not found.

### `preferences`

They are the lines that start with `- ` in `~/makevid/preferences.md`, at most 40. The rest of the file is left as it is.
