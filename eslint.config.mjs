import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Static snapshot of the live site — reference only, minified vendor JS.
    "_reference/**",
    // Separate Vite project with its own tsconfig and lint setup.
    "interior-studio/**",
    // Other checkouts of this repo (git worktrees, with their own builds) and release bundles.
    ".claude/**",
    "dist/**",
  ]),
  {
    rules: {
      // Allow intentionally discarded bindings (e.g. destructuring away ids).
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    // Runs next to the standalone server.js, which is CommonJS.
    files: ["deploy/cpanel/app.js"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
]);

export default eslintConfig;
