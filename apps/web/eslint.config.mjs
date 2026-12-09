import { FlatCompat } from "@eslint/eslintrc";
import { config as base } from "../../eslint.config.base.mjs";

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

const eslintConfig = [
  ...base,
  ...compat.extends("next/core-web-vitals"),
  // the site's original JavaScript components and 3D scenes predate the TypeScript rules
  {
    files: ["**/*.js", "**/*.jsx", "**/*.mjs"],
    rules: {
      "no-unused-vars": ["error", { caughtErrors: "none", argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-empty": ["error", { allowEmptyCatch: true }],
      "@typescript-eslint/no-unused-vars": "off",
      "@next/next/no-img-element": "off",
    },
  },
];

export default eslintConfig;
