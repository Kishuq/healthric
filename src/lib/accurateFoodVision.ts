import { supabase } from "./supabaseClient";
import { ScanCooldownError } from "./scanScheduler";
import {
  PreparationStyle,
  getCatalogFoodById,
  getTopAlternatives,
  matchIndianFood,
} from "./indianFoodCatalog";
import {
  ConfidenceLevel,
  calculateDishNutrition,
  computeCalorieBreakdown,
  computeCalorieRange,
  roundCalories,
  roundGrams,
  roundMacro,
} from "./nutritionEngine";

export type PlateSize = "small" | "standard" | "large";
export type { PreparationStyle };

export const PLATE_SCALE_FACTORS: Record<PlateSize, { label: string; dimension: string; factor: number }> = {
  small: { label: "Quarter Plate / Bowl", dimension: "~18cm", factor: 0.7 },
  standard: { label: "Standard Dinner", dimension: "~26cm", factor: 1.0 },
  large: { label: "Large Platter / Thali", dimension: "~32cm", factor: 1.35 },
};

export type AccurateMealItem = {
  id: string;
  catalogId?: string;
  name: string;
  category?: string;
  cookingMethod?: string;
  prepStyle: PreparationStyle;
  estimatedPortion: string;
  baseGrams: number;
  currentGrams: number;
  weightSource: "estimated" | "measured";
  baseCalories: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  estimatedOilG: number;
  caloriePct: number;
  calorieRange: { min: number; max: number };
  portionMultiplier: number;
  confidence: ConfidenceLevel;
  isCatalogVerified: boolean;
  sourceLabel: string;
  alternatives: string[];
  addedFats?: string[];
};

export type AccurateMealResult = {
  items: AccurateMealItem[];
  totals: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fiber_g: number;
    calorieRange: { min: number; max: number };
  };
  prepStyle: PreparationStyle;
  confidenceScore: number;
  confidenceNote: string;
  clarifyingQuestions?: { id: string; question: string }[];
};

export type HiddenFatModifier = {
  id: string;
  label: string;
  calories: number;
  fat_g: number;
  icon: string;
};

export const HIDDEN_FAT_MODIFIERS: HiddenFatModifier[] = [
  { id: "oil_tsp", label: "+1 tsp Ghee/Oil", calories: 45, fat_g: 5, icon: "🫒" },
  { id: "oil_tbsp", label: "+1 tbsp Cooking Oil", calories: 120, fat_g: 14, icon: "🍳" },
  { id: "butter_pat", label: "+1 Pat Butter", calories: 70, fat_g: 8, icon: "🧈" },
  { id: "sweet_drink", label: "+Sugar in Chai/Drink", calories: 35, fat_g: 0, icon: "☕" },
  { id: "salad_dressing", label: "+Salad Dressing", calories: 85, fat_g: 9, icon: "🥗" },
];

/**
 * Deterministically recalculates total meal macros, fiber, calorie range, and per-item % share.
 */
export function recalculateMealTotals(
  items: AccurateMealItem[],
  prepStyle: PreparationStyle = "homemade"
): AccurateMealResult["totals"] {
  const rawTotals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein_g: acc.protein_g + item.protein_g,
      carbs_g: acc.carbs_g + item.carbs_g,
      fat_g: acc.fat_g + item.fat_g,
      fiber_g: acc.fiber_g + (item.fiber_g ?? 0),
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }
  );

  const calories = roundCalories(rawTotals.calories);
  const allVerified = items.length > 0 && items.every((it) => it.isCatalogVerified);
  const hasLowConf = items.some((it) => it.confidence === "low");
  const hasMedConf = items.some((it) => it.confidence === "medium");
  const overallConf: ConfidenceLevel = hasLowConf ? "low" : hasMedConf ? "medium" : "high";

  return {
    calories,
    protein_g: roundMacro(rawTotals.protein_g),
    carbs_g: roundMacro(rawTotals.carbs_g),
    fat_g: roundMacro(rawTotals.fat_g),
    fiber_g: roundMacro(rawTotals.fiber_g),
    calorieRange: computeCalorieRange(calories, overallConf, allVerified, prepStyle),
  };
}

/**
 * Re-run deterministic catalog calculation for an item (e.g. after switching dish,
 * changing preparation style, or adjusting portion multiplier).
 */
