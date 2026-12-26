const dev = process.env.NODE_ENV !== "production";

// The admin only ever loads its own files. Next.js needs inline scripts and styles (and eval for hot reload in development).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Google reviewers' profile photos (Google reviews screen)
  "img-src 'self' data: blob: https://*.googleusercontent.com https://*.ggpht.com",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

// Prisma's generated client (its query engine and schema copy), which the bundled code loads from disk at run time:
// file tracing can't see it, so serverless hosting (Vercel) is told to ship it with every function
const PRISMA_CLIENT = "../../node_modules/.pnpm/@prisma+client@*/node_modules/.prisma/client/**/*";

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // served under a path (e.g. "/admin") when it shares a domain with the site; see lib/base-path.ts
  basePath: process.env.NEXT_PUBLIC_ADMIN_BASE_PATH || undefined,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // the old combined inbox is now two modules: Enquiries (contact form) and Consultation bookings
  async redirects() {
    return [
      { source: "/inbox", has: [{ type: "query", key: "type", value: "CONSULTATION" }], destination: "/bookings", permanent: false },
      { source: "/inbox", destination: "/enquiries", permanent: false },
      // a booking's id opened under /enquiries is sent on to /bookings by the page itself
      { source: "/inbox/:id", destination: "/enquiries/:id", permanent: false },
      // the home page's chat bot became a plain WhatsApp button
      { source: "/chat-bot", destination: "/whatsapp", permanent: false },
    ];
  },
  // the report libraries (Excel and PDF) are large CommonJS packages: load them from node_modules instead of bundling them
  serverExternalPackages: ["pdfmake", "exceljs"],
  // the PDF reports' fonts and logo (lib/reports/assets.ts) are read from disk at run time: serverless hosting
  // (Vercel) must ship them with the functions
  outputFileTracingIncludes: { "/**/*": ["./assets/**/*", PRISMA_CLIENT] },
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
