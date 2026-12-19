# Decisions

Choices made while turning the static GoAbroadly site into a database-backed site with an admin panel, and why.
Newest at the bottom of each section.

## Scope

- **What is in the database:** services, countries, study guides, blog posts (with their categories and
  reading-path stages), FAQs (the home page list, plus the FAQs of each service, country and guide), the
  consultation and contact requests sent through the site's forms, admin users, the media library and the audit log.
- **What stays in code for now:** visa types (`apps/web/data/visas`), legal pages (`apps/web/data/legal`), the copy of
  the About, Student Reviews, Contact and Free Assessment pages, hero texts, the shared "Why GoAbroadly" cards, stats
  and call-to-action banner, the header and footer link lists, and contact details. Site settings, a navigation editor
  and a page builder are deferred; the schema and admin are built so they can be added the same way.
- **The home page** (`landing.html`) stays the hand-built page. Only its FAQ list comes from the database, and its
  booking form now saves to the database through `/api/consultation`. Its service-ring blurbs and blog teasers differ
  from the real services and posts and stay as they are.
- **No newsletter, testimonial, team or gallery models:** the site has none of that content, and nothing is invented.

## Platform

- **Next.js 15.5.29, React 19.3.1, Three.js 0.187.0** are pinned to the exact versions the static site was built with,
  so rendering can't drift. The admin uses the same Next.js version.
- **Prisma 6** (not 7): Prisma 7 needs Node 20.19 or newer and this machine runs Node 20.17.
  Prisma 6 warns that `package.json#prisma` (the seed command) moves to `prisma.config.ts` in Prisma 7; that is the
  upgrade step when Node is upgraded.
- **nodemailer 7** (not 6): versions before 7.0.7 have a published security advisory, and Auth.js expects 7.0.7+.
- **Vitest 3, ESLint 9, TypeScript 5.9** for the same reason: the newest majors need Node 22, or are not yet
  supported by Next.js 15's tooling.
- **PostgreSQL 16 runs natively** (Windows service `postgresql-x64-16`), not in Docker, as asked. The app connects with
  its own role `goabroadly`, which has CREATEDB so `prisma migrate dev` can create its shadow database. Local
  credentials are in `.secrets/postgres.txt` (git-ignored).
- **Uploads are stored on disk** in `UPLOAD_DIR` (default `<repo>/uploads`) with the relative path saved in the `Media`
  table, as asked. There is no cloud storage driver; all file access goes through one storage module so one can be
  added later.

## Data model

- **Lists inside a row are Json columns** (overview paragraphs, benefits, steps, universities, ...), each validated by a
  Zod schema in `packages/shared`. They are always edited and shown as a whole with their parent, so separate tables
  would add joins without adding anything. FAQs are a real table because they are also listed and edited on their own.
- **Services have two orders.** The header menu and footer list services in one order (`sortOrder`); `/services`
  groups them by journey stage in a slightly different order (`stageOrder` inside each stage), e.g. Scholarship
  Guidance comes before Education Loan Assistance on /services but after it in the menu. Both orders were kept.
- **Blog post dates are real dates** (a calendar day at 00:00 UTC), shown in the same "Nov 12, 2026" format. Three
  posts share "Oct 9, 2026"; posts with the same date are ordered by `createdAt` (newest first), and the seed sets
  `createdAt` so the original order is kept.
- **Blog section bodies are rich-text documents** in a fixed subset of the Tiptap JSON format: paragraphs, bullet and
  numbered lists, bold, italic and links. The site renders them with its own React renderer, so no stored HTML is ever
  injected into the page. The seed converts each section's paragraphs, list and closing paragraphs into one document;
  bullet lists keep the site's tick style.
- **The seed keeps its own copy of the content** (`packages/db/seed-data`): the JSON files moved there from
  `apps/web/data`, and the ordering, colours and icons from `lib/site.js` were copied into `seed-data/meta.ts`.
  The home FAQs were extracted from `landing.html` into `seed-data/home-faqs.json` by script, not retyped.

## Auth

- **JWT sessions, no Session/Account tables.** Auth.js's Credentials provider only supports JWT sessions. Every
  request re-checks the user's `tokenVersion` and `isActive` in the database, so a password reset, role change or
  deactivation signs that user out everywhere.

## Code

