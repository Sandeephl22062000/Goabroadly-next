# GoAbroadly website and admin

The GoAbroadly public website and its admin panel. Services, countries, study guides, blog posts and FAQs live in
PostgreSQL and are edited in the admin. Enquiries and consultation bookings from the site land in the admin's
Enquiries and Consultation bookings lists. Changes show on the site within seconds, without a rebuild.

| App | Address in development | What it is |
| --- | --- | --- |
| `apps/web` | http://localhost:3000 | The public site (Next.js 15). Its look is unchanged from the original static site. |
| `apps/admin` | http://localhost:3001 | The admin panel (Next.js 15, Auth.js, Tailwind, shadcn/ui). |

Why things are the way they are: [DECISIONS.md](DECISIONS.md).

## Prerequisites

- **Node.js 20.17 or newer** (20.19+ or 22 recommended).
- **pnpm 9**: `npm install -g pnpm@9`
- **PostgreSQL 16.** On Windows:
  `winget install PostgreSQL.PostgreSQL.16` (or the installer from postgresql.org). It runs as the Windows service
  `postgresql-x64-16` on port 5432. On macOS: `brew install postgresql@16`; on Linux, your distribution's package.

## First-time setup

1. **Create the database and its user** (in `psql` as the `postgres` superuser). The user needs `CREATEDB` because
   `prisma migrate dev` creates a temporary "shadow" database; the tests use a second database.

   ```sql
   CREATE ROLE goabroadly LOGIN CREATEDB PASSWORD 'choose-a-password';
   CREATE DATABASE goabroadly OWNER goabroadly;
   CREATE DATABASE goabroadly_test OWNER goabroadly;
   ```

2. **Install the dependencies:** `pnpm install`

