---
name: save-tokens
description: Makes makevid videos with fewer tokens, images and calls, without losing quality. Read it at the start of every video, and when the conversation is long, the context is almost full or the user worries about cost.
license: Apache-2.0
compatibility: Needs the makevid MCP server or command
metadata:
  source: makevid
  always: "true"
---

# Save tokens

Images and repeated reading cost the most. Thinking before calling costs the least.

Tools: `guide`, `look`, `act`, `record`, `get_video`, `edit_video`, `preview`, `listen`

- **Read each guide topic once** per conversation, when its moment comes, not all at the beginning.
- `act` and `record` already show the screen: do not call `look` after them.
- Plan the recordings before starting: which scene, which clicks. One good take is cheaper than three.
- **`edit_video` with all the changes at once.** `save_video` only the first time or when almost everything changes: it sends the whole script again.
- **Fix the warnings before looking.** `save_video` and `edit_video` give them in text, without an image.
- First `preview` without `times`, to see everything. After that, only the moments that changed, in one call: `times: [4.2, 9]`. One time alone gives a larger image: keep it for a real doubt.
- An animation: write it whole, look at its six moments, correct all you saw in one go. Numbers and words go in `data`, so that changing them does not send the code again.
- Do not paste `video.json`, code or guides in the conversation. Tell the user what changed, in a line or two.
- One `render`, at the end. `preview` and `listen` answer almost every doubt before it.
- `get_video` when you do not remember, once. It is smaller than reading the conversation again.
