# High-Accuracy Camera Food & Calorie Scanner with Free Tier Limits and Referral Rewards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the meal scanner into a pure camera-first AI scanner with utmost food & calorie recognition accuracy, a 3-scan daily free limit with live counter, and a referral/activity reward engine that gives users bonus scans.

**Architecture:**
- **Camera & UI:** Pure camera capture and gallery upload in `ScanMeal.tsx` (all legacy voice and manual search removed), equipped with an in-viewfinder plate reticle and 1-tap plate dimension reference.
- **Accuracy Pipeline:** Texture-preserving high-fidelity image compression (`1600px`, `0.85` JPEG) feeding a 4-step volumetric density reasoning prompt that computes item-level net grams and accurate calories, backed by 1-tap live portion multipliers (`0.75x`, `1x`, `1.25x`) and hidden fat quick-chips.
- **Allowance & Rewards:** Daily scan tracking (3/day for free users), a bonus scan bank for rollover/referrals, and an invite system rewarding +3 bonus scans per joined friend.

**Tech Stack:** React 18, TypeScript, Supabase JS, Vite, HTML5 Canvas / MediaDevices, Anthropic Claude Vision Edge Function.

## Global Constraints
- Remove all voice dictation, microphone permissions, and manual food search tables from the scan interface.
- Preserve all existing Supabase auth and profile integration.
- Daily free scan limit is strictly 3 scans per day, resetting at local midnight.
- Each invited friend earns the inviter +3 bonus scans, and the new friend 5 starting scans.
- All portion adjustments on the scan results screen must recalculate macros and calories in real time.

---

### Task 1: Referral & Bonus Scan Engine

**Files:**
- Create: `calorie-app/supabase/referrals.sql`
- Create: `calorie-app/src/lib/referralEngine.ts`

**Interfaces:**
- Produces:
  - `getScanAllowance(userId: string): Promise<{ dailyRemaining: number; bonusScans: number; totalAvailable: number; isPro: boolean }>`
  - `consumeScan(userId: string): Promise<boolean>`
  - `getUserReferralCode(userId: string): Promise<string>`
  - `applyReferralCode(userId: string, code: string): Promise<{ success: boolean; message: string }>`
  - `awardBonusScans(userId: string, count: number, reason: string): Promise<number>`

- [ ] **Step 1: Create Supabase SQL migration for referrals and scan quotas**
  Create `calorie-app/supabase/referrals.sql` with tables for tracking referrals, bonus scans, and scan events.

- [ ] **Step 2: Implement `src/lib/referralEngine.ts`**
  Implement local and Supabase-synced storage for scan allowances, daily resets, bonus balances, and referral code generation.

- [ ] **Step 3: Verify referral engine functions**
  Ensure allowance calculation correctly resets daily at midnight and seamlessly draws from bonus scans when daily limit is exhausted.

---

### Task 2: High-Fidelity Image Preprocessing for Utmost Accuracy

**Files:**
- Modify: `calorie-app/src/lib/imageUtils.ts`

**Interfaces:**
- Consumes: Image file or camera canvas capture
- Produces: `compressImage(file: File): Promise<string>` with 1600px resolution, 0.85 quality, and EXIF orientation handling.

- [ ] **Step 1: Update compression constants and canvas rendering**
  Update `MAX_DIMENSION = 1600` and `JPEG_QUALITY = 0.85` in `imageUtils.ts`.
- [ ] **Step 2: Add auto-orientation and texture-preserving offscreen canvas draw**
  Ensure aspect ratio and sharpness are retained for fine grain separation.
- [ ] **Step 3: Test image compression utility**
  Validate file size and output base64 validity.

---

### Task 3: Utmost Accuracy Vision Prompt & Calorie Computation Engine

**Files:**
- Modify: `calorie-app/supabase/functions/analyze-meal/index.ts`
- Create: `calorie-app/src/lib/accurateFoodVision.ts`

**Interfaces:**
- Consumes: Compressed base64 meal image, plate size dimension (`small` | `standard` | `large`), and optional hidden fat tags.
- Produces:
  ```ts
  export type AccurateMealItem = {
    name: string;
    estimatedGrams: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    portionMultiplier: number;
    confidence: "high" | "medium" | "low";
  };
  export type AccurateMealResult = {
    items: AccurateMealItem[];
    totals: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
    confidenceScore: number; // 0-100%
    confidenceNote: string;
  };
  ```

