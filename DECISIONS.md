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
