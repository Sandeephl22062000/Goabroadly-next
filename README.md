# GoAbroadly website (Next.js)

The GoAbroadly site rebuilt as a Next.js 15 project (App Router, React 19, JavaScript).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build: every page is pre-rendered
npm start
```

Deploy on Vercel (import the folder or Git repo) or any host that runs Next.js.

## What's where

| Path | What it is |
| --- | --- |
| `public/landing.html` | The home page (3D passport, globe, booking form, chat bot). Served at `/` by a rewrite in `next.config.mjs`. Still one hand-built HTML file. |
| `app/` | Every other page. Dynamic routes generate the 12 services, 12 visa types, 12 countries, 10 study guides, 3 blog posts and 5 legal pages. |
| `data/` | All page text as JSON, one file per page. Edit text here, not in the components. |
| `components/` | Header (menus, light/dark), Footer, Hero and its 3D objects, cards, steps, checklist, forms, filters. |
| `lib/site.js` | Lists of services, visas, countries, icons and shared numbers. |
| `lib/landmarks.js` | Canvas line drawings of each destination's landmark. |
| `app/globals.css` | All styles, including the light theme. |

## Before going live

1. **Forms send nothing yet.** Connect `send()` in `components/Forms.jsx` to your booking API or an email service. The home page's booking form posts to `/api/consultation` only on goabroadly.in.
2. **Contact details.** The Contact page uses +91 70961 77568 / info@goabroadly.in; the footer uses +91 63543 94156 / saurabh@goabroadly.in (both as on the live site). Pick one set.
3. **Check the wording** of pricing, legal and refund pages against the originals. Page text was summarised from the live site.
4. **Old addresses.** Routes match the live site (`/countries/uk`, `/services/sop-writing`, ...), so existing links keep working.
5. Test on real phones, especially the 3D home page.
