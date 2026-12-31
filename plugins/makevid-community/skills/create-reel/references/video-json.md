<!-- Generated from src/spec.js by scripts/sync.mjs. -->
# video.json

The script of a video as makevid reads it. Unknown fields are refused, so use only these. Files are paths inside the project, such as `assets/logo.svg`, and colours look like `#2F6BFF`.

## The video

| Field | Value | What it is |
| --- | --- | --- |
| `title` | text, up to 80 characters |  |
| `language` | text, up to 12 characters | Language of the texts, such as pt-BR |
| `format` | vertical, square, horizontal. Default vertical | 1080x1920 (Reels, Stories, TikTok, Shorts), 1080x1080 or 1920x1080 |
| `bpm` | 70 to 160 | Tempo of the music; cuts fall on the beat. Default 120, or the one of the style: ambient 80, lofi 84, piano 92, cinematic 96, funk 108, bossa 126, chiptune and trap 140 |
| `fps` | 24, 25, 30, 60. Default 30 |  |
| `direction` | text, up to 400 characters | The idea the user agreed to, in a line or two: feeling, opening, movement, sound. Every other choice follows it |
| `decisions` | list of 0 to 30: text, up to 160 characters | What the user chose or refused, one line each: Ends without an address. No captions. Never undone or asked again |
| `position` | center, top, bottom, left, right | Where texts and pictures go. Default center: in the middle of the video. Another one only if the user asks. With safe, titles start at the left |
| `safe` | reels | reels: margins that keep texts and pictures away from the buttons and the caption that the app puts over a vertical video. Only if the user asks for a Reel by name, or for the margins |
| `captions` | highlight, plain, none | The text of the voices on screen. Only if the user asked for captions. highlight marks the word being said. Default none |
| `cover` | number | Second of the frame that is its cover. Default: in the reveal, or in the first scene with a screen or picture |
| `post` | object: `text` (text, up to 2200 characters; in the user's words and language, and true), `hashtags` (list of 0 to 30: letters and digits, without spaces) | The text to publish with the video. It goes in a file beside it, never on screen |

## theme

| Field | Value | What it is |
| --- | --- | --- |
| `accent` | colour |  |
| `dark` | colour |  |
| `light` | colour |  |
| `alert` | colour | For errors, and for the highlighted line of a hook. Without it, that line is accent |
| `logo` | file in the project | SVG or large PNG, transparent |
| `pointer` | file in the project | Image that guides the eye instead of the arrow, such as a mascot |
| `backdrop` | none, glow, grid, dots, waves, particles, rays, rings, streaks, grain, confetti, shapes, aurora, paper, pulse, orb, logo, screen, terminal, chat, code | What moves behind the scenes. Default none. Choose for the subject, or write one. logo and screen are the product's own, blurred. terminal types `snippets` and chat shows them as messages; code lights them up around the pointer on dark scenes |
| `snippets` | list of 0 to 30: text, up to 60 characters | Real commands or phrases of the product |
| `transition` | cut, fade, blur, slide, push, whip, zoom, wipe, light, morph, melt, square, circle, bars, curtain, turn | Between scenes. fade, blur: soft. slide, push, whip: a camera that moves on. zoom: into what matters. wipe: a soft edge. light: a flare. morph: the next colour spreads as a liquid. melt: one colour becomes the other. square, circle, bars, curtain: graphic. turn: a card that shows its other side. Default fade |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How titles come in. rise: letters from below. fade: out of a blur. slide: words from the side. stamp: words that hit. wave: playful letters. mask: words from behind a line. flip: letters that turn. scramble: decoded, digital. track: letters that come together. drop: words that fall and settle. Default rise |
| `depth` | 0 to 1 | How much the screens turn in 3D: 0 flat and still, 1 (default) a lot |

## music

| Field | Value | What it is |
| --- | --- | --- |
| `style` | drive, bright, calm, lofi, piano, cinematic, funk, ambient, chiptune, bossa, trap, none | drive: electronic, four on the floor. bright: light, plucked. calm: pads, no clap. lofi: slow swing, electric piano, vinyl. piano: piano alone, more with energy. cinematic: strings and large drums. funk: slapped bass, short chords. ambient: almost no beat. chiptune: old consoles. bossa: nylon guitar, stick and shaker. trap: deep bass, slow and sharp. none: only sound effects |
| `mode` | major, minor | major: open, happy. minor: serious, tense, melancholic. Default: major for bright, ambient, chiptune and bossa |
| `energy` | 0 to 1 | How much happens: 0 almost no drums, 1 everything. The default depends on the style, from 0.2 (ambient) to 0.7 (chiptune) |
| `seed` | whole number | Another number is another tune: key, chords, rhythm and melody. Leave it out: each project gets its own. Set it only to change the tune or to keep the one the user chose |
| `ending` | chord, stop, cadence, alone, echo, swell, fade, loop | How it ends. chord: a last chord that rings. stop: one hit, and silence. cadence: two chords that come home. alone: the tune by itself, slower. echo: a last chord that goes away in echoes. swell: a chord that grows and leaves, without a hit. fade: it goes on, lower and lower. loop: it does not end, for a video whose last frame is like the first. Default: one of its own for each project, never loop |
| `file` | file in the project | An audio file to use instead. The user must have the right to it |
| `from` | number | file: second of the song at which the video starts. It wins over sync |
| `sync` | true or false | file: true starts the song where its beats fall on the cuts, and where it opens up on the reveal. Needs bpm to be the song's: the song tool sets both |
| `credit` | object: `title` (text, up to 120 characters), `author` (text, up to 120 characters), `page` (text, up to 400 characters), `license` (text, up to 40 characters), `licenseUrl` (text, up to 200 characters) | Whose song it is, written by the song tool. Do not change it |
| `effects` | true or false | true adds the sound of clicks, keys, results, list items and comparisons. Default false: only the music, and what is in the `sounds` of a scene |
| `cuts` | whoosh, swish, pop, hit, tick, none | Sound of every change of scene. Default none |

## scenes

A list of 1 to 30. Each one has a `type`, and can have these (`words`, only the first seven):

| Field | Value | What it is |
| --- | --- | --- |
| `id` | letters and digits, without spaces | A name of its own, such as pricing. Edits can then say scenes[pricing].title, wherever the scene is |
| `moment` | quiet, build, reveal | What this scene is in the story, for the music to follow. reveal: the music opens up on its first frame, after holding its breath; for the product, the result or the answer, once in the video. build: it grows until the end of the scene. quiet: it steps back |
| `graphics` | list of 1 to 5: object: `kind` (like, heart, subscribe, follow, profile, people, social, send, bell, reactions, comment, poll, ask, live, messages, speech, notification, search, button, link, swipe, install, price, coupon, cart, sticker, counter, rating, progress, gauge, trend, crowd, bars, line, pie, ranking, versus, name, callout, timeline, steps, checklist, pin, date, timer, countdown, toggle, loading, award, icon, logos, player, code, arrow, ring, spotlight, rec, ticker, timebar, confetti, fireworks, sparkle, snow, money), `at` (number; second in the scene. Default 0.3), `for` (number; seconds. Default: until the scene ends), `title` (text, up to 40 characters), `text` (text, up to 120 characters), `done` (text, up to 30 characters; what a button says once pressed), `value` (number; a true number, or one that the user gave), `from` (number; where a number starts), `data` (list of 2 to 6: object: `label` (text, up to 16 characters), `value` (number); bars, line, pie, ranking, versus, poll, profile), `icon` (heart, thumb, star, comment, share, save, bell, eye, play, cart, check, pin, clock, lock, bolt, gift, phone, mail, calendar, download, globe, fire, trophy, music, plane, shield), `items` (list of 1 to 6: text, up to 70 characters; messages (> before ours), checklist, steps, code, timeline (2024: Opened)), `images` (list of 1 to 9: file in the project; logos, people), `total` (2 to 10; crowd: out of how many), `prefix` (text, up to 6 characters; before a number: R$ ), `suffix` (text, up to 8 characters; after it: % or k), `image` (file in the project; follow, comment, notification: the picture), `color` (colour; default: the accent), `position` (center, top, bottom, top-left, top-right, bottom-left, bottom-right), `size` (0.4 to 2; default 1), `to` (0 to 1 and 0 to 1; callout, arrow, ring, spotlight: the point, from 0 to 1 of the width and height) | Motion graphics over the scene, up to five. All of them are in the guide, topic graphics |
| `seconds` | 0.5 to 60 | Length. Rounded to the beat; left out, it follows the content |
| `voice` | object: `file` (file in the project; an audio file: a recording of a person, or a synthetic voice the user has the right to use), `text` (text, up to 600 characters; exactly what the file says. Captions, if the user asked for them, come from here), `captions` (file in the project; or an .srt or .vtt of that file, for exact times) | Narration of the scene. The music goes down under it, and without seconds the scene lasts as long as the voice |
| `leave` | cut, fade, blur, slide, push, whip, zoom, wipe, light, morph, melt, square, circle, bars, curtain, turn | How this scene gives way to the next, instead of theme.transition |
| `sounds` | list of 0 to 20: object: `at` (number; second in the scene), `sound` (whoosh, swish, pop, bubble, click, tick, typing, hit, boom, riser, swell, drop, ding, chime, sparkle, coin, notify, success, error, shutter, page, glitch, heartbeat), `file` (file in the project; or a sound of the project that the user may use), `volume` (0 to 1; default 0.6) | Sound effects where something happens. See the guide, topic sound |
| `backdrop` | none, glow, grid, dots, waves, particles, rays, rings, streaks, grain, confetti, shapes, aurora, paper, pulse, orb, logo, screen, terminal, chat, code | What moves behind this scene, instead of theme.backdrop |
| `background` | accent, dark, light, alert or a colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |

### graphics

Motion graphics over the scene, or alone in a `graphic`. What each `kind` cannot do without is in brackets. Their numbers, names and comments are true, and come from the user.

- social: `like`, `heart`, `subscribe`, `follow` (title), `profile` (title), `people` (value), `social`, `send`, `bell`, `reactions`, `comment` (title, text), `poll` (title, data), `ask` (title), `live`
- messages: `messages` (items), `speech` (text), `notification` (title), `search` (text)
- actions: `button` (text), `link` (text), `swipe`, `install` (title), `price` (value), `coupon` (text), `cart`, `sticker` (text)
- numbers: `counter` (value), `rating` (value), `progress` (value), `gauge` (value), `trend` (value), `crowd` (value), `bars` (data), `line` (data), `pie` (data), `ranking` (data), `versus` (data)
- information: `name` (title), `callout` (text, to), `timeline` (items), `steps` (items), `checklist` (items), `pin` (title), `date` (title), `timer` (value), `countdown`, `toggle` (text), `loading`, `award` (title), `icon`, `logos` (images), `player` (title), `code` (items)
- frame: `arrow` (to), `ring` (to), `spotlight` (to), `rec`, `ticker` (text), `timebar`, `confetti`, `fireworks`, `sparkle`, `snow`, `money`

### hook

An opening made of words. One way to start, not the only one: a screen, a picture, a number, a quote or an animation can open too.

| Field | Value | What it is |
| --- | --- | --- |
| `effect` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop, typed | How the lines come in. Default: theme.motion. typed is a cursor writing, with key sounds: only when writing is part of the subject |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `lines` (required) | list of 1 to 5: text, up to 40 characters | One short line each. The viewer's problem, question or a surprise; not the product's name |
| `highlight` | whole number | Line (from 0) in another colour: theme.alert if it is set, or the accent |

### logo

The logo lands, with the product's name.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `name` | text, up to 40 characters |  |
| `badge` | text, up to 20 characters | Short tag under the name, such as a version |
| `text` | text, up to 80 characters |  |

### screen

The real interface in a 3D frame, with moving camera and pointer.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `title` (required) | text, up to 40 characters | One or two words |
| `text` | text, up to 90 characters | One line that says what the screen shows |
| `image` | file in the project | Or a single still |
| `clip` | file in the project | Or a video file (a phone's or desktop's own screen recording) |
| `from` | number | clip: second to start at |
| `speed` | 0.25 to 8 | clip: playback speed |
| `sketch` | text, up to 90 characters | Or, before filming, what will be seen: a drawing with these words takes its place in previews and drafts. The final video refuses it |
| `device` | window, phone | Frame. Default: from the recording |
| `result` | success, error | Sound when the last state appears |
| `zoom` | true or false | false keeps the whole screen in view. Default: true for windows, false for phones |

### image

A full-bleed picture with a slow zoom.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `image` (required) | file in the project |  |
| `title` | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |

### text

A statement on a plain background.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `title` (required) | text, up to 80 characters |  |
| `text` | text, up to 140 characters |  |

### words

Quick words, one hit each. Good right before the end.

| Field | Value | What it is |
| --- | --- | --- |
| `backgrounds` | list of 1 to 8: colour | Colours the words take turns with |
| `words` (required) | list of 1 to 8: text, up to 30 characters | One per beat, full screen |

### video

A video of the user over the whole frame.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `clip` (required) | file in the project | A video of the user |
| `from` | number | Second of the clip to start at |
| `speed` | 0.25 to 8 |  |
| `volume` | 0 to 1 | Of its own sound; the music goes down under it. Default 0: silent |
| `title` | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |

### photos

Several pictures of the user.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `images` (required) | list of 2 to 9: file in the project |  |
| `layout` | cut, grid, stack. Default cut | cut: one at a time over the whole frame, on the beat. grid: a mosaic. stack: printed photos on a table |
| `title` | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |

### graphic

Motion graphics alone, large and one under the other: a counter, a subscribe button.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `title` | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |

### compare

Before and after. Two pictures of the same place: a line uncovers the second. Or two texts, one against the other. Both sides of the same kind.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `title` | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |
| `before` (required) | object: `image` (file in the project), `text` (text, up to 60 characters; instead of a picture, such as: 3 hours by hand), `label` (text, up to 20 characters; default: Before and After, in the language of the video) |  |
| `after` (required) | object: `image` (file in the project), `text` (text, up to 60 characters; instead of a picture, such as: 3 hours by hand), `label` (text, up to 20 characters; default: Before and After, in the language of the video) |  |

### list

Short points that enter one by one.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `title` | text, up to 40 characters |  |
| `items` (required) | list of 2 to 6: text, up to 60 characters | They come in one by one, on the beat. A few words each |
| `marker` | check, number, cross, dot | Default check. number for steps, cross for what is left behind |

### quote

Somebody's words about the product.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `quote` (required) | text, up to 180 characters | The person's own words, without quotation marks. Only what a real person said and the user gave, or that is public on the product's site: never invented, never improved |
| `author` (required) | text, up to 40 characters | Who said it |
| `role` | text, up to 60 characters | What they do, or where |
| `image` | file in the project | Their picture, if they agreed to it |

### end

One way to finish: a sentence, with the logo and one more line if the user wants them. Any other scene can be the last one too.

| Field | Value | What it is |
| --- | --- | --- |
| `position` | center, top, bottom, left, right | Where the content of this scene goes, instead of the position of the video |
| `motion` | rise, fade, slide, stamp, wave, mask, flip, scramble, track, drop | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text` (text, up to 40 characters; words of the title or of the lines, exactly as they are there), `style` (marker, underline, sketch, circle, color; default marker) | Marks the words that matter, after they come in. One scene in three, at most |
| `title` (required) | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |
| `button` | text, up to 40 characters | Only if the user wants something here: an address, a handle, a phone, a price, a date |
| `style` | plain, underline, button | How it is drawn. Default plain |
| `logo` | true or false | false leaves the logo out |
| `layout` | center, fill, corner | center (default): the logo, and the sentence under it. fill: the words as large as the frame, and the logo small. corner: like a page, with the logo above at the left and the words below |

## Example

`clip` and `image` are footage the user still has to supply under those names.

```json
{
  "title": "Acme Notes",
  "language": "en",
  "format": "vertical",
  "theme": {
    "accent": "#2F6BFF",
    "dark": "#0E1220",
    "light": "#F4F6FB"
  },
  "music": {
    "style": "bright"
  },
  "scenes": [
    {
      "type": "hook",
      "seconds": 3,
      "lines": [
        "Where did",
        "I write",
        "that down?"
      ]
    },
    {
      "type": "logo",
      "seconds": 2.5,
      "name": "Acme Notes",
      "text": "Every note, one search away"
    },
    {
      "type": "screen",
      "seconds": 3.5,
      "clip": "assets/search.mp4",
      "title": "Search",
      "text": "Finds words inside pictures too",
      "background": "accent"
    },
    {
      "type": "screen",
      "seconds": 3,
      "image": "assets/share.png",
      "title": "Share",
      "text": "A link, and it is done",
      "background": "light"
    },
    {
      "type": "end",
      "seconds": 5,
      "title": "Try it free",
      "text": "Works in your browser",
      "button": "acme.example"
    }
  ]
}
```
