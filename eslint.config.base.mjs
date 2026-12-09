// Lint rules for the TypeScript packages (the Next.js apps add next/core-web-vitals on top of these).
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export const config = tseslint.config(
  { ignores: ["**/node_modules/**", "**/.next/**", "**/.next-*/**", "**/dist/**", "**/coverage/**", "**/*.d.ts", "**/test-results/**", "**/playwright-report/**"] },
  js.configs.recommended,
  // build scripts and config files run in Node
  {
    files: ["**/scripts/**/*.{js,mjs}", "**/*.config.{js,mjs,ts}"],
    languageOptions: { globals: { process: "readonly", console: "readonly", Buffer: "readonly", URL: "readonly", __dirname: "readonly" } },
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx", "**/*.mts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
    },
  },
);
