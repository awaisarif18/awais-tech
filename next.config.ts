import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  // better-sqlite3 picks its native binary at runtime, so tracing can miss the server's one.
  outputFileTracingIncludes: {
    "/*": ["./node_modules/better-sqlite3/prebuilds/linux-*.node"],
  },
  experimental: {
    // The server's release folder is read-only, so refreshed pages are kept in memory only.
    isrFlushToDisk: false,
    // Pages load close to only their own styles. By default, the homepage also got those of the service pages.
    cssChunking: "graph",
  },
  // Keeps resized images on disk, which isrFlushToDisk would otherwise turn off too.
  cacheHandler: path.resolve("cache-handler.mjs"),
  // Mint Trades was called TradeSync Pro. Old links and shared previews keep working.
  redirects: async () => [
    { source: "/projects/tradesync-pro", destination: "/projects/mint-trades", permanent: true },
    { source: "/images/tradesync-pro-cover.webp", destination: "/images/mint-trades-cover.webp", permanent: true },
  ],
  images: {
    customCacheHandler: true,
    // Setting localPatterns blocks every other local path, so list them all.
    localPatterns: [
      { pathname: "/images/**", search: "" },
      { pathname: "/media/**", search: "" },
    ],
  },
};

export default nextConfig;
