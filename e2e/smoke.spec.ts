import { expect, test } from "@playwright/test";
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

test("a contact form sent on the site arrives in the admin inbox", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  const name = `E2E Visitor ${Date.now()}`;
  await page.goto(`${WEB}/contact`);
  const form = page.locator("#form form");
  await form.getByLabel("Full name").fill(name);
  await form.getByLabel("Email").fill("e2e@example.com");
  await form.getByLabel("Phone number").fill("9876543210");
  await form.getByLabel("Interested country").selectOption("Canada");
  await form.getByLabel("Service type").selectOption("Visa Assistance");
  await form.getByLabel("Message").fill("Sent by the end-to-end smoke test.");
  await form.getByRole("button", { name: /Send Inquiry/ }).click();
  await expect(page.getByRole("heading", { name: "Inquiry sent" })).toBeVisible();

  await signIn(page);
  await page.goto(`${ADMIN}/inbox`);
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name: "Contact inquiry" })).toBeVisible();
  await expect(page.getByText("Sent by the end-to-end smoke test.")).toBeVisible();

  // clean up (super admins can delete requests)
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/inbox$/);
  await expect(page.getByRole("link", { name })).toHaveCount(0);
});

test("every admin screen loads", async ({ page }) => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");
  await signIn(page);
  for (const path of ["/", "/inbox", "/services", "/services/new", "/countries", "/countries/new", "/blog", "/blog/new", "/blog/topics", "/faqs", "/media", "/users", "/audit", "/account"]) {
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

test("the home page shows its FAQs from the database and its booking form reaches the inbox", async ({ page }) => {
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
  await page.goto(`${ADMIN}/inbox`);
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name: "Consultation booking" })).toBeVisible();
  await expect(page.getByText("11:00 AM")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/inbox$/);
});

test("the free assessment form reaches the inbox", async ({ page }) => {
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
  await page.goto(`${ADMIN}/inbox?type=CONSULTATION`);
  await page.getByRole("link", { name }).click();
  await expect(page.getByText("02:00 PM")).toBeVisible();
  await expect(page.getByText("/free-assessment")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/inbox/);
});