export function recalculateItemWithCatalog(
  item: AccurateMealItem,
  overrides: {
    name?: string;
    catalogId?: string;
    grams?: number;
    prepStyle?: PreparationStyle;
    multiplier?: number;
    weightSource?: "estimated" | "measured";
    confidence?: ConfidenceLevel;
  }
): AccurateMealItem {
  const targetPrep = overrides.prepStyle ?? item.prepStyle;
  const targetMult = overrides.multiplier ?? item.portionMultiplier;
  const targetGrams =
    overrides.grams !== undefined
      ? roundGrams(overrides.grams)
      : roundGrams(item.baseGrams * targetMult);

  const targetName = overrides.name ?? item.name;
  const targetCatalogId =
    overrides.catalogId ??
    (overrides.name ? matchIndianFood(overrides.name)?.entry.id : item.catalogId);

  const calc = calculateDishNutrition({
    catalogId: targetCatalogId,
    name: targetName,
    estimatedGrams: targetGrams,
    prepStyle: targetPrep,
    confidence: overrides.confidence ?? item.confidence,
    weightSource: overrides.weightSource ?? item.weightSource,
    fallbackMacros: {
      calories: item.calories * (targetGrams / Math.max(1, item.currentGrams)),
      protein_g: item.protein_g * (targetGrams / Math.max(1, item.currentGrams)),
      carbs_g: item.carbs_g * (targetGrams / Math.max(1, item.currentGrams)),
      fat_g: item.fat_g * (targetGrams / Math.max(1, item.currentGrams)),
      fiber_g: item.fiber_g * (targetGrams / Math.max(1, item.currentGrams)),
    },
  });

  const baseEntry = calc.catalogId ? getCatalogFoodById(calc.catalogId) : undefined;
  const alternatives = baseEntry
    ? getTopAlternatives(baseEntry, 3).map((e) => e.name)
    : item.alternatives;

  return {
    ...item,
    catalogId: calc.catalogId,
    name: calc.name,
    category: calc.category,
    cookingMethod: calc.cookingMethod,
    prepStyle: calc.prepStyle,
    estimatedPortion: `${calc.grams}g (${calc.weightSource})`,
    currentGrams: calc.grams,
    weightSource: calc.weightSource,
    calories: calc.calories,
    baseCalories: targetMult > 0 ? roundCalories(calc.calories / targetMult) : calc.calories,
    protein_g: calc.protein_g,
    carbs_g: calc.carbs_g,
    fat_g: calc.fat_g,
    fiber_g: calc.fiber_g,
    estimatedOilG: calc.estimatedOilG,
    calorieRange: calc.calorieRange,
    portionMultiplier: targetMult,
    confidence: overrides.confidence ?? item.confidence,
    isCatalogVerified: calc.isCatalogVerified,
    sourceLabel: calc.sourceLabel,
    alternatives,
  };
}

/**
 * Adjust an item's portion multiplier (e.g. 0.75x, 1x, 1.25x, 1.5x) deterministically.
 */
export function adjustItemMultiplier(
  item: AccurateMealItem,
  newMultiplier: number
): AccurateMealItem {
  const mult = Math.max(0.2, Math.min(3.0, newMultiplier));
  if (item.isCatalogVerified && item.catalogId) {
    return recalculateItemWithCatalog(item, { multiplier: mult });
  }

  const currentGrams = roundGrams(item.baseGrams * mult);
  const ratio = item.portionMultiplier > 0 ? mult / item.portionMultiplier : mult;
  const calories = roundCalories(item.baseCalories * mult);

  return {
    ...item,
    portionMultiplier: mult,
    currentGrams,
    estimatedPortion: `${currentGrams}g (${item.weightSource})`,
    calories,
    protein_g: roundMacro(item.protein_g * ratio),
    carbs_g: roundMacro(item.carbs_g * ratio),
    fat_g: roundMacro(item.fat_g * ratio),
    fiber_g: roundMacro((item.fiber_g ?? 0) * ratio),
    calorieRange: computeCalorieRange(calories, item.confidence, item.isCatalogVerified, item.prepStyle),
  };
}

/** Switch preparation style (Homemade / Restaurant / Street Food) across the whole meal. */
export function applyMealPrepStyle(
  result: AccurateMealResult,
  prepStyle: PreparationStyle,
  modifiers: HiddenFatModifier[] = []
): AccurateMealResult {
  const updatedItems = computeCalorieBreakdown(
    result.items.map((it) => recalculateItemWithCatalog(it, { prepStyle }))
  );
  const baseTotals = recalculateMealTotals(updatedItems, prepStyle);
  const modCal = modifiers.reduce((s, m) => s + m.calories, 0);
  const modFat = modifiers.reduce((s, m) => s + m.fat_g, 0);
  const totalCal = roundCalories(baseTotals.calories + modCal);

  return {
    ...result,
    prepStyle,
    items: updatedItems,
    totals: {
      ...baseTotals,
      calories: totalCal,
      fat_g: roundMacro(baseTotals.fat_g + modFat),
      calorieRange: {
        min: roundCalories(baseTotals.calorieRange.min + modCal),
        max: roundCalories(baseTotals.calorieRange.max + modCal),
      },
    },
  };
}

