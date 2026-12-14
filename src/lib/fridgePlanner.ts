/**
 * Fridge Planner — generates a full day's meal plan from selected ingredients.
 * Maps ingredient selections to foods in the nutrition database
 * and distributes calories across meals.
 */

import { searchFoods, FoodEntry } from "./nutritionDb";

export type IngredientCategory = {
  id: string;
  label: string;
  emoji: string;
  items: IngredientItem[];
};

export type IngredientItem = {
  id: string;
  name: string;
  emoji: string;
  searchTerms: string[];  // terms to search in nutritionDb
};

export type PlannedMeal = {
  type: "breakfast" | "lunch" | "dinner" | "snack";
  emoji: string;
  label: string;
  items: { food: FoodEntry; quantity: number }[];
  totals: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
};

export type DayPlan = {
  meals: PlannedMeal[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
};

// All available ingredients grouped by category
export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  {
    id: "proteins",
    label: "Proteins",
    emoji: "🥩",
    items: [
      { id: "chicken", name: "Chicken", emoji: "🍗", searchTerms: ["chicken", "grilled chicken"] },
      { id: "eggs", name: "Eggs", emoji: "🥚", searchTerms: ["egg", "boiled egg", "scrambled eggs", "omelette"] },
      { id: "paneer", name: "Paneer", emoji: "🧀", searchTerms: ["paneer"] },
      { id: "tofu", name: "Tofu", emoji: "🫘", searchTerms: ["tofu"] },
      { id: "fish", name: "Fish", emoji: "🐟", searchTerms: ["salmon", "fish"] },
      { id: "lentils", name: "Lentils/Dal", emoji: "🫘", searchTerms: ["dal", "lentil"] },
      { id: "chickpeas", name: "Chickpeas", emoji: "🫘", searchTerms: ["chole", "chickpea"] },
      { id: "beans", name: "Beans", emoji: "🫘", searchTerms: ["rajma", "kidney"] },
    ],
  },
  {
    id: "grains",
    label: "Grains & Carbs",
    emoji: "🌾",
    items: [
      { id: "rice", name: "Rice", emoji: "🍚", searchTerms: ["rice", "brown rice"] },
      { id: "wheat", name: "Roti/Bread", emoji: "🫓", searchTerms: ["roti", "bread", "chapati"] },
      { id: "oats", name: "Oats", emoji: "🥣", searchTerms: ["oatmeal", "oats"] },
      { id: "pasta", name: "Pasta", emoji: "🍝", searchTerms: ["pasta", "noodles"] },
      { id: "naan", name: "Naan/Paratha", emoji: "🫓", searchTerms: ["naan", "paratha"] },
      { id: "dosa", name: "Dosa/Idli", emoji: "🫓", searchTerms: ["dosa", "idli"] },
    ],
  },
  {
    id: "veggies",
    label: "Vegetables",
    emoji: "🥬",
    items: [
      { id: "spinach", name: "Spinach", emoji: "🥬", searchTerms: ["palak", "spinach"] },
      { id: "potato", name: "Potato", emoji: "🥔", searchTerms: ["fries", "potato"] },
      { id: "salad", name: "Salad Greens", emoji: "🥗", searchTerms: ["salad", "greek salad", "caesar salad"] },
      { id: "tomato", name: "Tomato", emoji: "🍅", searchTerms: ["tomato"] },
      { id: "broccoli", name: "Broccoli", emoji: "🥦", searchTerms: ["broccoli", "vegetable"] },
    ],
  },
  {
    id: "dairy",
    label: "Dairy",
    emoji: "🥛",
    items: [
      { id: "milk", name: "Milk", emoji: "🥛", searchTerms: ["milk"] },
      { id: "yogurt", name: "Yogurt/Curd", emoji: "🥣", searchTerms: ["yogurt", "curd"] },
      { id: "cheese", name: "Cheese", emoji: "🧀", searchTerms: ["cheese"] },
      { id: "butter", name: "Butter/Ghee", emoji: "🧈", searchTerms: ["butter"] },
    ],
  },
  {
    id: "pantry",
    label: "Pantry & Extras",
    emoji: "🫙",
    items: [
      { id: "nuts", name: "Nuts", emoji: "🥜", searchTerms: ["nuts", "almonds"] },
      { id: "banana", name: "Banana", emoji: "🍌", searchTerms: ["banana"] },
      { id: "apple", name: "Apple", emoji: "🍎", searchTerms: ["apple"] },
      { id: "tea", name: "Tea/Coffee", emoji: "☕", searchTerms: ["chai", "coffee"] },
      { id: "peanut_butter", name: "Peanut Butter", emoji: "🥜", searchTerms: ["peanut butter"] },
      { id: "chocolate", name: "Chocolate", emoji: "🍫", searchTerms: ["chocolate"] },
    ],
  },
];

