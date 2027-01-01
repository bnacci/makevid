# Making videos

What you can ask, what can be filmed, and the file behind each video.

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

And other kinds of video. There is a [skill](skills.md) for each, which the agent picks by itself:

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

Every scene takes `seconds`, `voice` (`{"file": "assets/voice.wav", "text": "What it says"}`), `sounds` (`[{"at": 1.2, "sound": "ding"}]`, or with a `file`) and `leave`, its own transition. `id` names it, for edits such as `scenes[pricing].title`, and `moment` tells the music what it is: `reveal`, `build` or `quiet`. In `screen`, `focus` is what the camera ends on: words of the screen, such as `"Export"`, or `[x, y, width, height]`. `graphics` puts motion graphics over it: `[{"kind": "subscribe", "at": 1}]`, with `like`, `subscribe`, `follow`, `social`, `reactions`, `counter`, `comment`, `notification`, `rating`, `progress`, `bars`, `countdown`, `name`, `callout`, `sticker` and `swipe` ([their fields](../guide/motion.md#motion-graphics)). Those with a title take `motion` and `emphasis` (`{"text": "at eight", "style": "marker"}`; also `underline`, `sketch`, `circle` and `color`). All but `words` take `backdrop` and `background`: `accent`, `dark`, `light`, `alert` or any colour, and `color` for the text. [`guide.md`](../guide.md), which the agent reads, explains how to use them well. [`examples/locdev`](../examples/locdev) is a complete project.

**To change the animation itself**, `makevid eject <project>` copies the page that draws the video to the project as `stage.html`. That video then uses your copy.
