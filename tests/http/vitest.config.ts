import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/http/*.spec.ts"],
    globalSetup: "tests/http/server.ts",
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
