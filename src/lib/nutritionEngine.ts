/**
 * Deterministic Nutrition Calculation Engine
 * ------------------------------------------
 * Separates AI food recognition from calorie calculation.
 * AI identifies the dish + estimates portion in grams; THIS engine computes
 * all calories, macros, fiber, and honest uncertainty ranges deterministically.
 */

import {
  DEFAULT_PREP_DELTAS,
  IndianFoodEntry,
  PreparationStyle,
  getCatalogFoodById,
  matchIndianFood,
} from "./indianFoodCatalog";

export type ConfidenceLevel = "high" | "medium" | "low";

export type CalculatedNutrition = {
  catalogId?: string;
  name: string;
  category?: string;
  cookingMethod?: string;
  prepStyle: PreparationStyle;
  grams: number;
  weightSource: "estimated" | "measured";
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  estimatedOilG: number;
  calorieRange: { min: number; max: number };
  isCatalogVerified: boolean;
  sourceLabel: string;
};

/** Round calories to nearest 5 kcal to avoid false precision (e.g. never 347.82 kcal). */
export function roundCalories(cal: number): number {
  return Math.max(0, Math.round(cal / 5) * 5);
}

/** Round gram weights to nearest 5g for realistic portion consistency. */
export function roundGrams(g: number): number {
  return Math.max(5, Math.round(g / 5) * 5);
}

/** Round macro grams to 1 decimal place. */
export function roundMacro(v: number): number {
  return Math.max(0, Math.round(v * 10) / 10);
}

/**
 * Compute honest uncertainty range around estimated calories based on
 * recognition confidence, catalog verification, and preparation style.
 */
export function computeCalorieRange(
  calories: number,
  confidence: ConfidenceLevel,
  isCatalogVerified: boolean,
  prepStyle: PreparationStyle
): { min: number; max: number } {
  let pct = isCatalogVerified ? 0.1 : 0.2;
  if (confidence === "medium") pct += 0.06;
  if (confidence === "low") pct += 0.12;
  if (prepStyle === "street_food") pct += 0.05;
  else if (prepStyle === "restaurant") pct += 0.03;

  const min = Math.max(0, Math.floor((calories * (1 - pct)) / 5) * 5);
  const max = Math.ceil((calories * (1 + pct)) / 5) * 5;
  return { min, max };
}

/**
 * Calculate deterministic nutrition from a catalog entry + grams + prep style + extra oil/ghee.
 */
export function calculateFromCatalogEntry(
  entry: IndianFoodEntry,
  rawGrams: number,
  prepStyle: PreparationStyle = entry.defaultPrep,
  extraOilG = 0,
  confidence: ConfidenceLevel = "high",
  weightSource: "estimated" | "measured" = "estimated"
): CalculatedNutrition {
  const grams = roundGrams(rawGrams);
  const factor = grams / 100;
  const override = prepStyle !== entry.defaultPrep ? entry.prepOverrides?.[prepStyle] : undefined;
  const defaultDelta =
    prepStyle !== entry.defaultPrep && !override
      ? DEFAULT_PREP_DELTAS[prepStyle]
      : { extraOilGPer100g: 0, extraCarbsGPer100g: 0 };

  let caloriesPer100 = override?.calories ?? entry.per100g.calories;
  let proteinPer100 = override?.protein_g ?? entry.per100g.protein_g;
  let carbsPer100 = override?.carbs_g ?? entry.per100g.carbs_g;
  let fatPer100 = override?.fat_g ?? entry.per100g.fat_g;
  const fiberPer100 = override?.fiber_g ?? entry.per100g.fiber_g;

  if (!override && prepStyle !== entry.defaultPrep) {
    // Adjust relative to entry's default prep so switching restaurant -> homemade lowers oil/calories
    const sign =
      prepStyle === "homemade" && entry.defaultPrep !== "homemade"
        ? -1
        : 1;
    const baseDelta =
      prepStyle === "homemade"
        ? DEFAULT_PREP_DELTAS[entry.defaultPrep]
        : defaultDelta;
    fatPer100 = Math.max(0.5, fatPer100 + sign * baseDelta.extraOilGPer100g);
    carbsPer100 = Math.max(0, carbsPer100 + sign * baseDelta.extraCarbsGPer100g);
    caloriesPer100 = Math.max(
      20,
      caloriesPer100 + sign * (baseDelta.extraOilGPer100g * 9 + baseDelta.extraCarbsGPer100g * 4)
    );
  }

  const oilScale = entry.standardServingGrams > 0 ? grams / entry.standardServingGrams : factor;
  const baseOilG = Math.max(0, entry.oilGPerServing * oilScale);
  const overrideOilG = override?.extraOilGPerServing ? override.extraOilGPerServing * oilScale : 0;
  const estimatedOilG = roundMacro(Math.max(0, baseOilG + overrideOilG + extraOilG));

  const extraOilCalories = extraOilG * 9;
  const calories = roundCalories(caloriesPer100 * factor + extraOilCalories);
  const protein_g = roundMacro(proteinPer100 * factor);
  const carbs_g = roundMacro(carbsPer100 * factor);
  const fat_g = roundMacro(fatPer100 * factor + extraOilG);
  const fiber_g = roundMacro(fiberPer100 * factor);

  return {
    catalogId: entry.id,
    name: entry.name,
    category: entry.category,
    cookingMethod: entry.cookingMethod,
    prepStyle,
    grams,
    weightSource,
    calories,
    protein_g,
    carbs_g,
    fat_g,
    fiber_g,
    estimatedOilG,
    calorieRange: computeCalorieRange(calories, confidence, true, prepStyle),
    isCatalogVerified: true,
    sourceLabel: entry.source,
  };
}

