# Online preview on Vercel + Neon (free)

A free, always-on copy of the site and the admin for showing to clients. Everything below can be done in a phone's
browser. It takes about 15 minutes.

- **Vercel** (Hobby plan, free) runs the two apps and rebuilds them by itself after every push to GitHub.
- **Neon** (Free plan) is the PostgreSQL database. Vercel creates it for you and fills in its settings.

**What's different from a normal server:**
- Image uploads in the admin are switched off (Vercel has no permanent disk). Everything else in the admin works.
- Search engines are asked not to index the preview (`X-Robots-Tag: noindex`).
- Vercel's free plan is for non-commercial use: fine for a preview, but the live site should move to a paid plan or
  its own server (README, "Running in production").
- Free plans change: check the current limits on vercel.com and neon.tech.

You need the settings list (random secrets and the admin password) that was prepared for you. If you don't have it,
make your own: any long random strings work (REVALIDATE_SECRET 32+ characters, IP_HASH_SALT 16+, AUTH_SECRET 32+,
SEED_ADMIN_PASSWORD 12+).

## 0. Make sure `master` has the latest work

Vercel builds the repository's default branch, `master`. The Vercel setup lives on the work branch
(`claude/peaceful-mendel-ma0j6l`) until its pull request is merged: open the pull request on GitHub (the app works)
and tap **Merge**. After that, every merge into `master` updates the preview.

## 1. Sign up

Open **vercel.com**, choose **Sign Up**, the **Hobby** plan, and **Continue with GitHub**. Allow Vercel to see the
`goabroadly-next` repository when GitHub asks (all repositories, or just that one).

## 2. The site

1. **Add New… → Project**, then **Import** next to `goabroadly-next`.
2. **Project Name:** `goabroadly`.
3. **Root Directory:** tap **Edit** and choose `apps/web`. The framework shows as Next.js; leave the build settings
   alone (they come from `apps/web/vercel.json`).
4. Open **Environment Variables** and add these (names exactly as written, values from your settings list):

   | Name | Value |
   |---|---|
   | `REVALIDATE_SECRET` | from the list |
   | `IP_HASH_SALT` | from the list |
   | `SEED_ADMIN_EMAIL` | the email you'll sign in to the admin with |
   | `SEED_ADMIN_PASSWORD` | from the list |
   | `SITE_URL` | `https://goabroadly.vercel.app` |

5. Tap **Deploy**. **This first build stops with "DATABASE_URL is not set": that's expected**, there's no database
   yet. Go on to the next step.

## 3. The database

1. In the `goabroadly` project, open the **Storage** tab, **Create Database**, choose **Neon** (Serverless Postgres)
   and the **Free** plan.
2. Region: **US East (N. Virginia)**, next to Vercel's default region, so pages that read the database stay fast.
3. Connect it to the `goabroadly` project for all environments. Vercel adds `DATABASE_URL` and the other database
   settings by itself.
4. Open **Deployments**, tap **⋯** on the latest one, then **Redeploy**.

This build sets up the database: it creates the tables, loads the starting content (services, countries, guides,
blog posts, FAQs) and your admin account. Later builds only apply updates: they never reload the starting content or
overwrite what you change in the admin.

When it finishes, tap **Visit**. Note the address at the top: if it isn't `https://goabroadly.vercel.app` (the name
was taken), change `SITE_URL` to the real one in **Settings → Environment Variables** and redeploy.

## 4. The admin

1. Back on the dashboard: **Add New… → Project**, import `goabroadly-next` **again**.
2. **Project Name:** `goabroadly-admin`. **Root Directory:** `apps/admin`.
3. Environment variables:

   | Name | Value |
   |---|---|
   | `AUTH_SECRET` | from the list |
   | `REVALIDATE_SECRET` | the **same** value as in the site |
   | `IP_HASH_SALT` | from the list |
   | `WEB_URL` | the site's address from step 3, e.g. `https://goabroadly.vercel.app` |

   Don't add `NEXT_PUBLIC_ADMIN_BASE_PATH`: on Vercel the admin has its own address.
4. Tap **Deploy**, then in this project's **Storage** tab, **Connect** the same Neon database, and **Redeploy**.
5. Open the admin's address (e.g. `https://goabroadly-admin.vercel.app`) and sign in with `SEED_ADMIN_EMAIL` and
   `SEED_ADMIN_PASSWORD`. Change the password under **My account**.

Changes saved in the admin appear on the site within seconds (the admin tells the site through `/api/revalidate`,
which is why both need the same `REVALIDATE_SECRET`).

## Later

- **Updates:** every merge into `master` redeploys both projects. To follow another branch instead, change
  **Settings → Git → Production Branch** in both projects.
- **Your own domain:** **Settings → Domains** in each project (e.g. `www.goabroadly.in` and `admin.goabroadly.in`),
  then update `SITE_URL` and `WEB_URL`. Set `ALLOW_INDEXING=1` on the site once it should appear in search results.
- **Google reviews:** add `AUTH_URL` (the admin's address) and the Google settings from README "Google reviews" to
  the admin project.
- **Something fails:** open the deployment and read **Build Logs**; the database step prints what it needs.
