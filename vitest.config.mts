import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["lib/**/*.ts"],
      reporter: ["text", "json-summary"],
      // حداقل پوشش فعلی به عنوان کف (ratchet) — با رشد تست‌ها بالا برود، نه پایین.
      thresholds: { statements: 7, lines: 7, branches: 8, functions: 6 },
    },
  },
});
