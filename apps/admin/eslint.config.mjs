import { FlatCompat } from "@eslint/eslintrc";
import { config as base } from "../../eslint.config.base.mjs";

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

const eslintConfig = [
  ...base,
  ...compat.extends("next/core-web-vitals"),
  {
    rules: {
      // image previews come from the admin's own /uploads route, which needs the session cookie; Next's image
      // optimizer fetches images without it, so plain <img> is the right element here
      "@next/next/no-img-element": "off",
    },
  },
];

export default eslintConfig;
