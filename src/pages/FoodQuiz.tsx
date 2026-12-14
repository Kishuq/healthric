import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { getAllFoods } from "../lib/nutritionDb";
import {
  generateQuiz,
  calculateScore,
  getScoreTitle,
  getHighScore,
  saveHighScore,
  QuizQuestion,
  QuizResult,
} from "../lib/quizEngine";
import Button from "../components/Button";
import { useAds } from "../contexts/AdContext";
import "./FoodQuiz.css";

const QUESTION_TIME_LIMIT_MS = 10000;
const QUESTIONS_PER_GAME = 5;

export default function FoodQuiz() {
  const { triggerInterstitial } = useAds();
  const allFoods = useMemo(() => getAllFoods(), []);

  // Game state
  const [gameState, setGameState] = useState<"intro" | "playing" | "summary">("intro");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => getHighScore());
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);

  // Current question active state
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswerLocked, setIsAnswerLocked] = useState<boolean>(false);
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);
  const [remainingTimePct, setRemainingTimePct] = useState<number>(100);

  // Smell-O-Vision viral gag state
  const [isSmellMode, setIsSmellMode] = useState<boolean>(false);
  const [sniffStage, setSniffStage] = useState<"idle" | "sniffing" | "done">("idle");
  const [sniffLog, setSniffLog] = useState<string[]>([]);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function startSmellVision() {
    setIsSmellMode(true);
    setSniffStage("idle");
    startGame();
  }

  function handleTriggerSniff() {
    setSniffStage("sniffing");
    setSniffLog(["Inhaling aroma molecules...", "Analyzing volatile culinary vapors..."]);

    setTimeout(() => {
      setSniffLog((prev) => [...prev, "Detected: 44% Roasted Spices & Garlic"]);
    }, 600);

    setTimeout(() => {
      setSniffLog((prev) => [...prev, "Detected: 36% Savory Umami Base"]);
    }, 1200);

    setTimeout(() => {
      setSniffLog((prev) => [...prev, "Detected: 20% Pure Deliciousness!"]);
      setSniffStage("done");
    }, 1800);
  }

  const totalScore = useMemo(() => {
    return results.reduce((sum, r) => sum + r.score, 0);
  }, [results]);

  // Start a new game
  function startGame() {
    const qList = generateQuiz(allFoods, QUESTIONS_PER_GAME);
    setQuestions(qList);
    setCurrentIndex(0);
    setResults([]);
    setStreak(0);
    setBestStreak(0);
    setSelectedOption(null);
    setIsAnswerLocked(false);
    setIsNewHighScore(false);
    setGameState("playing");
    initQuestionTimer();
  }

  function initQuestionTimer() {
    if (timerRef.current) clearInterval(timerRef.current);
    const start = Date.now();
    setQuestionStartTime(start);
    setRemainingTimePct(100);

    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const remainingPct = Math.max(0, 100 - (elapsed / QUESTION_TIME_LIMIT_MS) * 100);
      setRemainingTimePct(remainingPct);

      if (remainingPct <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        handleTimeout();
      }
    }, 50);
  }

  // User ran out of time
  const handleTimeout = useCallback(() => {
    if (isAnswerLocked) return;
    setIsAnswerLocked(true);
    setSelectedOption("__timeout__");

    const currentQ = questions[currentIndex];
    const newResult: QuizResult = {
      question: currentQ,
      userAnswer: "",
      correct: false,
      timeMs: QUESTION_TIME_LIMIT_MS,
      score: 0,
    };

    setStreak(0);
    setResults((prev) => [...prev, newResult]);
  }, [isAnswerLocked, questions, currentIndex]);

  // Handle option click
  function handleSelectOption(option: string) {
    if (isAnswerLocked) return;
    if (timerRef.current) clearInterval(timerRef.current);

    setIsAnswerLocked(true);
    setSelectedOption(option);

    const timeTaken = Date.now() - questionStartTime;
    const currentQ = questions[currentIndex];
    const isCorrect = option === currentQ.correctAnswer;

    const newStreak = isCorrect ? streak + 1 : 0;
    setStreak(newStreak);
    if (newStreak > bestStreak) setBestStreak(newStreak);

    const questionScore = calculateScore(isCorrect, timeTaken, currentQ.points, newStreak);

    const newResult: QuizResult = {
      question: currentQ,
      userAnswer: option,
      correct: isCorrect,
      timeMs: timeTaken,
      score: questionScore,
    };

    setResults((prev) => [...prev, newResult]);
  }

  // Advance to next question or show summary
  function handleNext() {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswerLocked(false);
      initQuestionTimer();
    } else {
      // Game ended
      const finalScore = totalScore;
      const beatHigh = saveHighScore(finalScore);
      if (beatHigh) {
        setIsNewHighScore(true);
        setHighScore(finalScore);
      }
      setGameState("summary");
      triggerInterstitial();
    }
  }

  const currentQ = questions[currentIndex];
  const maxPossibleScore = QUESTIONS_PER_GAME * 180; // approximate max with streak + speed
  const scoreBadge = getScoreTitle(totalScore, maxPossibleScore);

  return (
    <div className="quiz-page">
      {/* ── Intro View ───────────────────────────────────────── */}
      {gameState === "intro" && (
        <div className="quiz-intro-card">
          <div className="quiz-intro-hero">
            <span className="quiz-intro-emoji">🧠</span>
            <h1 className="quiz-intro-title">Nutrition & Calorie Quiz</h1>
            <p className="quiz-intro-subtitle">
              Test your food IQ! Guess foods from nutritional clues and identify calorie counts with speed bonuses and streak multipliers.
            </p>
          </div>

          <div className="quiz-intro-stats-bar">
            <div className="quiz-stat-pill">
              <span className="quiz-stat-pill__label">High Score</span>
              <span className="quiz-stat-pill__value">🏆 {highScore} pts</span>
            </div>
            <div className="quiz-stat-pill">
              <span className="quiz-stat-pill__label">Round Format</span>
              <span className="quiz-stat-pill__value">⚡ 5 Questions</span>
            </div>
            <div className="quiz-stat-pill">
              <span className="quiz-stat-pill__label">Timer</span>
              <span className="quiz-stat-pill__value">⏱️ 10s per Q</span>
            </div>
          </div>

          <div className="quiz-intro-rules">
            <h3 className="quiz-intro-rules__title">How to Play:</h3>
            <ul className="quiz-intro-rules__list">
              <li>🔍 <strong>Clue Rounds:</strong> We give you category and nutrition hints — you guess the food.</li>
              <li>🔥 <strong>Calorie Rounds:</strong> We name a dish — you pick the exact calorie bracket.</li>
              <li>⚡ <strong>Speed Bonus:</strong> Answer faster to earn up to +50 extra points per question.</li>
              <li>💥 <strong>Streaks:</strong> Consecutive correct answers add multiplying streak points!</li>
            </ul>
          </div>

          <div className="quiz-intro-actions">
            <Button onClick={() => { setIsSmellMode(false); startGame(); }} size="lg" fullWidth>
              🚀 Start 5-Question Round
            </Button>
            <button
              type="button"
              className="quiz-smell-vision-btn"
              onClick={startSmellVision}
            >
              <span>👃</span>
              <span>Play Smell-O-Vision Mode (Viral Gag)</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Playing View ─────────────────────────────────────── */}
      {gameState === "playing" && currentQ && (
        <div className="quiz-card">
          {/* Smell-O-Vision Gag Sensor */}
          {isSmellMode && (
            <div className="quiz-smell-sensor-card">
              <div className="quiz-smell-sensor-header">
                <span className="quiz-smell-sensor-icon">👃</span>
                <div>
                  <h3 className="quiz-smell-sensor-title">Smell-O-Vision Olfactory Sensor</h3>
                  <p className="quiz-smell-sensor-sub">Hold phone near dish to sniff aromatic compounds!</p>
                </div>
              </div>

              {sniffStage === "idle" && (
                <button
                  type="button"
                  className="quiz-sniff-action-btn"
                  onClick={handleTriggerSniff}
                >
                  💨 Sniff Plate Now
                </button>
              )}

              {sniffStage !== "idle" && (
                <div className="quiz-sniff-feed">
                  <div className="quiz-sniff-radar">
                    <div className="quiz-sniff-radar-wave" />
                  </div>
                  <div className="quiz-sniff-log">
                    {sniffLog.map((log, i) => (
                      <div key={i} className="quiz-sniff-log-line">
                        <span>✨</span>
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Top Bar: Progress, Timer, and Streak */}
          <div className="quiz-top-bar">
            <div className="quiz-progress-text">
              Question <strong>{currentIndex + 1}</strong> of {questions.length}
            </div>

            <div className="quiz-score-streak">
              {streak > 1 && (
                <span className="quiz-streak-badge">
                  🔥 {streak} Streak!
                </span>
              )}
              <span className="quiz-live-score">{totalScore} pts</span>
            </div>
          </div>

          {/* Countdown Timer Bar */}
          <div className="quiz-timer-track">
            <div
              className={`quiz-timer-fill ${remainingTimePct < 30 ? "quiz-timer-fill--urgent" : ""}`}
              style={{ width: `${remainingTimePct}%` }}
            />
          </div>

          {/* Question Mode Badge */}
          <div className="quiz-mode-pill">
            {currentQ.mode === "clues" ? "🔍 Ingredient Clues Mode" : "🔥 Calorie Guess Mode"}
          </div>

          {/* Question Content */}
          <div className="quiz-question-box">
            {currentQ.mode === "clues" && currentQ.clues && (
              <>
                <h2 className="quiz-question-title">Guess the food from these clues:</h2>
                <div className="quiz-clues-list">
                  {currentQ.clues.map((clue, i) => (
                    <div key={i} className="quiz-clue-item">
                      <span className="quiz-clue-item__bullet">💡</span>
                      <span className="quiz-clue-item__text">{clue}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {currentQ.mode === "calories" && currentQ.foodName && (
              <>
                <h2 className="quiz-question-title">
                  How many calories are in:
                </h2>
                <div className="quiz-calorie-subject">
                  <div className="quiz-calorie-subject__name">{currentQ.foodName}</div>
                  <div className="quiz-calorie-subject__serving">Serving size: {currentQ.foodServing}</div>
                </div>
              </>
            )}
          </div>

          {/* Options Grid */}
          <div className="quiz-options-grid">
            {currentQ.options.map((option) => {
              const isSelected = selectedOption === option;
              const isCorrect = option === currentQ.correctAnswer;
              let optionClass = "quiz-option-btn";

              if (isAnswerLocked) {
                if (isCorrect) {
                  optionClass += " quiz-option-btn--correct";
                } else if (isSelected && !isCorrect) {
                  optionClass += " quiz-option-btn--incorrect";
                } else {
                  optionClass += " quiz-option-btn--dimmed";
                }
              }

              return (
                <button
                  key={option}
                  type="button"
                  className={optionClass}
                  onClick={() => handleSelectOption(option)}
                  disabled={isAnswerLocked}
                >
                  <span className="quiz-option-text">{option}</span>
                  {isAnswerLocked && isCorrect && <span className="quiz-option-icon">✓</span>}
                  {isAnswerLocked && isSelected && !isCorrect && <span className="quiz-option-icon">✗</span>}
                </button>
              );
            })}
          </div>

          {/* Post-Answer Feedback Banner & Next Button */}
          {isAnswerLocked && (
            <div className="quiz-feedback-bar">
              <div className="quiz-feedback-text">
                {selectedOption === "__timeout__" ? (
                  <span className="quiz-feedback--timeout">⏱️ Time&apos;s up! The answer was {currentQ.correctAnswer}</span>
                ) : selectedOption === currentQ.correctAnswer ? (
                  <span className="quiz-feedback--correct">🎉 Spot on! +{results[results.length - 1]?.score || 0} pts</span>
                ) : (
                  <span className="quiz-feedback--wrong">❌ Nice try! It was {currentQ.correctAnswer}</span>
                )}
              </div>
              <Button onClick={handleNext} size="md">
                {currentIndex + 1 < questions.length ? "Next Question →" : "See Final Score 🏆"}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── Summary View ─────────────────────────────────────── */}
      {gameState === "summary" && (
        <div className="quiz-summary-card">
          {/* Confetti if high score */}
          {isNewHighScore && (
            <div className="quiz-confetti-badge">
              🌟 NEW HIGH SCORE! 🌟
            </div>
          )}

          <div className="quiz-summary-header">
            <span className="quiz-summary-emoji">{scoreBadge.emoji}</span>
            <h1 className="quiz-summary-title">{scoreBadge.title}</h1>
            <p className="quiz-summary-subtitle">You completed the 5-question nutrition challenge!</p>
          </div>

          <div className="quiz-summary-score-box">
            <div className="quiz-summary-main-score">
              <span className="quiz-summary-score-val">{totalScore}</span>
              <span className="quiz-summary-score-unit">total points</span>
            </div>

            <div className="quiz-summary-stats-grid">
              <div className="quiz-summary-stat">
                <span className="quiz-summary-stat__val">
                  {results.filter((r) => r.correct).length}/{questions.length}
                </span>
                <span className="quiz-summary-stat__lbl">Correct Answers</span>
              </div>
              <div className="quiz-summary-stat">
                <span className="quiz-summary-stat__val">🔥 {bestStreak}</span>
                <span className="quiz-summary-stat__lbl">Best Streak</span>
              </div>
              <div className="quiz-summary-stat">
                <span className="quiz-summary-stat__val">🏆 {highScore}</span>
                <span className="quiz-summary-stat__lbl">All-Time High</span>
              </div>
            </div>
          </div>

          {/* Question-by-Question Review */}
          <div className="quiz-review-section">
            <h3 className="quiz-review-title">Round Review</h3>
            <div className="quiz-review-list">
              {results.map((r, i) => (
                <div key={i} className={`quiz-review-item ${r.correct ? "quiz-review-item--correct" : "quiz-review-item--wrong"}`}>
                  <div className="quiz-review-item__left">
                    <span className="quiz-review-item__num">#{i + 1}</span>
                    <div>
                      <div className="quiz-review-item__target">
                        {r.question.foodName || r.question.correctAnswer}
                      </div>
                      <div className="quiz-review-item__sub">
                        {r.correct
                          ? `Answered in ${(r.timeMs / 1000).toFixed(1)}s`
                          : `Correct: ${r.question.correctAnswer}`}
                      </div>
                    </div>
                  </div>
                  <div className="quiz-review-item__score">
                    {r.correct ? `+${r.score} pts` : "0 pts"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="quiz-summary-actions">
            <Button onClick={startGame} size="lg" fullWidth>
              🔄 Play Again
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
