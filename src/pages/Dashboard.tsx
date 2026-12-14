import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import ProgressRing from "../components/ProgressRing";
import StatCard from "../components/StatCard";
import MealCard from "../components/MealCard";
import CalorieChart from "../components/CalorieChart";
import Button from "../components/Button";
import InviteModal from "../components/InviteModal";
import AdNative from "../components/AdNative";
import { getScanAllowance, ScanAllowance, awardBonusScans } from "../lib/referralEngine";
import "./Dashboard.css";

type MealLog = {
  id: string;
  food_items: { name: string; calories: number; protein_g?: number; carbs_g?: number; fat_g?: number }[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  meal_type: string | null;
  logged_at: string;
};

type UserTargets = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water: number;
};

const DEFAULT_TARGETS: UserTargets = {
  calories: 2000,
  protein: 50,
  carbs: 250,
  fat: 65,
  water: 8,
};

export default function Dashboard() {
  const { session, profile, subscription } = useAuth();
  const navigate = useNavigate();
  const [allMeals, setAllMeals] = useState<MealLog[]>([]);
  const [targets, setTargets] = useState<UserTargets>(DEFAULT_TARGETS);
  const [streak, setStreak] = useState(0);
  const [waterGlasses, setWaterGlasses] = useState(0);
  const [expandedMeal, setExpandedMeal] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [allowance, setAllowance] = useState<ScanAllowance | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    if (session) {
      loadDashboardData();
    }
  }, [session]);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const userId = session!.user.id;

      // ── Single query: all meals from last 30 days ─────────
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      thirtyDaysAgo.setHours(0, 0, 0, 0);

      const [mealsResult, targetsResult, waterResult] = await Promise.all([
        supabase
          .from("meal_logs")
          .select("*")
          .eq("client_id", userId)
          .gte("logged_at", thirtyDaysAgo.toISOString())
          .order("logged_at", { ascending: false }),

        // Load user targets
        supabase
          .from("daily_targets")
          .select("calories, protein_g, carbs_g, fat_g, water_glasses")
          .eq("user_id", userId)
          .single(),

        // Load today's water intake
        supabase
          .from("water_intake")
          .select("glasses")
          .eq("user_id", userId)
          .eq("date", new Date().toISOString().split("T")[0])
          .single(),
      ]);

      const meals = mealsResult.data ?? [];
      setAllMeals(meals);

      // Apply user targets (fallback to defaults)
      if (targetsResult.data && !targetsResult.error) {
        setTargets({
          calories: targetsResult.data.calories ?? DEFAULT_TARGETS.calories,
          protein: targetsResult.data.protein_g ?? DEFAULT_TARGETS.protein,
          carbs: targetsResult.data.carbs_g ?? DEFAULT_TARGETS.carbs,
          fat: targetsResult.data.fat_g ?? DEFAULT_TARGETS.fat,
          water: targetsResult.data.water_glasses ?? DEFAULT_TARGETS.water,
        });
      }

      // Apply water intake
      if (waterResult.data && !waterResult.error) {
        setWaterGlasses(waterResult.data.glasses ?? 0);
      }

      // ── Calculate streak from meals (client-side) ─────────
      let currentStreak = 0;
      const now = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dayStr = d.toISOString().split("T")[0];

        const hasMeal = meals.some((m) => {
          const mealDay = new Date(m.logged_at).toISOString().split("T")[0];
          return mealDay === dayStr;
        });

        if (hasMeal) {
          currentStreak++;
        } else if (i > 0) {
          break;
        }
      }
      setStreak(currentStreak);

      // Load scan allowance (reusing already-fetched subscription and today's meal count)
      const todayStr = now.toISOString().split("T")[0];
      const todayMealCount = meals.filter(
        (m) => new Date(m.logged_at).toISOString().split("T")[0] === todayStr
      ).length;
      const userAllowance = await getScanAllowance(userId, {
        subscription,
        dailyUsed: todayMealCount,
      });
      setAllowance(userAllowance);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  }

  // ── Derived data (computed from allMeals, no extra queries) ──

  const todayMeals = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    return allMeals.filter((m) => {
      const mealDay = new Date(m.logged_at).toISOString().split("T")[0];
      return mealDay === todayStr;
    });
  }, [allMeals]);

  const weeklyData = useMemo(() => {
    const now = new Date();
    const days: { label: string; value: number }[] = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayStr = d.toISOString().split("T")[0];

      const total = allMeals
        .filter((m) => new Date(m.logged_at).toISOString().split("T")[0] === dayStr)
        .reduce((sum, m) => sum + (m.calories ?? 0), 0);

      days.push({ label: dayNames[d.getDay()], value: Math.round(total) });
    }
    return days;
  }, [allMeals]);

  const totals = useMemo(() => {
    return todayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + (m.calories ?? 0),
        protein: acc.protein + (m.protein_g ?? 0),
        carbs: acc.carbs + (m.carbs_g ?? 0),
        fat: acc.fat + (m.fat_g ?? 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [todayMeals]);

  // ── Water intake persistence ──────────────────────────────

  const saveWater = useCallback(
    async (glasses: number) => {
      if (!session) return;
      try {
        const today = new Date().toISOString().split("T")[0];
        await supabase.from("water_intake").upsert(
          {
            user_id: session.user.id,
            date: today,
            glasses,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,date" }
        );
      } catch (err) {
        console.error("Failed to save water intake:", err);
      }
    },
    [session]
  );

  function handleWaterClick(index: number) {
    const newVal = index + 1 === waterGlasses ? index : index + 1;
    setWaterGlasses(newVal);
    saveWater(newVal);
  }

  // ── Meal deletion ─────────────────────────────────────────

  async function handleDeleteMeal(mealId: string) {
    try {
      const { error } = await supabase
        .from("meal_logs")
        .delete()
        .eq("id", mealId)
        .eq("client_id", session!.user.id);

      if (error) throw error;

      // Remove from local state (no re-fetch needed)
      setAllMeals((prev) => prev.filter((m) => m.id !== mealId));
      setExpandedMeal(null);
    } catch (err) {
      console.error("Failed to delete meal:", err);
    }
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  })();

  if (loading) {
    return (
      <div className="dash">
        <div className="dash__loading">
          <div className="dash__skeleton-header">
            <div className="dash__skeleton-greeting">
              <div className="dash__skeleton-line dash__skeleton-line--heading" />
              <div className="dash__skeleton-line dash__skeleton-line--sub" />
            </div>
            <div className="dash__skeleton-line dash__skeleton-line--btn" />
          </div>
          <div className="dash__skeleton-hero">
            <div className="dash__skeleton-ring" />
            <div className="dash__skeleton-cards">
              <div className="dash__skeleton-card" />
              <div className="dash__skeleton-card" />
              <div className="dash__skeleton-card" />
              <div className="dash__skeleton-card" />
            </div>
          </div>
          <div className="dash__skeleton-bar" />
        </div>
      </div>
    );
  }

  return (
    <div className="dash">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="dash__header">
        <div>
          <h1 className="dash__greeting">
            {greeting}, {profile?.full_name?.split(" ")[0] || "there"} 👋
          </h1>
          <p className="dash__date">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="dash__header-actions">
          <Button variant="secondary" onClick={() => setShowInviteModal(true)}>
            🎁 Free Scans {allowance && allowance.bonusScans > 0 ? `(${allowance.bonusScans})` : ""}
          </Button>
          <Button onClick={() => navigate("/app/scan")} size="lg">
            📷 Scan a meal
          </Button>
        </div>
      </div>

      {/* ── Referral & Rewards Banner ── */}
      <div
        className="dash__referral-banner"
        onClick={() => setShowInviteModal(true)}
        style={{
          background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(6, 78, 59, 0.25))",
          border: "1px solid rgba(16, 185, 129, 0.3)",
          borderRadius: "14px",
          padding: "0.85rem 1.25rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
          marginBottom: "1.25rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span style={{ fontSize: "1.6rem" }}>🎁</span>
          <div>
            <strong style={{ color: "#34d399", display: "block", fontSize: "0.92rem" }}>
              Give 5 Free Scans, Get +3 Bonus Scans!
            </strong>
            <span style={{ color: "#9ca3af", fontSize: "0.8rem" }}>
              Invite friends to Healthric and unlock rollover camera scans.
            </span>
          </div>
        </div>
        <span style={{ color: "#34d399", fontWeight: 700, fontSize: "0.85rem" }}>Invite Friends →</span>
      </div>

      {/* ── Main calorie ring + macro stats ──────────────────── */}
      <div className="dash__hero-grid">
        <div className="dash__calorie-card">
          <ProgressRing
            value={Math.round(totals.calories)}
            max={targets.calories}
            size={180}
            strokeWidth={14}
            color="var(--gold)"
            unit="kcal"
            label={`of ${targets.calories}`}
          />
          <div className="dash__calorie-meta">
            <span className="dash__remaining">
              {Math.max(0, targets.calories - Math.round(totals.calories))} kcal remaining
            </span>
          </div>
        </div>

        <div className="dash__macro-grid">
          <StatCard
            icon="🥩"
            label="Protein"
            value={Math.round(totals.protein)}
            unit={`/ ${targets.protein}g`}
            color="blue"
            subtitle={`${Math.round((totals.protein / targets.protein) * 100)}% of daily goal`}
          />
          <StatCard
            icon="🍚"
            label="Carbs"
            value={Math.round(totals.carbs)}
            unit={`/ ${targets.carbs}g`}
            color="orange"
            subtitle={`${Math.round((totals.carbs / targets.carbs) * 100)}% of daily goal`}
          />
          <StatCard
            icon="🥑"
            label="Fat"
            value={Math.round(totals.fat)}
            unit={`/ ${targets.fat}g`}
            color="purple"
            subtitle={`${Math.round((totals.fat / targets.fat) * 100)}% of daily goal`}
          />
          <StatCard
            icon="🔥"
            label="Streak"
            value={streak}
            unit="days"
            color="chili"
            subtitle={streak > 0 ? "Keep it going!" : "Log a meal to start!"}
          />
        </div>
      </div>

      {/* ── Water tracker ───────────────────────────────────── */}
      <div className="dash__section">
        <h2 className="dash__section-title">💧 Water intake</h2>
        <div className="dash__water-card">
          <div className="dash__water-glasses">
            {Array.from({ length: targets.water }).map((_, i) => (
              <button
                key={i}
                className={`dash__water-glass ${i < waterGlasses ? "dash__water-glass--filled" : ""}`}
                onClick={() => handleWaterClick(i)}
                aria-label={`Glass ${i + 1}`}
              >
                💧
              </button>
            ))}
          </div>
          <span className="dash__water-count">
            {waterGlasses} / {targets.water} glasses
          </span>
        </div>
      </div>

      {/* ── Weekly trend ────────────────────────────────────── */}
      <div className="dash__section">
        <h2 className="dash__section-title">📈 This week</h2>
        <div className="dash__chart-card">
          <CalorieChart
            data={weeklyData}
            height={200}
            color="var(--gold)"
            target={targets.calories}
            type="bar"
          />
        </div>
      </div>

      {/* ── Smart Nutrition Tools & Games ─────────────────── */}
      <div className="dash__section">
        <h2 className="dash__section-title">✨ Smart Tools & Games</h2>
        <div className="dash__tools-grid">
          <div className="dash-tool-card" onClick={() => navigate("/app/solver")}>
            <div className="dash-tool-card__icon-wrap dash-tool-card__icon-wrap--gold">
              🎯
            </div>
            <div className="dash-tool-card__content">
              <h3 className="dash-tool-card__title">Macro Meal Solver</h3>
              <p className="dash-tool-card__desc">
                Find combinations to fill your remaining {Math.max(0, targets.calories - Math.round(totals.calories))} kcal budget.
              </p>
            </div>
            <span className="dash-tool-card__arrow">→</span>
          </div>

          <div className="dash-tool-card" onClick={() => navigate("/app/fridge")}>
            <div className="dash-tool-card__icon-wrap dash-tool-card__icon-wrap--blue">
              🧊
            </div>
            <div className="dash-tool-card__content">
              <h3 className="dash-tool-card__title">Fridge & Pantry Planner</h3>
              <p className="dash-tool-card__desc">
                Generate an entire 4-meal plan using what&apos;s already in your kitchen.
              </p>
            </div>
            <span className="dash-tool-card__arrow">→</span>
          </div>

          <div className="dash-tool-card" onClick={() => navigate("/app/menu-scan")}>
            <div className="dash-tool-card__icon-wrap dash-tool-card__icon-wrap--gold">
              📜
            </div>
            <div className="dash-tool-card__content">
              <h3 className="dash-tool-card__title">Menu Pre-Scan</h3>
              <p className="dash-tool-card__desc">
                Scan restaurant paper menus and see macro overlays before ordering.
              </p>
            </div>
            <span className="dash-tool-card__arrow">→</span>
          </div>

          <div className="dash-tool-card" onClick={() => navigate("/app/battles")}>
            <div className="dash-tool-card__icon-wrap dash-tool-card__icon-wrap--red">
              ⚔️
            </div>
            <div className="dash-tool-card__content">
              <h3 className="dash-tool-card__title">Social Calorie Battles</h3>
              <p className="dash-tool-card__desc">
                Challenge friends to 7-day 1v1 duels with custom stakes & macro scores!
              </p>
            </div>
            <span className="dash-tool-card__arrow">→</span>
          </div>

          <div className="dash-tool-card" onClick={() => navigate("/app/quiz")}>
            <div className="dash-tool-card__icon-wrap dash-tool-card__icon-wrap--purple">
              🧠
            </div>
            <div className="dash-tool-card__content">
              <h3 className="dash-tool-card__title">Nutrition & Calorie Quiz</h3>
              <p className="dash-tool-card__desc">
                Play 5-question trivia rounds & test the Smell-O-Vision viral gag!
              </p>
            </div>
            <span className="dash-tool-card__arrow">→</span>
          </div>
        </div>
      </div>

      {/* ── Today's meals ───────────────────────────────────── */}
      <div className="dash__section">
        <div className="dash__section-header">
          <h2 className="dash__section-title">🍽️ Today's meals</h2>
          <span className="dash__meal-count">{todayMeals.length} logged</span>
        </div>

        {todayMeals.length === 0 ? (
          <div className="dash__empty-meals">
            <div className="dash__empty-icon">📷</div>
            <h3>No meals logged today</h3>
            <p>Scan your first meal to start tracking!</p>
            <Button onClick={() => navigate("/app/scan")}>
              Scan a meal
            </Button>
          </div>
        ) : (
          <div className="dash__meals-list">
            {todayMeals.map((meal) => (
              <MealCard
                key={meal.id}
                mealType={meal.meal_type || "snack"}
                time={formatTime(meal.logged_at)}
                items={
                  (meal.food_items ?? []).map((fi: any) => ({
                    name: fi.name,
                    calories: fi.calories ?? 0,
                  }))
                }
                totalCalories={Math.round(meal.calories ?? 0)}
                totalProtein={Math.round(meal.protein_g ?? 0)}
                totalCarbs={Math.round(meal.carbs_g ?? 0)}
                totalFat={Math.round(meal.fat_g ?? 0)}
                expanded={expandedMeal === meal.id}
                onToggle={() =>
                  setExpandedMeal(expandedMeal === meal.id ? null : meal.id)
                }
                onDelete={() => handleDeleteMeal(meal.id)}
              />
            ))}
          </div>
        )}

        {/* In-feed native sponsored recommendation */}
        <AdNative slotId="dashboard-feed" />
      </div>

      {/* ── Invite & Rewards Modal ── */}
      <InviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        onRewardUpdated={loadDashboardData}
      />
    </div>
  );
}
