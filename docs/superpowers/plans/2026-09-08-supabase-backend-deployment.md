# Supabase Backend & Edge Function Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide an automated CI/CD and local deployment pipeline for Supabase Edge Functions (`analyze-meal`), fix Anthropic model configuration, and provide smoke-test health verification.

**Architecture:** A GitHub Actions workflow runs on push to `main` (under `supabase/**`) using `supabase/setup-cli` and repository secrets. A companion local script (`npm run deploy:edge`) allows rapid manual deployment from dev machines. A health-check script (`npm run test:edge`) verifies the live endpoint.

**Tech Stack:** Supabase Edge Functions (Deno / TypeScript), GitHub Actions, Node.js (ESM), Anthropic Claude API.

## Global Constraints
- Target Supabase Project: `acldfvomelqjectvskkl`
- Function Name: `analyze-meal`
- Claude Model: `claude-3-5-haiku-20241022`
- Function flag: `--no-verify-jwt` (JWT validated within function code)

---

### Task 1: Fix Edge Function Model Configuration in `analyze-meal/index.ts`

**Files:**
- Modify: `supabase/functions/analyze-meal/index.ts:180-186`

**Interfaces:**
- Consumes: `ANTHROPIC_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- Produces: JSON response with identified meal items or calculated macros

- [ ] **Step 1: Check existing model parameter and update model ID**
Update line 181 from `"claude-haiku-4-5-20251001"` to `"claude-3-5-haiku-20241022"`. Add defensive fallback to `"claude-3-haiku-20240307"`.

- [ ] **Step 2: Verify TypeScript / syntax validity**
Run: `npx -y supabase functions serve analyze-meal --help` or verify syntax.

---

### Task 2: Create Local Deployment Automation Script (`scripts/deploy-edge.mjs`) & npm script

**Files:**
- Create: `scripts/deploy-edge.mjs`
- Modify: `package.json`

**Interfaces:**
- Consumes: `SUPABASE_ACCESS_TOKEN` (environment or CLI flag), `acldfvomelqjectvskkl`
- Produces: CLI execution of `supabase functions deploy analyze-meal --no-verify-jwt`

- [ ] **Step 1: Write `scripts/deploy-edge.mjs`**
Create Node.js ESM script that checks for `SUPABASE_ACCESS_TOKEN`, validates the presence of Supabase CLI, links project `acldfvomelqjectvskkl`, sets `ANTHROPIC_API_KEY` if provided in `.env`, and deploys `analyze-meal`.

- [ ] **Step 2: Add `"deploy:edge"` script in `package.json`**
Add `"deploy:edge": "node scripts/deploy-edge.mjs"` under scripts.

- [ ] **Step 3: Test dry run of deploy script**
Run: `node scripts/deploy-edge.mjs --dry-run` to confirm arguments and environment validation.

---

### Task 3: Create GitHub Actions CI/CD Workflow (`.github/workflows/deploy-supabase.yml`)

**Files:**
- Create: `.github/workflows/deploy-supabase.yml`

**Interfaces:**
- Consumes: GitHub Secrets (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_ID`, `ANTHROPIC_API_KEY`)
- Produces: Automated Supabase CLI deployment on GitHub Actions runner

- [ ] **Step 1: Create `.github/workflows/deploy-supabase.yml`**
Define workflow with `on: push` (paths: `supabase/**`, `.github/workflows/**`) and `workflow_dispatch`. Use `supabase/setup-cli@v1` and run deploy commands.

- [ ] **Step 2: Validate YAML syntax**
Ensure valid YAML structure and action parameters.

---

### Task 4: Create Live Health-Check Smoke Test (`scripts/test-edge.mjs`)

**Files:**
- Create: `scripts/test-edge.mjs`
- Modify: `package.json`

**Interfaces:**
- Consumes: `VITE_SUPABASE_URL` from `.env`
- Produces: HTTP verification report of CORS and 401 unauthenticated response

- [ ] **Step 1: Create `scripts/test-edge.mjs`**
Write script that tests OPTIONS (CORS) and unauthenticated POST against `${VITE_SUPABASE_URL}/functions/v1/analyze-meal`.

- [ ] **Step 2: Add `"test:edge"` script in `package.json`**
Add `"test:edge": "node scripts/test-edge.mjs"`.

- [ ] **Step 3: Run `npm run test:edge`**
Verify output shows status code and CORS response.
