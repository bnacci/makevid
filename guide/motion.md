# Motion: animations made for this video

makevid has no house style. What moves, and how, comes from the subject and from what the user asked for. A bakery, a bank and a game must not open the same way. Read this after `direction`, before `save_video`.

## From the subject to the movement

Write down three things about this subject: what it does physically or would do (it arrives, folds, grows, connects, cools, counts), what its world looks like (steam, receipts, a map, a waveform, a court), and how it should feel. The animation comes from there:

| The request | A lazy answer | An answer made for it |
| --- | --- | --- |
| A delivery app | Particles behind the title | Routes that grow from the shop to each door, while the number of orders goes up |
| A meditation app | Floating shapes | One circle that breathes, four beats in and four out; the texts come with it |
| An accounting service | Confetti | A pile of receipts that sorts itself into three columns |
| A music school | Equalizer bars at random | Strings that vibrate when each word of the opening lands |
| A command-line tool | Typing again | Its log scrolling by, one line stopping and lighting up |

Typing (`effect: "typed"`, `backdrop: "code"`) is one more choice, for a subject in which somebody writes: a terminal, a search, a chat. Not a way to open videos.

Tell the user the idea in one sentence before drawing it, inside the directions you propose. Show the picture that `animation` gives back when it is ready, and ask if that is the way.

## What is ready to use

Good for what is not the centre of attention. Choose with a reason, and vary between videos.

- `theme.backdrop`, or `backdrop` in one scene: `none`, `glow` (soft light), `grid` (a floor that advances), `dots`, `waves`, `particles`, `rays`, `rings` (on the beat), `streaks` (speed), `grain` (film), `confetti` (a real celebration), `shapes`, `aurora` (curtains of light), `paper` (fibres and a fold), `pulse` (dots that answer the beat), `code` (with real `snippets`). A busy screen asks for `none`.
- Backdrops made of the product: `logo` and `screen` (its logo and its own screens, huge and out of focus), `terminal` and `chat` (your `snippets`, as commands that are typed or messages that arrive). Identity without drawing anything. `snippets` are real ones.
- `orb` is one large shape that crosses the whole video, and takes the colour of each scene. All the backdrops follow the clock of the video, so with the same one in two scenes a cut does not move it: that continuity is what tells a film from a set of slides.
- `theme.motion`, how titles come in, or `motion` in one scene (`effect` in a `hook`):

  | | |
  | --- | --- |
  | `rise` | Letters from below, energetic |
  | `mask` | Whole words from behind a line: sober, editorial |
  | `fade` | Out of a blur, calm |
  | `track` | Letters that come together: cinema, luxury |
  | `slide` | Words from the side, direct |
  | `stamp` | Words that hit, hard |
  | `flip` | Letters that turn, like a departures board |
  | `wave` | Letters that bounce: children, parties, food |
  | `drop` | Words that fall, hit the line and settle: weight, humour |
  | `scramble` | Decoded: data, security, games |

- `emphasis` in a scene marks words of its title once they are in: `marker` (default), `underline`, `sketch` (two strokes of a pen), `circle`, `color`. For the word that carries the message.
- `theme.depth`: 0 keeps the screens flat and still, 1 turns them in 3D. Sober brands, tutorials and small text ask for little.

## Motion graphics

Ready-made pieces that move over a scene, in its `graphics`, or alone and large in a scene of `type: "graphic"`:

```json
{ "type": "graphic", "title": "Like it?", "graphics": [{ "kind": "like", "value": 320 }, { "kind": "subscribe", "at": 1 }] }
```

