/**
 * Roast Generator — sassy, humorous commentary based on meal macros.
 * Template-based with smart selection by macro imbalance type.
 */

export type RoastLevel = "mild" | "medium" | "savage";

export type Roast = {
  text: string;
  emoji: string;
  level: RoastLevel;
  category: string;
};

type MacroProfile = {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  mealType?: string;
};

type ImbalanceType =
  | "high_cal" | "low_cal"
  | "high_fat" | "low_protein"
  | "all_carbs" | "balanced"
  | "high_protein" | "late_snack"
  | "perfect";

function detectImbalance(profile: MacroProfile): ImbalanceType {
  const { calories, protein_g, carbs_g, fat_g, mealType } = profile;
  const total = protein_g + carbs_g + fat_g;
  if (total === 0) return "low_cal";

  const pRatio = protein_g / total;
  const cRatio = carbs_g / total;
  const fRatio = fat_g / total;

  // Late night snack
  if (mealType === "snack") return "late_snack";

  // Perfect balance (rare)
  if (pRatio > 0.22 && pRatio < 0.38 && cRatio > 0.35 && cRatio < 0.55 && fRatio > 0.15 && fRatio < 0.32) {
    return calories > 800 ? "high_cal" : "perfect";
  }

  if (calories > 900) return "high_cal";
  if (calories < 120) return "low_cal";
  if (fRatio > 0.45) return "high_fat";
  if (pRatio < 0.08) return "low_protein";
  if (cRatio > 0.7) return "all_carbs";
  if (pRatio > 0.5) return "high_protein";
  return "balanced";
}

