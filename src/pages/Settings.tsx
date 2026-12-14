import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import Button from "../components/Button";
import "./Settings.css";

export default function Settings() {
  const { profile, signOut } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [businessName, setBusinessName] = useState(profile?.business_name ?? "");
  const [analyticsConsent, setAnalyticsConsent] = useState(
    () => localStorage.getItem("healthric_cookie_consent") === "all"
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? "");
      setBusinessName(profile.business_name ?? "");
      if (!localStorage.getItem("healthric_demo_session")) {
        supabase
          .from("profiles")
          .select("analytics_consent")
          .eq("id", profile.id)
          .single()
          .then(({ data }) => {
            if (typeof data?.analytics_consent === "boolean") {
              setAnalyticsConsent(data.analytics_consent);
            }
          });
      }
    }
  }, [profile]);

  async function handleSave() {
    if (!profile) return;
    setSaving(true);
    try {
      localStorage.setItem("healthric_cookie_consent", analyticsConsent ? "all" : "essential");

      if (localStorage.getItem("healthric_demo_session")) {
        const stored = JSON.parse(localStorage.getItem("healthric_demo_session")!);
        stored.profile = {
          ...stored.profile,
          full_name: fullName.trim() || null,
          business_name: businessName.trim() || null,
        };
        localStorage.setItem("healthric_demo_session", JSON.stringify(stored));
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
        return;
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim() || null,
          business_name: businessName.trim() || null,
          analytics_consent: analyticsConsent,
        })
        .eq("id", profile.id);

      if (error) throw error;
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error("Failed to update profile:", err);
    } finally {
      setSaving(false);
    }
  }

  const initials = fullName
    ? fullName
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  return (
    <div className="settings">
      <div className="settings__header">
        <h1 className="settings__title">Settings</h1>
        <p className="settings__subtitle">Manage your profile and preferences</p>
      </div>

      {/* ── Profile ────────────────────────────────────────── */}
      <div className="settings__section">
        <h2 className="settings__section-title">👤 Profile</h2>
        <div className="settings__card">
          <div className="settings__profile-top">
            <div className="settings__avatar">{initials}</div>
            <div className="settings__profile-info">
              <span className="settings__profile-name">{fullName || "Set your name"}</span>
              <span className="settings__profile-role">
                {profile?.role === "professional" ? "Professional account" : "Personal account"}
              </span>
            </div>
          </div>
          <div className="settings__fields">
            <div className="settings__field">
              <label>Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            {profile?.role === "professional" && (
              <div className="settings__field">
                <label>Business Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Your practice name"
                />
              </div>
            )}
          </div>
        </div>
      </div>



      {/* ── Plan ───────────────────────────────────────────── */}
      <div className="settings__section">
        <h2 className="settings__section-title">🌱 Plan</h2>
        <div className="settings__card">
          <div className="settings__plan">
            <div className="settings__plan-badge">Free</div>
            <div>
              <span className="settings__plan-name">Free (Ad-Supported)</span>
              <span className="settings__plan-desc">
                All nutrition tools included • 5 AI meal scans/day (+ bonus scans via ads &amp; referrals)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Privacy & Cookies ──────────────────────────────── */}
      <div className="settings__section">
        <h2 className="settings__section-title">🍪 Privacy &amp; Insights</h2>
        <div className="settings__card">
          <div className="settings__row">
            <div>
              <span className="settings__row-label">Anonymized Nutrition Insights</span>
              <span className="settings__row-desc">
                Allow de-identified macro trends (50+ user groups, no personal info or photos)
              </span>
            </div>
            <input
              type="checkbox"
              aria-label="Allow anonymized nutrition insights"
              checked={analyticsConsent}
              onChange={(e) => setAnalyticsConsent(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: "var(--gold, #E5A93C)", cursor: "pointer" }}
            />
          </div>
        </div>
      </div>

      {/* ── Account ────────────────────────────────────────── */}
      <div className="settings__section">
        <h2 className="settings__section-title">🔐 Account</h2>
        <div className="settings__card">
          <div className="settings__row">
            <div>
              <span className="settings__row-label">Email</span>
              <span className="settings__row-desc">{profile?.id ? "Managed by Supabase Auth" : "—"}</span>
            </div>
          </div>
          <div className="settings__divider" />
          <button className="settings__danger-btn" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>

      {/* ── Save ───────────────────────────────────────────── */}
      <div className="settings__actions">
        <Button onClick={handleSave} loading={saving} size="lg" fullWidth>
          {saved ? "✓ Saved!" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}
