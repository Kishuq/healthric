import { useEffect, useRef } from "react";
import { useAds } from "../contexts/AdContext";
import "./AdBanner.css";

type AdBannerProps = {
  /** Unique slot identifier for tracking */
  slotId: string;
  /** Visual size of the banner */
  size?: "small" | "standard" | "large";
  /** Position when used as a sticky banner */
  position?: "top" | "bottom" | "inline";
  /** Optional extra class */
  className?: string;
};

/**
 * Persistent banner ad slot.
 * Renders a provider-agnostic placeholder that you can replace with
 * real ad tags (AdSense, AdMob, etc.) when ready.
 *
 * Usage:
 *   <AdBanner slotId="dashboard-top" position="top" />
 *   <AdBanner slotId="history-inline" position="inline" size="small" />
 */
export default function AdBanner({
  slotId,
  size = "standard",
  position = "inline",
  className = "",
}: AdBannerProps) {
  const { isAdFree, trackImpression } = useAds();
  const tracked = useRef(false);

  useEffect(() => {
    if (!isAdFree && !tracked.current) {
      trackImpression(slotId);
      tracked.current = true;
    }
  }, [isAdFree, slotId, trackImpression]);

  if (isAdFree) return null;

  return (
    <div
      className={`ad-banner ad-banner--${size} ad-banner--${position} ${className}`}
      data-ad-slot={slotId}
      data-ad-size={size}
      role="complementary"
      aria-label="Advertisement"
    >
      {/* ── Replace this placeholder with your ad provider's tag ── */}
      <div className="ad-banner__placeholder">
        <div className="ad-banner__label">Ad</div>
        <div className="ad-banner__content">
          <div className="ad-banner__promo">
            <span className="ad-banner__promo-icon">✨</span>
            <div className="ad-banner__promo-text">
              <strong>Healthric — 100% Free Nutrition Tracking</strong>
              <span>Supported by ads so every feature stays free</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
