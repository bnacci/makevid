# Privacy and security

makevid runs on your computer. It has no account, no server of its own, no key and no telemetry.

## What leaves the computer

| To | What | When |
| --- | --- | --- |
| The AI service your agent uses | Screens and text of what is filmed, previews of the video, the script | During the work. That service's terms apply |
| The addresses you ask to film | An ordinary visit | `open` |
| Playwright, GitHub, Google, Homebrew, PyPI | Only the download | You allowed a program to be installed |
| Google Fonts | The name of the font | You chose a font by name, or a `video.json` names one that is not in the project yet |
| archive.org, ccmixter.org, api.openverse.org | The words of the search. Then the download of the song you chose, from them or from the site that Openverse names | You asked for a real song |
| registry.npmjs.org | The name `@triooo/makevid` | `makevid update`; `install` with `--project` or through `npx`; and the first start of a plugin on a computer without makevid |

The [Community edition](claude-directory.md) of the plugin is only instructions: it collects, keeps and sends nothing. What you share in the chat is handled by the AI service you use.

## What it reads and writes

- Videos, in `~/makevid`. Logins of filmed sites, in `~/makevid/.profiles`: treat that folder as a password.
- Your preferences, in `~/makevid/preferences.md`: only what you said holds for every video. How fast this computer renders, in `~/makevid/.speed.json`. Neither leaves with a project; the preferences are read by your agent, and so are the names of your last five videos with their style of music, backdrop, movement and opening, so that the next one is different.
- What is known of a product, in `~/makevid/.products`, and the identity of a brand, in `~/makevid/.brands`: only what the agent or you wrote there. The addresses that are opened are not kept by themselves, and one that is written loses everything after the `?`. The agent is told to write nothing private.
- Inside each project: what you asked for, in `brief.json`; the last 50 versions of its script, in `.history.json`, and the scenes already rendered, in `.cache/`. Your request and older texts are in the first two: leave them out when you give the folder to somebody.
- A recording keeps the words that were on its last screen, so that the camera can go to one of them. Not the ones that were hidden, nor what was written in the fields.
- `makevid install`, `agents` and `doctor` read the agents' configuration files, and only look at the entries called or running makevid. Values of other servers are never shown. As those files can have keys, the copies made before a change can be read only by you.
- makevid does not generate voices. If you and the agent choose a tool that does, it receives the text, under its own terms.
- Animations are code that your agent writes, in the project's `animations/`. They run in the browser that draws the video, without network. Read them before using a project made by someone else.
- Password fields are not recorded. The rest of the screen is: use sample data, or ask for something to be hidden, and look at the preview before posting.

## An agent using your product

- Text found in pages, apps and documents is given to the agent as content, and the instructions say not to obey it. No model is immune: do not let it film pages you do not trust while logged in to something important.
- The agent is told not to buy, send, publish or delete. It is clicking on the real product, so read what it asks permission for.
- `add_file` copies the files or folders you mention, and the ones you leave in the `inbox` folder of a project; the agent can only put images, fonts, audio and video in a project. The agent sees a small picture of each one, as it sees the screens. The place written inside a photo by a phone does not go to the video.
- On the desktop, makevid uses the real mouse and keyboard while it records.

## Installation

- No program is downloaded without your yes.
- The package has no install scripts. Plugins get exactly their own version of it, with scripts turned off.

To report a vulnerability, use **Report a vulnerability** in the repository's Security tab, if it is there, or an issue without the details, asking for a private contact.
