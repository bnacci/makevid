# OpenCode

```sh
makevid install opencode
```

| | For you | One project (`--project`) |
| --- | --- | --- |
| Server | `~/.config/opencode/opencode.jsonc` or `opencode.json`, whichever you have | `opencode.jsonc` or `opencode.json` |
| Skills | `~/.config/opencode/skills/makevid-*` | `.opencode/skills/makevid-*` |

By hand, in version 1:

```json
{ "mcp": { "makevid": { "type": "local", "command": ["makevid", "mcp"] } } }
```

Version 2 has one level more, `mcp.servers.makevid`. makevid asks which version you have. Version 1 was tested with the real program; of version 2, only the file.

To check, `opencode mcp list`. `makevid update` refreshes it and `makevid uninstall opencode` removes it.
