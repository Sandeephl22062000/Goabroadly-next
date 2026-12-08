# Notes for Claude Code

- Next.js 15 App Router, React 19, plain JavaScript (`.jsx`), path alias `@/` = project root.
- Page text lives in `data/*/*.json`; pages read it at build time through `lib/data.js` (server only).
- Client components: Header, Checklist, FilterBar, DestCard, Forms, Live (OpenNow, ReadBar), LandmarkCanvas, SiteEffects, HeroScene (ServiceGlobe, VisaDesk),
  WorldHero, CountryDioramas.
  `SiteEffects` adds scroll reveals (`.rv`), hero tilt (`.p3-in`), card tilt (`[data-tilt]`), step progress (`.steps`, `.jr`),
  "on this page" chips (`.toc`) and counters (`[data-count]`) after each navigation.
- Light theme: `data-ga-theme="light"` on <html>, saved in localStorage key `ga-theme` (shared with the home page).
- The home page is still `public/landing.html` (rewritten to `/`). Porting it to React is the main open task:
  it uses Three.js and GSAP from CDNs. Three.js is already an npm dependency (the /services globe and /visa-types desk heroes in
  `components/three/`, loaded on demand); install GSAP from npm when porting. `scripts/land-mask.mjs` rebuilds the globe's land dots.
- /services and /visa-types are each one long page: service panels (`components/Journey.jsx`) and visa passports
  (`components/VisaJourney.jsx`), styles in `app/journey.css`;
  links go to `/services#slug` and `/visa-types#slug`, and the old per-item URLs redirect there (next.config.mjs).
- /countries is one page too: the landing page's spinning-world hero (`components/WorldHero.jsx` + `three/worldScene.js`), then
  compact cards (`components/CountryAtlas.jsx`) whose landmark windows are live 3D dioramas (`CountryDioramas.jsx` +
  `three/dioramaScene.js`), styles in `app/countries/countries.css`. Both 3D parts share the low-poly landmarks in
  `three/landmarks3d.js` (one builder per country slug). The full guides stay on `/countries/[slug]`; cards also answer `/countries#slug`.
- /blog: a WebGL travel-journal hero (`components/BlogBook.jsx` + `three/blogBookScene.js`, pages drawn from the post data), a
  reading path by journey stage, and the guides grid with topic filters; styles in `app/blog/blog.css`. Each post is
  `data/blog/<slug>.json` (title, short, cat, stage, date, excerpt, intro, sections, takeaways, related); register a new one in
  `POSTS` + `POST_META` (lib/site.js). Reading time is computed in `getPost`. The posts are general guidance written to fill
  the blog: have a counsellor review them before launch.
- Keep: no invented numbers or testimonials, reduced-motion support, keyboard focus, AA contrast in both themes.
- Open tasks: port the home page; connect the forms (`send()` in components/Forms.jsx); optionally convert to TypeScript;
  add a sitemap, robots and Open Graph images.
