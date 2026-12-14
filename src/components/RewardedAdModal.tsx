import { useEffect, useState } from "react";

const REWARDED_AD_DURATION = 10; // seconds to watch before claiming reward

type RewardedAdModalProps = {
  open: boolean;
  onClose: () => void;
  onRewardClaimed: () => Promise<void> | void;
};

/**
 * Rewarded ad overlay: user watches a short ad to earn +1 free AI meal scan.
 * Replace the inner ad slot with your ad network's rewarded video SDK when ready.
 */
export default function RewardedAdModal({
  open,
  onClose,
  onRewardClaimed,
}: RewardedAdModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(REWARDED_AD_DURATION);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    if (!open) {
      setSecondsLeft(REWARDED_AD_DURATION);
      setClaiming(false);
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [open]);

  if (!open) return null;

  const canClaim = secondsLeft <= 0 && !claiming;
  const progressPct = Math.round(
    ((REWARDED_AD_DURATION - secondsLeft) / REWARDED_AD_DURATION) * 100
  );

  async function handleClaim() {
    if (!canClaim) return;
    setClaiming(true);
    try {
      await onRewardClaimed();
      onClose();
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Watch ad for free scan"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.78)",
        backdropFilter: "blur(6px)",
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 400,
          background: "#161B22",
          border: "1px solid rgba(229, 169, 60, 0.35)",
          borderRadius: 16,
          padding: 20,
          color: "#F2EFE9",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.75rem", color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Sponsored Reward
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={claiming}
            style={{
              background: "transparent",
              border: "none",
              color: "#9CA3AF",
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        </div>

        {/* ── Replace with your Ad Provider's Rewarded Video SDK ── */}
        <div
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px dashed rgba(255,255,255,0.16)",
            borderRadius: 12,
            padding: "28px 16px",
          }}
        >
          <div style={{ fontSize: "2.25rem", marginBottom: 8 }}>🎬</div>
          <h3 style={{ margin: "0 0 6px", fontSize: "1.1rem", color: "#E5A93C" }}>
            {canClaim ? "Reward Unlocked! (+1 Scan)" : "Watching Sponsored Ad..."}
          </h3>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "#D1D5DB" }}>
            {canClaim
              ? "Thanks for watching! Tap below to claim +1 free AI meal scan."
              : `Your +1 free AI meal scan unlocks in ${secondsLeft}s`}
          </p>
        </div>

        <div
          style={{
            width: "100%",
            height: 6,
            background: "rgba(255,255,255,0.1)",
            borderRadius: 999,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: "100%",
              background: "#E5A93C",
              transition: "width 0.3s ease",
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleClaim}
          disabled={!canClaim}
          style={{
            width: "100%",
            padding: "12px 16px",
            borderRadius: 10,
            border: "none",
            background: canClaim ? "#E5A93C" : "rgba(255,255,255,0.12)",
            color: canClaim ? "#0E1117" : "#9CA3AF",
            fontWeight: 700,
            fontSize: "0.95rem",
            cursor: canClaim ? "pointer" : "not-allowed",
          }}
        >
          {claiming
            ? "Adding scan..."
            : canClaim
            ? "🎁 Claim +1 Free Scan"
            : `Please wait (${secondsLeft}s)`}
        </button>
      </div>
    </div>
  );
}
