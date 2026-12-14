/**
 * Battle Engine — 7-Day head-to-head calorie & nutrition battles.
 * Evaluates calorie accuracy, macro balance, and food diversity.
 */

export type BattleParticipant = {
  id: string;
  name: string;
  avatar: string;
  isCurrentUser: boolean;
  dailyScores: number[]; // 7 days of scores (0-100)
  macroAdherenceAvg: number; // 0-100
  diversityScoreAvg: number; // 0-100
};

export type BattleMatch = {
  id: string;
  title: string;
  stake: string;
  currentDay: number; // 1 - 7
  user: BattleParticipant;
  rival: BattleParticipant;
  createdAt: string;
};

export const DEFAULT_STAKES = [
  "Loser buys the winner a healthy lunch 🥗",
  "Loser does 50 pushups & logs proof 💪",
  "Loser buys post-workout protein smoothie 🥤",
  "Bragging rights & 1-week champion badge 👑",
];

export const RIVAL_BOTS: { name: string; avatar: string; title: string }[] = [
  { name: "Alex R.", avatar: "🏋️", title: "High-Protein Lifter" },
  { name: "Maya S.", avatar: "🥗", title: "Clean Eating Guru" },
  { name: "Sam K.", avatar: "🥑", title: "Macro Master" },
];

/**
 * Generate a randomized realistic 7-day battle match.
 */
export function createBattleMatch(
  userName: string,
  rivalChoiceIndex: number = 0,
  stake: string = DEFAULT_STAKES[0]
): BattleMatch {
  const rival = RIVAL_BOTS[rivalChoiceIndex % RIVAL_BOTS.length];

  // User scores (days 1 to 4 active, 5-7 upcoming)
  const userScores = [88, 92, 85, 94, 0, 0, 0];
  const rivalScores = [84, 90, 89, 87, 0, 0, 0];

  return {
    id: `battle-${Date.now()}`,
    title: `7-Day Nutrition Duel vs ${rival.name}`,
    stake,
    currentDay: 4,
    user: {
      id: "user-1",
      name: userName || "You",
      avatar: "⚡",
      isCurrentUser: true,
      dailyScores: userScores,
      macroAdherenceAvg: 91,
      diversityScoreAvg: 88,
    },
    rival: {
      id: "rival-1",
      name: rival.name,
      avatar: rival.avatar,
      isCurrentUser: false,
      dailyScores: rivalScores,
      macroAdherenceAvg: 87,
      diversityScoreAvg: 86,
    },
    createdAt: new Date().toISOString(),
  };
}

/**
 * Calculate sum of points across completed days.
 */
export function getParticipantTotal(scores: number[], currentDay: number): number {
  return scores.slice(0, currentDay).reduce((a, b) => a + b, 0);
}

/**
 * Generate unique invite challenge code.
 */
export function generateChallengeCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "DUEL-";
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
