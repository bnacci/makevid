import {withNamedRoutes} from "@triooo/named-routes/next";
import type {NextConfig} from "next";
import createNextIntlPlugin from "next-intl/plugin";
import {basePath} from "./lib/site.ts";

const config: NextConfig = {
  basePath,
  poweredByHeader: false,
  // The folder above has a lockfile of its own, of makevid.
  turbopack: {root: import.meta.dirname},
  // Without the site of triooo in front, the root has nothing.
  redirects: async () => [{source: "/", destination: basePath, basePath: false, permanent: false}],
};

export default withNamedRoutes(createNextIntlPlugin("./i18n/request.ts")(config));
