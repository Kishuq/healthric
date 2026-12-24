import { useMemo, useState } from "react";
import { getAllFoods, searchFoods, FoodEntry } from "../lib/nutritionDb";

export default function CompareFoods() {
  const allFoods = useMemo(() => getAllFoods(), []);
  const [left, setLeft] = useState<FoodEntry>(allFoods[0]);
  const [right, setRight] = useState<FoodEntry>(allFoods[5] || allFoods[1]);
  const [queryLeft, setQueryLeft] = useState("");
  const [queryRight, setQueryRight] = useState("");

  const leftOptions = useMemo(() => (queryLeft ? searchFoods(queryLeft).slice(0, 6) : []), [queryLeft]);
  const rightOptions = useMemo(() => (queryRight ? searchFoods(queryRight).slice(0, 6) : []), [queryRight]);

  const leftProteinScore = left.calories > 0 ? Math.round((left.protein_g / left.calories) * 1000) / 10 : 0;
  const rightProteinScore = right.calories > 0 ? Math.round((right.protein_g / right.calories) * 1000) / 10 : 0;

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
      <div>
        <h1 style={{ margin: "0 0 4px", fontSize: "1.6rem" }}>⚖️ Food Comparison</h1>
        <p style={{ margin: 0, color: "var(--steel)", fontSize: "0.9rem" }}>
          Compare calories, macros, and protein density side-by-side to make smarter swaps.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
        {[
          { label: "Food A", selected: left, setSelected: setLeft, q: queryLeft, setQ: setQueryLeft, opts: leftOptions, score: leftProteinScore },
          { label: "Food B", selected: right, setSelected: setRight, q: queryRight, setQ: setQueryRight, opts: rightOptions, score: rightProteinScore },
        ].map((side) => (
          <div
            key={side.label}
            style={{
              background: "var(--surface-1)",
              border: "1px solid var(--surface-border)",
              borderRadius: 16,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: "var(--steel)" }}>
              {side.label}
            </span>
            <input
              type="text"
              placeholder="Search food (e.g. Paneer, Dosa, Oats)..."
              value={side.q}
              onChange={(e) => side.setQ(e.target.value)}
              style={{
                padding: "9px 11px",
                borderRadius: 10,
                border: "1px solid var(--surface-border)",
                background: "var(--surface-0)",
                color: "var(--ink)",
              }}
            />
            {side.opts.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {side.opts.map((f) => (
                  <button
                    key={f.name}
                    type="button"
                    onClick={() => {
                      side.setSelected(f);
                      side.setQ("");
                    }}
                    style={{
                      padding: "5px 9px",
                      borderRadius: 8,
                      border: "1px solid var(--surface-border)",
                      background: "var(--surface-2)",
                      color: "var(--ink)",
                      fontSize: "0.78rem",
                      cursor: "pointer",
                    }}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}

            <div style={{ paddingTop: 6 }}>
              <strong style={{ fontSize: "1.1rem", display: "block" }}>{side.selected.name}</strong>
              <span style={{ fontSize: "0.8rem", color: "var(--steel)" }}>{side.selected.serving} • {side.selected.category}</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: "0.88rem" }}>
              <div style={{ padding: 10, borderRadius: 10, background: "var(--surface-2)" }}>
                <span style={{ display: "block", fontSize: "0.72rem", color: "var(--steel)" }}>Calories</span>
                <strong>{side.selected.calories} kcal</strong>
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: "var(--surface-2)" }}>
                <span style={{ display: "block", fontSize: "0.72rem", color: "var(--steel)" }}>Protein</span>
                <strong>{side.selected.protein_g}g</strong>
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: "var(--surface-2)" }}>
                <span style={{ display: "block", fontSize: "0.72rem", color: "var(--steel)" }}>Carbs</span>
                <strong>{side.selected.carbs_g}g</strong>
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: "var(--surface-2)" }}>
                <span style={{ display: "block", fontSize: "0.72rem", color: "var(--steel)" }}>Fat</span>
                <strong>{side.selected.fat_g}g</strong>
              </div>
            </div>

            <div style={{ padding: "8px 10px", borderRadius: 10, background: "var(--gold-bg)", fontSize: "0.82rem", fontWeight: 600 }}>
              Protein Efficiency: {side.score}g protein per 100 kcal
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: "var(--surface-1)", border: "1px solid var(--surface-border)", borderRadius: 14, padding: 16, fontSize: "0.92rem" }}>
        <strong>Verdict: </strong>
        {leftProteinScore === rightProteinScore
          ? `${left.name} and ${right.name} have equal protein density (${leftProteinScore}g / 100 kcal).`
          : leftProteinScore > rightProteinScore
          ? `${left.name} delivers more protein per calorie (${leftProteinScore}g vs ${rightProteinScore}g per 100 kcal).`
          : `${right.name} delivers more protein per calorie (${rightProteinScore}g vs ${leftProteinScore}g per 100 kcal).`}
      </div>
    </div>
  );
}