- **TypeScript:** all new code is strict TypeScript. The site's existing presentational components and 3D scenes stay
  JavaScript (`allowJs`), so their markup and animations are untouched. Linting them with the new rules found:
  - two `<a>` links in `WorldHero.jsx` that the linter wanted as `<Link>`. They are routed by their own click handler
    and their `href` changes at run time, so they keep `<a>` with a comment that explains why;
  - an unused variable in `three/contactPostScene.js`, renamed to `_lampAt` rather than removed because computing it
    calls `localToWorld`;
  - empty `catch {}` blocks around `localStorage`, which are deliberate and are allowed for those files.

## Public site (phase 2)

- **Same output, new source.** The data layer (`apps/web/lib/data/*`) returns the exact shapes the pages used before
  (e.g. benefits as `[title, text]` pairs), so the page components barely changed. `scripts/parity.mjs` compares the
  original build (commit `4c3767e`) with the new one page by page in both themes: rendered HTML, title and
  description, and full-page screenshots.
- **Caching.** Every read is cached under its collection's tag (`services`, `countries`, `guides`, `blog`, `faqs`).
  The admin calls `/api/revalidate` with the tags it touched, so a change shows on the next page view. Tags are per
  collection, not per item: there are a few dozen pages, so refreshing a whole collection is cheap and can't miss a
  page that lists the item (menus, cards, "keep reading"). Each cached read also expires after an hour, as a safety
  net if a revalidation call ever fails.
- **Legal pages have one static route each** (`app/privacy-policy/page.jsx`, ...), sharing `components/LegalPage.jsx`,
  instead of the `[legal]` catch-all with `dynamicParams = false`. Next.js 15.5 answers 404 for a `dynamicParams =
  false` page when it is regenerated after `revalidateTag`, which the parity check caught: every admin edit (which
  refreshes the menus on every page) would have taken the legal pages down. Static routes also send unknown
  top-level addresses to the ordinary static 404 page, exactly as before.
- **Unknown blog, country and guide addresses.** These routes must render new slugs on demand (so items added in the
  admin appear without a rebuild), so an unknown slug calls `notFound()` while rendering. Next.js 15.5 then sends a
  bare error document with status 404 and draws the 404 page in the browser. It looks the same, except that the
  saved light theme wasn't applied (the layout's head script isn't in that document); `components/ThemeSync.jsx`
  in the 404 page re-applies it.
  One visible difference remains on those 404s: the header highlights the section the address is in (e.g. Blog
  for /blog/no-such-post), because the page is now drawn at its real address; the original served its static 404
  page, rendered for /_not-found, so no section was highlighted.
- **Parity result** (both themes, after revalidating every cache tag): 96 of 106 page renders identical in HTML, meta
  and pixels. The rest are the intended differences: the forms' note line and honeypot on /contact and
  /free-assessment (one 13-pixel line), and the 404s above. The home page frame (`landing.html`) is byte-identical to
  the original apart from its `LIVE` line.
- **No `loading.tsx`.** Pages are prerendered and served from the cache, so there is nothing to wait for; a loading
  boundary would only add a flash on navigation and turn real 404s into "soft" 200s. `app/error.tsx` uses the site's
  own hero and banner if a page fails (e.g. the database is down).
- **Images.** The site's only in-page images are the two logo files, rendered with explicit sizes; they stay `<img>`
  because `next/image` would change the markup. Uploaded images are used for Open Graph tags only, for now.
- **Services have no SEO fields** (dropped in migration `drop_service_seo`): services are sections of /services, not
  pages of their own.

## Forms (phase 2)

- **Both forms now really send.** `/api/contact` and `/api/consultation` check the fields with the shared Zod schemas,
  save the request for the admin inbox, and email the team if SMTP is set up. The home page's booking form already
  posted to `/api/consultation` with `{ fullName, email, phone, preferredDate, preferredTime, notes }` (but only on
  goabroadly.in); that contract was kept and its domain check (`LIVE`) now always allows it. The /free-assessment
  form's fields keep their names (the 3D check-in desk listens to them) and are mapped to the same contract.
