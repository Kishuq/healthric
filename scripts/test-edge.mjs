#!/usr/bin/env node

/**
 * test-edge.mjs
 * Smoke test for deployed Supabase Edge Function (analyze-meal).
 *
 * Usage:
 *   node scripts/test-edge.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

// Load .env variables manually if not in process.env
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

const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://acldfvomelqjectvskkl.supabase.co";
const endpoint = `${supabaseUrl.replace(/\/$/, "")}/functions/v1/analyze-meal`;

console.log("\n==================================================");
console.log("       Health Check: analyze-meal Edge Function   ");
console.log("==================================================");
console.log(`Target Endpoint: ${endpoint}`);
console.log("--------------------------------------------------\n");

async function runHealthCheck() {
  let passed = 0;
  let total = 2;

  // Test 1: CORS Preflight (OPTIONS)
  try {
    console.log("[Test 1/2] Checking CORS preflight (OPTIONS)...");
    const optionsRes = await fetch(endpoint, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "POST",
      },
    });

    console.log(`Status: ${optionsRes.status}`);
    const allowOrigin = optionsRes.headers.get("access-control-allow-origin");
    console.log(`Access-Control-Allow-Origin: ${allowOrigin}`);

    if (optionsRes.status === 200 || allowOrigin === "*") {
      console.log("✓ PASS: CORS preflight handled correctly.\n");
      passed++;
    } else {
      console.log(`⚠ WARNING: Unexpected preflight status: ${optionsRes.status}\n`);
    }
  } catch (err) {
    console.error(`✗ FAIL: Could not reach endpoint (${err.message})\n`);
  }

  // Test 2: Unauthenticated POST (Should return 401 Unauthorized)
  try {
    console.log("[Test 2/2] Checking Authorization guard (Unauthenticated POST)...");
    const postRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ step: "identify" }),
    });

    console.log(`Status: ${postRes.status}`);
    const data = await postRes.json().catch(() => null);
    console.log(`Response body:`, data);

    if (postRes.status === 401) {
      console.log("✓ PASS: Security check working — correctly rejected unauthenticated request with 401.\n");
      passed++;
    } else if (postRes.status === 404) {
      console.log("ℹ STATUS: 404 Not Found — The function is not yet deployed to this Supabase project.");
      console.log("  Run `npm run deploy:edge` or trigger the GitHub Actions workflow to deploy it.\n");
    } else {
      console.log(`⚠ Unexpected response status: ${postRes.status}\n`);
    }
  } catch (err) {
    console.error(`✗ FAIL: Could not execute POST test (${err.message})\n`);
  }

  console.log("==================================================");
  console.log(`Summary: ${passed}/${total} checks completed.`);
  console.log("==================================================\n");
}

runHealthCheck();
