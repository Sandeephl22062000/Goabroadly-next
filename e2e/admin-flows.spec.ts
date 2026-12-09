// Deeper checks of the admin, each cleaning up after itself: a blog post written in the rich-text editor, a home
// page FAQ, an uploaded share image, the services' menu order, and a new user's first sign-in.
import { expect, test } from "@playwright/test";
import { ADMIN, ADMIN_EMAIL, ADMIN_PASSWORD, WEB } from "./env";
import { confirm, signIn, signInAsAdmin, waitForSite } from "./helpers";

test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "no admin login configured");

test("write, publish and delete a blog post", async ({ page }) => {
  const stamp = Date.now(), title = `E2E post ${stamp}`, slug = `e2e-post-${stamp}`;
  await signInAsAdmin(page);
  await page.goto(`${ADMIN}/blog/new`);
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Title", { exact: true }).blur();
  await expect(page.getByLabel("Slug", { exact: true })).toHaveValue(slug);
  await page.getByLabel("Short title", { exact: true }).fill("E2E post");
  await page.getByLabel("Excerpt", { exact: true }).fill("Written by the end-to-end test.");
  await page.getByLabel("Paragraph 1", { exact: true }).fill("An introduction.");
  await page.getByLabel("Section 1 heading").fill("First section");
  await page.getByLabel("Section 1 heading").blur();
  await expect(page.getByLabel("Section 1 anchor")).toHaveValue("first-section");
  const editor = page.getByRole("textbox", { name: "Section 1 text" });
  await editor.click();
  await page.keyboard.type("Hello from the editor.");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Bullet list" }).click();
  await page.keyboard.type("Item one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Item two");
  await page.getByRole("switch").click(); // publish
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`“${title}” created`)).toBeVisible();
  await expect(page).toHaveURL(/\/blog\/c[a-z0-9]+$/);

  await waitForSite(page, `/blog/${slug}`, (html, status) => status === 200 && html.includes("Hello from the editor.")
    && html.includes('<ul class="ticks"><li>Item one</li><li>Item two</li></ul>'));
  await waitForSite(page, "/blog", html => html.includes(title));

  await page.getByRole("button", { name: "Delete" }).click();
  await confirm(page);
  await expect(page).toHaveURL(/\/blog$/);
  await waitForSite(page, `/blog/${slug}`, (_html, status) => status === 404);
});

test("a home page FAQ appears on the home page", async ({ page }) => {
  const question = `E2E question ${Date.now()}?`;
  await signInAsAdmin(page);
  await page.goto(`${ADMIN}/faqs`);
  await page.getByRole("button", { name: "Add question" }).click();
  await page.getByLabel("Question", { exact: true }).fill(question);
  await page.getByLabel("Answer", { exact: true }).fill("An answer from the end-to-end test.");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText(question)).toBeVisible();
  await waitForSite(page, "/landing.html", html => html.includes(`<summary>${question}</summary>`));

  await page.getByRole("button", { name: `Delete question: ${question}` }).click();
  await confirm(page);
  await waitForSite(page, "/landing.html", html => !html.includes(question));
});

test("upload an image and use it as a page's share image", async ({ page }) => {
  // a 1×1 PNG
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const fileName = `e2e-${Date.now()}.png`;
  await signInAsAdmin(page);
  await page.goto(`${ADMIN}/media`);
  await page.locator('input[type="file"]').setInputFiles({ name: fileName, mimeType: "image/png", buffer: png });
  await expect(page.getByText(fileName)).toBeVisible();

  // a file that only claims to be an image is refused
  const fake = await page.request.post(`${ADMIN}/api/media`, { multipart: { file: { name: "evil.png", mimeType: "image/png", buffer: Buffer.from("<svg onload=alert(1)>") } } });
  expect(fake.status()).toBe(415);

  await page.goto(`${ADMIN}/countries`);
  await page.getByRole("link", { name: "United Kingdom", exact: true }).click();
  await page.getByRole("button", { name: "Choose image" }).click();
  await page.getByRole("dialog").getByRole("button", { name: fileName }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("“United Kingdom” saved")).toBeVisible();

  let ogUrl = "";
  await waitForSite(page, "/countries/uk", html => {
    ogUrl = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1] ?? "";
    return ogUrl.includes("/uploads/");
  });
  const img = await page.request.get(`${WEB}${new URL(ogUrl).pathname}`);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");

  // clean up: take it off the page, then delete it
  await page.getByRole("button", { name: "Remove image" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("“United Kingdom” saved").first()).toBeVisible();
  await page.goto(`${ADMIN}/media`);
  const tile = page.getByRole("listitem").filter({ hasText: fileName });
  await tile.getByRole("button", { name: "Delete" }).click();
  await confirm(page);
  await expect(page.getByText(fileName)).toHaveCount(0);
  await waitForSite(page, "/countries/uk", html => !html.includes('property="og:image" content="http'));
});