const ROASTS: Record<ImbalanceType, Record<RoastLevel, Roast[]>> = {
  high_cal: {
    mild: [
      { text: "That's a generous portion! Your stomach called — it wants a vacation.", emoji: "😅", level: "mild", category: "high_cal" },
      { text: "This meal could feed a small village. Respect the ambition though.", emoji: "🏘️", level: "mild", category: "high_cal" },
    ],
    medium: [
      { text: "This meal has more calories than your phone has battery percentage. Impressive.", emoji: "🔋", level: "medium", category: "high_cal" },
      { text: "Your stomach is basically running a marathon just digesting this.", emoji: "🏃", level: "medium", category: "high_cal" },
    ],
    savage: [
      { text: "This meal has its own zip code. NASA can see it from orbit.", emoji: "🛸", level: "savage", category: "high_cal" },
      { text: "Your arteries just filed a restraining order. Bold choice.", emoji: "💀", level: "savage", category: "high_cal" },
      { text: "Congratulations, you just ate tomorrow's calories too. Two-for-one deal!", emoji: "🎰", level: "savage", category: "high_cal" },
    ],
  },
  low_cal: {
    mild: [
      { text: "Are you feeding yourself or a hamster? This needs a sequel.", emoji: "🐹", level: "mild", category: "low_cal" },
      { text: "This is more of a suggestion of food than an actual meal.", emoji: "🤔", level: "mild", category: "low_cal" },
    ],
    medium: [
      { text: "My calculator is crying — it rounded your calories down to zero.", emoji: "🧮", level: "medium", category: "low_cal" },
      { text: "Even a ghost has more substance than this plate.", emoji: "👻", level: "medium", category: "low_cal" },
    ],
    savage: [
      { text: "This isn't a meal, it's a cry for help. Eat something, bestie!", emoji: "🆘", level: "savage", category: "low_cal" },
      { text: "Your metabolism is in the parking lot wondering when the actual food arrives.", emoji: "🅿️", level: "savage", category: "low_cal" },
    ],
  },
  high_fat: {
    mild: [
      { text: "Embrace the fats! Your cell membranes are throwing a party.", emoji: "🎉", level: "mild", category: "high_fat" },
      { text: "A little on the oily side, but hey, flavor doesn't come from air.", emoji: "🫒", level: "mild", category: "high_fat" },
    ],
    medium: [
      { text: "This plate is basically a slip-n-slide. Delicious, but slippery.", emoji: "🛝", level: "medium", category: "high_fat" },
      { text: "If this meal was any fattier, it would need its own cholesterol test.", emoji: "📊", level: "medium", category: "high_fat" },
    ],
    savage: [
      { text: "This plate is 60% fat. You're basically drinking butter with extra steps.", emoji: "🧈", level: "savage", category: "high_fat" },
      { text: "Deep-fried, topped with cheese, drizzled with oil — are you speedrunning heart disease?", emoji: "💔", level: "savage", category: "high_fat" },
    ],
  },
  low_protein: {
    mild: [
      { text: "Where's the protein? Your muscles are sending a search party.", emoji: "🔍", level: "mild", category: "low_protein" },
      { text: "This meal is giving herbivore energy. Cute, but add some protein!", emoji: "🌿", level: "mild", category: "low_protein" },
    ],
    medium: [
      { text: "Protein content: 404 Not Found. Your biceps are filing a complaint.", emoji: "💪", level: "medium", category: "low_protein" },
      { text: "Are you allergic to protein or just ignoring it on purpose?", emoji: "🙈", level: "medium", category: "low_protein" },
    ],
    savage: [
      { text: "This plate has less protein than a glass of water. Actually, water might win.", emoji: "💧", level: "savage", category: "low_protein" },
      { text: "Your muscles just ghosted you. Can't blame them with this protein intake.", emoji: "👋", level: "savage", category: "low_protein" },
    ],
  },
  all_carbs: {
    mild: [
      { text: "Carb city! Your energy levels are about to be a rollercoaster.", emoji: "🎢", level: "mild", category: "all_carbs" },
      { text: "You really said 'all carbs, no problems' huh?", emoji: "🍞", level: "mild", category: "all_carbs" },
    ],
    medium: [
      { text: "Are you a bread factory? Because that's 90% carbs.", emoji: "🏭", level: "medium", category: "all_carbs" },
      { text: "The Carb Gods are pleased. Your insulin? Not so much.", emoji: "📈", level: "medium", category: "all_carbs" },
    ],
    savage: [
      { text: "You went full carb-nuclear. Your blood sugar just filed for bankruptcy.", emoji: "💥", level: "savage", category: "all_carbs" },
      { text: "This is basically a sugar rush with extra steps. See you at the 3pm crash.", emoji: "😴", level: "savage", category: "all_carbs" },
    ],
  },
  high_protein: {
    mild: [
      { text: "Gains mode activated! Your muscles are sending a thank-you card.", emoji: "💌", level: "mild", category: "high_protein" },
      { text: "Protein-heavy plate! Someone's been hitting the gym.", emoji: "🏋️", level: "mild", category: "high_protein" },
    ],
    medium: [
      { text: "This plate is basically a protein shake in solid form. Respect.", emoji: "🥤", level: "medium", category: "high_protein" },
      { text: "Your kidneys are working overtime but your muscles are thriving.", emoji: "⚡", level: "medium", category: "high_protein" },
    ],
    savage: [
      { text: "Easy there, bodybuilder. Even Arnold ate a vegetable once in a while.", emoji: "🥬", level: "savage", category: "high_protein" },
      { text: "This is less a meal and more a protein intervention. Balance, ever heard of it?", emoji: "⚖️", level: "savage", category: "high_protein" },
    ],
  },
  balanced: {
    mild: [
      { text: "Not bad! A solid, respectable plate. Could be worse, could be better.", emoji: "👌", level: "mild", category: "balanced" },
      { text: "A reasonable meal from a reasonable person. How boring! (Kidding, good job.)", emoji: "😏", level: "mild", category: "balanced" },
    ],
    medium: [
      { text: "Look at you being all responsible with your macros. Who hurt you?", emoji: "🧐", level: "medium", category: "balanced" },
      { text: "Decent plate! Not roast-worthy, which is honestly the biggest burn.", emoji: "🔥", level: "medium", category: "balanced" },
    ],
    savage: [
      { text: "This plate is so average, it's inspiring. In a mid kind of way.", emoji: "😐", level: "savage", category: "balanced" },
      { text: "Congratulations on being aggressively mediocre. Your nutritionist would say 'fine'.", emoji: "📋", level: "savage", category: "balanced" },
    ],
  },
  perfect: {
    mild: [
      { text: "Okay fine, this plate is actually amazing. I have nothing to roast here.", emoji: "👏", level: "mild", category: "perfect" },
      { text: "A perfectly balanced meal! You're making the rest of us look bad.", emoji: "✨", level: "mild", category: "perfect" },
    ],
    medium: [
      { text: "This plate is suspiciously well-balanced. Are you a nutritionist or something?", emoji: "🤨", level: "medium", category: "perfect" },
      { text: "I came to roast you but this plate is unroastable. I'm mad about it.", emoji: "😤", level: "medium", category: "perfect" },
    ],
    savage: [
      { text: "Perfect macros, ideal calories. Either you're a robot or you pre-planned this to flex. Either way, I hate it.", emoji: "🤖", level: "savage", category: "perfect" },
      { text: "Okay this slaps. I'll admit defeat. A+ plate, you beautiful overachiever.", emoji: "👑", level: "savage", category: "perfect" },
    ],
  },
  late_snack: {
    mild: [
      { text: "A little snack! Your late-night cravings have been acknowledged.", emoji: "🌙", level: "mild", category: "late_snack" },
      { text: "Snacking responsibly! Or at least, snacking. Good enough.", emoji: "🍿", level: "mild", category: "late_snack" },
    ],
    medium: [
      { text: "Nothing says 'self-care' like eating snacks and pretending they don't count.", emoji: "🙃", level: "medium", category: "late_snack" },
      { text: "Your midnight snack just entered the chat. Your diet plan left.", emoji: "🚪", level: "medium", category: "late_snack" },
    ],
    savage: [
      { text: "Snacking at this hour? Your bed is going to have crumbs and regrets.", emoji: "🛏️", level: "savage", category: "late_snack" },
      { text: "Your fridge at 2am: 'Not you again.' Your willpower: ☠️", emoji: "💀", level: "savage", category: "late_snack" },
    ],
  },
};

/**
 * Generate a roast for a meal's macros at a given roast level.
 */
export function generateRoast(profile: MacroProfile, level: RoastLevel): Roast {
  const imbalance = detectImbalance(profile);
  const roasts = ROASTS[imbalance]?.[level];

  if (!roasts || roasts.length === 0) {
    return { text: "I'm speechless. And that never happens.", emoji: "😶", level, category: "unknown" };
  }

  return roasts[Math.floor(Math.random() * roasts.length)];
}

/**
 * Generate all three roast levels for a meal.
 */
export function generateAllRoasts(profile: MacroProfile): Record<RoastLevel, Roast> {
  return {
    mild: generateRoast(profile, "mild"),
    medium: generateRoast(profile, "medium"),
    savage: generateRoast(profile, "savage"),
  };
}
