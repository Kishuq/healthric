/**
 * Meal Solver — finds food combinations that hit calorie/macro targets.
 * Uses a greedy approach with randomization for variety.
 */

import { FoodEntry } from "./nutritionDb";

export type MealTargets = {
  calories: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
};

export type MealCombo = {
  items: { food: FoodEntry; quantity: number }[];
  totals: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
  score: number; // 0-100 closeness to target
  name: string;  // generated combo name
};

/**
 * Score a combo's closeness to targets (0-100, 100 = perfect).
 */
function scoreCombo(totals: MealCombo["totals"], targets: MealTargets): number {
  const calDiff = Math.abs(totals.calories - targets.calories) / targets.calories;
  let calScore = Math.max(0, 1 - calDiff * 2); // 50% off = 0 score

  let macroScore = 1;
  let macroCount = 0;

  if (targets.protein_g && targets.protein_g > 0) {
    const diff = Math.abs(totals.protein_g - targets.protein_g) / targets.protein_g;
    macroScore *= Math.max(0, 1 - diff * 2);
    macroCount++;
  }
  if (targets.carbs_g && targets.carbs_g > 0) {
    const diff = Math.abs(totals.carbs_g - targets.carbs_g) / targets.carbs_g;
    macroScore *= Math.max(0, 1 - diff * 2);
    macroCount++;
  }
  if (targets.fat_g && targets.fat_g > 0) {
    const diff = Math.abs(totals.fat_g - targets.fat_g) / targets.fat_g;
    macroScore *= Math.max(0, 1 - diff * 2);
    macroCount++;
  }

  if (macroCount === 0) {
    return Math.round(calScore * 100);
  }

  return Math.round((calScore * 0.5 + macroScore * 0.5) * 100);
}

/**
 * Generate a fun combo name from the foods.
 */
function generateComboName(items: { food: FoodEntry }[]): string {
  if (items.length === 0) return "Empty Plate";
  if (items.length === 1) return `Simple ${items[0].food.name}`;

  const categories = [...new Set(items.map(i => i.food.category))];
  const prefixes = ["Power", "Classic", "Balanced", "Hearty", "Fresh", "Golden", "Royal"];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];

  if (categories.length === 1) {
    return `${prefix} ${categories[0]} Combo`;
  }
  return `${prefix} ${categories[0]} & ${categories[1]} Mix`;
}

/**
 * Compute totals for a list of items.
 */
function computeTotals(items: { food: FoodEntry; quantity: number }[]): MealCombo["totals"] {
  const totals = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
  for (const { food, quantity } of items) {
    totals.calories += Math.round(food.calories * quantity);
    totals.protein_g += Math.round(food.protein_g * quantity * 10) / 10;
    totals.carbs_g += Math.round(food.carbs_g * quantity * 10) / 10;
    totals.fat_g += Math.round(food.fat_g * quantity * 10) / 10;
  }
  return totals;
}

/**
 * Solve for the best meal combination.
 * Greedy: pick the food that brings us closest to the target each step.
 */
function solveOnce(
  foods: FoodEntry[],
  targets: MealTargets,
  maxItems: number,
  randomSeed: number
): MealCombo {
  const available = [...foods];
  // Shuffle with seed for variety
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(((Math.sin(randomSeed * (i + 1)) + 1) / 2) * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }

  const selected: { food: FoodEntry; quantity: number }[] = [];
  let remaining = targets.calories;

  for (let step = 0; step < maxItems && remaining > 50; step++) {
    let bestFood: FoodEntry | null = null;
    let bestQty = 1;
    let bestDist = Infinity;

    for (const food of available) {
      if (selected.some(s => s.food.name === food.name)) continue;
      if (food.calories > remaining + 80) continue; // skip if way over

      // Try quantity 0.5 and 1
      for (const qty of [0.5, 1]) {
        const cal = food.calories * qty;
        if (cal > remaining + 50) continue;

        const dist = Math.abs(remaining - cal);
        // Prefer foods that fill more of the gap
        const fillScore = dist + (remaining - cal > 0 ? 0 : 100);

        if (fillScore < bestDist) {
          bestDist = fillScore;
          bestFood = food;
          bestQty = qty;
        }
      }
    }

    if (!bestFood) break;
    selected.push({ food: bestFood, quantity: bestQty });
    remaining -= bestFood.calories * bestQty;
  }

  const totals = computeTotals(selected);
  return {
    items: selected,
    totals,
    score: scoreCombo(totals, targets),
    name: generateComboName(selected),
  };
}

/**
 * Generate top meal combos for given targets and cuisine filter.
 */
export function solveMeal(
  allFoods: FoodEntry[],
  targets: MealTargets,
  cuisine: string | "all",
  maxItems: number = 4,
  numResults: number = 3
): MealCombo[] {
  // Filter by cuisine
  const foods = cuisine === "all"
    ? allFoods
    : allFoods.filter(f => f.category.toLowerCase() === cuisine.toLowerCase());

  if (foods.length === 0) return [];

  // Run solver multiple times with different randomization
  const combos: MealCombo[] = [];
  for (let i = 0; i < numResults * 5; i++) {
    combos.push(solveOnce(foods, targets, maxItems, i * 7.3 + Date.now() % 1000));
  }

  // Deduplicate by item names
  const seen = new Set<string>();
  const unique: MealCombo[] = [];
  for (const combo of combos.sort((a, b) => b.score - a.score)) {
    const key = combo.items.map(i => i.food.name).sort().join("|");
    if (!seen.has(key) && combo.items.length > 0) {
      seen.add(key);
      unique.push(combo);
    }
    if (unique.length >= numResults) break;
  }

  return unique;
}

/**
 * Get all unique cuisine categories from foods.
 */
export function getCuisines(foods: FoodEntry[]): string[] {
  return [...new Set(foods.map(f => f.category))].sort();
}
