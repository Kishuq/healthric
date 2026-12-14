/**
 * Voice Parser — converts natural language meal descriptions
 * into structured food items with quantities.
 * Uses fuzzy matching against the nutrition database.
 */

import { searchFoods, FoodEntry } from "./nutritionDb";

export type ParsedItem = {
  food: FoodEntry;
  quantity: number;
  rawText: string;      // the original phrase matched
  confidence: number;   // 0-1 match confidence
};

export type ParseResult = {
  items: ParsedItem[];
  unmatched: string[];  // phrases we couldn't match
  originalText: string;
};

// Number words → numeric values
const NUMBER_WORDS: Record<string, number> = {
  "a": 1, "an": 1, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
  "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
  "half": 0.5, "quarter": 0.25, "couple": 2, "few": 3, "some": 1,
  "single": 1, "double": 2, "triple": 3,
};

// Quantity unit aliases
const UNIT_ALIASES: Record<string, string> = {
  "cup": "cup", "cups": "cup", "glass": "glass", "glasses": "glass",
  "bowl": "bowl", "bowls": "bowl", "plate": "plate", "plates": "plate",
  "piece": "piece", "pieces": "piece", "slice": "slice", "slices": "slice",
  "serving": "serving", "servings": "serving", "spoon": "spoon",
  "tablespoon": "tablespoon", "tbsp": "tablespoon", "scoop": "scoop",
};

// Words to filter out (stop words)
const STOP_WORDS = new Set([
  "i", "had", "ate", "have", "just", "with", "and", "the", "my", "some",
  "of", "for", "plus", "also", "then", "after", "before", "like", "about",
  "maybe", "around", "roughly", "approximately", "today", "morning", "afternoon",
  "evening", "night", "lunch", "dinner", "breakfast", "snack", "meal",
  "was", "were", "it", "that", "this", "really", "very", "so", "too",
  "ate", "eaten", "drinking", "drank", "having", "got", "grabbed",
  "split", "shared", "extra", "little", "big", "small", "medium", "large",
]);

/**
 * Split transcript into food-related phrases.
 */
function splitIntoPhrases(text: string): string[] {
  // Split on common delimiters
  return text
    .toLowerCase()
    .replace(/[.!?;]/g, ",")
    .split(/,|\band\b|\bplus\b|\balso\b|\bthen\b|\bwith\b/)
    .map(p => p.trim())
    .filter(p => p.length > 1);
}

/**
 * Extract quantity from a phrase.
 * Returns [quantity, remainingText].
 */
function extractQuantity(phrase: string): [number, string] {
  const words = phrase.split(/\s+/);
  let quantity = 1;
  let startIdx = 0;

  // Check for numeric values
  if (words.length > 0) {
    const firstWord = words[0];

    // Numeric: "2", "3.5", etc.
    const num = parseFloat(firstWord);
    if (!isNaN(num) && num > 0 && num <= 20) {
      quantity = num;
      startIdx = 1;
    }
    // Number word: "two", "half", etc.
    else if (firstWord in NUMBER_WORDS) {
      quantity = NUMBER_WORDS[firstWord];
      startIdx = 1;

      // Handle "half a" or "a couple of"
      if (words.length > 1 && (words[1] === "a" || words[1] === "of")) {
        startIdx = 2;
      }
    }
  }

  // Check for "and a half"
  const remaining = words.slice(startIdx);
  const halfIdx = remaining.indexOf("half");
  if (halfIdx > 0 && remaining[halfIdx - 1] === "a") {
    quantity += 0.5;
    remaining.splice(halfIdx - 1, 2);
  }

  // Strip unit words (cup, bowl, etc.) — they don't change the DB match
  const filtered = remaining.filter(w => !(w in UNIT_ALIASES) && !STOP_WORDS.has(w));
  const cleanText = filtered.join(" ").trim();

  return [quantity, cleanText || remaining.join(" ").trim()];
}

/**
 * Fuzzy match a phrase to a food in the database.
 */
function matchFood(text: string): { food: FoodEntry; confidence: number } | null {
  if (!text || text.length < 2) return null;

  const results = searchFoods(text);
  if (results.length === 0) {
    // Try individual words (at least 3 chars)
    const words = text.split(/\s+/).filter(w => w.length >= 3 && !STOP_WORDS.has(w));
    for (const word of words) {
      const wordResults = searchFoods(word);
      if (wordResults.length > 0) {
        return { food: wordResults[0], confidence: 0.5 };
      }
    }
    return null;
  }

  // Exact match → high confidence
  const lowerText = text.toLowerCase();
  const exactMatch = results.find(f => f.name.toLowerCase().includes(lowerText));
  if (exactMatch) {
    return { food: exactMatch, confidence: 0.95 };
  }

  return { food: results[0], confidence: 0.7 };
}

/**
 * Parse a natural language transcript into food items.
 *
 * Examples:
 * - "I just had 2 rotis with dal and a cup of chai"
 * - "bowl of rice, chicken curry, salad"
 * - "had a banana and some oatmeal for breakfast"
 */
export function parseTranscript(text: string): ParseResult {
  const phrases = splitIntoPhrases(text);
  const items: ParsedItem[] = [];
  const unmatched: string[] = [];
  const seenFoods = new Set<string>();

  for (const phrase of phrases) {
    const [quantity, foodText] = extractQuantity(phrase);

    if (!foodText || foodText.length < 2) continue;

    const match = matchFood(foodText);
    if (match && !seenFoods.has(match.food.name)) {
      seenFoods.add(match.food.name);
      items.push({
        food: match.food,
        quantity,
        rawText: phrase,
        confidence: match.confidence,
      });
    } else if (!match) {
      unmatched.push(phrase);
    }
  }

  return { items, unmatched, originalText: text };
}

type SpeechRecognitionAlternativeLike = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
};

export interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

/**
 * Check if Web Speech API is available.
 */
export function isSpeechAvailable(): boolean {
  return typeof window !== "undefined" && (
    "SpeechRecognition" in window || "webkitSpeechRecognition" in window
  );
}

/**
 * Create a speech recognition instance.
 */
export function createSpeechRecognition(): SpeechRecognitionInstance | null {
  if (!isSpeechAvailable()) return null;

  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const SpeechRecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!SpeechRecognitionCtor) return null;

  const recognition = new SpeechRecognitionCtor();

  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  return recognition;
}
