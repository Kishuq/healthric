/**
 * Structured Indian Food Catalog & Standardized Recipe Templates
 * Grounded in Indian Food Composition Tables (IFCT) & verified USDA FoodData Central values.
 *
 * All base values are per 100g of the standard preparation.
 * Preparation variants (homemade / restaurant / street_food) apply deterministic
 * oil/ghee/cream/sugar adjustments rather than asking an LLM to invent calories.
 */

export type PreparationStyle = "homemade" | "restaurant" | "street_food";

export type IndianCuisineCategory =
  | "North Indian"
  | "South Indian"
  | "Gujarati"
  | "Maharashtrian"
  | "Street Food"
  | "Rice Dishes"
  | "Sweets";

export type NutritionPer100g = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
};

export type RecipeIngredient = {
  name: string;
  gramsPerServing: number;
};

export type IndianFoodEntry = {
  id: string;
  name: string;
  category: IndianCuisineCategory;
  aliases: string[];
  standardServingLabel: string;
  standardServingGrams: number;
  cookingMethod: string;
  defaultPrep: PreparationStyle;
  per100g: NutritionPer100g;
  /** Standard visible/hidden oil or ghee in grams per standard serving */
  oilGPerServing: number;
  ingredients: RecipeIngredient[];
  /** Visually similar dishes users often confuse with this item */
  similarIds: string[];
  /** Optional explicit overrides for preparation variants (kcal/fat delta per 100g) */
  prepOverrides?: Partial<Record<PreparationStyle, Partial<NutritionPer100g> & { extraOilGPerServing?: number }>>;
  source: "IFCT/USDA estimate";
};

export const PREP_STYLE_LABELS: Record<PreparationStyle, string> = {
  homemade: "Homemade",
  restaurant: "Restaurant",
  street_food: "Street Food",
};

/**
 * Default deterministic preparation adjustments per 100g when a dish
 * does not specify an explicit override.
 */
export const DEFAULT_PREP_DELTAS: Record<
  PreparationStyle,
  { extraOilGPer100g: number; extraCarbsGPer100g: number }
> = {
  homemade: { extraOilGPer100g: 0, extraCarbsGPer100g: 0 },
  restaurant: { extraOilGPer100g: 3.5, extraCarbsGPer100g: 1.5 },
  street_food: { extraOilGPer100g: 5.0, extraCarbsGPer100g: 2.0 },
};

