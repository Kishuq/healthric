import { useEffect, useState } from "react";
import { useAds } from "../contexts/AdContext";
import "./AdInterstitial.css";

const INTERSTITIAL_DURATION = 5; // seconds before user can close

/**
 * Full-screen interstitial ad overlay.
 * Shown between key actions (after scan save, quiz completion, etc.)
 * Currently renders a house ad promoting the ad-free upgrade.
 *
 * Replace the inner content with your ad provider's interstitial SDK
 * when ready. The show/dismiss logic stays the same via AdContext.
 */
export default function AdInterstitial() {
  const { isAdFree, showingInterstitial, dismissInterstitial } = useAds();
  const [countdown, setCountdown] = useState(INTERSTITIAL_DURATION);
  const canClose = countdown <= 0;

  // Reset countdown each time interstitial opens
  useEffect(() => {
    if (!showingInterstitial) {
      setCountdown(INTERSTITIAL_DURATION);
      return;
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showingInterstitial]);

  if (isAdFree || !showingInterstitial) return null;

  return (
    <div className="ad-interstitial-overlay" onClick={canClose ? dismissInterstitial : undefined}>
      <div className="ad-interstitial-card" onClick={(e) => e.stopPropagation()}>
        {/* Close / Skip button */}
        <button
          className={`ad-interstitial-close ${canClose ? "" : "ad-interstitial-close--disabled"}`}
          onClick={canClose ? dismissInterstitial : undefined}
          disabled={!canClose}
          aria-label="Close ad"
        >
          {canClose ? "✕ Close" : `Skip in ${countdown}s`}
        </button>

        {/* ── Ad content — replace with provider SDK ── */}
        <div className="ad-interstitial-content">
          <div className="ad-interstitial-hero-icon">✨</div>
          <h2 className="ad-interstitial-title">Healthric is 100% Free</h2>
          <p className="ad-interstitial-desc">
            Ads help keep AI meal scanning, macro tracking, and meal planning
            completely free for everyone.
          </p>

          <button className="ad-interstitial-cta" onClick={canClose ? dismissInterstitial : undefined} disabled={!canClose}>
            {canClose ? "Continue to App" : `Continue in ${countdown}s`}
          </button>
        </div>

        <div className="ad-interstitial-label">Sponsored</div>
      </div>
    </div>
  );
}
