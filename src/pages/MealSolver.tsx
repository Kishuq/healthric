import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import { useAds } from "../contexts/AdContext";
import { getAllFoods } from "../lib/nutritionDb";
import { solveMeal, getCuisines, MealCombo, MealTargets } from "../lib/mealSolver";
import Button from "../components/Button";
import "./MealSolver.css";

type Preset = {
  label: string;
  emoji: string;
  targets: MealTargets;
};

const PRESETS: Preset[] = [
  { label: "High Protein Lunch", emoji: "🏋️", targets: { calories: 600, protein_g: 45, carbs_g: 50, fat_g: 15 } },
  { label: "Balanced Dinner", emoji: "⚖️", targets: { calories: 650, protein_g: 35, carbs_g: 70, fat_g: 20 } },
  { label: "Post-Workout Snack", emoji: "⚡", targets: { calories: 300, protein_g: 25, carbs_g: 30, fat_g: 5 } },
  { label: "Keto / Low-Carb", emoji: "🥑", targets: { calories: 500, protein_g: 35, carbs_g: 10, fat_g: 32 } },
  { label: "Light Snack", emoji: "🍎", targets: { calories: 200, protein_g: 10, carbs_g: 25, fat_g: 5 } },
];

export default function MealSolver() {
  const { session } = useAuth();
  const { triggerInterstitial } = useAds();
  const allFoods = useMemo(() => getAllFoods(), []);
  const availableCuisines = useMemo(() => ["all", ...getCuisines(allFoods)], [allFoods]);

  // Form State
  const [calories, setCalories] = useState<number>(550);
  const [protein, setProtein] = useState<number>(35);
  const [carbs, setCarbs] = useState<number>(50);
  const [fat, setFat] = useState<number>(18);
  const [selectedCuisine, setSelectedCuisine] = useState<string>("all");
  const [maxItems, setMaxItems] = useState<number>(3);
  const [mealType, setMealType] = useState<string>("lunch");

  // Output State
  const [results, setResults] = useState<MealCombo[]>([]);
  const [solved, setSolved] = useState<boolean>(false);
  const [isSolving, setIsSolving] = useState<boolean>(false);
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [loggedComboKey, setLoggedComboKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Autofill daily remaining budget
  const handleAutofillRemaining = useCallback(async () => {
    if (!session) return;
    try {
      // 1. Get targets from daily_targets
      const { data: targetData } = await supabase
        .from("daily_targets")
        .select("calories, protein_g, carbs_g, fat_g")
        .eq("user_id", session.user.id)
        .maybeSingle();

      const userTarget = targetData
        ? {
            calories: targetData.calories ?? 2000,
            protein: targetData.protein_g ?? 60,
            carbs: targetData.carbs_g ?? 250,
            fat: targetData.fat_g ?? 65,
          }
        : { calories: 2000, protein: 60, carbs: 250, fat: 65 };

      // 2. Get today's intake
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: meals } = await supabase
        .from("meal_logs")
        .select("calories, protein_g, carbs_g, fat_g")
        .eq("client_id", session.user.id)
        .gte("logged_at", today.toISOString());

      const consumed = (meals || []).reduce(
        (acc, m) => ({
          cal: acc.cal + (m.calories || 0),
          p: acc.p + (m.protein_g || 0),
          c: acc.c + (m.carbs_g || 0),
          f: acc.f + (m.fat_g || 0),
        }),
        { cal: 0, p: 0, c: 0, f: 0 }
      );

      const remCal = Math.max(150, Math.round(userTarget.calories - consumed.cal));
      const remP = Math.max(5, Math.round(userTarget.protein - consumed.p));
      const remC = Math.max(10, Math.round(userTarget.carbs - consumed.c));
      const remF = Math.max(5, Math.round(userTarget.fat - consumed.f));

      setCalories(remCal);
      setProtein(remP);
      setCarbs(remC);
      setFat(remF);
      showToast(`Autofilled with your remaining budget: ${remCal} kcal!`);
    } catch {
      showToast("Unable to load targets. Using current values.");
    }
  }, [session]);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }

  function applyPreset(preset: Preset) {
    setCalories(preset.targets.calories);
    setProtein(preset.targets.protein_g || 30);
    setCarbs(preset.targets.carbs_g || 50);
    setFat(preset.targets.fat_g || 15);
  }

  const runSolver = useCallback(() => {
    setIsSolving(true);
    setLoggedComboKey(null);

    // Short timeout to create smooth UI transition feel
    setTimeout(() => {
      const targets: MealTargets = {
        calories,
        protein_g: protein,
        carbs_g: carbs,
        fat_g: fat,
      };

      const combos = solveMeal(allFoods, targets, selectedCuisine, maxItems, 3);
      setResults(combos);
      setSolved(true);
      setIsSolving(false);
    }, 250);
  }, [allFoods, calories, protein, carbs, fat, selectedCuisine, maxItems]);

  // Initial solve on mount
  useEffect(() => {
    runSolver();
  }, [runSolver]);

  // Log meal to Supabase
  async function handleLogMeal(combo: MealCombo, comboKey: string) {
    if (!session) {
      showToast("Please log in to save meals to your log.");
      return;
    }
    setLoggingId(comboKey);
    try {
      const foodItems = combo.items.map((i) => ({
        name: `${i.food.name} (${i.quantity}x)`,
        calories: Math.round(i.food.calories * i.quantity),
        protein_g: Math.round(i.food.protein_g * i.quantity),
        carbs_g: Math.round(i.food.carbs_g * i.quantity),
        fat_g: Math.round(i.food.fat_g * i.quantity),
      }));

      const { error } = await supabase.from("meal_logs").insert({
        client_id: session.user.id,
        food_items: foodItems,
        calories: combo.totals.calories,
        protein_g: combo.totals.protein_g,
        carbs_g: combo.totals.carbs_g,
        fat_g: combo.totals.fat_g,
        meal_type: mealType,
      });

      if (error) throw error;
      setLoggedComboKey(comboKey);
      showToast(`Saved "${combo.name}" to your ${mealType} log! 🎉`);
      triggerInterstitial();
    } catch (err) {
      console.error(err);
      showToast("Failed to save meal. Please try again.");
    } finally {
      setLoggingId(null);
    }
  }

  return (
    <div className="solver-page">
      {toastMessage && <div className="solver-toast">{toastMessage}</div>}

      <div className="solver-header">
        <span className="solver-header__badge">🎯 Smart Nutrition Engine</span>
        <h1 className="solver-header__title">Macro Meal Solver</h1>
        <p className="solver-header__subtitle">
          Input your target calories & macros. The solver automatically designs optimal meal combinations from our database.
        </p>
      </div>

      {/* Preset Buttons */}
      <div className="solver-presets">
        <span className="solver-presets__label">Popular targets:</span>
        <div className="solver-presets__list">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="solver-preset-chip"
              onClick={() => applyPreset(p)}
            >
              <span>{p.emoji}</span>
              <span>{p.label}</span>
            </button>
          ))}
          {session && (
            <button
              type="button"
              className="solver-preset-chip solver-preset-chip--autofill"
              onClick={handleAutofillRemaining}
            >
              <span>⚡</span>
              <span>Remaining Today</span>
            </button>
          )}
        </div>
      </div>

      {/* Targets Configuration Form */}
      <div className="solver-card">
        <h2 className="solver-card__title">Set Your Targets</h2>

        <div className="solver-inputs-grid">
          {/* Calories */}
          <div className="solver-input-group solver-input-group--full">
            <div className="solver-input-header">
              <label htmlFor="target-calories">Target Calories</label>
              <span className="solver-input-val solver-input-val--cal">{calories} kcal</span>
            </div>
            <input
              id="target-calories"
              type="range"
              min={150}
              max={1400}
              step={25}
              value={calories}
              onChange={(e) => setCalories(Number(e.target.value))}
              className="solver-slider"
            />
          </div>

          {/* Protein */}
          <div className="solver-input-group">
            <div className="solver-input-header">
              <label htmlFor="target-protein">Protein</label>
              <span className="solver-input-val solver-input-val--p">{protein}g</span>
            </div>
            <input
              id="target-protein"
              type="number"
              min={0}
              max={150}
              value={protein}
              onChange={(e) => setProtein(Math.max(0, Number(e.target.value)))}
              className="solver-num-input"
            />
          </div>

          {/* Carbs */}
          <div className="solver-input-group">
            <div className="solver-input-header">
              <label htmlFor="target-carbs">Carbs</label>
              <span className="solver-input-val solver-input-val--c">{carbs}g</span>
            </div>
            <input
              id="target-carbs"
              type="number"
              min={0}
              max={250}
              value={carbs}
              onChange={(e) => setCarbs(Math.max(0, Number(e.target.value)))}
              className="solver-num-input"
            />
          </div>

          {/* Fat */}
          <div className="solver-input-group">
            <div className="solver-input-header">
              <label htmlFor="target-fat">Fat</label>
              <span className="solver-input-val solver-input-val--f">{fat}g</span>
            </div>
            <input
              id="target-fat"
              type="number"
              min={0}
              max={100}
              value={fat}
              onChange={(e) => setFat(Math.max(0, Number(e.target.value)))}
              className="solver-num-input"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="solver-filters-grid">
          <div className="solver-filter-item">
            <label className="solver-filter-label" htmlFor="solver-cuisine-select">Cuisine Style</label>
            <select
              id="solver-cuisine-select"
              className="solver-select"
              value={selectedCuisine}
              onChange={(e) => setSelectedCuisine(e.target.value)}
            >
              {availableCuisines.map((c) => (
                <option key={c} value={c}>
                  {c === "all" ? "🌐 Any Cuisine" : `🍽️ ${c}`}
                </option>
              ))}
            </select>
          </div>

          <div className="solver-filter-item">
            <label className="solver-filter-label" htmlFor="solver-meal-type-select">Meal Category</label>
            <select
              id="solver-meal-type-select"
              className="solver-select"
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
            >
              <option value="breakfast">🌅 Breakfast</option>
              <option value="lunch">☀️ Lunch</option>
              <option value="dinner">🌙 Dinner</option>
              <option value="snack">🍪 Snack</option>
            </select>
          </div>

          <div className="solver-filter-item">
            <span className="solver-filter-label">Max Items</span>
            <div className="solver-pill-group">
              {[2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`solver-pill-btn ${maxItems === n ? "solver-pill-btn--active" : ""}`}
                  onClick={() => setMaxItems(n)}
                >
                  {n} items
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="solver-actions">
          <Button onClick={runSolver} loading={isSolving} fullWidth size="lg">
            ⚡ Solve Combinations
          </Button>
        </div>
      </div>

      {/* Results Section */}
      <div className="solver-results-section">
        <div className="solver-results-header">
          <h2 className="solver-results-title">
            <span>✨ Generated Meal Combinations</span>
            {results.length > 0 && <span className="solver-results-count">({results.length} options)</span>}
          </h2>
          <button
            type="button"
            className="solver-reroll-btn"
            onClick={runSolver}
            disabled={isSolving}
          >
            🎲 Shuffle Combinations
          </button>
        </div>

        {results.length === 0 && solved && (
          <div className="solver-empty">
            <span className="solver-empty__icon">🔍</span>
            <p className="solver-empty__text">No combinations found matching those exact targets.</p>
            <p className="solver-empty__sub">Try switching cuisine to "Any" or increasing max items to 4.</p>
          </div>
        )}

        <div className="solver-combos-grid">
          {results.map((combo, idx) => {
            const comboKey = `${combo.name}-${idx}`;
            const isLogged = loggedComboKey === comboKey;
            const isLogging = loggingId === comboKey;

            return (
              <div key={comboKey} className="solver-combo-card">
                <div className="solver-combo-card__top">
                  <div>
                    <h3 className="solver-combo-card__name">{combo.name}</h3>
                    <div className="solver-combo-card__meta">
                      {combo.items.length} ingredients · {mealType}
                    </div>
                  </div>
                  <div className="solver-combo-score">
                    <span className="solver-combo-score__val">{combo.score}%</span>
                    <span className="solver-combo-score__label">Target Match</span>
                  </div>
                </div>

                {/* Macro summary pills */}
                <div className="solver-combo-macros">
                  <div className="solver-macro-stat">
                    <span className="solver-macro-stat__val solver-macro-stat__val--cal">
                      {combo.totals.calories}
                    </span>
                    <span className="solver-macro-stat__label">kcal (tgt {calories})</span>
                  </div>
                  <div className="solver-macro-stat">
                    <span className="solver-macro-stat__val solver-macro-stat__val--p">
                      {combo.totals.protein_g}g
                    </span>
                    <span className="solver-macro-stat__label">Protein</span>
                  </div>
                  <div className="solver-macro-stat">
                    <span className="solver-macro-stat__val solver-macro-stat__val--c">
                      {combo.totals.carbs_g}g
                    </span>
                    <span className="solver-macro-stat__label">Carbs</span>
                  </div>
                  <div className="solver-macro-stat">
                    <span className="solver-macro-stat__val solver-macro-stat__val--f">
                      {combo.totals.fat_g}g
                    </span>
                    <span className="solver-macro-stat__label">Fat</span>
                  </div>
                </div>

                {/* Items breakdown */}
                <div className="solver-combo-items">
                  <span className="solver-combo-items__title">Included Foods:</span>
                  <div className="solver-combo-items__list">
                    {combo.items.map((item, i) => (
                      <div key={i} className="solver-combo-item">
                        <div className="solver-combo-item__info">
                          <span className="solver-combo-item__name">{item.food.name}</span>
                          <span className="solver-combo-item__serving">
                            {item.quantity}× {item.food.serving}
                          </span>
                        </div>
                        <span className="solver-combo-item__cals">
                          {Math.round(item.food.calories * item.quantity)} kcal
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action button */}
                <div className="solver-combo-card__actions">
                  <Button
                    onClick={() => handleLogMeal(combo, comboKey)}
                    loading={isLogging}
                    variant={isLogged ? "secondary" : "primary"}
                    fullWidth
                  >
                    {isLogged ? "✓ Saved to Meal Log" : "💾 Log This Meal"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