3. **Set up the environment files.** Copy each example and fill it in:

   | File | Copy from | What to set |
   | --- | --- | --- |
   | `packages/db/.env` | `packages/db/.env.example` | `DATABASE_URL`, and the first admin's `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (12+ characters), `SEED_ADMIN_NAME` |
   | `apps/web/.env.local` | `apps/web/.env.example` | `DATABASE_URL`, `REVALIDATE_SECRET`, `IP_HASH_SALT` (optional: SMTP, `SITE_URL`) |
   | `apps/admin/.env.local` | `apps/admin/.env.example` | `DATABASE_URL`, `AUTH_SECRET`, `REVALIDATE_SECRET` (**the same value as the web app's**), `WEB_URL` |

   To make a random secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   `UPLOAD_DIR` must point at the same folder in both apps (the default `../../uploads` does).

4. **Create the tables:** `pnpm db:migrate`

5. **Fill in the content and the first admin:** `pnpm db:seed`
   This copies the original site's content (`packages/db/seed-data`) into the database and creates the admin from
   `SEED_ADMIN_*`. It's safe to run again: content is matched by slug and updated, and an existing admin keeps their
   password. Careful: running it again **resets the seeded items to the original text**.

6. **Start both apps:** `pnpm dev`, then open http://localhost:3001 and sign in as the seed admin.

## Everyday commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Both apps with hot reload (web :3000, admin :3001) |
| `pnpm build` then `pnpm start` | Production builds and servers |
| `pnpm lint`, `pnpm typecheck` | ESLint and TypeScript, every workspace |
| `pnpm test` | Unit tests (Vitest); resets and uses the `goabroadly_test` database |
| `pnpm test:e2e` | End-to-end tests (Playwright) against the running apps; see [Tests](#tests) |
| `pnpm db:migrate` | Apply new migrations in development (and create one after a schema change) |
| `pnpm db:deploy` | Apply migrations in production (never creates or resets anything) |
| `pnpm db:seed` | Load the original content and the first admin |
| `pnpm db:studio` | Browse the database in Prisma Studio |

## Using the admin

- **Users and roles.** A *super admin* can do everything, including managing users and deleting requests. An
  *editor* manages content, enquiries and bookings. New users get a temporary password from a super admin and must choose
  their own when they first sign in. Super admins can reset passwords, change roles and deactivate or delete
  accounts. There is always at least one active super admin.
- **Drafts and publishing.** Anything set to *Draft* is hidden from the site. "Preview on site" opens the live page
  of a published item.
- **Order.** Lists that appear in order on the site have reorder buttons: services (menu order, and their order
  within each stage on /services), countries, study guides, blog topics and stages, and home page FAQs.
- **Contact details.** The one phone number and email shown everywhere: every footer (including the home page), the
  Contact page, the enquiry form's thank-you message and the PDF reports.
- **WhatsApp button.** The green button at the bottom right of the home page: the WhatsApp number, the short message
  the chat opens with, and its label. One tap opens WhatsApp; nothing is sent until the visitor presses send.
- **Enquiries** (the contact form) and **Consultation bookings** (the home page and /free-assessment forms), each its
  own list with search, status and date filters. Opening one marks it read. "Download report" gives the filtered list
  as an Excel workbook, a PDF report (summary counts, then the newest 2,000 rows) or CSV. The old /inbox links redirect.
- **Analytics.** Visitors to the site today (live, refreshing every minute) or over 7, 30 or 90 days: visitors and
  page views against the period before, visitors per hour or day, mobile / desktop / tablet, top pages, where visitors
  came from, browsers and systems. Counted by the site itself, without cookies or stored IPs; bots are left out.
- **Website forms.** The consultation time slots. The enquiry form's countries and services are the published ones,
  shown there; the site's API accepts only what the forms offer.
- **Google reviews.** The reviews from the GoAbroadly Google Business Profile, shown on /student-reviews with
  Google's own rating and review count. A super admin connects the Google account once (and picks the business
  location if it manages several); after that, **Sync now** copies every review, and a scheduled sync can keep
  them current (see [Google reviews](#google-reviews)). Each review can be hidden from the site, and replies typed
  here are posted publicly on Google. Reviews with no written comment count toward the rating but aren't shown.
- **Activity log.** Who changed what and when, with before/after values.
- **Sign-in protection.** After 5 wrong passwords for an account (or 30 from one connection) sign-in pauses for 15
  minutes.

## How changes reach the site

The site's pages are pre-rendered and cached. Every read from the database is cached under a tag: `services`,
`countries`, `guides`, `blog` or `faqs` (`apps/web/lib/data/*`). After each change the admin calls the site's
`POST /api/revalidate` with the tags it touched and the shared `REVALIDATE_SECRET`. The site then rebuilds the
affected pages on their next visit. If the site can't be reached, the change is still saved, the admin says so, and
the page refreshes within the hour anyway (every cached read expires after an hour as a safety net).

Refresh tags by hand: `curl -X POST http://localhost:3000/api/revalidate -H "x-revalidate-secret: <secret>" -H "Content-Type: application/json" -d '{"tags":["blog"]}'`

## Project structure

```
apps/web        public site: app/ (pages), components/ (original JSX + 3D scenes), lib/data/ (typed, cached database
                reads), lib/server/ (env, forms, mail), templates/landing.html (the hand-built home page)
apps/admin      admin panel: app/(panel)/<screen>/ (page, form, actions.ts), lib/actions.ts (mutate()), lib/auth*.ts
packages/db     prisma/schema.prisma, migrations, seed.ts + seed-data/, the shared Prisma client, storage (uploads),
                rate limiting, test database helpers
packages/shared Zod schemas for every form and Json column, rich-text format, icons, constants and helpers
e2e/            Playwright tests        scripts/parity.mjs   page-by-page comparison of two builds
```

Content that is still kept in code: visa types and legal pages (`apps/web/data`), page copy and hero texts, the shared
"Why GoAbroadly" cards, stats and call-to-action banner, contact details and the menus' fixed links. The home page
(`apps/web/templates/landing.html`) is still the hand-built page; only its FAQ list comes from the database.

## Adding things

**A new field on a collection** (say, services):
1. Add the column in `packages/db/prisma/schema.prisma` and run `pnpm db:migrate` (name the migration).
2. Add it to the Zod schema in `packages/shared/src/content.ts` (`serviceSchema`). The admin form, its server action
   and the site's data layer all use this schema.
3. Admin: add the field to `apps/admin/app/(panel)/services/service-form.tsx` (the components in
   `components/form/fields.tsx` cover text, lists, records, icons, colours, images and FAQs), to `columns()` in its
   `actions.ts`, and to `loadService()` in `lib/loaders.ts`.
4. Site: select and return it in `apps/web/lib/data/services.ts`, then use it in the page.

**A new collection** (say, testimonials): follow services end to end.
1. A Prisma model with `status`, `sortOrder` and timestamps.
2. A Zod schema in `packages/shared`.
3. A cache tag in `CACHE_TAGS` (`packages/shared/src/constants.ts`).
4. A cached reader in `apps/web/lib/data/`.
5. An admin folder `app/(panel)/<name>/` with `page.tsx` (list with `DataTable`), `new/` and `[id]/` pages, a form,
   and `actions.ts`. Every mutation goes through `mutate()`, with the new tag.
6. A sidebar link in `components/admin/sidebar.tsx`.

**FAQs for a new kind of item:** add a value to `FaqScope` and a nullable relation on `Faq` (schema), then reuse
`replaceFaqs()` (`apps/admin/lib/content.ts`) and `<FaqListField />` in the item's form.

## Tests

- `pnpm test` runs the Vitest suites of every package. Tests that need the database reset `goabroadly_test` (or
  `TEST_DATABASE_URL`) with the migrations and seed first, so your real content is never touched.
- `pnpm test:e2e` drives both running apps in Chromium (install it once with `pnpm exec playwright install chromium`).
  Start the apps first (`pnpm dev`, or `pnpm build && pnpm start`). By default it signs in with `SEED_ADMIN_*` from
  `packages/db/.env` and uses http://localhost:3000 and :3001; override with `E2E_WEB_URL`, `E2E_ADMIN_URL`,
  `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`. Each test cleans up what it creates. **Use a development database:** the
  tests briefly edit real rows (e.g. a service's lead, the menu order) and put them back.
- `node scripts/parity.mjs --base <url> --next <url>` compares two running builds page by page (HTML, title and
  description, screenshots in both themes). It is how the dynamic site was checked against the original.

## Online preview (Vercel + Neon, free)

`docs/DEPLOY-VERCEL.md` walks through putting the site and the admin online on free plans, from a phone. The build
settings are in `apps/web/vercel.json` and `apps/admin/vercel.json`; the site's build runs
`packages/db/scripts/vercel-setup.mjs`, which applies migrations and loads the starting content only into an empty
database. On Vercel, admin image uploads are switched off (no permanent disk) and the site sends `noindex` unless
`ALLOW_INDEXING=1`.

## Running in production (your own server)

1. On the server: Node 20.19+ (or 22), pnpm, PostgreSQL 16. Copy the project, then `pnpm install --frozen-lockfile`.
2. Write the three env files with production values. For the web app: `SITE_URL=https://www.goabroadly.in`.
   For the admin: `AUTH_URL=https://admin.goabroadly.in` and `WEB_URL=https://www.goabroadly.in` (an internal
   address like `http://127.0.0.1:3000` also works for `WEB_URL`, but preview links use it too). Set
   `UPLOAD_DIR` in both apps to the same **absolute** path on a persistent disk, e.g. `/var/lib/goabroadly/uploads`,
   and include that folder in your backups.
3. `pnpm db:deploy` (applies migrations). On a new database, also `pnpm db:seed` once.
4. `pnpm build`, then run both apps with a process manager, e.g. `pm2 start "pnpm --filter @ga/web start" --name web`
   and `pm2 start "pnpm --filter @ga/admin start" --name admin`.
5. Put a reverse proxy (nginx, Caddy, IIS) in front, with HTTPS for both hostnames. It must set
   `X-Forwarded-For` (overwriting whatever the visitor sent), because rate limiting uses it, and allow uploads of
   at least 6 MB (nginx: `client_max_body_size 6m;`). With HTTPS, the admin's cookies are marked Secure
   automatically.
6. Optional: SMTP settings in the web app's env, so the team gets an email for every booking and inquiry.
7. After every deployment of new code: `pnpm install --frozen-lockfile`, `pnpm db:deploy`, `pnpm build`, restart
   both apps.

Back up the PostgreSQL database (`pg_dump`) and the uploads folder.

## Google reviews

The admin reads the reviews through the **Google Business Profile API** with the owner's sign-in (OAuth), so it gets
every review, not only the five a public listing shows. Visitors never call Google: the site reads the copies in the
database.

1. **Ask Google for access.** In Google Cloud Console, create a project with the account that manages the GoAbroadly
   profile, then send Google the *Business Profile API access request*. Until it's approved the APIs answer 403.
2. **Enable the APIs:** My Business Account Management API, My Business Business Information API and Google My
   Business API (reviews are still on its v4 endpoints).
3. **Create the sign-in client:** APIs & Services → Credentials → OAuth client ID, type *Web application*. Its
   authorised redirect URI is the admin's address plus `/api/google/callback`, e.g.
   `https://admin.goabroadly.in/api/google/callback` (the Google reviews screen shows the exact one). Put the client
   ID and secret in the admin's env as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and restart it.
4. **Connect:** Google reviews → Connect Google account (super admins), then Sync now.
5. **Optional, keep it current:** set `GOOGLE_SYNC_SECRET` (32+ random characters) and have a scheduler call
   `curl -X POST https://admin.goabroadly.in/api/google/sync -H "Authorization: Bearer <secret>"` every few hours
   (cron, Windows Task Scheduler or the host's scheduler).

The sign-in is stored encrypted with a key derived from `AUTH_SECRET`; if that secret changes, connect again.
Disconnecting signs the app out of Google; the copied reviews stay on the site until *Remove copied reviews*.

## Troubleshooting

- **`EPERM` errors on Windows during build or `prisma generate`:** a running app has the files open. Stop
  `pnpm dev` first, or build into another folder while it runs: `NEXT_DIST_DIR=.next-build pnpm build`. After a schema
  change, stop the apps and run `pnpm --filter @ga/db generate:force`.
- **Admin edits don't show on the site:** check that `REVALIDATE_SECRET` is identical in both apps and that `WEB_URL`
  points at the running site. The admin shows a warning toast when the site can't be reached.
- **"Too many sign-in attempts":** wait 15 minutes, or clear the counters: `DELETE FROM "RateLimit";`
- **The local Postgres passwords** chosen during this setup are in `.secrets/postgres.txt` (git-ignored).
