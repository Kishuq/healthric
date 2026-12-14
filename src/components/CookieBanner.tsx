import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabaseClient";

const CONSENT_KEY = "healthric_cookie_consent";

export default function CookieBanner() {
  const { session } = useAuth();
  const [choice, setChoice] = useState<string | null>(() => localStorage.getItem(CONSENT_KEY));

  if (choice) return null;

  async function handleConsent(value: "essential" | "all") {
    localStorage.setItem(CONSENT_KEY, value);
    setChoice(value);

    if (session && !localStorage.getItem("healthric_demo_session")) {
      await supabase
        .from("profiles")
        .update({ analytics_consent: value === "all" })
        .eq("id", session.user.id);
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Cookie and privacy preferences"
      style={{
        position: "fixed",
        bottom: "calc(76px + env(safe-area-inset-bottom, 0px))",
        left: 16,
        right: 16,
        maxWidth: 540,
        margin: "0 auto",
        background: "#161B22",
        border: "1px solid rgba(229, 169, 60, 0.35)",
        borderRadius: 12,
        padding: "14px 16px",
        color: "#F2EFE9",
        zIndex: 9999,
        boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <p style={{ margin: 0, fontSize: "0.85rem", lineHeight: 1.5, color: "#D1D5DB" }}>
        We use essential cookies for sign-in and preferences. With your permission, we also
        collect anonymized nutrition trends (no personal info or photos).{" "}
        <Link to="/privacy" style={{ color: "#E5A93C" }}>
          Privacy Policy
        </Link>
      </p>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => handleConsent("essential")}
          style={{
            padding: "6px 12px",
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.2)",
            background: "transparent",
            color: "#D1D5DB",
            fontSize: "0.8rem",
            cursor: "pointer",
          }}
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => handleConsent("all")}
          style={{
            padding: "6px 14px",
            borderRadius: 8,
            border: "none",
            background: "#E5A93C",
            color: "#0E1117",
            fontWeight: 600,
            fontSize: "0.8rem",
            cursor: "pointer",
          }}
        >
          Accept All
        </button>
      </div>
    </div>
  );
}
