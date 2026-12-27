import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

// Bun 1.5.0 refuses the option this preset gives the rule, and stops before it lints anything.
const preset = {
  ...cloudflare,
  rules: { ...cloudflare.rules, "@typescript-eslint/await-thenable": "error" as const },
};

export default defineConfig({
  extends: [preset],
  env: cloudflare.env,
  ignorePatterns: [...(cloudflare.ignorePatterns ?? []), ".next/**", "data/**"],
  jsPlugins: ["@shadcn/lint"],
  rules: {
    // Files, dates and errors are told apart by class at the edges of the app.
    "@nkzw/no-instanceof": "off",
    // Lists here are short; two named passes read better than one clever one.
    "quality/no-array-filter-map": "off",
    "no-console": ["error", { allow: ["error"] }],
    "shadcn/no-arbitrary-values": "error",
  },
  overrides: [
    {
      files: ["**/*.tsx"],
      rules: {
        "typescript/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
      },
    },
    {
      // Scripts run by hand on files we know, in a compact style that keeps each source on one screen.
      files: ["scripts/**"],
      rules: {
        "no-console": "off",
        curly: "off",
        "no-control-regex": "off",
        "quality/no-chained-type-assertions": "off",
        "quality/no-unknown-returns": "off",
        "typescript/array-type": "off",
        // A page that has changed should stop the script, not fill the data with gaps.
        "typescript/no-non-null-assertion": "off",
        "unicorn/consistent-function-scoping": "off",
        "typescript/no-misused-spread": "off",
        "typescript/no-unsafe-type-assertion": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-member-access": "off",
      },
    },
    {
      // The JSON in src/data is written by our own scripts from these same types, and tested.
      files: ["src/lib/data.ts", "src/i18n/request.ts", "tests/**"],
      rules: { "typescript/no-unsafe-type-assertion": "off" },
    },
  ],
});
