<!-- Generated from src/spec.js by scripts/sync.mjs. -->
# video.json

The script of a video as makevid reads it. Unknown fields are refused, so use only these. Files are paths inside the project, such as `assets/logo.svg`, and colours look like `#2F6BFF`.

## The video

| Field | Value | What it is |
| --- | --- | --- |
| `title` | text, up to 80 characters |  |
| `language` | text, up to 12 characters | Language of the texts, such as pt-BR |
| `format` | vertical, square, horizontal. Default vertical | 1080x1920 (Reels, Stories, TikTok, Shorts), 1080x1080 or 1920x1080 |
| `bpm` | 70 to 160 | Cuts fall on the beat. Default 120; 84 for lofi and 92 for piano |
| `fps` | 24, 25, 30, 60. Default 30 |  |
| `direction` | text, up to 400 characters | The idea the user agreed to, in a line or two: feeling, opening, movement, sound. Every other choice follows it |
| `safe` | reels | reels: keeps texts and pictures away from the buttons and the caption that Reels, TikTok and Shorts put over a vertical video |
| `captions` | highlight, plain, none | The text of the voices on screen. Only if the user asked for captions. highlight marks the word being said. Default none |

## theme

| Field | Value | What it is |
| --- | --- | --- |
| `accent` | colour |  |
| `dark` | colour |  |
| `light` | colour |  |
| `alert` | colour |  |
| `logo` | file in the project | SVG or large PNG, transparent |
| `pointer` | file in the project | Image that guides the eye instead of the arrow, such as a mascot |
| `backdrop` | none, glow, grid, dots, waves, particles, rays, rings, streaks, grain, confetti, shapes, code | What moves behind the scenes. Default none. Choose for the subject, or write one. code lights up `snippets` around the pointer on dark scenes |
| `snippets` | list of 0 to 30: text, up to 60 characters | Real commands or phrases of the product |
| `transition` | cut, fade, square, circle, slide, bars, curtain | Between scenes. Default square |
| `motion` | rise, fade, slide, stamp, wave | How titles come in. rise: letters from below. fade: calm. slide: words from the side. stamp: words that hit. wave: playful letters. Default rise |
| `depth` | 0 to 1 | How much the screens turn in 3D: 0 flat and still, 1 (default) a lot |

## music

| Field | Value | What it is |
| --- | --- | --- |
| `style` | drive, bright, calm, lofi, piano, none | drive: minor, four on the floor. bright: major. calm: pads, no clap. lofi: slow swing, electric piano, vinyl. piano: piano alone, more with energy. none: only sound effects |
| `energy` | 0 to 1 | How much happens: 0 almost no drums, 1 everything. Default: 0.6 for drive and bright, 0.3 for calm and piano, 0.5 for lofi |
| `seed` | whole number | Another number is another tune in the same style |
| `file` | file in the project | An audio file to use instead. The user must have the right to it |
| `effects` | true or false | The automatic sounds: clicks, cuts, entrances. Default true. Those in a scene's `sounds` are always heard |
| `cuts` | whoosh, swish, pop, hit, tick, none | Sound of the change of scene. Default whoosh |

## scenes

A list of 1 to 30. Each one has a `type`, and can have these (`words`, only the first four):

| Field | Value | What it is |
| --- | --- | --- |
| `seconds` | 0.5 to 60 | Length. Rounded to the beat; left out, it follows the content |
| `voice` | object: `file` (file in the project; an audio file: a recording of a person, or a synthetic voice the user has the right to use), `text` (text, up to 600 characters; exactly what the file says. Captions, if the user asked for them, come from here), `captions` (file in the project; or an .srt or .vtt of that file, for exact times) | Narration of the scene. The music goes down under it, and without seconds the scene lasts as long as the voice |
| `leave` | cut, fade, square, circle, slide, bars, curtain | How this scene gives way to the next, instead of theme.transition |
| `sounds` | list of 0 to 20: object: `at` (number; second in the scene), `sound` (whoosh, swish, pop, bubble, click, tick, typing, hit, boom, riser, swell, drop, ding, chime, sparkle, coin, notify, success, error, shutter, page, glitch, heartbeat), `file` (file in the project; or a sound of the project that the user may use), `volume` (0 to 1; default 0.6) | Sound effects where something happens. See the guide, topic sound |
| `backdrop` | none, glow, grid, dots, waves, particles, rays, rings, streaks, grain, confetti, shapes, code | What moves behind this scene, instead of theme.backdrop |
| `background` | accent, dark, light, alert or a colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |

