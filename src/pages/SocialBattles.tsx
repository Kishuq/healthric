import { useState, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  BattleMatch,
  createBattleMatch,
  getParticipantTotal,
  DEFAULT_STAKES,
  RIVAL_BOTS,
  generateChallengeCode,
} from "../lib/battleEngine";
import Button from "../components/Button";
import "./SocialBattles.css";

export default function SocialBattles() {
  const { profile } = useAuth();
  const userName = profile?.full_name || "You";

  const [rivalIndex, setRivalIndex] = useState<number>(0);
  const [selectedStake, setSelectedStake] = useState<string>(DEFAULT_STAKES[0]);
  const [match, setMatch] = useState<BattleMatch>(() =>
    createBattleMatch(userName, 0, DEFAULT_STAKES[0])
  );
  const [challengeCode, setChallengeCode] = useState<string>(() => generateChallengeCode());
  const [copiedInvite, setCopiedInvite] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }

  function handleSwitchRival(idx: number) {
    setRivalIndex(idx);
    setMatch(createBattleMatch(userName, idx, selectedStake));
    showToast(`Started new duel against ${RIVAL_BOTS[idx].name}!`);
  }

  function handleStakeChange(stake: string) {
    setSelectedStake(stake);
    setMatch((prev) => ({ ...prev, stake }));
  }

  function handleCopyInvite() {
    try {
      navigator.clipboard.writeText(`⚔️ Join my 7-Day Calorie & Macro Battle on Healthric! Challenge code: ${challengeCode}`);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2500);
      showToast("Invite link copied to clipboard! Share with a friend.");
    } catch {
      showToast(`Challenge code: ${challengeCode}`);
    }
  }

  const userTotal = useMemo(
    () => getParticipantTotal(match.user.dailyScores, match.currentDay),
    [match]
  );
  const rivalTotal = useMemo(
    () => getParticipantTotal(match.rival.dailyScores, match.currentDay),
    [match]
  );
  const pointDiff = userTotal - rivalTotal;

  return (
    <div className="battle-page">
      {toastMessage && <div className="battle-toast">{toastMessage}</div>}

      <div className="battle-header">
        <span className="battle-header__badge">⚔️ Social Nutrition Battles</span>
        <h1 className="battle-header__title">Social Calorie Battles</h1>
        <p className="battle-header__subtitle">
          Challenge friends to a 7-day head-to-head nutrition duel. AI scores not just calories, but macro balance and food diversity. Loser buys the winner a meal!
        </p>
      </div>

      {/* Stakes Card */}
      <div className="battle-card battle-stakes-card">
        <div className="battle-stakes-top">
          <div>
            <span className="battle-stakes-label">Battle Stakes:</span>
            <div className="battle-stakes-text">{match.stake}</div>
          </div>
          <button
            type="button"
            className="battle-invite-btn"
            onClick={handleCopyInvite}
          >
            {copiedInvite ? "✓ Copied!" : "🔗 Invite Real Friend"}
          </button>
        </div>

        <div className="battle-stakes-chips">
          {DEFAULT_STAKES.map((s) => (
            <button
              key={s}
              type="button"
              className={`battle-stake-chip ${selectedStake === s ? "battle-stake-chip--active" : ""}`}
              onClick={() => handleStakeChange(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* 1v1 Arena Scoreboard */}
      <div className="battle-arena">
        {/* User Card */}
        <div className="battle-participant battle-participant--user">
          <div className="battle-participant__header">
            <span className="battle-avatar">{match.user.avatar}</span>
            <div>
              <h2 className="battle-participant__name">{match.user.name}</h2>
              <span className="battle-participant__tag">You (Player 1)</span>
            </div>
          </div>

          <div className="battle-participant__score">
            <span className="battle-score-val">{userTotal}</span>
            <span className="battle-score-lbl">Total Duel Points</span>
          </div>

          <div className="battle-metrics-grid">
            <div className="battle-metric">
              <span className="battle-metric__val">{match.user.macroAdherenceAvg}%</span>
              <span className="battle-metric__lbl">Macro Match</span>
            </div>
            <div className="battle-metric">
              <span className="battle-metric__val">{match.user.diversityScoreAvg}%</span>
              <span className="battle-metric__lbl">Food Diversity</span>
            </div>
          </div>
        </div>

        {/* VS Badge */}
        <div className="battle-vs-badge">
          <span className="battle-vs-text">VS</span>
          <div className="battle-vs-diff">
            {pointDiff > 0 ? (
              <span className="battle-diff--lead">+{pointDiff} pts Lead! 🏆</span>
            ) : pointDiff < 0 ? (
              <span className="battle-diff--trail">{pointDiff} pts Behind</span>
            ) : (
              <span>Tied! ⚔️</span>
            )}
          </div>
        </div>

        {/* Rival Card */}
        <div className="battle-participant battle-participant--rival">
          <div className="battle-participant__header">
            <span className="battle-avatar">{match.rival.avatar}</span>
            <div>
              <h2 className="battle-participant__name">{match.rival.name}</h2>
              <span className="battle-participant__tag">Opponent</span>
            </div>
          </div>

          <div className="battle-participant__score">
            <span className="battle-score-val">{rivalTotal}</span>
            <span className="battle-score-lbl">Total Duel Points</span>
          </div>

          <div className="battle-metrics-grid">
            <div className="battle-metric">
              <span className="battle-metric__val">{match.rival.macroAdherenceAvg}%</span>
              <span className="battle-metric__lbl">Macro Match</span>
            </div>
            <div className="battle-metric">
              <span className="battle-metric__val">{match.rival.diversityScoreAvg}%</span>
              <span className="battle-metric__lbl">Food Diversity</span>
            </div>
          </div>
        </div>
      </div>

      {/* Opponent Picker */}
      <div className="battle-opponents-picker">
        <span className="battle-opponents-label">Choose Opponent or Practice Rival:</span>
        <div className="battle-opponents-list">
          {RIVAL_BOTS.map((bot, i) => (
            <button
              key={bot.name}
              type="button"
              className={`battle-opponent-chip ${rivalIndex === i ? "battle-opponent-chip--active" : ""}`}
              onClick={() => handleSwitchRival(i)}
            >
              <span>{bot.avatar}</span>
              <span>{bot.name}</span>
              <span className="battle-opponent-title">({bot.title})</span>
            </button>
          ))}
          <button
            type="button"
            className="battle-opponent-chip battle-opponent-chip--new"
            onClick={() => {
              const code = generateChallengeCode();
              setChallengeCode(code);
              handleCopyInvite();
            }}
          >
            <span>👥</span>
            <span>Challenge Friend via Code ({challengeCode})</span>
          </button>
        </div>
      </div>

      {/* 7-Day Progression Timeline */}
      <div className="battle-card">
        <div className="battle-timeline-header">
          <h2 className="battle-card__title">7-Day Round Breakdown</h2>
          <span className="battle-day-pill">Day {match.currentDay} of 7 Active</span>
        </div>

        <div className="battle-days-list">
          {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
            const userScore = match.user.dailyScores[dayNum - 1];
            const rivalScore = match.rival.dailyScores[dayNum - 1];
            const isCompleted = dayNum <= match.currentDay;
            const isCurrent = dayNum === match.currentDay;
            const userWonDay = userScore > rivalScore;

            return (
              <div
                key={dayNum}
                className={`battle-day-row ${isCurrent ? "battle-day-row--current" : ""} ${!isCompleted ? "battle-day-row--upcoming" : ""}`}
              >
                <div className="battle-day-label">
                  <span className="battle-day-num">Day {dayNum}</span>
                  {isCurrent && <span className="battle-day-active-tag">Live Today</span>}
                </div>

                {isCompleted ? (
                  <div className="battle-day-scores">
                    <div className={`battle-day-score-item ${userWonDay ? "battle-day-score-item--winner" : ""}`}>
                      <span className="battle-day-score-avatar">{match.user.avatar}</span>
                      <span className="battle-day-score-pts">{userScore} pts</span>
                    </div>

                    <span className="battle-day-vs">vs</span>

                    <div className={`battle-day-score-item ${!userWonDay ? "battle-day-score-item--winner" : ""}`}>
                      <span className="battle-day-score-avatar">{match.rival.avatar}</span>
                      <span className="battle-day-score-pts">{rivalScore} pts</span>
                    </div>

                    <div className="battle-day-badge">
                      {userWonDay ? "🎉 You won the day" : "🥈 Opponent won the day"}
                    </div>
                  </div>
                ) : (
                  <div className="battle-day-locked">
                    <span>🔒 Unlocks at midnight</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