function hashImageAndPlate(base64: string, plateSize: PlateSize, userHint?: string): string {
  let h = 2166136261;
  const step = Math.max(1, Math.floor(base64.length / 512));
  for (let i = 0; i < base64.length; i += step) {
    h ^= base64.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const hintKey = userHint ? userHint.trim().toLowerCase() : "";
  return `healthric_scan_v2_${plateSize}_${base64.length}_${h >>> 0}_${hintKey}`;
}

/**
 * Multi-stage AI meal analyzer:
 * AI identifies dish + estimates portion in grams -> Deterministic Nutrition Engine
 * calculates final calories, macros, fiber, and calorie range.
 */
export async function analyzeMealAccurately(
  imageBase64: string,
  plateSize: PlateSize = "standard",
  userHint?: string
): Promise<AccurateMealResult> {
  const scale = PLATE_SCALE_FACTORS[plateSize].factor;
  const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
  const cacheKey = hashImageAndPlate(cleanBase64, plateSize, userHint);

  const cached = sessionStorage.getItem(cacheKey);
  if (cached) {
    try {
      return JSON.parse(cached) as AccurateMealResult;
    } catch {
      sessionStorage.removeItem(cacheKey);
    }
  }

  // Demo mode has no real Supabase JWT — return calibrated demo estimate
  if (localStorage.getItem("healthric_demo_session")) {
    const demoResult = generateClinicalFallbackResult(plateSize);
    return {
      ...demoResult,
      confidenceNote: `Demo Mode estimate (${PLATE_SCALE_FACTORS[plateSize].label}). Sign in with a real account for live AI vision.`,
    };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.access_token) {
    throw new Error("Please sign in to scan meals with AI.");
  }

  const { data: rawData, error } = await supabase.functions.invoke("analyze-meal", {
    body: {
      step: "identify",
      imageBase64: cleanBase64,
      plateScale: scale,
      ...(userHint?.trim() ? { userHint: userHint.trim() } : {}),
    },
  });

  if (error) {
    let message = error.message || "AI meal analysis failed.";
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      try {
        const body = await ctx.json();
        if (body?.error) message = body.error;
        if (body?.cooldown_seconds || body?.quota_exhausted) {
          throw new ScanCooldownError({
            reason: body.quota_exhausted
              ? "daily_quota"
              : body.reason === "provider_busy"
              ? "provider_busy"
              : "spacing",
            cooldownSeconds: Number(body.cooldown_seconds) || 15,
            retryAt: body.retry_at || new Date(Date.now() + (Number(body.cooldown_seconds) || 15) * 1000).toISOString(),
            quotaExhausted: Boolean(body.quota_exhausted),
            message,
          });
        }
      } catch (inner) {
        if (inner instanceof ScanCooldownError) throw inner;
        // ignore JSON parse failure on error body
      }
    }
    throw new Error(message);
  }

  if (rawData?.error) {
    throw new Error(rawData.error);
  }

  if (!rawData?.items || !Array.isArray(rawData.items) || rawData.items.length === 0) {
    throw new Error("No food items were detected in this photo. Please try a clearer angle.");
  }

  const mappedItems: AccurateMealItem[] = rawData.items.map((it: any, idx: number) => {
    const rawName = String(it.name || "Detected Food Item");
    const estimatedGrams = roundGrams((Number(it.estimated_grams) || 150) * scale);
    const confidence: ConfidenceLevel =
      it.identification_confidence === "high" ||
      it.identification_confidence === "medium" ||
      it.identification_confidence === "low"
        ? it.identification_confidence
        : "medium";
    const prepStyle: PreparationStyle =
      it.prep_style === "restaurant" || it.prep_style === "street_food" || it.prep_style === "homemade"
        ? it.prep_style
        : "homemade";

    const calc = calculateDishNutrition({
      name: rawName,
      estimatedGrams,
      prepStyle,
      confidence,
      weightSource: "estimated",
      fallbackMacros: {
        calories: (Number(it.calories) || 0) * scale,
        protein_g: (Number(it.protein_g) || 0) * scale,
        carbs_g: (Number(it.carbs_g) || 0) * scale,
        fat_g: (Number(it.fat_g) || 0) * scale,
        fiber_g: (Number(it.fiber_g) || 0) * scale,
      },
    });

    const catalogAlts = calc.catalogId
      ? getTopAlternatives(calc.catalogId ? (getCatalogFoodById(calc.catalogId) || rawName) : rawName, 3).map((e) => e.name)
      : [];
    const aiAlts = Array.isArray(it.alternatives)
      ? it.alternatives.filter((a: unknown): a is string => typeof a === "string" && a.trim().length > 0)
      : [];
    const mergedAlts = Array.from(new Set([...aiAlts, ...catalogAlts]))
      .filter((a) => a.toLowerCase() !== calc.name.toLowerCase())
      .slice(0, 3);

    return {
      id: `item_${idx}_${Date.now()}`,
      catalogId: calc.catalogId,
      name: calc.name,
      category: calc.category,
      cookingMethod: calc.cookingMethod,
      prepStyle: calc.prepStyle,
      estimatedPortion: it.estimated_portion || `${calc.grams}g (estimated)`,
      baseGrams: calc.grams,
      currentGrams: calc.grams,
      weightSource: "estimated",
      baseCalories: calc.calories,
      calories: calc.calories,
      protein_g: calc.protein_g,
      carbs_g: calc.carbs_g,
      fat_g: calc.fat_g,
      fiber_g: calc.fiber_g,
      estimatedOilG: calc.estimatedOilG,
      caloriePct: 0,
      calorieRange: calc.calorieRange,
      portionMultiplier: 1.0,
      confidence,
      isCatalogVerified: calc.isCatalogVerified,
      sourceLabel: calc.sourceLabel,
      alternatives: mergedAlts,
    };
  });

  const items = computeCalorieBreakdown(mappedItems);
  const mealPrepStyle: PreparationStyle = items[0]?.prepStyle ?? "homemade";

  const finalResult: AccurateMealResult = {
    items,
    totals: recalculateMealTotals(items, mealPrepStyle),
    prepStyle: mealPrepStyle,
    confidenceScore: rawData.confidence_score || 82,
    confidenceNote:
      rawData.confidence_note ||
      `Estimate using ${PLATE_SCALE_FACTORS[plateSize].label} reference. Adjust portion or dish if needed.`,
    clarifyingQuestions: rawData.clarifying_questions || [],
  };

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(finalResult));
  } catch {
    // ignore sessionStorage quota errors
  }

  return finalResult;
}

