# Sound: music, effects and voice

You cannot hear. So you propose with reasons, and the user chooses by ear: `listen` makes samples in seconds, without rendering. Do it once the script stands, and before the render.

## Choosing the music with the user

1. Take the feeling from the direction that was agreed, not from habit. The end of the main guide says what the last videos sounded like: do not repeat it.
2. Offer two or three that are really different, in words that anyone understands: "warm and slow, like a late afternoon" or "tight and electronic, with weight". Not "lofi, 0.3".
3. `listen` with those `versions`, give the paths, say which one you would use and why, and wait for the answer. Without `versions` it makes three different ones by itself, and `seconds: 6` gives only the part around the climax. From a terminal: `makevid listen <project> lofi:0.3 cinematic:0.8`.
4. `listen` answers with the key, the tempo, the chords and how loud each scene is, from 0 to 1. That is how you check what you cannot hear: the reveal should be the loudest.
5. Copy the chosen one to `music` whole, with its `seed`.

If they said "you choose", choose, and say what you chose.

| `style` | Feels | Suits |
| --- | --- | --- |
| `drive` | Electronic, tense, forward | Technology, launches, sport |
| `bright` | Light, plucked, optimistic | Shops, food, consumer apps, education |
| `calm` | Wide, slow | Health, finance, luxury, architecture |
| `lofi` | Warm, dusty, close | Tutorials, routine, study, small businesses |
| `piano` | Human, spacious | People, stories, causes, memories |
| `cinematic` | Strings and large drums, that grow | Launches, films, architecture, something big |
| `funk` | A slapped bass, short chords, groove | Young products, fashion, food, sport |
| `ambient` | Air, almost no beat | Institutions, nature, wellbeing, art |
| `chiptune` | An old console, playful | Games, developers, technology that laughs |
| `bossa` | Nylon guitar, a stick, a shaker | Brazil, summer, coffee, hotels, everyday life |
| `trap` | Deep bass, slow and sharp | Memes, streetwear, night, attitude |
| `none` | Only the effects, or silence | When a voice or a real sound carries it |

- `energy`, from 0 to 1, is how much happens. `mode` is `major`, open and happy, or `minor`, serious and tense: it changes the feeling more than anything else. `bpm` is how fast, and also how fast the cuts can be.
- **Every project has a tune of its own**, without asking for it: key, chords, rhythm, melody, tempo, the instruments that play it, who comes in first and how it ends come from its name. Leave `seed` out. A `seed` is for changing the tune, or for keeping the one the user chose by ear. Never copy one from an example or from another video.
- **How it ends** is `ending`, and it goes with the last scene. `stop`, one hit and silence: a joke, a door that closes, a cut to black. `alone`, the tune by itself and slower: a person, a memory. `cadence`, two chords that come home: something was solved. `chord`, `echo`, `swell`: it rings, goes away, or breathes. `fade`: the day goes on. `loop`: it does not end, for a last frame like the first. Without it, each project has one of its own.
- **A real song, free to use**: `song` with `search` finds some, from labels and artists that give them, and `use` puts the chosen one in the video, cut on its own beats and opening up on the reveal. See below.
- A song of the user goes in `music.file`, only if they have the right to it. Set `bpm` to the song's, so that the cuts fall on it. The apps' own libraries of songs are added there, when posting: in that case, suggest `style: "none"`.

## The climax

Say which scene is the turning point, and the music follows it: `moment` in a scene.

| `moment` | What the music does |
| --- | --- |
| `reveal` | Holds its breath for a bar, and opens up on the first frame of this scene. From there it stays open |
| `build` | Grows until the end of this scene. Good right before the reveal |
| `quiet` | Steps back: a sentence that matters, a photo, a doubt |

One `reveal` in the whole video, in the scene with the product, the result or the answer; usually in the second half, never in the first two seconds. Without it, the music is even from beginning to end, which suits a tutorial and leaves a launch flat. Calm subjects can have one too: in `piano` or `ambient` it is a door that opens, not an explosion.

## Real songs

`song` searches the Internet Archive's netlabels, ccMixter and Openverse, and only shows public domain, CC0 and CC BY: licenses that allow a video, also one that sells. Offer it when the user wants a real song, a voice that sings, real instruments or a genre that makevid does not make. For the rest, `listen` is faster, needs no network and no credit, and nobody else has that tune.

