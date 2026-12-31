# Cursor

```sh
makevid install cursor
```

| | For you | One project (`--project`) |
| --- | --- | --- |
| Server | `~/.cursor/mcp.json` | `.cursor/mcp.json` |
| Skills | `~/.cursor/skills/makevid-*` | `.cursor/skills/makevid-*` |

By hand, in `mcp.json`:

```json
{ "mcpServers": { "makevid": { "command": "makevid", "args": ["mcp"] } } }
```

Restart Cursor and check, in its MCP settings, that makevid is on. `makevid update` refreshes it and `makevid uninstall cursor` removes it.

Not opened in Cursor yet: only the files are tested.
