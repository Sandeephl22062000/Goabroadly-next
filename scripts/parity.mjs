// Compares two running copies of the public site page by page: the rendered <body> HTML (scripts and build hashes
// stripped), the <title> and meta description, and full-page screenshots in the dark and light themes.
// Used to check that the database-backed site renders exactly like the original static one.
//
//   node scripts/parity.mjs --base http://localhost:3100 --next http://localhost:3000 [--out .parity/report] [--only /blog]
//
// The home page's frame (/landing.html) is not loaded: check it with a byte diff of its HTML instead.
// WebGL canvases are hidden in screenshots (they animate on a clock, so two loads of the same build differ) and
// CSS animations and transitions are stopped. Exit code 1 if any page differs.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const BASE = arg("base", "http://localhost:3100"), NEXT = arg("next", "http://localhost:3000");
const OUT = path.resolve(arg("out", ".parity/report")), ONLY = arg("only", "");

const ROUTES = [
  "/", "/about", "/services", "/visa-types", "/countries", "/study-abroad", "/blog", "/contact", "/free-assessment", "/student-reviews",
  "/countries/uk", "/countries/germany", "/countries/france", "/countries/ireland", "/countries/netherlands", "/countries/sweden",
  "/countries/canada", "/countries/usa", "/countries/australia", "/countries/new-zealand", "/countries/singapore", "/countries/dubai",
  "/study-abroad/uk", "/study-abroad/canada", "/study-abroad/australia", "/study-abroad/usa", "/study-abroad/germany",
  "/study-abroad/ireland", "/study-abroad/new-zealand", "/study-abroad/france", "/study-abroad/netherlands", "/study-abroad/singapore",
  "/blog/pre-departure-checklist", "/blog/finding-student-accommodation", "/blog/choosing-the-right-study-destination",
  "/blog/choosing-your-english-test", "/blog/how-to-write-a-strong-sop", "/blog/finding-scholarships", "/blog/education-loans-explained",
  "/blog/visa-interview-questions", "/blog/part-time-jobs-while-studying", "/blog/navigating-student-visa-process",
  "/blog/budgeting-finances-studying-abroad", "/blog/top-5-tips-adapting-education-system",
  "/privacy-policy", "/terms-and-conditions", "/refund-policy", "/cookie-policy", "/terms", "/does-not-exist",
  "/blog/no-such-post", "/countries/no-such-country", "/study-abroad/no-such-guide",
].filter(r => !ONLY || r.startsWith(ONLY));

const FREEZE = `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}
canvas,iframe{visibility:hidden!important}`;

// the body's HTML without what legitimately differs between two builds
function normalise(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/g, "")
    .replace(/<next-route-announcer[\s\S]*?<\/next-route-announcer>/g, "")
    .replace(/\/_next\/static\/[^"')\s]+/g, "/_next/static/*")
    .replace(/ data-precedence="[^"]*"/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/>\s+</g, "><")
    .trim();
}

async function capture(page, url, theme) {
  // the home page's frame (/landing.html) is compared byte for byte separately; here only the shell around it
  await page.route("**/landing.html*", r => r.abort());
  await page.addInitScript(t => { try { localStorage.setItem("ga-theme", t); } catch {} }, theme);
  const res = await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.addStyleTag({ content: FREEZE });
  // reveal every scroll-animated element in both copies, so lower sections are compared too
  await page.evaluate(() => document.querySelectorAll(".rv").forEach(el => el.classList.add("shown")));
  await page.waitForTimeout(400);
  const meta = await page.evaluate(() => ({
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
  }));
  const body = normalise(await page.evaluate(() => document.body.outerHTML));
  const shot = PNG.sync.read(await page.screenshot({ fullPage: true, timeout: 90_000 }));
  return { status: res?.status() ?? 0, meta, body, shot };
}

// the first place two strings differ, with some context
function firstDiff(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return { at: i, base: a.slice(Math.max(0, i - 120), i + 200), next: b.slice(Math.max(0, i - 120), i + 200) };
}

function compareShots(a, b, file) {
  const w = Math.max(a.width, b.width), h = Math.max(a.height, b.height);
  const pad = img => {
    if (img.width === w && img.height === h) return img;
    const p = new PNG({ width: w, height: h });
    PNG.bitblt(img, p, 0, 0, img.width, img.height, 0, 0);
    return p;
  };
  const pa = pad(a), pb = pad(b), diff = new PNG({ width: w, height: h });
  const n = pixelmatch(pa.data, pb.data, diff.data, w, h, { threshold: 0.1 });
  if (n > 0) fs.writeFileSync(file, PNG.sync.write(diff));
  return { pixels: n, sizeBase: `${a.width}x${a.height}`, sizeNext: `${b.width}x${b.height}` };
}

const browser = await chromium.launch();
fs.mkdirSync(OUT, { recursive: true });
const results = [];
for (const route of ROUTES) {
  for (const theme of ["dark", "light"]) {
    const ctxOpts = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce", timezoneId: "Asia/Kolkata", locale: "en-IN" };
    const [ca, cb] = await Promise.all([browser.newContext(ctxOpts), browser.newContext(ctxOpts)]);
    const [pa, pb] = await Promise.all([ca.newPage(), cb.newPage()]);
    const [a, b] = await Promise.all([capture(pa, BASE + route, theme), capture(pb, NEXT + route, theme)]);
    const slug = (route === "/" ? "home" : route.slice(1).replace(/\//g, "_")) + "-" + theme;
    const px = compareShots(a.shot, b.shot, path.join(OUT, `${slug}.diff.png`));
    const r = {
      route, theme, status: `${a.status}/${b.status}`,
      html: a.body === b.body ? "same" : "DIFFERENT",
      meta: JSON.stringify(a.meta) === JSON.stringify(b.meta) ? "same" : `DIFFERENT ${JSON.stringify(a.meta)} vs ${JSON.stringify(b.meta)}`,
      pixels: px.pixels, sizes: px.sizeBase === px.sizeNext ? px.sizeBase : `${px.sizeBase} vs ${px.sizeNext}`,
    };
    if (a.body !== b.body) fs.writeFileSync(path.join(OUT, `${slug}.html-diff.json`), JSON.stringify(firstDiff(a.body, b.body), null, 2));
    results.push(r);
    console.log(`${r.html === "same" && r.meta === "same" && r.pixels === 0 && a.status === b.status ? "OK  " : "DIFF"} ${route} [${theme}] status ${r.status} html ${r.html} meta ${r.meta} pixels ${r.pixels} ${r.sizes}`);
    await Promise.all([ca.close(), cb.close()]);
  }
}
await browser.close();
fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(results, null, 2));
const bad = results.filter(r => r.html !== "same" || r.meta !== "same" || r.pixels > 0 || r.status.split("/")[0] !== r.status.split("/")[1]);
console.log(`\n${results.length - bad.length}/${results.length} identical. Report: ${OUT}`);
process.exitCode = bad.length ? 1 : 0;