/**
 * Deterministic demo fallback built strictly from the structured Indian Food Catalog.
 */
function generateClinicalFallbackResult(plateSize: PlateSize): AccurateMealResult {
  const scale = PLATE_SCALE_FACTORS[plateSize].factor;
  const demoDefs: Array<{ id: string; grams: number }> = [
    { id: "roti_plain", grams: 70 },
    { id: "dal_tadka", grams: 175 },
    { id: "palak_paneer", grams: 150 },
  ];

  const mapped: AccurateMealItem[] = demoDefs.map((d, idx) => {
    const entry = getCatalogFoodById(d.id)!;
    const grams = roundGrams(d.grams * scale);
    const calc = calculateDishNutrition({
      catalogId: entry.id,
      name: entry.name,
      estimatedGrams: grams,
      prepStyle: "homemade",
      confidence: "high",
      weightSource: "estimated",
    });

    return {
      id: `fallback_${idx}_${Date.now()}`,
      catalogId: calc.catalogId,
      name: calc.name,
      category: calc.category,
      cookingMethod: calc.cookingMethod,
      prepStyle: "homemade",
      estimatedPortion: `${calc.grams}g (estimated)`,
      baseGrams: calc.grams,
      currentGrams: calc.grams,
      weightSource: "estimated",
      baseCalories: calc.calories,
      calories: calc.calories,
      protein_g: calc.protein_g,
      carbs_g: calc.carbs_g,
      fat_g: calc.fat_g,
      fiber_g: calc.fiber_g,
      estimatedOilG: calc.estimatedOilG,
      caloriePct: 0,
      calorieRange: calc.calorieRange,
      portionMultiplier: 1.0,
      confidence: "high",
      isCatalogVerified: true,
      sourceLabel: calc.sourceLabel,
      alternatives: getTopAlternatives(entry, 3).map((e) => e.name),
    };
  });

  const items = computeCalorieBreakdown(mapped);
  return {
    items,
    totals: recalculateMealTotals(items, "homemade"),
    prepStyle: "homemade",
    confidenceScore: 90,
    confidenceNote: `IFCT/USDA catalog estimate for ${PLATE_SCALE_FACTORS[plateSize].label}.`,
  };
}
