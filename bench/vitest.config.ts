import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
  test: { include: ["bench/measure.ts", "bench/apply.ts"], testTimeout: 120_000, disableConsoleIntercept: true },
});
