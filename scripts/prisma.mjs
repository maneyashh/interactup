import { spawnSync } from "node:child_process";
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
loadEnvConfig(root);
const databaseUrl = process.env.DATABASE_URL ?? "file:./dev.db";
process.env.DATABASE_URL = databaseUrl;
const provider = /^(postgres|postgresql):\/\//i.test(databaseUrl) ? "postgresql" : "sqlite";
if (provider === "sqlite" && !databaseUrl.startsWith("file:")) {
  console.error("SQLite DATABASE_URL must use file:./path.db. PostgreSQL URLs must start with postgres:// or postgresql://.");
  process.exit(2);
}
const original = path.join(root, "prisma", "schema.prisma");
const schema = path.join(root, "prisma", `.active-${provider}.schema.prisma`);
const source = readFileSync(original, "utf8");
if (!source.includes('provider = "sqlite"')) throw new Error('Expected SQLite provider marker in prisma/schema.prisma');
writeFileSync(schema, source.replace('provider = "sqlite"', `provider = "${provider}"`));
try {
  const cli = path.join(root, "node_modules", "prisma", "build", "index.js");
  const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2), "--schema", schema], { cwd: root, env: process.env, stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(schema, { force: true });
}
