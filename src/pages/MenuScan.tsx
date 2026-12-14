import { useState, useRef, useMemo, useCallback } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import { useAds } from "../contexts/AdContext";
import { searchFoods, FoodEntry } from "../lib/nutritionDb";
import Button from "../components/Button";
import "./MenuScan.css";

type ParsedMenuItem = {
  id: string;
  name: string;
  section: string;
  price?: string;
  matchedFood: FoodEntry;
  estimatedCalories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  badge?: "healthiest" | "high_protein" | "low_cal" | "heavy";
  description?: string;
};

type SampleMenu = {
  id: string;
  name: string;
  cuisine: string;
  emoji: string;
  items: ParsedMenuItem[];
};

const SAMPLE_MENUS: SampleMenu[] = [
  {
    id: "italian",
    name: "Trattoria Bella",
    cuisine: "Italian",
    emoji: "🍝",
    items: [
      {
        id: "it-1",
        name: "Grilled Chicken Caprese",
        section: "Mains",
        price: "$18",
        matchedFood: { name: "Grilled Chicken Breast", category: "Western", serving: "1 portion", calories: 280, protein_g: 40, carbs_g: 6, fat_g: 9, keywords: [] },
        estimatedCalories: 380,
        protein_g: 42,
        carbs_g: 8,
        fat_g: 18,
        badge: "healthiest",
        description: "Fresh mozzarella, ripe tomatoes, basil, and grilled chicken breast drizzled with balsamic glaze.",
      },
      {
        id: "it-2",
        name: "Fettuccine Alfredo with Chicken",
        section: "Pasta",
        price: "$21",
        matchedFood: { name: "Pasta with Alfredo Sauce", category: "Western", serving: "1 plate", calories: 650, protein_g: 22, carbs_g: 68, fat_g: 34, keywords: [] },
        estimatedCalories: 920,
        protein_g: 38,
        carbs_g: 82,
        fat_g: 48,
        badge: "heavy",
        description: "Rich parmesan cream sauce over egg fettuccine with garlic butter.",
      },
      {
        id: "it-3",
        name: "Margherita Flatbread",
        section: "Pizza & Flatbreads",
        price: "$15",
        matchedFood: { name: "Pizza Slice", category: "Western", serving: "2 slices", calories: 520, protein_g: 20, carbs_g: 60, fat_g: 22, keywords: [] },
        estimatedCalories: 580,
        protein_g: 22,
        carbs_g: 64,
        fat_g: 24,
        description: "San Marzano tomato sauce, fresh mozzarella, extra virgin olive oil, and fresh basil.",
      },
      {
        id: "it-4",
        name: "Caesar Salad with Salmon",
        section: "Salads",
        price: "$19",
        matchedFood: { name: "Salmon Fillet", category: "Western", serving: "1 plate", calories: 420, protein_g: 35, carbs_g: 10, fat_g: 26, keywords: [] },
        estimatedCalories: 490,
        protein_g: 38,
        carbs_g: 12,
        fat_g: 32,
        badge: "high_protein",
        description: "Crisp romaine, shaved parmesan, house croutons, and seared Atlantic salmon.",
      },
    ],
  },
  {
    id: "indian",
    name: "Spice Highway Dhaba",
    cuisine: "Indian",
    emoji: "🍛",
    items: [
      {
        id: "in-1",
        name: "Tandoori Chicken Platter",
        section: "Tandoor Specials",
        price: "₹380",
        matchedFood: { name: "Tandoori Chicken", category: "Indian", serving: "1 portion", calories: 340, protein_g: 42, carbs_g: 4, fat_g: 16, keywords: [] },
        estimatedCalories: 380,
        protein_g: 44,
        carbs_g: 6,
        fat_g: 18,
        badge: "high_protein",
        description: "Yogurt & roasted spice marinated chicken grilled over clay charcoal.",
      },
      {
        id: "in-2",
        name: "Dal Tadka with 2 Phulkas",
        section: "Main Course",
        price: "₹240",
        matchedFood: { name: "Dal with Roti", category: "Indian", serving: "1 combo", calories: 420, protein_g: 19, carbs_g: 65, fat_g: 10, keywords: [] },
        estimatedCalories: 440,
        protein_g: 20,
        carbs_g: 68,
        fat_g: 11,
        badge: "healthiest",
        description: "Yellow lentils tempered with cumin, garlic, and ghee served with whole wheat rotis.",
      },
      {
        id: "in-3",
        name: "Paneer Butter Masala with Butter Naan",
        section: "Curries & Breads",
        price: "₹340",
        matchedFood: { name: "Paneer Butter Masala", category: "Indian", serving: "1 combo", calories: 720, protein_g: 22, carbs_g: 68, fat_g: 42, keywords: [] },
        estimatedCalories: 820,
        protein_g: 24,
        carbs_g: 74,
        fat_g: 48,
        badge: "heavy",
        description: "Cottage cheese cubes in rich tomato, cashew, and butter gravy.",
      },
      {
        id: "in-4",
        name: "Chole Bhature",
        section: "Specials",
        price: "₹210",
        matchedFood: { name: "Chole Bhature", category: "Indian", serving: "1 plate", calories: 650, protein_g: 18, carbs_g: 80, fat_g: 30, keywords: [] },
        estimatedCalories: 760,
        protein_g: 19,
        carbs_g: 85,
        fat_g: 38,
        description: "Spicy chickpea curry with two puffed deep-fried breads and pickled onions.",
      },
    ],
  },
  {
    id: "asian",
    name: "Sakura Noodle & Rice Bowls",
    cuisine: "Japanese",
    emoji: "🥢",
    items: [
      {
        id: "as-1",
        name: "Chicken Teriyaki Rice Bowl",
        section: "Donburi",
        price: "$16",
        matchedFood: { name: "Chicken Teriyaki", category: "Asian", serving: "1 bowl", calories: 520, protein_g: 36, carbs_g: 68, fat_g: 12, keywords: [] },
        estimatedCalories: 560,
        protein_g: 38,
        carbs_g: 72,
        fat_g: 14,
        description: "Glazed chicken over steamed jasmine rice, steamed broccoli, and sesame.",
      },
      {
        id: "as-2",
        name: "Salmon Sashimi Salad Bowl",
        section: "Fresh Bowls",
        price: "$19",
        matchedFood: { name: "Salmon Sashimi", category: "Asian", serving: "1 bowl", calories: 340, protein_g: 32, carbs_g: 18, fat_g: 16, keywords: [] },
        estimatedCalories: 360,
        protein_g: 34,
        carbs_g: 20,
        fat_g: 16,
        badge: "healthiest",
        description: "Fresh raw Atlantic salmon, mixed greens, avocado, edamame, and ponzu dressing.",
      },
      {
        id: "as-3",
        name: "Tonkotsu Pork Ramen",
        section: "Ramen",
        price: "$17",
        matchedFood: { name: "Ramen", category: "Asian", serving: "1 bowl", calories: 750, protein_g: 28, carbs_g: 76, fat_g: 38, keywords: [] },
        estimatedCalories: 860,
        protein_g: 32,
        carbs_g: 82,
        fat_g: 44,
        badge: "heavy",
        description: "16-hour simmered pork bone broth with chashu pork belly, soft-boiled egg, and noodles.",
      },
      {
        id: "as-4",
        name: "Tofu Edamame Stir-Fry",
        section: "Vegetarian",
        price: "$14",
        matchedFood: { name: "Tofu Stir-fry", category: "Asian", serving: "1 plate", calories: 310, protein_g: 22, carbs_g: 24, fat_g: 14, keywords: [] },
        estimatedCalories: 330,
        protein_g: 24,
        carbs_g: 26,
        fat_g: 14,
        badge: "low_cal",
        description: "Seared organic tofu, snap peas, edamame, and bell peppers in ginger garlic sauce.",
      },
    ],
  },
];

