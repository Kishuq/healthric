# Design Spec: Supabase Edge Functions Automated Deployment & CI/CD Pipeline

- **Date**: 2026-09-08
- **Project**: Healthric (Calorie Tracker)
- **Supabase Project Ref**: `acldfvomelqjectvskkl`
- **Topic**: Automated Supabase Backend & Edge Function Deployment

---

## 1. Context & Motivation
Healthric uses Supabase for database storage (PostgreSQL with Row Level Security) and Supabase Edge Functions (`analyze-meal`) to keep the Anthropic API key securely server-side when analyzing food images and calculating meal macros.

The database schemas and RLS policies are already applied in the Supabase Dashboard. To make deploying the backend functions reproducible, secure, and automated, we need:
1. Corrections in `supabase/functions/analyze-meal/index.ts` (fix Claude model identifier).
2. A GitHub Actions CI/CD workflow for automated edge function deployment and secret sync on push.
3. A local cross-platform deployment script (`npm run deploy:edge`) for quick local deployments.
4. A health-check smoke test runner (`npm run test:edge`) to verify endpoint availability and response formatting.

---

## 2. Architecture & Components

### 2.1 Edge Function (`supabase/functions/analyze-meal/index.ts`)
- **Fix**: Update the model identifier from `claude-haiku-4-5-20251001` to `claude-3-5-haiku-20241022` with fallback to `claude-3-haiku-20240307`.
- **Auth & Rate Limiting**: The function validates incoming Supabase JWT tokens (`supabase.auth.getUser(token)`) and rate-limits free-tier accounts to 3 scans/day.
- **CLI Flag**: Deployed with `--no-verify-jwt` because custom in-code JWT token parsing and subscription role checks handle authentication and rate limits.

### 2.2 GitHub Actions CI/CD Workflow (`.github/workflows/deploy-supabase.yml`)
- Triggers on:
  - `push` to `main` branch with path filters on `supabase/**` and `.github/workflows/**`.
  - Manual trigger via `workflow_dispatch`.
- Steps:
  1. `actions/checkout@v4`
  2. `supabase/setup-cli@v1` with version pinned to `2.x`.
  3. `supabase link --project-ref ${{ secrets.SUPABASE_PROJECT_ID }}` using `SUPABASE_ACCESS_TOKEN`.
  4. Sync secrets: `supabase secrets set ANTHROPIC_API_KEY=${{ secrets.ANTHROPIC_API_KEY }}`.
  5. Deploy functions: `supabase functions deploy analyze-meal --no-verify-jwt`.

### 2.3 Local Deployment Automation (`scripts/deploy-edge.mjs`)
- Node.js ESM script executed via `npm run deploy:edge`.
- Supports environment variables from `.env` or `.env.local` or interactive CLI prompt.
- Links project `acldfvomelqjectvskkl` and runs function deployment with proper flags.

### 2.4 Health-Check Smoke Test (`scripts/test-edge.mjs`)
- Executed via `npm run test:edge`.
- Sends an `OPTIONS` request to verify CORS headers, and an unauthenticated request to verify `401 Unauthorized` response with proper JSON structure.

---

## 3. Required Secrets & Configuration
| Secret Name | Where to Configure | Purpose |
|---|---|---|
| `SUPABASE_ACCESS_TOKEN` | GitHub Secrets / Local shell | CLI authentication to deploy functions |
| `SUPABASE_PROJECT_ID` | GitHub Secrets / Local `.env` | Target project reference (`acldfvomelqjectvskkl`) |
| `ANTHROPIC_API_KEY` | GitHub Secrets / Supabase Function Secrets | Anthropic API key used by Edge Function |

---

## 4. Verification Plan
1. **Local syntax & build check**: Ensure scripts and edge function pass TypeScript and formatting checks.
2. **Local Dry-Run / Test**: Test `npm run test:edge` against the project URL.
3. **Workflow Linting**: Validate GitHub Actions YAML structure against schema.
