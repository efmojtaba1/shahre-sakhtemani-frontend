export interface RankedBarItem {
  key: string;
  label: string;
  value: number;
}

interface RankedBarsProps {
  items: RankedBarItem[];
  formatValue: (value: number) => string;
}

export function RankedBars({ items, formatValue }: RankedBarsProps) {
  const max = Math.max(1, ...items.map((item) => item.value));

  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={item.key} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-ink-secondary">{item.label}</span>
            <span className="tabular-nums text-ink dark:text-white">{formatValue(item.value)}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded" style={{ background: "var(--viz-grid)" }}>
            <div
              className="h-full rounded"
              style={{
                width: `${(item.value / max) * 100}%`,
                minWidth: item.value > 0 ? 4 : 0,
                background: "var(--viz-series-1)",
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
