import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../contexts/AuthContext";
import { getAllFoods } from "../lib/nutritionDb";
import Button from "../components/Button";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const QUICK_PROMPTS = [
  "What should I eat with my remaining calories?",
  "Give me high-protein Indian dinner ideas",
  "Suggest healthier swaps for my recent meals",
  "Quick 250-300 kcal Indian snack ideas",
];

export default function Assistant() {
  const { session } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm your Healthric AI Nutrition Coach. Ask me for meal ideas based on your remaining calories, protein-rich Indian options, or healthier swaps.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [remainingCal, setRemainingCal] = useState<number | null>(null);
  const [remainingProtein, setRemainingProtein] = useState<number | null>(null);

  useEffect(() => {
    if (!session) return;
    const todayPrefix = new Date().toISOString().split("T")[0];
    Promise.all([
      supabase.from("daily_targets").select("calories, protein_g").eq("user_id", session.user.id).maybeSingle(),
      supabase
        .from("meal_logs")
        .select("calories, protein_g")
        .eq("client_id", session.user.id)
        .gte("logged_at", `${todayPrefix}T00:00:00.000Z`),
    ]).then(([tRes, mRes]) => {
      const targetCal = tRes.data?.calories ?? 2000;
      const targetP = tRes.data?.protein_g ?? 75;
      const usedCal = (mRes.data ?? []).reduce((s, m) => s + (Number(m.calories) || 0), 0);
      const usedP = (mRes.data ?? []).reduce((s, m) => s + (Number(m.protein_g) || 0), 0);
      setRemainingCal(Math.max(0, Math.round(targetCal - usedCal)));
      setRemainingProtein(Math.max(0, Math.round(targetP - usedP)));
    });
  }, [session]);

  function buildLocalFallbackReply(prompt: string): string {
    const budget = remainingCal ?? 500;
    const foods = getAllFoods()
      .filter((f) => f.calories <= Math.max(250, budget))
      .sort((a, b) => b.protein_g - a.protein_g)
      .slice(0, 4);

    const list = foods
      .map((f) => `• ${f.name} (${f.serving}) — ${f.calories} kcal, ${f.protein_g}g protein`)
      .join("\n");

    return `Based on your remaining ~${budget} kcal${remainingProtein !== null ? ` and ${remainingProtein}g protein gap` : ""}, here are smart picks for "${prompt}":\n\n${list}\n\nTip: Pair dal/paneer/curd with roti or sprouts for better satiety and protein balance.`;
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      if (localStorage.getItem("healthric_demo_session")) {
        setMessages([...nextMessages, { role: "assistant", content: buildLocalFallbackReply(trimmed) }]);
        return;
      }

      const { data, error } = await supabase.functions.invoke("nutrition-assistant", {
        body: {
          message: trimmed,
          history: messages.slice(-6),
        },
      });

      if (error || !data?.reply) {
        setMessages([...nextMessages, { role: "assistant", content: buildLocalFallbackReply(trimmed) }]);
      } else {
        setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
      }
    } catch {
      setMessages([...nextMessages, { role: "assistant", content: buildLocalFallbackReply(trimmed) }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: "1.6rem" }}>🤖 AI Nutrition Assistant</h1>
          <p style={{ margin: 0, color: "var(--steel)", fontSize: "0.9rem" }}>
            Context-aware guidance using your goals and logged meals.
          </p>
        </div>
        {remainingCal !== null && (
          <div style={{ padding: "8px 12px", borderRadius: 12, background: "var(--gold-bg)", fontSize: "0.82rem", fontWeight: 700, color: "var(--ink)" }}>
            Remaining: {remainingCal} kcal • {remainingProtein}g protein
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            disabled={loading}
            style={{
              padding: "7px 12px",
              borderRadius: 999,
              border: "1px solid var(--surface-border)",
              background: "var(--surface-1)",
              color: "var(--ink)",
              fontSize: "0.8rem",
              cursor: "pointer",
            }}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div
        style={{
          background: "var(--surface-1)",
          border: "1px solid var(--surface-border)",
          borderRadius: 16,
          padding: 16,
          minHeight: 340,
          maxHeight: "55dvh",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {messages.map((m, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: m.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "85%",
              padding: "10px 14px",
              borderRadius: 14,
              background: m.role === "user" ? "#1B4332" : "var(--surface-2)",
              color: m.role === "user" ? "#ECFCCB" : "var(--ink)",
              fontSize: "0.9rem",
              lineHeight: 1.55,
              whiteSpace: "pre-wrap",
            }}
          >
            {m.content}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: "flex-start", padding: "10px 14px", borderRadius: 14, background: "var(--surface-2)", color: "var(--steel)", fontSize: "0.85rem" }}>
            Thinking...
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        style={{ display: "flex", gap: 8 }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about high-protein Indian meals, swaps, or remaining calories..."
          style={{
            flex: 1,
            padding: "12px 14px",
            borderRadius: 12,
            border: "1px solid var(--surface-border)",
            background: "var(--surface-1)",
            color: "var(--ink)",
            fontSize: "0.92rem",
          }}
        />
        <Button type="submit" loading={loading} disabled={!input.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}
