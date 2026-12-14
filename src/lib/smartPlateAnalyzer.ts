/**
 * Smart Plate Analyzer — Client-side image color analysis engine.
 * Extracts dominant colors from a meal photo, maps color clusters to
 * food categories, and suggests matching foods from nutritionDb.
 *
 * This runs entirely in the browser — zero API calls needed.
 */

import { searchFoods, FoodEntry } from "./nutritionDb";

// ── Color-to-Food Category Mapping ──────────────────────────────
export type FoodCategory = {
  id: string;
  label: string;
  emoji: string;
  color: string;       // representative CSS color
  confidence: number;  // 0-1 how strongly detected
  suggestedFoods: FoodEntry[];
};

type HSL = { h: number; s: number; l: number };

/**
 * Convert RGB to HSL for easier color classification.
 */
function rgbToHsl(r: number, g: number, b: number): HSL {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s, l };
}

/**
 * Classify an HSL color into a food-relevant category.
 */
function classifyColor(hsl: HSL): string | null {
  const { h, s, l } = hsl;

  // Skip very dark (shadows) and very bright (highlights/plates)
  if (l < 0.12 || l > 0.92) return null;
  // Skip very desaturated (gray/white — plates, tables)
  if (s < 0.10) return null;

  // Greens → vegetables, salads
  if (h >= 70 && h <= 165 && s > 0.15) return "greens";

  // Yellows/Oranges → rice, curry, grains, turmeric
  if (h >= 30 && h < 70 && s > 0.2) return "yellows";

  // Reds → sauces, tomatoes, meat, fruits
  if ((h >= 0 && h < 30) || h >= 340) return "reds";

  // Browns → grains, bread, cooked meat, chocolate
  if (h >= 15 && h < 45 && s > 0.1 && l < 0.55) return "browns";

  // Whites/Creams → dairy, rice, bread
  if (s < 0.25 && l > 0.65) return "whites";

  // Purples/Magentas → berries, beets, eggplant
  if (h >= 270 && h < 340 && s > 0.15) return "purples";

  return null;
}

// Map category IDs to labels, emojis, search queries, and colors
const CATEGORY_META: Record<string, {
  label: string;
  emoji: string;
  color: string;
  searchQueries: string[];
}> = {
  greens: {
    label: "Vegetables & Salads",
    emoji: "🥬",
    color: "#4C6B4F",
    searchQueries: ["salad", "spinach", "vegetable", "green", "broccoli", "palak"],
  },
  yellows: {
    label: "Rice, Curry & Grains",
    emoji: "🍚",
    color: "#D4A017",
    searchQueries: ["rice", "curry", "dal", "biryani", "noodles", "fried rice", "oatmeal"],
  },
  reds: {
    label: "Sauces, Meat & Fruits",
    emoji: "🍖",
    color: "#C0392B",
    searchQueries: ["chicken", "meat", "tomato", "sauce", "apple", "steak", "butter chicken"],
  },
  browns: {
    label: "Burgers, Breads & Proteins",
    emoji: "🍔",
    color: "#8B6914",
    searchQueries: ["burger", "cheeseburger", "sandwich", "roti", "bread", "chapati", "paratha", "toast"],
  },
  whites: {
    label: "Dairy, Rice & Light Foods",
    emoji: "🥛",
    color: "#BDB5A4",
    searchQueries: ["milk", "yogurt", "curd", "rice", "egg", "paneer", "tofu", "idli"],
  },
  purples: {
    label: "Berries & Colorful Foods",
    emoji: "🫐",
    color: "#8E44AD",
    searchQueries: ["grape", "smoothie", "juice"],
  },
};

/**
 * Sample the image by painting it to a canvas and reading pixel data.
 * Uses a grid-sampling strategy for performance (not every pixel).
 */
function sampleImageColors(imageElement: HTMLImageElement): Map<string, number> {
  const canvas = document.createElement("canvas");
  const size = 100; // downsample to 100x100 for speed
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new Map();

  ctx.drawImage(imageElement, 0, 0, size, size);
  const imageData = ctx.getImageData(0, 0, size, size);
  const pixels = imageData.data;

  const categoryCounts = new Map<string, number>();
  let validPixels = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const hsl = rgbToHsl(r, g, b);
    const category = classifyColor(hsl);

    if (category) {
      categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
      validPixels++;
    }
  }

  // Normalize to percentages
  if (validPixels > 0) {
    for (const [key, count] of categoryCounts) {
      categoryCounts.set(key, count / validPixels);
    }
  }

  return categoryCounts;
}

/**
 * Analyze a meal image and return detected food categories with
 * suggested foods from the nutrition database.
 */
