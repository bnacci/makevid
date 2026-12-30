import {defineConfig} from "@triooo/named-routes/config";
import {routing} from "./i18n/routing.ts";
import {basePath, origin} from "./lib/site.ts";

/** Names for the addresses of app/, checked by TypeScript. `pnpm routes` writes them too. */
export default defineConfig({
  output: "lib/routes.generated.ts",
  defaults: {basePath, origin},
  includeApi: true,
  i18n: routing,
});