export const INDIAN_FOOD_CATALOG: IndianFoodEntry[] = [
  // ── North Indian (14) ───────────────────────────────────────────────────────
  {
    id: "roti_plain",
    name: "Roti / Chapati (Plain)",
    category: "North Indian",
    aliases: ["roti", "chapati", "phulka", "dry roti", "wheat roti", "tawa roti"],
    standardServingLabel: "1 medium roti",
    standardServingGrams: 35,
    cookingMethod: "Dry tawa roasted",
    defaultPrep: "homemade",
    per100g: { calories: 255, protein_g: 8.8, carbs_g: 49.0, fat_g: 2.4, fiber_g: 6.5 },
    oilGPerServing: 0.5,
    ingredients: [{ name: "Whole wheat atta", gramsPerServing: 26 }, { name: "Water", gramsPerServing: 18 }],
    similarIds: ["roti_ghee", "paratha_plain", "jowar_bhakri"],
    prepOverrides: {
      restaurant: { calories: 295, fat_g: 6.5, extraOilGPerServing: 1.5 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "roti_ghee",
    name: "Ghee Roti / Butter Chapati",
    category: "North Indian",
    aliases: ["ghee roti", "butter roti", "ghee chapati", "tandoori butter roti", "chupdi roti"],
    standardServingLabel: "1 medium ghee roti",
    standardServingGrams: 40,
    cookingMethod: "Tawa roasted, brushed with ghee",
    defaultPrep: "homemade",
    per100g: { calories: 315, protein_g: 8.0, carbs_g: 44.0, fat_g: 11.5, fiber_g: 5.8 },
    oilGPerServing: 4,
    ingredients: [{ name: "Whole wheat atta", gramsPerServing: 26 }, { name: "Ghee", gramsPerServing: 4 }],
    similarIds: ["roti_plain", "paratha_plain", "naan"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "paratha_plain",
    name: "Plain Paratha",
    category: "North Indian",
    aliases: ["paratha", "plain paratha", "laccha paratha", "triangle paratha"],
    standardServingLabel: "1 medium paratha",
    standardServingGrams: 70,
    cookingMethod: "Shallow pan-fried with oil/ghee",
    defaultPrep: "homemade",
    per100g: { calories: 310, protein_g: 6.8, carbs_g: 43.0, fat_g: 12.2, fiber_g: 5.0 },
    oilGPerServing: 7,
    ingredients: [{ name: "Whole wheat atta", gramsPerServing: 45 }, { name: "Ghee/Oil", gramsPerServing: 7 }],
    similarIds: ["aloo_paratha", "roti_ghee", "methi_thepla"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "aloo_paratha",
    name: "Aloo Paratha",
    category: "North Indian",
    aliases: ["aloo paratha", "potato paratha", "stuffed paratha", "aalu paratha"],
    standardServingLabel: "1 stuffed paratha",
    standardServingGrams: 130,
    cookingMethod: "Stuffed & shallow-fried",
    defaultPrep: "homemade",
    per100g: { calories: 240, protein_g: 5.2, carbs_g: 35.0, fat_g: 8.8, fiber_g: 3.8 },
    oilGPerServing: 8,
    ingredients: [
      { name: "Whole wheat atta", gramsPerServing: 50 },
      { name: "Boiled potato filling", gramsPerServing: 60 },
      { name: "Ghee/Oil", gramsPerServing: 8 },
    ],
    similarIds: ["paratha_plain", "roti_ghee", "puran_poli"],
    prepOverrides: {
      restaurant: { calories: 290, fat_g: 14.0, extraOilGPerServing: 6 },
      street_food: { calories: 305, fat_g: 15.5, extraOilGPerServing: 8 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "naan",
    name: "Naan / Butter Naan",
    category: "North Indian",
    aliases: ["naan", "butter naan", "garlic naan", "tandoori naan"],
    standardServingLabel: "1 piece naan",
    standardServingGrams: 95,
    cookingMethod: "Tandoor baked",
    defaultPrep: "restaurant",
    per100g: { calories: 295, protein_g: 9.0, carbs_g: 49.0, fat_g: 6.5, fiber_g: 2.3 },
    oilGPerServing: 5,
    ingredients: [{ name: "Refined flour (maida)", gramsPerServing: 65 }, { name: "Curd/Milk", gramsPerServing: 18 }, { name: "Butter", gramsPerServing: 5 }],
    similarIds: ["roti_ghee", "paratha_plain", "roti_plain"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "dal_tadka",
    name: "Homemade Dal Tadka / Dal Fry",
    category: "North Indian",
    aliases: ["dal", "daal", "dal tadka", "dal fry", "toor dal", "moong dal", "masoor dal", "yellow dal", "lentil curry"],
    standardServingLabel: "1 medium katori",
    standardServingGrams: 175,
    cookingMethod: "Pressure cooked & tempered",
    defaultPrep: "homemade",
    per100g: { calories: 98, protein_g: 5.8, carbs_g: 13.5, fat_g: 2.2, fiber_g: 3.4 },
    oilGPerServing: 3.5,
    ingredients: [
      { name: "Cooked toor/moong dal", gramsPerServing: 140 },
      { name: "Onion/Tomato tadka", gramsPerServing: 30 },
      { name: "Ghee/Oil", gramsPerServing: 3.5 },
    ],
    similarIds: ["dal_makhani", "sambar", "kadhi_gujarati"],
    prepOverrides: {
      restaurant: { calories: 138, fat_g: 6.5, extraOilGPerServing: 7 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "dal_makhani",
    name: "Dal Makhani",
    category: "North Indian",
    aliases: ["dal makhani", "black dal", "makhani dal", "creamy dal", "kali dal"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Slow-simmered with butter & cream",
    defaultPrep: "restaurant",
    per100g: { calories: 150, protein_g: 5.4, carbs_g: 13.2, fat_g: 8.2, fiber_g: 3.2 },
    oilGPerServing: 12,
    ingredients: [
      { name: "Whole urad dal & rajma", gramsPerServing: 120 },
      { name: "Tomato puree", gramsPerServing: 40 },
      { name: "Butter & cream", gramsPerServing: 12 },
    ],
    similarIds: ["dal_tadka", "rajma", "chole"],
    prepOverrides: {
      homemade: { calories: 118, fat_g: 4.5, extraOilGPerServing: -6 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "rajma",
    name: "Rajma Masala",
    category: "North Indian",
    aliases: ["rajma", "rajma masala", "kidney bean curry", "red bean curry"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Simmered in onion-tomato gravy",
    defaultPrep: "homemade",
    per100g: { calories: 115, protein_g: 6.4, carbs_g: 16.5, fat_g: 2.6, fiber_g: 4.8 },
    oilGPerServing: 4.5,
    ingredients: [{ name: "Cooked rajma", gramsPerServing: 120 }, { name: "Onion-tomato masala", gramsPerServing: 55 }, { name: "Oil", gramsPerServing: 4.5 }],
    similarIds: ["chole", "dal_makhani", "dal_tadka"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "chole",
    name: "Chole / Chana Masala",
    category: "North Indian",
    aliases: ["chole", "chana masala", "pindi chole", "chickpea curry", "kabuli chana"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Simmered spiced chickpeas",
    defaultPrep: "homemade",
    per100g: { calories: 128, protein_g: 6.0, carbs_g: 18.2, fat_g: 3.4, fiber_g: 5.0 },
    oilGPerServing: 5.5,
    ingredients: [{ name: "Cooked chickpeas", gramsPerServing: 125 }, { name: "Spiced onion-tomato gravy", gramsPerServing: 50 }, { name: "Oil", gramsPerServing: 5.5 }],
    similarIds: ["rajma", "dal_makhani", "misal_pav"],
    prepOverrides: {
      restaurant: { calories: 165, fat_g: 7.5, extraOilGPerServing: 7 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "paneer_butter_masala",
    name: "Paneer Butter Masala",
    category: "North Indian",
    aliases: ["paneer butter masala", "shahi paneer", "paneer makhani", "paneer tikka masala"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Rich cashew-tomato-butter gravy",
    defaultPrep: "restaurant",
    per100g: { calories: 182, protein_g: 7.0, carbs_g: 7.2, fat_g: 14.0, fiber_g: 1.5 },
    oilGPerServing: 16,
    ingredients: [{ name: "Paneer cubes", gramsPerServing: 70 }, { name: "Cashew-tomato gravy", gramsPerServing: 90 }, { name: "Butter & cream", gramsPerServing: 16 }],
    similarIds: ["matar_paneer", "palak_paneer", "butter_chicken"],
    prepOverrides: {
      homemade: { calories: 148, fat_g: 10.0, extraOilGPerServing: -7 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "palak_paneer",
    name: "Palak Paneer",
    category: "North Indian",
    aliases: ["palak paneer", "saag paneer", "spinach paneer"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Pureed spinach simmered with paneer",
    defaultPrep: "homemade",
    per100g: { calories: 142, protein_g: 7.4, carbs_g: 5.0, fat_g: 10.2, fiber_g: 2.6 },
    oilGPerServing: 7,
    ingredients: [{ name: "Spinach puree", gramsPerServing: 100 }, { name: "Paneer cubes", gramsPerServing: 65 }, { name: "Ghee/Oil", gramsPerServing: 7 }],
    similarIds: ["matar_paneer", "paneer_butter_masala", "aloo_gobi"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "matar_paneer",
    name: "Matar Paneer",
    category: "North Indian",
    aliases: ["matar paneer", "mutter paneer", "paneer peas curry"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Simmered tomato gravy with peas & paneer",
    defaultPrep: "homemade",
    per100g: { calories: 152, protein_g: 7.2, carbs_g: 8.6, fat_g: 9.8, fiber_g: 2.8 },
    oilGPerServing: 7,
    ingredients: [{ name: "Paneer", gramsPerServing: 60 }, { name: "Green peas", gramsPerServing: 45 }, { name: "Tomato gravy", gramsPerServing: 68 }, { name: "Oil", gramsPerServing: 7 }],
    similarIds: ["paneer_butter_masala", "palak_paneer", "aloo_gobi"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "aloo_gobi",
    name: "Aloo Gobi",
    category: "North Indian",
    aliases: ["aloo gobi", "gobi aloo", "cauliflower potato", "gobhi sabzi"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 160,
    cookingMethod: "Dry sautéed sabzi",
    defaultPrep: "homemade",
    per100g: { calories: 102, protein_g: 2.4, carbs_g: 13.5, fat_g: 4.3, fiber_g: 3.1 },
    oilGPerServing: 6,
    ingredients: [{ name: "Cauliflower", gramsPerServing: 85 }, { name: "Potato", gramsPerServing: 60 }, { name: "Oil", gramsPerServing: 6 }],
    similarIds: ["bhindi_masala", "baingan_bharta", "undhiyu"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "butter_chicken",
    name: "Butter Chicken / Murgh Makhani",
    category: "North Indian",
    aliases: ["butter chicken", "murgh makhani", "chicken tikka masala"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Tandoori chicken in butter-cream gravy",
    defaultPrep: "restaurant",
    per100g: { calories: 176, protein_g: 11.2, carbs_g: 5.2, fat_g: 12.2, fiber_g: 1.0 },
    oilGPerServing: 14,
    ingredients: [{ name: "Chicken", gramsPerServing: 95 }, { name: "Tomato-cashew gravy", gramsPerServing: 70 }, { name: "Butter & cream", gramsPerServing: 14 }],
    similarIds: ["chicken_curry", "paneer_butter_masala", "tandoori_chicken"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "chicken_curry",
    name: "Homestyle Chicken Curry",
    category: "North Indian",
    aliases: ["chicken curry", "chicken masala", "murgh curry", "chicken gravy"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Simmered spiced gravy",
    defaultPrep: "homemade",
    per100g: { calories: 138, protein_g: 12.2, carbs_g: 4.2, fat_g: 7.8, fiber_g: 1.2 },
    oilGPerServing: 8,
    ingredients: [{ name: "Chicken", gramsPerServing: 100 }, { name: "Onion-tomato gravy", gramsPerServing: 72 }, { name: "Oil", gramsPerServing: 8 }],
    similarIds: ["butter_chicken", "egg_curry", "tandoori_chicken"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "tandoori_chicken",
    name: "Tandoori Chicken",
    category: "North Indian",
    aliases: ["tandoori chicken", "chicken tikka", "grilled chicken tikka"],
    standardServingLabel: "2 pieces",
    standardServingGrams: 180,
    cookingMethod: "Yogurt-marinated & char-grilled",
    defaultPrep: "restaurant",
    per100g: { calories: 162, protein_g: 23.0, carbs_g: 2.5, fat_g: 6.5, fiber_g: 0.4 },
    oilGPerServing: 5,
    ingredients: [{ name: "Chicken", gramsPerServing: 155 }, { name: "Spiced curd marinade", gramsPerServing: 20 }, { name: "Oil/Butter brush", gramsPerServing: 5 }],
    similarIds: ["chicken_curry", "butter_chicken", "paneer_tikka"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "paneer_tikka",
    name: "Paneer Tikka",
    category: "North Indian",
    aliases: ["paneer tikka", "grilled paneer", "tandoori paneer"],
    standardServingLabel: "6 pieces",
    standardServingGrams: 150,
    cookingMethod: "Char-grilled with spiced curd",
    defaultPrep: "restaurant",
    per100g: { calories: 198, protein_g: 13.0, carbs_g: 5.2, fat_g: 13.8, fiber_g: 1.4 },
    oilGPerServing: 6,
    ingredients: [{ name: "Paneer", gramsPerServing: 105 }, { name: "Bell pepper & onion", gramsPerServing: 30 }, { name: "Curd marinade & oil", gramsPerServing: 15 }],
    similarIds: ["tandoori_chicken", "paneer_butter_masala", "matar_paneer"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "bhindi_masala",
    name: "Bhindi Masala",
    category: "North Indian",
    aliases: ["bhindi", "bhindi masala", "okra", "bhindi fry"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 150,
    cookingMethod: "Pan-sautéed okra",
    defaultPrep: "homemade",
    per100g: { calories: 95, protein_g: 2.0, carbs_g: 9.0, fat_g: 5.5, fiber_g: 3.4 },
    oilGPerServing: 7,
    ingredients: [{ name: "Okra (bhindi)", gramsPerServing: 120 }, { name: "Onion & spices", gramsPerServing: 23 }, { name: "Oil", gramsPerServing: 7 }],
    similarIds: ["aloo_gobi", "baingan_bharta", "undhiyu"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "baingan_bharta",
    name: "Baingan Bharta",
    category: "North Indian",
    aliases: ["baingan bharta", "brinjal bharta", "eggplant mash"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 160,
    cookingMethod: "Flame-roasted & sautéed",
    defaultPrep: "homemade",
    per100g: { calories: 88, protein_g: 1.8, carbs_g: 8.6, fat_g: 5.0, fiber_g: 3.6 },
    oilGPerServing: 6.5,
    ingredients: [{ name: "Roasted eggplant", gramsPerServing: 120 }, { name: "Onion-tomato & peas", gramsPerServing: 33 }, { name: "Oil", gramsPerServing: 6.5 }],
    similarIds: ["aloo_gobi", "bhindi_masala", "dal_tadka"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "egg_curry",
    name: "Egg Curry (Anda Curry)",
    category: "North Indian",
    aliases: ["egg curry", "anda curry", "boiled egg curry"],
    standardServingLabel: "2 eggs with gravy",
    standardServingGrams: 200,
    cookingMethod: "Boiled eggs in spiced gravy",
    defaultPrep: "homemade",
    per100g: { calories: 132, protein_g: 7.5, carbs_g: 4.5, fat_g: 9.2, fiber_g: 1.0 },
    oilGPerServing: 7,
    ingredients: [{ name: "Boiled eggs (2)", gramsPerServing: 100 }, { name: "Onion-tomato gravy", gramsPerServing: 93 }, { name: "Oil", gramsPerServing: 7 }],
    similarIds: ["chicken_curry", "boiled_egg", "rajma"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "boiled_egg",
    name: "Boiled Egg",
    category: "North Indian",
    aliases: ["boiled egg", "hard boiled egg", "egg", "anda"],
    standardServingLabel: "1 large egg",
    standardServingGrams: 50,
    cookingMethod: "Boiled",
    defaultPrep: "homemade",
    per100g: { calories: 155, protein_g: 12.6, carbs_g: 1.1, fat_g: 10.6, fiber_g: 0.0 },
    oilGPerServing: 0,
    ingredients: [{ name: "Egg", gramsPerServing: 50 }],
    similarIds: ["egg_curry", "paneer_tikka", "tandoori_chicken"],
    source: "IFCT/USDA estimate",
  },

  // ── South Indian (9) ────────────────────────────────────────────────────────
  {
    id: "idli",
    name: "Idli (Steamed)",
    category: "South Indian",
    aliases: ["idli", "idly", "steamed idli", "rava idli"],
    standardServingLabel: "2 medium idlis",
    standardServingGrams: 110,
    cookingMethod: "Fermented batter, steamed",
    defaultPrep: "homemade",
    per100g: { calories: 122, protein_g: 3.6, carbs_g: 24.5, fat_g: 0.5, fiber_g: 1.8 },
    oilGPerServing: 0.5,
    ingredients: [{ name: "Fermented rice-urad batter", gramsPerServing: 110 }],
    similarIds: ["dosa_plain", "dhokla", "medu_vada"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "dosa_plain",
    name: "Plain Dosa",
    category: "South Indian",
    aliases: ["plain dosa", "dosa", "paper dosa", "sada dosa"],
    standardServingLabel: "1 medium dosa",
    standardServingGrams: 95,
    cookingMethod: "Griddle cooked with light oil",
    defaultPrep: "homemade",
    per100g: { calories: 168, protein_g: 4.0, carbs_g: 28.0, fat_g: 4.2, fiber_g: 1.8 },
    oilGPerServing: 3.5,
    ingredients: [{ name: "Fermented rice-urad batter", gramsPerServing: 90 }, { name: "Oil", gramsPerServing: 3.5 }],
    similarIds: ["masala_dosa", "uttapam", "moong_dal_chilla"],
    prepOverrides: {
      restaurant: { calories: 215, fat_g: 8.5, extraOilGPerServing: 4.5 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "masala_dosa",
    name: "Masala Dosa",
    category: "South Indian",
    aliases: ["masala dosa", "mysore masala dosa", "aloo dosa", "ghee roast masala dosa"],
    standardServingLabel: "1 masala dosa",
    standardServingGrams: 180,
    cookingMethod: "Crispy crepe with spiced potato filling",
    defaultPrep: "restaurant",
    per100g: { calories: 182, protein_g: 3.8, carbs_g: 27.0, fat_g: 6.5, fiber_g: 2.3 },
    oilGPerServing: 9,
    ingredients: [
      { name: "Fermented dosa batter", gramsPerServing: 95 },
      { name: "Spiced potato masala", gramsPerServing: 76 },
      { name: "Oil/Ghee", gramsPerServing: 9 },
    ],
    similarIds: ["dosa_plain", "uttapam", "idli"],
    prepOverrides: {
      homemade: { calories: 152, fat_g: 3.8, extraOilGPerServing: -4.5 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "uttapam",
    name: "Uttapam (Onion/Veg)",
    category: "South Indian",
    aliases: ["uttapam", "uthappam", "onion uttapam", "veg uttapam"],
    standardServingLabel: "1 medium uttapam",
    standardServingGrams: 150,
    cookingMethod: "Thick fermented pancake, pan-cooked",
    defaultPrep: "homemade",
    per100g: { calories: 155, protein_g: 4.4, carbs_g: 26.0, fat_g: 3.8, fiber_g: 2.5 },
    oilGPerServing: 4.5,
    ingredients: [{ name: "Idli/dosa batter", gramsPerServing: 115 }, { name: "Onion, tomato & chili", gramsPerServing: 30 }, { name: "Oil", gramsPerServing: 4.5 }],
    similarIds: ["dosa_plain", "masala_dosa", "besan_chilla"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "medu_vada",
    name: "Medu Vada",
    category: "South Indian",
    aliases: ["medu vada", "vada", "urad vada", "ulundu vada"],
    standardServingLabel: "2 pieces",
    standardServingGrams: 100,
    cookingMethod: "Deep-fried lentil fritter",
    defaultPrep: "restaurant",
    per100g: { calories: 265, protein_g: 7.4, carbs_g: 28.5, fat_g: 13.0, fiber_g: 3.5 },
    oilGPerServing: 12,
    ingredients: [{ name: "Urad dal batter", gramsPerServing: 88 }, { name: "Deep-frying oil absorbed", gramsPerServing: 12 }],
    similarIds: ["idli", "samosa", "kachori"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "sambar",
    name: "Sambar",
    category: "South Indian",
    aliases: ["sambar", "sambhar", "idli sambar", "lentil veg stew"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Simmered lentil & tamarind stew",
    defaultPrep: "homemade",
    per100g: { calories: 66, protein_g: 3.0, carbs_g: 10.2, fat_g: 1.5, fiber_g: 2.6 },
    oilGPerServing: 2,
    ingredients: [{ name: "Toor dal", gramsPerServing: 60 }, { name: "Drumstick/veg & tamarind", gramsPerServing: 118 }, { name: "Oil", gramsPerServing: 2 }],
    similarIds: ["rasam", "dal_tadka", "kadhi_gujarati"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "rasam",
    name: "Rasam",
    category: "South Indian",
    aliases: ["rasam", "pepper rasam", "tomato rasam"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Thin tamarind-tomato spiced broth",
    defaultPrep: "homemade",
    per100g: { calories: 28, protein_g: 1.0, carbs_g: 4.5, fat_g: 0.6, fiber_g: 0.8 },
    oilGPerServing: 1,
    ingredients: [{ name: "Tomato & tamarind broth", gramsPerServing: 170 }, { name: "Oil/Ghee tadka", gramsPerServing: 1 }],
    similarIds: ["sambar", "dal_tadka", "kadhi_gujarati"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "pongal",
    name: "Ven Pongal (Khara Pongal)",
    category: "South Indian",
    aliases: ["pongal", "ven pongal", "khara pongal", "ghee pongal"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 200,
    cookingMethod: "Pressure-cooked rice, moong dal & ghee",
    defaultPrep: "homemade",
    per100g: { calories: 145, protein_g: 4.2, carbs_g: 20.5, fat_g: 5.0, fiber_g: 1.8 },
    oilGPerServing: 8,
    ingredients: [{ name: "Rice & moong dal", gramsPerServing: 185 }, { name: "Ghee & cashews", gramsPerServing: 8 }],
    similarIds: ["khichdi_gujarati", "upma", "curd_rice"],
    prepOverrides: {
      restaurant: { calories: 185, fat_g: 9.0, extraOilGPerServing: 8 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "upma",
    name: "Rava Upma",
    category: "South Indian",
    aliases: ["upma", "rava upma", "sooji upma", "uppma"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Roasted semolina cooked with veggies",
    defaultPrep: "homemade",
    per100g: { calories: 118, protein_g: 2.8, carbs_g: 18.2, fat_g: 3.6, fiber_g: 1.6 },
    oilGPerServing: 5,
    ingredients: [{ name: "Sooji (semolina)", gramsPerServing: 55 }, { name: "Vegetables & water", gramsPerServing: 120 }, { name: "Oil/Ghee", gramsPerServing: 5 }],
    similarIds: ["poha", "pongal", "sabudana_khichdi"],
    source: "IFCT/USDA estimate",
  },

  // ── Gujarati (9) ────────────────────────────────────────────────────────────
  {
    id: "dhokla",
    name: "Khaman Dhokla",
    category: "Gujarati",
    aliases: ["dhokla", "khaman", "khaman dhokla", "besan dhokla", "nylon khaman"],
    standardServingLabel: "4 medium pieces",
    standardServingGrams: 140,
    cookingMethod: "Steamed gram-flour cake with tadka",
    defaultPrep: "homemade",
    per100g: { calories: 148, protein_g: 5.4, carbs_g: 24.0, fat_g: 3.4, fiber_g: 2.6 },
    oilGPerServing: 4,
    ingredients: [{ name: "Besan batter", gramsPerServing: 130 }, { name: "Mustard oil tadka & sugar", gramsPerServing: 10 }],
    similarIds: ["khandvi", "handvo", "idli"],
    prepOverrides: {
      street_food: { calories: 175, fat_g: 5.2, carbs_g: 27.0, extraOilGPerServing: 3.5 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "khandvi",
    name: "Khandvi",
    category: "Gujarati",
    aliases: ["khandvi", "gujarati khandvi", "patudi"],
    standardServingLabel: "6 small rolls",
    standardServingGrams: 120,
    cookingMethod: "Steamed besan-buttermilk rolls",
    defaultPrep: "homemade",
    per100g: { calories: 132, protein_g: 5.2, carbs_g: 16.5, fat_g: 4.8, fiber_g: 2.0 },
    oilGPerServing: 4.5,
    ingredients: [{ name: "Besan & buttermilk", gramsPerServing: 110 }, { name: "Coconut garnish & tadka", gramsPerServing: 10 }],
    similarIds: ["dhokla", "handvo", "besan_chilla"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "methi_thepla",
    name: "Methi Thepla",
    category: "Gujarati",
    aliases: ["thepla", "methi thepla", "gujarati thepla"],
    standardServingLabel: "2 medium theplas",
    standardServingGrams: 90,
    cookingMethod: "Spiced fenugreek flatbread, shallow-cooked",
    defaultPrep: "homemade",
    per100g: { calories: 268, protein_g: 6.8, carbs_g: 38.0, fat_g: 9.2, fiber_g: 5.4 },
    oilGPerServing: 7,
    ingredients: [{ name: "Whole wheat & besan flour", gramsPerServing: 60 }, { name: "Methi leaves & curd", gramsPerServing: 23 }, { name: "Oil", gramsPerServing: 7 }],
    similarIds: ["paratha_plain", "roti_ghee", "puran_poli"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "undhiyu",
    name: "Undhiyu",
    category: "Gujarati",
    aliases: ["undhiyu", "surti undhiyu", "gujarati undhiyu"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Slow-cooked mixed winter veg & muthiya",
    defaultPrep: "homemade",
    per100g: { calories: 158, protein_g: 3.8, carbs_g: 16.2, fat_g: 8.8, fiber_g: 4.6 },
    oilGPerServing: 14,
    ingredients: [{ name: "Surti papdi, yam, potato, brinjal", gramsPerServing: 135 }, { name: "Methi muthiya", gramsPerServing: 31 }, { name: "Oil & coconut-peanut masala", gramsPerServing: 14 }],
    similarIds: ["aloo_gobi", "pav_bhaji", "handvo"],
    prepOverrides: {
      restaurant: { calories: 195, fat_g: 12.5, extraOilGPerServing: 7 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "khichdi_gujarati",
    name: "Gujarati Khichdi (Moong Dal)",
    category: "Gujarati",
    aliases: ["khichdi", "moong dal khichdi", "dal khichdi", "gujarati khichdi", "masala khichdi"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 220,
    cookingMethod: "Pressure-cooked rice & yellow moong dal",
    defaultPrep: "homemade",
    per100g: { calories: 118, protein_g: 4.4, carbs_g: 19.6, fat_g: 2.3, fiber_g: 2.2 },
    oilGPerServing: 4.5,
    ingredients: [{ name: "Rice & moong dal", gramsPerServing: 215 }, { name: "Ghee", gramsPerServing: 4.5 }],
    similarIds: ["pongal", "curd_rice", "pulao"],
    prepOverrides: {
      restaurant: { calories: 152, fat_g: 5.8, extraOilGPerServing: 7 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "kadhi_gujarati",
    name: "Gujarati Kadhi",
    category: "Gujarati",
    aliases: ["kadhi", "gujarati kadhi", "dahi kadhi", "kadhi pakora"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Simmered spiced buttermilk & besan",
    defaultPrep: "homemade",
    per100g: { calories: 64, protein_g: 2.4, carbs_g: 8.5, fat_g: 2.2, fiber_g: 0.6 },
    oilGPerServing: 3,
    ingredients: [{ name: "Buttermilk & besan", gramsPerServing: 170 }, { name: "Jaggery/Sugar & ghee tadka", gramsPerServing: 10 }],
    similarIds: ["dal_tadka", "sambar", "rasam"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "fafda",
    name: "Fafda",
    category: "Gujarati",
    aliases: ["fafda", "fafda gathiya", "gathiya"],
    standardServingLabel: "1 serving plate",
    standardServingGrams: 70,
    cookingMethod: "Deep-fried gram-flour strips",
    defaultPrep: "street_food",
    per100g: { calories: 470, protein_g: 12.0, carbs_g: 45.0, fat_g: 27.0, fiber_g: 5.0 },
    oilGPerServing: 18,
    ingredients: [{ name: "Besan dough", gramsPerServing: 52 }, { name: "Frying oil absorbed", gramsPerServing: 18 }],
    similarIds: ["dhokla", "kachori", "samosa"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "handvo",
    name: "Handvo",
    category: "Gujarati",
    aliases: ["handvo", "gujarati handvo", "lentil cake"],
    standardServingLabel: "2 medium slices",
    standardServingGrams: 150,
    cookingMethod: "Pan-baked fermented lentil-rice-lauki cake",
    defaultPrep: "homemade",
    per100g: { calories: 168, protein_g: 5.8, carbs_g: 24.5, fat_g: 5.2, fiber_g: 3.0 },
    oilGPerServing: 6.5,
    ingredients: [{ name: "Rice-lentil batter & bottle gourd", gramsPerServing: 140 }, { name: "Oil & sesame tadka", gramsPerServing: 10 }],
    similarIds: ["dhokla", "uttapam", "khandvi"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "dal_dhokli",
    name: "Dal Dhokli",
    category: "Gujarati",
    aliases: ["dal dhokli", "gujarati dal dhokli"],
    standardServingLabel: "1 large bowl",
    standardServingGrams: 240,
    cookingMethod: "Wheat strips simmered in spiced toor dal",
    defaultPrep: "homemade",
    per100g: { calories: 138, protein_g: 5.2, carbs_g: 22.0, fat_g: 3.2, fiber_g: 3.0 },
    oilGPerServing: 6,
    ingredients: [{ name: "Spiced toor dal", gramsPerServing: 150 }, { name: "Whole wheat dhokli strips", gramsPerServing: 80 }, { name: "Ghee & peanuts", gramsPerServing: 10 }],
    similarIds: ["dal_tadka", "khichdi_gujarati", "sambar"],
    source: "IFCT/USDA estimate",
  },

  // ── Maharashtrian (5) ───────────────────────────────────────────────────────
  {
    id: "poha",
    name: "Poha (Kanda Poha)",
    category: "Maharashtrian",
    aliases: ["poha", "kanda poha", "batata poha", "indori poha", "flattened rice"],
    standardServingLabel: "1 medium plate",
    standardServingGrams: 180,
    cookingMethod: "Steamed flattened rice tempered with onion & peanuts",
    defaultPrep: "homemade",
    per100g: { calories: 130, protein_g: 2.8, carbs_g: 22.0, fat_g: 3.5, fiber_g: 1.8 },
    oilGPerServing: 5,
    ingredients: [{ name: "Flattened rice (poha)", gramsPerServing: 135 }, { name: "Onion, potato & peanuts", gramsPerServing: 40 }, { name: "Oil", gramsPerServing: 5 }],
    similarIds: ["upma", "sabudana_khichdi", "lemon_rice"],
    prepOverrides: {
      street_food: { calories: 175, fat_g: 7.5, carbs_g: 24.0, extraOilGPerServing: 7 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "misal_pav",
    name: "Misal Pav",
    category: "Maharashtrian",
    aliases: ["misal pav", "misal", "kolhapuri misal", "puneri misal"],
    standardServingLabel: "1 bowl misal + 2 pav",
    standardServingGrams: 280,
    cookingMethod: "Sprouted moth curry topped with farsan & spicy oil",
    defaultPrep: "street_food",
    per100g: { calories: 162, protein_g: 5.5, carbs_g: 21.0, fat_g: 6.2, fiber_g: 3.4 },
    oilGPerServing: 13,
    ingredients: [{ name: "Sprouted moth curry (usal)", gramsPerServing: 150 }, { name: "Farsan/Sev", gramsPerServing: 30 }, { name: "2 Pav buns", gramsPerServing: 87 }, { name: "Spicy oil (tarri)", gramsPerServing: 13 }],
    similarIds: ["pav_bhaji", "chole", "vada_pav"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "vada_pav",
    name: "Vada Pav",
    category: "Maharashtrian",
    aliases: ["vada pav", "wada pav", "mumbai vada pav"],
    standardServingLabel: "1 vada pav",
    standardServingGrams: 140,
    cookingMethod: "Deep-fried potato vada in soft pav bun",
    defaultPrep: "street_food",
    per100g: { calories: 222, protein_g: 4.8, carbs_g: 31.0, fat_g: 8.8, fiber_g: 2.2 },
    oilGPerServing: 11,
    ingredients: [{ name: "Pav bun", gramsPerServing: 50 }, { name: "Batata vada (fried)", gramsPerServing: 79 }, { name: "Chutney & oil", gramsPerServing: 11 }],
    similarIds: ["samosa", "pav_bhaji", "misal_pav"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "puran_poli",
    name: "Puran Poli",
    category: "Maharashtrian",
    aliases: ["puran poli", "sweet flatbread", "bobbatlu", "holige"],
    standardServingLabel: "1 medium puran poli",
    standardServingGrams: 110,
    cookingMethod: "Sweet chana dal-jaggery stuffed flatbread with ghee",
    defaultPrep: "homemade",
    per100g: { calories: 278, protein_g: 5.8, carbs_g: 49.0, fat_g: 6.5, fiber_g: 3.4 },
    oilGPerServing: 6,
    ingredients: [{ name: "Whole wheat dough", gramsPerServing: 44 }, { name: "Chana dal & jaggery puran", gramsPerServing: 60 }, { name: "Ghee", gramsPerServing: 6 }],
    similarIds: ["aloo_paratha", "methi_thepla", "ladoo"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "sabudana_khichdi",
    name: "Sabudana Khichdi",
    category: "Maharashtrian",
    aliases: ["sabudana khichdi", "sago khichdi", "sabudana"],
    standardServingLabel: "1 medium plate",
    standardServingGrams: 180,
    cookingMethod: "Sautéed tapioca pearls, peanuts & potato",
    defaultPrep: "homemade",
    per100g: { calories: 192, protein_g: 3.2, carbs_g: 29.0, fat_g: 7.0, fiber_g: 1.4 },
    oilGPerServing: 8,
    ingredients: [{ name: "Soaked sabudana", gramsPerServing: 120 }, { name: "Roasted peanuts & potato", gramsPerServing: 52 }, { name: "Ghee/Oil", gramsPerServing: 8 }],
    similarIds: ["poha", "upma", "khichdi_gujarati"],
    source: "IFCT/USDA estimate",
  },

  // ── Street Food (6) ─────────────────────────────────────────────────────────
  {
    id: "pani_puri",
    name: "Pani Puri / Golgappa",
    category: "Street Food",
    aliases: ["pani puri", "panipuri", "golgappa", "puchka", "gupchup"],
    standardServingLabel: "6 pieces",
    standardServingGrams: 160,
    cookingMethod: "Crisp fried puris with spiced water & potato",
    defaultPrep: "street_food",
    per100g: { calories: 132, protein_g: 2.5, carbs_g: 22.5, fat_g: 3.2, fiber_g: 1.6 },
    oilGPerServing: 4.5,
    ingredients: [{ name: "Fried puris (6)", gramsPerServing: 36 }, { name: "Potato-chana filling", gramsPerServing: 60 }, { name: "Mint-tamarind water", gramsPerServing: 64 }],
    similarIds: ["sev_puri", "bhel_puri", "samosa"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "sev_puri",
    name: "Sev Puri",
    category: "Street Food",
    aliases: ["sev puri", "sevpuri", "papdi chaat"],
    standardServingLabel: "6 pieces",
    standardServingGrams: 160,
    cookingMethod: "Assembled crisp papdi with chutneys & sev",
    defaultPrep: "street_food",
    per100g: { calories: 215, protein_g: 4.2, carbs_g: 28.0, fat_g: 9.5, fiber_g: 2.4 },
    oilGPerServing: 13,
    ingredients: [{ name: "Fried papdi", gramsPerServing: 45 }, { name: "Potato & chutneys", gramsPerServing: 75 }, { name: "Sev", gramsPerServing: 40 }],
    similarIds: ["bhel_puri", "pani_puri", "samosa"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "bhel_puri",
    name: "Bhel Puri",
    category: "Street Food",
    aliases: ["bhel", "bhel puri", "bhelpuri", "jhal muri"],
    standardServingLabel: "1 medium plate",
    standardServingGrams: 150,
    cookingMethod: "Tossed puffed rice, chutneys & sev",
    defaultPrep: "street_food",
    per100g: { calories: 168, protein_g: 3.4, carbs_g: 28.0, fat_g: 4.8, fiber_g: 2.2 },
    oilGPerServing: 6,
    ingredients: [{ name: "Puffed rice (murmura)", gramsPerServing: 50 }, { name: "Onion, tomato & potato", gramsPerServing: 55 }, { name: "Sev & chutneys", gramsPerServing: 45 }],
    similarIds: ["sev_puri", "pani_puri", "poha"],
    prepOverrides: {
      homemade: { calories: 135, fat_g: 2.5, extraOilGPerServing: -3 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "pav_bhaji",
    name: "Pav Bhaji",
    category: "Street Food",
    aliases: ["pav bhaji", "pav bhaaji", "butter pav bhaji"],
    standardServingLabel: "1 plate (bhaji + 2 pav)",
    standardServingGrams: 280,
    cookingMethod: "Mashed spiced veg cooked in butter + toasted pav",
    defaultPrep: "street_food",
    per100g: { calories: 158, protein_g: 3.8, carbs_g: 20.5, fat_g: 6.8, fiber_g: 2.8 },
    oilGPerServing: 18,
    ingredients: [{ name: "Mixed veg bhaji", gramsPerServing: 172 }, { name: "2 Pav buns", gramsPerServing: 90 }, { name: "Butter", gramsPerServing: 18 }],
    similarIds: ["misal_pav", "vada_pav", "undhiyu"],
    prepOverrides: {
      homemade: { calories: 128, fat_g: 3.5, extraOilGPerServing: -10 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "samosa",
    name: "Samosa (Aloo)",
    category: "Street Food",
    aliases: ["samosa", "punjabi samosa", "aloo samosa", "samosa chaat"],
    standardServingLabel: "1 medium samosa",
    standardServingGrams: 85,
    cookingMethod: "Deep-fried pastry with spiced potato filling",
    defaultPrep: "street_food",
    per100g: { calories: 306, protein_g: 4.8, carbs_g: 33.0, fat_g: 16.5, fiber_g: 2.6 },
    oilGPerServing: 13,
    ingredients: [{ name: "Maida pastry", gramsPerServing: 32 }, { name: "Spiced potato-pea filling", gramsPerServing: 40 }, { name: "Oil absorbed", gramsPerServing: 13 }],
    similarIds: ["kachori", "vada_pav", "medu_vada"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "kachori",
    name: "Kachori (Dal/Pyaaz)",
    category: "Street Food",
    aliases: ["kachori", "dal kachori", "pyaaz kachori", "khasta kachori"],
    standardServingLabel: "1 medium kachori",
    standardServingGrams: 80,
    cookingMethod: "Deep-fried flaky stuffed pastry",
    defaultPrep: "street_food",
    per100g: { calories: 345, protein_g: 6.2, carbs_g: 34.0, fat_g: 20.5, fiber_g: 3.0 },
    oilGPerServing: 16,
    ingredients: [{ name: "Flaky maida crust", gramsPerServing: 36 }, { name: "Spiced lentil/onion filling", gramsPerServing: 28 }, { name: "Oil absorbed", gramsPerServing: 16 }],
    similarIds: ["samosa", "medu_vada", "fafda"],
    source: "IFCT/USDA estimate",
  },

  // ── Rice Dishes (7) ─────────────────────────────────────────────────────────
  {
    id: "steamed_rice",
    name: "Steamed White Rice",
    category: "Rice Dishes",
    aliases: ["white rice", "steamed rice", "plain rice", "basmati rice", "rice", "chawal", "bhat"],
    standardServingLabel: "1 medium cup cooked",
    standardServingGrams: 170,
    cookingMethod: "Boiled/steamed",
    defaultPrep: "homemade",
    per100g: { calories: 130, protein_g: 2.7, carbs_g: 28.2, fat_g: 0.3, fiber_g: 0.4 },
    oilGPerServing: 0,
    ingredients: [{ name: "Cooked white rice", gramsPerServing: 170 }],
    similarIds: ["jeera_rice", "pulao", "curd_rice"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "brown_rice",
    name: "Brown Rice (Cooked)",
    category: "Rice Dishes",
    aliases: ["brown rice", "whole grain rice"],
    standardServingLabel: "1 medium cup cooked",
    standardServingGrams: 170,
    cookingMethod: "Boiled/steamed",
    defaultPrep: "homemade",
    per100g: { calories: 112, protein_g: 2.6, carbs_g: 23.0, fat_g: 0.9, fiber_g: 1.8 },
    oilGPerServing: 0,
    ingredients: [{ name: "Cooked brown rice", gramsPerServing: 170 }],
    similarIds: ["steamed_rice", "pulao", "jeera_rice"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "jeera_rice",
    name: "Jeera Rice",
    category: "Rice Dishes",
    aliases: ["jeera rice", "cumin rice", "zeera rice"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 180,
    cookingMethod: "Steamed rice tempered with cumin & ghee",
    defaultPrep: "restaurant",
    per100g: { calories: 155, protein_g: 2.8, carbs_g: 26.5, fat_g: 4.0, fiber_g: 0.6 },
    oilGPerServing: 7,
    ingredients: [{ name: "Cooked basmati rice", gramsPerServing: 170 }, { name: "Ghee & cumin seeds", gramsPerServing: 10 }],
    similarIds: ["steamed_rice", "pulao", "lemon_rice"],
    prepOverrides: {
      homemade: { calories: 142, fat_g: 2.2, extraOilGPerServing: -3.5 },
    },
    source: "IFCT/USDA estimate",
  },
  {
    id: "pulao",
    name: "Vegetable Pulao",
    category: "Rice Dishes",
    aliases: ["pulao", "veg pulao", "pulav", "tawa pulao", "vegetable pulao"],
    standardServingLabel: "1 medium plate",
    standardServingGrams: 220,
    cookingMethod: "Sautéed veggies & aromatic rice",
    defaultPrep: "homemade",
    per100g: { calories: 138, protein_g: 3.0, carbs_g: 22.8, fat_g: 3.8, fiber_g: 1.9 },
    oilGPerServing: 7,
    ingredients: [{ name: "Cooked basmati rice", gramsPerServing: 155 }, { name: "Mixed vegetables", gramsPerServing: 58 }, { name: "Ghee/Oil", gramsPerServing: 7 }],
    similarIds: ["veg_biryani", "jeera_rice", "lemon_rice"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "veg_biryani",
    name: "Vegetable Biryani",
    category: "Rice Dishes",
    aliases: ["veg biryani", "vegetable biryani", "paneer biryani", "dum veg biryani"],
    standardServingLabel: "1 medium plate",
    standardServingGrams: 260,
    cookingMethod: "Layered dum-cooked spiced rice & veggies",
    defaultPrep: "restaurant",
    per100g: { calories: 142, protein_g: 3.4, carbs_g: 21.5, fat_g: 4.5, fiber_g: 2.0 },
    oilGPerServing: 10,
    ingredients: [{ name: "Spiced basmati rice", gramsPerServing: 175 }, { name: "Mixed veggies & curd masala", gramsPerServing: 75 }, { name: "Ghee/Oil", gramsPerServing: 10 }],
    similarIds: ["chicken_biryani", "pulao", "jeera_rice"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "chicken_biryani",
    name: "Chicken Biryani",
    category: "Rice Dishes",
    aliases: ["chicken biryani", "hyderabadi biryani", "dum biryani", "biryani"],
    standardServingLabel: "1 medium plate",
    standardServingGrams: 280,
    cookingMethod: "Layered dum-cooked spiced rice & chicken",
    defaultPrep: "restaurant",
    per100g: { calories: 162, protein_g: 8.2, carbs_g: 18.5, fat_g: 5.8, fiber_g: 1.0 },
    oilGPerServing: 13,
    ingredients: [{ name: "Basmati rice", gramsPerServing: 165 }, { name: "Chicken pieces", gramsPerServing: 92 }, { name: "Ghee/Oil & fried onion", gramsPerServing: 23 }],
    similarIds: ["veg_biryani", "pulao", "chicken_curry"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "lemon_rice",
    name: "Lemon Rice (Chitranna)",
    category: "Rice Dishes",
    aliases: ["lemon rice", "chitranna", "nimmakaya pulihora"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 200,
    cookingMethod: "Tempered rice with lemon, peanuts & mustard",
    defaultPrep: "homemade",
    per100g: { calories: 145, protein_g: 2.6, carbs_g: 24.5, fat_g: 4.0, fiber_g: 1.2 },
    oilGPerServing: 7,
    ingredients: [{ name: "Cooked rice", gramsPerServing: 175 }, { name: "Peanuts & lemon tadka", gramsPerServing: 18 }, { name: "Oil", gramsPerServing: 7 }],
    similarIds: ["poha", "curd_rice", "jeera_rice"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "curd_rice",
    name: "Curd Rice (Thayir Sadam)",
    category: "Rice Dishes",
    aliases: ["curd rice", "thayir sadam", "dahi chawal", "daddojanam"],
    standardServingLabel: "1 medium bowl",
    standardServingGrams: 220,
    cookingMethod: "Soft rice mixed with curd & light tadka",
    defaultPrep: "homemade",
    per100g: { calories: 112, protein_g: 3.6, carbs_g: 17.6, fat_g: 2.8, fiber_g: 0.4 },
    oilGPerServing: 3,
    ingredients: [{ name: "Soft cooked rice", gramsPerServing: 120 }, { name: "Curd (yogurt)", gramsPerServing: 95 }, { name: "Oil tadka", gramsPerServing: 5 }],
    similarIds: ["steamed_rice", "khichdi_gujarati", "lemon_rice"],
    source: "IFCT/USDA estimate",
  },

  // ── Sweets (6) ──────────────────────────────────────────────────────────────
  {
    id: "gulab_jamun",
    name: "Gulab Jamun",
    category: "Sweets",
    aliases: ["gulab jamun", "gulab jamoon", "kala jamun"],
    standardServingLabel: "2 medium pieces",
    standardServingGrams: 90,
    cookingMethod: "Deep-fried khoya balls soaked in sugar syrup",
    defaultPrep: "restaurant",
    per100g: { calories: 332, protein_g: 4.5, carbs_g: 49.0, fat_g: 13.0, fiber_g: 0.5 },
    oilGPerServing: 10,
    ingredients: [{ name: "Khoya/milk solids", gramsPerServing: 40 }, { name: "Sugar syrup", gramsPerServing: 40 }, { name: "Frying ghee/oil", gramsPerServing: 10 }],
    similarIds: ["rasmalai", "jalebi", "ladoo"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "jalebi",
    name: "Jalebi",
    category: "Sweets",
    aliases: ["jalebi", "jalebee", "imarti"],
    standardServingLabel: "3 medium pieces",
    standardServingGrams: 90,
    cookingMethod: "Deep-fried fermented batter soaked in sugar syrup",
    defaultPrep: "street_food",
    per100g: { calories: 375, protein_g: 2.2, carbs_g: 62.0, fat_g: 13.2, fiber_g: 0.4 },
    oilGPerServing: 12,
    ingredients: [{ name: "Maida batter", gramsPerServing: 30 }, { name: "Sugar syrup", gramsPerServing: 48 }, { name: "Frying oil/ghee", gramsPerServing: 12 }],
    similarIds: ["gulab_jamun", "ladoo", "fafda"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "rasmalai",
    name: "Rasmalai",
    category: "Sweets",
    aliases: ["rasmalai", "ras malai", "malai chamcham"],
    standardServingLabel: "2 pieces with milk",
    standardServingGrams: 120,
    cookingMethod: "Chhena discs soaked in sweetened saffron milk",
    defaultPrep: "restaurant",
    per100g: { calories: 185, protein_g: 6.2, carbs_g: 21.0, fat_g: 8.4, fiber_g: 0.2 },
    oilGPerServing: 0,
    ingredients: [{ name: "Chhena (milk curd)", gramsPerServing: 45 }, { name: "Sweetened saffron milk", gramsPerServing: 75 }],
    similarIds: ["gulab_jamun", "barfi", "kaju_katli"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "ladoo",
    name: "Besan / Motichoor Ladoo",
    category: "Sweets",
    aliases: ["ladoo", "laddu", "besan ladoo", "motichoor ladoo", "boondi ladoo"],
    standardServingLabel: "1 medium ladoo",
    standardServingGrams: 45,
    cookingMethod: "Roasted flour/boondi bound with ghee & sugar",
    defaultPrep: "homemade",
    per100g: { calories: 445, protein_g: 8.5, carbs_g: 56.0, fat_g: 21.0, fiber_g: 2.8 },
    oilGPerServing: 8,
    ingredients: [{ name: "Besan/boondi", gramsPerServing: 21 }, { name: "Sugar", gramsPerServing: 16 }, { name: "Ghee", gramsPerServing: 8 }],
    similarIds: ["barfi", "kaju_katli", "gulab_jamun"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "barfi",
    name: "Milk / Khoya Barfi",
    category: "Sweets",
    aliases: ["barfi", "burfi", "milk barfi", "khoya barfi", "mawa barfi"],
    standardServingLabel: "1 square piece",
    standardServingGrams: 40,
    cookingMethod: "Reduced milk solids & sugar fudge",
    defaultPrep: "restaurant",
    per100g: { calories: 398, protein_g: 7.5, carbs_g: 55.0, fat_g: 16.5, fiber_g: 0.2 },
    oilGPerServing: 4,
    ingredients: [{ name: "Khoya/Milk solids", gramsPerServing: 25 }, { name: "Sugar & ghee", gramsPerServing: 15 }],
    similarIds: ["kaju_katli", "ladoo", "rasmalai"],
    source: "IFCT/USDA estimate",
  },
  {
    id: "kaju_katli",
    name: "Kaju Katli",
    category: "Sweets",
    aliases: ["kaju katli", "kaju barfi", "cashew fudge"],
    standardServingLabel: "2 diamond pieces",
    standardServingGrams: 35,
    cookingMethod: "Ground cashew & sugar fudge",
    defaultPrep: "restaurant",
    per100g: { calories: 485, protein_g: 10.5, carbs_g: 52.0, fat_g: 26.5, fiber_g: 1.8 },
    oilGPerServing: 2,
    ingredients: [{ name: "Cashews", gramsPerServing: 20 }, { name: "Sugar", gramsPerServing: 13 }, { name: "Ghee", gramsPerServing: 2 }],
    similarIds: ["barfi", "ladoo", "rasmalai"],
    source: "IFCT/USDA estimate",
  },

  // ── Common Side Dishes (1) ──────────────────────────────────────────────────
  {
    id: "curd_plain",
    name: "Curd / Dahi / Raita (Plain)",
    category: "North Indian",
    aliases: ["curd", "dahi", "yogurt", "plain yogurt", "raita", "boondi raita"],
    standardServingLabel: "1 medium katori",
    standardServingGrams: 150,
    cookingMethod: "Set fermented milk",
    defaultPrep: "homemade",
    per100g: { calories: 60, protein_g: 3.8, carbs_g: 4.4, fat_g: 2.8, fiber_g: 0.0 },
    oilGPerServing: 0,
    ingredients: [{ name: "Whole/toned milk curd", gramsPerServing: 150 }],
    similarIds: ["kadhi_gujarati", "curd_rice", "rasmalai"],
    source: "IFCT/USDA estimate",
  },
];

/** Fast lookup by canonical ID */
export function getCatalogFoodById(id: string): IndianFoodEntry | undefined {
  return INDIAN_FOOD_CATALOG.find((f) => f.id === id);
}

/**
 * Deterministic fuzzy match against canonical name & aliases.
 * Prefers longer exact/substring alias matches (e.g. "masala dosa" beats "dosa",
 * "dal makhani" beats "dal", "ghee roti" beats "roti").
 */
export function matchIndianFood(rawName: string): {
  entry: IndianFoodEntry;
  matchQuality: number;
} | null {
  const q = rawName.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!q) return null;

  let bestEntry: IndianFoodEntry | null = null;
  let bestScore = 0;

  for (const entry of INDIAN_FOOD_CATALOG) {
    const candidates = [entry.name.toLowerCase(), ...entry.aliases.map((a) => a.toLowerCase())];
    for (const cand of candidates) {
      if (q === cand) {
        return { entry, matchQuality: 1.0 };
      }
      if (q.includes(cand)) {
        const score = 0.72 + Math.min(0.25, cand.length / 40);
        if (score > bestScore) {
          bestScore = score;
          bestEntry = entry;
        }
      } else if (cand.includes(q) && q.length >= 4) {
        const score = 0.62 + Math.min(0.18, q.length / 40);
        if (score > bestScore) {
          bestScore = score;
          bestEntry = entry;
        }
      }
    }
  }

  return bestEntry ? { entry: bestEntry, matchQuality: bestScore } : null;
}

/**
 * Returns up to 3 alternative Indian dishes for user confirmation when confidence is low.
 */
export function getTopAlternatives(entryOrName: IndianFoodEntry | string, limit = 3): IndianFoodEntry[] {
  const entry =
    typeof entryOrName === "string" ? matchIndianFood(entryOrName)?.entry : entryOrName;

  if (!entry) {
    return INDIAN_FOOD_CATALOG.slice(0, limit);
  }

  const results: IndianFoodEntry[] = [];
  for (const simId of entry.similarIds) {
    const found = getCatalogFoodById(simId);
    if (found && !results.some((r) => r.id === found.id)) {
      results.push(found);
    }
    if (results.length >= limit) break;
  }

  if (results.length < limit) {
    for (const item of INDIAN_FOOD_CATALOG) {
      if (item.id !== entry.id && item.category === entry.category && !results.some((r) => r.id === item.id)) {
        results.push(item);
      }
      if (results.length >= limit) break;
    }
  }

  return results;
}