test("reordering services changes the footer", async ({ page }) => {
  const footerServices = (html: string) => [...(html.match(/<h3>Our services<\/h3><ul>([\s\S]*?)<\/ul>/)?.[1] ?? "").matchAll(/>([^<]+)<\/a>/g)].map(m => m[1]);
  await signInAsAdmin(page);
  const before = footerServices(await (await page.request.get(`${WEB}/about`)).text());
  expect(before.length).toBe(8);

  const move = async (direction: "up" | "down") => {
    await page.goto(`${ADMIN}/services`);
    await page.getByRole("button", { name: "Menu order" }).click();
    await page.getByRole("dialog").getByRole("button", { name: `Move ${before[0]} ${direction}` }).click();
    await page.getByRole("button", { name: "Save order" }).click();
    await expect(page.getByText("Menu order saved").first()).toBeVisible();
  };
  await move("down");
  await waitForSite(page, "/about", html => footerServices(html)[0] === before[1] && footerServices(html)[1] === before[0]);
  // put it back
  await move("up");
  await waitForSite(page, "/about", html => JSON.stringify(footerServices(html)) === JSON.stringify(before));
});

test("a new editor must set a password and can't manage users", async ({ page, browser }) => {
  const stamp = Date.now(), email = `e2e-editor-${stamp}@example.com`, temp = `Temp-pass-${stamp}`, own = `Own-pass-${stamp}`;
  await signInAsAdmin(page);
  await page.goto(`${ADMIN}/users`);
  await page.getByRole("button", { name: "Add user" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("E2E Editor");
  await dialog.getByLabel("Email").fill(email);
  await dialog.getByLabel("Temporary password").fill(temp);
  await dialog.getByRole("button", { name: "Add user" }).click();
  await expect(page.getByText(email)).toBeVisible();

  const editor = await (await browser.newContext()).newPage();
  await signIn(editor, email, temp);
  await expect(editor).toHaveURL(/\/account\?must=1/);
  await expect(editor.getByText("Please choose your own password to continue.")).toBeVisible();
  await editor.goto(`${ADMIN}/services`);
  await expect(editor).toHaveURL(/\/account/);
  await editor.getByLabel("Current password", { exact: true }).fill(temp);
  await editor.getByLabel("New password", { exact: true }).fill(own);
  await editor.getByLabel("Repeat the new password").fill(own);
  await editor.getByRole("button", { name: "Change password" }).click();
  await expect(editor).toHaveURL(/\/login/);
  await signIn(editor, email, own);
  await expect(editor.getByRole("heading", { level: 1 })).toContainText("Hello");
  await expect(editor.getByRole("link", { name: "Users" })).toHaveCount(0);
  await editor.goto(`${ADMIN}/users`);
  await expect(editor.getByRole("heading", { level: 1 })).toContainText("Hello");

  // the super admin removes the account again; the activity log has the whole story
  await page.reload();
  await page.getByRole("row").filter({ hasText: email }).getByRole("button", { name: "Delete E2E Editor" }).click();
  await confirm(page);
  await expect(page.getByText(email)).toHaveCount(0);
  await page.goto(`${ADMIN}/audit?type=User`);
  await expect(page.getByText("E2E Editor changed their password").first()).toBeVisible();
  await expect(page.getByText(`Deleted user E2E Editor (${email})`).first()).toBeVisible();
});
