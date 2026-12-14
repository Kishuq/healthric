import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import Button from "../components/Button";
import "./Goals.css";

type GoalPreset = "lose" | "maintain" | "gain";

const PRESETS: Record<GoalPreset, { calories: number; protein: number; carbs: number; fat: number; label: string; icon: string }> = {
  lose: { calories: 1600, protein: 60, carbs: 180, fat: 50, label: "Weight Loss", icon: "🏃" },
  maintain: { calories: 2000, protein: 50, carbs: 250, fat: 65, label: "Maintenance", icon: "⚖️" },
  gain: { calories: 2500, protein: 80, carbs: 320, fat: 80, label: "Muscle Gain", icon: "💪" },
};

const DEFAULT_TARGETS = {
  calories: 2000,
  protein: 50,
  carbs: 250,
  fat: 65,
  water: 8,
};

export default function Goals() {
  const { profile, session } = useAuth();
  const [activePreset, setActivePreset] = useState<GoalPreset>("maintain");
  const [targets, setTargets] = useState({
    calories: DEFAULT_TARGETS.calories,
    protein: DEFAULT_TARGETS.protein,
    carbs: DEFAULT_TARGETS.carbs,
    fat: DEFAULT_TARGETS.fat,
    water: DEFAULT_TARGETS.water,
  });
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load saved targets from Supabase on mount
  useEffect(() => {
    if (!session) return;
    loadTargets();
  }, [session]);

  async function loadTargets() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("daily_targets")
        .select("*")
        .eq("user_id", session!.user.id)
        .single();

      if (data && !error) {
        setTargets({
          calories: data.calories ?? DEFAULT_TARGETS.calories,
          protein: data.protein_g ?? DEFAULT_TARGETS.protein,
          carbs: data.carbs_g ?? DEFAULT_TARGETS.carbs,
          fat: data.fat_g ?? DEFAULT_TARGETS.fat,
          water: data.water_glasses ?? DEFAULT_TARGETS.water,
        });
        if (data.goal_preset && data.goal_preset in PRESETS) {
          setActivePreset(data.goal_preset as GoalPreset);
        }
        if (data.weight_kg) setWeight(String(data.weight_kg));
        if (data.height_cm) setHeight(String(data.height_cm));
      }
      // If no row exists, defaults are already set
    } catch (err) {
      console.error("Failed to load targets:", err);
    } finally {
      setLoading(false);
    }
  }

  function applyPreset(preset: GoalPreset) {
    setActivePreset(preset);
    const p = PRESETS[preset];
    setTargets((t) => ({
      ...t,
      calories: p.calories,
      protein: p.protein,
      carbs: p.carbs,
      fat: p.fat,
    }));
  }

  async function handleSave() {
    if (!session) return;
    setSaving(true);
    try {
      const payload = {
        user_id: session.user.id,
        calories: targets.calories,
        protein_g: targets.protein,
        carbs_g: targets.carbs,
        fat_g: targets.fat,
        water_glasses: targets.water,
        goal_preset: activePreset,
        weight_kg: weight ? parseFloat(weight) : null,
        height_cm: height ? parseFloat(height) : null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("daily_targets")
        .upsert(payload, { onConflict: "user_id" });

      if (error) throw error;
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error("Failed to save targets:", err);
    } finally {
      setSaving(false);
    }
  }

  const bmi =
    weight && height
      ? (parseFloat(weight) / Math.pow(parseFloat(height) / 100, 2)).toFixed(1)
      : null;

  const bmiCategory = bmi
    ? parseFloat(bmi) < 18.5
      ? "Underweight"
      : parseFloat(bmi) < 25
      ? "Normal"
      : parseFloat(bmi) < 30
      ? "Overweight"
      : "Obese"
    : null;

  const totalMacroPercent = targets.protein * 4 + targets.carbs * 4 + targets.fat * 9;
  const proteinPct = totalMacroPercent ? Math.round((targets.protein * 4 / totalMacroPercent) * 100) : 0;
  const carbsPct = totalMacroPercent ? Math.round((targets.carbs * 4 / totalMacroPercent) * 100) : 0;
  const fatPct = totalMacroPercent ? Math.round((targets.fat * 9 / totalMacroPercent) * 100) : 0;

  if (loading) {
    return (
      <div className="goals">
        <div className="goals__header">
          <h1 className="goals__title">Goals & Targets</h1>
          <p className="goals__subtitle">Loading your targets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="goals">
      <div className="goals__header">
        <h1 className="goals__title">Goals & Targets</h1>
        <p className="goals__subtitle">
          Personalize your nutrition targets for accurate tracking
        </p>
      </div>

      {/* ── Goal presets ───────────────────────────────────── */}
      <div className="goals__section">
        <h2 className="goals__section-title">🎯 Choose your goal</h2>
        <div className="goals__presets">
          {(Object.keys(PRESETS) as GoalPreset[]).map((key) => {
            const p = PRESETS[key];
            return (
              <button
                key={key}
                className={`goals__preset ${activePreset === key ? "goals__preset--active" : ""}`}
                onClick={() => applyPreset(key)}
              >
                <span className="goals__preset-icon">{p.icon}</span>
                <span className="goals__preset-label">{p.label}</span>
                <span className="goals__preset-cal">{p.calories} kcal/day</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Calorie target ─────────────────────────────────── */}
      <div className="goals__section">
        <h2 className="goals__section-title">🔥 Daily calorie target</h2>
        <div className="goals__slider-card">
          <div className="goals__slider-value">{targets.calories} <span>kcal</span></div>
          <input
            type="range"
            className="goals__range"
            min="1000"
            max="4000"
            step="50"
            value={targets.calories}
            onChange={(e) =>
              setTargets((t) => ({ ...t, calories: parseInt(e.target.value) }))
            }
          />
          <div className="goals__range-labels">
            <span>1000</span>
            <span>4000</span>
          </div>
        </div>
      </div>

      {/* ── Macro split ────────────────────────────────────── */}
      <div className="goals__section">
        <h2 className="goals__section-title">📊 Macro breakdown</h2>
        <div className="goals__macro-bar">
          <div className="goals__macro-segment goals__macro-segment--protein" style={{ width: `${proteinPct}%` }}>
            P {proteinPct}%
          </div>
          <div className="goals__macro-segment goals__macro-segment--carbs" style={{ width: `${carbsPct}%` }}>
            C {carbsPct}%
          </div>
          <div className="goals__macro-segment goals__macro-segment--fat" style={{ width: `${fatPct}%` }}>
            F {fatPct}%
          </div>
        </div>
        <div className="goals__macro-inputs">
          <div className="goals__input-group">
            <label>🥩 Protein (g)</label>
            <input
              type="number"
              value={targets.protein}
              onChange={(e) =>
                setTargets((t) => ({ ...t, protein: parseInt(e.target.value) || 0 }))
              }
            />
          </div>
          <div className="goals__input-group">
            <label>🍚 Carbs (g)</label>
            <input
              type="number"
              value={targets.carbs}
              onChange={(e) =>
                setTargets((t) => ({ ...t, carbs: parseInt(e.target.value) || 0 }))
              }
            />
          </div>
          <div className="goals__input-group">
            <label>🥑 Fat (g)</label>
            <input
              type="number"
              value={targets.fat}
              onChange={(e) =>
                setTargets((t) => ({ ...t, fat: parseInt(e.target.value) || 0 }))
              }
            />
          </div>
          <div className="goals__input-group">
            <label>💧 Water (glasses)</label>
            <input
              type="number"
              value={targets.water}
              onChange={(e) =>
                setTargets((t) => ({ ...t, water: parseInt(e.target.value) || 0 }))
              }
            />
          </div>
        </div>
      </div>

      {/* ── BMI Calculator ─────────────────────────────────── */}
      <div className="goals__section">
        <h2 className="goals__section-title">📏 BMI Calculator</h2>
        <div className="goals__bmi-card">
          <div className="goals__bmi-inputs">
            <div className="goals__input-group">
              <label>Weight (kg)</label>
              <input
                type="number"
                placeholder="65"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </div>
            <div className="goals__input-group">
              <label>Height (cm)</label>
              <input
                type="number"
                placeholder="170"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
              />
            </div>
          </div>
          {bmi && (
            <div className="goals__bmi-result">
              <span className="goals__bmi-value">{bmi}</span>
              <span className={`goals__bmi-category goals__bmi-category--${bmiCategory?.toLowerCase()}`}>
                {bmiCategory}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Save ───────────────────────────────────────────── */}
      <div className="goals__actions">
        <Button onClick={handleSave} loading={saving} size="lg" fullWidth>
          {saved ? "✓ Saved!" : "Save targets"}
        </Button>
      </div>
    </div>
  );
}
