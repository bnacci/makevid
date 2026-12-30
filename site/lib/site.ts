/** Where the site lives, inside www.triooo.com.br. */
export const basePath = "/makevid";
export const origin = "https://www.triooo.com.br";
export const repository = "https://github.com/bnacci/makevid";
export const npm = "https://www.npmjs.com/package/@triooo/makevid";
export const install = "npm install -g @triooo/makevid && makevid install";

/** A file of public/. Next.js adds the base path to links, but not to these. */
export const file = (path: string) => `${basePath}${path}`;