1. `song` with `search`: one or two words in English, a genre or a mood. With `bpm`, only near that tempo; with `credit: false`, only those that do not ask to be credited. From a terminal, `makevid song <project> funk`.
2. You cannot hear them. Choose three or four by genre, tempo and length, and give the user the page of each one, to listen. Say which ask for credit.
3. After they choose, `song` with `use`. It sets `bpm`, `music.file`, `music.sync` and `music.credit`. Look at the new lengths with `preview`: the cuts are on the beats of the song now. The tempo is worked out from the sound and can be wrong in broken rhythms: if the user says that the cuts are off, call `use` again with the right `bpm`.
4. ccMixter gives its files to people and not to programs: the user downloads it on its page, and you call `use` again with `from`.

What to tell the user, in one line each: a CC BY song has to be credited where the video is published (`render` with `kit` writes it in the text), and platforms sometimes claim free songs too, which is answered with the page and the license.

**Free is what the uploader said.** Leave out what looks like somebody else's: a famous title or artist, a cover, a film, a speech. "Royalty free" and "no copyright" on a video site are not licenses: do not download from there. A song the user names, such as a hit, is not in these libraries: they add it in the app when posting, with `music.style: "none"` here.

`song` with `kind: "sound"` finds effects that need no credit, for `file` in `sounds`.

## Effects

**The music is one continuous piece**, from the first second to its end, and nothing interrupts it. By default there are no effects at all: the video is complete without them.

Effects are for specific things, a few in the whole video. You place each one, in the `sounds` of a scene: `{"at": 1.2, "sound": "ding", "volume": 0.6}`. `at` counts from the start of the scene. Those with a pitch are played in the key of the music, so that they belong to it.

`music.effects: true` adds the sound of every click, key, `result`, list item and comparison, each when it is seen, for a demo in which hearing them helps. `music.cuts` puts one on every cut. Both compete with the music: only if the user wants them.

| Kind | `sound` | For |
| --- | --- | --- |
| Movement | `whoosh`, `swish`, `page`, `drop` | Something crosses, turns, falls |
| Contact | `pop`, `bubble`, `click`, `tick`, `typing`, `shutter` | Something appears, is touched, is counted, is photographed |
| Weight | `hit`, `boom`, `heartbeat` | The word that matters; a pause full of tension |
| Expectation | `riser`, `swell` | The 1.5 s before a reveal. Place it so that it ends there |
| Answer | `ding`, `chime`, `sparkle`, `coin`, `notify`, `success`, `error` | It worked, it arrived, it was paid, it went wrong |
| Texture | `glitch` | Something breaks, or is digital on purpose |

A real sound of the subject is better than all of these: the shop's door, the coffee machine, the engine. Ask if they have it, and use `file` instead of `sound`.

- Every effect belongs to something that is seen at that moment. If you cannot say what, remove it.
- Three to five in the whole video, never on every cut, title or item. One strong moment: `riser` before, `boom` or `chime` on it.
- Calm videos ask for `tick`, `page`, `swell` and volumes under 0.4. Serious subjects do without `coin`, `sparkle` and `pop`.
- `listen` with `sounds` lets the user hear them one by one. Offer it when effects matter to them.

## Voice

**makevid does not generate voices.** It takes audio files and does the rest: the scene lasts as long as the voice, the music goes down under it, and list items enter when they are said.

Voice is the user's choice. **Never add it without being asked.** You may suggest it once, when you show the first preview, with your honest opinion on whether it would help this video. No answer means no.

If they want it:

1. **Write what it says**, scene by scene: one short sentence each, about 2.5 words per second, in the words of who speaks, not a reading of the titles. Show it to them.
2. **Find who speaks**, in this order:
   - the user's own recording, if they offer one;
   - what you can already do: a voice tool of your own, and the MCP servers, connectors, plugins and skills that the user has. Look through all of them, by what they do and not only by name;
   - if there is none, look for an MCP server or plugin that does it, in the official registries and in the makers' own pages.
3. **Ask before using it**, in one message: which tool, whose it is, what it costs, that it will receive the text, which voice you suggest, and what would have to be installed. This holds too for one they already have, because it may spend their credits. Use, install, sign up or pay only after a clear yes. If they say no, go on without a voice, or offer that they record it: a phone in a quiet room is enough.
4. **Make one short sample first**, a single scene, for them to approve the voice. Then the others, one file per scene.
5. `add_file` each one, and `voice: {"file", "text"}` in its scene, with `text` exactly as it is said. Leave `seconds` out.
6. Ask them to listen to it, names and numbers above all.

Do not use the computer's built-in voices as a way out: they sound robotic. Never imitate a real person's voice without their permission.

## Captions

Also the user's choice, and also **never without being asked**. `captions: "highlight"` marks the word being said; `"plain"` does not. They follow the pauses of the voice, so they are close but not exact to the millisecond; with an `.srt` in `voice.captions`, which many voice tools give, they are. They need a voice: without one, the titles already say it.
