# Notes for Claude Code

- Monorepo (pnpm + Turborepo): `apps/web` is the public site (the notes below about pages and components are inside
  it), `apps/admin` the admin panel, `packages/db` the Prisma schema, migrations, seed, storage and rate limiting,
  `packages/shared` Zod schemas, the rich-text format, icons and helpers. README.md has setup and commands;
  DECISIONS.md explains the choices. PostgreSQL 16 runs as a local Windows service; local credentials are in
  `.secrets/` (git-ignored).
- Admin (`apps/admin`): each screen is `app/(panel)/<name>/` with its page, client form and `actions.ts`. Every
  mutation must go through `mutate()` (lib/actions.ts: auth + role, Zod, transaction + AuditLog, site revalidation);
  pages call `requireUser()`, route handlers `assertUser()`/`currentUser()`. Form defaults go in `lib/defaults.ts`
  (never export values from a `"use client"` file to server code). The admin wears the website's theme: colour tokens
  in `app/globals.css` (dark by default, `data-ga-theme="light"` and the `ga-theme` key as on the site, toggle in
  `components/admin/theme.tsx`); use the tokens (`bg-card`, `text-brand-ink`, `bg-ok-bg`…), not raw Tailwind colours.
- Checks: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`; `pnpm test:e2e` against running apps. While
  `pnpm dev` runs on Windows, build with `NEXT_DIST_DIR=.next-build` (the dev server locks `.next`).
- Next.js 15 App Router, React 19. The original components are plain JavaScript (`.jsx`, typed with JSDoc where the
  TypeScript pages use them); new code is strict TypeScript. Path alias `@/` = the app's root.
- Services, countries, study guides, blog posts and FAQs come from PostgreSQL through the typed data layer
  `lib/data/*.ts` (cached under tags, refreshed by the admin via `/api/revalidate`); components never import Prisma.
  Visa types and legal pages are still JSON in `data/` (read by `lib/content-json.js`). Each legal page has its own
  static route (`app/<slug>/page.jsx` + `components/LegalPage.jsx`); don't bring back a `[legal]` catch-all (see DECISIONS.md).
- Client components: Header, Checklist, FilterBar, DestCard, Forms, Live (OpenNow, ReadBar), LandmarkCanvas, SiteEffects, HeroScene (ServiceGlobe), JourneyPassport,
  WorldHero, CountryDioramas.
  `SiteEffects` adds scroll reveals (`.rv`), hero tilt (`.p3-in`), card tilt (`[data-tilt]`), step progress (`.steps`, `.jr`),
  "on this page" chips (`.toc`) and counters (`[data-count]`) after each navigation.
- Loader: `components/Loader.tsx` + `app/loader.css`, a globe and paper plane in pure CSS 3D (no script needed). Full
  screen on the home page until its frame loads (`HomeFrame`); between pages as an overlay (`RouteLoader`: a link click
  puts "ga-nav" on <html>, CSS shows it after .3 s, and it stays until the new page's 3D hero is ready); and on every
  other page opened directly, from the first paint until the page and its 3D hero are ready (`lib/boot.ts` "ga-boot").
  3D stages (`SceneShell`) show their poster only where no scene runs (no WebGL 2) or it fails, never while loading.
  Don't add an `app/loading.tsx`: it makes missing blog posts and
  countries answer 200 instead of 404.
- Light theme: `data-ga-theme="light"` on <html>, saved in localStorage key `ga-theme` (shared with the home page).
- Home hero: "The Student Visa File" in `templates/landing.html` (the script after the main one, built in stages: the final
  pose and its 7 s GSAP timeline (5 s on phones, skipped with reduced motion) are done, and so are the mouse tilt, hover lifts and
  scroll (the cap lifts off, the passport closes, the guide plane leaves from it via `window.gaPlaneFrom`). After the timeline the file can be explored: hotspot
  buttons (`.vf-spot`, keyboard-usable) and clicks bring a document or the boarding pass up close with a card linking
  to its service (`CARDS`), stamp the visa again (an ink ring ripples out) or toss the cap (graduation confetti); dragging turns the file, and dragging a
  document pulls it out of the stack (it springs back, or comes up close if pulled far). A warm lamp follows the mouse,
  Android phones tilt the file by tilting the phone, "Play it again" (`#vfReplay`) replays the timeline, and after 5 s
  with nothing done the objects take turns to hop and show their hotspot label (`nudge()`). The guide plane belongs to
  the hero: the loader's plane dives into the closed passport, comes back out of the boarding pass at the end of the
  timeline and waits beside it (the route's first stop, "home"), then leads on down the page as it scrolls. Phones get two documents and a 5 s
  timeline; where the scene sits below the text it starts when 40% visible. Reduced motion and no WebGL show
  `public/hero/visa-file-{dark,light}[-m].webp`, renders of the final pose: re-render them after changing the scene). It reuses the
  passport's parts through `passportKit()` (leather, gold foil, paper, studio light, booklet, wooden stamp; exposed to that
  script as `window.gaKit`): an open passport at a fictional student visa page, four documents behind it, an ink mark, a
  graduation cap and a boarding pass (AMD to LHR). The destinations section `#flip` is the pinned spinning cover in CSS 3D
  (UK, Canada, Australia, USA, Germany, scroll-driven); the journey passport that turns its pages is the /visa-types hero.
  The frame posts `{ga:"scrolled", on}` and HomeFrame passes it on as `ga:frame-scroll`, so the site's Header turns
  solid; the guide plane fades out where it has no spot clear of a heading.
- The home page is still the hand-built `templates/landing.html`, served at /landing.html by `app/landing.html/route.ts`
  (which fills in the FAQ list from the database) and shown full screen by `components/HomeFrame.jsx`. Porting it to React is the main open task:
  it uses Three.js and GSAP from CDNs. Three.js is already an npm dependency (the /services globe and /visa-types passport heroes in
  `components/three/`, loaded on demand); install GSAP from npm when porting. `scripts/land-mask.mjs` rebuilds the globe's land dots.
- /services and /visa-types are each one long page: service panels (`components/Journey.jsx`) and visa passports
  (`components/VisaJourney.jsx`), styles in `app/journey.css`;
  links go to `/services#slug` and `/visa-types#slug`, and the old per-item URLs redirect there (next.config.mjs).
- /visa-types hero: the visa passport (`components/JourneyPassport.jsx` + `three/journeyPassportScene.js`; the passport
  concept moved there from the home page): one spread per visa on the page, printed from its own content
  (`lib/passport.js` from data/visas: category, name, summary, icon emblem, who qualifies, documents we prepare; ink from
  the visa's tint). It opens, stamps each visa's page with its mark (never "approved") and turns on by itself; drag, tap,
  arrow keys and Enter, previous / next and a button per category also turn it, and "Read about it" links down to the
  visa. The artwork is `three/passportArt.js` (no three.js), which also draws the flat pages shown where no scene runs.
- /countries is one page too: the landing page's spinning-world hero (`components/WorldHero.jsx` + `three/worldScene.js`), then
  compact cards (`components/CountryAtlas.jsx`) whose landmark windows are live 3D dioramas (`CountryDioramas.jsx` +
  `three/dioramaScene.js`), styles in `app/countries/countries.css`. Both 3D parts share the low-poly landmarks in
  `three/landmarks3d.js` (one builder per country slug). The full guides stay on `/countries/[slug]`; cards also answer `/countries#slug`.
- /blog: a WebGL travel-journal hero (`components/BlogBook.jsx` + `three/blogBookScene.js`, pages drawn from the post data), a
  reading path by journey stage, and the guides grid with topic filters; styles in `app/blog/blog.css`. Posts, their
  categories and reading-path stages are in the database (sections are rich-text documents, rendered by
  `components/RichText.tsx`). Reading time is computed in `lib/data/blog.ts`. The posts are general guidance written to fill
  the blog: have a counsellor review them before launch.
- /contact: a WebGL post-box hero (`components/ContactPost.jsx` + `three/contactPostScene.js`): letters fold into paper planes
  and fly into the box, a reply envelope comes back, and the contact tiles orbit (the hours tile is a live Ahmedabad clock, via
  `officeNow()` in lib/site.js, shared with `OpenNow`). Styles in `app/contact/contact.css`; tile clicks jump to `#call`,
  `#email`, `#office`, `#hours` (the cards) or `#form`.
- /free-assessment: a WebGL check-in desk hero (`components/CheckInDesk.jsx` + `three/checkInScene.js`): a split-flap
  departures board (the countries from the database), the consultation pass being stamped FREE, a desk calendar and an alarm
  clock. The scene listens to the booking form (#book: name, date, time) and updates the pass, calendar and clock live;
  clicks jump to `#book`, `#pick-date`, `#pick-time`. Styles in `app/free-assessment/assessment.css`. The CSS pass beside the
  form shows its stamp and torn stub through data attributes (`data-ok`, `data-done`), not classes, so React re-renders
  don't drop the reveal's `shown` class.
- Keep: no invented numbers or testimonials, reduced-motion support, keyboard focus, AA contrast in both themes.
- Forms post to `/api/contact` and `/api/consultation` (saved as `Inquiry` rows, shown in the admin's Enquiries and
  Consultation bookings modules, with Excel/PDF/CSV reports). Their choices come from the database
  (`lib/data/forms.ts` `getFormChoices`: published countries and services, time slots from the admin's Website forms
  screen), and the API accepts only those; don't hard-code form options again.
- Analytics: `components/Analytics.tsx` (in the site layout) posts each page view to `/api/track`, which stores a
  `PageView` (path, device, browser, OS, source on the first page, a visitor hash that changes daily; no cookies, no IP;
  bots and Do Not Track skipped; parsing in `@ga/shared/analytics`). The admin's `/analytics` screen reads it through
  `lib/analytics.ts` (India-time ranges). Its charts: `components/admin/charts.tsx` (client) and `chart-parts.tsx`
  (server-safe); colours are the `--viz-*` tokens in the admin's globals.css (validated for colour-blind contrast).
- The WhatsApp button (bottom right, no chat bot) is on every page: `components/WhatsAppButton.tsx` in the root layout
  (so it never moves between pages; above the loaders). It is set in the admin's WhatsApp button screen: settings in
  `@ga/shared/whatsapp`, read by `lib/data/whatsapp.ts`. The home page template keeps its own copy for /landing.html on
  its own (filled in by `withWhatsApp`), hidden inside the site's frame. Don't hard-code the number or message.
  Beside it (above it on phones) is the scroll button (`components/ScrollButton.tsx`, also in the root layout): down to
  the bottom in a page's top half, back to the top past the middle, with a ring showing how far the page has scrolled;
  on the home page it follows and scrolls the page inside the frame. The footer's last row keeps clear of both buttons.
- The phone number and email shown on the site are one setting (admin → Contact details, `@ga/shared/contact`), read by
  `lib/data/contact.ts` (cache tag "contact"): the Footer (via the root layout), the Contact page, the enquiry form's
  thank-you message, the home page footer (`withContact`) and the PDF reports' footer. Don't hard-code them again.
- Google reviews: the admin's Google reviews screen connects the business's Google account (OAuth, refresh token
  encrypted in the `googleConnection` setting) and syncs its reviews through the Business Profile API into the
  `GoogleReview` table (`apps/admin/lib/google/`: `api.ts` calls Google, `sync.ts` fetches then writes in one
  transaction; parsing in `@ga/shared/google-reviews`). The site's /student-reviews reads them through
  `lib/data/reviews.ts` (cache tag "reviews"), with Google's own rating and count (the `googleReviews` setting). Show
  reviews as Google has them; never add or edit reviews by hand. The wall shows the newest 20 (`WALL_MAX`); every rating
  and review count on the site (footer, heroes, stat blocks, the home page's hero, medal and footer via `withReviews`) is
  Google's figure for the whole profile, from `getReviewSummary()`, and is left out before the first sync. Never
  hard-code a rating or count again. `GOOGLE_API_BASE` points the admin at a stand-in
  server for testing.
- Online preview: Vercel + Neon (`docs/DEPLOY-VERCEL.md`, `apps/*/vercel.json`). The site's Vercel build runs
  `packages/db/scripts/vercel-setup.mjs` (migrations; seeds only an empty database). Files read from disk at run time
  must be listed in `outputFileTracingIncludes` (both next.config files; Prisma's generated client is listed there
  too); admin uploads answer 503 on Vercel. Pooled Neon URLs get `pgbouncer=true` (`databaseUrl()` in `@ga/db`).
- `scripts/parity.mjs` compares two running builds page by page (HTML, meta, screenshots in both themes).
- Open tasks: port the home page; optionally convert the remaining JSX components to TypeScript.
