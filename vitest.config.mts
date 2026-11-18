import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests for the shop's rules (prices, discounts, delivery, VAT, order
// references, phone matching, visitor addresses). They run in Node and never
// touch a database. `npm test` runs them once; `npx vitest` watches.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next.js makes `server-only` a no-op on the server; tests run on the server side too.
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