- [ ] **Step 1: Enhance Edge Function prompt for volumetric density calculation**
  Update `SYSTEM_PROMPT` in `supabase/functions/analyze-meal/index.ts` to enforce:
  1. Cuisine & cooking technique identification.
  2. Plate reference alignment.
  3. Gram weight estimation from volume and food density.
  4. Precise calorie and macro breakdown.
- [ ] **Step 2: Build `src/lib/accurateFoodVision.ts`**
  Implement client-side analysis pipeline that calls the edge function with fallback to high-precision food density estimation.
- [ ] **Step 3: Add hidden fats and liquid calorie modifiers**
  Include functions to apply oils/ghee (`+45 kcal` per tsp) and dressings to items.

---

### Task 4: Streamlined Pure Camera Viewfinder & Scan Allowance UI

**Files:**
- Modify: `calorie-app/src/pages/ScanMeal.tsx`
- Modify: `calorie-app/src/pages/ScanMeal.css`

**Interfaces:**
- Consumes: Camera stream, file input, `referralEngine.ts` allowance.
- Produces: Streamlined scanner UI without voice or manual search tabs.

- [ ] **Step 1: Remove voice dictation and manual search code**
  Strip `voiceParser`, speech recognition, and food search list elements from `ScanMeal.tsx`.
- [ ] **Step 2: Add in-viewfinder plate reticle and plate size selector**
  Add visual framing ring: "Keep plate centered" + 1-tap size selector (`Small ~18cm`, `Standard ~26cm` [Default], `Large Thali ~32cm`).
- [ ] **Step 3: Add Scan Allowance pill in header**
  Show `⚡ X of 3 Scans Left Today` badge (or `⚡ Unlimited Pro`) and countdown to midnight.
- [ ] **Step 4: Implement Zero-Scans Limit Card**
  When scans reach 0, display clean limit state with buttons to "Invite a Friend (+3 Scans)" and "Upgrade to Pro".

---

### Task 5: High-Accuracy Food & Calorie Results Display

**Files:**
- Modify: `calorie-app/src/pages/ScanMeal.tsx`
- Modify: `calorie-app/src/pages/ScanMeal.css`

**Interfaces:**
- Consumes: `AccurateMealResult`
- Produces: Itemized food breakdown with live gram & multiplier adjusters and 1-tap logging.

- [ ] **Step 1: Build Itemized Food & Calorie Breakdown Card**
  Display detected food names with grams, calories, and macro tags (P/C/F).
- [ ] **Step 2: Implement 1-Tap Portion Multipliers**
  Add interactive `0.75×`, `1×`, `1.25×`, `1.5×` pills per food item with live recalculation of total meal calories.
- [ ] **Step 3: Implement Hidden Fat Quick-Chips**
  Add 1-tap pills: `+1 tsp Ghee (+45 kcal)`, `+1 tbsp Oil (+120 kcal)`, `+Sugar in beverage (+30 kcal)`.
- [ ] **Step 4: Connect Save Meal Action**
  Commit meal log to Supabase `meal_logs` table with all itemized foods, portion multipliers, and accurate totals.

---

### Task 6: Friend Invite & Rewards Hub

**Files:**
- Create: `calorie-app/src/components/InviteModal.tsx`
- Create: `calorie-app/src/components/InviteModal.css`
- Modify: `calorie-app/src/pages/Dashboard.tsx`
- Modify: `calorie-app/src/components/Sidebar.tsx` (or navigation)

**Interfaces:**
- Produces: Modal with user's unique referral code, 1-tap copy, WhatsApp share, and reward ledger.

- [ ] **Step 1: Build `InviteModal.tsx`**
  Show user's invite link (`healthric.app/join?ref=CODE`), "+3 Scans for you, 5 for friend" value proposition, and 1-tap share buttons.
- [ ] **Step 2: Connect Invite Modal to Scan page and Dashboard**
  Allow opening the modal from the scan counter, zero-scans screen, and dashboard.
- [ ] **Step 3: Award daily activity / target bonus**
  In `Dashboard.tsx`, when calorie target or workout is logged, trigger a celebration rewarding +1 bonus scan.

---

### Task 7: Verification & Build Testing

**Files:**
- Test all modified files

- [ ] **Step 1: Compile TypeScript & Vite build**
  Run `npm run build` in `calorie-app` to guarantee zero compile or type errors.
- [ ] **Step 2: Launch browser subagent to verify UX**
  Open `http://localhost:5173/scan`, verify:
  1. Camera viewfinder has reticle and plate size selector.
  2. Voice and manual tabs are completely gone.
  3. Scan counter displays correctly.
  4. Invite modal opens with referral link.
  5. Test scanning a meal photo and verify accuracy card displays food names, calories, grams, and portion multipliers.
