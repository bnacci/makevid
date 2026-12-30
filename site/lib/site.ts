const trimmed = (address: string) => address.replace(/\/+$/, "");
/**
 * Where the site is served: https://www.triooo.com.br/makevid. The domain sends /makevid and
 * what is under it here with the path as it is. An empty base path serves it from the root.
 */
export const basePath = trimmed(process.env.NEXT_PUBLIC_BASE_PATH ?? "/makevid");
export const origin = trimmed(process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://www.triooo.com.br");
/** The site of who makes makevid. */
export const triooo = "https://www.triooo.com.br";
export const repository = "https://github.com/bnacci/makevid";
export const npm = "https://www.npmjs.com/package/@triooo/makevid";
export const install = "npm install -g @triooo/makevid && makevid install";

/** A file of public/. Next.js adds the base path to links, but not to these. */
export const file = (path: string) => `${basePath}${path}`;
