import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      "**/node_modules/**",
      "deploy/.cloudflare/**",
      ".next/**",
      "out/**",
      "build/**",
      // Published static build at the repo root (see .github/workflows/deploy-pages.yml)
      "_next/**",
      "assets/**",
      "404/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
