import { devices, expect, test } from "@playwright/test";
import { ADMIN, ADMIN_EMAIL, ADMIN_PASSWORD, WEB } from "./env";
import { signInAsAdmin as signIn, waitForSite } from "./helpers";

test("the admin is closed to signed-out visitors", async ({ page }) => {
  await page.goto(`${ADMIN}/services`);
  await expect(page).toHaveURL(/\/login/);
  const api = await page.request.post(`${ADMIN}/api/media`, { multipart: { alt: "x" } });
  expect(api.status()).toBe(401);
});

test("an edit in the admin shows on the site without a rebuild", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  await signIn(page);
  await page.goto(`${ADMIN}/services`);
  await page.getByRole("link", { name: "SOP Writing", exact: true }).click();
  const lead = page.getByLabel("Lead");
  const original = await lead.inputValue();
  const marker = `[e2e ${Date.now()}]`;

  await lead.fill(`${original} ${marker}`);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("“SOP Writing” saved")).toBeVisible();
  await waitForSite(page, "/services", html => html.includes(marker));

  // put it back
  await lead.fill(original);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("“SOP Writing” saved").first()).toBeVisible();
  await waitForSite(page, "/services", html => !html.includes(marker));
});

test("a contact form sent on the site arrives in the admin's Enquiries, and downloads as Excel and PDF", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  const name = `E2E Visitor ${Date.now()}`;
  await page.goto(`${WEB}/contact`);
  const form = page.locator("#form form");
  await form.getByLabel("Full name").fill(name);
  await form.getByLabel("Email").fill("e2e@example.com");
  await form.getByLabel("Phone number").fill("9876543210");
  await form.getByLabel("Interested country").selectOption("Canada");
  await form.getByLabel("Service type").selectOption("Visa Filing");
  await form.getByLabel("Message").fill("Sent by the end-to-end smoke test.");
  await form.getByRole("button", { name: /Send Inquiry/ }).click();
  await expect(page.getByRole("heading", { name: "Inquiry sent" })).toBeVisible();

  await signIn(page);
  await page.goto(`${ADMIN}/enquiries`);
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("Visa Filing");

  // the reports, filtered to this enquiry
  for (const [format, type, magic] of [["xlsx", "spreadsheetml", "PK"], ["pdf", "application/pdf", "%PDF"]] as const) {
    const res = await page.request.get(`${ADMIN}/enquiries/export?q=${encodeURIComponent(name)}&format=${format}`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain(type);
    expect(res.headers()["content-disposition"]).toMatch(new RegExp(`goabroadly-enquiries-\\d{4}-\\d{2}-\\d{2}\\.${format}`));
    expect((await res.body()).subarray(0, magic.length).toString()).toBe(magic);
  }
  const csv = await (await page.request.get(`${ADMIN}/enquiries/export?q=${encodeURIComponent(name)}&format=csv`)).text();
  expect(csv).toContain(name);
  expect(csv.trim().split("\r\n")).toHaveLength(2);

  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name: "Enquiry" })).toBeVisible();
  await expect(page.getByText("Sent by the end-to-end smoke test.")).toBeVisible();

  // clean up (super admins can delete requests)
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/enquiries$/);
  await expect(page.getByRole("link", { name })).toHaveCount(0);
});

test("every admin screen loads", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  await signIn(page);
  for (const path of ["/", "/analytics", "/analytics?range=30d", "/enquiries", "/bookings", "/forms", "/contact-details", "/whatsapp", "/services", "/services/new", "/countries", "/countries/new", "/blog", "/blog/new", "/blog/topics", "/faqs", "/media", "/users", "/audit", "/account"]) {
    const res = await page.goto(`${ADMIN}${path}`);
    expect(res?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
  }
  // and an edit screen of each collection
  for (const [list, name] of [["/countries", "United Kingdom"], ["/blog", "How to Write a Statement of Purpose That Stands Out"]] as const) {
    await page.goto(`${ADMIN}${list}`);
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  }
});