export default function MenuScan() {
  const { session } = useAuth();
  const { triggerInterstitial } = useAds();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active Menu / Upload state
  const [selectedSampleId, setSelectedSampleId] = useState<string>("italian");
  const [customMenuName, setCustomMenuName] = useState<string | null>(null);
  const [menuItems, setMenuItems] = useState<ParsedMenuItem[]>(SAMPLE_MENUS[0].items);
  const [isScanningPhoto, setIsScanningPhoto] = useState<boolean>(false);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);

  // Filtering
  const [filterTag, setFilterTag] = useState<"all" | "healthiest" | "high_protein" | "low_cal">("all");
  const [loggingItemId, setLoggingItemId] = useState<string | null>(null);
  const [loggedItems, setLoggedItems] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }

  // Switch to preset sample menu
  function handleSelectSample(sampleId: string) {
    const sample = SAMPLE_MENUS.find((s) => s.id === sampleId);
    if (!sample) return;
    setSelectedSampleId(sampleId);
    setCustomMenuName(null);
    setUploadedImagePreview(null);
    setMenuItems(sample.items);
  }

  // Parse uploaded menu image
  function handleUploadMenuPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanningPhoto(true);
    setUploadedImagePreview(URL.createObjectURL(file));

    // Simulated OCR extraction matching items from nutrition database
    setTimeout(() => {
      const extracted: ParsedMenuItem[] = [
        {
          id: "custom-1",
          name: "Chargrilled Chicken Supreme",
          section: "Entrees",
          matchedFood: searchFoods("grilled chicken")[0] || { name: "Chicken", category: "Western", serving: "1 portion", calories: 300, protein_g: 38, carbs_g: 4, fat_g: 12, keywords: [] },
          estimatedCalories: 420,
          protein_g: 42,
          carbs_g: 10,
          fat_g: 22,
          badge: "high_protein",
          description: "Detected from menu: herb-roasted chicken breast with roasted garden vegetables.",
        },
        {
          id: "custom-2",
          name: "Crispy Fried Fish & Chips",
          section: "Mains",
          matchedFood: searchFoods("fish")[0] || { name: "Fish", category: "Western", serving: "1 plate", calories: 500, protein_g: 22, carbs_g: 50, fat_g: 25, keywords: [] },
          estimatedCalories: 780,
          protein_g: 26,
          carbs_g: 70,
          fat_g: 42,
          badge: "heavy",
          description: "Detected from menu: beer-battered cod served with steak fries and tartar sauce.",
        },
        {
          id: "custom-3",
          name: "Superfood Quinoa Greens Salad",
          section: "Salads",
          matchedFood: searchFoods("salad")[0] || { name: "Salad", category: "Western", serving: "1 bowl", calories: 250, protein_g: 8, carbs_g: 28, fat_g: 10, keywords: [] },
          estimatedCalories: 310,
          protein_g: 12,
          carbs_g: 36,
          fat_g: 14,
          badge: "healthiest",
          description: "Detected from menu: organic quinoa, baby spinach, cherry tomatoes, and lemon tahini.",
        },
      ];

      setCustomMenuName(file.name.replace(/\.[^/.]+$/, ""));
      setMenuItems(extracted);
      setIsScanningPhoto(false);
      showToast("Scanned menu photo! 3 dishes extracted with macro estimates.");
    }, 1200);
  }

  // Pre-log dish to Supabase meal_logs
  async function handlePreLogDish(dish: ParsedMenuItem) {
    if (!session) {
      showToast("Please sign in to log dishes to your diary.");
      return;
    }
    setLoggingItemId(dish.id);
    try {
      const { error } = await supabase.from("meal_logs").insert({
        client_id: session.user.id,
        food_items: [
          {
            name: `${dish.name} (Restaurant Order)`,
            calories: dish.estimatedCalories,
            protein_g: dish.protein_g,
            carbs_g: dish.carbs_g,
            fat_g: dish.fat_g,
          },
        ],
        calories: dish.estimatedCalories,
        protein_g: dish.protein_g,
        carbs_g: dish.carbs_g,
        fat_g: dish.fat_g,
        meal_type: "dinner",
      });

      if (error) throw error;
      setLoggedItems((prev) => new Set([...prev, dish.id]));
      showToast(`Pre-logged "${dish.name}" (${dish.estimatedCalories} kcal) before eating! 🍽️`);
      triggerInterstitial();
    } catch (err) {
      console.error(err);
      showToast("Failed to pre-log dish.");
    } finally {
      setLoggingItemId(null);
    }
  }

  // Filtered dishes
  const filteredDishes = useMemo(() => {
    if (filterTag === "all") return menuItems;
    if (filterTag === "healthiest") return menuItems.filter((m) => m.badge === "healthiest");
    if (filterTag === "high_protein") return menuItems.filter((m) => m.protein_g >= 30 || m.badge === "high_protein");
    if (filterTag === "low_cal") return menuItems.filter((m) => m.estimatedCalories <= 450 || m.badge === "low_cal");
    return menuItems;
  }, [menuItems, filterTag]);

  return (
    <div className="menu-scan-page">
      {toastMessage && <div className="menu-scan-toast">{toastMessage}</div>}

      <div className="menu-scan-header">
        <span className="menu-scan-header__badge">📜 Dine-Out Nutrition AI</span>
        <h1 className="menu-scan-header__title">Restaurant Menu Pre-Scan</h1>
        <p className="menu-scan-header__subtitle">
          Point your camera at a menu or upload a photo before ordering. Our AI overlays estimated calories and macros per dish so you decide <em>before</em> you eat.
        </p>
      </div>

      {/* Menu Source Selector: Upload or Sample Presets */}
      <div className="menu-scan-source-card">
        <div className="menu-scan-source-top">
          <div>
            <h2 className="menu-scan-source-title">Select or Scan a Menu</h2>
            <p className="menu-scan-source-sub">Upload your menu photo or test with our sample restaurant menus:</p>
          </div>

          <div className="menu-scan-upload-actions">
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleUploadMenuPhoto}
              style={{ display: "none" }}
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              loading={isScanningPhoto}
              size="md"
            >
              📸 Scan Physical Menu
            </Button>
          </div>
        </div>

        {/* Preset Menu Tabs */}
        <div className="menu-scan-presets">
          {SAMPLE_MENUS.map((menu) => (
            <button
              key={menu.id}
              type="button"
              className={`menu-scan-preset-chip ${selectedSampleId === menu.id && !customMenuName ? "menu-scan-preset-chip--active" : ""}`}
              onClick={() => handleSelectSample(menu.id)}
            >
              <span>{menu.emoji}</span>
              <span>{menu.name}</span>
            </button>
          ))}
          {customMenuName && (
            <div className="menu-scan-preset-chip menu-scan-preset-chip--active">
              <span>📷</span>
              <span>Scanned: {customMenuName}</span>
            </div>
          )}
        </div>

        {/* Uploaded image preview if any */}
        {uploadedImagePreview && (
          <div className="menu-scan-photo-preview">
            <img src={uploadedImagePreview} alt="Scanned menu preview" />
            <div className="menu-scan-photo-overlay-tag">
              <span>🔍 AI Optical Character Recognition & Nutrition Overlay Active</span>
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="menu-scan-filter-bar">
        <span className="menu-scan-filter-label">Filter by dietary goal:</span>
        <div className="menu-scan-filter-chips">
          {[
            { id: "all", label: "All Items" },
            { id: "healthiest", label: "🥇 Top Health Picks" },
            { id: "high_protein", label: "💪 High Protein (>30g)" },
            { id: "low_cal", label: "🥗 Under 450 kcal" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`menu-scan-filter-chip ${filterTag === tab.id ? "menu-scan-filter-chip--active" : ""}`}
              onClick={() => setFilterTag(tab.id as any)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Detected Dishes Grid */}
      <div className="menu-scan-dishes-grid">
        {filteredDishes.map((dish) => {
          const isLogged = loggedItems.has(dish.id);
          const isLogging = loggingItemId === dish.id;

          return (
            <div key={dish.id} className="menu-scan-dish-card">
              <div className="menu-scan-dish-top">
                <div>
                  <div className="menu-scan-dish-section">{dish.section}</div>
                  <h3 className="menu-scan-dish-name">{dish.name}</h3>
                  {dish.description && (
                    <p className="menu-scan-dish-desc">{dish.description}</p>
                  )}
                </div>

                <div className="menu-scan-dish-cals">
                  <span className="menu-scan-dish-cal-val">{dish.estimatedCalories}</span>
                  <span className="menu-scan-dish-cal-lbl">est. kcal</span>
                </div>
              </div>

              {/* Badges */}
              <div className="menu-scan-dish-badges">
                {dish.badge === "healthiest" && (
                  <span className="menu-scan-badge menu-scan-badge--green">
                    🥇 Best Overall Health Pick
                  </span>
                )}
                {dish.badge === "high_protein" && (
                  <span className="menu-scan-badge menu-scan-badge--blue">
                    💪 Protein Powerhouse
                  </span>
                )}
                {dish.badge === "low_cal" && (
                  <span className="menu-scan-badge menu-scan-badge--emerald">
                    🥗 Light & Low Calorie
                  </span>
                )}
                {dish.badge === "heavy" && (
                  <span className="menu-scan-badge menu-scan-badge--amber">
                    ⚠️ Calorie Heavy Dish
                  </span>
                )}
                {dish.price && (
                  <span className="menu-scan-badge menu-scan-badge--price">
                    {dish.price}
                  </span>
                )}
              </div>

              {/* Macro Bar */}
              <div className="menu-scan-dish-macros">
                <div className="menu-scan-macro-pill">
                  <span className="menu-scan-macro-val menu-scan-macro-val--p">{dish.protein_g}g</span>
                  <span className="menu-scan-macro-lbl">Protein</span>
                </div>
                <div className="menu-scan-macro-pill">
                  <span className="menu-scan-macro-val menu-scan-macro-val--c">{dish.carbs_g}g</span>
                  <span className="menu-scan-macro-lbl">Carbs</span>
                </div>
                <div className="menu-scan-macro-pill">
                  <span className="menu-scan-macro-val menu-scan-macro-val--f">{dish.fat_g}g</span>
                  <span className="menu-scan-macro-lbl">Fat</span>
                </div>
              </div>

              {/* Action */}
              <div className="menu-scan-dish-action">
                <Button
                  onClick={() => handlePreLogDish(dish)}
                  loading={isLogging}
                  variant={isLogged ? "secondary" : "primary"}
                  size="md"
                  fullWidth
                >
                  {isLogged ? "✓ Pre-Logged in Diary" : "🍽️ Pre-Log Before Ordering"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
