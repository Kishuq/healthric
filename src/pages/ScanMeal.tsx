import React, { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import { useAds } from "../contexts/AdContext";
import { compressImage, compressDataUrl, ImageTooLargeError } from "../lib/imageUtils";
import {
  PlateSize,
  PLATE_SCALE_FACTORS,
  AccurateMealItem,
  AccurateMealResult,
  HIDDEN_FAT_MODIFIERS,
  HiddenFatModifier,
  PreparationStyle,
  analyzeMealAccurately,
  adjustItemMultiplier,
  applyMealPrepStyle,
  recalculateItemWithCatalog,
  recalculateMealTotals,
} from "../lib/accurateFoodVision";
import { PREP_STYLE_LABELS } from "../lib/indianFoodCatalog";
import { computeCalorieBreakdown, roundCalories, roundMacro } from "../lib/nutritionEngine";
import {
  CooldownState,
  ScanCooldownError,
  fetchServerCooldownState,
} from "../lib/scanScheduler";
import {
  getScanAllowance,
  consumeScan,
  ScanAllowance,
  claimRewardedAdScan,
} from "../lib/referralEngine";
import Button from "../components/Button";
import InviteModal from "../components/InviteModal";
import RewardedAdModal from "../components/RewardedAdModal";
import ScanCooldownOverlay from "../components/ScanCooldownOverlay";
import "./ScanMeal.css";

export default function ScanMeal() {
  const { session } = useAuth();
  const { triggerInterstitial } = useAds();
  const navigate = useNavigate();

  // State: steps
  const [step, setStep] = useState<"capture" | "result">("capture");
  const [mealType, setMealType] = useState<string>("lunch");
  const [plateSize, setPlateSize] = useState<PlateSize>("standard");
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Allowance & referral state
  const [allowance, setAllowance] = useState<ScanAllowance | null>(null);
  const [showInviteModal, setShowInviteModal] = useState<boolean>(false);
  const [showRewardedAd, setShowRewardedAd] = useState<boolean>(false);

  // Camera state
  const [cameraActive, setCameraActive] = useState<boolean>(true);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Scan & Result state
  const [loading, setLoading] = useState<boolean>(false);
  const [analysisStatus, setAnalysisStatus] = useState<string>("Analyzing meal...");
  const [result, setResult] = useState<AccurateMealResult | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<HiddenFatModifier[]>([]);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [lastImageBase64, setLastImageBase64] = useState<string | null>(null);
  const [correctionHint, setCorrectionHint] = useState<string>("");
  const [reanalyzing, setReanalyzing] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldownState, setCooldownState] = useState<CooldownState | null>(null);
  const [pendingScan, setPendingScan] = useState<{ base64: string; previewUrl: string } | null>(null);
  const inFlightRef = useRef<boolean>(false);

  const userId = session?.user?.id || "guest";

  // Load scan allowance & server-side cooldown on mount (prevents refresh/multi-tab bypass)
  useEffect(() => {
    refreshAllowance();
    fetchServerCooldownState(userId).then((cd) => {
      if (cd && step === "capture") {
        setCooldownState(cd);
      }
    });
  }, [userId]);

  async function refreshAllowance() {
    try {
      const data = await getScanAllowance(userId);
      setAllowance(data);
    } catch (err) {
      console.warn("Could not load scan allowance:", err);
    }
  }

  // Camera initialization
  const startCamera = useCallback(async (mode: "environment" | "user" = facingMode) => {
    setCameraError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
        };
      }
      setCameraActive(true);
    } catch (err) {
      console.error("Camera access error:", err);
      setCameraError("Camera access denied or unavailable. You can upload a photo from your gallery below.");
      setCameraActive(false);
    }
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (step === "capture" && allowance && (allowance.isPro || allowance.totalAvailable > 0)) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [step, allowance, startCamera, stopCamera]);

  function handleToggleFacingMode() {
    const nextMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextMode);
    startCamera(nextMode);
  }

  // ── Core Scan Pipeline (deduplicated + preserves image on cooldown) ──
  async function processMealScan(base64: string, previewUrl: string) {
    if (inFlightRef.current) return; // prevent duplicate API calls from one action
    if (!allowance?.isPro && (allowance?.totalAvailable ?? 0) <= 0) {
      setShowInviteModal(true);
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    setError(null);
    setImagePreview(previewUrl);
    setLastImageBase64(base64);
    setCorrectionHint("");

    try {
      setAnalysisStatus("Analyzing meal with AI vision...");
      const scanResult = await analyzeMealAccurately(base64, plateSize);

      setPendingScan(null);
      setCooldownState(null);
      setResult(scanResult);
      setSelectedModifiers([]);
      setStep("result");

      // Consume 1 scan from allowance
      await consumeScan(userId);
      await refreshAllowance();
    } catch (err) {
      if (err instanceof ScanCooldownError) {
        // Preserve uploaded image so user never loses their scan during cooldown/rate-limit
        setPendingScan({ base64, previewUrl });
        setCooldownState({
          reason: err.reason,
          cooldownSeconds: err.cooldownSeconds,
          retryAt: err.retryAt,
          quotaExhausted: err.quotaExhausted,
          message: err.message,
        });
      } else {
        console.error("Meal scan error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Analysis failed. Please try again with clear lighting."
        );
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }

  // Snap photo from viewfinder
  async function handleSnap() {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 960;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(video, 0, 0);

    stopCamera();
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

    try {
      const base64 = await compressDataUrl(dataUrl);
      await processMealScan(base64, dataUrl);
    } catch (err) {
      console.warn("Snap error:", err);
      setError("Could not capture photo. Please try uploading.");
    }
  }

  // Handle gallery file upload
  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    stopCamera();
    const objectUrl = URL.createObjectURL(file);

    try {
      const base64 = await compressImage(file);
      await processMealScan(base64, objectUrl);
    } catch (err) {
      if (err instanceof ImageTooLargeError) {
        setError(err.message);
      } else {
        setError("Error processing photo file. Please try another image.");
      }
    }
  }

  // ── Result Portion Multipliers & Fat Modifiers ──────────
  function handleMultiplierChange(itemId: string, multiplier: number) {
    if (!result) return;
    const updatedItems = computeCalorieBreakdown(
      result.items.map((it) =>
        it.id === itemId ? adjustItemMultiplier(it, multiplier) : it
      )
    );
    const totals = recalculateMealTotals(updatedItems, result.prepStyle);

    // Reapply active modifiers to totals
    const modCalories = selectedModifiers.reduce((acc, m) => acc + m.calories, 0);
    const modFat = selectedModifiers.reduce((acc, m) => acc + m.fat_g, 0);

    setResult({
      ...result,
      items: updatedItems,
      totals: {
        ...totals,
        calories: roundCalories(totals.calories + modCalories),
        fat_g: roundMacro(totals.fat_g + modFat),
        calorieRange: {
          min: roundCalories(totals.calorieRange.min + modCalories),
          max: roundCalories(totals.calorieRange.max + modCalories),
        },
      },
    });
  }

  function handlePrepStyleChange(prepStyle: PreparationStyle) {
    if (!result) return;
    setResult(applyMealPrepStyle(result, prepStyle, selectedModifiers));
  }

  function handleSelectAlternative(itemId: string, altName: string) {
    if (!result) return;
    const updatedItems = computeCalorieBreakdown(
      result.items.map((it) =>
        it.id === itemId
          ? recalculateItemWithCatalog(it, { name: altName, confidence: "high" })
          : it
      )
    );
    const baseTotals = recalculateMealTotals(updatedItems, result.prepStyle);
    const modCalories = selectedModifiers.reduce((acc, m) => acc + m.calories, 0);
    const modFat = selectedModifiers.reduce((acc, m) => acc + m.fat_g, 0);
    setResult({
      ...result,
      items: updatedItems,
      totals: {
        ...baseTotals,
        calories: roundCalories(baseTotals.calories + modCalories),
        fat_g: roundMacro(baseTotals.fat_g + modFat),
        calorieRange: {
          min: roundCalories(baseTotals.calorieRange.min + modCalories),
          max: roundCalories(baseTotals.calorieRange.max + modCalories),
        },
      },
    });
  }

  function handleToggleFatModifier(modifier: HiddenFatModifier) {
    if (!result) return;

    const exists = selectedModifiers.some((m) => m.id === modifier.id);
    let updatedModifiers: HiddenFatModifier[];

    if (exists) {
      updatedModifiers = selectedModifiers.filter((m) => m.id !== modifier.id);
    } else {
      updatedModifiers = [...selectedModifiers, modifier];
    }
    setSelectedModifiers(updatedModifiers);

    const baseTotals = recalculateMealTotals(result.items, result.prepStyle);
    const modCalories = updatedModifiers.reduce((acc, m) => acc + m.calories, 0);
    const modFat = updatedModifiers.reduce((acc, m) => acc + m.fat_g, 0);

    setResult({
      ...result,
      totals: {
        ...baseTotals,
        calories: roundCalories(baseTotals.calories + modCalories),
        fat_g: roundMacro(baseTotals.fat_g + modFat),
        calorieRange: {
          min: roundCalories(baseTotals.calorieRange.min + modCalories),
          max: roundCalories(baseTotals.calorieRange.max + modCalories),
        },
      },
    });
  }

  function recomputeWithItems(updatedItems: AccurateMealItem[]) {
    if (!result) return;
    const withPct = computeCalorieBreakdown(updatedItems);
    const baseTotals = recalculateMealTotals(withPct, result.prepStyle);
    const modCalories = selectedModifiers.reduce((acc, m) => acc + m.calories, 0);
    const modFat = selectedModifiers.reduce((acc, m) => acc + m.fat_g, 0);
    setResult({
      ...result,
      items: withPct,
      totals: {
        ...baseTotals,
        calories: roundCalories(baseTotals.calories + modCalories),
        fat_g: roundMacro(baseTotals.fat_g + modFat),
        calorieRange: {
          min: roundCalories(baseTotals.calorieRange.min + modCalories),
          max: roundCalories(baseTotals.calorieRange.max + modCalories),
        },
      },
    });
  }

  function handleEditItemField(
    itemId: string,
    field: "name" | "currentGrams" | "calories" | "protein_g" | "carbs_g" | "fat_g",
    value: string
  ) {
    if (!result) return;
    const updatedItems = result.items.map((it) => {
      if (it.id !== itemId) return it;
      if (field === "name") return { ...it, name: value };
      const num = Math.max(0, Number(value) || 0);
      return {
        ...it,
        [field]: num,
        ...(field === "calories" ? { baseCalories: num } : {}),
        ...(field === "currentGrams" ? { baseGrams: num, weightSource: "measured" as const } : {}),
      };
    });
    recomputeWithItems(updatedItems);
  }

  function handleRemoveItem(itemId: string) {
    if (!result || result.items.length <= 1) return;
    recomputeWithItems(result.items.filter((it) => it.id !== itemId));
  }

  function handleAddManualItem() {
    if (!result) return;
    const newId = `manual_${Date.now()}`;
    const newItem: AccurateMealItem = {
      id: newId,
      name: "Custom Item",
      prepStyle: result.prepStyle,
      estimatedPortion: "100g (measured)",
      baseGrams: 100,
      currentGrams: 100,
      weightSource: "measured",
      baseCalories: 150,
      calories: 150,
      protein_g: 5,
      carbs_g: 20,
      fat_g: 5,
      fiber_g: 2,
      estimatedOilG: 0,
      caloriePct: 0,
      calorieRange: { min: 135, max: 165 },
      portionMultiplier: 1.0,
      confidence: "high",
      isCatalogVerified: false,
      sourceLabel: "Manual entry",
      alternatives: [],
    };
    recomputeWithItems([...result.items, newItem]);
    setEditingItemId(newId);
  }

  // ── Save Log to Supabase ─────────────────────────────────
  async function handleSaveMeal() {
    if (!result || !session) return;
    setLoading(true);

    try {
      const foodItemsToSave = result.items.map((it) => ({
        name: it.name,
        portion: `${it.currentGrams}g`,
        calories: it.calories,
        protein_g: it.protein_g,
        carbs_g: it.carbs_g,
        fat_g: it.fat_g,
      }));

      // Append selected fat modifiers as food entries
      selectedModifiers.forEach((m) => {
        foodItemsToSave.push({
          name: m.label,
          portion: "1 serving",
          calories: m.calories,
          protein_g: 0,
          carbs_g: 0,
          fat_g: m.fat_g,
        });
      });

      if (session.user.id.startsWith("demo-")) {
        const existingLogs = JSON.parse(localStorage.getItem("healthric_demo_meals") || "[]");
        existingLogs.unshift({
          id: `demo-meal-${Date.now()}`,
          client_id: session.user.id,
          food_items: foodItemsToSave,
          calories: result.totals.calories,
          protein_g: result.totals.protein_g,
          carbs_g: result.totals.carbs_g,
          fat_g: result.totals.fat_g,
          meal_type: mealType,
          logged_at: new Date().toISOString(),
        });
        localStorage.setItem("healthric_demo_meals", JSON.stringify(existingLogs));
      } else {
        const { error: insertError } = await supabase.from("meal_logs").insert({
          client_id: session.user.id,
          food_items: foodItemsToSave,
          calories: result.totals.calories,
          protein_g: result.totals.protein_g,
          carbs_g: result.totals.carbs_g,
          fat_g: result.totals.fat_g,
          meal_type: mealType,
        });
        if (insertError) throw insertError;
      }

      setSaveSuccess(true);
      // Show interstitial ad after saving (free users only)
      triggerInterstitial();
      setTimeout(() => {
        setSaveSuccess(false);
        navigate("/app");
      }, 1500);
    } catch (err) {
      console.error("Failed to save meal log:", err);
      setError("Failed to save meal. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReanalyzeWithHint() {
    if (!lastImageBase64 || !correctionHint.trim() || reanalyzing) return;
    setReanalyzing(true);
    setError(null);
    try {
      const updated = await analyzeMealAccurately(lastImageBase64, plateSize, correctionHint.trim());
      setResult(updated);
      setSelectedModifiers([]);
      setEditingItemId(null);
      setCorrectionHint("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Re-analysis failed. Please try again.");
    } finally {
      setReanalyzing(false);
    }
  }

  function handleReset() {
    setStep("capture");
    setImagePreview(null);
    setLastImageBase64(null);
    setCorrectionHint("");
    setResult(null);
    setSelectedModifiers([]);
    setError(null);
    startCamera();
  }

  const isOutOfScans = allowance && !allowance.isPro && allowance.totalAvailable <= 0;

  return (
    <div className="scanner-page">
      {/* ── Top Header Strip ───────────────────────────── */}
      <header className="scanner-header">
        <button className="scanner-back-btn" onClick={() => navigate("/app")} aria-label="Back">
          ← Dashboard
        </button>

        <div className="scanner-quota-badge">
          {allowance?.isPro ? (
            <span className="badge-pro">⚡ Unlimited Scans (Pro)</span>
          ) : (
            <span className={`badge-scans ${allowance?.totalAvailable === 0 ? "depleted" : ""}`}>
              ⚡ {allowance ? allowance.dailyRemaining : 5} of 5 Free Scans Left
              {allowance && allowance.bonusScans > 0 && ` (+${allowance.bonusScans} Bonus)`}
            </span>
          )}
        </div>

        <button className="btn-referral-perk" onClick={() => setShowInviteModal(true)}>
          🎁 Free Scans
        </button>
      </header>

      {/* ── Zero Scans Depleted Screen ─────────────────── */}
      {isOutOfScans && step === "capture" ? (
        <div className="limit-exhausted-container">
          <div className="limit-card">
            <div className="limit-icon">⚡</div>
            <h2>Daily Free Scans Reached</h2>
            <p className="limit-desc">
              You've used all 5 free AI camera scans for today. Scans reset at midnight.
            </p>

            <div className="limit-perk-box">
              <div className="perk-icon">🎬</div>
              <div className="perk-info">
                <strong>Watch a Short Ad — Get +1 Free Scan</strong>
                <span>Watch a 10s sponsored ad to unlock an instant bonus scan (up to 5/day).</span>
              </div>
              <Button variant="primary" onClick={() => setShowRewardedAd(true)}>
                Watch Ad (+1)
              </Button>
            </div>

            <div className="limit-perk-box" style={{ marginTop: 12 }}>
              <div className="perk-icon">🎁</div>
              <div className="perk-info">
                <strong>Invite a Friend — Get +3 Scans</strong>
                <span>Give a friend 5 free scans, earn +3 bonus scans when they join!</span>
              </div>
              <Button variant="secondary" onClick={() => setShowInviteModal(true)}>
                Invite Now
              </Button>
            </div>
          </div>
        </div>
      ) : step === "capture" ? (
        /* ── Camera Capture Mode ──────────────────────── */
        <div className="capture-view-wrapper">
          {/* Meal Type & Plate Scale Selectors */}
          <div className="scan-controls-bar">
            <div className="selector-group">
              <span className="selector-label">Meal:</span>
              <div className="pill-selector">
                {["breakfast", "lunch", "dinner", "snack"].map((m) => (
                  <button
                    key={m}
                    className={`pill-btn ${mealType === m ? "active" : ""}`}
                    onClick={() => setMealType(m)}
                  >
                    {m.charAt(0).toUpperCase() + m.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="selector-group">
              <span className="selector-label">Plate Reference:</span>
              <div className="pill-selector">
                {(["small", "standard", "large"] as PlateSize[]).map((sz) => (
                  <button
                    key={sz}
                    className={`pill-btn ${plateSize === sz ? "active" : ""}`}
                    onClick={() => setPlateSize(sz)}
                    title={PLATE_SCALE_FACTORS[sz].dimension}
                  >
                    {PLATE_SCALE_FACTORS[sz].label.split(" / ")[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Viewfinder Container */}
          <div className="camera-viewfinder-box">
            {cameraActive ? (
              <video ref={videoRef} playsInline autoPlay muted className="camera-video-stream" />
            ) : (
              <div className="camera-fallback-msg">
                <p>📷 {cameraError || "Camera is turned off"}</p>
                <Button variant="primary" onClick={() => startCamera()}>
                  Turn On Camera
                </Button>
              </div>
            )}

            {/* In-Frame Plate Reticle & Accuracy Guide */}
            {cameraActive && (
              <div className="viewfinder-reticle-overlay">
                <div className="reticle-oval">
                  <span className="reticle-hint">🍽️ Center plate inside oval</span>
                </div>
                <div className="viewfinder-lighting-hint">
                  💡 Aim at a 45° angle with good lighting for maximum accuracy
                </div>
              </div>
            )}

            <canvas ref={canvasRef} style={{ display: "none" }} />
          </div>

          {/* ── Native Mobile Camera Dock (Gallery | Shutter | Flip) ── */}
          <div className="camera-dock-bar">
            {/* Gallery Upload Button */}
            <label className="dock-action-btn dock-gallery-btn" title="Upload from Gallery">
              <div className="dock-icon-circle">📁</div>
              <span className="dock-btn-label">Gallery</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                style={{ display: "none" }}
                disabled={loading}
              />
            </label>

            {/* Shutter Button */}
            <div className="dock-shutter-slot">
              <button
                className="btn-shutter"
                onClick={handleSnap}
                disabled={loading || !cameraActive}
                aria-label="Capture Meal"
              >
                <div className="shutter-inner" />
              </button>
            </div>

            {/* Flip Camera Button */}
            <button
              className="dock-action-btn dock-flip-btn"
              onClick={handleToggleFacingMode}
              title="Flip Camera"
              aria-label="Flip Camera"
              disabled={!cameraActive || loading}
            >
              <div className="dock-icon-circle">🔄</div>
              <span className="dock-btn-label">Flip</span>
            </button>
          </div>

          {error && <div className="scanner-error-toast">{error}</div>}
        </div>
      ) : (
        /* ── Scan Result: High Accuracy Food & Calorie Breakdown ── */
        <div className="result-view-wrapper">
          {error && <div className="scanner-error-toast" style={{ marginBottom: 12 }}>{error}</div>}
          {result && (
            <div className="accurate-result-card">
              {/* Photo preview + Accuracy score badge */}
              <div className="result-hero-preview">
                {imagePreview && (
                  <img src={imagePreview} alt="Scanned Meal" className="result-photo" />
                )}
                <div className="accuracy-stamp-pill">
                  🎯 <strong>{result.confidenceScore}% Accuracy</strong>
                  <span>({PLATE_SCALE_FACTORS[plateSize].label})</span>
                </div>
              </div>

              {/* Total Calorie Banner */}
              <div className="total-calorie-banner">
                <div className="total-cal-main">
                  <span className="cal-number">{result.totals.calories}</span>
                  <span className="cal-unit">kcal</span>
                </div>
                <div style={{ fontSize: "0.78rem", color: "#9ca3af", marginTop: -4 }}>
                  Estimated range: <strong>{result.totals.calorieRange.min}–{result.totals.calorieRange.max} kcal</strong>
                </div>

                <div className="macros-triple-pill" style={{ flexWrap: "wrap" }}>
                  <div className="macro-chip protein">
                    <strong>{result.totals.protein_g}g</strong>
                    <span>Protein</span>
                  </div>
                  <div className="macro-chip carbs">
                    <strong>{result.totals.carbs_g}g</strong>
                    <span>Carbs</span>
                  </div>
                  <div className="macro-chip fat">
                    <strong>{result.totals.fat_g}g</strong>
                    <span>Fat</span>
                  </div>
                  <div className="macro-chip" style={{ borderColor: "rgba(132, 204, 22, 0.35)" }}>
                    <strong>{result.totals.fiber_g}g</strong>
                    <span>Fiber</span>
                  </div>
                </div>
              </div>

              {/* Preparation Style Switcher */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", padding: "8px 12px", borderRadius: 12, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <span style={{ fontSize: "0.78rem", color: "#9ca3af", fontWeight: 600 }}>Preparation:</span>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(Object.keys(PREP_STYLE_LABELS) as PreparationStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      className={`btn-mult ${result.prepStyle === style ? "active" : ""}`}
                      onClick={() => handlePrepStyleChange(style)}
                    >
                      {PREP_STYLE_LABELS[style]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detected Food Items Breakdown */}
              <div className="identified-foods-section">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <h3 style={{ margin: 0 }}>Identified Foods &amp; Portions</h3>
                  <button
                    type="button"
                    onClick={handleAddManualItem}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: "1px solid rgba(132, 204, 22, 0.4)",
                      background: "rgba(132, 204, 22, 0.14)",
                      color: "#bef264",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    + Add Item
                  </button>
                </div>
                <div className="foods-itemized-list">
                  {result.items.map((item) => {
                    const isEditing = editingItemId === item.id;
                    return (
                      <div key={item.id} className="food-row-item" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
                          <div className="food-info-col">
                            <div className="food-title-line" style={{ flexWrap: "wrap", gap: 6 }}>
                              <span className="food-name">{item.name}</span>
                              <span className="food-grams-badge">
                                {item.currentGrams}g {item.weightSource === "measured" ? "measured" : "est."}
                              </span>
                              <span style={{ fontSize: "0.7rem", color: "#bef264", fontWeight: 600 }}>
                                {item.caloriePct}% of meal
                              </span>
                            </div>
                            <div className="food-macros-line">
                              <strong>{item.calories} kcal</strong> ({item.calorieRange.min}–{item.calorieRange.max}) • P: {item.protein_g}g • C: {item.carbs_g}g • F: {item.fat_g}g • Fib: {item.fiber_g}g
                            </div>
                            <div style={{ fontSize: "0.7rem", color: "#9ca3af", marginTop: 2 }}>
                              {item.isCatalogVerified ? "✓ IFCT/USDA calibrated" : "AI macro estimate"}
                              {item.estimatedOilG > 0 ? ` • ~${item.estimatedOilG}g oil/ghee` : ""}
                              {item.confidence !== "high" ? ` • ${item.confidence} confidence` : ""}
                            </div>
                          </div>

                          <div className="portion-multipliers-row">
                            {[0.75, 1.0, 1.25, 1.5].map((mult) => (
                              <button
                                key={mult}
                                className={`btn-mult ${item.portionMultiplier === mult ? "active" : ""}`}
                                onClick={() => handleMultiplierChange(item.id, mult)}
                              >
                                {mult}×
                              </button>
                            ))}
                            <button
                              type="button"
                              className={`btn-mult ${isEditing ? "active" : ""}`}
                              onClick={() => setEditingItemId(isEditing ? null : item.id)}
                              title="Edit item manually"
                            >
                              {isEditing ? "Done" : "✏️"}
                            </button>
                            {result.items.length > 1 && (
                              <button
                                type="button"
                                className="btn-mult"
                                onClick={() => handleRemoveItem(item.id)}
                                title="Remove item"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </div>

                        {item.alternatives.length > 0 && !isEditing && (
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", paddingTop: 4 }}>
                            <span style={{ fontSize: "0.72rem", color: "#9ca3af" }}>
                              {item.confidence === "high" ? "Similar:" : "Did you mean:"}
                            </span>
                            {item.alternatives.map((alt) => (
                              <button
                                key={alt}
                                type="button"
                                onClick={() => handleSelectAlternative(item.id, alt)}
                                style={{
                                  padding: "3px 8px",
                                  borderRadius: 999,
                                  border: "1px solid rgba(132, 204, 22, 0.3)",
                                  background: "rgba(132, 204, 22, 0.08)",
                                  color: "#d9f99d",
                                  fontSize: "0.72rem",
                                  cursor: "pointer",
                                }}
                              >
                                {alt}
                              </button>
                            ))}
                          </div>
                        )}

                        {isEditing && (
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(95px, 1fr))", gap: 6, paddingTop: 6, borderTop: "1px dashed rgba(255,255,255,0.12)" }}>
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => handleEditItemField(item.id, "name", e.target.value)}
                              placeholder="Dish name"
                              style={{ gridColumn: "1 / -1", padding: "6px 8px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(0,0,0,0.25)", color: "#fff", fontSize: "0.82rem" }}
                            />
                            <label style={{ fontSize: "0.7rem", color: "#9ca3af" }}>
                              Grams
                              <input type="number" min="0" value={item.currentGrams} onChange={(e) => handleEditItemField(item.id, "currentGrams", e.target.value)} style={{ width: "100%", padding: "4px 6px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(0,0,0,0.25)", color: "#fff" }} />
                            </label>
                            <label style={{ fontSize: "0.7rem", color: "#9ca3af" }}>
                              Calories
                              <input type="number" min="0" value={item.calories} onChange={(e) => handleEditItemField(item.id, "calories", e.target.value)} style={{ width: "100%", padding: "4px 6px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(0,0,0,0.25)", color: "#fff" }} />
                            </label>
                            <label style={{ fontSize: "0.7rem", color: "#9ca3af" }}>
                              Protein (g)
                              <input type="number" min="0" step="0.5" value={item.protein_g} onChange={(e) => handleEditItemField(item.id, "protein_g", e.target.value)} style={{ width: "100%", padding: "4px 6px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(0,0,0,0.25)", color: "#fff" }} />
                            </label>
                            <label style={{ fontSize: "0.7rem", color: "#9ca3af" }}>
                              Carbs (g)
                              <input type="number" min="0" step="0.5" value={item.carbs_g} onChange={(e) => handleEditItemField(item.id, "carbs_g", e.target.value)} style={{ width: "100%", padding: "4px 6px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(0,0,0,0.25)", color: "#fff" }} />
                            </label>
                            <label style={{ fontSize: "0.7rem", color: "#9ca3af" }}>
                              Fat (g)
                              <input type="number" min="0" step="0.5" value={item.fat_g} onChange={(e) => handleEditItemField(item.id, "fat_g", e.target.value)} style={{ width: "100%", padding: "4px 6px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(0,0,0,0.25)", color: "#fff" }} />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Wrong Dish? Describe & Re-Analyze with AI */}
              <div
                style={{
                  background: "rgba(132, 204, 22, 0.08)",
                  border: "1px solid rgba(132, 204, 22, 0.28)",
                  borderRadius: 14,
                  padding: "12px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#bef264" }}>
                  🤖 Wrong dish detected? Tell AI what it actually is:
                </span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    type="text"
                    value={correctionHint}
                    onChange={(e) => setCorrectionHint(e.target.value)}
                    placeholder="e.g. 2 Moong Dal Chilla with curd, not dosa"
                    style={{
                      flex: 1,
                      minWidth: 180,
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid rgba(255,255,255,0.16)",
                      background: "rgba(0,0,0,0.28)",
                      color: "#fff",
                      fontSize: "0.84rem",
                    }}
                  />
                  <Button
                    variant="secondary"
                    onClick={handleReanalyzeWithHint}
                    loading={reanalyzing}
                    disabled={!correctionHint.trim() || reanalyzing}
                  >
                    🔄 Re-Analyze
                  </Button>
                </div>
              </div>

              {/* Hidden Fats & Cooking Oil Quick-Chips */}
              <div className="hidden-fats-section">
                <span className="hidden-fats-label">
                  🔍 Invisible Calories (Add cooking fats/sugar for maximum accuracy):
                </span>
                <div className="hidden-fats-chips">
                  {HIDDEN_FAT_MODIFIERS.map((mod) => {
                    const isSelected = selectedModifiers.some((m) => m.id === mod.id);
                    return (
                      <button
                        key={mod.id}
                        className={`fat-chip-btn ${isSelected ? "selected" : ""}`}
                        onClick={() => handleToggleFatModifier(mod)}
                      >
                        <span>{mod.icon}</span>
                        <span>{mod.label}</span>
                        <small>(+{mod.calories} kcal)</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Confidence explanation */}
              <div className="confidence-explanation-box">
                <p>💡 {result.confidenceNote}</p>
              </div>

              {/* Primary Actions */}
              <div className="result-action-bar">
                <Button
                  variant="primary"
                  onClick={handleSaveMeal}
                  disabled={loading}
                  className="btn-save-meal"
                >
                  {loading ? "Saving..." : saveSuccess ? "✓ Logged!" : "✓ Log Meal to Dashboard"}
                </Button>
                <Button variant="secondary" onClick={handleReset} disabled={loading}>
                  Retake Photo
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Loading Overlay ────────────────────────────── */}
      {loading && (
        <div className="scanner-loading-overlay">
          <div className="scanner-loading-spinner" />
          <p className="scanner-loading-text">{analysisStatus}</p>
          <span className="scanner-loading-subtext">Clinical volumetric density engine</span>
        </div>
      )}

      {/* ── Invite Friends & Earn Rewards Modal ───────── */}
      <InviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        onRewardUpdated={() => refreshAllowance()}
      />

      {/* ── Watch Ad for Free Scan Modal ──────────────── */}
      <RewardedAdModal
        open={showRewardedAd}
        onClose={() => setShowRewardedAd(false)}
        onRewardClaimed={async () => {
          const res = await claimRewardedAdScan(userId);
          if (!res.success) {
            setError(res.message);
            return;
          }
          setError(null);
          await refreshAllowance();
        }}
      />
      {/* ── Smart Scan Cooldown & Modular Ad Screen (never blocks completed results) ── */}
      <ScanCooldownOverlay
        state={step === "capture" ? cooldownState : null}
        hasPreservedPhoto={Boolean(pendingScan)}
        onClose={() => setCooldownState(null)}
        onReadyToScan={() => {
          const saved = pendingScan;
          setCooldownState(null);
          if (saved) {
            processMealScan(saved.base64, saved.previewUrl);
          }
        }}
      />
    </div>
  );
}