test("repeated wrong passwords lock the sign-in for a while", async ({ browser }) => {
  // a made-up account, from a made-up address, so the real admin is never locked out
  const ctx = await browser.newContext({ extraHTTPHeaders: { "X-Forwarded-For": `203.0.113.${Math.floor(Math.random() * 250) + 1}` } });
  const page = await ctx.newPage();
  const email = `nobody-${Date.now()}@example.com`;
  for (let i = 1; i <= 6; i++) {
    await page.goto(`${ADMIN}/login`);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(`wrong-${i}`);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText(i <= 5 ? "That email and password don't match an active account." : "Too many sign-in attempts. Please wait 15 minutes and try again.")).toBeVisible();
  }
  await ctx.close();
});

test("the home page shows its FAQs from the database and its booking form reaches Consultation bookings", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  await page.goto(`${WEB}/`);
  const home = page.frameLocator("iframe.home-frame");
  await expect(home.locator('#faq details[name="faq"]')).toHaveCount(6);
  await expect(home.locator("#faq summary").first()).toHaveText("How long does the study abroad process take?");

  // book through the home page's own form (it posts to /api/consultation)
  const name = `Home Visitor ${Date.now()}`.replace(/\d/g, d => "abcdefghij"[Number(d)] ?? "x"); // the form takes letters only
  const day = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  await home.locator("#b-name").fill(name);
  await home.locator("#b-email").fill("home@example.com");
  await home.locator("#b-phone").fill("9876543210");
  await home.locator("#b-date").fill(day);
  await home.locator("#b-time").selectOption("11:00 AM");
  await home.locator("#bookForm button[type=submit]").click();
  await expect(home.getByRole("heading", { name: "Consultation Booked!" })).toBeVisible();

  await signIn(page);
  await page.goto(`${ADMIN}/bookings`);
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name: "Consultation booking" })).toBeVisible();
  await expect(page.getByText("11:00 AM")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
});

test("the free assessment form reaches Consultation bookings", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  const name = `Assessment Visitor ${Date.now()}`;
  await page.goto(`${WEB}/free-assessment`);
  const form = page.locator("#book form");
  await form.getByLabel("Full name").fill(name);
  await form.getByLabel("Email").fill("assess@example.com");
  await form.getByLabel("Phone").fill("9876543210");
  await form.getByLabel("Preferred date").fill(new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10));
  await form.getByLabel("Preferred time").selectOption("02:00 PM");
  await form.getByRole("button", { name: /Book Free Consultation/ }).click();
  await expect(page.getByRole("heading", { name: "Consultation Booked!" })).toBeVisible();

  await signIn(page);
  await page.goto(`${ADMIN}/bookings`);
  await page.getByRole("link", { name }).click();
  await expect(page.getByText("02:00 PM")).toBeVisible();
  await expect(page.getByText("/free-assessment")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
});

test("time slots set in the admin are what the booking forms offer and accept", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  await signIn(page);
  await page.goto(`${ADMIN}/forms`);
  const before = await page.getByLabel(/^Time slot \d+$/).count();
  await page.getByRole("button", { name: "Add time slot" }).click();
  await page.getByLabel(`Time slot ${before + 1}`, { exact: true }).fill("18:30");
  await page.getByRole("button", { name: "Save time slots" }).click();
  await expect(page.getByText("Time slots saved")).toBeVisible();
  await waitForSite(page, "/free-assessment", html => html.includes("06:30 PM"));
  await waitForSite(page, "/landing.html", html => html.includes("<option>06:30 PM</option>"));

  // put it back: the new slot is the latest, so it is listed last
  await page.reload();
  await page.getByRole("button", { name: `Remove time slot ${before + 1}` }).click();
  await page.getByRole("button", { name: "Save time slots" }).click();
  await expect(page.getByText("Time slots saved").first()).toBeVisible();
  await waitForSite(page, "/free-assessment", html => !html.includes("06:30 PM"));
});

test("the old inbox addresses lead to the new modules", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  await signIn(page);
  await page.goto(`${ADMIN}/inbox`);
  await expect(page).toHaveURL(/\/enquiries$/);
  await page.goto(`${ADMIN}/inbox?type=CONSULTATION`);
  await expect(page).toHaveURL(/\/bookings/);
});

