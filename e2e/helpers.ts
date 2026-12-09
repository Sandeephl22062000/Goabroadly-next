import { expect, type Page } from "@playwright/test";
import { ADMIN, ADMIN_EMAIL, ADMIN_PASSWORD, WEB } from "./env";

export async function signIn(page: Page, email = ADMIN_EMAIL, password = ADMIN_PASSWORD) {
  await page.goto(`${ADMIN}/login`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function signInAsAdmin(page: Page) {
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hello");
}

/** Waits until a public page contains (or no longer contains) some text: the admin refreshes it within seconds. */
export async function waitForSite(page: Page, path: string, test: (html: string, status: number) => boolean) {
  await expect(async () => {
    const res = await page.request.get(`${WEB}${path}`);
    expect(test(await res.text(), res.status())).toBe(true);
  }).toPass({ timeout: 20_000, intervals: [500, 1000, 2000] });
}

/** Confirms the open "are you sure?" dialog. */
export async function confirm(page: Page, label = "Delete") {
  await page.getByRole("alertdialog").getByRole("button", { name: label }).click();
}
