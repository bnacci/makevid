# VS Code with GitHub Copilot

```sh
makevid install vscode
```

| | For you | One project (`--project`) |
| --- | --- | --- |
| Server | `~/.copilot/mcp-config.json` | `.mcp.json` |
| Skills | `~/.copilot/skills/makevid-*` | `.github/skills/makevid-*` |

By hand:

```json
{ "mcpServers": { "makevid": { "type": "stdio", "command": "makevid", "args": ["mcp"], "tools": ["*"] } } }
```

Open a new chat in agent mode. These are the files that Copilot CLI and VS Code's current agent share; older versions of VS Code only read `.vscode/mcp.json`, with `servers` in the place of `mcpServers`. There, use the command **MCP: Add Server**, with `makevid mcp`.

`makevid update` refreshes it and `makevid uninstall vscode` removes it. Not opened in VS Code yet: only the files are tested.
