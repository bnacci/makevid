# The website of makevid

The landing page, the documentation and the changelog of every version, at `www.triooo.com.br/makevid`. Next.js, in English and Portuguese, with every page generated in the build.

```sh
cd site
pnpm install
pnpm dev      # http://localhost:3000/makevid
```

| Command | What it does |
| --- | --- |
| `pnpm sync` | Brings the documentation to `content/` |
| `pnpm check` | Whether `content/` is up to date, and the types |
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
| The texts of the site, in both languages | `site/lib/words.ts` |

Then run `pnpm sync` here and commit both. The documentation is only in English, and the rest of the site is in both languages.

The version in `package.json` is copied from the files as they are. Earlier versions are copied from their git tags and do not change; `git fetch --tags` gets the tags. When `package.json` goes to a new version, the next `pnpm sync` keeps the previous one as an earlier version by itself, and after `v0.2.0` is tagged it writes its date.

## The example of the landing page

`node site/scripts/demo.mjs`, from the folder above, renders `examples/locdev` in both languages and takes from it the video, the frames, the layers and the sound wave. Run it when the drawing of videos changes.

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
