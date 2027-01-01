<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/bnacci/makevid/main/branding/makevid-logo-dark.svg">
    <img src="https://raw.githubusercontent.com/bnacci/makevid/main/branding/makevid-logo-light.svg" alt="makevid" width="320">
  </picture>
</h1>

**English** · [Português](README.pt-BR.md) · Site and documentation: [English](https://www.triooo.com.br/makevid/en), [Português](https://www.triooo.com.br/makevid/pt-BR), [Español](https://www.triooo.com.br/makevid/es), [日本語](https://www.triooo.com.br/makevid/ja)

[![Makevid MCP on mcprush](https://mcprush.com/badge/makevid-mcp/score.svg)](https://mcprush.com/to/makevid-mcp?ref=badge) ![npm/mo](https://img.shields.io/npm/dm/@triooo/makevid?label=npm%2Fmo&labelColor=211A30&color=7951CC&style=flat)[![M8ven Score](https://m8ven.ai/badge/mcp/bnacci/makevid)](https://m8ven.ai/mcp/bnacci/makevid?s=readme)

**Give your AI agent a video studio.** Ask for a promo video of your website or app, and get an MP4.

```sh
npm install -g @triooo/makevid
makevid install
```

Then, in Claude Code, Codex, Cursor, Gemini CLI or [another agent](#connect-your-agent):

> Create a promotional video of my website, acme.example.

makevid is an [MCP](https://modelcontextprotocol.io) server. Through it, the agent you already use (Claude, Codex, Cursor and others) opens your real product, uses it, records the screens, writes a script and renders a video with moving camera, animations made for the subject, titles and original music, cut on the beat. Then you ask for changes in your own words.

![Moments of a video made with makevid for a developer tool](https://raw.githubusercontent.com/bnacci/makevid/main/examples/locdev/preview.jpg)

- **Your real screens.** Websites, web apps, `localhost`, Electron, Android, iOS simulator and desktop windows, or a recording you already have.
- **No editing.** Camera, pointer, timing and sound effects are worked out from what was recorded.
- **Any shape.** Vertical for Reels, Stories, TikTok and Shorts; square; or horizontal.
- **Music with nothing to license.** It is synthesized for each video, which gets a tune of its own, with its climax on the scene that matters. Or a real song: the agent finds ones that are free to use, with their credit, and cuts the video on their beats. Or a file of yours.
- **Your photos, videos and music.** The agent asks for them first, and builds the video around them.
- **64 motion graphics.** Likes, follow, subscribe, conversations, prices, counters, charts, confetti and more, over a scene or alone.
- **On your computer.** makevid has no account, no server and no key. What your agent sees (screens and page text) goes to the AI service that agent uses.

## Contents

[Install](#install) · [Connect your agent](#connect-your-agent) · [Your first video](#your-first-video) · [What you can ask](#what-you-can-ask) · [Your colours, fonts and logo](#your-colours-fonts-and-logo) · [Each video, its own idea](#each-video-its-own-idea) · [Voice and captions](#voice-and-captions) · [What can be filmed](#what-can-be-filmed) · [Logins and privacy](#logins-and-privacy) · [Where things are](#where-things-are) · [video.json](#videojson) · [Commands](#commands) · [Tools](#tools) · [Settings](#settings) · [Problems](#problems)

## Install

You need [Node.js](https://nodejs.org) 20.12 or newer, on Windows, macOS or Linux.

```sh
npm install -g @triooo/makevid
makevid install
```

The second command finds your agents and lets you choose which ones to connect. To try without installing, `npx @triooo/makevid install`.

Already have it? `makevid update` gets the newest version and refreshes your agents. The versions are on [npm](https://www.npmjs.com/package/@triooo/makevid), and what changed in each is in the [changelog](CHANGELOG.md).

That is all. When a video needs a program that you do not have, makevid says what it is, how big it is and where it comes from, and **asks before it downloads anything**:

| Program                 | For                                                | Download                                                                 | Installed in                  |
| ----------------------- | -------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------- |
| Chromium                | Every video. Not needed if you have Chrome or Edge | 360 MB, from Playwright                                                  | Playwright's folder           |
| ffmpeg                  | Every video. Not needed if you have it             | 30 MB, from [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static) | `~/makevid/.tools`            |
| adb                     | Android apps                                       | 10 MB, from Google                                                       | `~/makevid/.tools`            |
| xdotool and ImageMagick | Desktop windows on Linux                           | A few MB, from your distribution                                         | The system                    |
| idb                     | Tapping in iOS simulators                          | About 100 MB, from Homebrew and PyPI                                     | Homebrew's and pipx's folders |

Some agents show the question in a window of their own; in others, the agent asks in the chat. If you say no, nothing is installed and it is not asked again in that session. If something needs an administrator's password, makevid gives you the command to run.

To install before the first video, run `makevid setup` (or `makevid setup adb`), which asks in the terminal.

To remove, `makevid uninstall --all` and then `npm uninstall -g @triooo/makevid`; your videos stay. [More about installing](docs/installation.md).

## Connect your agent

`makevid install` does it. For one agent, say which: `makevid install claude`. For one project only, add `--project`. To see what would change before anything does, `--dry-run`.

| Agent                                      | Name             | What it gets                       | Only in a project | Checked with the real program |
| ------------------------------------------ | ---------------- | ---------------------------------- | ----------------- | ----------------------------- |
| [Claude Code](docs/claude-code.md)         | `claude`         | Plugin                             | Yes               | Yes                           |
| [Codex](docs/codex.md)                     | `codex`          | Plugin                             | No                | Yes                           |
| [Gemini CLI](docs/gemini-cli.md)           | `gemini`         | Server and skills, or an extension | Yes               | Yes                           |
| [OpenCode](docs/opencode.md)               | `opencode`       | Server and skills                  | Yes               | Yes                           |
| [Claude Desktop](docs/claude-desktop.md)   | `claude-desktop` | Server, or a bundle to open        | No                | Not yet                       |
| [Cursor](docs/cursor.md)                   | `cursor`         | Server and skills                  | Yes               | Not yet                       |
| [VS Code (GitHub Copilot)](docs/vscode.md) | `vscode`         | Server and skills                  | Yes               | Not yet                       |
| [Windsurf](docs/windsurf.md)               | `windsurf`       | Server and skills                  | Yes               | Not yet                       |
| [Cline](docs/cline.md)                     | `cline`          | Server and skills                  | No                | Not yet                       |
| [Roo Code](docs/mcp.md)                    | `roo`            | Server and skills                  | Only so           | Not yet                       |

"Not yet" means that the files follow the agent's documentation and are tested, but nobody has opened that agent with them. [Any other MCP client](docs/mcp.md) runs the command `makevid mcp`. An agent that only has a terminal can also make videos, from pictures and clips: tell it to run `makevid guide`. The model must be able to see images.

Without the terminal, inside Claude Code:

```text
/plugin marketplace add bnacci/makevid
/plugin install makevid@bnacci
```

and for Codex, `codex plugin marketplace add bnacci/makevid` and `codex plugin add makevid@bnacci`.

There are two editions of the plugin:

|                                                | Full (`makevid@bnacci`) | [Community](docs/claude-directory.md)                         |
| ---------------------------------------------- | ----------------------- | ------------------------------------------------------------- |
| Get it                                         | The commands above      | Prepared for Claude's directory; not listed yet               |
| Plans, scripts, storyboards, captions, reviews | Yes                     | Yes                                                           |
| Films your product and renders the MP4         | Yes                     | No: it is only skills, and the server is installed separately |

Your files are safe: only makevid's entry changes, there is a copy from before, and what fails is undone. [How it works](docs/cli.md#what-happens-to-your-files).

## Your first video

Ask, in any language:

> Use makevid to make a video of my site: acme.example

The agent then:

1. writes down what you asked for, and asks only what would change the video;
2. opens the site and reads its name, colours and logo;
3. visits it, picks what is worth showing, and shows you the story in drawings;
4. records a few short scenes;
5. shows you a sheet with moments of the video, and compares it with what you asked;
6. renders the MP4 and tells you where it is.

A 30-second video has 900 frames. Rendering takes one to a few minutes, depending on the computer.

**Listen before you post.** The agent sees the video, but it does not hear it.

The more you say, the closer the first version gets. A good request has the address, who it is for, what must appear and where it will be posted:

> Make a 20-second vertical video of app.acme.example in English, for shop owners. Show how to add a product and the sales report. Close with "Try it free" and acme.example.

## What you can ask

Changes, after the first version:

- "Shorter, and start with the sales report."
- "Use our blue, #2F6BFF, the font Poppins, and calmer music."
- "The text of the second scene is too small, get closer."
- "Change the last line to *Free until March*."
- "Now a horizontal one for YouTube, and one in Spanish."
- "Show me three ideas before you start." "I like the second, but opening like the first."
- "Make an animation of coffee being poured for the opening." "Let me hear two kinds of music."
- "Make it feel like this video: ~/Desktop/liked.mp4." "At 7 seconds it is too fast."
- "Show me the story before you film." "Use the same identity as in the last video, and never say *cheap*."
- "It was better before, go back." "Show me three versions side by side."
- "Give me everything to post: vertical and square, with a cover and the text."
- "Use a real funk song, free to use." "End with a subscribe button." "Count up to our 1,284 customers."
- "Another tune." "Lofi music, with less energy." "No music, only the sounds."

And other kinds of video. There is a [skill](docs/skills.md) for each, which the agent picks by itself:

- "Create a 20-second Instagram Reel showing the new features in LocDev."
- "Record my application running on localhost:3000 and create a product demo."
- "Create a cinematic showcase of my Android application."
- "Generate a release video from the latest changelog."
- "Change the opening, make the transitions smoother and export it for YouTube Shorts."
- "A 10-second teaser with only three screens."
- "A step-by-step on how to export a report, no hook."
- "What is new in version 2.4; the changelog is in this repository."
- "Film `localhost:3000`, it is not published yet."
- "Use this recording of my iPhone: ~/Desktop/app.mov."
- "A before and after of our new dashboard."
- "Three tips for shop owners, as a list."
- "Use our mascot, ~/brand/fox.png, instead of the arrow."

## Your colours, fonts and logo

Without instructions, the agent uses the product's own colours and logo. To use others, say so at any time:

- **Colours**, as `#2F6BFF`, `#26f`, `rgb(47, 107, 255)` or `hsl(223, 100%, 59%)`: "accent #2F6BFF, dark background #0E1220". There are four: accent, dark, light and alert. One scene can also have its own: "make scene 2 yellow, with black text".
- **Fonts**, in three ways: a [Google Fonts](https://fonts.google.com) name ("use Montserrat"), a file of yours ("use ~/brand/Acme.woff2"; also woff, ttf and otf) or an address. The typed text can have another font: "titles in Poppins, typed text in Fira Code".
- **Logo and pointer**, from a file or an address: "use ~/brand/logo.svg".

Your choice is kept in the project, applies to the video that exists and to the next ones there, and wins over what was found on the site. Fonts are saved with the video, which keeps working offline. You need the right to use the font files you give.

**For every video**, not only this one, say so: "from now on, calm music and no typing". The agent keeps it in `~/makevid/preferences.md` and reads it before the next video. The file is yours to read and edit.

## Each video, its own idea

There is no standard makevid video. The agent looks at the subject, proposes two or three directions (how each one opens, moves and sounds), and you choose, mix or ask for something else. If you would rather not, say "you choose".

- **Animations** are written for your video: deliveries drawing their routes, a circle that breathes, receipts that sort themselves. Ask for what you imagine: "steam rising behind the titles". There are also ready-made backdrops, ten ways for titles to come in, marks for the words that matter, and 16 transitions, from a plain cut to a colour that spreads like a liquid.
- **Sound** is chosen by you, by ear: the agent makes samples before rendering. The music, in eleven styles from piano to funk, bossa and chiptune, is one piece from beginning to end. No two videos have the same tune, played by the same instruments, or ended in the same way, and it opens up on the scene you say is the turning point. There are 23 effects for specific moments, in the key of the music, and none is there by itself. Or use files of yours.
- **The end** is what you want: an address, your Instagram, a date, or nothing written. The agent asks.

## Voice and captions

A video has music and sounds. Voice and captions are only added **if you ask**; the agent may suggest them once.

- "Add a narration": makevid does not generate voices. The agent looks for a tool that does, first among the MCP servers, connectors and plugins that you have, and asks you before using or installing it. It writes the text, and makevid puts the voice in the video.
- "Use my voice: ~/voice/1.m4a, 2.m4a and 3.m4a": one file per scene.
- "Add captions": they follow the pauses of the voice. For exact ones, give an `.srt`.

The scene lasts as long as the voice, and the music goes down while it speaks. The tool that makes the voice receives the text it reads.

## What can be filmed

| What                                                         | What you need                                                                                                            | Say                                                    |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Website or web app                                           | Nothing                                                                                                                  | "Film acme.example" · "as on a phone" · "in dark mode" |
| Your project in development                                  | It running                                                                                                               | "Film localhost:5173"                                  |
| Electron app                                                 | The program, or its source with dependencies installed                                                                   | "Film the Electron app in this folder"                 |
| Chrome, Electron or WebView2 (Tauri on Windows) already open | It started with `--remote-debugging-port=9222`                                                                           | "Film the program on port 9222"                        |
| Android app                                                  | An emulator or a phone with USB debugging on                                                                             | "Film com.acme.app on my Android"                      |
| iOS app                                                      | A Mac with Xcode and a simulator running. To tap by itself, [`idb`](https://fbidb.io), which needs macOS 15 and Xcode 26 | "Film com.acme.App on the simulator"                   |
| Any other desktop program                                    | It open. See below for each system                                                                                       | "Film the Acme window"                                 |
| Physical iPhone, or anything else                            | A screen recording made with the device                                                                                  | "Use this recording: …"                                |

**Desktop programs** are driven with the real mouse and keyboard, so do not touch them while the agent records.

- **Windows:** nothing to install.
- **macOS:** the first time, allow Accessibility and Screen Recording for the app that runs your agent, in System Settings → Privacy & Security, and restart it.
- **Linux:** X11 only. On Wayland, record the window with the system's recorder and give the file to the agent.

**How far each one was tested.** Every change runs on Linux, Windows and macOS with real programs: websites, programs by port, and desktop windows with the real mouse and keyboard. Phones are tested on an Android emulator and an iOS simulator, not yet on a physical Android phone. If something fails, a recording always works, and an [issue](https://github.com/bnacci/makevid/issues) helps.

## Logins and privacy

- **Sites behind a login.** Ask the agent to open a visible window with a profile: "open app.acme.example in a visible window, I will log in". You type the password in the window, not in the chat. The login is kept in `~/makevid/.profiles` for next time; delete that folder to forget it, and never share it.
- **Password fields are never recorded.**
- **Private data.** Prefer an account with sample data. The agent can also blur something: "hide the e-mail at the top". Look at the preview before posting: what is in the video is what was on the screen.
- **Your real account.** The agent is told not to buy, send, publish or delete anything while filming, but it is clicking on the real product. Watch what it asks permission for.
- **What leaves your computer.** makevid itself sends nothing about you. It opens the addresses you ask for, downloads the programs you allow, the Google Fonts you name and the songs you choose, and hands screens and text to your agent.

## Where things are

Each video is a folder in `~/makevid`:

```text
~/makevid/acme/
  video.json           the script: texts, order, colours, music
  video.previous.json  the version before the last change
  .history.json        the ones before it, for "go back"
  .cache/              the scenes already rendered. Delete it at will
  style.json           the colours, fonts and logo you chose
  brief.json           what you asked for, and what the agent supposed
  screens/             what was recorded
  assets/              logo, fonts, pictures, music
  out/acme.mp4         the video
```

To give a video to somebody else, copy the folder. They can render it without recording again. Leave out `.history.json` if older texts should not go with it. The tune comes from the name of the folder, unless `music.seed` is there: keep the name, or set the seed.

## video.json

You do not need to touch this file: the agent writes it. But it is plain JSON, and you can edit it, run `makevid check acme` to find mistakes and `makevid render acme`. With `"$schema": "https://raw.githubusercontent.com/bnacci/makevid/main/schema/video.schema.json"` in it, editors such as VS Code complete the fields.

```json
{
  "language": "en",
  "format": "vertical",
  "theme": { "accent": "#2F6BFF", "dark": "#0E1220", "light": "#F4F6FB", "logo": "assets/logo-1.svg" },
  "music": { "style": "bright" },
  "scenes": [
    { "type": "hook", "seconds": 3, "lines": ["Where did", "I write", "that down?"] },
    { "type": "logo", "seconds": 3, "name": "Acme Notes", "text": "Every note, one search away" },
    { "type": "screen", "recording": "search", "title": "Search", "text": "Finds words inside pictures too" },
    { "type": "words", "words": ["Write.", "Find.", "Share."] },
    { "type": "end", "seconds": 5, "title": "Try it free", "button": "acme.example" }
  ]
}
```

| Field                                      | Values                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format`                                   | `vertical` (1080×1920), `square` (1080×1080), `horizontal` (1920×1080)                                                                                                                                                                                                                                                                        |
| `position`                                 | Where texts and pictures go: `center` (default), `top`, `bottom`, `left` or `right`. A scene can have its own                                                                                                                                                                                                                                 |
| `safe`                                     | `reels` adds margins, away from the buttons and the caption of the app. The agent uses it when you ask for a Reel                                                                                                                                                                                                                             |
| `captions`                                 | `highlight` (marks the word being said) or `plain`. Without it, there are none                                                                                                                                                                                                                                                                |
| `bpm`, `fps`                               | 70 to 160. Without it, each project has its own, inside its music style · 24, 25, 30 (default) or 60. Scenes are rounded to the beat                                                                                                                                                                                                          |
| `theme.accent`, `dark`, `light`, `alert`   | Colours, as `#2F6BFF`, `#26f`, `rgb(…)` or `hsl(…)`                                                                                                                                                                                                                                                                                           |
| `theme.logo`, `font`, `mono`, `pointer`    | Files in the project. `font` and `mono` also take the name of a Google Fonts family, such as `"Montserrat"`, downloaded once, or one file per weight: `[{ "file": "assets/a.woff2", "weight": 700 }]`. `pointer` replaces the arrow, for instance with a mascot                                                                               |
| `direction`, `decisions`                   | The idea of the video, and what you chose, so that the agent does not forget                                                                                                                                                                                                                                                                  |
| `theme.backdrop`                           | `none`, `glow`, `grid`, `dots`, `waves`, `particles`, `rays`, `rings`, `streaks`, `grain`, `confetti`, `shapes`, `aurora`, `paper`, `pulse`, `orb`, `logo` and `screen` (the product's own, out of focus), `terminal` and `chat` (your `theme.snippets`), `code` (also shows `theme.snippets`), or an animation such as `animations/steam.js` |
| `theme.motion`                             | How titles come in: `rise`, `mask`, `fade`, `track`, `slide`, `stamp`, `flip`, `wave`, `drop` or `scramble`                                                                                                                                                                                                                                   |
| `theme.transition`                         | `cut`, `fade`, `blur`, `slide`, `push`, `whip`, `zoom`, `wipe`, `light`, `morph`, `melt`, `square`, `circle`, `bars`, `curtain` or `turn`                                                                                                                                                                                                     |
| `theme.depth`                              | From 0, flat screens, to 1, turning in 3D                                                                                                                                                                                                                                                                                                     |
| `music.style`                              | `drive`, `bright`, `calm`, `lofi`, `piano`, `cinematic`, `funk`, `ambient`, `chiptune`, `bossa`, `trap` or `none`                                                                                                                                                                                                                             |
| `music.mode`                               | `major`, open, or `minor`, serious. Each style has its own                                                                                                                                                                                                                                                                                    |
| `music.energy`                             | From 0, almost no drums, to 1, everything                                                                                                                                                                                                                                                                                                     |
| `music.seed`                               | Any whole number: another tune in the same style. Without it, each project has its own                                                                                                                                                                                                                                                        |
| `music.file` with `sync`, `from`, `credit` | A song: starting where its beats fall on the cuts, or at a second; and whose it is. `song` writes them                                                                                                                                                                                                                                        |
| `cover`, `post`                            | The second of the cover, and the text and hashtags to publish: `{ "text": "…", "hashtags": ["bread"] }`. For `render --kit`                                                                                                                                                                                                                   |
| `music.cuts`                               | A sound on every change of scene: `whoosh`, `swish`, `pop`, `hit` or `tick`. Without it, none                                                                                                                                                                                                                                                 |
| `music.file`, `effects`                    | Your own audio file (you must have the right to use it) · `true` adds the sound of clicks, keys, results, list items and comparisons                                                                                                                                                                                                          |

| Scene       | What it is                                     | Fields                                                                                                                                                                                      |
| ----------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `animation` | An animation written for this video            | `file`, `data`, `images`, `title`, `text`                                                                                                                                                   |
| `hook`      | Short lines that come in one by one            | `lines`, `highlight`, `effect` (`typed` is a cursor writing)                                                                                                                                |
| `logo`      | The logo and the name                          | `name`, `badge`, `text`                                                                                                                                                                     |
| `screen`    | A recording, picture or clip in a frame        | `title`, `text`, one of `recording`, `image`, `clip` or, before filming, `sketch`; `device`, `result`, `focus`, `zoom`, `from`, `speed`, `camera`, `shots`, `clicks`                        |
| `video`     | A clip of yours over the whole frame           | `clip`, `from`, `speed`, `volume` (of its own sound), `title`, `text`                                                                                                                       |
| `photos`    | Two to nine pictures of yours                  | `images`, `layout` (`cut`, `grid`, `stack`), `title`, `text`                                                                                                                                |
| `graphic`   | Motion graphics alone                          | `graphics`, `title`, `text`                                                                                                                                                                 |
| `image`     | A full-screen picture                          | `image`, `title`, `text`                                                                                                                                                                    |
| `text`      | A statement                                    | `title`, `text`                                                                                                                                                                             |
| `compare`   | Before and after                               | `before` and `after`, each with `image` or `text`, and `label`; `title`, `text`                                                                                                             |
| `list`      | Items that enter one by one                    | `items`, `title`, `marker` (`check`, `number`, `cross` or `dot`)                                                                                                                            |
| `quote`     | What somebody said                             | `quote`, `author`, `role`, `image`                                                                                                                                                          |
| `words`     | One word per beat                              | `words`, `backgrounds`                                                                                                                                                                      |
| `end`       | A last sentence. Any scene can be the last one | `title`, `layout` (`center` under the logo, `fill` the frame, `corner`), `text`, `logo` (`false` leaves it out), `button` (an address, a handle…), `style` (`plain`, `underline`, `button`) |

Every scene takes `seconds`, `voice` (`{"file": "assets/voice.wav", "text": "What it says"}`), `sounds` (`[{"at": 1.2, "sound": "ding"}]`, or with a `file`) and `leave`, its own transition. `id` names it, for edits such as `scenes[pricing].title`, and `moment` tells the music what it is: `reveal`, `build` or `quiet`. In `screen`, `focus` is what the camera ends on: words of the screen, such as `"Export"`, or `[x, y, width, height]`. `graphics` puts motion graphics over it: `[{"kind": "subscribe", "at": 1}]`, with `like`, `subscribe`, `follow`, `social`, `reactions`, `counter`, `comment`, `notification`, `rating`, `progress`, `bars`, `countdown`, `name`, `callout`, `sticker` and `swipe` ([their fields](guide/motion.md#motion-graphics)). Those with a title take `motion` and `emphasis` (`{"text": "at eight", "style": "marker"}`; also `underline`, `sketch`, `circle` and `color`). All but `words` take `backdrop` and `background`: `accent`, `dark`, `light`, `alert` or any colour, and `color` for the text. [`guide.md`](guide.md), which the agent reads, explains how to use them well. [`examples/locdev`](examples/locdev) is a complete project.

**To change the animation itself**, `makevid eject <project>` copies the page that draws the video to the project as `stage.html`. That video then uses your copy.

## Commands

| Command                                          | What it does                                                                                                 |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `makevid install [agent…]`, `uninstall [agent…]` | Connects and disconnects your agents                                                                         |
| `makevid agents`                                 | The agents found, and which have makevid                                                                     |
| `makevid doctor`                                 | Finds out what is wrong, and says what to do                                                                 |
| `makevid update`                                 | Updates makevid and what it added to the agents                                                              |
| `makevid mcp`                                    | The server your agent runs                                                                                   |
| `makevid setup [adb] [window] [idb]`             | Checks the programs and offers to install the missing ones. `--yes` skips the question                       |
| `makevid guide [topic]`                          | How to make a video with only a terminal, for agents without the MCP server                                  |
| `makevid schema`                                 | The JSON Schema of `video.json`                                                                              |
| `makevid new <project> [template]`               | Starts a video from a template. Without one, says which there are                                            |
| `makevid animation <project> <name>`             | Moments of `animations/<name>.js`, on one image                                                              |
| `makevid listen <project> [what…]`               | Samples to hear: styles, as `lofi` or `drive:0.8`, and effects, as `pop`. Without them, three different ones |
| `makevid brief <project>`                        | What was asked for, and whether the video has it                                                             |
| `makevid add <project> [files…]`                 | Brings your pictures, videos and music, or what is in the `inbox/` of the project                            |
| `makevid gallery <project> [family]`             | The motion graphics, to choose by looking                                                                    |
| `makevid storyboard <project>`                   | One frame of each scene, before filming                                                                      |
| `makevid reference <project> <file>`             | Measures a video that you like: pace, colours, music                                                         |
| `makevid at <project> <second>`                  | What there is at a second, and how to change it                                                              |
| `makevid product [name]`                         | What is known of a product, from earlier videos                                                              |
| `makevid brand-profile [name]`                   | The brands that are kept; `--save <project>`, `--use <project>`                                              |
| `makevid song <project> <words…>`                | Real songs that are free to use; `--use <id>` puts one in the video, on its beats                            |
| `makevid brand <project> <address>`              | Colours, fonts and logo of a website, as JSON with a `theme` ready to use                                    |
| `makevid check <project> [--json]`               | What is wrong, how to fix it, and how long the render takes                                                  |
| `makevid preferences [add "…"\|remove <number>]` | What you want in every video                                                                                 |
| `makevid inspect <project> [--json]`             | Measures the video as it is drawn, with a score: contrast, size, what is cut or has no time to be read       |
| `makevid fix <project>`                          | Applies the corrections of `check` and `inspect`                                                             |
| `makevid preview <project> [times]`              | Moments of the video on one image, such as `1.5,4,7`. `--scene 2`: how that scene moves                      |
| `makevid compare <project> <files…>`             | Several versions on one image, to choose                                                                     |
| `makevid history <project> [undo\|redo]`         | The versions of a video, back and forward                                                                    |
| `makevid still <project> <second>`               | One full-size frame, for a cover                                                                             |
| `makevid render <project>`                       | The MP4. `--draft`: small and fast. `--kit`: also cover, text and `.srt`                                     |
| `makevid eject <project>`                        | Copies the animation page, to edit                                                                           |
| `makevid config`                                 | The configuration for a desktop app, with full paths                                                         |

The first four have options such as `--project`, `--dry-run` and `--json`: [all of them](docs/cli.md).

`<project>` is a name in `~/makevid` or the path of a folder with a `video.json`. To try it without an agent:

```sh
git clone https://github.com/bnacci/makevid
makevid render makevid/examples/locdev
```

## Tools

What the agent gets: `guide` (how to make a good video), `brief` (what you asked for, and whether the video has it), `storyboard`, `reference` (a video you like, measured), `at_second` (a comment about a second), `product` and `brand_profile` (what is known for the next video), `setup`, `open`, `look`, `act`, `record`, `close`, `brand` (name, colours, fonts and logo of a site), `set_style`, `add_file` (your pictures, videos, music and logo), `gallery` (the motion graphics, drawn), `template`, `animation` (keeps one that the agent wrote, and shows it), `listen` (samples of music and effects), `song` (real ones, free to use), `save_video`, `edit_video`, `get_video`, `history` (back and forward), `preview`, `inspect` (measures what is hard to read), `fix`, `compare_versions` (several ideas on one image), `render`, `render_status`, `preferences` and `render_cancel`. There is also a `make-video` prompt, for clients that list prompts.

## Settings

Environment variables, all optional:

| Variable           | What it does                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| `MAKEVID_HOME`     | Where the projects are. Default: `~/makevid`                                                            |
| `MAKEVID_CHROMIUM` | Path of the browser to use                                                                              |
| `MAKEVID_FFMPEG`   | Path of ffmpeg                                                                                          |
| `MAKEVID_ADB`      | Path of `adb`                                                                                           |
| `MAKEVID_WORKERS`  | Pages drawing at the same time. Default: one per processor core, at most 8. Lower it if memory runs out |

## Problems

| What happens                                                | What to do                                                                                                                                                                                       |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The agent does not see makevid                              | Run `makevid doctor` in a terminal and do what it says; then open a new session. [More](docs/troubleshooting.md)                                                                                 |
| `makevid` or `node` not found, only in a desktop app        | The app does not see your terminal's PATH. `makevid install <agent>` writes the full paths; run it again if you change Node.js. For an app that is not in the list, `makevid config` prints them |
| Chromium or ffmpeg is missing                               | `makevid setup`                                                                                                                                                                                  |
| A download is blocked by the network                        | Install the program yourself: `winget install ffmpeg`, `brew install ffmpeg` or `sudo apt install ffmpeg`. Chrome or Edge replaces Chromium                                                      |
| The site asks to prove you are human, or blocks the browser | Open it with a visible window and a profile, and pass the check yourself. If it still refuses, use a screen recording                                                                            |
| The agent answered before the video was ready               | Ask "is it ready?". Rendering goes on while the session is open                                                                                                                                  |
| Text on the screens is too small                            | "Get closer in scene 3", or "record it in a smaller window"                                                                                                                                      |
| macOS: black pictures, or clicks do nothing                 | Allow Accessibility and Screen Recording, and restart the app that runs the agent                                                                                                                |
| Android: letters with accents are not typed                 | `adb` only types plain letters. Type it on the phone yourself when the agent asks                                                                                                                |
| Memory runs out while rendering                             | `MAKEVID_WORKERS=2`                                                                                                                                                                              |

## Contributing

[`AGENTS.md`](AGENTS.md) shows how the code is organised. `pnpm install`, `pnpm test`. [All the documentation](docs/README.md).

## License

[Apache 2.0](LICENSE). The videos you make are yours. The bundled fonts, Instrument Sans and JetBrains Mono, use the SIL Open Font License. ffmpeg, which is downloaded only if you allow it, has its own license (GPL). The name, logo and screens in `examples/locdev` belong to LocDev.