| `kind` | What it does | Fields, besides the common ones |
| --- | --- | --- |
| `like` | A heart is pressed, bursts and counts | `value`, `from`, `icon` (`thumb`, `star`) |
| `subscribe` | The pointer presses the button, it changes and the bell rings | `title`, the button; `done`, once pressed. In the language of the video without them |
| `follow` | A profile and its button | `title`, needed; `text`; `image`; `done` |
| `social` | Like, comment, share and save, one by one; the last thing pressed is `icon` | `icon`: what you ask for. Default `save` |
| `reactions` | Hearts that rise without stopping | `icon` |
| `counter` | A number that runs to its value | `value`, needed; `from`; `title`, what it counts |
| `rating`, `progress` | Stars up to 5; a ring up to 100 | `value`, needed; `title` |
| `bars` | A small chart; the largest one has the colour | `data`, needed: `[{"label": "Jan", "value": 12}]` |
| `comment`, `notification` | A card with what somebody wrote; a notice that falls from above | `title` and `text`; `image` |
| `name` | Who speaks, or where this is, at the bottom | `title`, needed; `text` |
| `callout` | A label with a line to a point | `text` and `to`, needed: `[0.7, 0.4]` of the width and height |
| `sticker` | A seal that turns: new, free | `text`, needed |
| `countdown` | 3, 2, 1, on the beat | `value` |
| `swipe` | Arrows that go up: link in bio, more below | `text` |

All take `at` and `for`, in seconds, `position` (`center`, `top`, `bottom`, `top-left`…), `size` and `color`.

- **They ask for something, so the user decides.** "Subscribe", "like" and "link in bio" are calls to action: only if the user wants one, and one in the video. The end, or the moment after the best part; never over what should be read.
- **Numbers, names, comments and ratings are true**, and come from the user or from the product. Never invent likes, followers, reviews or sales: ask for the real number, or use `like` and `reactions` without a `value`.
- Two at a time are plenty. The scene's own title and a graphic should not say the same.
- A sound where it lands makes it alive: `click` at the press (`at` + 1 for `subscribe`, + 0.45 for `like`), `bubble` or `pop` when it enters, `notify` for a notification, `tick` for a counter. One, softly.
- What is not here, you draw: `animation`.

## From one scene to the next

`theme.transition` for the whole video, and `leave` in the scene where the story turns. The two scenes are on screen together, and the cut stays on the beat.

| `transition` | Says | Use it for |
| --- | --- | --- |
| `cut` | Nothing: go on | Most cuts, in fast videos nearly all |
| `fade` | Time went by | Calm subjects, photos |
| `blur` | A change of focus | Between two ideas of the same mood |
| `push`, `slide` | Next | Steps, lists, a story that advances |
| `whip` | Quick, look there | Sport, energy, two places at the same time |
| `zoom` | Inside it | From the whole to a detail. It enters where the pointer is |
| `wipe` | A page turns | Before and after, elegant |
| `light` | A memory, a sunset | Travel, weddings, food. Once |
| `morph` | One thing becomes another | The next colour spreads like a liquid from the point that matters: the reveal, a change of state |
| `melt` | The same thing, another mood | The background turns from one colour into the other while the content changes. Keep the same layout on both sides |
| `turn` | The other side of it | The scene turns like a card, and the next one is on its back: before and after, a question and its answer |
| `square`, `circle`, `bars`, `curtain` | Graphic, playful | Brands with flat shapes |

One for the video and one more for its turning point is enough. Calm subjects: `fade` or `mask` for the titles, `melt` or `fade` between scenes, little depth. Urgent ones: `stamp`, `cut`. They should agree with each other and with the music.

**A match between two scenes** is worth more than any of these: the circle that ends one animation is where the next one starts; the same thing in the same place, before and after. Draw the first moment of a scene over the last moment of the one before, and use `cut`.

## Colour, scene by scene

`background` takes a theme colour or any other. Let it follow the story, as light does in a film: dark before the solution, light after it; the brand's colour at the moment that matters; warm to cold. Then `melt` or `morph` makes the change part of the story. To stay in one direction: at most four colours in the video, from the same family or the brand's, and neighbouring scenes that differ.

## Writing an animation

