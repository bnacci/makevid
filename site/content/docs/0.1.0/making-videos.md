# Making videos

What you can ask, what can be filmed, and the file behind each video.

## Your first video

Ask, in any language:

> Use makevid to make a video of my site: acme.example

The agent then:

1. opens the site and reads its name, colours and logo;
2. visits it, and picks what is worth showing;
3. records a few short scenes;
4. writes the script and shows you a sheet with moments of the video;
5. renders the MP4 and tells you where it is.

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
- "Another tune." "No music, only the sounds."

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
- "Use our mascot, ~/brand/fox.png, instead of the arrow."

## Your colours, fonts and logo

Without instructions, the agent uses the product's own colours and logo. To use others, say so at any time:

- **Colours**, as `#2F6BFF`, `#26f`, `rgb(47, 107, 255)` or `hsl(223, 100%, 59%)`: "accent #2F6BFF, dark background #0E1220". There are four: accent, dark, light and alert. One scene can also have its own: "make scene 2 yellow, with black text".
- **Fonts**, in three ways: a [Google Fonts](https://fonts.google.com) name ("use Montserrat"), a file of yours ("use ~/brand/Acme.woff2"; also woff, ttf and otf) or an address. The typed text can have another font: "titles in Poppins, typed text in Fira Code".
- **Logo and pointer**, from a file or an address: "use ~/brand/logo.svg".

Your choice is kept in the project, applies to the video that exists and to the next ones there, and wins over what was found on the site. Fonts are saved with the video, which keeps working offline. You need the right to use the font files you give.

## What can be filmed

| What | What you need | Say |
| --- | --- | --- |
| Website or web app | Nothing | "Film acme.example" · "as on a phone" · "in dark mode" |
| Your project in development | It running | "Film localhost:5173" |
| Electron app | The program, or its source with dependencies installed | "Film the Electron app in this folder" |
| Chrome, Electron or WebView2 (Tauri on Windows) already open | It started with `--remote-debugging-port=9222` | "Film the program on port 9222" |
| Android app | An emulator or a phone with USB debugging on | "Film com.acme.app on my Android" |
| iOS app | A Mac with Xcode and a simulator running. To tap by itself, [`idb`](https://fbidb.io), which needs macOS 15 and Xcode 26 | "Film com.acme.App on the simulator" |
| Any other desktop program | It open. See below for each system | "Film the Acme window" |
| Physical iPhone, or anything else | A screen recording made with the device | "Use this recording: …" |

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
- **What leaves your computer.** makevid itself sends nothing about you. It opens the addresses you ask for, downloads the programs you allow and the Google Fonts you name, and hands screens and text to your agent.

## Where things are

Each video is a folder in `~/makevid`:

```text
~/makevid/acme/
  video.json           the script: texts, order, colours, music
  video.previous.json  the version before the last change
  style.json           the colours, fonts and logo you chose
  screens/             what was recorded
  assets/              logo, fonts, pictures, music
  out/acme.mp4         the video
```

To give a video to somebody else, copy the folder. They can render it without recording again.

## video.json

You do not need to touch this file: the agent writes it. But it is plain JSON, and you can edit it and run `makevid render acme`.

```json
{
  "language": "en",
  "format": "vertical",
  "theme": { "accent": "#2F6BFF", "dark": "#0E1220", "light": "#F4F6FB", "logo": "assets/logo-1.svg" },
  "music": { "style": "bright", "seed": 3 },
  "scenes": [
    { "type": "hook", "seconds": 3, "lines": ["Where did", "I write", "that down?"] },
    { "type": "logo", "seconds": 3, "name": "Acme Notes", "text": "Every note, one search away" },
    { "type": "screen", "recording": "search", "title": "Search", "text": "Finds words inside pictures too" },
    { "type": "words", "words": ["Write.", "Find.", "Share."] },
    { "type": "end", "seconds": 5, "title": "Try it free", "button": "acme.example" }
  ]
}
```

| Field | Values |
| --- | --- |
| `format` | `vertical` (1080×1920), `square` (1080×1080), `horizontal` (1920×1080) |
| `bpm`, `fps` | 70 to 160, default 120 · 24, 25, 30 (default) or 60. Scenes are rounded to the beat |
| `theme.accent`, `dark`, `light`, `alert` | Colours, as `#2F6BFF`, `#26f`, `rgb(…)` or `hsl(…)` |
| `theme.logo`, `font`, `mono`, `pointer` | Files in the project. `font` and `mono` also take one file per weight: `[{ "file": "assets/a.woff2", "weight": 700 }]`. `pointer` replaces the arrow, for instance with a mascot |
| `theme.backdrop` | `code` (shows `theme.snippets`), `shapes` or `none` |
| `theme.transition` | `square`, `circle`, `slide` or `cut` |
| `music.style` | `drive`, `bright`, `calm` or `none` |
| `music.seed` | Any whole number: another tune in the same style |
| `music.file`, `effects` | Your own audio file (you must have the right to use it) · `false` turns the sound effects off |

| Scene | What it is | Fields |
| --- | --- | --- |
| `hook` | Text typed by a cursor | `lines`, `highlight` |
| `logo` | The logo and the name | `name`, `badge`, `text` |
| `screen` | A recording, picture or clip in a frame | `title`, `text`, one of `recording`, `image`, `clip`; `device`, `result`, `focus`, `zoom`, `from`, `speed`, `camera`, `shots`, `clicks` |
| `image` | A full-screen picture | `image`, `title`, `text` |
| `text` | A statement | `title`, `text` |
| `words` | One word per beat | `words`, `backgrounds` |
| `end` | Call to action and address | `title`, `text`, `button` |

Every scene takes `seconds`, and all but `words` take `background`: `accent`, `dark`, `light`, `alert` or any colour, and `color` for the text. [`guide.md`](../guide.md), which the agent reads, explains how to use them well. [`examples/locdev`](../examples/locdev) is a complete project.

**To change the animation itself**, `makevid eject <project>` copies the page that draws the video to the project as `stage.html`. That video then uses your copy.
