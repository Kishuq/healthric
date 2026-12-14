import { useEffect, useRef } from "react";
import { useAds } from "../contexts/AdContext";
import "./AdNative.css";

type AdNativeProps = {
  /** Unique slot identifier for tracking */
  slotId: string;
  /** Visual variant */
  variant?: "card" | "compact";
  /** Optional extra class */
  className?: string;
};

/**
 * Native in-feed ad slot.
 * Designed to blend with content lists (meal history, quiz results, etc.)
 * Currently shows a house-ad placeholder.
 *
 * Replace inner content with your ad network's native ad template when ready.
 */
export default function AdNative({
  slotId,
  variant = "card",
  className = "",
}: AdNativeProps) {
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
      className={`ad-native ad-native--${variant} ${className}`}
      data-ad-slot={slotId}
      role="complementary"
      aria-label="Sponsored content"
    >
      <div className="ad-native__inner">
        <div className="ad-native__badge">Sponsored</div>
        <div className="ad-native__body">
          <div className="ad-native__icon">✨</div>
          <div className="ad-native__text">
            <strong>Sponsored Slot</strong>
            <span>Ads keep Healthric 100% free — plug in your ad network here</span>
          </div>
        </div>
      </div>
    </div>
  );
}
