# Motion graphics: the collection

Ready-made pieces that move over a scene, in its `graphics`, or alone and large in a scene of `type: "graphic"`. `gallery` shows a family as it looks, in the colours of the project: look before choosing, and show it to the user when they are choosing too.

```json
{ "type": "graphic", "title": "Like it?", "graphics": [{ "kind": "like", "value": 320 }, { "kind": "subscribe", "at": 1 }] }
```

All take `at` and `for`, in seconds, `position` (`center`, `top`, `bottom`, `top-left`…), `size` and `color`. Fields in **bold** are needed.

## Social

| `kind` | What it does | Fields |
| --- | --- | --- |
| `like` | A heart is pressed, bursts and counts | `value`, `from`, `icon` (`thumb`, `star`) |
| `heart` | The big heart of a double tap, that jumps and goes. Over a photo or a video | `icon` |
| `subscribe` | The pointer presses the button, it changes and the bell rings | `title`, the button; `done`, once pressed |
| `follow` | A line with a profile and its button | **`title`**, `text`, `image`, `done` |
| `profile` | The whole profile: picture, numbers and button. Pressed, the first number goes up by one | **`title`**, `text`, `image`, `data` with one to three numbers, `done` |
| `people` | Faces that join one by one, and how many they are | **`value`**, `images`, `title`, `prefix` |
| `social` | Like, comment, share and save, one by one; the last one pressed is `icon` | `icon`. Default `save` |
| `send` | A paper plane that takes it to somebody | `text` |
| `bell` | The bell rings and its number goes up | `value`, `text` |
| `reactions` | Hearts that rise without stopping | `icon` |
| `comment` | A card with what somebody wrote | **`title`**, **`text`**, `image` |
| `poll` | A question whose answers fill up | **`title`**, **`data`** |
| `ask` | A box for questions, and one that is typed in it | **`title`**, `text` |
| `live` | On air, with who is watching | `value`, `text` |

## Messages

| `kind` | What it does | Fields |
| --- | --- | --- |
| `messages` | A conversation, with the dots of who is writing | **`items`**: a line that starts with `>` is ours |
| `speech` | A balloon with its tail | **`text`** |
| `notification` | A notice of the phone, that falls from above | **`title`**, `text`, `image` |
| `search` | Something is written in a search box, and sent | **`text`** |

## Calls to action

| `kind` | What it does | Fields |
| --- | --- | --- |
| `button` | Any button, pressed | **`text`**, `done` |
| `link` | An address that is written in its bar | **`text`** |
| `swipe` | Arrows that go up: link in bio, more below | `text` |
| `install` | An app that is downloaded and ready to open | **`title`**, `text`, `image`, `done` |
| `price` | What it cost is crossed out, and the new price falls in | **`value`**, `from`, `prefix`, `title` |
| `coupon` | A coupon with its code, that is cut | **`text`**, the code; `title`; `value` with `suffix` |
| `cart` | Something falls in the cart, and its number grows | `value` |
| `sticker` | A seal that turns: new, free | **`text`** |

## Numbers

| `kind` | What it does | Fields |
| --- | --- | --- |
| `counter` | A number that runs to its value | **`value`**, `from`, `title`, `prefix`, `suffix` |
| `rating` | Stars, up to 5 | **`value`**, `title` |
| `progress`, `gauge` | A ring, or a needle, up to 100 | **`value`**, `title`; `suffix` in `gauge` |
| `trend` | An arrow and how much it went up, or down with a negative one | **`value`**, `title`, `prefix`, `suffix` |
| `crowd` | So many people out of ten | **`value`**, `total`, `title` |
| `bars`, `line` | A chart; the largest bar, or the last point, has the colour | **`data`**: `[{"label": "Jan", "value": 12}]` |
| `pie` | A ring in parts | **`data`** |
| `ranking` | Bars that lie down, the largest first | **`data`** |
| `versus` | Two values, one against the other | **`data`** |

## Information

| `kind` | What it does | Fields |
| --- | --- | --- |
| `name` | Who speaks, or where this is, at the bottom | **`title`**, `text` |
| `callout` | A label with a line to a point | **`text`**, **`to`** |
| `timeline` | What happened, and when | **`items`**: `"2024: Opened"` |
| `steps` | Where we are: some done, one now | **`items`**, `value`: the step |
| `checklist` | Things that get done, one by one | **`items`** |
| `pin` | A pin that falls on the place | **`title`**, `text` |
| `date` | The leaf of a calendar that turns to the day | **`title`**, `24`; `text`, `October` |
| `timer` | A stopwatch that runs to its seconds | **`value`**, `from` |
| `countdown` | 3, 2, 1, on the beat | `value` |
| `toggle` | A switch that is turned on | **`text`** |
| `loading` | It loads, and it is ready | `title`, `done` |
| `award` | A rosette, for one that was really won | **`title`**, `text`, `icon` |
| `icon` | One icon, large, and what it means | `icon`, `title` |
| `logos` | Logos or pictures in rows, one after the other | **`images`** |
| `player` | The song that is playing: also a way to credit it | **`title`**, `text`, `image` |
| `code` | Commands or code that are typed | **`items`** |

`icon` can be `heart`, `thumb`, `star`, `comment`, `share`, `save`, `bell`, `eye`, `play`, `cart`, `check`, `pin`, `clock`, `lock`, `bolt`, `gift`, `phone`, `mail`, `calendar`, `download`, `globe`, `fire`, `trophy`, `music`, `plane` or `shield`.

## Over the whole frame

| `kind` | What it does | Fields |
| --- | --- | --- |
| `arrow` | An arrow drawn by hand, to a point | **`to`**, `text` |
| `ring` | A circle drawn around something | **`to`**, `size` |
| `spotlight` | Everything goes dark but one place | **`to`**, `size` |
| `rec` | The frame of a camera that is recording. Over a `video` or a photo | |
| `ticker` | A band with a text that never stops | **`text`**, `position` |
| `timebar` | How much of the video is left. In every scene, or in none | `position` |
| `confetti`, `fireworks`, `sparkle`, `snow`, `money` | Something falls, bursts or shines | |

`to` is a point of the frame: `[0.7, 0.4]` is 70 % of the width and 40 % of the height. Look at it with `preview`: the point has to be on the thing.

## Using them well

- **The ones that ask for something are the user's decision.** Subscribe, like, follow and link in bio go in only if the user wants a call to action, and one in the video. At the end, or right after the best part; never over what should be read.
- **Numbers, names, comments, votes, prices and awards are true**, and come from the user or from the product. Never invent likes, followers, viewers, reviews or sales: ask for the real number, or use `like`, `heart` and `reactions` without a `value`. `messages` and `ask` with words that nobody wrote are an example, and must not look like a client's testimonial.
- They are not the logos nor the screens of Instagram, YouTube or any other network, on purpose. Do not draw those by hand to look official.
- Two at a time are plenty, and a video that has one in each scene has none that matters. The scene's own title and a graphic should not say the same.
- `confetti`, `fireworks` and `money` are for a real celebration, a sale or a joke. Not for a product with nothing to celebrate.
- A sound where it lands makes it alive: `click` at the press (`at` + 1 for `subscribe` and `button`, + 0.45 for `like`), `bubble` or `pop` when it enters, `notify` for a notification or a message, `tick` for a counter, `success` for a list that ends. One, softly.
- What is not here, you draw: `animation`, topic `motion`.
