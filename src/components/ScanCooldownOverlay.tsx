import { useEffect, useState } from "react";
import { CooldownState, formatCooldown } from "../lib/scanScheduler";

type ScanCooldownOverlayProps = {
  state: CooldownState | null;
  hasPreservedPhoto: boolean;
  onClose: () => void;
  onReadyToScan: () => void;
};

/**
 * Full-screen responsive waiting & modular ad screen shown between scan sessions
 * or when Groq reports a real rate-limit/cooldown.
 *
 * Replace the marked ad container with Google AdSense / GAM / another supported
 * ad provider SDK when ready. Does not display fake ads or claim ad revenue.
 */
export default function ScanCooldownOverlay({
  state,
  hasPreservedPhoto,
  onClose,
  onReadyToScan,
}: ScanCooldownOverlayProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(state?.cooldownSeconds ?? 0);

  useEffect(() => {
    if (!state || state.quotaExhausted) {
      setSecondsLeft(0);
      return;
    }

    const updateRemaining = () => {
      const targetMs = new Date(state.retryAt).getTime();
      const diff = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
      setSecondsLeft(diff);
      return diff;
    };

    updateRemaining();
    const timer = setInterval(() => {
      const rem = updateRemaining();
      if (rem <= 0) clearInterval(timer);
    }, 500);

    return () => clearInterval(timer);
  }, [state]);

  if (!state) return null;

  const total = Math.max(1, state.cooldownSeconds);
  const ready = !state.quotaExhausted && secondsLeft <= 0;
  const progressPct = state.quotaExhausted
    ? 0
    : Math.min(100, Math.round(((total - secondsLeft) / total) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Preparing your next scan"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(11, 20, 16, 0.88)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 10010,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px 16px calc(20px + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 440,
          background: "var(--surface-1, #122019)",
          color: "var(--ink, #ECF5EE)",
          border: "1px solid var(--surface-border, rgba(163, 230, 53, 0.22))",
          borderRadius: 20,
          padding: 20,
          boxShadow: "0 24px 56px rgba(0,0,0,0.45)",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          textAlign: "center",
        }}
      >
        {/* Top bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--steel, #9BB0A3)",
            }}
          >
            {state.quotaExhausted ? "Daily Quota Reached" : "Smart Scan Scheduler"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close waiting screen"
            style={{
              background: "transparent",
              border: "1px solid var(--surface-border, rgba(255,255,255,0.18))",
              borderRadius: 8,
              color: "var(--ink, #ECF5EE)",
              padding: "4px 10px",
              fontSize: "0.78rem",
              cursor: "pointer",
            }}
          >
            ✕ Close
          </button>
        </div>

        {/* Title & Status */}
        <div>
          <h2 style={{ margin: "2px 0 6px", fontSize: "1.25rem" }}>
            {state.quotaExhausted
              ? "Scanning Temporarily Paused"
              : ready
              ? "Your Next Scan Is Ready!"
              : "Preparing Your Next Scan"}
          </h2>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--steel, #9BB0A3)", lineHeight: 1.5 }}>
            {state.quotaExhausted
              ? "The AI vision provider's daily quota is currently exhausted. A short wait will not reset a daily limit—please try again later or log your meal manually."
              : ready
              ? hasPreservedPhoto
                ? "Cooldown complete! Tap below to analyze your preserved photo."
                : "Cooldown complete! You can scan again now."
              : state.reason === "provider_busy"
              ? `AI vision is temporarily busy. Next request allowed in ${formatCooldown(secondsLeft)}.`
              : `Brief pause between scans to keep AI fast and reliable (${formatCooldown(secondsLeft)} left).`}
          </p>
        </div>

        {/* Modular Ad Integration Slot (no fake ads, no fake revenue claims) */}
        <div
          data-ad-slot="scan-cooldown-interstitial"
          role="complementary"
          aria-label="Advertisement slot"
          style={{
            background: "var(--surface-2, #182A21)",
            border: "1px dashed var(--surface-border, rgba(163, 230, 53, 0.28))",
            borderRadius: 14,
            padding: "26px 16px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--steel, #9BB0A3)" }}>
            Ad Placement Ready
          </span>
          <strong style={{ fontSize: "0.95rem", color: "var(--gold, #A3E635)" }}>
            Sponsor / Ad Network Slot
          </strong>
          <span style={{ fontSize: "0.78rem", color: "var(--steel, #9BB0A3)", maxWidth: 300 }}>
            Connect Google AdSense or Google Ad Manager here to monetize scan wait times.
          </span>
        </div>

        {/* Animated Progress Bar */}
        {!state.quotaExhausted && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div
              style={{
                width: "100%",
                height: 8,
                background: "var(--surface-2, #182A21)",
                borderRadius: 999,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${progressPct}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, #2D6A4F, #84CC16)",
                  transition: "width 0.45s linear",
                }}
              />
            </div>
            {hasPreservedPhoto && (
              <span style={{ fontSize: "0.75rem", color: "var(--green, #6EE7B7)" }}>
                ✓ Your uploaded meal photo is safely preserved.
              </span>
            )}
          </div>
        )}

        {/* Primary Action */}
        {state.quotaExhausted ? (
          <button
            type="button"
            onClick={onClose}
            style={{
              width: "100%",
              padding: "12px 16px",
              borderRadius: 12,
              border: "none",
              background: "#1B4332",
              color: "#ECFCCB",
              fontWeight: 700,
              fontSize: "0.92rem",
              cursor: "pointer",
            }}
          >
            Back to Scanner
          </button>
        ) : (
          <button
            type="button"
            disabled={!ready}
            onClick={onReadyToScan}
            style={{
              width: "100%",
              padding: "12px 16px",
              borderRadius: 12,
              border: "none",
              background: ready ? "#1B4332" : "var(--surface-2, #182A21)",
              color: ready ? "#ECFCCB" : "var(--steel, #9BB0A3)",
              fontWeight: 700,
              fontSize: "0.92rem",
              cursor: ready ? "pointer" : "not-allowed",
            }}
          >
            {ready
              ? hasPreservedPhoto
                ? "Analyze Preserved Photo"
                : "Return to Scanner"
              : `Ready in ${formatCooldown(secondsLeft)}`}
          </button>
        )}
      </div>
    </div>
  );
}
