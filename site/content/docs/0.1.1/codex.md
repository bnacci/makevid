# Codex

```sh
makevid install codex
```

The same, by hand:

```sh
codex plugin marketplace add bnacci/makevid
codex plugin add makevid@bnacci
```

Open a new session. The plugin has the MCP server and the 13 [skills](skills.md): ask in your own words, or mention one with `$`.

| To | Do |
| --- | --- |
| Update | `makevid update`, or `codex plugin marketplace upgrade bnacci` and `codex plugin add makevid@bnacci` |
| Remove | `makevid uninstall codex`, or `codex plugin remove makevid@bnacci` |
| Only the server | `makevid install codex --mcp`, or `codex mcp add makevid -- makevid mcp` |

Codex waits 10 seconds for a server to start and 60 for a tool to answer. makevid's tools answer within that: a render goes on by itself and is asked about again. If makevid is not installed on the computer, the plugin gets it from npm on the first start, which can take longer than 10 seconds: open another session, or install it first with `npm install -g @triooo/makevid`.

Codex has no command to connect a server to one project only, so `--project` does not apply.
