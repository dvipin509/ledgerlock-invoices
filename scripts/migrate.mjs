import { spawnSync } from "node:child_process";
import { isPostgresUrl, resolveDatabaseUrl } from "./resolve-database-url.mjs";

const raw = (process.env.DATABASE_URL || "").trim();
const published = (process.env.CURSOR_APP_ID || "").trim() !== "";
const building = process.env.npm_lifecycle_event === "build";
if (published && building && !isPostgresUrl(raw)) {
  console.log("migrate: DATABASE_URL is not ready during build, skipping");
  process.exit(0);
}

const databaseUrl = resolveDatabaseUrl();
const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: databaseUrl },
});

process.exit(result.status ?? 1);
