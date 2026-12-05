import React from "react";

interface RingItem {
  label: string;
  count: number;
  color: string;
}

interface ConcentricAnalyticsRingsProps {
  total: number;
  rings: [RingItem, RingItem, RingItem];
  subtitle?: string;
}

export function ConcentricAnalyticsRings({
  total,
  rings,
  subtitle = "Travel analytics calculated based on travels count",
}: ConcentricAnalyticsRingsProps) {
  const radii = [82, 64, 46];
  const safeTotal = Math.max(1, total);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-48 flex items-center justify-center">
        <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
          {radii.map((r, idx) => {
            const item = rings[idx];
            const circumference = 2 * Math.PI * r;
            const pct = total > 0 ? Math.min(0.92, Math.max(0.08, item.count / safeTotal)) : 0;
            const dashOffset = circumference * (1 - pct);

            return (
              <g key={item.label}>
                <circle
                  cx="100"
                  cy="100"
                  r={r}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="10"
                />
                {pct > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r={r}
                    fill="none"
                    stroke={item.color}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-700 ease-out"
                  />
                )}
              </g>
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-xs font-medium text-white/55">Total</span>
          <span className="text-2xl font-extrabold text-indigo-400 tabular-nums mt-0.5">
            {total}
          </span>
        </div>
      </div>

      <p className="text-center text-xs text-white/55 mt-1 max-w-[230px] leading-relaxed">
        {subtitle}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 mt-3 pt-3 border-t border-white/10 w-full">
        {rings.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-[11px]">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-white/75 font-medium">
              {item.label} ({item.count})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
