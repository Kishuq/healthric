import { useEffect, useRef } from "react";
import "./CalorieChart.css";

type DataPoint = { label: string; value: number };

type CalorieChartProps = {
  data: DataPoint[];
  height?: number;
  color?: string;
  target?: number;
  showLabels?: boolean;
  type?: "line" | "bar";
};

export default function CalorieChart({
  data,
  height = 180,
  color = "var(--gold)",
  target,
  showLabels = true,
  type = "line",
}: CalorieChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current) {
      svgRef.current.classList.add("chart--animated");
    }
  }, [data]);

  if (!data.length) {
    return (
      <div className="chart-empty" style={{ height }}>
        <span>No data yet</span>
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.value), target ?? 0) * 1.15;
  const padding = { top: 10, right: 10, bottom: showLabels ? 28 : 10, left: 10 };
  const viewW = 500;
  const viewH = height;
  const chartW = viewW - padding.left - padding.right;
  const chartH = viewH - padding.top - padding.bottom;

  if (type === "bar") {
    const barWidth = Math.min(32, chartW / data.length - 6);
    const gap = (chartW - barWidth * data.length) / (data.length + 1);

    return (
      <div className="chart-container">
        <svg
          ref={svgRef}
          className="chart"
          viewBox={`0 0 ${viewW} ${viewH}`}
          preserveAspectRatio="none"
        >
          {/* Target line */}
          {target && (
            <line
              x1={padding.left}
              y1={padding.top + chartH * (1 - target / maxVal)}
              x2={viewW - padding.right}
              y2={padding.top + chartH * (1 - target / maxVal)}
              stroke="var(--chili)"
              strokeWidth="1"
              strokeDasharray="4 3"
              opacity="0.5"
            />
          )}

          {data.map((d, i) => {
            const x = padding.left + gap + i * (barWidth + gap);
            const barH = (d.value / maxVal) * chartH;
            const y = padding.top + chartH - barH;

            return (
              <g key={i}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx="4"
                  fill={color}
                  opacity="0.85"
                  className="chart-bar"
                  style={{ animationDelay: `${i * 0.05}s` }}
                />
                {showLabels && (
                  <text
                    x={x + barWidth / 2}
                    y={viewH - 4}
                    textAnchor="middle"
                    className="chart-label"
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // Line chart
  const points = data.map((d, i) => ({
    x: padding.left + (i / (data.length - 1 || 1)) * chartW,
    y: padding.top + chartH * (1 - d.value / maxVal),
  }));

  const linePath = points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padding.top + chartH} L ${points[0].x} ${padding.top + chartH} Z`;

  return (
    <div className="chart-container">
      <svg
        ref={svgRef}
        className="chart"
        viewBox={`0 0 ${viewW} ${viewH}`}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.2" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Target line */}
        {target && (
          <line
            x1={padding.left}
            y1={padding.top + chartH * (1 - target / maxVal)}
            x2={viewW - padding.right}
            y2={padding.top + chartH * (1 - target / maxVal)}
            stroke="var(--chili)"
            strokeWidth="1"
            strokeDasharray="4 3"
            opacity="0.5"
          />
        )}

        {/* Area fill */}
        <path d={areaPath} fill="url(#areaGrad)" className="chart-area" />

        {/* Line */}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="chart-line"
        />

        {/* Dots */}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="var(--surface-1)"
            stroke={color}
            strokeWidth="2"
            className="chart-dot"
            style={{ animationDelay: `${i * 0.05}s` }}
          />
        ))}

        {/* Labels */}
        {showLabels &&
          data.map((d, i) => (
            <text
              key={i}
              x={points[i].x}
              y={viewH - 4}
              textAnchor="middle"
              className="chart-label"
            >
              {d.label}
            </text>
          ))}
      </svg>
    </div>
  );
}
