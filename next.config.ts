import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Pin the project root: a package-lock.json in a parent folder (e.g. the home
// directory) otherwise makes Next.js treat that folder as the workspace root.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  turbopack: { root },
  outputFileTracingRoot: root,
};

export default withNextIntl(nextConfig);
