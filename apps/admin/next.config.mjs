/** @type {import('next').NextConfig} */
const nextConfig = {
  // NEXT_DIST_DIR lets a production build run next to a dev server (which keeps using .next)
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // the workspace packages ship TypeScript source
  transpilePackages: ["@ga/shared", "@ga/db"],
  experimental: {
    // blog posts with long rich-text sections are sent to server actions as JSON
    serverActions: { bodySizeLimit: "2mb" },
  },
};
export default nextConfig;
