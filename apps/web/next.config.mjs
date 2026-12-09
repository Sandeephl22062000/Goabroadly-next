/** @type {import('next').NextConfig} */
const nextConfig = {
  // NEXT_DIST_DIR lets a production build run next to a dev server (which keeps using .next)
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // the workspace packages ship TypeScript source
  transpilePackages: ["@ga/shared", "@ga/db"],
  // every service now lives on /services and every visa on /visa-types; old links keep working
  async redirects() {
    return [
      { source: "/services/:slug", destination: "/services#:slug", permanent: true },
      { source: "/visa-types/:slug", destination: "/visa-types#:slug", permanent: true },
    ];
  },
};
export default nextConfig;