The `animation` tool keeps it and shows six moments. From a terminal, write `animations/<name>.js` in the project and run `makevid animation <project> <name>`. Then use it:

- as a scene: `{"type": "animation", "file": "animations/routes.js", "title": "Delivered", "data": {"orders": 1240}}`;
- behind a scene or all of them: `"backdrop": "animations/steam.js"`. Keep it quieter than the text over it.

It is plain JavaScript with one function, which draws one moment on a canvas of `s.width` by `s.height`:

```js
// Orders leave the shop and reach each door.
function draw(ctx, s) {
  const {x, y, w, h} = s.area, cx = x + w / 2, cy = y + h * 0.4, doors = 6;
  ctx.lineCap = "round";
  for (let i = 0; i < doors; i++) {
    const angle = i / doors * Math.PI * 2, far = w * (0.3 + 0.12 * s.random(i));
    const k = s.ease.out(s.seg(s.u, i * s.beat / 2, i * s.beat / 2 + 0.7));
    ctx.strokeStyle = s.colours.mark; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(angle) * far * k, cy + Math.sin(angle) * far * k); ctx.stroke();
  }
  ctx.fillStyle = s.colours.ink; ctx.textAlign = "center"; ctx.font = `700 150px ${s.fonts.text}`;
  ctx.fillText(Math.round(s.data.orders * s.ease.out(s.seg(s.u, 0, 2))), cx, y + h * 0.92);
}
```

| In `s` | What it is |
| --- | --- |
| `u`, `k`, `length`, `left` | Seconds since the scene began; the same from 0 to 1; its length; what is left |
| `t` | Seconds since the video began. Use it in a backdrop, so that it does not jump at a cut |
| `beat` | Seconds of one beat of the music. Things that land on it look right |
| `width`, `height`, `area` | The canvas, and `{x, y, w, h}`, where it is free of titles and of the apps' buttons |
| `colours` | `bg` and `ink` of this scene; `mark`, the brand's colour if it can be seen on `bg`, or `ink`; `accent`, `dark`, `light`, `alert` |
| `darkness` | `true` when the background is dark |
| `data`, `images` | What the scene gives: words and numbers; pictures, for `ctx.drawImage` |
| `seg(v, from, to)`, `clamp(v)` | `v` between two moments, as 0 to 1; `v` kept between 0 and 1 |
| `ease.in`, `ease.out`, `ease.inOut`, `spring(seconds)`, `mix(a, b, k)` | Curves, a spring that settles at 1, and what is between two values |
| `snippets`, `logo` | `theme.snippets`, and the logo as a picture, or `null` |
| `random(n)` | A number from 0 to 1, always the same for the same `n` |
| `pointer`, `fonts.text`, `fonts.mono` | Where the pointer is, and the video's fonts for `ctx.font` |

Rules:

- **It draws from `s` alone.** Frames are drawn out of order, by several pages: nothing kept from one call to the next, no timers, `Date` or `Math.random`. Those fail with a message.
- No network and no libraries. Pictures come in `images`, and words and numbers in `data`, so that they can be changed without touching the code.
- Start from an empty canvas each time: the background is already painted.

What makes it good:

- One idea, that starts, happens and rests. The last third can be still, so that it is understood.
- Large: on a phone, a line under 6 px or a text under 40 px disappears.
- Three or four elements that move with intention beat two hundred that float. Enter with `ease.out` or `spring`, one after the other, not all together.
- Its numbers and words are true, like everywhere else. It illustrates; it never pretends to be the product's screen.
- Put a sound where something lands: `sounds` in the scene. See the topic `sound`.

`preview` with `scene` shows twelve moments of a scene in a row, its transitions included: use it to judge movement, which one picture does not show. From a terminal, `makevid preview <project> --scene 2`.

Look at the six moments: is it understood without explanation, is it legible, is anything outside `area`, is the first moment empty for too long? Correct it, with the same name. Two or three rounds are normal.
