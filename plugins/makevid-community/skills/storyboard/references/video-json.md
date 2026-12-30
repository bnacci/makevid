<!-- Generated from src/spec.js by scripts/sync.mjs. -->
# video.json

The script of a video as makevid reads it. Unknown fields are refused, so use only these. Files are paths inside the project, such as `assets/logo.svg`, and colours look like `#2F6BFF`.

## The video

| Field | Value | What it is |
| --- | --- | --- |
| `title` | text, up to 80 characters |  |
| `language` | text, up to 12 characters | Language of the texts, such as pt-BR |
| `format` | vertical, square, horizontal. Default vertical | 1080x1920 (Reels, Stories, TikTok, Shorts), 1080x1080 or 1920x1080 |
| `bpm` | 70 to 160. Default 120 | Cuts fall on the beat |
| `fps` | 24, 25, 30, 60. Default 30 |  |

## theme

| Field | Value | What it is |
| --- | --- | --- |
| `accent` | colour |  |
| `dark` | colour |  |
| `light` | colour |  |
| `alert` | colour |  |
| `logo` | file in the project | SVG or large PNG, transparent |
| `pointer` | file in the project | Image that guides the eye instead of the arrow, such as a mascot |
| `backdrop` | code, shapes, none | code lights up `snippets` around the pointer on dark scenes |
| `snippets` | list of 0 to 30: text, up to 60 characters | Real commands or phrases of the product |
| `transition` | square, circle, slide, cut |  |

## music

| Field | Value | What it is |
| --- | --- | --- |
| `style` | drive, bright, calm, none | drive: minor, four on the floor. bright: major. calm: pads, no clap. none: only sound effects |
| `seed` | whole number | Another number is another tune in the same style |
| `file` | file in the project | An audio file to use instead. The user must have the right to it |
| `effects` | true or false | Typing, clicks and whooshes. Default true |

## scenes

A list of 1 to 30. Each one has a `type`, and can have these (`words`, only the first):

| Field | Value | What it is |
| --- | --- | --- |
| `seconds` | 0.5 to 60 | Length. Rounded to the beat; left out, it follows the content |
| `background` | accent, dark, light, alert or a colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |

### hook

Opening: text typed by a cursor. If a logo scene follows, the cursor becomes the logo.

| Field | Value | What it is |
| --- | --- | --- |
| `lines` (required) | list of 1 to 5: text, up to 40 characters | Typed on screen, one short line each. The viewer's problem or question; not the product's name |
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
