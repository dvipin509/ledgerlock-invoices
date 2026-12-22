import { spawn } from "node:child_process";
import { resolveDatabaseUrl } from "./resolve-database-url.mjs";

const test = process.argv.includes("--test");
const args = process.argv.slice(2).filter((arg) => arg !== "--test");
if (args.length === 0) {
  console.error("usage: node scripts/with-database.mjs [--test] <command>...");
  process.exit(1);
}

const databaseUrl = resolveDatabaseUrl({ test });
const child = spawn(args[0], args.slice(1), {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: databaseUrl },
  shell: false,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
