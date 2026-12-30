# Claude Desktop

**With the bundle.** Download `makevid-<version>.mcpb` from the [releases](https://github.com/bnacci/makevid/releases) and open it, or drag it to Settings → Extensions. To update, open the new one. To remove, use the same screen.

**With the command**, if makevid is installed:

```sh
makevid install claude-desktop
```

It adds the server to `claude_desktop_config.json`, keeping the others:

| System | File |
| --- | --- |
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |
| Linux | `~/.config/Claude/claude_desktop_config.json` |

Quit Claude completely (on Windows, also from the tray) and open it again.

By hand: Settings → Developer → Edit Config, and paste what `makevid config` prints.

Use one of the two ways, not both. The skills do not come along; say "use makevid" in the request, and the server's own guide does the rest. The bundle was validated with Anthropic's tool, but it has not been opened in the app yet.
