// The path the admin is served under when it shares a domain with the site (e.g. "/admin"); empty when it has its own.
// Set NEXT_PUBLIC_ADMIN_BASE_PATH at build time. Next.js adds it to <Link>, redirect() and its own files by itself;
// withBase() is for the rest: plain <img> and fetch() paths, and the Auth.js routes and redirects.
export const BASE_PATH = (process.env.NEXT_PUBLIC_ADMIN_BASE_PATH ?? "").replace(/\/$/, "");

/** An app path ("/login") as the browser must ask for it. */
export const withBase = (path: string): string => `${BASE_PATH}${path}`;
