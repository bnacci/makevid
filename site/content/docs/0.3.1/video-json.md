# video.json reference

Every field of the file behind a video. The agent writes it; this page is for when you want to change something by hand. `makevid check` finds mistakes, and [Making videos](making-videos.md#videojson) has an example.

## The video

| Field | Takes | |
| --- | --- | --- |
| `title` | string |  |
| `language` | string | Language of the texts, such as pt-BR |
| `format` | `vertical`, `square`, `horizontal` | 1080x1920 (Reels, Stories, TikTok, Shorts), 1080x1080 or 1920x1080. Default `vertical` |
| `bpm` | number, 70 to 160 | Tempo of the music; cuts fall on the beat. Default 120, or the one of the style: ambient 80, lofi 84, piano 92, cinematic 96, funk 108, bossa 126, chiptune and trap 140 |
| `fps` | `24` or `25` or `30` or `60` | Default `30` |
| `direction` | string | The idea the user agreed to, in a line or two: feeling, opening, movement, sound. Every other choice follows it |
| `decisions` | list of string | What the user chose or refused, one line each: Ends without an address. No captions. Never undone or asked again |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where texts and pictures go. Default center: in the middle of the video. Another one only if the user asks. With safe, titles start at the left |
| `safe` | `reels` | reels: margins that keep texts and pictures away from the buttons and the caption that the app puts over a vertical video. Only if the user asks for a Reel by name, or for the margins |
| `captions` | `highlight`, `plain`, `none` | The text of the voices on screen. Only if the user asked for captions. highlight marks the word being said. Default none |
| `cover` | number | Second of the frame that is its cover. Default: in the reveal, or in the first scene with a screen or picture |
| `post` | object: `text`, `hashtags` | The text to publish with the video. It goes in a file beside it, never on screen |

Three more have fields of their own: [`theme`](#theme), with the colours, fonts and movement; [`music`](#music); and `scenes`, a list of [scenes](#fields-of-every-scene) in the order they appear, which is required.

## theme

| Field | Takes | |
| --- | --- | --- |
| `accent` | colour |  |
| `dark` | colour |  |
| `light` | colour |  |
| `alert` | colour | For errors, and for the highlighted line of a hook. Without it, that line is accent |
| `logo` | string | SVG or large PNG, transparent |
| `font` | string or list of object: `file`, `weight` | Font of the titles and texts: a file, one per weight, or the name of a Google Fonts family, such as Montserrat, which is downloaded once |
| `mono` | string or list of object: `file`, `weight` | Font of the typed hook, the badge and the button, in the same forms |
| `pointer` | string | Image that guides the eye instead of the arrow, such as a mascot |
| `backdrop` | string | What moves behind the scenes. Default none. Choose for the subject, or write one. logo and screen are the product's own, blurred. terminal types `snippets` and chat shows them as messages; code lights them up around the pointer on dark scenes |
| `snippets` | list of string | Real commands or phrases of the product |
| `transition` | `cut`, `fade`, `blur`, `slide`, `push`, `whip`, `zoom`, `wipe`, `light`, `morph`, `melt`, `square`, `circle`, `bars`, `curtain`, `turn` | Between scenes. fade, blur: soft. slide, push, whip: a camera that moves on. zoom: into what matters. wipe: a soft edge. light: a flare. morph: the next colour spreads as a liquid. melt: one colour becomes the other. square, circle, bars, curtain: graphic. turn: a card that shows its other side. Default fade |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How titles come in. rise: letters from below. fade: out of a blur. slide: words from the side. stamp: words that hit. wave: playful letters. mask: words from behind a line. flip: letters that turn. scramble: decoded, digital. track: letters that come together. drop: words that fall and settle. Default rise |
| `depth` | number, 0 to 1 | How much the screens turn in 3D: 0 flat and still, 1 (default) a lot |

## music

| Field | Takes | |
| --- | --- | --- |
| `style` | `drive`, `bright`, `calm`, `lofi`, `piano`, `cinematic`, `funk`, `ambient`, `chiptune`, `bossa`, `trap`, `none` | drive: electronic, four on the floor. bright: light, plucked. calm: pads, no clap. lofi: slow swing, electric piano, vinyl. piano: piano alone, more with energy. cinematic: strings and large drums. funk: slapped bass, short chords. ambient: almost no beat. chiptune: old consoles. bossa: nylon guitar, stick and shaker. trap: deep bass, slow and sharp. none: only sound effects |
| `mode` | `major`, `minor` | major: open, happy. minor: serious, tense, melancholic. Default: major for bright, ambient, chiptune and bossa |
| `energy` | number, 0 to 1 | How much happens: 0 almost no drums, 1 everything. The default depends on the style, from 0.2 (ambient) to 0.7 (chiptune) |
| `seed` | integer | Another number is another tune: key, chords, rhythm and melody. Leave it out: each project gets its own. Set it only to change the tune or to keep the one the user chose |
| `ending` | `chord`, `stop`, `cadence`, `alone`, `echo`, `swell`, `fade`, `loop` | How it ends. chord: a last chord that rings. stop: one hit, and silence. cadence: two chords that come home. alone: the tune by itself, slower. echo: a last chord that goes away in echoes. swell: a chord that grows and leaves, without a hit. fade: it goes on, lower and lower. loop: it does not end, for a video whose last frame is like the first. Default: one of its own for each project, never loop |
| `file` | string | An audio file to use instead. The user must have the right to it |
| `from` | number | file: second of the song at which the video starts. It wins over sync |
| `sync` | boolean | file: true starts the song where its beats fall on the cuts, and where it opens up on the reveal. Needs bpm to be the song's: the song tool sets both |
| `credit` | object: `title`, `author`, `page`, `license`, `licenseUrl` | Whose song it is, written by the song tool. Do not change it |
| `effects` | boolean | true adds the sound of clicks, keys, results, list items and comparisons. Default false: only the music, and what is in the `sounds` of a scene |
| `cuts` | `whoosh`, `swish`, `pop`, `hit`, `tick`, `none` | Sound of every change of scene. Default none |

## Fields of every scene

| Field | Takes | |
| --- | --- | --- |
| `id` | string | A name of its own, such as pricing. Edits can then say scenes[pricing].title, wherever the scene is |
| `moment` | `quiet`, `build`, `reveal` | What this scene is in the story, for the music to follow. reveal: the music opens up on its first frame, after holding its breath; for the product, the result or the answer, once in the video. build: it grows until the end of the scene. quiet: it steps back |
| `graphics` | list of object: `kind`, `at`, `for`, `title`, `text`, `done`, `value`, `from`, `data`, `icon`, `items`, `images`, `total`, `prefix`, `suffix`, `image`, `color`, `position`, `size`, `to` | Motion graphics over the scene, up to five. All of them are in the guide, topic graphics |
| `seconds` | number, 0.5 to 60 | Length. Rounded to the beat; left out, it follows the content |
| `voice` | object: `file`, `text`, `captions` | Narration of the scene. The music goes down under it, and without seconds the scene lasts as long as the voice |
| `leave` | `cut`, `fade`, `blur`, `slide`, `push`, `whip`, `zoom`, `wipe`, `light`, `morph`, `melt`, `square`, `circle`, `bars`, `curtain`, `turn` | How this scene gives way to the next, instead of theme.transition |
| `sounds` | list of object: `at`, `sound`, `file`, `volume` | Sound effects where something happens. See the guide, topic sound |

## `hook` scene

An opening made of words. One way to start, not the only one: a screen, a picture, a number, a quote or an animation can open too

| Field | Takes | |
| --- | --- | --- |
| `effect` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop`, `typed` | How the lines come in. Default: theme.motion. typed is a cursor writing, with key sounds: only when writing is part of the subject |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `lines` (required) | list of string | One short line each. The viewer's problem, question or a surprise; not the product's name |
| `highlight` | integer | Line (from 0) in another colour: theme.alert if it is set, or the accent |

## `logo` scene

The logo lands, with the product's name

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `name` | string |  |
| `badge` | string | Short tag under the name, such as a version |
| `text` | string |  |

## `screen` scene

The real interface in a 3D frame, with moving camera and pointer

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `title` (required) | string | One or two words |
| `text` | string | One line that says what the screen shows |
| `recording` | string | Name of a recording made with `record`. Camera, pointer and timing are worked out from it |
| `image` | string | Or a single still |
| `clip` | string | Or a video file (a phone's or desktop's own screen recording) |
| `from` | number | clip: second to start at |
| `speed` | number, 0.25 to 8 | clip: playback speed |
| `sketch` | string | Or, before filming, what will be seen: a drawing with these words takes its place in previews and drafts. The final video refuses it |
| `device` | `window`, `phone` | Frame. Default: from the recording |
| `result` | `success`, `error` | Sound when the last state appears |
| `focus` | list of values or string | What the camera ends on: words that are on the screen of the recording, such as "Export", or [x, y, width, height] in its units |
| `zoom` | boolean | false keeps the whole screen in view. Default: true for windows, false for phones |
| `camera` | list of list of values | Full control: [second in the scene, x, y, width] keyframes, in the recording's units |
| `shots` | list of list of values | Full control: [second, image number] changes |
| `clicks` | list of list of values | Full control: [second, x, y] |

## `image` scene

A full-bleed picture with a slow zoom

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `image` (required) | string |  |
| `title` | string |  |
| `text` | string |  |

## `text` scene

A statement on a plain background

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `title` (required) | string |  |
| `text` | string |  |

## `words` scene

Quick words, one hit each. Good right before the end

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `backgrounds` | list of colour | Colours the words take turns with |
| `words` (required) | list of string | One per beat, full screen |

## `animation` scene

An animation that you wrote for this video. See the guide, topic motion

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `title` | string |  |
| `text` | string |  |
| `file` (required) | string |  |
| `data` | object | What the animation reads as s.data: words, numbers |
| `images` | list of string | Pictures it reads as s.images |

## `video` scene

A video of the user over the whole frame

| Field | Takes | |
| --- | --- | --- |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `clip` (required) | string | A video of the user |
| `from` | number | Second of the clip to start at |
| `speed` | number, 0.25 to 8 |  |
| `volume` | number, 0 to 1 | Of its own sound; the music goes down under it. Default 0: silent |
| `title` | string |  |
| `text` | string |  |

## `photos` scene

Several pictures of the user

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `images` (required) | list of string |  |
| `layout` | `cut`, `grid`, `stack` | cut: one at a time over the whole frame, on the beat. grid: a mosaic. stack: printed photos on a table. Default `cut` |
| `title` | string |  |
| `text` | string |  |

## `graphic` scene

Motion graphics alone, large and one under the other: a counter, a subscribe button

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `title` | string |  |
| `text` | string |  |

## `compare` scene

Before and after. Two pictures of the same place: a line uncovers the second. Or two texts, one against the other. Both sides of the same kind

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `title` | string |  |
| `text` | string |  |
| `before` (required) | object: `image`, `text`, `label` |  |
| `after` (required) | object: `image`, `text`, `label` |  |

## `list` scene

Short points that enter one by one

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `title` | string |  |
| `items` (required) | list of string | They come in one by one, on the beat. A few words each |
| `marker` | `check`, `number`, `cross`, `dot` | Default check. number for steps, cross for what is left behind |

## `quote` scene

Somebody's words about the product

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `quote` (required) | string | The person's own words, without quotation marks. Only what a real person said and the user gave, or that is public on the product's site: never invented, never improved |
| `author` (required) | string | Who said it |
| `role` | string | What they do, or where |
| `image` | string | Their picture, if they agreed to it |

## `end` scene

One way to finish: a sentence, with the logo and one more line if the user wants them. Any other scene can be the last one too

| Field | Takes | |
| --- | --- | --- |
| `backdrop` | string | What moves behind this scene, instead of theme.backdrop |
| `position` | `center`, `top`, `bottom`, `left`, `right` | Where the content of this scene goes, instead of the position of the video |
| `motion` | `rise`, `fade`, `slide`, `stamp`, `wave`, `mask`, `flip`, `scramble`, `track`, `drop` | How the title of this scene comes in, instead of theme.motion |
| `emphasis` | object: `text`, `style` | Marks the words that matter, after they come in. One scene in three, at most |
| `background` | colour | accent, dark, light, alert (theme colours) or any colour. Alternate them between scenes |
| `color` | colour | Colour of the text, when the automatic one is not what the user wants |
| `title` (required) | string |  |
| `text` | string |  |
| `button` | string | Only if the user wants something here: an address, a handle, a phone, a price, a date |
| `style` | `plain`, `underline`, `button` | How it is drawn. Default plain |
| `logo` | boolean | false leaves the logo out |
| `layout` | `center`, `fill`, `corner` | center (default): the logo, and the sentence under it. fill: the words as large as the frame, and the logo small. corner: like a page, with the logo above at the left and the words below |
