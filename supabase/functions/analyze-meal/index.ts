// Supabase Edge Function: /functions/analyze-meal/index.ts
// Keeps the Anthropic API key server-side. Frontend calls this function,
// never the Claude API directly.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") || "*";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Verified IFCT / USDA per-100g nutrition densities to stabilize LLM calorie variance
const REFERENCE_PER_100G: Array<{ match: RegExp; cal: number; p: number; c: number; f: number }> = [
  { match: /\b(brown rice)\b/i, cal: 111, p: 2.6, c: 23, f: 0.9 },
  { match: /\b(steamed rice|white rice|basmati rice|jasmine rice|plain rice)\b/i, cal: 130, p: 2.7, c: 28, f: 0.3 },
  { match: /\b(roti|chapati|phulka)\b/i, cal: 297, p: 9.0, c: 51, f: 5.5 },
  { match: /\b(aloo paratha|stuffed paratha)\b/i, cal: 240, p: 5.0, c: 35, f: 8.5 },
  { match: /\b(paratha)\b/i, cal: 310, p: 6.5, c: 42, f: 12.0 },
  { match: /\b(naan)\b/i, cal: 290, p: 9.5, c: 50, f: 5.5 },
  { match: /\b(dal makhani)\b/i, cal: 145, p: 5.5, c: 13, f: 7.5 },
  { match: /\b(dal|daal|lentil)\b/i, cal: 95, p: 6.0, c: 13.5, f: 2.0 },
  { match: /\b(rajma|kidney bean)\b/i, cal: 115, p: 7.0, c: 16, f: 2.5 },
  { match: /\b(chole|chana masala|chickpea curry)\b/i, cal: 125, p: 6.2, c: 18, f: 3.2 },
  { match: /\b(paneer butter masala|shahi paneer|paneer tikka masala)\b/i, cal: 180, p: 7.0, c: 7.0, f: 14.0 },
  { match: /\b(palak paneer|saag paneer)\b/i, cal: 145, p: 7.2, c: 5.2, f: 10.5 },
  { match: /\b(butter chicken|murgh makhani)\b/i, cal: 175, p: 11.0, c: 5.0, f: 12.0 },
  { match: /\b(chicken curry)\b/i, cal: 140, p: 12.0, c: 4.0, f: 8.0 },
  { match: /\b(chicken biryani)\b/i, cal: 155, p: 8.0, c: 18.0, f: 5.5 },
  { match: /\b(veg biryani|biryani)\b/i, cal: 130, p: 3.5, c: 20.0, f: 4.0 },
  { match: /\b(masala dosa)\b/i, cal: 175, p: 4.0, c: 27.0, f: 6.0 },
  { match: /\b(dosa)\b/i, cal: 168, p: 4.0, c: 28.0, f: 4.5 },
  { match: /\b(idli)\b/i, cal: 120, p: 3.5, c: 24.0, f: 0.5 },
  { match: /\b(poha)\b/i, cal: 130, p: 2.8, c: 22.0, f: 3.5 },
  { match: /\b(upma)\b/i, cal: 115, p: 2.8, c: 18.0, f: 3.5 },
  { match: /\b(khichdi)\b/i, cal: 120, p: 4.5, c: 19.5, f: 2.5 },
  { match: /\b(curd|yogurt|dahi|raita)\b/i, cal: 60, p: 4.0, c: 4.5, f: 2.8 },
  { match: /\b(boiled egg|egg)\b/i, cal: 155, p: 13.0, c: 1.1, f: 11.0 },
  { match: /\b(grilled chicken|chicken breast|tandoori chicken)\b/i, cal: 165, p: 26.0, c: 1.5, f: 5.5 },
  { match: /\b(bhel puri|bhel)\b/i, cal: 167, p: 3.3, c: 28.0, f: 4.7 },
  { match: /\b(pani puri|golgappa|puchka)\b/i, cal: 131, p: 2.5, c: 22.5, f: 3.1 },
  { match: /\b(moong dal chilla|moong chilla)\b/i, cal: 150, p: 10.0, c: 18.0, f: 4.3 },
  { match: /\b(besan chilla|besan cheela)\b/i, cal: 164, p: 8.6, c: 18.5, f: 5.7 },
  { match: /\b(dhokla|khaman)\b/i, cal: 147, p: 5.3, c: 24.0, f: 3.3 },
  { match: /\b(methi thepla|thepla)\b/i, cal: 267, p: 6.7, c: 37.8, f: 8.9 },
  { match: /\b(sambar|sambhar)\b/i, cal: 65, p: 3.0, c: 10.0, f: 1.5 },
  { match: /\b(medu vada|vada)\b/i, cal: 264, p: 7.3, c: 29.0, f: 12.7 },
  { match: /\b(uttapam)\b/i, cal: 156, p: 4.4, c: 26.3, f: 3.8 },
  { match: /\b(bhindi|okra)\b/i, cal: 94, p: 1.9, c: 8.9, f: 5.6 },
  { match: /\b(matar paneer)\b/i, cal: 155, p: 7.5, c: 9.0, f: 10.0 },
  { match: /\b(paneer tikka)\b/i, cal: 200, p: 13.1, c: 5.0, f: 13.8 },
  { match: /\b(makhana|fox nut)\b/i, cal: 367, p: 10.0, c: 73.0, f: 3.3 },
  { match: /\b(roasted chana)\b/i, cal: 363, p: 20.0, c: 60.0, f: 5.0 },
];

