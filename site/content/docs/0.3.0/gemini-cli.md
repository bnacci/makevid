# Gemini CLI

```sh
makevid install gemini
```

| | For you | One project (`--project`) |
| --- | --- | --- |
| Server | `~/.gemini/settings.json` | `.gemini/settings.json` |
| Skills | `~/.gemini/skills/makevid-*` | `.gemini/skills/makevid-*` |

Gemini CLI does not start servers in a folder you have not trusted. If `gemini mcp list` says "Disabled", open `gemini` there and trust it.

**As an extension.** Each [release](https://github.com/bnacci/makevid/releases) has one with the server and the skills:

```sh
gemini extensions install https://github.com/bnacci/makevid
gemini extensions update makevid
gemini extensions uninstall makevid
```

It works from the first published release on. Use the extension or `makevid install gemini`, not both: `settings.json` wins, and the skills appear twice.
