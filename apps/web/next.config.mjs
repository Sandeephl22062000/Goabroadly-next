// Security headers for every response. Scripts are not restricted by the CSP: the hand-built home page
// (templates/landing.html) loads GSAP and Three.js from public CDNs and uses inline scripts.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // only this site may frame its pages (the home page is shown in a same-origin frame)
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // route changes animate with the browser's view transitions (React <ViewTransition> in app/layout.tsx, CSS in globals.css)
  experimental: { viewTransition: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // NEXT_DIST_DIR lets a production build run next to a dev server (which keeps using .next)
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // the workspace packages ship TypeScript source
  transpilePackages: ["@ga/shared", "@ga/db"],
  // every service now lives on /services and every visa on /visa-types; old links keep working
  async redirects() {
    return [
      { source: "/services/:slug", destination: "/services#:slug", permanent: true },
      { source: "/visa-types/:slug", destination: "/visa-types#:slug", permanent: true },
      // a short duplicate of the terms that nothing linked to; the full terms are on /terms-and-conditions
      { source: "/terms", destination: "/terms-and-conditions", permanent: true },
    ];
  },
};
export default nextConfig;
