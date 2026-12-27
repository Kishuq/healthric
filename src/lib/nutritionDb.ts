/**
 * Built-in offline nutrition database — works without any API calls.
 * Covers common foods across Indian, American, Asian, Mediterranean,
 * and global cuisines. Values are per standard serving.
 */

export type FoodEntry = {
  name: string;
  category: string;
  serving: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  keywords: string[]; // for fuzzy search matching
};

const DB: FoodEntry[] = [
  // ── Indian ──────────────────────────────────────────────
  { name: "Rice (steamed, white)", category: "Indian", serving: "1 cup (200g)", calories: 240, protein_g: 4.4, carbs_g: 53, fat_g: 0.4, keywords: ["rice", "chawal", "white rice", "steamed rice", "plain rice"] },
  { name: "Brown Rice", category: "Indian", serving: "1 cup (200g)", calories: 220, protein_g: 5, carbs_g: 46, fat_g: 1.8, keywords: ["brown rice"] },
  { name: "Roti / Chapati", category: "Indian", serving: "1 piece (40g)", calories: 120, protein_g: 3.5, carbs_g: 20, fat_g: 3, keywords: ["roti", "chapati", "chapatti", "phulka", "flatbread", "indian bread"] },
  { name: "Naan", category: "Indian", serving: "1 piece (90g)", calories: 260, protein_g: 9, carbs_g: 45, fat_g: 5, keywords: ["naan", "nan", "garlic naan", "butter naan"] },
  { name: "Paratha", category: "Indian", serving: "1 piece (80g)", calories: 260, protein_g: 5, carbs_g: 36, fat_g: 10, keywords: ["paratha", "parantha", "aloo paratha", "stuffed paratha"] },
  { name: "Dal (Lentil Curry)", category: "Indian", serving: "1 bowl (200ml)", calories: 180, protein_g: 12, carbs_g: 25, fat_g: 4, keywords: ["dal", "daal", "dhal", "lentil", "toor dal", "masoor dal", "moong dal", "chana dal", "lentil soup", "lentil curry"] },
  { name: "Rajma (Kidney Bean Curry)", category: "Indian", serving: "1 bowl (200ml)", calories: 220, protein_g: 14, carbs_g: 32, fat_g: 5, keywords: ["rajma", "kidney beans", "kidney bean curry"] },
  { name: "Chole / Chana Masala", category: "Indian", serving: "1 bowl (200ml)", calories: 240, protein_g: 12, carbs_g: 35, fat_g: 6, keywords: ["chole", "chana", "chickpea", "chickpea curry", "chana masala"] },
  { name: "Paneer Butter Masala", category: "Indian", serving: "1 bowl (200ml)", calories: 350, protein_g: 14, carbs_g: 12, fat_g: 28, keywords: ["paneer", "paneer butter masala", "paneer tikka masala", "shahi paneer"] },
  { name: "Palak Paneer", category: "Indian", serving: "1 bowl (200ml)", calories: 280, protein_g: 14, carbs_g: 10, fat_g: 20, keywords: ["palak paneer", "spinach paneer", "saag paneer"] },
  { name: "Chicken Curry", category: "Indian", serving: "1 bowl (200ml)", calories: 280, protein_g: 24, carbs_g: 8, fat_g: 16, keywords: ["chicken curry", "chicken masala", "chicken gravy"] },
  { name: "Butter Chicken", category: "Indian", serving: "1 bowl (200ml)", calories: 340, protein_g: 22, carbs_g: 10, fat_g: 24, keywords: ["butter chicken", "murgh makhani"] },
  { name: "Chicken Biryani", category: "Indian", serving: "1 plate (350g)", calories: 500, protein_g: 25, carbs_g: 60, fat_g: 18, keywords: ["biryani", "chicken biryani", "dum biryani", "hyderabadi biryani"] },
  { name: "Veg Biryani", category: "Indian", serving: "1 plate (350g)", calories: 400, protein_g: 10, carbs_g: 65, fat_g: 12, keywords: ["veg biryani", "vegetable biryani"] },
  { name: "Idli", category: "Indian", serving: "2 pieces (120g)", calories: 140, protein_g: 4, carbs_g: 28, fat_g: 0.5, keywords: ["idli", "idly"] },
  { name: "Dosa", category: "Indian", serving: "1 piece (100g)", calories: 170, protein_g: 4, carbs_g: 28, fat_g: 5, keywords: ["dosa", "masala dosa", "plain dosa", "paper dosa"] },
  { name: "Upma", category: "Indian", serving: "1 bowl (200g)", calories: 220, protein_g: 5, carbs_g: 35, fat_g: 7, keywords: ["upma", "uppma", "rava upma"] },
  { name: "Poha", category: "Indian", serving: "1 plate (200g)", calories: 250, protein_g: 5, carbs_g: 42, fat_g: 7, keywords: ["poha", "flattened rice", "beaten rice"] },
  { name: "Samosa", category: "Indian", serving: "1 piece (80g)", calories: 260, protein_g: 4, carbs_g: 28, fat_g: 14, keywords: ["samosa", "samosa chaat"] },
  { name: "Pav Bhaji", category: "Indian", serving: "1 plate", calories: 400, protein_g: 10, carbs_g: 55, fat_g: 16, keywords: ["pav bhaji", "pav bhaaji"] },
  { name: "Curd / Yogurt (plain)", category: "Indian", serving: "1 cup (200g)", calories: 100, protein_g: 8, carbs_g: 8, fat_g: 4, keywords: ["curd", "yogurt", "dahi", "raita"] },
  { name: "Lassi (sweet)", category: "Indian", serving: "1 glass (300ml)", calories: 200, protein_g: 6, carbs_g: 30, fat_g: 6, keywords: ["lassi", "sweet lassi", "mango lassi"] },
  { name: "Gulab Jamun", category: "Indian", serving: "2 pieces", calories: 300, protein_g: 4, carbs_g: 42, fat_g: 12, keywords: ["gulab jamun", "gulab jamoon"] },
  { name: "Jalebi", category: "Indian", serving: "3 pieces (100g)", calories: 350, protein_g: 2, carbs_g: 55, fat_g: 14, keywords: ["jalebi", "jalebee"] },
  { name: "Masala Dosa", category: "Indian", serving: "1 dosa (180g)", calories: 320, protein_g: 7, carbs_g: 48, fat_g: 11, keywords: ["masala dosa", "dosa", "south indian", "breakfast"] },
  { name: "Medu Vada", category: "Indian", serving: "2 pieces (110g)", calories: 290, protein_g: 8, carbs_g: 32, fat_g: 14, keywords: ["vada", "medu vada", "south indian", "breakfast"] },
  { name: "Uttapam", category: "Indian", serving: "1 piece (160g)", calories: 250, protein_g: 7, carbs_g: 42, fat_g: 6, keywords: ["uttapam", "onion uttapam", "south indian"] },
  { name: "Aloo Paratha", category: "Indian", serving: "1 piece (130g)", calories: 310, protein_g: 6.5, carbs_g: 46, fat_g: 11, keywords: ["aloo paratha", "paratha", "stuffed", "breakfast"] },
  { name: "Besan Chilla", category: "Indian", serving: "2 pieces (140g)", calories: 230, protein_g: 12, carbs_g: 26, fat_g: 8, keywords: ["besan chilla", "cheela", "gram flour", "breakfast"] },
  { name: "Moong Dal Chilla", category: "Indian", serving: "2 pieces (140g)", calories: 210, protein_g: 14, carbs_g: 25, fat_g: 6, keywords: ["moong dal chilla", "lentil crepe", "protein", "breakfast"] },
  { name: "Dhokla", category: "Indian", serving: "4 pieces (150g)", calories: 220, protein_g: 8, carbs_g: 36, fat_g: 5, keywords: ["dhokla", "khaman", "gujarati", "snack"] },
  { name: "Methi Thepla", category: "Indian", serving: "2 pieces (90g)", calories: 240, protein_g: 6, carbs_g: 34, fat_g: 8, keywords: ["thepla", "methi", "gujarati", "breakfast"] },
  { name: "Moong Dal Khichdi", category: "Indian", serving: "1 bowl (250g)", calories: 290, protein_g: 11, carbs_g: 48, fat_g: 6, keywords: ["khichdi", "dal khichdi", "comfort food", "dinner"] },
  { name: "Curd Rice", category: "Indian", serving: "1 bowl (250g)", calories: 280, protein_g: 9, carbs_g: 44, fat_g: 7, keywords: ["curd rice", "thayir sadam", "south indian", "lunch"] },
  { name: "Lemon Rice", category: "Indian", serving: "1 bowl (220g)", calories: 310, protein_g: 5.5, carbs_g: 54, fat_g: 8, keywords: ["lemon rice", "chitranna", "south indian"] },
  { name: "Sambar", category: "Indian", serving: "1 bowl (200ml)", calories: 130, protein_g: 6, carbs_g: 20, fat_g: 3, keywords: ["sambar", "sambhar", "lentil", "south indian"] },
  { name: "Kadhi Pakora", category: "Indian", serving: "1 bowl (220ml)", calories: 260, protein_g: 8, carbs_g: 24, fat_g: 14, keywords: ["kadhi", "pakora", "north indian", "lunch"] },
  { name: "Bhindi Masala", category: "Indian", serving: "1 bowl (180g)", calories: 170, protein_g: 3.5, carbs_g: 16, fat_g: 10, keywords: ["bhindi", "okra", "sabzi", "dinner"] },
  { name: "Baingan Bharta", category: "Indian", serving: "1 bowl (180g)", calories: 160, protein_g: 3, carbs_g: 15, fat_g: 9.5, keywords: ["baingan bharta", "eggplant", "sabzi", "dinner"] },
  { name: "Matar Paneer", category: "Indian", serving: "1 bowl (200g)", calories: 310, protein_g: 15, carbs_g: 18, fat_g: 20, keywords: ["matar paneer", "paneer", "peas", "dinner"] },
  { name: "Paneer Tikka", category: "Indian", serving: "6 pieces (160g)", calories: 320, protein_g: 21, carbs_g: 8, fat_g: 22, keywords: ["paneer tikka", "tandoori", "high protein", "snack"] },
  { name: "Tandoori Chicken", category: "Indian", serving: "2 pieces (200g)", calories: 330, protein_g: 40, carbs_g: 5, fat_g: 16, keywords: ["tandoori chicken", "high protein", "dinner"] },
  { name: "Egg Curry (2 eggs)", category: "Indian", serving: "1 bowl (240g)", calories: 290, protein_g: 15, carbs_g: 10, fat_g: 21, keywords: ["egg curry", "anda curry", "lunch", "dinner"] },
  { name: "Fish Curry (Indian)", category: "Indian", serving: "1 bowl (220g)", calories: 260, protein_g: 26, carbs_g: 7, fat_g: 14, keywords: ["fish curry", "machli", "seafood", "lunch"] },
  { name: "Jowar Bhakri", category: "Indian", serving: "1 piece (60g)", calories: 140, protein_g: 4, carbs_g: 28, fat_g: 1.5, keywords: ["bhakri", "jowar", "millet", "roti"] },
  { name: "Sprouts Chaat", category: "Indian", serving: "1 bowl (150g)", calories: 150, protein_g: 10, carbs_g: 24, fat_g: 1.5, keywords: ["sprouts", "chaat", "moong", "snack"] },
  { name: "Roasted Makhana (Fox Nuts)", category: "Indian", serving: "1 bowl (30g)", calories: 110, protein_g: 3, carbs_g: 22, fat_g: 1, keywords: ["makhana", "fox nuts", "snack", "low calorie"] },
  { name: "Roasted Chana", category: "Indian", serving: "1 handful (40g)", calories: 145, protein_g: 8, carbs_g: 24, fat_g: 2, keywords: ["chana", "chickpeas", "snack", "protein"] },
  { name: "Bhel Puri", category: "Indian", serving: "1 plate (150g)", calories: 250, protein_g: 5, carbs_g: 42, fat_g: 7, keywords: ["bhel", "bhel puri", "chaat", "street food", "snack"] },
  { name: "Pani Puri", category: "Indian", serving: "6 pieces (160g)", calories: 210, protein_g: 4, carbs_g: 36, fat_g: 5, keywords: ["pani puri", "golgappa", "puchka", "chaat", "snack"] },

  // ── American / Western ──────────────────────────────────
  { name: "Grilled Chicken Breast", category: "American", serving: "1 piece (150g)", calories: 230, protein_g: 43, carbs_g: 0, fat_g: 5, keywords: ["grilled chicken", "chicken breast", "chicken"] },
  { name: "Cheeseburger", category: "American", serving: "1 burger", calories: 550, protein_g: 28, carbs_g: 40, fat_g: 30, keywords: ["cheeseburger", "burger", "hamburger", "beef burger", "cheese burger"] },
  { name: "Double Cheeseburger", category: "American", serving: "1 large burger", calories: 750, protein_g: 45, carbs_g: 42, fat_g: 46, keywords: ["double cheeseburger", "double burger", "big burger", "double patty"] },
  { name: "Chicken Burger", category: "American", serving: "1 burger", calories: 480, protein_g: 26, carbs_g: 44, fat_g: 22, keywords: ["chicken burger", "crispy chicken burger", "chicken sandwich", "mcchicken"] },
  { name: "Veggie Burger", category: "American", serving: "1 burger", calories: 380, protein_g: 18, carbs_g: 42, fat_g: 14, keywords: ["veggie burger", "veg burger", "plant burger", "aloo tikki burger", "vegan burger"] },
  { name: "Paneer Burger", category: "Indian", serving: "1 burger", calories: 460, protein_g: 20, carbs_g: 45, fat_g: 22, keywords: ["paneer burger", "spicy paneer burger", "mcpaneer"] },
  { name: "Hamburger (single patty)", category: "American", serving: "1 burger", calories: 420, protein_g: 22, carbs_g: 38, fat_g: 19, keywords: ["hamburger", "plain burger", "single burger", "beef patty bun"] },
  { name: "Pizza Slice (cheese)", category: "American", serving: "1 slice (150g)", calories: 300, protein_g: 12, carbs_g: 36, fat_g: 12, keywords: ["pizza", "cheese pizza", "pizza slice"] },
  { name: "Pepperoni Pizza Slice", category: "American", serving: "1 slice (150g)", calories: 350, protein_g: 14, carbs_g: 36, fat_g: 16, keywords: ["pepperoni pizza", "pepperoni"] },
  { name: "French Fries", category: "American", serving: "medium (130g)", calories: 380, protein_g: 4, carbs_g: 48, fat_g: 18, keywords: ["french fries", "fries", "chips", "potato fries"] },
  { name: "Hot Dog", category: "American", serving: "1 piece", calories: 310, protein_g: 11, carbs_g: 24, fat_g: 18, keywords: ["hot dog", "hotdog", "sausage in bun"] },
  { name: "Mac and Cheese", category: "American", serving: "1 cup (200g)", calories: 380, protein_g: 14, carbs_g: 40, fat_g: 18, keywords: ["mac and cheese", "macaroni", "mac n cheese"] },
  { name: "Caesar Salad", category: "American", serving: "1 bowl (250g)", calories: 220, protein_g: 12, carbs_g: 10, fat_g: 16, keywords: ["caesar salad", "salad", "green salad"] },
  { name: "Club Sandwich", category: "American", serving: "1 sandwich", calories: 450, protein_g: 26, carbs_g: 36, fat_g: 22, keywords: ["club sandwich", "sandwich", "turkey sandwich", "chicken sandwich"] },
  { name: "Pancakes", category: "American", serving: "3 pancakes", calories: 350, protein_g: 8, carbs_g: 50, fat_g: 12, keywords: ["pancakes", "pancake", "flapjack"] },
  { name: "Scrambled Eggs", category: "American", serving: "2 eggs", calories: 200, protein_g: 14, carbs_g: 2, fat_g: 14, keywords: ["scrambled eggs", "eggs", "egg"] },
  { name: "Omelette (cheese)", category: "American", serving: "2 eggs", calories: 280, protein_g: 18, carbs_g: 2, fat_g: 22, keywords: ["omelette", "omelet", "cheese omelette"] },
  { name: "Steak (ribeye)", category: "American", serving: "200g", calories: 500, protein_g: 40, carbs_g: 0, fat_g: 36, keywords: ["steak", "ribeye", "beef steak", "beef"] },
  { name: "Grilled Salmon", category: "American", serving: "150g fillet", calories: 300, protein_g: 34, carbs_g: 0, fat_g: 18, keywords: ["salmon", "grilled salmon", "fish", "grilled fish"] },
  { name: "Pasta (marinara)", category: "American", serving: "1 plate (300g)", calories: 400, protein_g: 12, carbs_g: 68, fat_g: 8, keywords: ["pasta", "spaghetti", "marinara", "penne", "noodles"] },
  { name: "Pasta (alfredo)", category: "American", serving: "1 plate (300g)", calories: 550, protein_g: 16, carbs_g: 60, fat_g: 26, keywords: ["alfredo", "fettuccine alfredo", "cream pasta", "white sauce pasta"] },

  // ── Asian ───────────────────────────────────────────────
  { name: "Fried Rice", category: "Asian", serving: "1 plate (300g)", calories: 380, protein_g: 10, carbs_g: 55, fat_g: 14, keywords: ["fried rice", "egg fried rice", "veg fried rice", "chicken fried rice"] },
  { name: "Noodles (stir-fried)", category: "Asian", serving: "1 plate (300g)", calories: 400, protein_g: 12, carbs_g: 52, fat_g: 16, keywords: ["noodles", "chow mein", "lo mein", "stir fry noodles", "hakka noodles"] },
  { name: "Spring Rolls (fried)", category: "Asian", serving: "3 pieces", calories: 250, protein_g: 6, carbs_g: 28, fat_g: 12, keywords: ["spring rolls", "spring roll", "egg roll"] },
  { name: "Dim Sum / Dumplings", category: "Asian", serving: "4 pieces", calories: 220, protein_g: 10, carbs_g: 24, fat_g: 8, keywords: ["dim sum", "dumplings", "momos", "gyoza", "potstickers"] },
  { name: "Sushi Roll", category: "Asian", serving: "6 pieces", calories: 280, protein_g: 10, carbs_g: 40, fat_g: 8, keywords: ["sushi", "sushi roll", "maki", "california roll"] },
  { name: "Pad Thai", category: "Asian", serving: "1 plate (300g)", calories: 450, protein_g: 16, carbs_g: 52, fat_g: 18, keywords: ["pad thai", "thai noodles"] },
  { name: "Tom Yum Soup", category: "Asian", serving: "1 bowl (300ml)", calories: 120, protein_g: 8, carbs_g: 8, fat_g: 6, keywords: ["tom yum", "thai soup", "hot and sour soup"] },
  { name: "Green Curry", category: "Asian", serving: "1 bowl (250ml)", calories: 300, protein_g: 16, carbs_g: 10, fat_g: 22, keywords: ["green curry", "thai curry", "red curry"] },
  { name: "Teriyaki Chicken", category: "Asian", serving: "1 serving (200g)", calories: 320, protein_g: 28, carbs_g: 18, fat_g: 14, keywords: ["teriyaki", "teriyaki chicken"] },
  { name: "Miso Soup", category: "Asian", serving: "1 bowl (200ml)", calories: 60, protein_g: 4, carbs_g: 6, fat_g: 2, keywords: ["miso soup", "miso"] },
  { name: "Ramen", category: "Asian", serving: "1 bowl (500ml)", calories: 500, protein_g: 20, carbs_g: 60, fat_g: 18, keywords: ["ramen", "ramen noodles", "japanese noodles"] },
  { name: "Tofu Stir Fry", category: "Asian", serving: "1 plate (250g)", calories: 220, protein_g: 16, carbs_g: 12, fat_g: 12, keywords: ["tofu", "tofu stir fry", "bean curd"] },

  // ── Mediterranean / Middle Eastern ──────────────────────
  { name: "Hummus", category: "Mediterranean", serving: "4 tbsp (100g)", calories: 170, protein_g: 8, carbs_g: 14, fat_g: 10, keywords: ["hummus", "houmous"] },
  { name: "Falafel", category: "Mediterranean", serving: "4 pieces", calories: 280, protein_g: 12, carbs_g: 28, fat_g: 14, keywords: ["falafel"] },
  { name: "Shawarma / Gyro", category: "Mediterranean", serving: "1 wrap", calories: 500, protein_g: 24, carbs_g: 42, fat_g: 26, keywords: ["shawarma", "gyro", "doner", "kebab wrap"] },
  { name: "Greek Salad", category: "Mediterranean", serving: "1 bowl (250g)", calories: 180, protein_g: 6, carbs_g: 10, fat_g: 14, keywords: ["greek salad"] },
  { name: "Pita Bread", category: "Mediterranean", serving: "1 piece (60g)", calories: 165, protein_g: 5.5, carbs_g: 33, fat_g: 0.7, keywords: ["pita", "pita bread", "pitta"] },

  // ── Snacks & Sides ──────────────────────────────────────
  { name: "Apple", category: "Fruit", serving: "1 medium (180g)", calories: 95, protein_g: 0.5, carbs_g: 25, fat_g: 0.3, keywords: ["apple"] },
  { name: "Banana", category: "Fruit", serving: "1 medium (120g)", calories: 105, protein_g: 1.3, carbs_g: 27, fat_g: 0.4, keywords: ["banana"] },
  { name: "Mango", category: "Fruit", serving: "1 cup sliced (165g)", calories: 100, protein_g: 1.4, carbs_g: 25, fat_g: 0.6, keywords: ["mango"] },
  { name: "Orange", category: "Fruit", serving: "1 medium (130g)", calories: 62, protein_g: 1.2, carbs_g: 15, fat_g: 0.2, keywords: ["orange"] },
  { name: "Grapes", category: "Fruit", serving: "1 cup (150g)", calories: 104, protein_g: 1.1, carbs_g: 27, fat_g: 0.2, keywords: ["grapes"] },
  { name: "Watermelon", category: "Fruit", serving: "1 cup diced (150g)", calories: 46, protein_g: 0.9, carbs_g: 12, fat_g: 0.2, keywords: ["watermelon"] },
  { name: "Mixed Nuts", category: "Snack", serving: "1/4 cup (30g)", calories: 175, protein_g: 5, carbs_g: 6, fat_g: 16, keywords: ["nuts", "mixed nuts", "almonds", "cashews", "walnuts", "peanuts", "dry fruits"] },
  { name: "Protein Bar", category: "Snack", serving: "1 bar (60g)", calories: 230, protein_g: 20, carbs_g: 26, fat_g: 8, keywords: ["protein bar", "energy bar", "granola bar"] },
  { name: "Chips / Crisps", category: "Snack", serving: "1 small bag (30g)", calories: 160, protein_g: 2, carbs_g: 15, fat_g: 10, keywords: ["chips", "crisps", "potato chips", "lays", "wafers"] },
  { name: "Cookie / Biscuit", category: "Snack", serving: "2 pieces", calories: 160, protein_g: 2, carbs_g: 22, fat_g: 7, keywords: ["cookie", "biscuit", "cookies", "biscuits"] },
  { name: "Chocolate Bar", category: "Snack", serving: "1 bar (40g)", calories: 210, protein_g: 3, carbs_g: 24, fat_g: 12, keywords: ["chocolate", "chocolate bar", "candy bar"] },
  { name: "Ice Cream", category: "Snack", serving: "1 scoop (100g)", calories: 210, protein_g: 3.5, carbs_g: 24, fat_g: 11, keywords: ["ice cream", "icecream", "gelato"] },
  { name: "Popcorn (plain)", category: "Snack", serving: "3 cups (30g)", calories: 110, protein_g: 3, carbs_g: 22, fat_g: 1.3, keywords: ["popcorn"] },

  // ── Beverages ───────────────────────────────────────────
  { name: "Chai (with milk & sugar)", category: "Beverage", serving: "1 cup (200ml)", calories: 90, protein_g: 3, carbs_g: 12, fat_g: 3, keywords: ["chai", "tea", "indian tea", "masala chai", "milk tea"] },
  { name: "Coffee (with milk)", category: "Beverage", serving: "1 cup (200ml)", calories: 60, protein_g: 3, carbs_g: 5, fat_g: 3, keywords: ["coffee", "latte", "cappuccino", "milk coffee"] },
  { name: "Black Coffee", category: "Beverage", serving: "1 cup (200ml)", calories: 5, protein_g: 0.3, carbs_g: 0, fat_g: 0, keywords: ["black coffee", "espresso", "americano"] },
  { name: "Fresh Juice (orange)", category: "Beverage", serving: "1 glass (250ml)", calories: 110, protein_g: 2, carbs_g: 26, fat_g: 0.5, keywords: ["juice", "orange juice", "fresh juice", "fruit juice"] },
  { name: "Smoothie (mixed fruit)", category: "Beverage", serving: "1 glass (350ml)", calories: 200, protein_g: 4, carbs_g: 40, fat_g: 2, keywords: ["smoothie", "fruit smoothie"] },
  { name: "Protein Shake", category: "Beverage", serving: "1 glass (350ml)", calories: 250, protein_g: 30, carbs_g: 15, fat_g: 5, keywords: ["protein shake", "whey shake", "protein drink"] },
  { name: "Soda / Cola", category: "Beverage", serving: "1 can (330ml)", calories: 140, protein_g: 0, carbs_g: 39, fat_g: 0, keywords: ["soda", "cola", "coke", "pepsi", "soft drink", "aerated drink"] },
  { name: "Milk (whole)", category: "Beverage", serving: "1 glass (250ml)", calories: 150, protein_g: 8, carbs_g: 12, fat_g: 8, keywords: ["milk", "whole milk", "full cream milk", "dudh"] },
  { name: "Coconut Water", category: "Beverage", serving: "1 glass (250ml)", calories: 46, protein_g: 2, carbs_g: 9, fat_g: 0.5, keywords: ["coconut water", "nariyal pani", "tender coconut"] },

  // ── Breakfast / Basics ──────────────────────────────────
  { name: "Oatmeal", category: "Breakfast", serving: "1 bowl (250g)", calories: 160, protein_g: 6, carbs_g: 28, fat_g: 3, keywords: ["oatmeal", "oats", "porridge"] },
  { name: "Cereal with Milk", category: "Breakfast", serving: "1 bowl (250g)", calories: 250, protein_g: 8, carbs_g: 42, fat_g: 5, keywords: ["cereal", "corn flakes", "muesli", "granola"] },
  { name: "Toast with Butter", category: "Breakfast", serving: "2 slices", calories: 220, protein_g: 5, carbs_g: 26, fat_g: 10, keywords: ["toast", "bread", "bread and butter", "bread toast"] },
  { name: "Avocado Toast", category: "Breakfast", serving: "1 slice", calories: 240, protein_g: 5, carbs_g: 20, fat_g: 16, keywords: ["avocado toast", "avocado"] },
  { name: "Boiled Egg", category: "Breakfast", serving: "1 egg", calories: 78, protein_g: 6, carbs_g: 0.6, fat_g: 5, keywords: ["boiled egg", "hard boiled egg", "egg boiled", "anda"] },
  { name: "Bread Slice (white)", category: "Breakfast", serving: "1 slice (30g)", calories: 80, protein_g: 2.5, carbs_g: 15, fat_g: 1, keywords: ["bread", "white bread", "bread slice"] },
  { name: "Whole Wheat Bread", category: "Breakfast", serving: "1 slice (30g)", calories: 70, protein_g: 3, carbs_g: 12, fat_g: 1, keywords: ["whole wheat bread", "brown bread", "wheat bread", "atta bread"] },
  { name: "Peanut Butter (2 tbsp)", category: "Breakfast", serving: "2 tbsp (32g)", calories: 190, protein_g: 7, carbs_g: 7, fat_g: 16, keywords: ["peanut butter"] },

  // ── Mexican ─────────────────────────────────────────────
  { name: "Burrito", category: "Mexican", serving: "1 burrito", calories: 500, protein_g: 22, carbs_g: 55, fat_g: 20, keywords: ["burrito", "bean burrito", "chicken burrito"] },
  { name: "Tacos", category: "Mexican", serving: "2 tacos", calories: 380, protein_g: 18, carbs_g: 30, fat_g: 20, keywords: ["tacos", "taco", "chicken taco", "fish taco"] },
  { name: "Nachos with Cheese", category: "Mexican", serving: "1 plate (150g)", calories: 400, protein_g: 10, carbs_g: 42, fat_g: 22, keywords: ["nachos", "tortilla chips"] },
  { name: "Quesadilla", category: "Mexican", serving: "1 piece", calories: 350, protein_g: 16, carbs_g: 30, fat_g: 18, keywords: ["quesadilla"] },
  { name: "Guacamole", category: "Mexican", serving: "1/4 cup (60g)", calories: 100, protein_g: 1.5, carbs_g: 5, fat_g: 9, keywords: ["guacamole", "guac"] },
];

