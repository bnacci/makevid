# Changelog

## 0.3.1

- Code on screen, such as `<picture>`, is no longer taken for a part of a template that was left to fill in. The video was right, but `check` warned about it and the score of `inspect` went down.

## 0.3.0

The agent measures what it delivers, changes only what you ask for, and no two videos sound the same.

- **Every video has its own music.** Without a `seed`, all of them had the same tune. Now key, chords, rhythm, melody and tempo come from the project, and so do the instruments that play it, who comes in first and how it ends. Before, all the pieces of a style had the same band, 120 beats per minute and the same four notes at the end. `music.ending` chooses it, `loop` included. `check` says when a seed is the one of another video. The guide shows the agent what your last videos were like, so that it does not repeat them.
- **Ends that do not repeat.** The guide decides the end with the opening, no template finishes with the same card any more, and `check` says when a video ends like one of the last two. `end` has two new layouts, `fill` and `corner`.
- **Six more styles**: `cinematic`, `funk`, `ambient`, `chiptune`, `bossa` and `trap`. `music.mode` chooses `major` or `minor`.
- **The music has a climax.** `moment: "reveal"` in a scene makes it hold its breath and open up exactly there; `build` and `quiet` prepare it. Only where the script asks.
- **`listen` proposes** three different tunes by itself, can give only a few seconds around the climax, and tells the agent, which cannot hear, the key, tempo, chords and loudness of each scene.
- **The agent keeps to what you asked.** `brief` writes down your request, with what you said apart from what it supposes, asks only what would change the video, and compares the result with each item before delivering: length, format, words that must or must not appear. What only eyes can tell has to be looked at, again if the scene changes.
- **"Something like this one."** `reference` measures a video that you like: length of the shots, kind of cuts, movement, colours, tempo and climax. Its content stays out.
- **"At 7 seconds it is too fast."** `at_second` finds the scene, in the video that you saw even if the script changed, and brings the edits.
- **The story before filming.** `sketch` holds the place of a screen, and `storyboard` shows every scene on one image. Drafts can have them; the final video cannot.
- **The second video starts further on.** `product` keeps the screens of a product and what each one is good for, and `open` shows it. `brand_profile` gives the identity of a brand to any project, and `brief` looks for the words that it never says.
- **Real songs, free to use.** `song` finds them in the Internet Archive's netlabels, ccMixter and Openverse: only public domain, CC0 and CC BY, without covers. The video takes the tempo of the one you choose, its cuts fall on the beats, and the song opens up on the reveal. The credit goes in the text of the kit.
- **Your photos, videos and music.** The first question of every conversation and of every new video is what you have for it, and a new video does not start before your answer. Send the files, their folder or an address, or leave them in the `inbox` folder of the project: `add_file` and `makevid add` bring them all at once, show them on one image and say what each one is good for, with the tempo of a song.
- **Two new scenes for them**: `video`, a clip over the whole frame, with its own sound if you want it and the music lower under it; and `photos`, two to nine pictures on the beat, in a mosaic or as prints on a table.
- **64 motion graphics**, over any scene with `graphics`, or alone in the new scene `graphic`: likes, follow, subscribe and whole profiles, conversations, polls, prices, coupons, buttons, counters, charts, steps, checklists, dates, names, logos, arrows drawn by hand, a spotlight, confetti and more. Buttons and numbers in the language of the video. `gallery` and `makevid gallery` show each family, and the guide has a new topic, `graphics`.
- **`makevid inspect`** draws the video and measures every text: contrast over what is behind it, size, what is cut, covered, under an app's buttons or without time to be read. A score, problems with their fixes and, apart, suggestions. **`makevid fix`** applies the fixes.
- **Only what changed is rendered.** Scenes are kept, so changing the end does not draw the rest again, and a render that was stopped goes on. `render_status` says how long is left.
- **Drafts**: `render --draft` makes a small video several times faster, and `preview --scene` shows a scene in twelve moments, to judge movement.
- **Versions side by side**: `compare` draws two to four ideas on one image, to choose by looking.
- **Undo and redo**: `makevid history`, and the `history` tool. Each change says what it changed.
- **The kit to publish**: `render --kit` adds a cover, the text of `post`, an `.srt` of the voices and, with `--formats`, other shapes.
- **The camera goes to words**: `"focus": "Export"`, for recordings made from this version on.
- **Scenes with a name**: `id`, and edits such as `scenes[pricing].title`.
- **Eight more backdrops**: `aurora`, `paper`, `pulse`, `orb`, which crosses the cuts, `logo` and `screen`, from the product itself, `terminal` and `chat`. A new entrance, `drop`; a new transition, `turn`; a new mark, `sketch`.
- Videos filmed upright on a phone keep their shape. Before, makevid measured them lying down.
- `music.effects` also gives a sound to list items and comparisons.
- The highlighted line of a `hook` has the colour of the theme. Before, on a dark background it was always the same red.
- A browser that does not open gives way to another Chromium of the computer, and `makevid doctor` says which were tried. Before, a wrong `MAKEVID_CHROMIUM` stopped everything.