/**
 * Find the best food matches for a set of ingredient items.
 */
function findFoodsForIngredient(ingredient: IngredientItem): FoodEntry[] {
  const results: FoodEntry[] = [];
  const seen = new Set<string>();

  for (const term of ingredient.searchTerms) {
    const foods = searchFoods(term);
    for (const food of foods) {
      if (!seen.has(food.name)) {
        seen.add(food.name);
        results.push(food);
      }
      if (results.length >= 5) break;
    }
    if (results.length >= 5) break;
  }

  return results;
}

/**
 * Compute totals for a meal.
 */
function computeMealTotals(items: { food: FoodEntry; quantity: number }[]) {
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
 * Plan a full day of meals from selected ingredients.
 * Distribution: 25% breakfast, 35% lunch, 35% dinner, 5% snack
 */
export function planDayFromIngredients(
  selectedIds: string[],
  dailyCalTarget: number = 2000
): DayPlan {
  // Flatten all ingredients and find matching foods
  const allIngredients = INGREDIENT_CATEGORIES.flatMap(c => c.items);
  const selected = allIngredients.filter(i => selectedIds.includes(i.id));

  // Build a pool of available foods
  const foodPool: FoodEntry[] = [];
  const seen = new Set<string>();
  for (const ing of selected) {
    const foods = findFoodsForIngredient(ing);
    for (const food of foods) {
      if (!seen.has(food.name)) {
        seen.add(food.name);
        foodPool.push(food);
      }
    }
  }

  if (foodPool.length === 0) {
    return { meals: [], totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 };
  }

  // Shuffle the pool for variety
  const shuffled = [...foodPool].sort(() => Math.random() - 0.5);

  // Distribute across meals
  const mealDefs: { type: PlannedMeal["type"]; emoji: string; label: string; calPct: number; maxItems: number }[] = [
    { type: "breakfast", emoji: "🌅", label: "Breakfast", calPct: 0.25, maxItems: 3 },
    { type: "lunch", emoji: "☀️", label: "Lunch", calPct: 0.35, maxItems: 4 },
    { type: "dinner", emoji: "🌙", label: "Dinner", calPct: 0.35, maxItems: 4 },
    { type: "snack", emoji: "🍪", label: "Snack", calPct: 0.05, maxItems: 2 },
  ];

  const usedFoods = new Set<string>();
  const meals: PlannedMeal[] = [];

  for (const def of mealDefs) {
    const targetCal = dailyCalTarget * def.calPct;
    const mealItems: { food: FoodEntry; quantity: number }[] = [];
    let remaining = targetCal;

    // Pick foods that haven't been used yet
    for (const food of shuffled) {
      if (mealItems.length >= def.maxItems) break;
      if (remaining < 30) break;
      if (usedFoods.has(food.name)) continue;
      if (food.calories > remaining + 80) continue;

      const qty = food.calories > remaining ? 0.5 : 1;
      mealItems.push({ food, quantity: qty });
      usedFoods.add(food.name);
      remaining -= food.calories * qty;
    }

    // If we still need items, reuse from pool
    if (mealItems.length === 0 && remaining > 50) {
      for (const food of shuffled) {
        if (mealItems.length >= 2) break;
        if (food.calories <= remaining + 50) {
          mealItems.push({ food, quantity: 1 });
          remaining -= food.calories;
          break;
        }
      }
    }

    meals.push({
      type: def.type,
      emoji: def.emoji,
      label: def.label,
      items: mealItems,
      totals: computeMealTotals(mealItems),
    });
  }

  const totalCalories = meals.reduce((s, m) => s + m.totals.calories, 0);
  const totalProtein = meals.reduce((s, m) => s + m.totals.protein_g, 0);
  const totalCarbs = meals.reduce((s, m) => s + m.totals.carbs_g, 0);
  const totalFat = meals.reduce((s, m) => s + m.totals.fat_g, 0);

  return { meals, totalCalories, totalProtein, totalCarbs, totalFat };
}