function calibrateMealResult(raw: any) {
  if (!raw || !Array.isArray(raw.items)) return raw;

  const calibratedItems = raw.items.map((item: any) => {
    const rawGrams = Math.max(10, Number(item.estimated_grams) || 120);
    // Snap to nearest 5g to eliminate minor jitter across scans
    const grams = Math.max(10, Math.round(rawGrams / 5) * 5);
    const name = String(item.name || "Detected Food");
    const ref = REFERENCE_PER_100G.find((r) => r.match.test(name));

    let protein_g = Math.round((Number(item.protein_g) || 0) * 10) / 10;
    let carbs_g = Math.round((Number(item.carbs_g) || 0) * 10) / 10;
    let fat_g = Math.round((Number(item.fat_g) || 0) * 10) / 10;
    let calories = Math.round(Number(item.calories) || 0);

    if (ref) {
      const factor = grams / 100;
      calories = Math.round(ref.cal * factor);
      protein_g = Math.round(ref.p * factor * 10) / 10;
      carbs_g = Math.round(ref.c * factor * 10) / 10;
      fat_g = Math.round(ref.f * factor * 10) / 10;
    } else {
      // Enforce Atwater energy consistency if LLM calories drift >12% from its macros
      const atwater = Math.round(protein_g * 4 + carbs_g * 4 + fat_g * 9);
      if (atwater > 0 && Math.abs(calories - atwater) / atwater > 0.12) {
        calories = atwater;
      }
    }

    return {
      ...item,
      estimated_grams: grams,
      calories,
      protein_g,
      carbs_g,
      fat_g,
    };
  });

  const totals = calibratedItems.reduce(
    (acc: any, it: any) => ({
      calories: Math.round(acc.calories + it.calories),
      protein_g: Math.round((acc.protein_g + it.protein_g) * 10) / 10,
      carbs_g: Math.round((acc.carbs_g + it.carbs_g) * 10) / 10,
      fat_g: Math.round((acc.fat_g + it.fat_g) * 10) / 10,
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  );

  return {
    ...raw,
    items: calibratedItems,
    totals,
  };
}

const SYSTEM_PROMPT = `You are a world-class clinical nutrition analyst with deep expertise in computer vision food estimation and regional cuisines worldwide.
You are inspecting a meal photo. To achieve utmost accuracy, apply a rigorous 4-step volumetric density reasoning process:
1. Segment each distinct food item visible on the plate/table (identify specific regional dishes, mixed curries, breads, sides, proteins).
2. Use the plate/bowl scale to gauge volume (cm³) and depth.
3. Multiply volume by real physical food density (g/cm³) to calculate net edible weight in grams.
4. Derive exact calories and macronutrients (protein, carbs, fat) from nutritional density databases (USDA, IFCT). Inspect surface sheen to account for cooking oils, ghee, frying batter, or sauces.

Rules:
- Be precise with cuisine-specific names (e.g. "Dal Makhani", "Tandoori Roti", "Chicken Tikka", "Steamed Jasmine Rice", "Avocado Toast with Poached Egg").
- Anchor portions to standard household sizes (1 roti/chapati = 35-40g, 1 medium katori/bowl curry or dal = 160-180g, 1 cup cooked rice = 160-180g, 1 boiled egg = 50g).
- Round net gram weights to the nearest 5g and ensure calories match (protein*4 + carbs*4 + fat*9).
- Output ONLY valid JSON. No preamble, no markdown fences.

Output schema:
{
  "items": [
    {
      "name": string,
      "estimated_portion": string,        // e.g. "1 medium bowl (~180g)"
      "estimated_grams": number,          // net grams e.g. 180
      "calories": number,                 // exact calories for this portion
      "protein_g": number,
      "carbs_g": number,
      "fat_g": number,
      "portion_confidence": "high" | "medium" | "low",
      "identification_confidence": "high" | "medium" | "low"
    }
  ],
  "totals": {
    "calories": number,
    "protein_g": number,
    "carbs_g": number,
    "fat_g": number
  },
  "confidence_score": number,             // integer 0-100 (e.g. 92)
  "confidence_note": string,              // 1 concise sentence explaining detection confidence & cooking prep
  "clarifying_questions": [
    { "id": string, "question": string }  // optional 1-2 key questions if cooking fat or invisible fillings are ambiguous
  ]
}`;

const FINALIZE_SYSTEM_PROMPT = `You are a precision nutrition analyst. The user has provided answers to clarifying questions regarding cooking fats, hidden ingredients, or portion adjustments for previously identified foods.
Recalculate the net grams, calories, and macros with clinical accuracy.

Output ONLY valid JSON, no preamble, no markdown fences:
{
  "items": [
    {
      "name": string,
      "estimated_portion": string,
      "estimated_grams": number,
      "calories": number,
      "protein_g": number,
      "carbs_g": number,
      "fat_g": number
    }
  ],
  "totals": { "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number },
  "confidence_score": number,
  "confidence_note": string
}`;

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const { step, imageBase64, itemsContext, userAnswers, userHint } = await req.json();

    // ── JWT Verification ──────────────────────────────────────
    // Verify the caller's Supabase JWT before spending API budget.
    // This uses the service role client to validate the token.
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: "Server configuration error" }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid or expired token" }), {
        status: 401,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    // ── Rate Limiting (free tier: 5 successful scans/day; free refinement when userHint is provided) ──
    let shouldConsumeBonus = false;
    let shouldRecordAttempt = false;
    const isCorrectionRefinement = typeof userHint === "string" && userHint.trim().length > 0;

    if (step === "identify" && !isCorrectionRefinement) {
      const FREE_DAILY_LIMIT = 5;

      // Check user's subscription plan
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("plan, status")
        .eq("user_id", user.id)
        .single();

      const isAdFree = sub?.plan === "ad_free" && sub?.status === "active";

      if (!isAdFree) {
        // Count today's AI scan attempts (falls back to meal_logs if scan_attempts table is not yet migrated)
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const startIso = startOfDay.toISOString();

        const attemptsRes = await supabase
          .from("scan_attempts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .gte("created_at", startIso);

        let usedToday = attemptsRes.count ?? 0;
        if (attemptsRes.error) {
          const { count } = await supabase
            .from("meal_logs")
            .select("id", { count: "exact", head: true })
            .eq("client_id", user.id)
            .gte("logged_at", startIso);
          usedToday = count ?? 0;
        }

        if (usedToday >= FREE_DAILY_LIMIT) {
          // Check if user has bonus scans (from rewarded ads or referrals)
          const { data: prof } = await supabase
            .from("profiles")
            .select("bonus_scans")
            .eq("id", user.id)
            .single();

          const bonusScans = prof?.bonus_scans ?? 0;
          if (bonusScans > 0) {
            shouldConsumeBonus = true;
          } else {
            return new Response(
              JSON.stringify({
                error: `Daily scan limit reached (${FREE_DAILY_LIMIT}/day). Watch an ad or invite a friend for free bonus scans.`,
                limit_reached: true,
              }),
              {
                status: 429,
                headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
              }
            );
          }
        } else {
          shouldRecordAttempt = true;
        }
      }
    }

    // ── Open-Source Vision Provider Selection (Groq / OpenRouter / Custom / Anthropic fallback) ──
    const groqKey = Deno.env.get("GROQ_API_KEY");
    const openRouterKey = Deno.env.get("OPENROUTER_API_KEY");
    const visionKey = Deno.env.get("VISION_API_KEY");
    const visionUrl = Deno.env.get("VISION_API_URL");
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");

    let provider: "openai_compat" | "anthropic" = "openai_compat";
    let endpointUrl = "";
    let bearerKey = "";
    let modelName = "";

    if (groqKey) {
      endpointUrl = "https://api.groq.com/openai/v1/chat/completions";
      bearerKey = groqKey;
      modelName = Deno.env.get("VISION_MODEL") || "qwen/qwen3.8-27b";
    } else if (openRouterKey) {
      endpointUrl = "https://openrouter.ai/api/v1/chat/completions";
      bearerKey = openRouterKey;
      modelName = Deno.env.get("VISION_MODEL") || "qwen/qwen2.5-vl-72b-instruct:free";
    } else if (visionKey && visionUrl) {
      endpointUrl = visionUrl;
      bearerKey = visionKey;
      modelName = Deno.env.get("VISION_MODEL") || "meta-llama/llama-4-scout-17b-16e-instruct";
    } else if (anthropicKey) {
      provider = "anthropic";
      bearerKey = anthropicKey;
      modelName = Deno.env.get("ANTHROPIC_MODEL") || "claude-haiku-4-5-20251001";
    } else {
      return new Response(
        JSON.stringify({
          error: "No AI Vision API key configured. Set GROQ_API_KEY or OPENROUTER_API_KEY in Supabase secrets.",
        }),
        {
          status: 500,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        }
      );
    }

    let systemPrompt = "";
    let userText = "";
    let mediaType = "image/jpeg";
    let cleanImageData = "";

    if (step === "identify") {
      if (!imageBase64 || typeof imageBase64 !== "string") {
        return new Response(JSON.stringify({ error: "Missing image data for meal scan" }), {
          status: 400,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        });
      }

      const dataUrlMatch = imageBase64.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/i);
      mediaType = dataUrlMatch ? dataUrlMatch[1].toLowerCase() : "image/jpeg";
      cleanImageData = dataUrlMatch ? dataUrlMatch[2] : imageBase64;
      systemPrompt = SYSTEM_PROMPT;
      const trimmedHint = typeof userHint === "string" ? userHint.trim() : "";
      userText = trimmedHint
        ? `The user clarified what this meal actually is: "${trimmedHint}". Re-analyze the photo using this exact description, estimate realistic gram weights from the plate, and return accurate calories & macros.`
        : "Identify the food items in this meal photo.";
    } else if (step === "finalize") {
      systemPrompt = FINALIZE_SYSTEM_PROMPT;
      userText = `Identified items: ${JSON.stringify(itemsContext)}\nUser answers to clarifying questions: ${JSON.stringify(userAnswers)}`;
    } else {
      return new Response(JSON.stringify({ error: "Invalid step" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    let response: Response;

    if (provider === "openai_compat") {
      const userContent =
        step === "identify"
          ? [
              { type: "image_url", image_url: { url: `data:${mediaType};base64,${cleanImageData}` } },
              { type: "text", text: userText },
            ]
          : userText;

      response = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${bearerKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          max_tokens: 1000,
          temperature: 0,
          seed: 42,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent },
          ],
        }),
      });
    } else {
      const messages =
        step === "identify"
          ? [
              {
                role: "user",
                content: [
                  { type: "image", source: { type: "base64", media_type: mediaType, data: cleanImageData } },
                  { type: "text", text: userText },
                ],
              },
            ]
          : [{ role: "user", content: userText }];

      response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": bearerKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: modelName,
          max_tokens: 1000,
          system: systemPrompt,
          messages,
        }),
      });
    }

    const data = await response.json();

    if (!response.ok) {
      console.error("Vision API error:", data);
      if (response.status === 429) {
        const retryAfter = response.headers.get("retry-after") || "10";
        return new Response(
          JSON.stringify({
            error: "AI vision is handling high traffic right now. Please retry in a few seconds.",
            retry_after_seconds: Number(retryAfter) || 10,
          }),
          {
            status: 429,
            headers: {
              ...CORS_HEADERS,
              "Content-Type": "application/json",
              "Retry-After": retryAfter,
            },
          }
        );
      }
      return new Response(
        JSON.stringify({
          error: data.error?.message || `Vision API error (${response.status})`,
        }),
        {
          status: response.status >= 400 && response.status < 600 ? response.status : 500,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        }
      );
    }

    const rawText =
      provider === "openai_compat"
        ? data.choices?.[0]?.message?.content ?? "{}"
        : data.content?.[0]?.text ?? "{}";

    // Defensive parsing — strip accidental markdown fences or surrounding text
    const cleaned = rawText.replace(/```json|```/g, "").trim();
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("Invalid JSON response from nutrition model");
      parsed = JSON.parse(match[0]);
    }

    // Calibrate items against verified IFCT/USDA per-100g densities & Atwater energy
    parsed = calibrateMealResult(parsed);

    // Only count scan usage after a successful AI vision response (never for userHint corrections)
    if (step === "identify" && !isCorrectionRefinement) {
      if (shouldConsumeBonus) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("bonus_scans")
          .eq("id", user.id)
          .single();
        if ((prof?.bonus_scans ?? 0) > 0) {
          await supabase
            .from("profiles")
            .update({ bonus_scans: (prof?.bonus_scans ?? 1) - 1 })
            .eq("id", user.id);
        }
      } else if (shouldRecordAttempt) {
        await supabase.from("scan_attempts").insert({ user_id: user.id });
      }
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("analyze-meal error:", err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Analysis failed" }), {
      status: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }
});
