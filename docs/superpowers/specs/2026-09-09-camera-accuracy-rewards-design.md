# High-Accuracy Camera Food & Calorie Scanner with Free Tier Limits and Referral Rewards

## 1. Overview
This specification defines the transformation of the meal scanning experience into a high-precision visual AI system. It eliminates legacy voice and manual search features from the scanner to deliver an effortless camera-first experience, establishes a free-tier scan limit (3 scans/day), introduces an invite-a-friend referral reward engine (+3 bonus scans), and equips the camera with utmost food recognition and calorie accuracy.

---

## 2. Architecture & Key Modules

### 2.1 Pure Camera Flow (Removal of Voice & Manual Search)
- **Elimination of Legacy Inputs:** Remove speech recognition listeners (`voiceParser.ts`), microphone permissions, and manual food search tables from `ScanMeal.tsx`.
- **Single-Purpose Camera UX:**
  - Live Viewfinder with responsive camera switch (Environment / User).
  - High-res photo gallery upload alternative.
  - Plate framing guide overlay with 1-tap plate size reference selector (`Quarter Plate ~18cm`, `Standard Dinner ~26cm` [Default], `Large Thali/Platter ~32cm`).

### 2.2 Ultra-Accuracy Scanning Engine
1. **High-Fidelity Visual Preprocessing (`imageUtils.ts`):**
   - Max dimension raised to `1600px`.
   - Compression quality raised from `0.70` to `0.85` JPEG to preserve food surface textures, grain separation, and cooking sheen.
   - Automatic EXIF orientation normalization.
2. **Volumetric Density & Macro Prompting (`analyze-meal/index.ts`):**
   - Chain-of-thought estimation:
     1. Estimate plate coverage % and vertical mound depth against plate size reference.
     2. Convert volume to net weight in grams using food density (g/cm³).
     3. Identify cooking medium and preparation method (steamed, grilled, oil-tempered, deep-fried).
     4. Calculate exact calories, protein, carbs, and fat from gram weights.
3. **Instant Display & Fine-Tuning UI:**
   - **Food Item Pinpoints:** Explicit name for each identified item (cuisine-specific, e.g. "Dal Makhani", "Tandoori Roti", "Steamed Basmati Rice").
   - **Calories & Macros per Item:** Display item calorie count, grams, and macros.
   - **Interactive Portion Adjuster:** 1-tap multipliers (`0.75×`, `1×`, `1.25×`, `1.5×`, or `±25g`) recalculate total calories live.
   - **Invisible Calorie Quick-Chips:** Single-tap additions for hidden fats (`+1 tsp Ghee/Oil: +45 kcal`, `+1 tbsp Oil: +120 kcal`, `+Sugar in beverage: +30 kcal`).
   - **Accuracy Confidence Badge:** Overall confidence note and percentage estimate.

### 2.3 Free Tier Daily Scan Limit
- **Daily Allowance:** Free tier users receive 3 free AI camera scans per calendar day (resets at midnight local time). Pro users have unlimited scans.
- **Top Header Status Badge:**
  - Real-time display: `⚡ X of 3 Scans Left Today` (or `⚡ Unlimited (Pro)`).
- **Zero-Scan Screen:**
  - When scans reach 0, camera capture is locked behind an actionable card:
    1. **Invite a Friend** → Earn +3 Bonus Scans immediately when they join.
    2. **Hit Daily Calorie/Activity Goal** → Earn +1 Rollover Scan.
    3. **Upgrade to Pro** → Unlimited scans.

### 2.4 Reward & Friend Referral Engine
- **Unique Referral Code & Link:** Every user receives an auto-generated referral code (e.g., `HEALTHRIC-7X9Q`) and a 1-tap share link (WhatsApp, Twitter, Clipboard).
- **Referral Rewards:**
  - **Inviter:** Receives **+3 Bonus Scans** credited to their account upon friend registration.
  - **Friend (New User):** Receives **5 initial scans** for their first day (welcome bonus).
- **Bonus Scan Bank:**
  - Bonus scans are stored in user balance and never expire.
  - When daily 3 scans are exhausted, the app seamlessly consumes from the bonus scan bank.
- **Activity & Goal Rewards:**
  - Logging an activity or maintaining calories within target awards +1 bonus scan credit or flex calorie buffer.

---

## 3. Data Model & Schema

```sql
-- Track user scan allowance and bonus balances
alter table profiles 
  add column if not exists referral_code text unique,
  add column if not exists referred_by uuid references profiles(id),
  add column if not exists bonus_scans int default 0;

-- Track referral events
create table if not exists user_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references profiles(id) on delete cascade,
  referred_user_id uuid not null references profiles(id) on delete cascade,
  bonus_awarded int not null default 3,
  created_at timestamptz default now(),
  unique(referrer_id, referred_user_id)
);
```

---

## 4. Verification & Testing Plan
1. **Camera UI Verification:**
   - Confirm voice dictation and manual search components are completely removed.
   - Test camera live feed, photo upload, and framing reticle.
2. **Scan Result & Accuracy Test:**
   - Scan test meal images and verify:
     - Clear item names are displayed.
     - Accurate calories and grams are calculated.
     - 1-tap portion multipliers (`0.75x`, `1.25x`) recalculate live totals.
     - Hidden calorie quick-chips correctly augment total calories.
3. **Scan Limit Enforcement:**
   - Verify scan counter decrements on each successful scan.
   - Verify zero-scan screen triggers when 3 scans are completed.
   - Verify bonus scans are consumed when daily scans hit 0.
4. **Referral Flow Test:**
   - Generate referral link and copy to clipboard.
   - Simulate referral redemption and verify +3 bonus scans credited to inviter.
