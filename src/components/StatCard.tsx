import "./StatCard.css";

type StatCardProps = {
  icon: string;
  label: string;
  value: string | number;
  unit?: string;
  color?: "gold" | "green" | "chili" | "blue" | "purple" | "cyan" | "orange";
  subtitle?: string;
  trend?: { value: number; positive: boolean };
};

export default function StatCard({
  icon,
  label,
  value,
  unit,
  color = "gold",
  subtitle,
  trend,
}: StatCardProps) {
  return (
    <div className={`stat-card stat-card--${color}`}>
      <div className="stat-card__header">
        <span className="stat-card__icon">{icon}</span>
        <span className="stat-card__label">{label}</span>
      </div>
      <div className="stat-card__body">
        <span className="stat-card__value">{value}</span>
        {unit && <span className="stat-card__unit">{unit}</span>}
      </div>
      {trend && (
        <div
          className={`stat-card__trend ${
            trend.positive ? "stat-card__trend--up" : "stat-card__trend--down"
          }`}
        >
          {trend.positive ? "↑" : "↓"} {Math.abs(trend.value)}% vs last week
        </div>
      )}
      {subtitle && <div className="stat-card__subtitle">{subtitle}</div>}
    </div>
  );
}
