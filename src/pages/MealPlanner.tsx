import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import Button from "../components/Button";

type MealSlot = {
  type: "breakfast" | "lunch" | "dinner" | "snack";
  label: string;
  items: string[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  groceries: string[];
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const BASE_PLANS: MealSlot[][] = [
  [
    { type: "breakfast", label: "Poha + Boiled Eggs / Sprouts", items: ["Poha", "Sprouts Chaat"], calories: 400, protein_g: 15, carbs_g: 66, fat_g: 9, groceries: ["Flattened rice (Poha)", "Moong sprouts", "Peanuts", "Onion"] },
    { type: "lunch", label: "2 Roti + Dal Tadka + Curd", items: ["Roti / Chapati (2)", "Dal (Lentil Curry)", "Curd"], calories: 520, protein_g: 27, carbs_g: 73, fat_g: 11, groceries: ["Whole wheat atta", "Toor/Moong dal", "Fresh curd"] },
    { type: "snack", label: "Roasted Makhana + Chai", items: ["Roasted Makhana", "Chai"], calories: 200, protein_g: 6, carbs_g: 30, fat_g: 4, groceries: ["Makhana (Fox nuts)", "Milk", "Tea leaves"] },
    { type: "dinner", label: "Palak Paneer + 2 Phulkas", items: ["Palak Paneer", "Roti / Chapati (2)"], calories: 520, protein_g: 21, carbs_g: 50, fat_g: 24, groceries: ["Fresh spinach (Palak)", "Paneer", "Tomatoes"] },
  ],
  [
    { type: "breakfast", label: "Moong Dal Chilla + Mint Chutney", items: ["Moong Dal Chilla", "Curd"], calories: 310, protein_g: 22, carbs_g: 33, fat_g: 10, groceries: ["Yellow moong dal", "Mint leaves", "Ginger"] },
    { type: "lunch", label: "Rajma Chawal + Salad", items: ["Rajma", "Rice (steamed, white)"], calories: 460, protein_g: 19, carbs_g: 78, fat_g: 6, groceries: ["Rajma (Kidney beans)", "Basmati rice", "Cucumber"] },
    { type: "snack", label: "Roasted Chana + Apple", items: ["Roasted Chana", "Apple"], calories: 240, protein_g: 8.5, carbs_g: 49, fat_g: 2, groceries: ["Roasted chana", "Apples"] },
    { type: "dinner", label: "Tandoori Chicken / Paneer Tikka + Bhindi", items: ["Tandoori Chicken", "Bhindi Masala", "Roti"], calories: 620, protein_g: 47, carbs_g: 41, fat_g: 28, groceries: ["Chicken breast or Paneer", "Okra (Bhindi)", "Spices"] },
  ],
  [
    { type: "breakfast", label: "Idli (3) + Sambar", items: ["Idli", "Sambar"], calories: 340, protein_g: 12, carbs_g: 62, fat_g: 4, groceries: ["Idli batter", "Toor dal", "Drumstick/Veg for sambar"] },
    { type: "lunch", label: "Chole + Brown Rice", items: ["Chole / Chana Masala", "Brown Rice"], calories: 460, protein_g: 17, carbs_g: 81, fat_g: 8, groceries: ["Chickpeas (Chole)", "Brown rice", "Onion & Tomato"] },
    { type: "snack", label: "Mixed Nuts + Banana", items: ["Mixed Nuts", "Banana"], calories: 280, protein_g: 6, carbs_g: 33, fat_g: 15, groceries: ["Almonds & Walnuts", "Bananas"] },
    { type: "dinner", label: "Moong Dal Khichdi + Curd", items: ["Moong Dal Khichdi", "Curd"], calories: 390, protein_g: 19, carbs_g: 56, fat_g: 10, groceries: ["Rice", "Yellow moong dal", "Ghee", "Curd"] },
  ],
];

export default function MealPlanner() {
  const { session } = useAuth();
  const [viewMode, setViewMode] = useState<"daily" | "weekly">("weekly");
  const [selectedDay, setSelectedDay] = useState(0);
  const [targetCal, setTargetCal] = useState(1800);
  const [checkedGroceries, setCheckedGroceries] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    supabase
      .from("daily_targets")
      .select("calories")
      .eq("user_id", session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.calories) setTargetCal(data.calories);
      });
  }, [session]);

  const weeklyPlan = useMemo(() => {
    return DAYS.map((day, idx) => {
      const template = BASE_PLANS[idx % BASE_PLANS.length];
      const baseSum = template.reduce((s, m) => s + m.calories, 0);
      const scale = Math.max(0.75, Math.min(1.5, targetCal / baseSum));
      const meals = template.map((m) => ({
        ...m,
        calories: Math.round(m.calories * scale),
        protein_g: Math.round(m.protein_g * scale),
        carbs_g: Math.round(m.carbs_g * scale),
        fat_g: Math.round(m.fat_g * scale),
      }));
      return { day, meals };
    });
  }, [targetCal]);

  const groceryList = useMemo(() => {
    const items = new Set<string>();
    const source = viewMode === "daily" ? [weeklyPlan[selectedDay]] : weeklyPlan;
    source.forEach((d) => d.meals.forEach((m) => m.groceries.forEach((g) => items.add(g))));
    return Array.from(items).sort();
  }, [weeklyPlan, viewMode, selectedDay]);

  async function handleLogMeal(slot: MealSlot) {
    if (!session) return;
    const { error } = await supabase.from("meal_logs").insert({
      client_id: session.user.id,
      food_items: slot.items.map((name) => ({ name, calories: Math.round(slot.calories / slot.items.length) })),
      calories: slot.calories,
      protein_g: slot.protein_g,
      carbs_g: slot.carbs_g,
      fat_g: slot.fat_g,
      meal_type: slot.type,
    });
    setToast(error ? error.message : `✓ Logged ${slot.label}`);
    setTimeout(() => setToast(null), 2500);
  }

  const activeDays = viewMode === "daily" ? [weeklyPlan[selectedDay]] : weeklyPlan;

  return (
    <div style={{ maxWidth: 920, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: "1.6rem" }}>🗓️ Personalized Meal Planner</h1>
          <p style={{ margin: 0, color: "var(--steel)", fontSize: "0.9rem" }}>
            Scaled to your ~{targetCal} kcal daily target with auto-generated grocery list.
          </p>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Button variant={viewMode === "daily" ? "primary" : "secondary"} onClick={() => setViewMode("daily")}>
            Daily
          </Button>
          <Button variant={viewMode === "weekly" ? "primary" : "secondary"} onClick={() => setViewMode("weekly")}>
            Weekly (7 Days)
          </Button>
        </div>
      </div>

      {toast && (
        <div style={{ padding: "10px 14px", borderRadius: 10, background: "var(--gold-bg)", fontWeight: 600, fontSize: "0.88rem" }}>
          {toast}
        </div>
      )}

      {viewMode === "daily" && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {DAYS.map((d, i) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDay(i)}
              style={{
                padding: "7px 14px",
                borderRadius: 10,
                border: "1px solid var(--surface-border)",
                background: selectedDay === i ? "#1B4332" : "var(--surface-1)",
                color: selectedDay === i ? "#ECFCCB" : "var(--ink)",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {d}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))", gap: 12 }}>
        {activeDays.map((dayPlan) => {
          const dayTotal = dayPlan.meals.reduce((s, m) => s + m.calories, 0);
          return (
            <div
              key={dayPlan.day}
              style={{
                background: "var(--surface-1)",
                border: "1px solid var(--surface-border)",
                borderRadius: 16,
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "1.05rem" }}>{dayPlan.day}</strong>
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--gold)" }}>{dayTotal} kcal</span>
              </div>

              {dayPlan.meals.map((slot) => (
                <div
                  key={slot.type}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    background: "var(--surface-2)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", textTransform: "uppercase", color: "var(--steel)" }}>
                    <span>{slot.type}</span>
                    <span>{slot.calories} kcal</span>
                  </div>
                  <strong style={{ fontSize: "0.88rem" }}>{slot.label}</strong>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--steel)" }}>
                      P {slot.protein_g}g • C {slot.carbs_g}g • F {slot.fat_g}g
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLogMeal(slot)}
                      style={{
                        padding: "4px 8px",
                        borderRadius: 6,
                        border: "1px solid var(--surface-border)",
                        background: "var(--surface-1)",
                        color: "var(--ink)",
                        fontSize: "0.74rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      + Log
                    </button>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Grocery List Generator */}
      <div style={{ background: "var(--surface-1)", border: "1px solid var(--surface-border)", borderRadius: 16, padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>🛒 Grocery List ({groceryList.length} items)</h2>
          <button
            type="button"
            onClick={() => setCheckedGroceries(new Set())}
            style={{ background: "transparent", border: "none", color: "var(--steel)", fontSize: "0.8rem", cursor: "pointer" }}
          >
            Reset checks
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 8 }}>
          {groceryList.map((item) => {
            const checked = checkedGroceries.has(item);
            return (
              <label
                key={item}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 10px",
                  borderRadius: 8,
                  background: "var(--surface-2)",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  textDecoration: checked ? "line-through" : "none",
                  opacity: checked ? 0.6 : 1,
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    setCheckedGroceries((prev) => {
                      const next = new Set(prev);
                      if (next.has(item)) next.delete(item);
                      else next.add(item);
                      return next;
                    });
                  }}
                />
                <span>{item}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
