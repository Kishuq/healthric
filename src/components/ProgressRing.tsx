import "./ProgressRing.css";

type ProgressRingProps = {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  unit?: string;
  showPercentage?: boolean;
};

export default function ProgressRing({
  value,
  max,
  size = 140,
  strokeWidth = 10,
  color = "var(--gold)",
  label,
  unit,
  showPercentage = false,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = Math.min(value / max, 1);
  const offset = circumference * (1 - percent);
  const gradientId = `ring-gradient-${size}`;

  return (
    <div className="progress-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C68A2E" />
            <stop offset="50%" stopColor="#E5B85C" />
            <stop offset="100%" stopColor="#6B9E6E" />
          </linearGradient>
        </defs>
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-border)"
          strokeWidth={strokeWidth}
        />
        {/* Glow layer */}
        <circle
          className="progress-ring__glow"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth + 4}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        {/* Progress arc */}
        <circle
          className="progress-ring__arc"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="progress-ring__content">
        <span className="progress-ring__value">
          {showPercentage ? `${Math.round(percent * 100)}%` : value}
        </span>
        {unit && <span className="progress-ring__unit">{unit}</span>}
        {label && <span className="progress-ring__label">{label}</span>}
      </div>
    </div>
  );
}
