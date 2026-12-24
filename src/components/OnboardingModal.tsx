import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";

type GoalPreset = "lose" | "maintain" | "gain";

const PRESETS: Record<
  GoalPreset,
  { label: string; emoji: string; calories: number; protein: number; carbs: number; fat: number; water: number }
> = {
  lose: { label: "Fat Loss", emoji: "🏃", calories: 1650, protein: 110, carbs: 165, fat: 55, water: 8 },
  maintain: { label: "Maintain", emoji: "⚖️", calories: 2000, protein: 90, carbs: 240, fat: 65, water: 8 },
  gain: { label: "Muscle Gain", emoji: "💪", calories: 2500, protein: 140, carbs: 300, fat: 75, water: 10 },
};

const ONBOARDING_KEY = "healthric_onboarding_done";

export default function OnboardingModal() {
  const { session, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<GoalPreset>("maintain");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!session || !profile || profile.role === "professional") return;
    if (localStorage.getItem(`${ONBOARDING_KEY}_${session.user.id}`)) return;
    if (localStorage.getItem("healthric_demo_session")) return;

    supabase
      .from("daily_targets")
      .select("user_id")
      .eq("user_id", session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) setOpen(true);
        else localStorage.setItem(`${ONBOARDING_KEY}_${session.user.id}`, "1");
      });
  }, [session, profile]);

  if (!open || !session) return null;

  const selected = PRESETS[preset];

  async function handleSave() {
    if (!session) return;
    setSaving(true);
    try {
      await supabase.from("daily_targets").upsert(
        {
          user_id: session.user.id,
          calories: selected.calories,
          protein_g: selected.protein,
          carbs_g: selected.carbs,
          fat_g: selected.fat,
          water_glasses: selected.water,
          goal_preset: preset,
          weight_kg: weight ? Number(weight) : null,
          height_cm: height ? Number(height) : null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      localStorage.setItem(`${ONBOARDING_KEY}_${session.user.id}`, "1");
      setOpen(false);
    } finally {
      setSaving(false);
    }
  }

  function handleSkip() {
    if (session) {
      localStorage.setItem(`${ONBOARDING_KEY}_${session.user.id}`, "1");
    }
    setOpen(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalize your nutrition goals"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(11, 20, 16, 0.72)",
        backdropFilter: "blur(6px)",
        zIndex: 9995,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 440,
          background: "var(--surface-1)",
          color: "var(--ink)",
          border: "1px solid var(--surface-border)",
          borderRadius: 20,
          padding: 22,
          boxShadow: "0 24px 48px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--forest-mid, #2D6A4F)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Welcome to Healthric
          </span>
          <h2 style={{ margin: "4px 0 6px", fontSize: "1.35rem" }}>Personalize Your Daily Goals</h2>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--steel)" }}>
            Pick a starting goal—you can fine-tune calories and macros anytime in Goals.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {(Object.keys(PRESETS) as GoalPreset[]).map((key) => {
            const p = PRESETS[key];
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPreset(key)}
                style={{
                  padding: "12px 8px",
                  borderRadius: 12,
                  border: active ? "2px solid #2D6A4F" : "1px solid var(--surface-border)",
                  background: active ? "var(--gold-bg)" : "var(--surface-2)",
                  color: "var(--ink)",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                  fontWeight: 600,
                  fontSize: "0.82rem",
                }}
              >
                <span style={{ fontSize: "1.3rem" }}>{p.emoji}</span>
                <span>{p.label}</span>
                <span style={{ fontSize: "0.72rem", color: "var(--steel)" }}>{p.calories} kcal</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem", color: "var(--steel-dark)" }}>
            Weight (kg, optional)
            <input
              type="number"
              min="25"
              max="300"
              placeholder="e.g. 68"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              style={{
                padding: "9px 10px",
                borderRadius: 10,
                border: "1px solid var(--surface-border)",
                background: "var(--surface-0)",
                color: "var(--ink)",
              }}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem", color: "var(--steel-dark)" }}>
            Height (cm, optional)
            <input
              type="number"
              min="100"
              max="250"
              placeholder="e.g. 172"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              style={{
                padding: "9px 10px",
                borderRadius: 10,
                border: "1px solid var(--surface-border)",
                background: "var(--surface-0)",
                color: "var(--ink)",
              }}
            />
          </label>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={handleSkip}
            style={{
              flex: 1,
              padding: "11px 14px",
              borderRadius: 10,
              border: "1px solid var(--surface-border)",
              background: "transparent",
              color: "var(--steel-dark)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Skip
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            style={{
              flex: 2,
              padding: "11px 14px",
              borderRadius: 10,
              border: "none",
              background: "#1B4332",
              color: "#ECFCCB",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {saving ? "Saving..." : `Save ${selected.calories} kcal Goal`}
          </button>
        </div>
      </div>
    </div>
  );
}