/**
 * Search the nutrition database by keyword. Returns matching foods
 * ranked by relevance (exact match first, then partial).
 */
export function searchFoods(query: string): FoodEntry[] {
  if (!query || query.trim().length < 2) return [];

  const q = query.toLowerCase().trim();
  const words = q.split(/\s+/);

  type Scored = { food: FoodEntry; score: number };
  const scored: Scored[] = [];

  for (const food of DB) {
    let score = 0;
    const nameLower = food.name.toLowerCase();

    // Exact name match (highest priority)
    if (nameLower === q) {
      score = 100;
    }
    // Name starts with query
    else if (nameLower.startsWith(q)) {
      score = 80;
    }
    // Name contains query
    else if (nameLower.includes(q)) {
      score = 60;
    }
    // Check keywords
    else {
      for (const kw of food.keywords) {
        if (kw === q) { score = Math.max(score, 70); break; }
        if (kw.startsWith(q)) { score = Math.max(score, 55); }
        if (kw.includes(q)) { score = Math.max(score, 40); }
      }
    }

    // Multi-word boost: if all words match somewhere
    if (score === 0 && words.length > 1) {
      const allText = `${nameLower} ${food.keywords.join(" ")} ${food.category.toLowerCase()}`;
      const allMatch = words.every((w) => allText.includes(w));
      if (allMatch) score = 35;
    }

    // Single word partial match on any keyword
    if (score === 0) {
      for (const kw of food.keywords) {
        for (const w of words) {
          if (w.length >= 3 && kw.includes(w)) {
            score = Math.max(score, 20);
          }
        }
      }
      // Also check food name
      for (const w of words) {
        if (w.length >= 3 && nameLower.includes(w)) {
          score = Math.max(score, 25);
        }
      }
    }

    if (score > 0) {
      scored.push({ food, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 15)
    .map((s) => s.food);
}

/**
 * Get all unique categories in the database.
 */
export function getCategories(): string[] {
  return [...new Set(DB.map((f) => f.category))];
}

/**
 * Get popular/suggested foods for quick add.
 */
export function getPopularFoods(): FoodEntry[] {
  const popular = [
    "Rice (steamed, white)", "Roti / Chapati", "Dal (Lentil Curry)",
    "Grilled Chicken Breast", "Scrambled Eggs", "Banana",
    "Oatmeal", "Chai (with milk & sugar)"
  ];
  return DB.filter((f) => popular.includes(f.name));
}

/**
 * Get all foods in the database.
 */
export function getAllFoods(): FoodEntry[] {
  return DB;
}

