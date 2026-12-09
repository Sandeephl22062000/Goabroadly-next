import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./test/test-db";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: ["./test/global-setup.ts"],
    env: { DATABASE_URL: testDatabaseUrl() },
    fileParallelism: false,
  },
});
