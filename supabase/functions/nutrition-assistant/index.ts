// Supabase Edge Function: /functions/nutrition-assistant/index.ts
// Context-aware AI Nutrition Coach using the user's targets and recent meal logs.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const ALLOWED_ORIGIN = Deno.env.get("ALLOWED_ORIGIN") || "*";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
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

    const { message, history = [] } = await req.json();
    if (!message || typeof message !== "string") {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    // Fetch user's targets & recent 7 days of meal logs for context
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const todayPrefix = new Date().toISOString().split("T")[0];

    const [targetsRes, mealsRes] = await Promise.all([
      supabase
        .from("daily_targets")
        .select("calories, protein_g, carbs_g, fat_g, goal_preset")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("meal_logs")
        .select("food_items, calories, protein_g, carbs_g, fat_g, meal_type, logged_at")
        .eq("client_id", user.id)
        .gte("logged_at", sevenDaysAgo.toISOString())
        .order("logged_at", { ascending: false })
        .limit(25),
    ]);

    const targets = targetsRes.data ?? {
      calories: 2000,
      protein_g: 75,
      carbs_g: 240,
      fat_g: 65,
      goal_preset: "maintain",
    };

    const meals = mealsRes.data ?? [];
    const todayMeals = meals.filter((m) => String(m.logged_at).startsWith(todayPrefix));
    const consumedToday = todayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + (Number(m.calories) || 0),
        protein: acc.protein + (Number(m.protein_g) || 0),
        carbs: acc.carbs + (Number(m.carbs_g) || 0),
        fat: acc.fat + (Number(m.fat_g) || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    const recentDishes = meals
      .slice(0, 10)
      .flatMap((m) => (Array.isArray(m.food_items) ? m.food_items.map((f: any) => f.name) : []))
      .filter(Boolean)
      .slice(0, 15);

    const systemPrompt = `You are Healthric AI, a practical, friendly clinical nutrition assistant specializing in Indian and global cuisines.
User Context:
- Goal: ${targets.goal_preset || "maintain"}
- Daily Targets: ${targets.calories} kcal | Protein: ${targets.protein_g}g | Carbs: ${targets.carbs_g}g | Fat: ${targets.fat_g}g
- Consumed Today: ${Math.round(consumedToday.calories)} kcal | Protein: ${Math.round(consumedToday.protein)}g | Carbs: ${Math.round(consumedToday.carbs)}g | Fat: ${Math.round(consumedToday.fat)}g
- Remaining Today: ${Math.max(0, targets.calories - Math.round(consumedToday.calories))} kcal | Protein left: ${Math.max(0, targets.protein_g - Math.round(consumedToday.protein))}g
- Recent Foods Logged: ${recentDishes.length > 0 ? recentDishes.join(", ") : "None yet"}

Guidelines:
- Give specific, actionable food & Indian meal suggestions tailored to their remaining calories and protein gap.
- Suggest healthier swaps when asked about recent meals.
- Keep responses concise, structured with bullet points, and realistic for everyday home/restaurant eating.
- Do not give medical diagnoses.`;

    const groqKey = Deno.env.get("GROQ_API_KEY");
    const openRouterKey = Deno.env.get("OPENROUTER_API_KEY");

    let endpoint = "";
    let apiKey = "";
    let model = "";

    if (groqKey) {
      endpoint = "https://api.groq.com/openai/v1/chat/completions";
      apiKey = groqKey;
      model = Deno.env.get("ASSISTANT_MODEL") || "llama-3.3-70b-versatile";
    } else if (openRouterKey) {
      endpoint = "https://openrouter.ai/api/v1/chat/completions";
      apiKey = openRouterKey;
      model = Deno.env.get("ASSISTANT_MODEL") || "meta-llama/llama-3.3-70b-instruct:free";
    } else {
      return new Response(
        JSON.stringify({ error: "No AI key configured (GROQ_API_KEY or OPENROUTER_API_KEY)." }),
        { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const sanitizedHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .filter((h: any) => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string")
      : [];

    const aiRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 600,
        temperature: 0.4,
        messages: [
          { role: "system", content: systemPrompt },
          ...sanitizedHistory,
          { role: "user", content: message },
        ],
      }),
    });

    const data = await aiRes.json();
    if (!aiRes.ok) {
      return new Response(
        JSON.stringify({ error: data.error?.message || "Assistant request failed" }),
        { status: aiRes.status, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const reply = data.choices?.[0]?.message?.content || "I couldn't generate a suggestion right now.";
    return new Response(JSON.stringify({ reply }), {
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Assistant error" }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }
});
