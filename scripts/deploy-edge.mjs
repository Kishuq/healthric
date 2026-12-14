#!/usr/bin/env node

/**
 * deploy-edge.mjs
 * Automated cross-platform deployment script for Supabase Edge Functions.
 *
 * Usage:
 *   node scripts/deploy-edge.mjs [--dry-run] [--project-ref <ref>] [--token <token>]
 */

import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

// Load .env variables manually if not already in process.env
const envPath = path.join(rootDir, ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

// Parse arguments
const args = process.argv.slice(2);
const isDryRun = args.includes("--dry-run");

function getArgValue(flag) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return null;
}

// Determine Project Ref
let projectRef =
  getArgValue("--project-ref") ||
  process.env.SUPABASE_PROJECT_ID;

if (!projectRef && process.env.VITE_SUPABASE_URL) {
  const match = process.env.VITE_SUPABASE_URL.match(/https:\/\/([a-z0-9]+)\.supabase\.co/i);
  if (match) projectRef = match[1];
}

if (!projectRef) {
  projectRef = "acldfvomelqjectvskkl"; // Default from project config
}

const accessToken =
  getArgValue("--token") ||
  process.env.SUPABASE_ACCESS_TOKEN ||
  process.env.SUPABASE_TOKEN;

const anthropicApiKey =
  getArgValue("--anthropic-key") ||
  process.env.ANTHROPIC_API_KEY;

console.log("\n==================================================");
console.log("   Supabase Edge Function Deployment: analyze-meal ");
console.log("==================================================");
console.log(`Project Ref: ${projectRef}`);
console.log(`Access Token: ${accessToken ? "Provided (via env/arg)" : "None (will rely on existing `supabase login` session)"}`);
console.log(`Anthropic Key: ${anthropicApiKey ? "Provided" : "Not provided in env (will skip setting secrets)"}`);
console.log(`Dry Run: ${isDryRun ? "YES" : "NO"}`);
console.log("--------------------------------------------------\n");

function run(cmd, envExtra = {}) {
  console.log(`> ${cmd}`);
  if (isDryRun) return;
  try {
    execSync(cmd, {
      cwd: rootDir,
      stdio: "inherit",
      env: {
        ...process.env,
        ...(accessToken ? { SUPABASE_ACCESS_TOKEN: accessToken } : {}),
        ...envExtra,
      },
    });
  } catch (err) {
    console.error(`\nCommand failed: ${cmd}`);
    process.exit(1);
  }
}

// Step 1: Check CLI
console.log("[1/4] Checking Supabase CLI...");
run("npx -y supabase --version");

// Step 2: Link project
console.log("\n[2/4] Linking project ref...");
run(`npx -y supabase link --project-ref ${projectRef}`);

// Step 3: Set secrets if Anthropic key is supplied
if (anthropicApiKey) {
  console.log("\n[3/4] Configuring function secrets (ANTHROPIC_API_KEY)...");
  run(`npx -y supabase secrets set ANTHROPIC_API_KEY=${anthropicApiKey}`);
} else {
  console.log("\n[3/4] Skipping secrets set (no ANTHROPIC_API_KEY in local env). Ensure it is configured in Supabase Dashboard.");
}

// Step 4: Deploy Edge Function
console.log("\n[4/4] Deploying Edge Function 'analyze-meal' (--no-verify-jwt)...");
run("npx -y supabase functions deploy analyze-meal --no-verify-jwt");

console.log("\nDeployment completed successfully!");
console.log(`Function URL: https://${projectRef}.supabase.co/functions/v1/analyze-meal`);
