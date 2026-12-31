# Any MCP client

makevid is a local server over stdio:

```json
{ "mcpServers": { "makevid": { "command": "makevid", "args": ["mcp"] } } }
```

- On Windows, if the client does not find it: `"command": "cmd", "args": ["/c", "makevid", "mcp"]`.
- Without installing: `"command": "npx", "args": ["-y", "@triooo/makevid", "mcp"]`.
- With full paths, for desktop apps: `makevid config` prints it.

**Roo Code**: `makevid install roo --project`, in the project's folder, writes `.roo/mcp.json` and `.roo/skills`. The file for all projects can only be opened from its own interface.

## What the client needs

- A model that sees images: it looks at the screens and at the previews.
- A limit of at least 60 seconds per tool. `render` answers before that and goes on; `render_status` waits for more.
- Elicitation is optional: with it, makevid's questions about installing programs appear in a window; without it, the agent asks in the chat.
- Progress notifications are optional too, and sent while a render is waited for.

## Tools

| Tool | What it does |
| --- | --- |
| `brief` | What the user asked for, with what was supposed apart, and whether the video has it |
| `guide` | How to make a good video. Topics: `video`, `direction`, `motion`, `graphics`, `sound`, `review` |
| `setup` | Checks the programs, and installs what the user allows |
| `open`, `look`, `act`, `close` | Open the product and use it |
| `record` | Keeps states, clicks and scrolls of what `act` does |
| `brand`, `set_style` | A site's identity, and the user's |
| `add_file` | Brings the user's pictures, videos, music, logo and fonts, one by one or a whole folder, and says what each one is. Without `from`, what is in the project's `inbox` |
| `save_video`, `edit_video`, `get_video` | The script |
| `history` | Goes back and forward in its versions, and says what each one changed |
| `preview` | Moments of the video on one image, what could be better with the edits for it, and how long the render takes. With `scene`, how a scene moves |
| `inspect`, `fix` | Measures every text as it is drawn, with a score and the edits for each problem; applies them |
| `compare_versions` | Two to four versions on one image, for the user to choose a direction |
| `template` | Structures for common videos, to fill in |
| `gallery` | The motion graphics of a family, drawn in the colours of the project |
| `animation` | Keeps an animation that the agent wrote, and shows moments of it |
| `listen` | Samples of the soundtrack and of effects, for the user to choose |
| `reference` | Measures a video that the user likes: pace, movement, colours, music |
| `storyboard` | One frame of each scene, before filming |
| `at_second` | What there is at a second that the user speaks of, and the edits for it |
| `product`, `brand_profile` | What is known of a product, and the identity of a brand, for the next video |
| `song` | Finds real songs that are free to use, and puts the chosen one in the video, on its beats and with its credit |
| `preferences` | What the user wants in every video |
| `render`, `render_status`, `render_cancel` | The MP4. `draft`: small and fast. `kit`: also a cover, the text and an `.srt`, in one or more formats |

A new video does not start before the user was asked if they have files for it: until `brief` has the answer in `material`, or `add_file` brought something, `open` and `save_video` answer with that question.

Some things have no tool on purpose, because another one does them: a video only in another format is `edit_video` with `format`; reviewing is `preview` with the guide's topic `review`; listing the projects is `get_video` without a name; and the state of agents is for people, in `makevid agents` and `makevid doctor`.
