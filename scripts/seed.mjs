import { spawnSync } from "node:child_process";
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
loadEnvConfig(root);
process.env.DATABASE_URL ??= "file:./dev.db";
const cli = path.join(root, "node_modules", "tsx", "dist", "cli.mjs");
const seed = path.join(root, "prisma", "seed.ts");
const result = spawnSync(process.execPath, [cli, seed], { cwd: root, env: process.env, stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
