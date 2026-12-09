import { defineConfig, devices } from "@playwright/test";

// End-to-end smoke test across both apps. Start them first (pnpm dev, or pnpm build && pnpm start), then:
//   pnpm test:e2e
// E2E_WEB_URL / E2E_ADMIN_URL point it at other addresses; the admin login comes from E2E_ADMIN_EMAIL and
// E2E_ADMIN_PASSWORD, or from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in packages/db/.env.
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { ...devices["Desktop Chrome"], trace: "retain-on-failure", screenshot: "only-on-failure" },
});