/**
 * Resolve any detected item name deterministically:
 * 1. If catalogId or fuzzy match hits INDIAN_FOOD_CATALOG, use the catalog recipe.
 * 2. Otherwise enforce Atwater consistency (P*4 + C*4 + F*9) and honest wider range.
 */
export function calculateDishNutrition(input: {
  catalogId?: string;
  name: string;
  estimatedGrams: number;
  prepStyle?: PreparationStyle;
  extraOilG?: number;
  confidence?: ConfidenceLevel;
  weightSource?: "estimated" | "measured";
  fallbackMacros?: {
    calories?: number;
    protein_g?: number;
    carbs_g?: number;
    fat_g?: number;
    fiber_g?: number;
  };
}): CalculatedNutrition {
  const confidence = input.confidence ?? "medium";
  const weightSource = input.weightSource ?? "estimated";
  const extraOilG = input.extraOilG ?? 0;

  const entry =
    (input.catalogId ? getCatalogFoodById(input.catalogId) : undefined) ||
    matchIndianFood(input.name)?.entry;

  if (entry) {
    return calculateFromCatalogEntry(
      entry,
      input.estimatedGrams,
      input.prepStyle ?? entry.defaultPrep,
      extraOilG,
      confidence,
      weightSource
    );
  }

  // Fallback for non-catalog global dishes: enforce Atwater energy consistency
  const grams = roundGrams(input.estimatedGrams);
  const prepStyle = input.prepStyle ?? "homemade";
  const protein_g = roundMacro(input.fallbackMacros?.protein_g ?? 8);
  const carbs_g = roundMacro(input.fallbackMacros?.carbs_g ?? 20);
  const fat_g = roundMacro((input.fallbackMacros?.fat_g ?? 6) + extraOilG);
  const fiber_g = roundMacro(input.fallbackMacros?.fiber_g ?? 2);

  const atwater = protein_g * 4 + carbs_g * 4 + fat_g * 9;
  const reportedCal = (input.fallbackMacros?.calories ?? atwater) + extraOilG * 9;
  const reconciledCal =
    atwater > 0 && Math.abs(reportedCal - atwater) / atwater > 0.12 ? atwater : reportedCal;
  const calories = roundCalories(reconciledCal);

  return {
    name: input.name,
    prepStyle,
    grams,
    weightSource,
    calories,
    protein_g,
    carbs_g,
    fat_g,
    fiber_g,
    estimatedOilG: roundMacro(Math.max(0, extraOilG)),
    calorieRange: computeCalorieRange(calories, confidence, false, prepStyle),
    isCatalogVerified: false,
    sourceLabel: "AI macro estimate (Atwater normalized)",
  };
}

/**
 * Add percentage calorie contribution to each item deterministically.
 */
export function computeCalorieBreakdown<T extends { calories: number }>(
  items: T[]
): Array<T & { caloriePct: number }> {
  const total = items.reduce((s, it) => s + Math.max(0, it.calories), 0);
  return items.map((it) => ({
    ...it,
    caloriePct: total > 0 ? Math.round((Math.max(0, it.calories) / total) * 100) : 0,
  }));
}
