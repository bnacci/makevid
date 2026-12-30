# makevid documentation

| Start | |
| --- | --- |
| [Getting started](getting-started.md) | From nothing to the first video |
| [Installation](installation.md) | Install, update, remove; offline and without npm |
| [Skills](skills.md) | The 13 kinds of request makevid knows, and 3 that every video uses |
| [Commands](cli.md) | `makevid install`, `agents`, `doctor` and the others |
| [Troubleshooting](troubleshooting.md) | By symptom |
| [Privacy and security](privacy.md) | What is read, written and sent |

| Your agent | |
| --- | --- |
| [Claude Code](claude-code.md) · [Claude Desktop](claude-desktop.md) | [Codex](codex.md) · [Cursor](cursor.md) · [Gemini CLI](gemini-cli.md) |
| [VS Code (GitHub Copilot)](vscode.md) · [Windsurf](windsurf.md) | [Cline](cline.md) · [OpenCode](opencode.md) |
| [Any other MCP client, Roo Code included](mcp.md) | |

| The project | |
| --- | --- |
| [Development](development.md) | Run the code and its tests |
| [Plugins](plugin-development.md) | How the plugins are generated, tried and submitted |
| [Publishing](publishing.md) | npm and releases |
| [Claude's directory](claude-directory.md) | The Community edition and how to submit it |
| [Other directories](directories.md) | OpenAI, Gemini CLI, Cursor, GitHub Copilot, MCP Registry, Cline |

## Compatibility

| Agent | Installed as | Skills | One project only | How it was checked |
| --- | --- | --- | --- | --- |
| Claude Code | Plugin | Yes | Yes | Real program, on Linux, Windows and macOS |
| Codex | Plugin | Yes | No | Real program, on Linux, Windows and macOS |
| Gemini CLI | MCP + skills, or extension | Yes | Yes | Real program, on Linux, Windows and macOS |
| OpenCode | MCP + skills | Yes | Yes | Real program, on Linux, Windows and macOS |
| Claude Desktop | MCP, or `.mcpb` bundle | No | No | Bundle passes Anthropic's validator and its server starts; not opened in the app |
| Cursor | MCP + skills | Yes | Yes | Files only |
| VS Code (GitHub Copilot) | MCP + skills | Yes | Yes | Files only |
| Windsurf (Devin Desktop) | MCP + skills | Yes | Yes | Files only |
| Cline | MCP + skills | Yes | No | Files only |
| Roo Code | MCP + skills | Yes | Only so | Files only |

**Real program**: in every change, the package is installed from its tarball, connected with `makevid install`, and the agent itself starts the server. No video is made there, because that needs an account with a model. **Files only**: the files are written where the agent's documentation says, and tests cover what is written, but nobody has opened that agent with them yet. If you do, an [issue](https://github.com/bnacci/makevid/issues) saying how it went helps.

In every agent, the model must be able to see images.
