# Installation

makevid needs Node.js 20.12 or newer, on Windows, macOS or Linux. Every change is tested on x64, on the three systems. On ARM64, macOS runs the iOS simulator test; Windows and Linux on ARM64 should work, but are not tested.

| Way | Command | When |
| --- | --- | --- |
| Global | `npm install -g @triooo/makevid`, then `makevid install` | The usual one |
| No installation | `npx @triooo/makevid install` | To try. The agent then starts makevid through `npx`, a little slower |
| Plugin | [Claude Code](claude-code.md) and [Codex](codex.md) install it by themselves | You use only one of them |
| From GitHub | `npm install -g github:bnacci/makevid`, then `makevid install` | **While `@triooo/makevid` is not on npm**, or for what is not released yet. Needs Git |

pnpm works too: `pnpm add -g` in the place of `npm install -g`.

## Update

```sh
makevid update
```

It looks at npm, proposes the command when there is a new version, and refreshes what it had put in your agents. Installed from GitHub, repeat the installation command, and then `makevid update`.

## Remove

```sh
makevid uninstall --all
npm uninstall -g @triooo/makevid
```

In this order: the first one takes makevid out of the agents. Repeat it with `--project` in the folders where you used `--project`. Your videos stay in `~/makevid`. `~/makevid/.tools` (programs you allowed), `.profiles` (logins) and `.backups` (copies of configurations) can be deleted by hand.

## Paths of desktop apps

A desktop app does not see the PATH of your terminal. `makevid install` writes the full path of Node.js and of makevid, so this is not a problem, until one of them moves: a new version of Node.js in nvm or fnm, for example. `makevid doctor` finds it and `makevid install <agent>` corrects it.

## WSL

Windows and WSL are two computers here. Install makevid where the agent runs. From WSL it films websites and `localhost`, and not Windows programs.
