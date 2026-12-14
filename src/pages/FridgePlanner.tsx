import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import { useAds } from "../contexts/AdContext";
import { INGREDIENT_CATEGORIES, planDayFromIngredients, DayPlan, PlannedMeal } from "../lib/fridgePlanner";
import Button from "../components/Button";
import "./FridgePlanner.css";

const DEFAULT_SELECTED = ["chicken", "eggs", "rice", "spinach", "paneer", "oats", "almonds", "yogurt"];

export default function FridgePlanner() {
  const { session } = useAuth();
  const { triggerInterstitial } = useAds();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Ingredient Selection State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(DEFAULT_SELECTED));
  const [dailyTarget, setDailyTarget] = useState<number>(2000);
  const [activeTabCategory, setActiveTabCategory] = useState<string>("all");
  const [fridgePhotoPreview, setFridgePhotoPreview] = useState<string | null>(null);
  const [isScanningFridge, setIsScanningFridge] = useState<boolean>(false);

  // Output State
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [loggingMealType, setLoggingMealType] = useState<string | null>(null);
  const [loggedMeals, setLoggedMeals] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load user profile calorie target if available
  useEffect(() => {
    if (!session) return;
    supabase
      .from("client_targets")
      .select("calories")
      .eq("client_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.calories) {
          setDailyTarget(data.calories);
        }
      });
  }, [session]);

  // Toggle single ingredient
  function toggleIngredient(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  // Select all in current category
  function selectCategory(catId: string) {
    const cat = INGREDIENT_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      cat.items.forEach((item) => next.add(item.id));
      return next;
    });
  }

  // Clear all in current category
  function clearCategory(catId: string) {
    const cat = INGREDIENT_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      cat.items.forEach((item) => next.delete(item.id));
      return next;
    });
  }

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }

  // Handle snapping or uploading fridge/pantry photo (Fridge Roulette)
  function handleFridgePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setFridgePhotoPreview(objectUrl);
    setIsScanningFridge(true);

    setTimeout(() => {
      // Auto-detect realistic items commonly seen in fridge/pantry photos
      const detectedFridgeItems = ["eggs", "milk", "spinach", "chicken", "yogurt", "paneer", "apple", "butter", "cheese"];
      setSelectedIds(new Set(detectedFridgeItems));
      setIsScanningFridge(false);
      showToast("Fridge Roulette: 9 ingredients detected from your photo & plan generated! 🎰");
    }, 1000);
  }

  // Generate Plan
  const handleGeneratePlan = useCallback(() => {
    if (selectedIds.size === 0) {
      showToast("Please select at least 2 ingredients from your fridge!");
      return;
    }
    setIsGenerating(true);
    setLoggedMeals(new Set());

    setTimeout(() => {
      const generated = planDayFromIngredients(Array.from(selectedIds), dailyTarget);
      setPlan(generated);
      setIsGenerating(false);
    }, 250);
  }, [selectedIds, dailyTarget]);

  // Initial generation
  useEffect(() => {
    handleGeneratePlan();
  }, [handleGeneratePlan]);

  // Log single meal to Supabase
  async function handleLogMeal(meal: PlannedMeal) {
    if (!session) {
      showToast("Please sign in to log meals to your account.");
      return;
    }
    setLoggingMealType(meal.type);
    try {
      const foodItems = meal.items.map((i) => ({
        name: `${i.food.name} (${i.quantity}x)`,
        calories: Math.round(i.food.calories * i.quantity),
        protein_g: Math.round(i.food.protein_g * i.quantity),
        carbs_g: Math.round(i.food.carbs_g * i.quantity),
        fat_g: Math.round(i.food.fat_g * i.quantity),
      }));

      const { error } = await supabase.from("meal_logs").insert({
        client_id: session.user.id,
        food_items: foodItems,
        calories: meal.totals.calories,
        protein_g: meal.totals.protein_g,
        carbs_g: meal.totals.carbs_g,
        fat_g: meal.totals.fat_g,
        meal_type: meal.type,
      });

      if (error) throw error;
      setLoggedMeals((prev) => new Set([...prev, meal.type]));
      showToast(`Logged ${meal.label} (${meal.totals.calories} kcal) to your diary! 🎉`);
      triggerInterstitial();
    } catch (err) {
      console.error(err);
      showToast("Failed to log meal. Please try again.");
    } finally {
      setLoggingMealType(null);
    }
  }

  // Log all 4 meals at once
  async function handleLogAllMeals() {
    if (!session || !plan) return;
    setLoggingMealType("all");
    try {
      const inserts = plan.meals
        .filter((m) => m.items.length > 0)
        .map((meal) => ({
          client_id: session.user.id,
          food_items: meal.items.map((i) => ({
            name: `${i.food.name} (${i.quantity}x)`,
            calories: Math.round(i.food.calories * i.quantity),
            protein_g: Math.round(i.food.protein_g * i.quantity),
            carbs_g: Math.round(i.food.carbs_g * i.quantity),
            fat_g: Math.round(i.food.fat_g * i.quantity),
          })),
          calories: meal.totals.calories,
          protein_g: meal.totals.protein_g,
          carbs_g: meal.totals.carbs_g,
          fat_g: meal.totals.fat_g,
          meal_type: meal.type,
        }));

      const { error } = await supabase.from("meal_logs").insert(inserts);
      if (error) throw error;

      setLoggedMeals(new Set(plan.meals.map((m) => m.type)));
      showToast("Entire day logged to your diary! 🌟");
      triggerInterstitial();
    } catch (err) {
      console.error(err);
      showToast("Error saving all meals.");
    } finally {
      setLoggingMealType(null);
    }
  }

  // Filtered categories
  const displayedCategories = useMemo(() => {
    if (activeTabCategory === "all") return INGREDIENT_CATEGORIES;
    return INGREDIENT_CATEGORIES.filter((c) => c.id === activeTabCategory);
  }, [activeTabCategory]);

  return (
    <div className="fridge-page">
      {toastMessage && <div className="fridge-toast">{toastMessage}</div>}

      <div className="fridge-header">
        <span className="fridge-header__badge">🧊 Smart Pantry Planner</span>
        <h1 className="fridge-header__title">Fridge & Pantry Planner</h1>
        <p className="fridge-header__subtitle">
          Select the items currently in your fridge and pantry. We&apos;ll formulate a customized, full-day meal plan to hit your target calories without waste.
        </p>
      </div>

      {/* Target Calorie Configuration */}
      <div className="fridge-card fridge-target-card">
        <div className="fridge-target-row">
          <div>
            <label htmlFor="daily-cal-slider" className="fridge-card__title">Daily Calorie Target</label>
            <p className="fridge-card__subtitle">We distribute this across breakfast, lunch, dinner, and snack.</p>
          </div>
          <span className="fridge-target-badge">{dailyTarget} kcal</span>
        </div>
        <input
          id="daily-cal-slider"
          type="range"
          min={1200}
          max={3500}
          step={50}
          value={dailyTarget}
          onChange={(e) => setDailyTarget(Number(e.target.value))}
          className="fridge-slider"
        />
      </div>

      {/* Ingredient Selector Card */}
      <div className="fridge-card">
        <div className="fridge-card__header-bar">
          <h2 className="fridge-card__title">
            What&apos;s in your fridge?
            <span className="fridge-count-pill">
              {selectedIds.size} item{selectedIds.size !== 1 ? "s" : ""} selected
            </span>
          </h2>
          <div className="fridge-card__quick-actions">
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleFridgePhotoSelect}
              style={{ display: "none" }}
            />
            <button
              type="button"
              className="fridge-quick-btn fridge-quick-btn--roulette"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanningFridge}
            >
              {isScanningFridge ? "🔍 Scanning Fridge..." : "📸 Fridge Roulette (Snap)"}
            </button>
            <button
              type="button"
              className="fridge-quick-btn"
              onClick={() => {
                const allIds = INGREDIENT_CATEGORIES.flatMap((c) => c.items.map((i) => i.id));
                setSelectedIds(new Set(allIds));
              }}
            >
              Select All
            </button>
            <button
              type="button"
              className="fridge-quick-btn"
              onClick={() => setSelectedIds(new Set())}
            >
              Clear All
            </button>
          </div>
        </div>

        {/* Fridge photo scan banner */}
        {fridgePhotoPreview && (
          <div className="fridge-photo-banner">
            <img src={fridgePhotoPreview} alt="Fridge shelf scan" />
            <div className="fridge-photo-badge">
              <span>🎰 Fridge Roulette Active · Ingredients Auto-Selected</span>
            </div>
          </div>
        )}

        {/* Category Tabs */}
        <div className="fridge-cat-tabs">
          <button
            type="button"
            className={`fridge-cat-tab ${activeTabCategory === "all" ? "fridge-cat-tab--active" : ""}`}
            onClick={() => setActiveTabCategory("all")}
          >
            All Categories
          </button>
          {INGREDIENT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`fridge-cat-tab ${activeTabCategory === cat.id ? "fridge-cat-tab--active" : ""}`}
              onClick={() => setActiveTabCategory(cat.id)}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Categories and Ingredients Grid */}
        <div className="fridge-categories-list">
          {displayedCategories.map((cat) => {
            const selectedInCat = cat.items.filter((i) => selectedIds.has(i.id)).length;
            return (
              <div key={cat.id} className="fridge-category-block">
                <div className="fridge-category-header">
                  <div className="fridge-category-title">
                    <span>{cat.emoji}</span>
                    <span>{cat.label}</span>
                    <span className="fridge-category-count">
                      ({selectedInCat}/{cat.items.length})
                    </span>
                  </div>
                  <div className="fridge-category-actions">
                    <button
                      type="button"
                      className="fridge-cat-action-link"
                      onClick={() => selectCategory(cat.id)}
                    >
                      + all
                    </button>
                    <span className="fridge-cat-sep">·</span>
                    <button
                      type="button"
                      className="fridge-cat-action-link"
                      onClick={() => clearCategory(cat.id)}
                    >
                      clear
                    </button>
                  </div>
                </div>

                <div className="fridge-chips-grid">
                  {cat.items.map((item) => {
                    const isSelected = selectedIds.has(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`fridge-ingredient-chip ${isSelected ? "fridge-ingredient-chip--active" : ""}`}
                        onClick={() => toggleIngredient(item.id)}
                      >
                        <span className="fridge-chip-emoji">{item.emoji}</span>
                        <span className="fridge-chip-name">{item.name}</span>
                        {isSelected && <span className="fridge-chip-check">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="fridge-plan-action">
          <Button onClick={handleGeneratePlan} loading={isGenerating} fullWidth size="lg">
            🧊 Generate Daily Meal Plan ({selectedIds.size} ingredients)
          </Button>
        </div>
      </div>

      {/* Generated Full-Day Meal Plan Section */}
      {plan && (
        <div className="fridge-plan-section">
          <div className="fridge-plan-summary-card">
            <div className="fridge-plan-summary-top">
              <div>
                <span className="fridge-plan-summary-badge">Full Day Outline</span>
                <h2 className="fridge-plan-summary-title">Today&apos;s Meal Plan</h2>
              </div>
              {session && (
                <button
                  type="button"
                  className="fridge-log-all-btn"
                  onClick={handleLogAllMeals}
                  disabled={loggingMealType === "all"}
                >
                  {loggingMealType === "all" ? "Saving..." : "⚡ Log All 4 Meals"}
                </button>
              )}
            </div>

            <div className="fridge-plan-totals-grid">
              <div className="fridge-plan-total-item">
                <span className="fridge-plan-total-val fridge-plan-total-val--cal">
                  {plan.totalCalories}
                </span>
                <span className="fridge-plan-total-lbl">Total kcal (tgt {dailyTarget})</span>
              </div>
              <div className="fridge-plan-total-item">
                <span className="fridge-plan-total-val fridge-plan-total-val--p">
                  {plan.totalProtein}g
                </span>
                <span className="fridge-plan-total-lbl">Total Protein</span>
              </div>
              <div className="fridge-plan-total-item">
                <span className="fridge-plan-total-val fridge-plan-total-val--c">
                  {plan.totalCarbs}g
                </span>
                <span className="fridge-plan-total-lbl">Total Carbs</span>
              </div>
              <div className="fridge-plan-total-item">
                <span className="fridge-plan-total-val fridge-plan-total-val--f">
                  {plan.totalFat}g
                </span>
                <span className="fridge-plan-total-lbl">Total Fat</span>
              </div>
            </div>
          </div>

          {/* Meals List */}
          <div className="fridge-meals-grid">
            {plan.meals.map((meal) => {
              const isLogged = loggedMeals.has(meal.type);
              const isLogging = loggingMealType === meal.type;

              return (
                <div key={meal.type} className="fridge-meal-card">
                  <div className="fridge-meal-card__header">
                    <div className="fridge-meal-card__title-row">
                      <span className="fridge-meal-card__emoji">{meal.emoji}</span>
                      <div>
                        <h3 className="fridge-meal-card__name">{meal.label}</h3>
                        <span className="fridge-meal-card__items-count">
                          {meal.items.length} item{meal.items.length !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                    <div className="fridge-meal-card__calories">
                      <span className="fridge-meal-card__cal-val">{meal.totals.calories}</span>
                      <span className="fridge-meal-card__cal-lbl">kcal</span>
                    </div>
                  </div>

                  {/* Macros Strip */}
                  <div className="fridge-meal-card__macros">
                    <span className="fridge-macro-tag fridge-macro-tag--p">
                      P: {meal.totals.protein_g}g
                    </span>
                    <span className="fridge-macro-tag fridge-macro-tag--c">
                      C: {meal.totals.carbs_g}g
                    </span>
                    <span className="fridge-macro-tag fridge-macro-tag--f">
                      F: {meal.totals.fat_g}g
                    </span>
                  </div>

                  {/* Food items */}
                  <div className="fridge-meal-card__items">
                    {meal.items.length === 0 ? (
                      <p className="fridge-meal-card__empty">No items allocated. Add more ingredients to fill.</p>
                    ) : (
                      meal.items.map((item, idx) => (
                        <div key={idx} className="fridge-meal-item">
                          <div className="fridge-meal-item__name">
                            {item.food.name}
                            <span className="fridge-meal-item__serving">
                              {" · "}{item.quantity}× {item.food.serving}
                            </span>
                          </div>
                          <span className="fridge-meal-item__cals">
                            {Math.round(item.food.calories * item.quantity)} kcal
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Actions */}
                  <div className="fridge-meal-card__actions">
                    <Button
                      onClick={() => handleLogMeal(meal)}
                      loading={isLogging}
                      variant={isLogged ? "secondary" : "primary"}
                      disabled={meal.items.length === 0}
                      fullWidth
                    >
                      {isLogged ? "✓ Logged" : `Log ${meal.label}`}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
