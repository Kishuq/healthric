import { supabase } from "./supabaseClient";

export type CooldownReason = "spacing" | "provider_busy" | "daily_quota";

export type CooldownState = {
  reason: CooldownReason;
  cooldownSeconds: number;
  retryAt: string;
  quotaExhausted: boolean;
  message: string;
};

export class ScanCooldownError extends Error {
  reason: CooldownReason;
  cooldownSeconds: number;
  retryAt: string;
  quotaExhausted: boolean;

  constructor(state: CooldownState) {
    super(state.message);
    this.name = "ScanCooldownError";
    this.reason = state.reason;
    this.cooldownSeconds = state.cooldownSeconds;
    this.retryAt = state.retryAt;
    this.quotaExhausted = state.quotaExhausted;
  }
}

/**
 * Fetch the user's real backend cooldown from Supabase so refreshing or
 * opening multiple tabs cannot bypass scheduling limits.
 */
export async function fetchServerCooldownState(userId: string): Promise<CooldownState | null> {
  if (!userId || userId === "guest" || localStorage.getItem("healthric_demo_session")) {
    return null;
  }

  try {
    const { data, error } = await supabase
      .from("scan_cooldowns")
      .select("next_allowed_at, cooldown_reason")
      .eq("user_id", userId)
      .maybeSingle();

    if (error || !data?.next_allowed_at) return null;

    const nextMs = new Date(data.next_allowed_at).getTime();
    const diffSec = Math.ceil((nextMs - Date.now()) / 1000);
    if (diffSec <= 0) return null;

    const reason: CooldownReason =
      data.cooldown_reason === "provider_backoff" ? "provider_busy" : "spacing";

    return {
      reason,
      cooldownSeconds: diffSec,
      retryAt: data.next_allowed_at,
      quotaExhausted: false,
      message: `Preparing your next scan. Ready in ${formatCooldown(diffSec)}.`,
    };
  } catch {
    return null;
  }
}

export function formatCooldown(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}
