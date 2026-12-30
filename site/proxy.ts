import createMiddleware from "next-intl/middleware";
import {routing} from "./i18n/routing";

/** Sends an address without a language to the same one in the language of the visitor. */
export default createMiddleware(routing);

// Files have a dot in the name. The first address is the base path itself.
export const config = {matcher: ["/", "/((?!_next|_vercel|.*\\..*).*)"]};
