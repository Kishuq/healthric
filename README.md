# Calorie Tracker — Setup to Production

## 1. Create your Supabase project
1. Go to supabase.com, create a new project.
2. In the SQL Editor, run `supabase/schema_and_rls.sql` — this creates
   all tables AND locks them down with Row Level Security. Do not skip
   the verification steps in the comments at the bottom of that file.
3. In Project Settings → API, copy your Project URL and anon/public key.

## 2. Local setup
```bash
npm install
cp .env.example .env
# paste your Supabase URL + anon key into .env
npm run dev
```

## 3. Deploy the Edge Function (Claude API calls)
```bash
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase functions deploy analyze-meal

# Set secrets — these NEVER go in frontend .env files
npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Get your Anthropic API key from console.anthropic.com — this is separate
from your personal Claude.ai login.

## 4. Before calling this "production ready" — checklist

- [ ] Ran the RLS verification steps in `schema_and_rls.sql` with two
      real test accounts, confirmed cross-user access is blocked
- [ ] Filled in the JWT verification TODO in `analyze-meal/index.ts`
      (currently just checks a header exists, doesn't verify it's valid)
- [ ] Rate-limited the free tier (e.g. max scans/day per client) — add
      a check in the Edge Function against today's meal_logs count
      before calling Claude, to protect your API budget
- [ ] Tested the vision prompt against 20-30 real Indian meal photos,
      compared estimates to known/weighed values
- [ ] Added Razorpay subscription billing for professional tiers
      (not included in this scaffold — separate integration)
- [ ] Set up error logging (Sentry or similar) so failures don't
      silently disappear
- [ ] Enabled Supabase's leaked password protection and set a
      reasonable session expiry in Auth settings

## What's deliberately NOT in this scaffold yet
- Billing/subscriptions (Razorpay integration)
- Client invite flow UI (the `client_professional_links` table supports
  it, but there's no invite-link page yet)
- Rate limiting on the Edge Function
- Password reset / email verification UI (Supabase handles the backend,
  but you need pages for the reset flow)

Build these next, in that order — billing first since it's your revenue
gate, then invite flow since it's how professionals actually onboard clients.
