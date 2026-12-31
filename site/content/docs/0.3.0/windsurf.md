# Windsurf (Devin Desktop)

Windsurf is now called Devin Desktop, and its files moved.

```sh
makevid install windsurf
```

| | For you | One project (`--project`) |
| --- | --- | --- |
| Server | `~/.config/devin/mcp_config.json`; on Windows, `%APPDATA%\devin\mcp_config.json` | `.devin/mcp_config.json` |
| Skills | `~/.config/devin/skills/makevid-*` | `.devin/skills/makevid-*` |

By hand:

```json
{ "mcpServers": { "makevid": { "command": "makevid", "args": ["mcp"] } } }
```

A version still called Windsurf may read `~/.codeium/windsurf/mcp_config.json`, which makevid does not change: add the same block there.

Restart it. `makevid update` refreshes it and `makevid uninstall windsurf` removes it. Not opened in the app yet: only the files are tested.
