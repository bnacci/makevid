# Cline

```sh
makevid install cline
```

It adds the server to `~/.cline/data/settings/cline_mcp_settings.json` (or to `CLINE_MCP_SETTINGS_PATH`), and the skills to `~/.cline/skills/makevid-*`. This is the file of Cline's command line.

**In the VS Code extension**, if makevid does not appear: MCP Servers → Configure MCP Servers, and add to the file that opens

```json
{ "mcpServers": { "makevid": { "command": "makevid", "args": ["mcp"], "disabled": false } } }
```

Cline has no MCP configuration per project. `makevid update` refreshes it and `makevid uninstall cline` removes it. Not opened in Cline yet: only the files are tested.
