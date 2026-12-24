import { useState, useEffect, useMemo } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import MealCard from "../components/MealCard";
import CalorieChart from "../components/CalorieChart";
import AdNative from "../components/AdNative";
import "./History.css";

type MealLog = {
  id: string;
  food_items: { name: string; calories: number }[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  meal_type: string | null;
  logged_at: string;
};

const MEAL_TYPES = ["all", "breakfast", "lunch", "dinner", "snack"];

export default function History() {
  const { session } = useAuth();
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedMeal, setExpandedMeal] = useState<string | null>(null);
  const [filterType, setFilterType] = useState("all");
  const [dateRange, setDateRange] = useState<"week" | "month" | "all">("week");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (session) loadMeals();
  }, [session, dateRange]);

  async function loadMeals() {
    setLoading(true);
    try {
      let query = supabase
        .from("meal_logs")
        .select("*")
        .eq("client_id", session!.user.id)
        .order("logged_at", { ascending: false });

      if (dateRange !== "all") {
        const now = new Date();
        const start = new Date(now);
        if (dateRange === "week") start.setDate(start.getDate() - 7);
        else start.setMonth(start.getMonth() - 1);
        query = query.gte("logged_at", start.toISOString());
      }

      const { data } = await query.limit(100);
      setMeals(data ?? []);
    } catch (err) {
      console.error("Failed to load history:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteMeal(mealId: string) {
    try {
      const { error } = await supabase
        .from("meal_logs")
        .delete()
        .eq("id", mealId)
        .eq("client_id", session!.user.id);

      if (error) throw error;

      // Remove from local state (no re-fetch needed)
      setMeals((prev) => prev.filter((m) => m.id !== mealId));
      setExpandedMeal(null);
    } catch (err) {
      console.error("Failed to delete meal:", err);
    }
  }

  const filteredMeals = useMemo(() => {
    let result = meals;
    if (filterType !== "all") {
      result = result.filter((m) => m.meal_type === filterType);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (m) =>
          (m.food_items ?? []).some((fi: any) =>
            fi.name?.toLowerCase().includes(q)
          )
      );
    }
    return result;
  }, [meals, filterType, searchQuery]);

  // Group meals by date
  const groupedMeals = useMemo(() => {
    const groups: Record<string, MealLog[]> = {};
    for (const meal of filteredMeals) {
      const dateKey = new Date(meal.logged_at).toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(meal);
    }
    return groups;
  }, [filteredMeals]);

  // Chart data — daily totals
  const chartData = useMemo(() => {
    const dailyTotals: Record<string, number> = {};
    for (const meal of meals) {
      const dateKey = new Date(meal.logged_at).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      });
      dailyTotals[dateKey] = (dailyTotals[dateKey] ?? 0) + (meal.calories ?? 0);
    }
    return Object.entries(dailyTotals)
      .map(([label, value]) => ({ label, value: Math.round(value) }))
      .reverse()
      .slice(-14);
  }, [meals]);

  // Summary stats
  const stats = useMemo(() => {
    if (!filteredMeals.length) return null;
    const totalCal = filteredMeals.reduce((s, m) => s + (m.calories ?? 0), 0);
    const totalPro = filteredMeals.reduce((s, m) => s + (m.protein_g ?? 0), 0);
    const days = new Set(
      filteredMeals.map((m) => new Date(m.logged_at).toDateString())
    ).size;
    return {
      totalMeals: filteredMeals.length,
      avgCalories: Math.round(totalCal / days),
      avgProtein: Math.round(totalPro / days),
      daysLogged: days,
    };
  }, [filteredMeals]);

  const weeklyReport = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    const weekMeals = meals.filter((m) => new Date(m.logged_at) >= sevenDaysAgo);
    const days = Math.max(1, new Set(weekMeals.map((m) => new Date(m.logged_at).toDateString())).size);
    const cal = weekMeals.reduce((s, m) => s + (m.calories ?? 0), 0);
    const pro = weekMeals.reduce((s, m) => s + (m.protein_g ?? 0), 0);
    const carbs = weekMeals.reduce((s, m) => s + (m.carbs_g ?? 0), 0);
    const fat = weekMeals.reduce((s, m) => s + (m.fat_g ?? 0), 0);
    return {
      mealsCount: weekMeals.length,
      activeDays: weekMeals.length ? days : 0,
      avgCal: weekMeals.length ? Math.round(cal / days) : 0,
      avgPro: weekMeals.length ? Math.round(pro / days) : 0,
      avgCarbs: weekMeals.length ? Math.round(carbs / days) : 0,
      avgFat: weekMeals.length ? Math.round(fat / days) : 0,
    };
  }, [meals]);

  const progressCalendar = useMemo(() => {
    const dayTotals: Record<string, number> = {};
    for (const m of meals) {
      const k = new Date(m.logged_at).toISOString().split("T")[0];
      dayTotals[k] = (dayTotals[k] ?? 0) + (m.calories ?? 0);
    }
    const cells: { date: string; dayNum: number; calories: number }[] = [];
    const now = new Date();
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      cells.push({ date: key, dayNum: d.getDate(), calories: Math.round(dayTotals[key] ?? 0) });
    }
    return cells;
  }, [meals]);

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  return (
    <div className="history">
      <div className="history__header">
        <h1 className="history__title">Meal History &amp; Reports</h1>
        <p className="history__subtitle">
          Weekly nutrition report, progress calendar, and meal logs
        </p>
      </div>

      {/* ── Weekly Nutrition Report & 28-Day Progress Calendar ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14, marginBottom: 18 }}>
        <div style={{ background: "var(--surface-1)", border: "1px solid var(--surface-border)", borderRadius: 14, padding: 14 }}>
          <strong style={{ display: "block", marginBottom: 8 }}>📊 7-Day Nutrition Report</strong>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: "0.84rem" }}>
            <div style={{ padding: 8, borderRadius: 8, background: "var(--surface-2)" }}>
              <span style={{ display: "block", fontSize: "0.72rem", color: "var(--steel)" }}>Avg Calories/Day</span>
              <strong>{weeklyReport.avgCal} kcal</strong>
            </div>
            <div style={{ padding: 8, borderRadius: 8, background: "var(--surface-2)" }}>
              <span style={{ display: "block", fontSize: "0.72rem", color: "var(--steel)" }}>Active Days</span>
              <strong>{weeklyReport.activeDays} / 7 days</strong>
            </div>
            <div style={{ padding: 8, borderRadius: 8, background: "var(--surface-2)" }}>
              <span style={{ display: "block", fontSize: "0.72rem", color: "var(--steel)" }}>Avg Macros</span>
              <strong>P {weeklyReport.avgPro}g • C {weeklyReport.avgCarbs}g • F {weeklyReport.avgFat}g</strong>
            </div>
            <div style={{ padding: 8, borderRadius: 8, background: "var(--surface-2)" }}>
              <span style={{ display: "block", fontSize: "0.72rem", color: "var(--steel)" }}>Meals Logged</span>
              <strong>{weeklyReport.mealsCount}</strong>
            </div>
          </div>
        </div>

        <div style={{ background: "var(--surface-1)", border: "1px solid var(--surface-border)", borderRadius: 14, padding: 14 }}>
          <strong style={{ display: "block", marginBottom: 8 }}>📅 28-Day Progress Calendar</strong>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
            {progressCalendar.map((c) => {
              const hasLog = c.calories > 0;
              return (
                <div
                  key={c.date}
                  title={`${c.date}: ${c.calories} kcal`}
                  style={{
                    padding: "6px 0",
                    borderRadius: 6,
                    textAlign: "center",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    background: hasLog ? "rgba(45, 106, 79, 0.22)" : "var(--surface-2)",
                    border: hasLog ? "1px solid #2D6A4F" : "1px solid transparent",
                    color: "var(--ink)",
                  }}
                >
                  {c.dayNum}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Filters ────────────────────────────────────────── */}
      <div className="history__filters">
        <div className="history__filter-row">
          <div className="history__date-tabs">
            {(["week", "month", "all"] as const).map((r) => (
              <button
                key={r}
                className={`history__tab ${dateRange === r ? "history__tab--active" : ""}`}
                onClick={() => setDateRange(r)}
              >
                {r === "week" ? "7 days" : r === "month" ? "30 days" : "All time"}
              </button>
            ))}
          </div>
          <input
            className="history__search"
            type="text"
            placeholder="Search food..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="history__type-tabs">
          {MEAL_TYPES.map((t) => (
            <button
              key={t}
              className={`history__type-tab ${filterType === t ? "history__type-tab--active" : ""}`}
              onClick={() => setFilterType(t)}
            >
              {t === "all" ? "All" : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* ── Stats bar ──────────────────────────────────────── */}
      {stats && (
        <div className="history__stats">
          <div className="history__stat">
            <span className="history__stat-value">{stats.totalMeals}</span>
            <span className="history__stat-label">Meals</span>
          </div>
          <div className="history__stat">
            <span className="history__stat-value">{stats.daysLogged}</span>
            <span className="history__stat-label">Days</span>
          </div>
          <div className="history__stat">
            <span className="history__stat-value">{stats.avgCalories}</span>
            <span className="history__stat-label">Avg kcal/day</span>
          </div>
          <div className="history__stat">
            <span className="history__stat-value">{stats.avgProtein}g</span>
            <span className="history__stat-label">Avg protein/day</span>
          </div>
        </div>
      )}

      {/* ── Chart ──────────────────────────────────────────── */}
      {chartData.length > 1 && (
        <div className="history__chart-card">
          <h3 className="history__chart-title">Calorie trend</h3>
          <CalorieChart
            data={chartData}
            height={200}
            color="var(--gold)"
            target={2000}
          />
        </div>
      )}

      {/* ── Meal list ──────────────────────────────────────── */}
      {loading ? (
        <div className="history__loading">
          <div className="dash__loading-spinner" />
          <p>Loading meals...</p>
        </div>
      ) : filteredMeals.length === 0 ? (
        <div className="history__empty">
          <div className="history__empty-icon">📋</div>
          <h3>No meals found</h3>
          <p>
            {searchQuery
              ? `No meals matching "${searchQuery}"`
              : "Start scanning meals to see your history here!"}
          </p>
        </div>
      ) : (
        <div className="history__groups">
          {Object.entries(groupedMeals).map(([date, dateMeals], groupIndex) => (
            <div key={date}>
              {/* Insert native ad after every 2nd day group */}
              {groupIndex > 0 && groupIndex % 2 === 0 && (
                <AdNative slotId={`history-feed-${groupIndex}`} variant="card" />
              )}
              <div className="history__group">
                <h3 className="history__group-date">{date}</h3>
                <div className="history__group-meals">
                  {dateMeals.map((meal) => (
                    <MealCard
                      key={meal.id}
                      mealType={meal.meal_type || "snack"}
                      time={formatTime(meal.logged_at)}
                      items={(meal.food_items ?? []).map((fi: any) => ({
                        name: fi.name,
                        calories: fi.calories ?? 0,
                      }))}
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
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
