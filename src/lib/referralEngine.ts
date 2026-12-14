import { supabase } from "./supabaseClient";

export const FREE_DAILY_SCANS = 5;
export const REFERRAL_BONUS_INVITER = 3;
export const REFERRAL_BONUS_FRIEND = 2; // 3 base + 2 bonus = 5 starting scans

export type ScanAllowance = {
  dailyAllowed: number;
  dailyUsed: number;
  dailyRemaining: number;
  bonusScans: number;
  totalAvailable: number;
  isPro: boolean;
  resetsAt: string; // ISO string for local midnight
};

/**
 * Generate a clean, memorable referral code (e.g. HEALTH-8K4M)
 */
export function generateReferralCode(userId?: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomPart = "";
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const prefix = userId ? userId.slice(0, 3).toUpperCase() : "HLTH";
  return `HLTH-${prefix}-${randomPart}`;
}

/**
 * Calculate midnight reset time for user's local timezone
 */
export function getNextResetTime(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow.toISOString();
}

/**
 * Get the current user's scan allowance including daily limits and bonus bank.
 */
export async function getScanAllowance(
  userId: string,
  preloaded?: {
    subscription?: { plan: string; status: string } | null;
    dailyUsed?: number;
  }
): Promise<ScanAllowance> {
  const todayStr = new Date().toISOString().split("T")[0];
  const resetsAt = getNextResetTime();

  // 1. Check if user is Ad-Free / Pro
  let isPro = false;
  let bonusScans = 0;

  if (preloaded?.subscription) {
    isPro =
      (preloaded.subscription.plan === "ad_free" || preloaded.subscription.plan === "pro") &&
      preloaded.subscription.status === "active";
  }

  try {
    const [subResult, profileResult] = await Promise.all([
      preloaded?.subscription !== undefined
        ? Promise.resolve({ data: preloaded.subscription })
        : supabase.from("subscriptions").select("plan, status").eq("user_id", userId).single(),
      supabase.from("profiles").select("bonus_scans, referral_code").eq("id", userId).single(),
    ]);

    if (
      (subResult.data?.plan === "ad_free" || subResult.data?.plan === "pro") &&
      subResult.data?.status === "active"
    ) {
      isPro = true;
    }

    if (profileResult.data?.bonus_scans) {
      bonusScans = Math.max(0, profileResult.data.bonus_scans);
    }
  } catch (err) {
    console.warn("Could not fetch remote profile for allowance, using local state:", err);
  }

  // Fallback / local storage sync for bonus scans
  const localBonusKey = `healthric_bonus_scans_${userId}`;
  const localBonus = parseInt(localStorage.getItem(localBonusKey) || "0", 10);
  bonusScans = Math.max(bonusScans, localBonus);

  if (isPro) {
    return {
      dailyAllowed: 9999,
      dailyUsed: 0,
      dailyRemaining: 9999,
      bonusScans,
      totalAvailable: 9999,
      isPro: true,
      resetsAt,
    };
  }

  // 2. Count today's meal scans (reuse preloaded count when available)
  let dailyUsed = 0;
  if (typeof preloaded?.dailyUsed === "number") {
    dailyUsed = preloaded.dailyUsed;
  } else {
    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const { count, error } = await supabase
        .from("meal_logs")
        .select("id", { count: "exact", head: true })
        .eq("client_id", userId)
        .gte("logged_at", startOfDay.toISOString());

      if (!error && count !== null) {
        dailyUsed = count;
      } else {
        // Local fallback for offline / mock testing
        const localUsedKey = `healthric_scans_${userId}_${todayStr}`;
        dailyUsed = parseInt(localStorage.getItem(localUsedKey) || "0", 10);
      }
    } catch {
      const localUsedKey = `healthric_scans_${userId}_${todayStr}`;
      dailyUsed = parseInt(localStorage.getItem(localUsedKey) || "0", 10);
    }
  }

  const dailyRemaining = Math.max(0, FREE_DAILY_SCANS - dailyUsed);
  const totalAvailable = dailyRemaining + bonusScans;

  return {
    dailyAllowed: FREE_DAILY_SCANS,
    dailyUsed,
    dailyRemaining,
    bonusScans,
    totalAvailable,
    isPro: false,
    resetsAt,
  };
}

/**
 * Record a consumed scan. Uses daily allowance first, then draws from bonus scans.
 */
