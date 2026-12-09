import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
      "server-only": path.resolve(import.meta.dirname, "test/stubs/empty.ts"),
      "next/cache": path.resolve(import.meta.dirname, "test/stubs/next-cache.ts"),
    },
  },
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    // the seeded test database (packages/db/test/test-db.ts), never the real one
    globalSetup: ["./test/global-setup.ts"],
    setupFiles: ["./test/setup-env.ts"],
    fileParallelism: false,
  },
});
