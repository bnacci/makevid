# Skills

A skill tells the agent how to go about one kind of request. You do not have to name it: the agent chooses. They are plain text in the [Agent Skills](https://agentskills.io) format, in [`plugins/makevid/skills`](../plugins/makevid/skills), the same for every agent.

| Skill | For | Example |
| --- | --- | --- |
| `create-video` | Any promo video | "Create a promotional video of my website." |
| `create-reel` | Reels, TikTok, Shorts, Stories | "Create a 20-second Instagram Reel showing the new features in LocDev." |
| `product-demo` | A task from beginning to end | "Record my application running on localhost:3000 and create a product demo." |
| `app-showcase` | Phone and desktop apps | "Create a cinematic showcase of my Android application." |
| `website-showcase` | A site with its own identity | "Present my portfolio, for LinkedIn." |
| `release-video` | A new version | "Generate a release video from the latest changelog." |
| `tutorial` | Teaching a task | "A step-by-step on how to export a report." |
| `feature-highlight` | One feature, in seconds | "A 10-second video of our new dark mode." |
| `edit-video` | Changing a video that exists | "Change the opening, make the transitions smoother and export it for YouTube Shorts." |
| `brand-video` | Following brand guidelines | "Follow the guide in ./brand." |
| `video-review` | An opinion before posting | "Is this video ready to post?" |
| `storyboard` | Planning before recording | "Give me a storyboard for the launch." |
| `setup` | Preparing the computer | "Is everything ready to record my Android app?" |

Three more are read in every video. The `guide` tool gives them to all agents, also to the ones without skills:

| Skill | For |
| --- | --- |
| `unslop` | Words, visuals, movement and sound that do not look made by an AI. Inspired by the skills of that name for text, such as the one in [cursor/plugins](https://github.com/cursor/plugins); written for video |
| `on-track` | Not forgetting what you asked and decided |
| `save-tokens` | Fewer images, calls and repeated reading |

The names have a prefix: `/makevid:create-reel` in Claude Code, `makevid-create-reel` in agents without plugins.

The skills are short. What they share (how to record, the script, direction, review) is in the server's `guide` tool, which every agent has, skills or not.
