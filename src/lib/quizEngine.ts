/**
 * Quiz Engine — generates food trivia questions from the nutrition database.
 * Two modes: "Ingredient Clues" and "Calorie Guess".
 */

import { FoodEntry } from "./nutritionDb";

export type QuizQuestion = {
  id: number;
  mode: "clues" | "calories";
  // Clue mode
  clues?: string[];
  // Calorie mode
  foodName?: string;
  foodServing?: string;
  // Both
  correctAnswer: string;
  options: string[];
  points: number;
};

export type QuizResult = {
  question: QuizQuestion;
  userAnswer: string;
  correct: boolean;
  timeMs: number;
  score: number;
};

export type GameState = {
  questions: QuizQuestion[];
  results: QuizResult[];
  currentIndex: number;
  totalScore: number;
  streak: number;
  bestStreak: number;
};

/**
 * Generate clue-style questions: 3 keyword clues → guess the food.
 */
function generateClueQuestion(foods: FoodEntry[], id: number, usedNames: Set<string>): QuizQuestion | null {
  // Pick a food with enough keywords
  const candidates = foods.filter(f => f.keywords.length >= 3 && !usedNames.has(f.name));
  if (candidates.length < 4) return null;

  const correct = candidates[Math.floor(Math.random() * candidates.length)];
  usedNames.add(correct.name);

  // Pick 3 random keywords as clues
  const shuffledKw = [...correct.keywords].sort(() => Math.random() - 0.5);
  const clues = [
    `Category: ${correct.category}`,
    `Keyword: "${shuffledKw[0]}"`,
    `About ${correct.calories} calories per serving`,
  ];

  // Generate wrong options from same category first, then random
  const sameCat = candidates.filter(f => f.category === correct.category && f.name !== correct.name);
  const diffCat = candidates.filter(f => f.category !== correct.category && f.name !== correct.name);

  const wrongs: string[] = [];
  const pool = [...sameCat.sort(() => Math.random() - 0.5), ...diffCat.sort(() => Math.random() - 0.5)];
  for (const f of pool) {
    if (wrongs.length >= 3) break;
    if (f.name !== correct.name) wrongs.push(f.name);
  }

  const options = [correct.name, ...wrongs].sort(() => Math.random() - 0.5);

  return { id, mode: "clues", clues, correctAnswer: correct.name, options, points: 100 };
}

/**
 * Generate calorie-guess questions: shown a food, guess the calorie range.
 */
function generateCalorieQuestion(foods: FoodEntry[], id: number, usedNames: Set<string>): QuizQuestion | null {
  const candidates = foods.filter(f => !usedNames.has(f.name));
  if (candidates.length === 0) return null;

  const food = candidates[Math.floor(Math.random() * candidates.length)];
  usedNames.add(food.name);

  const actual = food.calories;

  // Generate 4 calorie range options
  const ranges = [
    Math.max(20, actual - 80 - Math.floor(Math.random() * 40)),
    actual,
    actual + 60 + Math.floor(Math.random() * 50),
    actual + 150 + Math.floor(Math.random() * 60),
  ].sort((a, b) => a - b);

  const options = ranges.map(v => {
    const low = Math.max(0, Math.round(v / 10) * 10 - 20);
    const high = low + 50;
    return `${low}–${high} kcal`;
  });

  const correctRange = options.find(opt => {
    const [low] = opt.split("–").map(s => parseInt(s));
    return actual >= low && actual <= low + 50;
  }) || options[1];

  return {
    id,
    mode: "calories",
    foodName: food.name,
    foodServing: food.serving,
    correctAnswer: correctRange,
    options,
    points: 100,
  };
}

/**
 * Generate a full quiz game (5 questions, mixed modes).
 */
export function generateQuiz(foods: FoodEntry[], numQuestions: number = 5): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < numQuestions; i++) {
    const mode = i % 2 === 0 ? "clues" : "calories";
    let q: QuizQuestion | null = null;

    if (mode === "clues") {
      q = generateClueQuestion(foods, i + 1, usedNames);
    } else {
      q = generateCalorieQuestion(foods, i + 1, usedNames);
    }

    // Fallback to the other mode
    if (!q) {
      q = mode === "clues"
        ? generateCalorieQuestion(foods, i + 1, usedNames)
        : generateClueQuestion(foods, i + 1, usedNames);
    }

    if (q) questions.push(q);
  }

  return questions;
}

/**
 * Calculate score for an answer with speed bonus.
 */
export function calculateScore(correct: boolean, timeMs: number, basePoints: number, streak: number): number {
  if (!correct) return 0;

  // Speed bonus: max 50 extra points if answered in under 3 seconds
  const speedBonus = Math.max(0, Math.round(50 * (1 - Math.min(timeMs, 10000) / 10000)));

  // Streak bonus: +10 per consecutive correct
  const streakBonus = Math.min(streak * 10, 50);

  return basePoints + speedBonus + streakBonus;
}

/**
 * Get a fun title for the final score.
 */
export function getScoreTitle(totalScore: number, maxScore: number): { title: string; emoji: string } {
  const pct = totalScore / maxScore;
  if (pct >= 0.9) return { title: "Nutrition Master!", emoji: "🏆" };
  if (pct >= 0.7) return { title: "Food Expert!", emoji: "⭐" };
  if (pct >= 0.5) return { title: "Decent Foodie", emoji: "👍" };
  if (pct >= 0.3) return { title: "Still Learning", emoji: "📚" };
  return { title: "Better Luck Next Time", emoji: "💪" };
}

/**
 * Load/save high score from localStorage.
 */
export function getHighScore(): number {
  try {
    return parseInt(localStorage.getItem("foodQuizHighScore") || "0", 10);
  } catch { return 0; }
}

export function saveHighScore(score: number): boolean {
  const current = getHighScore();
  if (score > current) {
    try { localStorage.setItem("foodQuizHighScore", String(score)); } catch { /* noop */ }
    return true;
  }
  return false;
}
