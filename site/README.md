# The website of makevid

The landing page, the documentation and the changelog of every version, at `www.triooo.com.br/makevid`. Next.js, in English, Portuguese, Spanish and Japanese, with every page generated in the build.

```sh
cd site
pnpm install
pnpm dev      # http://localhost:3000/makevid
```

| Command | What it does |
| --- | --- |
| `pnpm sync` | Brings the documentation to `content/`, and lists what is left to translate |
| `pnpm check` | Whether `content/` is up to date, the translations and the types |
| `pnpm routes` | The names of the addresses, in `lib/routes.generated.ts`. `dev`, `build` and `check` do it too |
| `pnpm build` | The production build. A link to a page that does not exist stops it |

The format is the one of the repository: `pnpm format` in the folder above.

## Documentation

Do not edit `content/`: it is written by `pnpm sync`.

| To change | Edit |
| --- | --- |
| A page | `docs/<page>.md` |
| The pages in the sidebar and their order | The tables of `docs/README.md`. Every page must be in one |
| "Making videos" | `README.md`, from "Your first video" to "Where things are" and "video.json" |
| "video.json reference" | The descriptions in `src/spec.js`, then `pnpm sync` in the folder above |
| The changelog | `CHANGELOG.md` |
| A translation of any of these | `site/translations/<language>.json` |
| The other texts of the site | `site/messages/<language>.json` |

Then run `pnpm sync` here and commit everything.

## Languages

The documentation is written in English. `translations/` has, for each language, the English text of every paragraph, title, item and cell with its translation. When the English changes, `pnpm sync` takes the old pair out of these files and lists the new text. Until somebody translates it, that part is shown in English, so nobody has to know four languages to change a page.

To translate, copy the English text from the list to the file of the language, as it is, and write the translation beside it. Code between backticks and the addresses of links stay the same, and `pnpm check` fails if they do not. The links to a section keep working, because its address is always the one of the English title. `same.json` lists what is equal in every language, like the names of programs.

In Japanese, `\u200b` separates the pieces of a sentence that the site animates one by one. After a bold text that ends in punctuation there must be a space, or Markdown does not see where it ends.

For another language: `i18n/routing.ts`, a file in `messages/` and one in `translations/`, their two lists in `lib/docs.ts` and `components/controls.tsx`, and its texts in `scripts/demo.mjs`. TypeScript points to what is missing.

## How it is made

| | |
| --- | --- |
| [next-intl](https://next-intl.dev) | The texts and the language in the address. `proxy.ts` sends an address without one to the language of the visitor |
| [@triooo/named-routes](https://www.npmjs.com/package/@triooo/named-routes) | The addresses: `route("docs.$path", …)` instead of a text, so that a wrong one stops the types |
| [next-themes](https://github.com/pacocoursey/next-themes) | Light and dark |

The version in `package.json` is copied from the files as they are. Earlier versions are copied from their git tags and do not change; `git fetch --tags` gets the tags. When `package.json` goes to a new version, the next `pnpm sync` keeps the previous one as an earlier version by itself, and after `v0.2.0` is tagged it writes its date.

## The example of the landing page

`node site/scripts/demo.mjs`, from the folder above, renders `examples/locdev` in every language, in about six minutes (`demo.mjs ja` does only one), and takes from it the video, the frames, the layers and the sound wave. Run it when the drawing of videos changes.

## Putting it online

On Vercel, import the repository and set **Root Directory** to `site`. There are no environment variables. The project answers at `/makevid`.

`www.triooo.com.br` is another Next.js project, which has to send that path here. In its `next.config`, with the address of this project:

```ts
rewrites: async () => ({
  beforeFiles: [
    {source: "/makevid", destination: "https://<project>.vercel.app/makevid"},
    {source: "/makevid/:path+", destination: "https://<project>.vercel.app/makevid/:path+"},
  ],
}),
```

If that project has a `proxy.ts` (or `middleware.ts`) that chooses a language, `makevid` must be left out of its `matcher`, because it runs before the rewrites.
