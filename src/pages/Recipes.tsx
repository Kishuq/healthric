import { useState, useEffect, useMemo } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import { searchFoods, FoodEntry } from "../lib/nutritionDb";
import Button from "../components/Button";

type RecipeIngredient = {
  name: string;
  servingsCount: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

type CustomRecipe = {
  id: string;
  name: string;
  servings: number;
  ingredients: RecipeIngredient[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

export default function Recipes() {
  const { session } = useAuth();
  const [recipes, setRecipes] = useState<CustomRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [servings, setServings] = useState(2);
  const [query, setQuery] = useState("");
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const searchResults = useMemo(() => (query.trim() ? searchFoods(query).slice(0, 6) : []), [query]);

  useEffect(() => {
    if (session) loadRecipes();
  }, [session]);

  async function loadRecipes() {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("custom_recipes")
        .select("*")
        .eq("user_id", session!.user.id)
        .order("created_at", { ascending: false });
      setRecipes((data as CustomRecipe[]) ?? []);
    } finally {
      setLoading(false);
    }
  }

  function addIngredient(food: FoodEntry) {
    setIngredients((prev) => [
      ...prev,
      {
        name: `${food.name} (${food.serving})`,
        servingsCount: 1,
        calories: food.calories,
        protein_g: food.protein_g,
        carbs_g: food.carbs_g,
        fat_g: food.fat_g,
      },
    ]);
    setQuery("");
  }

  const perServing = useMemo(() => {
    const div = Math.max(1, servings);
    const totals = ingredients.reduce(
      (acc, it) => ({
        calories: acc.calories + it.calories * it.servingsCount,
        protein_g: acc.protein_g + it.protein_g * it.servingsCount,
        carbs_g: acc.carbs_g + it.carbs_g * it.servingsCount,
        fat_g: acc.fat_g + it.fat_g * it.servingsCount,
      }),
      { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
    );
    return {
      calories: Math.round(totals.calories / div),
      protein_g: Math.round((totals.protein_g / div) * 10) / 10,
      carbs_g: Math.round((totals.carbs_g / div) * 10) / 10,
      fat_g: Math.round((totals.fat_g / div) * 10) / 10,
    };
  }, [ingredients, servings]);

  async function handleSaveRecipe() {
    if (!session || !name.trim() || ingredients.length === 0) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const { data, error } = await supabase
        .from("custom_recipes")
        .insert({
          user_id: session.user.id,
          name: name.trim(),
          servings: Math.max(1, servings),
          ingredients,
          ...perServing,
        })
        .select()
        .single();

      if (error) throw error;
      setRecipes((prev) => [data as CustomRecipe, ...prev]);
      setName("");
      setServings(2);
      setIngredients([]);
      setStatusMsg("✓ Recipe saved!");
    } catch (err: any) {
      setStatusMsg(err?.message || "Could not save recipe.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogServing(recipe: CustomRecipe) {
    if (!session) return;
    const { error } = await supabase.from("meal_logs").insert({
      client_id: session.user.id,
      food_items: [{ name: `${recipe.name} (1 serving)`, calories: recipe.calories, protein_g: recipe.protein_g, carbs_g: recipe.carbs_g, fat_g: recipe.fat_g }],
      calories: recipe.calories,
      protein_g: recipe.protein_g,
      carbs_g: recipe.carbs_g,
      fat_g: recipe.fat_g,
      meal_type: "lunch",
    });
    setStatusMsg(error ? error.message : `✓ Logged 1 serving of ${recipe.name}`);
  }

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h1 style={{ margin: "0 0 4px", fontSize: "1.6rem" }}>🍲 Custom Recipes &amp; Indian Foods</h1>
        <p style={{ margin: 0, color: "var(--steel)", fontSize: "0.92rem" }}>
          Build homemade Indian or custom recipes from ingredients and log 1 serving in a tap.
        </p>
      </div>

      {statusMsg && (
        <div style={{ padding: "10px 14px", borderRadius: 10, background: "var(--gold-bg)", color: "var(--ink)", fontSize: "0.88rem" }}>
          {statusMsg}
        </div>
      )}

      {/* Recipe Builder Card */}
      <div style={{ background: "var(--surface-1)", border: "1px solid var(--surface-border)", borderRadius: 16, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Create Homemade Recipe</h2>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
          <input
            type="text"
            placeholder="Recipe name (e.g. Ghar ka Dal Tadka)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--surface-border)", background: "var(--surface-0)", color: "var(--ink)" }}
          />
          <input
            type="number"
            min={1}
            max={20}
            value={servings}
            onChange={(e) => setServings(Math.max(1, Number(e.target.value) || 1))}
            placeholder="Servings"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--surface-border)", background: "var(--surface-0)", color: "var(--ink)" }}
          />
        </div>

        <input
          type="text"
          placeholder="Search ingredients (e.g. dal, paneer, rice, roti, oats)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--surface-border)", background: "var(--surface-0)", color: "var(--ink)" }}
        />

        {searchResults.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {searchResults.map((food) => (
              <button
                key={food.name}
                type="button"
                onClick={() => addIngredient(food)}
                style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid var(--surface-border)", background: "var(--surface-2)", color: "var(--ink)", fontSize: "0.8rem", cursor: "pointer" }}
              >
                + {food.name} ({food.calories} kcal)
              </button>
            ))}
          </div>
        )}

        {ingredients.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {ingredients.map((ing, idx) => (
              <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", borderRadius: 8, background: "var(--surface-2)", fontSize: "0.85rem" }}>
                <span>{ing.name}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    type="number"
                    min="0.25"
                    step="0.25"
                    value={ing.servingsCount}
                    onChange={(e) => {
                      const val = Math.max(0.25, Number(e.target.value) || 0.25);
                      setIngredients((prev) => prev.map((it, i) => (i === idx ? { ...it, servingsCount: val } : it)));
                    }}
                    style={{ width: 60, padding: "4px 6px", borderRadius: 6, border: "1px solid var(--surface-border)", background: "var(--surface-0)", color: "var(--ink)" }}
                  />
                  <button
                    type="button"
                    onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                    style={{ border: "none", background: "transparent", color: "var(--chili)", cursor: "pointer" }}
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}

            <div style={{ padding: 10, borderRadius: 10, background: "var(--gold-bg)", fontSize: "0.88rem", fontWeight: 600 }}>
              Per Serving ({servings} total): {perServing.calories} kcal • P: {perServing.protein_g}g • C: {perServing.carbs_g}g • F: {perServing.fat_g}g
            </div>
          </div>
        )}

        <Button onClick={handleSaveRecipe} loading={saving} disabled={!name.trim() || ingredients.length === 0}>
          Save Custom Recipe
        </Button>
      </div>

      {/* Saved Recipes List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Your Saved Recipes</h2>
        {loading ? (
          <p style={{ color: "var(--steel)" }}>Loading recipes...</p>
        ) : recipes.length === 0 ? (
          <p style={{ color: "var(--steel)" }}>No custom recipes yet. Build your first homemade recipe above!</p>
        ) : (
          recipes.map((r) => (
            <div key={r.id} style={{ background: "var(--surface-1)", border: "1px solid var(--surface-border)", borderRadius: 14, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <strong style={{ display: "block" }}>{r.name}</strong>
                <span style={{ fontSize: "0.82rem", color: "var(--steel)" }}>
                  1 serving ({r.servings} in batch): {r.calories} kcal • P {r.protein_g}g • C {r.carbs_g}g • F {r.fat_g}g
                </span>
              </div>
              <Button variant="secondary" onClick={() => handleLogServing(r)}>
                + Log 1 Serving
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
