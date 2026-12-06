# Notes for Claude Code

- Next.js 15 App Router, React 19, plain JavaScript (`.jsx`), path alias `@/` = project root.
- Page text lives in `data/*/*.json`; pages read it at build time through `lib/data.js` (server only).
- Client components: Header, Checklist, FilterBar, DestCard, Forms, Live (OpenNow, ReadBar), LandmarkCanvas, SiteEffects.
  `SiteEffects` adds scroll reveals (`.rv`), hero tilt (`.p3-in`), card tilt (`[data-tilt]`), step progress (`.steps`),
  "on this page" chips (`.toc`) and counters (`[data-count]`) after each navigation.
- Light theme: `data-ga-theme="light"` on <html>, saved in localStorage key `ga-theme` (shared with the home page).
- The home page is still `public/landing.html` (rewritten to `/`). Porting it to React is the main open task:
  it uses Three.js and GSAP from CDNs; install them from npm when porting.
- Keep: no invented numbers or testimonials, reduced-motion support, keyboard focus, AA contrast in both themes.
- Open tasks: port the home page; connect the forms (`send()` in components/Forms.jsx); optionally convert to TypeScript;
  add a sitemap, robots and Open Graph images.
