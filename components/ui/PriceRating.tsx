import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/design-tokens";

/** Star rating (0..5) per Figma "Stars" component */
export function Rating({
  value,
  size = 20,
  className,
}: {
  value: number;
  size?: number;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-0.5", className)} aria-label={`امتیاز ${value} از ۵`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={i <= Math.round(value) ? "#FFBD5C" : "none"}
          stroke={i <= Math.round(value) ? "#FFBD5C" : "#BDBDBD"}
          strokeWidth="1.6"
        >
          <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z" />
        </svg>
      ))}
    </div>
  );
}

/** Discount badge — e.g. "12 %" in orange chip (Figma Frame 59) */
export function DiscountBadge({ percent }: { percent: number }) {
  if (!percent || percent <= 0) return null;
  return (
    <span className="badge-center rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-ink">
      <span className="num">{percent}</span> ٪
    </span>
  );
}

/** Toman price with Roboto digits per design (Frame 60) */
export function Price({
  value,
  old,
  size = "md",
}: {
  value: number;
  old?: number;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = { sm: "text-sm", md: "text-base", lg: "text-2xl" } as const;
  return (
    <div className="flex items-baseline gap-2" dir="ltr">
      {old && old > value && (
        <span className="num text-xs text-ink-faint line-through">
          {formatPrice(old)}
        </span>
      )}
      <span className={cn("num font-medium text-ink", sizes[size])}>
        {formatPrice(value)}
      </span>
      <span className="text-xs text-ink-muted">تومان</span>
    </div>
  );
}