export async function analyzeImage(imageUrl: string): Promise<FoodCategory[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const colorMap = sampleImageColors(img);

      const categories: FoodCategory[] = [];

      // Detect Burger / Fast Food visual pattern (brown bun/patty + yellow cheese or red sauce/meat)
      const brownPct = colorMap.get("browns") || 0;
      const yellowPct = colorMap.get("yellows") || 0;
      const redPct = colorMap.get("reds") || 0;
      const greenPct = colorMap.get("greens") || 0;

      if (brownPct > 0.08 || (yellowPct > 0.15 && (redPct > 0.05 || greenPct > 0.03))) {
        const burgerList = [
          ...searchFoods("cheeseburger"),
          ...searchFoods("chicken burger"),
          ...searchFoods("veggie burger"),
          ...searchFoods("double cheeseburger"),
          ...searchFoods("fries"),
        ];
        const seenNames = new Set<string>();
        const uniqueBurgers: FoodEntry[] = [];
        for (const item of burgerList) {
          if (!seenNames.has(item.name) && uniqueBurgers.length < 8) {
            seenNames.add(item.name);
            uniqueBurgers.push(item);
          }
        }
        if (uniqueBurgers.length > 0) {
          categories.push({
            id: "burgers",
            label: "Burgers & Sandwiches",
            emoji: "🍔",
            color: "#D35400",
            confidence: Math.min(0.96, Math.max(0.7, (brownPct + yellowPct + redPct) * 2.2)),
            suggestedFoods: uniqueBurgers,
          });
        }
      }

      for (const [catId, percentage] of colorMap) {
        if (percentage < 0.04) continue; // ignore tiny traces

        const meta = CATEGORY_META[catId];
        if (!meta) continue;

        // Gather food suggestions from the DB
        const suggestedFoods: FoodEntry[] = [];
        const seenNames = new Set<string>();

        for (const query of meta.searchQueries) {
          const results = searchFoods(query);
          for (const food of results) {
            if (!seenNames.has(food.name) && suggestedFoods.length < 8) {
              seenNames.add(food.name);
              suggestedFoods.push(food);
            }
          }
        }

        categories.push({
          id: catId,
          label: meta.label,
          emoji: meta.emoji,
          color: meta.color,
          confidence: Math.min(1, percentage * 2.5), // boost for visibility
          suggestedFoods,
        });
      }

      // Sort by confidence (most detected category first)
      categories.sort((a, b) => b.confidence - a.confidence);

      // Always return at least one fallback if nothing detected
      if (categories.length === 0) {
        categories.push({
          id: "general",
          label: "General Foods",
          emoji: "🍽️",
          color: "#8B6914",
          confidence: 0.5,
          suggestedFoods: searchFoods("burger").concat(searchFoods("rice")).slice(0, 8),
        });
      }

      resolve(categories);
    };

    img.onerror = () => {
      // Fallback if image can't be loaded
      resolve([{
        id: "general",
        label: "General Foods",
        emoji: "🍽️",
        color: "#8B6914",
        confidence: 0.5,
        suggestedFoods: searchFoods("rice").concat(searchFoods("chicken")).slice(0, 8),
      }]);
    };

    img.src = imageUrl;
  });
}

/**
 * Get a nutrition "letter grade" based on macro balance.
 */
export function getNutritionGrade(totals: {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}): { grade: string; label: string; color: string } {
  const { calories, protein_g, carbs_g, fat_g } = totals;

  if (calories === 0) return { grade: "—", label: "No data", color: "#8B8D8A" };

  // Calculate macro balance score (ideal: ~30% protein, ~45% carbs, ~25% fat)
  const totalMacroG = protein_g + carbs_g + fat_g;
  if (totalMacroG === 0) return { grade: "—", label: "No data", color: "#8B8D8A" };

  const proteinRatio = protein_g / totalMacroG;
  const carbRatio = carbs_g / totalMacroG;
  const fatRatio = fat_g / totalMacroG;

  // Score each macro (0-1 based on closeness to ideal)
  const proteinScore = 1 - Math.abs(proteinRatio - 0.30) * 3;
  const carbScore = 1 - Math.abs(carbRatio - 0.45) * 2;
  const fatScore = 1 - Math.abs(fatRatio - 0.25) * 3;

  const balanceScore = (
    Math.max(0, proteinScore) +
    Math.max(0, carbScore) +
    Math.max(0, fatScore)
  ) / 3;

  // Calorie reasonableness bonus (200-800 per meal is reasonable)
  const calScore = calories >= 150 && calories <= 900 ? 0.2 : 0;

  const finalScore = Math.min(1, balanceScore + calScore);

  if (finalScore >= 0.8) return { grade: "A", label: "Excellent balance", color: "#4C6B4F" };
  if (finalScore >= 0.65) return { grade: "B", label: "Good balance", color: "#6B9E6E" };
  if (finalScore >= 0.45) return { grade: "C", label: "Decent meal", color: "#C68A2E" };
  if (finalScore >= 0.3) return { grade: "D", label: "Could be better", color: "#D4A017" };
  return { grade: "F", label: "Needs improvement", color: "#A83A2C" };
}
