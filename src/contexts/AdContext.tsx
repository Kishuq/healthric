import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { useAuth } from "./AuthContext";

type AdContextValue = {
  /** True if user is on ad-free plan — hides all ads */
  isAdFree: boolean;
  /** True while an interstitial overlay is being shown */
  showingInterstitial: boolean;
  /** Call this after key actions (scan saved, quiz finished, etc.) to trigger an interstitial */
  triggerInterstitial: () => void;
  /** Dismiss the interstitial (called by the overlay itself or after timeout) */
  dismissInterstitial: () => void;
  /** Track impressions — call when an ad slot renders (for future analytics) */
  trackImpression: (slotId: string) => void;
};

const AdContext = createContext<AdContextValue | undefined>(undefined);

/**
 * AD PROVIDER INTEGRATION NOTES
 * ─────────────────────────────
 * This context is provider-agnostic. The ad components render placeholder
 * slots with data-attributes. When you're ready to integrate a real
 * ad provider (Google AdSense, AdMob, etc.), you have two options:
 *
 * 1. Replace the placeholder <div>s in AdBanner/AdNative with the
 *    provider's script tags or SDK calls.
 * 2. Use the `trackImpression` callback to fire analytics events.
 *
 * The interstitial is a custom overlay — you can either render your own
 * house ads or inject a provider's interstitial SDK here.
 */

export function AdProvider({ children }: { children: ReactNode }) {
  const { subscription } = useAuth();
  const [showingInterstitial, setShowingInterstitial] = useState(false);

  // User is ad-free if they have an active "ad_free" plan
  const isAdFree = subscription?.plan === "ad_free" && subscription?.status === "active";

  const triggerInterstitial = useCallback(() => {
    if (isAdFree) return; // paid users never see interstitials
    setShowingInterstitial(true);
  }, [isAdFree]);

  const dismissInterstitial = useCallback(() => {
    setShowingInterstitial(false);
  }, []);

  const trackImpression = useCallback((slotId: string) => {
    // Future: send to analytics backend
    if (import.meta.env.DEV) {
      console.debug(`[Ad] impression: ${slotId}`);
    }
  }, []);

  return (
    <AdContext.Provider
      value={{
        isAdFree,
        showingInterstitial,
        triggerInterstitial,
        dismissInterstitial,
        trackImpression,
      }}
    >
      {children}
    </AdContext.Provider>
  );
}

export function useAds() {
  const ctx = useContext(AdContext);
  if (!ctx) throw new Error("useAds must be used within AdProvider");
  return ctx;
}
