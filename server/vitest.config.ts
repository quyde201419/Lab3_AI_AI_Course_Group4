import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

// Loads server/.env.test, which points DATABASE_URL at prisma/test.db (never dev.db).
const testEnv = loadEnv("test", __dirname, "");

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    env: { DATABASE_URL: testEnv.DATABASE_URL },
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup.ts"],
    // All test files share one SQLite file: run them one after another.
    fileParallelism: false,
  },
});
