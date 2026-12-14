import "./MealCard.css";

type MealCardProps = {
  mealType: string;
  time: string;
  items: { name: string; calories: number }[];
  totalCalories: number;
  totalProtein?: number;
  totalCarbs?: number;
  totalFat?: number;
  expanded?: boolean;
  onToggle?: () => void;
  onDelete?: () => void;
};

const MEAL_ICONS: Record<string, string> = {
  breakfast: "🌅",
  lunch: "☀️",
  dinner: "🌙",
  snack: "🍪",
};

export default function MealCard({
  mealType,
  time,
  items,
  totalCalories,
  totalProtein,
  totalCarbs,
  totalFat,
  expanded,
  onToggle,
  onDelete,
}: MealCardProps) {
  const icon = MEAL_ICONS[mealType] || "🍽️";

  return (
    <div className={`meal-card ${expanded ? "meal-card--expanded" : ""}`}>
      <button className="meal-card__header" onClick={onToggle}>
        <div className="meal-card__left">
          <span className="meal-card__icon">{icon}</span>
          <div>
            <span className="meal-card__type">{mealType}</span>
            <span className="meal-card__time">{time}</span>
          </div>
        </div>
        <div className="meal-card__right">
          <span className="meal-card__cal">{totalCalories}</span>
          <span className="meal-card__cal-unit">kcal</span>
          <span className="meal-card__chevron">{expanded ? "▲" : "▼"}</span>
        </div>
      </button>

      {expanded && (
        <div className="meal-card__body">
          <div className="meal-card__items">
            {items.map((item, i) => (
              <div key={i} className="meal-card__item">
                <span className="meal-card__item-name">{item.name}</span>
                <span className="meal-card__item-cal">{item.calories} kcal</span>
              </div>
            ))}
          </div>
          {(totalProtein != null || totalCarbs != null || totalFat != null) && (
            <div className="meal-card__macros">
              {totalProtein != null && (
                <div className="meal-card__macro">
                  <span className="meal-card__macro-value">{totalProtein}g</span>
                  <span className="meal-card__macro-label">Protein</span>
                </div>
              )}
              {totalCarbs != null && (
                <div className="meal-card__macro">
                  <span className="meal-card__macro-value">{totalCarbs}g</span>
                  <span className="meal-card__macro-label">Carbs</span>
                </div>
              )}
              {totalFat != null && (
                <div className="meal-card__macro">
                  <span className="meal-card__macro-value">{totalFat}g</span>
                  <span className="meal-card__macro-label">Fat</span>
                </div>
              )}
            </div>
          )}
          {onDelete && (
            <div className="meal-card__actions">
              <button
                className="meal-card__delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm("Delete this meal? This cannot be undone.")) {
                    onDelete();
                  }
                }}
              >
                🗑️ Delete meal
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
