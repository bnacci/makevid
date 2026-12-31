# Direction: making it look deliberate

Read after the main guide, before recording. These are decisions to take, not effects to add.

## Decide before opening anything

Answer in one line each. What the user said comes first; the product answers the rest; ask only if both are silent and a wrong guess would waste the video.

| Question | Where the answer usually is | What it changes |
| --- | --- | --- |
| What should the viewer do or know afterwards? | The request | The closing, and which screens earn a place |
| Who is it for? | The home page's first sentence, pricing, app description | The words. A developer reads `webhook`; a shop owner reads "order" |
| Where will it be posted? | The request | `format`, length, text size |
| What is the one thing that is different here? | Use the product for two minutes | The scene that gets the most seconds |

| Goes to | `format` | Length that works |
| --- | --- | --- |
| Reels | `vertical`, with `safe: "reels"` | 15 to 30 s; the first 2 have to make people stay |
| TikTok, Shorts, Stories | `vertical` | The same |
| Feed, WhatsApp | `square` or `vertical` | 15 to 30 s |
| YouTube, a site, a pitch | `horizontal` | 30 to 60 s |

## Propose, and let the user choose

After looking at the product and before recording, write to the user with two or three directions. Each one, in three or four lines that anyone understands:

- **The idea**, in one sentence: what the video is, not what it has.
- **How it opens**: what is seen and heard in the first two seconds.
- **How it moves**: the animation you would make for it, and the pace.
- **How it sounds**: the feeling of the music, and whether effects matter.
- **How it ends**: the last thing that is seen.

Then say which one you would follow, and why, and ask: one of these, a mixture, or something else? Wait for the answer.

> 1. **From the oven to the door.** Opens on steam rising in the dark, and a bell. The route of the delivery draws itself while the time goes down. Warm, slow, piano.
> 2. **Saturday, 8 a.m.** Opens with the orders arriving, one pop each, faster and faster. Cuts on the beat, large words. Light and quick.
>
> I would go with the first: your photos are beautiful, and nobody else in your street can say it. Which one, or what would you change? And at the end, do you want your address or your Instagram, or only the bread on the table?

- They must differ in idea, not in colour. Two of them should not open in the same way.
- At least one is not obvious. None has typing on screen unless the subject is writing.
- The user's words win: "simple", "no nonsense" or a video they like as a reference already discard some. A reference gives pace and feeling; do not copy it.
- Ask in the same message if they want something written at the end: an address, a handle, a phone, a date, or nothing. If nothing, the end is part of the idea.
- Do not ask about each detail. Directions before recording, sound with the preview, and changes after. Those are the moments to stop.
- If they said "you choose" or cannot answer, follow the one you recommended, and say so in one line.

**Show them, if words are not enough.** Once there are screens or pictures, `compare_versions` draws two to four versions on one image, a row each: write a short `video` for each idea, or `edits` over the one that exists. They must open differently, move differently and have another order. The same script in three colours is one version. Nothing is saved until the user chooses.

The chosen one goes in `direction`, in `save_video`. When in doubt later, it decides.

## A video that they like

"Something like this one" says more than ten adjectives. With the file, `reference` measures it: how long the shots are, how they change, how much moves, the colours, the tempo. Look at its frames too. Then say in two lines what you take (the pace, the light, the energy) and what you do not (its images, its words, its music, its jokes, its brand), and ask what they like in it: it may be the voice, and not the cuts.

From a page of YouTube, Instagram or TikTok, ask for a file that they may use; do not download it. A page that they only want to describe is enough with words.

## Choose what to show

- Use the product first. List what changes on screen when it works, then keep the 3 to 6 changes that prove the message. Settings, empty lists and menus rarely do.
- Order by meaning: the problem, the moment it is solved, what else it brings. Not the order of the menu.
- Two scenes that prove the same thing are one scene.

## Frame and camera

- One subject per scene. If the title says "Search", the camera ends on the results, not on the page.
- The automatic camera goes to where the action was. Leave it alone unless `preview` shows it wrong; then `focus` first, with the words it should get close to: `"focus": "Total"`. `record` and `get_video` say which words the last screen has.
- Movement needs a reason: to follow a click or to make something legible. If most scenes already move in, let one or two rest with `zoom: false`.

## Words

- Titles of one or two words, a support line of up to about eight. Someone reads roughly three words per second and is also looking at the screen.
- Say the benefit in the product's own vocabulary. "Paid in one tap" beats "Seamless payment experience".
- Read all the titles in a row: they should tell the story without the pictures.

## Rhythm

- Cuts already fall on the beat. Vary the lengths: short proof, short proof, then the one that matters a little longer.
- Decide where the turning point is, and give that scene `moment: "reveal"`: the music opens up on it. Topic `sound`.
- Movement and sound are chosen for the direction: topics `motion` and `sound`.

## Beginning and end

- The first frame must say something with the sound off, and be of this subject and no other.
- The end holds still long enough to be understood. If the user wants an address or a call to action, only one, readable twice. If not, it closes the idea: guide, "The end". Say in each direction how it ends, as concretely as how it opens: "it ends with the logo" is not an idea.

## Signs of a template

Change it if you see: an opening that would fit any product; typing without a reason; a backdrop, transition or tune that nobody chose; the same length in every scene; "powerful", "seamless", "next level"; a colour that is not the brand's; a feature list where a result could be shown; a tour of the menu.

If you already made a video in this conversation, do not repeat its opening, animation, order or tune.
