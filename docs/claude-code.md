# Claude Code

```sh
makevid install claude
```

It is the same as doing this inside Claude Code:

```text
/plugin marketplace add bnacci/makevid
/plugin install makevid@bnacci
```

Since Claude Code 2.1.275, one line is enough: `/plugin install makevid --marketplace bnacci/makevid`.

Then open a new session, or run `/reload-plugins`. The plugin has the MCP server and the 13 [skills](skills.md): ask in your own words, or call one, such as `/makevid:create-reel`.

| To | Do |
| --- | --- |
| Install for one project, shared with your team | `makevid install claude --project` |
| Have the server without the plugin | `makevid install claude --mcp` |
| Update | `makevid update`, or `/plugin marketplace update bnacci` and `/plugin update makevid@bnacci` |
| Remove | `makevid uninstall claude`, or `/plugin uninstall makevid@bnacci` |

If the server was registered by hand (`claude mcp add makevid …`), `makevid install claude` replaces it with the plugin, so that the tools do not appear twice.

**Installed only from the marketplace**, the plugin finds the makevid of this computer or, if there is none, gets this same version from npm on the first start, into `~/makevid/.tools/server`. That takes some seconds; if Claude Code says that the server did not start in time, open another session.

To try changes in the code: `claude --plugin-dir ./plugins/makevid`.
