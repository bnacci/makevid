---
name: on-track
description: Keeps a makevid video faithful to what the user asked and decided, in long conversations, after many changes or when continuing another day. Read it at the start of every video, before each change, and whenever it is not clear what was already agreed.
license: Apache-2.0
compatibility: Needs the makevid MCP server or command
metadata:
  source: makevid
  always: "true"
---

# On track

The conversation is forgotten; the project is not. What was agreed is in `video.json`.

Tools: `get_video`, `save_video`, `edit_video`, `preview`, `render`

- **Write it down when it is said.** `direction` has the idea that the user chose. `decisions` has one line for each thing they chose or refused: "Ends without an address", "No captions", "Music: second sample", "Keep the red". Add it in the same `edit_video` as the change.
- **Resume from the project.** After a pause, a summary or when in doubt, `get_video` first. Do not trust your memory of the script, and do not ask again what is there.
- **One request, one change.** Do what was asked, keep all the rest, even what you would do differently. An idea of yours is a sentence at the end, not an edit.
- **Before each change**, compare it with `direction`. A scene can have its own background, movement and transition, as long as it still tells the same idea. If the user asks for something that breaks it, do it, and change `direction` too: theirs wins.
- **Know where you are**, and say it in one line when you stop: direction, script, recording, preview, sound, render. Do not go back to a finished step without a reason.
- **Stop to ask only at**: the directions, the preview with the sound samples and the ending, and what costs money or cannot be undone. In between, decide.
- **Two failures in a row at the same thing** mean a wrong idea, not bad luck: read the message, change the approach or simplify. Do not try a third time the same way.
- **It is done** when the MP4 exists, you looked at the last preview, and each decision is in it. Say what was not checked.
