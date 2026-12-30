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

- `theme.backdrop`, or `backdrop` in one scene: `none`, `glow` (soft light), `grid` (a floor that advances), `dots`, `waves`, `particles`, `rays`, `rings` (on the beat), `streaks` (speed), `grain` (film), `confetti` (a real celebration), `shapes`, `code` (with real `snippets`). A busy screen asks for `none`.
- `theme.motion`, how titles come in: `rise` (energetic), `fade` (calm), `slide` (direct), `stamp` (hard, on the beat), `wave` (playful). `effect` in a `hook` changes it for that scene.
- `theme.transition`, or `leave` in one scene: `cut`, `fade`, `square`, `circle`, `slide`, `bars`, `curtain`. One for the whole video, another only where the story turns.
- `theme.depth`: 0 keeps the screens flat and still, 1 turns them in 3D. Sober brands, tutorials and small text ask for little.

Calm subjects: `fade`, `fade`, little depth. Urgent ones: `stamp`, `cut`. They should agree with each other and with the music.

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

Look at the six moments: is it understood without explanation, is it legible, is anything outside `area`, is the first moment empty for too long? Correct it, with the same name. Two or three rounds are normal.
