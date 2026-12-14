import "./MacroCard.css";

type MacroType = "calories" | "protein" | "carbs" | "fat";

type MacroCardProps = {
  type: MacroType;
  value: number;
  unit: string;
  label: string;
  /** Unused in editorial style but kept for API compatibility */
  percentage?: number;
};

export default function MacroCard({ type, value, unit, label }: MacroCardProps) {
  return (
    <div className={`macro-card macro-card--${type}`}>
      <div className="macro-card__value">
        {value}
        <span className="macro-card__unit">{unit}</span>
      </div>
      <div className="macro-card__label">{label}</div>
    </div>
  );
}