### hook

An opening made of words. One way to start, not the only one: a screen, a picture, a number, a quote or an animation can open too.

| Field | Value | What it is |
| --- | --- | --- |
| `effect` | rise, fade, slide, stamp, wave, typed | How the lines come in. Default: theme.motion. typed is a cursor writing, with key sounds: only when writing is part of the subject |
| `lines` (required) | list of 1 to 5: text, up to 40 characters | One short line each. The viewer's problem, question or a surprise; not the product's name |
| `highlight` | whole number | Line (from 0) shown in the alert colour, with an error sound |

### logo

The logo lands, with the product's name.

| Field | Value | What it is |
| --- | --- | --- |
| `name` | text, up to 40 characters |  |
| `badge` | text, up to 20 characters | Short tag under the name, such as a version |
| `text` | text, up to 80 characters |  |

### screen

The real interface in a 3D frame, with moving camera and pointer.

| Field | Value | What it is |
| --- | --- | --- |
| `title` (required) | text, up to 40 characters | One or two words |
| `text` | text, up to 90 characters | One line that says what the screen shows |
| `image` | file in the project | Or a single still |
| `clip` | file in the project | Or a video file (a phone's or desktop's own screen recording) |
| `from` | number | clip: second to start at |
| `speed` | 0.25 to 8 | clip: playback speed |
| `device` | window, phone | Frame. Default: from the recording |
| `result` | success, error | Sound when the last state appears |
| `zoom` | true or false | false keeps the whole screen in view. Default: true for windows, false for phones |

### image

A full-bleed picture with a slow zoom.

| Field | Value | What it is |
| --- | --- | --- |
| `image` (required) | file in the project |  |
| `title` | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |

### text

A statement on a plain background.

| Field | Value | What it is |
| --- | --- | --- |
| `title` (required) | text, up to 80 characters |  |
| `text` | text, up to 140 characters |  |

### words

Quick words, one hit each. Good right before the end.

| Field | Value | What it is |
| --- | --- | --- |
| `backgrounds` | list of 1 to 8: colour | Colours the words take turns with |
| `words` (required) | list of 1 to 8: text, up to 30 characters | One per beat, full screen |

### compare

Before and after. Two pictures of the same place: a line uncovers the second. Or two texts, one against the other. Both sides of the same kind.

| Field | Value | What it is |
| --- | --- | --- |
| `title` | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |
| `before` (required) | object: `image` (file in the project), `text` (text, up to 60 characters; instead of a picture, such as: 3 hours by hand), `label` (text, up to 20 characters; default: Before and After, in the language of the video) |  |
| `after` (required) | object: `image` (file in the project), `text` (text, up to 60 characters; instead of a picture, such as: 3 hours by hand), `label` (text, up to 20 characters; default: Before and After, in the language of the video) |  |

### list

Short points that enter one by one.

| Field | Value | What it is |
| --- | --- | --- |
| `title` | text, up to 40 characters |  |
| `items` (required) | list of 2 to 6: text, up to 60 characters | They come in one by one, on the beat. A few words each |
| `marker` | check, number, cross, dot | Default check. number for steps, cross for what is left behind |

### quote

Somebody's words about the product.

| Field | Value | What it is |
| --- | --- | --- |
| `quote` (required) | text, up to 180 characters | The person's own words, without quotation marks. Only what a real person said and the user gave, or that is public on the product's site: never invented, never improved |
| `author` (required) | text, up to 40 characters | Who said it |
| `role` | text, up to 60 characters | What they do, or where |
| `image` | file in the project | Their picture, if they agreed to it |

### end

Closing: logo, call to action and address.

| Field | Value | What it is |
| --- | --- | --- |
| `title` (required) | text, up to 40 characters |  |
| `text` | text, up to 90 characters |  |
| `button` | text, up to 40 characters | The address or action, as people should type or do it |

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
