import {withNamedRoutes} from "@triooo/named-routes/next";
import type {NextConfig} from "next";
import createNextIntlPlugin from "next-intl/plugin";
import {basePath} from "./lib/site.ts";

const config: NextConfig = {
  basePath,
  poweredByHeader: false,
  experimental: {optimizePackageImports: ["nucleo-flags"]},
  // The folder above has a lockfile of its own, of makevid.
  turbopack: {root: import.meta.dirname},
};

export default withNamedRoutes(createNextIntlPlugin("./i18n/request.ts")(config));
