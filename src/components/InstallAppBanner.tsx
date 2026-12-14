import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "healthric_install_dismissed";

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [dismissed, setDismissed] = useState(() => Boolean(localStorage.getItem(DISMISS_KEY)));
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const iosDevice = /iPhone|iPad|iPod/i.test(ua) && !("MSStream" in window);
    setIsIos(iosDevice);

    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

  if (isStandalone || dismissed || (!deferredPrompt && !isIos)) {
    return null;
  }

  function handleDismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      localStorage.setItem(DISMISS_KEY, "1");
    }
    setDeferredPrompt(null);
    setDismissed(true);
  }

  return (
    <div
      role="region"
      aria-label="Add app to home screen"
      style={{
        position: "fixed",
        top: "calc(12px + env(safe-area-inset-top, 0px))",
        left: 16,
        right: 16,
        maxWidth: 480,
        margin: "0 auto",
        background: "#161B22",
        border: "1px solid rgba(229, 169, 60, 0.35)",
        borderRadius: 12,
        padding: "12px 14px",
        color: "#F2EFE9",
        zIndex: 9998,
        boxShadow: "0 10px 28px rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <div style={{ fontSize: "0.84rem", lineHeight: 1.4 }}>
        <strong style={{ display: "block", color: "#E5A93C" }}>Add Healthric to Home Screen</strong>
        <span style={{ color: "#D1D5DB" }}>
          {deferredPrompt
            ? "Optional — launch faster like a mobile app."
            : "Tap Share ↑ then \"Add to Home Screen\"."}
        </span>
      </div>

      <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
        <button
          type="button"
          onClick={handleDismiss}
          style={{
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.2)",
            background: "transparent",
            color: "#D1D5DB",
            fontSize: "0.78rem",
            cursor: "pointer",
          }}
        >
          Not now
        </button>
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "none",
              background: "#E5A93C",
              color: "#0E1117",
              fontWeight: 600,
              fontSize: "0.78rem",
              cursor: "pointer",
            }}
          >
            Add
          </button>
        )}
      </div>
    </div>
  );
}
