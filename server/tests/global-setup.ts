import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";
import { loadEnv } from "vite";

// Runs once before all server tests: start from an empty test.db with every migration applied.
export default function setup() {
  const serverDir = path.resolve(__dirname, "..");
  const { DATABASE_URL } = loadEnv("test", serverDir, "");

  if (!DATABASE_URL || !DATABASE_URL.includes("test.db")) {
    throw new Error(`Refusing to run tests: DATABASE_URL must point to test.db, got "${DATABASE_URL}"`);
  }

  for (const suffix of ["", "-journal"]) {
    rmSync(path.join(serverDir, "prisma", `test.db${suffix}`), { force: true });
  }

  execSync("npx prisma migrate deploy", {
    cwd: serverDir,
    env: { ...process.env, DATABASE_URL },
    stdio: "pipe",
  });
}
