"use client";

import { useState } from "react";

export interface MonthlySalesPoint {
  key: string;
  label: string;
  gross: number;
  profit: number;
}

interface MonthlySalesChartProps {
  points: MonthlySalesPoint[];
  formatValue: (value: number) => string;
  formatAxis: (value: number) => string;
  grossLabel: string;
  profitLabel: string;
}

const WIDTH = 720;
const HEIGHT = 260;
const PAD = { top: 12, right: 12, bottom: 30, left: 64 };
const TICK_COUNT = 4;
const BAR_MAX_WIDTH = 36;
const BAR_RADIUS = 4;

function niceCeiling(value: number) {
  if (value <= 0) return 1;
  const exponent = Math.pow(10, Math.floor(Math.log10(value)));
  const fraction = value / exponent;
  const step = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return step * exponent;
}

function barPath(x: number, top: number, width: number, bottom: number) {
  const radius = Math.max(0, Math.min(BAR_RADIUS, width / 2, bottom - top));
  return `M${x},${bottom}V${top + radius}Q${x},${top} ${x + radius},${top}H${x + width - radius}Q${x + width},${top} ${x + width},${top + radius}V${bottom}Z`;
}

export function MonthlySalesChart({
  points,
  formatValue,
  formatAxis,
  grossLabel,
  profitLabel,
}: MonthlySalesChartProps) {
  const [active, setActive] = useState<number | null>(null);

  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const baseline = PAD.top + plotHeight;
  const band = plotWidth / points.length;
  const barWidth = Math.min(BAR_MAX_WIDTH, band * 0.5);
  const yMax = niceCeiling(Math.max(1, ...points.flatMap((p) => [p.gross, p.profit])));
  const yFor = (value: number) => PAD.top + plotHeight * (1 - value / yMax);
  const xCenter = (index: number) => PAD.left + band * (index + 0.5);
  const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, k) => (yMax * k) / TICK_COUNT);
  const linePoints = points.map((p, i) => `${xCenter(i)},${yFor(p.profit)}`).join(" ");
  const activePoint = active === null ? null : points[active];

  return (
    <div className="relative" dir="ltr">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${grossLabel} / ${profitLabel}`}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={yFor(tick)}
              y2={yFor(tick)}
              stroke={tick === 0 ? "var(--viz-baseline)" : "var(--viz-grid)"}
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={yFor(tick)}
              dy="0.32em"
              textAnchor="end"
              fontSize={11}
              className="fill-current text-ink-muted"
            >
              {formatAxis(tick)}
            </text>
          </g>
        ))}

        {activePoint !== null && active !== null ? (
          <rect
            x={PAD.left + band * active}
            y={PAD.top}
            width={band}
            height={plotHeight}
            fill="var(--viz-grid)"
            opacity={0.35}
            pointerEvents="none"
          />
        ) : null}

        {points.map((p, i) => (
          <path
            key={`bar-${p.key}`}
            d={barPath(xCenter(i) - barWidth / 2, yFor(p.gross), barWidth, baseline)}
            fill="var(--viz-series-1)"
            opacity={active === null || active === i ? 1 : 0.6}
            pointerEvents="none"
          />
        ))}

        <polyline
          points={linePoints}
          fill="none"
          stroke="var(--viz-series-2)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          pointerEvents="none"
        />
        {points.map((p, i) => (
          <circle
            key={`dot-${p.key}`}
            cx={xCenter(i)}
            cy={yFor(p.profit)}
            r={active === i ? 5 : 4}
            fill="var(--viz-series-2)"
            stroke="var(--viz-surface)"
            strokeWidth={2}
            pointerEvents="none"
          />
        ))}

        {points.map((p, i) => (
          <text
            key={`label-${p.key}`}
            x={xCenter(i)}
            y={baseline + 18}
            textAnchor="middle"
            fontSize={11}
            className="fill-current text-ink-secondary"
          >
            {p.label}
          </text>
        ))}

        {points.map((p, i) => (
          <rect
            key={`hit-${p.key}`}
            x={PAD.left + band * i}
            y={PAD.top}
            width={band}
            height={plotHeight}
            fill="transparent"
            tabIndex={0}
            aria-label={`${p.label}: ${grossLabel} ${formatValue(p.gross)}، ${profitLabel} ${formatValue(p.profit)}`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
          />
        ))}
      </svg>

      {activePoint !== null && active !== null ? (
        <div
          dir="rtl"
          className="pointer-events-none absolute top-0 z-10 min-w-[11rem] -translate-x-1/2 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs shadow-md dark:border-white/10 dark:bg-zinc-900"
          style={{ left: `${(xCenter(active) / WIDTH) * 100}%` }}
        >
          <p className="mb-2 font-dana-demibold text-ink dark:text-white">{activePoint.label}</p>
          <div className="flex items-center justify-between gap-4 text-ink-secondary">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: "var(--viz-series-1)" }} />
              {grossLabel}
            </span>
            <span className="tabular-nums text-ink dark:text-white">{formatValue(activePoint.gross)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-4 text-ink-secondary">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: "var(--viz-series-2)" }} />
              {profitLabel}
            </span>
            <span className="tabular-nums text-ink dark:text-white">{formatValue(activePoint.profit)}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