- **The only copy changes on the public site**, because the preview wording would no longer be true:
  - the note under each form's button said "Preview version: your details are not sent anywhere." It now says
    "We reply to every inquiry within 24 hours." (contact; from the page's own lead) or "A senior study abroad
    advisor will connect with you." (booking; from the page's own lead), then "Sending…", or what went wrong (in the
    home page's error colours). The note keeps its one line, so the layout doesn't move;
  - the contact form's success panel says "Inquiry sent" with the 24-hour promise, and its button "Send another
    inquiry"; the booking form's success panel uses the home page's existing "Consultation Booked!" wording.
- **Spam protection:** a hidden honeypot field (`company`; a filled-in post is answered 201 and dropped), a
  same-origin check, JSON-only bodies of at most 16 KB, and a rate limit of 5 posts per visitor per 10 minutes, kept
  in Postgres. Visitors are told apart by a salted hash of their IP, taken from `X-Forwarded-For`, so in
  production the app must run behind a reverse proxy that sets that header (and overwrites any value sent by the
  visitor). A captcha can be added in `lib/server/inquiries.ts` if spam gets through.
- **The eligibility checker on the home page** still stores nothing, as its own text promises.

## Admin panel (phase 3)

- **One path for every change.** Each server action calls `mutate()` (`apps/admin/lib/actions.ts`): it checks the
  session against the database (and the role), validates with the same Zod schema the form used, writes inside a
  transaction together with an `AuditLog` row (with a before/after diff), then calls the site's `/api/revalidate`
  with the affected cache tags. If the site can't be reached the change is still saved and the toast says so.
- **Middleware is only the first gate.** It sends signed-out visitors to /login (and answers `/api/*` with a 401
  instead of a redirect); every page, server action and route handler checks the user again in the database, so a
  deactivated user or an old session (password reset, role change) is refused straight away.
- **Sign-in limits count failed attempts only:** 5 per account per connection and 30 per connection every 15 minutes.
  Counting successful sign-ins too (the first version) would let colleagues sharing an office connection lock each
  other out; the end-to-end tests found this.
- **Temporary passwords.** A user created or reset by a super admin must choose their own password before anything
  else (every page and action refuses until then). Changing your own password signs you out everywhere.
- **Users can be deleted** by a super admin (not themselves, and never the last active super admin); their posts and
  activity stay, without the author's name. Deactivating keeps the account for later.
- **Service order** is edited in two places: "Menu order" (header and footer) and one "… order" per journey stage
  (the panels on /services).
- **The home page has a WhatsApp button, not a chat bot.** The chat bot (topics, typed questions, an enquiry flow)
  was replaced at the owner's request by one link to wa.me with a short ready-made message. Number, message and label
  are a `whatsapp` Setting (`@ga/shared/whatsapp`); the server writes them into the link (`withWhatsApp`, escaped), so
  the button works without JavaScript. Home FAQ order no longer matters to anything but the FAQ list.
- **Previews** link to the live page, so they only exist for published items; drafts are never visible on the site.
- **Enquiries and Consultation bookings** are two modules over the one `Inquiry` table (by `type`), sharing their code
  in `apps/admin/app/(panel)/_requests/` and `lib/request-kinds.ts`. Opening a new request marks it read (not written
  to the activity log, since it happens on every first view); bulk mark read/unread/archive; super admins can delete a
  request for good (e.g. a data-removal request). Reports (`lib/reports/`) use the current filters, are logged, and
  wear the website's look: its navy, blue and orange, its logo and its fonts (Inter and Sora, OFL, with PNG logos in
  `apps/admin/assets/`, read from the app folder at run time). Every request shows its date, weekday and time in India
  time and a short reference (the end of its id, which the list's search also finds). Excel via exceljs: a Summary
  sheet and a data sheet with separate real date and time columns, status colours, mailto links, A4 print setup; text
  never becomes a formula. PDF via pdfmake 0.2 (0.3 needs Node 20.19): header band, figures, breakdowns, then the
  records (the newest 2,000); Inter has no Indic scripts, so names written in them come out blank in the PDF only.
  CSV: the Excel columns, a UTF-8 byte-order mark, formula-looking cells neutralised.
- **Analytics are first-party and cookie-free:** the site posts each page view to its own `/api/track` (no
  third-party script, nothing for a consent banner to block). A visitor is a hash of a secret salt, the day in India,
  the IP and the user agent, so one person counts once a day and can't be followed across days; the IP is never
  stored. Bots (by user agent, including headless browsers), prefetches and Do Not Track / Global Privacy Control are
  skipped; a per-process limit stops one visitor inflating counts. The source is kept on the first page of a visit
  only (utm_source, else the referrer by name, else Direct). Rows older than ~13 months are pruned now and then.
  Over several days "visitors" adds up each day's visitors (stated on the screen). Countries appear only when the
  hosting sends a country header (Cloudflare, Vercel). The privacy policy already covers website analytics.
- **Form choices come from the database:** the enquiry form offers the published countries and services by name, the
  booking forms the time slots in the `Setting` table (key `consultationTimes`, defaults in `@ga/shared/settings`).
  The API routes build their Zod schemas from the same cached lists (`lib/data/forms.ts`, tags countries, services,
  forms), so a form can't send a choice that isn't offered. The home page template gets its slots filled in like its
  FAQs. Old requests keep whatever value they were sent with.
- **Admin images use plain `<img>`:** previews come from the admin's own `/uploads` route, which needs the session
  cookie, and Next's image optimizer fetches without it.
- **Tailwind 4.3.3** (not 4.3.5): from 4.3.4 it needs a Node version that can `require()` ES modules (20.19+).
- **Form defaults live in `lib/defaults.ts`**, not next to the client forms: values exported from a `"use client"`
  file become client references on the server, which broke /blog/new (the end-to-end test caught it).

## Tooling

- **`prisma generate` only runs when the schema changed** (`packages/db/scripts/generate.mjs`). On Windows a running
  app locks the query engine, so an unneeded regenerate failed lint/typecheck/build with EPERM.
  `pnpm --filter @ga/db generate:force` always regenerates.
- **`NEXT_DIST_DIR`** (optional) builds into another folder, so a production build can run while `pnpm dev` uses
  `.next`: `NEXT_DIST_DIR=.next-build pnpm build`.

## Hardening and tests (phase 4)

- **Security headers** (`next.config.mjs` of each app): nosniff, referrer policy, permissions policy, HSTS (browsers
  apply it once the site is served over HTTPS). The admin has a strict CSP (its own files only, no framing at all,
  `noindex`). The public site's CSP covers framing (`frame-ancestors 'self'`: the home page frame is same-origin),
  `<base>`, form targets and plugins, but not scripts: the hand-built home page loads GSAP and Three.js from CDNs
  and uses inline scripts. Tightening `script-src` is part of porting the home page.
- **Cookies and CSRF.** Auth.js keeps the session in an httpOnly, SameSite=Lax cookie and switches to `__Secure-`
  cookies with the Secure flag when `AUTH_URL` is https. Next.js rejects server actions whose Origin doesn't match
  the host; the public form APIs check the Origin themselves and only take JSON.
- **No secrets in the browser.** Database, auth and revalidation secrets are only read in `server-only` modules; a
  scan of every built client file of both apps found none of their values.
- **Unit tests (Vitest, `pnpm test`):** shared schemas and helpers, the rich-text renderer (including that stored text
  can't become HTML), the home page FAQ injection (the seeded FAQs reproduce the original page byte for byte),
  upload sniffing and path checks, the rate limiter, the admin's action helpers, password rules, request filters, reports and
  CSV escaping, and the data layer against a seeded test database.
- **The test database** is `goabroadly_test` (or `TEST_DATABASE_URL`). Every test run resets it with the migrations
  and the seed, so tests never touch real content. Turbo runs `@ga/db`'s tests before the web app's so they never
  reset it at the same time.
- **End-to-end tests (Playwright, `pnpm test:e2e`, against running apps):** the admin is closed to signed-out
  visitors; an admin edit shows on the site within seconds; all three public forms (contact, home page booking,
  free assessment) reach Enquiries and Consultation bookings, which download as Excel, PDF and CSV; time slots set
  in the admin reach both booking forms; every admin screen loads; failed sign-ins lock for a while; a blog post written
  in the editor renders as the site's markup; a home FAQ appears on the home page; an uploaded image becomes a
  page's share image (and a disguised file is refused); reordering services changes the footer; a new editor must
  set a password and can't manage users. Every test removes what it created.
- **Vitest configs of the two apps are `.mts`:** Vite 7 is ESM-only and the apps' packages are CommonJS.
