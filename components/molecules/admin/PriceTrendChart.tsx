"use client";

import { useId } from "react";
import type { PriceHistoryPoint } from "@/types/product-price";

interface PriceTrendChartProps {
  points: PriceHistoryPoint[];
  height?: number;
  color?: string;
  className?: string;
  /** فرمت مبلغ برای برچسب محور */
  formatValue?: (value: number) => string;
  /** فرمت تاریخ کوتاه برای برچسب محور */
  formatDate?: (date: string) => string;
}

const VB_W = 600;
const PAD_X = 10;
const PAD_TOP = 18;
const PAD_BOTTOM = 22;

/**
 * نمودار پله‌ای روند قیمت — SVG خالص بدون کتابخانه.
 *
 * در RTL قدیمی‌ترین نقطه سمت راست و جدیدترین سمت چپ است؛ پله‌ای است چون قیمت
 * بین دو تغییر ثابت می‌ماند. نقاطی که value آن‌ها null است (پاک شدن قیمت)
 * در خط نمی‌آیند ولی در جدول تغییرات دیده می‌شوند.
 */
export function PriceTrendChart({
  points,
  height = 140,
  color = "#f97316",
  className = "",
  formatValue,
  formatDate,
}: PriceTrendChartProps) {
  const rawId = useId();
  const gradientId = `price-trend-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const valid = points.filter(
    (point): point is { date: string; value: number } => point.value != null
  );

  if (valid.length === 0) return null;

  const fmtValue =
    formatValue ?? ((value: number) => new Intl.NumberFormat("fa-IR").format(value));
  const fmtDate =
    formatDate ??
    ((date: string) =>
      new Date(date).toLocaleDateString("fa-IR", { month: "short", day: "numeric" }));

  const values = valid.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.max(1, Math.round(max * 0.1));
  const lo = min - span * 0.12;
  const hi = max + span * 0.12;

  const times = valid.map((point) => new Date(point.date).getTime());
  const tMin = Math.min(...times);
  const tMax = Math.max(...times);
  const plotW = VB_W - PAD_X * 2;
  const plotH = height - PAD_TOP - PAD_BOTTOM;

  const xFor = (time: number) =>
    tMax === tMin ? VB_W / 2 : VB_W - PAD_X - ((time - tMin) / (tMax - tMin)) * plotW;
  const yFor = (value: number) =>
    PAD_TOP + plotH - ((value - lo) / (hi - lo)) * plotH;

  let path = `M ${xFor(times[0])} ${yFor(values[0])}`;
  for (let index = 1; index < valid.length; index++) {
    path += ` H ${xFor(times[index])} V ${yFor(values[index])}`;
  }

  const firstX = xFor(times[0]);
  const lastX = xFor(times[times.length - 1]);
  const baseline = PAD_TOP + plotH;

  return (
    <svg
      viewBox={`0 0 ${VB_W} ${height}`}
      className={`h-auto w-full font-dana ${className}`}
      role="img"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {[0.25, 0.5, 0.75].map((ratio) => (
        <line
          key={ratio}
          x1={PAD_X}
          x2={VB_W - PAD_X}
          y1={PAD_TOP + plotH * ratio}
          y2={PAD_TOP + plotH * ratio}
          stroke="currentColor"
          strokeOpacity="0.08"
          strokeDasharray="4 4"
        />
      ))}

      <path
        d={`${path} L ${lastX} ${baseline} L ${firstX} ${baseline} Z`}
        fill={`url(#${gradientId})`}
        stroke="none"
      />

      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {valid.map((point, index) => (
        <circle
          key={`${point.date}-${index}`}
          cx={xFor(times[index])}
          cy={yFor(point.value)}
          r="2.6"
          fill={color}
        >
          <title>{`${fmtDate(point.date)}: ${fmtValue(point.value)}`}</title>
        </circle>
      ))}

      <text
        x={VB_W - PAD_X}
        y={PAD_TOP - 5}
        textAnchor="end"
        fontSize="11"
        fill="currentColor"
        opacity="0.5"
      >
        {fmtValue(max)}
      </text>
      <text
        x={VB_W - PAD_X}
        y={baseline + 13}
        textAnchor="end"
        fontSize="11"
        fill="currentColor"
        opacity="0.5"
      >
        {fmtValue(min)}
      </text>
      <text
        x={VB_W - PAD_X}
        y={height - 4}
        textAnchor="end"
        fontSize="10"
        fill="currentColor"
        opacity="0.4"
      >
        {fmtDate(valid[0].date)}
      </text>
      <text
        x={PAD_X}
        y={height - 4}
        textAnchor="start"
        fontSize="10"
        fill="currentColor"
        opacity="0.4"
      >
        {fmtDate(valid[valid.length - 1].date)}
      </text>
    </svg>
  );
}
