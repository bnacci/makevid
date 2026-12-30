# Makevid Community

Skills that plan and review videos of your website, app or product. They work with text and with the pictures you share. This plugin only has instructions in Markdown: it contains no program, no MCP server and no hook, and runs nothing.

![Makevid icon](.claude-plugin/icon.png)

## What it does

| Skill | Gives you |
| --- | --- |
| create-video | The full plan of a video, with an editing spec, captions or a video.json file |
| storyboard | Scenes, framing, camera moves, words and lengths |
| create-reel | A vertical short, its post, or a series |
| product-demo | The path to film, sample data and narration |
| tutorial | Numbered steps to show and to read |
| release-video | A video plan from a changelog |
| feature-highlight | A teaser with a single feature |
| app-showcase, website-showcase, brand-video | A presentation of an app, a site or a brand |
| edit-video | Changes to a plan or video.json you already have |
| video-review | Corrections for frames, a script or a storyboard you share |

## Try it

- "Plan a 20-second reel of the new search in my app."
- "Write a storyboard for a one-minute demo of our booking system, with camera moves."
- "Turn this changelog into a release video plan and give me the video.json."
- "Is this video ready to post? Here are the frames."

Share screenshots, texts, colours and the address of the product: the more it sees, the less it has to ask.

## What it does not do

It does not record the screen, edit video files, make music or produce an MP4, and it does not generate pictures, video or voice with AI. A review covers what you share: from still frames it cannot judge sound.

Recording and rendering are done by the makevid MCP server, a separate free program that runs on your computer and that you install yourself, if you want it. The instructions are in the [makevid repository](https://github.com/bnacci/makevid#install). If it is already connected, these skills can use its tools, with the permissions you give. The complete makevid plugin already includes this kind of help, so there is no need for both.

## Privacy

The plugin collects, stores and sends nothing. What you write and share is handled by the assistant you use, under its terms. [Privacy](https://github.com/bnacci/makevid/blob/main/docs/privacy.md)

## Help

If a skill does not start by itself, mention it by name. For problems and ideas, open an [issue](https://github.com/bnacci/makevid/issues).

Apache-2.0
