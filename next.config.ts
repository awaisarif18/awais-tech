import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  // better-sqlite3 picks its native binary at runtime, so tracing can miss the server's one.
  outputFileTracingIncludes: {
    "/*": ["./node_modules/better-sqlite3/prebuilds/linux-*.node"],
  },
  images: {
    // Setting localPatterns blocks every other local path, so list them all.
    localPatterns: [
      { pathname: "/images/**", search: "" },
      { pathname: "/media/**", search: "" },
    ],
  },
};

export default nextConfig;
