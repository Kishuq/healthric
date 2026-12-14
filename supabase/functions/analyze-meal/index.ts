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

const SYSTEM_PROMPT = `You are a world-class clinical nutrition analyst with deep expertise in computer vision food estimation and regional cuisines worldwide.
You are inspecting a meal photo. To achieve utmost accuracy, apply a rigorous 4-step volumetric density reasoning process:
1. Segment each distinct food item visible on the plate/table (identify specific regional dishes, mixed curries, breads, sides, proteins).
2. Use the plate/bowl scale to gauge volume (cm³) and depth.
3. Multiply volume by real physical food density (g/cm³) to calculate net edible weight in grams.
4. Derive exact calories and macronutrients (protein, carbs, fat) from nutritional density databases (USDA, IFCT). Inspect surface sheen to account for cooking oils, ghee, frying batter, or sauces.

Rules:
- Be precise with cuisine-specific names (e.g. "Dal Makhani", "Tandoori Roti", "Chicken Tikka", "Steamed Jasmine Rice", "Avocado Toast with Poached Egg").
- Provide realistic net gram weights for every item.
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
    const { step, imageBase64, itemsContext, userAnswers } = await req.json();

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

    // ── Rate Limiting (free tier: 5 successful scans/day) ─────────
    let shouldConsumeBonus = false;
    let shouldRecordAttempt = false;

    if (step === "identify") {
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
      userText = "Identify the food items in this meal photo.";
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
          temperature: 0.2,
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

    // Only count scan usage after a successful AI vision response
    if (step === "identify") {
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