**If you render an old video again**, its tune will be another one, even with the same `seed`, and its lengths can change by some tenths of a second, because each project now has its own tempo: `"bpm": 120` keeps the old one. Its MP4 is not touched until then.

## 0.2.0

Each video starts from its own idea, chosen with you, and the agent checks what it makes.

- **Directions to choose from.** The agent proposes two or three ideas, with how each one opens, moves and sounds, before recording. The guide no longer has a standard script.
- **Animations written for the video**: the `animation` tool keeps what the agent draws, as a scene or as a backdrop, and shows moments of it. The guide has a new topic, `motion`.
- **Typing is no longer the default** of `hook`: it is `effect: "typed"`. The default backdrop is none.
- **15 transitions**, ten of them with both scenes on screen: `fade`, `blur`, `slide`, `push`, `whip`, `zoom`, `wipe`, `light`, `morph` (the next colour spreads like a liquid) and `melt` (one background turns into the other). Each scene can have its own.
- **Text effects**: nine ways for titles to come in, for the video or for one scene, and `emphasis` to mark the words that matter with a marker, a line, a circle or a colour.
- **The end is yours.** The agent asks if you want an address, a contact or nothing, and builds an end for the video. The button is only one of three looks, and the logo can stay out.
- **The music is one continuous piece.** Before, it stopped and started with each kind of scene. No effect sounds by itself any more: there are 23 to place on specific moments, in the key of the music, or files of yours.
- **Three skills that every agent reads**: `unslop`, so that the video does not look made by an AI, `on-track` and `save-tokens`. `decisions`, in `video.json`, keeps what you chose.
- **Ten backdrops**, also per scene, and `theme.depth`.
- **`listen`**: samples of the music and of the effects, to choose by ear before rendering. The guide has a new topic, `sound`.

- **`makevid check`**, with `--json`: every problem of a video says where it is, what to do and the exact edits. The tools of the MCP server answer the same way. A misspelled field gets "did you mean".
- **JSON Schema** of `video.json`, in `schema/video.schema.json` and with `makevid schema`. The file can name it in `$schema`.
- **`makevid guide`** teaches agents that only have a terminal, without the MCP server.
- **Fonts by name in `video.json`**: `"font": "Montserrat"` is downloaded from Google Fonts once and kept with the video.
- **`makevid brand`** reads the colours, fonts and logo of a website. In both, `theme` comes ready to use.
- **An estimate before rendering**: frames, time and size. After the first render, it comes from that computer's own speed.
- **Preferences** that go from one video to the next, in `~/makevid/preferences.md`: a file you can read and edit.
- **Three new scenes**: `compare` (before and after, with pictures or numbers), `list` (items that enter one by one) and `quote` (somebody's words, with name and picture).
- **Narration**: a voice file per scene. The scene lasts as long as the voice, the music goes down under it, and list items enter when they are said. makevid does not generate voices: the agent looks for a tool that does, first among yours, and asks before using it.
- **Captions** that follow the voice, only when you ask for them; exact with an `.srt` or `.vtt`.
- **Music**: styles `lofi` and `piano`, and `energy` from 0 to 1 for all of them.
- **Templates** for launches, before and after, tutorials, profiles, testimonials and tips: `makevid new` and the `template` tool.
- **Everything in the middle.** Titles, screens, lists and quotes are centred in every format. `position` moves them, for the video or for one scene: `top`, `bottom`, `left` or `right`. Before, titles started at the left.
- **Margins for Reels.** Ask for a Reel, and texts and pictures stay away from the buttons and the caption of the app: `safe: "reels"`. The other videos have no such margins.
- **A phone is always whole in the picture.** Before, a vertical video cut its lower part.
- Without ffmpeg, makevid says so, instead of saying that a picture is broken.
- A typed opening is in the middle, with its cursor after the last letter, in any font and writing. Before, it was off with Japanese, for example.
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
