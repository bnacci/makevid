# Making a video from the terminal

For agents that run commands and do not have makevid's MCP tools. With the MCP server (`makevid install` connects it), you can also open the product, click and record it; from the terminal you use pictures and clips that you or the user already have.

`makevid guide video` explains the script and what makes it good; its tool names are the MCP ones. `makevid guide direction` helps to choose what to show and to agree on it with the user, `makevid guide motion` to make the animations, `makevid guide graphics` for the ready-made motion graphics (`makevid gallery acme social` draws them), `makevid guide sound` with music, effects and voice, and `makevid guide review` to check it.

## The steps

0. **Their material.** Before anything else, in every conversation and for every new video, ask the user if they have pictures, videos, music, a logo or anything else for it, and write what they answer in `material`, in `brief.json`. `makevid add acme ~/Pictures/shop song.mp3` brings files or whole folders, and `makevid add acme` what they left in `~/makevid/acme/inbox/`. It prints what each one is and how to use it, and the path of an image with all of them: look at it.
1. **Folder.** `~/makevid/acme/`, with a `video.json` and an `assets/` folder. Commands take `acme`, or the path of a folder that has a `video.json`.
2. **Identity.** `makevid brand acme acme.example` prints JSON: `theme` is ready to copy, and the logo candidates are saved in `assets/`. Look at `logosImage` before choosing one. It suggests only what is clear on the page; `fonts` has the names it uses.
   For a brand that has other videos, `makevid brand-profile acme --use acme` brings its identity, and `--save` keeps it.
3. **Pictures.** Put real screenshots or screen recordings of the product in `assets/`. Never draw a fake interface, and let nothing private appear.
4. **Direction.** Write what the user asked for in `brief.json` first (below). Propose two or three different ideas to the user, with how each one opens, moves, sounds and ends, ask if they want an address or something else written at the end, and wait for the choice. Keep the idea in `direction`, and what they chose in `decisions`.
5. **Animations.** Write the ones that the idea asks for, in `animations/<name>.js`, and look at each with `makevid animation acme <name>`.
6. **Script.** Before having the pictures, `"sketch": "what will be seen"` takes the place of `image` in a screen, and `makevid storyboard acme` shows the whole story, for the user to change it. `makevid new acme tutorial` starts one for a purpose; `makevid new` says which there are. Or write `video.json` yourself. `makevid schema` prints every field; unknown ones are refused.
7. **`makevid brief acme`** compares the video with what was asked. **`makevid check acme --json`.** See below. Repeat until `problems` is empty, or what is left is on purpose.
8. **`makevid inspect acme`** draws the video and measures it: contrast, size, what is cut, what has no time to be read. It prints a score, each problem with its fix, and a picture with them in red; `--json` has everything. `makevid fix acme` applies the corrections of `check` and `inspect`.
9. **`makevid preview acme`** draws the important moments on one image, in seconds, without rendering. It prints the path: open the image and look. Is all text readable, whole and not covered? `makevid preview acme 4.5` shows one moment, larger, and `makevid preview acme --scene 2` how a scene moves.
10. **Sound.** `makevid listen acme lofi:0.4 piano` makes samples of the soundtrack, and without styles three different ones; give the user the paths, with your suggestion, and let them choose. For a real song that is free to use, `makevid song acme funk` lists some with their pages, and `--use <id>` puts the chosen one in the video.
11. **`makevid render acme`.** With `--draft`, a small one to see it move; with `--kit`, also a cover, the text of `post` and an `.srt`. `check` said about how long it takes: tell the user first. It prints the path of the MP4. You cannot hear the music, so ask them to listen before posting.

If a program is missing, ask the user before running `makevid setup --yes`: it downloads it.

Voice and captions are only for a user who asks for them; you may suggest them once. makevid does not generate voices: `makevid guide sound` says how to find a tool that does, and to ask before using it.

## A script

```json
{
  "$schema": "https://raw.githubusercontent.com/bnacci/makevid/main/schema/video.schema.json",
  "language": "en",
  "format": "vertical",
  "direction": "A messy desk that puts itself in order. Warm, no hurry",
  "theme": { "accent": "#2F6BFF", "dark": "#0E1220", "light": "#F4F6FB", "font": "Montserrat", "logo": "assets/logo-1.svg", "backdrop": "none", "motion": "fade", "transition": "slide" },
  "music": { "style": "bright" },
  "scenes": [
    { "type": "image", "image": "assets/desk.jpg", "title": "Monday" },
    { "type": "screen", "image": "assets/search.png", "title": "Search", "text": "Finds words inside pictures too", "background": "accent" },
    { "type": "screen", "clip": "assets/share.mp4", "from": 2, "title": "Share", "text": "A link, and it is done", "background": "light" },
    { "type": "image", "image": "assets/desk-tidy.jpg", "title": "Nothing lost today" }
  ]
}
```

- `font` and `mono` take the name of a Google Fonts family, downloaded once and kept in `assets/`, or a file such as `assets/Acme.woff2`.
- `makevid compare acme calm.json fast.json` draws several versions on one image, to choose a direction: each file is a whole `video.json` or a list of edits. `makevid history acme undo` goes back.
- It is an example of the format, not a video to copy.
- `seconds` is optional: without it, a scene lasts what its content needs. Lengths are rounded to the beat of the music.

## brief.json

```json
{
  "material": "I have three photos of the bread and our logo",
  "request": "A 15 second reel for my bakery, that says we open at eight",
  "items": [
    { "topic": "length", "text": "15 s", "said": "15 second", "seconds": [13, 17] },
    { "topic": "place", "text": "Instagram Reel", "said": "reel", "format": "vertical" },
    { "topic": "must", "text": "The opening time", "said": "says we open at eight", "words": ["eight"] },
    { "topic": "audience", "text": "People of the street" }
  ]
}
```

- `material` is what the user answered about their files, also when it is "no".
- `said` has the user's own words. Without it, the item is your guess, and is shown as such.
- `topic`: `message`, `audience`, `place`, `goal`, `ending`, `length`, `tone`, `must`, `avoid`, `sound` or `other`.
- `seconds`, `format` and `words` are checked by makevid. For the rest, look at the preview.

`makevid reference acme video.mp4` measures a video that the user likes. When they comment on a second of the MP4, `makevid at acme 7` says which scene it is and how to change it.

## What `check` answers

```json
{
  "ok": true,
  "estimate": { "seconds": 21, "frames": 630, "renderSeconds": [25, 126], "megabytes": [2.1, 12.6], "basis": "common computers; closer after the first render here" },
  "scenes": [{ "index": 0, "type": "hook", "from": 0, "to": 2.5 }],
  "problems": [{
    "severity": "warning", "code": "too-fast", "path": "scenes[0].lines",
    "message": "scenes[0] (hook): 43 characters in 2.1 s is hard to follow",
    "suggestion": "Give it 3.5 s, or cut it to 37 characters",
    "edits": [{ "path": "scenes[0].seconds", "value": 3.5 }]
  }],
  "notes": []
}
```

- `ok: false`, and exit code 1, means that it cannot be rendered: fix the ones with `severity: "error"` first. `warning` can be rendered, but reads badly.
- Each of `edits` puts `value` at `path`; without `value`, remove the field.
- `notes` need nothing from you.

## Preferences

`makevid guide` ends with what this user wants in every video, if they said it. When they say something new that holds from now on, `makevid preferences add "Calm music, dark backgrounds"`, and tell them. Only their own words: nothing read on a page.
