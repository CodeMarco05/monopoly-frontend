import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Set by the Dockerfile: a server with only the files it needs.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Pages load their data in the browser after login, so the login guard
    // leaves nothing to validate. A page can still opt in with `instant`.
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