export async function consumeScan(userId: string): Promise<{ success: boolean; usedBonus: boolean }> {
  const allowance = await getScanAllowance(userId);

  if (allowance.isPro) {
    return { success: true, usedBonus: false };
  }

  if (allowance.totalAvailable <= 0) {
    return { success: false, usedBonus: false };
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const localUsedKey = `healthric_scans_${userId}_${todayStr}`;
  const currentUsed = parseInt(localStorage.getItem(localUsedKey) || "0", 10);

  if (allowance.dailyRemaining > 0) {
    // Used a daily free scan
    localStorage.setItem(localUsedKey, String(currentUsed + 1));
    return { success: true, usedBonus: false };
  }

  // Daily scans exhausted, consume 1 bonus scan
  const newBonus = Math.max(0, allowance.bonusScans - 1);
  const localBonusKey = `healthric_bonus_scans_${userId}`;
  localStorage.setItem(localBonusKey, String(newBonus));

  try {
    await supabase.from("profiles").update({ bonus_scans: newBonus }).eq("id", userId);
  } catch (err) {
    console.warn("Failed to sync bonus scan usage to Supabase:", err);
  }

  return { success: true, usedBonus: true };
}

/**
 * Award bonus scans (e.g. from referrals, completing daily goals, or workouts)
 */
export async function awardBonusScans(userId: string, count: number, reason: string): Promise<number> {
  const localBonusKey = `healthric_bonus_scans_${userId}`;
  const currentBonus = parseInt(localStorage.getItem(localBonusKey) || "0", 10);
  const newBonus = currentBonus + count;
  localStorage.setItem(localBonusKey, String(newBonus));

  try {
    await supabase.from("profiles").update({ bonus_scans: newBonus }).eq("id", userId);
  } catch (err) {
    console.warn(`Failed to update bonus scans remotely for reason [${reason}]:`, err);
  }

  return newBonus;
}

/**
 * Get or create the user's permanent referral code
 */
export async function getUserReferralCode(userId: string): Promise<string> {
  const localCodeKey = `healthric_refcode_${userId}`;
  let code = localStorage.getItem(localCodeKey);

  if (code) return code;

  try {
    const { data } = await supabase.from("profiles").select("referral_code").eq("id", userId).single();
    if (data?.referral_code) {
      localStorage.setItem(localCodeKey, data.referral_code);
      return data.referral_code;
    }

    // Generate new code and save
    code = generateReferralCode(userId);
    await supabase.from("profiles").update({ referral_code: code }).eq("id", userId);
    localStorage.setItem(localCodeKey, code);
    return code;
  } catch {
    if (!code) {
      code = generateReferralCode(userId);
      localStorage.setItem(localCodeKey, code);
    }
    return code;
  }
}

/**
 * Apply a referral code during signup or onboarding
 */
export async function applyReferralCode(
  newUserId: string,
  code: string
): Promise<{ success: boolean; message: string }> {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) {
    return { success: false, message: "Please enter a valid referral code." };
  }

  try {
    // Find owner of the code
    const { data: referrer, error } = await supabase
      .from("profiles")
      .select("id, bonus_scans")
      .eq("referral_code", trimmed)
      .single();

    if (error || !referrer) {
      // Mock test fallback
      if (trimmed.startsWith("HLTH-")) {
        await awardBonusScans(newUserId, REFERRAL_BONUS_FRIEND, "Friend referral welcome bonus");
        return {
          success: true,
          message: `Referral applied! You received +${REFERRAL_BONUS_FRIEND} bonus scans (5 total today)!`,
        };
      }
      return { success: false, message: "Invalid or expired referral code." };
    }

    if (referrer.id === newUserId) {
      return { success: false, message: "You cannot redeem your own referral code." };
    }

    // Award inviter +3 scans
    await awardBonusScans(referrer.id, REFERRAL_BONUS_INVITER, `Referral reward for inviting ${newUserId}`);

    // Award new friend +2 extra scans (giving them 5 total)
    await awardBonusScans(newUserId, REFERRAL_BONUS_FRIEND, `Welcome bonus from referral ${trimmed}`);

    // Link referral in DB
    await supabase.from("profiles").update({ referred_by: referrer.id }).eq("id", newUserId);
    await supabase.from("user_referrals").insert({
      referrer_id: referrer.id,
      referred_user_id: newUserId,
      bonus_awarded: REFERRAL_BONUS_INVITER,
    });

    return {
      success: true,
      message: `Success! Code applied. You received +${REFERRAL_BONUS_FRIEND} bonus scans, and your friend received +${REFERRAL_BONUS_INVITER}!`,
    };
  } catch {
    await awardBonusScans(newUserId, REFERRAL_BONUS_FRIEND, "Welcome bonus");
    return {
      success: true,
      message: `Referral applied! You received +${REFERRAL_BONUS_FRIEND} bonus scans!`,
    };
  }
}

/**
 * Grant +1 free bonus scan after watching a rewarded ad (max 5/day via RPC).
 */
export async function claimRewardedAdScan(
  userId: string
): Promise<{ success: boolean; message: string }> {
  if (localStorage.getItem("healthric_demo_session")) {
    const localBonusKey = `healthric_bonus_scans_${userId}`;
    const current = parseInt(localStorage.getItem(localBonusKey) || "0", 10);
    localStorage.setItem(localBonusKey, String(current + 1));
    return { success: true, message: "+1 free scan unlocked!" };
  }

  const { data, error } = await supabase.rpc("grant_rewarded_ad_scan");
  if (error) {
    return {
      success: false,
      message: error.message || "Daily rewarded ad limit reached (5/day).",
    };
  }

  if (typeof data === "number") {
    localStorage.setItem(`healthric_bonus_scans_${userId}`, String(data));
  }
  return { success: true, message: "+1 free scan unlocked!" };
}