test("visits to the site show in Analytics, by device", async ({ browser, page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  // a phone and a desktop browser (with an ordinary user agent: a headless browser counts as a bot)
  for (const opts of [devices["iPhone 13"], { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36" }]) {
    const ctx = await browser.newContext(opts);
    const visitor = await ctx.newPage();
    const tracked = visitor.waitForRequest(r => r.url().endsWith("/api/track") && r.method() === "POST");
    await visitor.goto(`${WEB}/contact`);
    await tracked;
    await ctx.close();
  }
  await signIn(page);
  await page.goto(`${ADMIN}/analytics`);
  await expect(page.getByRole("heading", { name: "Analytics", level: 1 })).toBeVisible();
  await page.getByText("View as table").nth(1).click();
  const deviceTable = page.locator("details").nth(1).locator("table");
  for (const device of ["Mobile", "Desktop"]) {
    const visitors = Number(await deviceTable.getByRole("row", { name: new RegExp(`^${device}`) }).locator("td").nth(1).innerText());
    expect(visitors, device).toBeGreaterThan(0);
  }
  await expect(page.getByTitle(/^\/contact:/)).toBeVisible();
});

test("the home page's WhatsApp button opens a chat with the ready-made message", async ({ page }) => {
  await page.goto(`${WEB}/`);
  const home = page.frameLocator("iframe.home-frame");
  const button = home.getByRole("link", { name: "Chat with us on WhatsApp" });
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute("target", "_blank");
  // the number and message are whatever the admin has set: check the link's shape
  const href = (await button.getAttribute("href")) ?? "";
  expect(href).toMatch(/^https:\/\/wa\.me\/\d{8,15}\?text=.+/);
  expect(decodeURIComponent(href.split("?text=")[1] ?? "").length).toBeGreaterThan(5);
  // no chat window any more
  await expect(home.locator("#waPanel, #waLog")).toHaveCount(0);
});

test("the WhatsApp button's message is edited in the admin", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  await signIn(page);
  await page.goto(`${ADMIN}/whatsapp`);
  const message = page.getByLabel("Ready-made message");
  // the form fills its fields in once its script has loaded
  await expect(message).not.toHaveValue("");
  const original = await message.inputValue();
  const marker = `Namaste GoAbroadly e2e ${Date.now()}`;
  await message.fill(marker);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("WhatsApp button saved")).toBeVisible();
  await expect(page.getByText("could not be refreshed")).toHaveCount(0);
  await waitForSite(page, "/landing.html", html => html.includes(encodeURIComponent(marker)));

  // put it back (and make sure it really saved: the first confirmation may still be on screen)
  await message.fill(original);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("WhatsApp button saved")).toHaveCount(2);
  await waitForSite(page, "/landing.html", html => !html.includes(encodeURIComponent(marker)));
});

test("the phone and email set in the admin show across the site", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  await signIn(page);
  await page.goto(`${ADMIN}/contact-details`);
  const phone = page.getByLabel("Phone number"), email = page.getByLabel("Email address");
  // the form fills its fields in once its script has loaded
  await expect(phone).not.toHaveValue("");
  const original = { phone: await phone.inputValue(), email: await email.inputValue() };
  const stamp = String(Date.now()).slice(-5);
  const fake = { phone: `+91 98765 ${stamp}`, email: `e2e-${stamp}@example.com` };
  await phone.fill(fake.phone);
  await email.fill(fake.email);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Contact details saved")).toBeVisible();
  await expect(page.getByText("could not be refreshed")).toHaveCount(0);

  // the Contact page (cards, call button and footer) and the home page's footer
  await waitForSite(page, "/contact", html => html.includes(fake.email) && html.includes(`tel:+9198765${stamp}`));
  await page.goto(`${WEB}/contact`);
  await expect(page.getByRole("link", { name: `Call ${fake.phone}` })).toHaveAttribute("href", `tel:+9198765${stamp}`);
  await expect(page.locator("footer").getByRole("link", { name: fake.email })).toHaveAttribute("href", `mailto:${fake.email}`);
  await waitForSite(page, "/landing.html", html => html.includes(`<a href="mailto:${fake.email}">${fake.email}</a>`));

  // put them back (and make sure that saved: the first confirmation may still be on screen)
  await page.goto(`${ADMIN}/contact-details`);
  await expect(phone).not.toHaveValue("");
  await phone.fill(original.phone);
  await email.fill(original.email);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Contact details saved")).toBeVisible();
  await waitForSite(page, "/contact", html => !html.includes(fake.email));
});
