#!/usr/bin/env node
/**
 * Simulation tests for Healthric's Ad-Supported Scan Scheduler & Groq Rate-Limit Parser.
 * Usage: node scripts/test-scan-scheduler.mjs
 */

import assert from "node:assert/strict";

function parseProviderDurationToSeconds(raw) {
  if (!raw) return 0;
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Math.ceil(Number(trimmed));
  let total = 0;
  const hMatch = trimmed.match(/(\d+(?:\.\d+)?)h/);
  const mMatch = trimmed.match(/(\d+(?:\.\d+)?)m(?!s)/);
  const sMatch = trimmed.match(/(\d+(?:\.\d+)?)s/);
  const msMatch = trimmed.match(/(\d+(?:\.\d+)?)ms/);
  if (hMatch) total += Number(hMatch[1]) * 3600;
  if (mMatch) total += Number(mMatch[1]) * 60;
  if (sMatch) total += Number(sMatch[1]);
  if (msMatch) total += Number(msMatch[1]) / 1000;
  return Math.ceil(total);
}

function isDailyQuotaExhausted(message, resetSec) {
  const lower = message.toLowerCase();
  return (
    lower.includes("per day") ||
    lower.includes("daily quota") ||
    lower.includes("tokens per day") ||
    lower.includes("requests per day") ||
    lower.includes("tpd") ||
    lower.includes("rpd") ||
    resetSec > 1800
  );
}

// 1. Header duration parsing tests
assert.equal(parseProviderDurationToSeconds("12.5s"), 13);
assert.equal(parseProviderDurationToSeconds("1m30s"), 90);
assert.equal(parseProviderDurationToSeconds("450ms"), 1);
assert.equal(parseProviderDurationToSeconds("20"), 20);
assert.equal(parseProviderDurationToSeconds("2h1m"), 7260);
assert.equal(parseProviderDurationToSeconds(null), 0);

// 2. Daily quota vs short burst rate-limit classification
assert.equal(
  isDailyQuotaExhausted("Rate limit reached for tokens per day (TPD)", 120),
  true
);
assert.equal(
  isDailyQuotaExhausted("Rate limit reached for requests per minute (RPM)", 18),
  false
);
assert.equal(
  isDailyQuotaExhausted("Too many requests", 3600),
  true
);

// 3. Simulated consecutive scans & cooldown scheduling
const MIN_SCAN_INTERVAL_SEC = 15;
let userNextAllowedAt = 0;
let providerBlockedUntil = 0;

function simulateScan(nowSec, providerResponse) {
  if (providerBlockedUntil > nowSec) {
    return { allowed: false, reason: "provider_busy", waitSec: providerBlockedUntil - nowSec };
  }
  if (userNextAllowedAt > nowSec) {
    return { allowed: false, reason: "spacing", waitSec: userNextAllowedAt - nowSec };
  }
  if (providerResponse.status === 429) {
    const wait = parseProviderDurationToSeconds(providerResponse.retryAfter);
    const quotaExhausted = isDailyQuotaExhausted(providerResponse.message, wait);
    providerBlockedUntil = nowSec + (wait || 20);
    return {
      allowed: false,
      reason: quotaExhausted ? "daily_quota" : "provider_busy",
      waitSec: wait || 20,
      quotaExhausted,
    };
  }
  userNextAllowedAt = nowSec + MIN_SCAN_INTERVAL_SEC;
  return { allowed: true, nextScanIn: MIN_SCAN_INTERVAL_SEC };
}

// First scan is immediate
assert.deepEqual(simulateScan(0, { status: 200 }), { allowed: true, nextScanIn: 15 });
// Immediate second scan at t=3s is spaced
assert.deepEqual(simulateScan(3, { status: 200 }), { allowed: false, reason: "spacing", waitSec: 12 });
// Scan at t=15s hits simulated Groq 429 with 45s retry-after
assert.deepEqual(
  simulateScan(15, { status: 429, retryAfter: "45s", message: "RPM limit reached" }),
  { allowed: false, reason: "provider_busy", waitSec: 45, quotaExhausted: false }
);
// Scan at t=30s is blocked by circuit breaker without calling Groq
assert.deepEqual(simulateScan(30, { status: 200 }), { allowed: false, reason: "provider_busy", waitSec: 30 });
// Scan at t=60s succeeds after cooldown
assert.deepEqual(simulateScan(60, { status: 200 }), { allowed: true, nextScanIn: 15 });

console.log("\n======================================================");
console.log("   Scan Scheduler & Rate-Limit Simulation Report");
console.log("======================================================");
console.log("✓ Header duration parsing passed (6/6)");
console.log("✓ Daily quota vs burst classification passed (3/3)");
console.log("✓ Consecutive scan & circuit-breaker simulation passed (5/5)");
console.log("======================================================\n");
