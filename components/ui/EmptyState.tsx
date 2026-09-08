"use client";

import { cn } from "@/lib/utils";

/**
 * EmptyState — unified empty/zero-data presentation (Phase 2 core component).
 * Use for lists, carts, search results, panels.
 */
export function EmptyState({
  icon = "📭",
  title,
  description,
  action,
  className,
}: {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-3xl bg-white p-10 text-center shadow-[var(--shadow-card)]",
        className,
      )}
    >
      <span className="text-5xl" aria-hidden>{icon}</span>
      <p className="font-bold text-ink">{title}</p>
      {description && (
        <p className="max-w-sm text-sm leading-6 text-ink-secondary">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Skeleton block — shimmer placeholder while loading */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-xl bg-surface-lavender/70", className)}
    />
  );
}

/** Card skeleton matching ProductCardHome aspect */
export function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[var(--shadow-card)]">
      <Skeleton className="mx-auto aspect-square w-[70%]" />
      <Skeleton className="mx-auto mt-4 h-4 w-3/4" />
      <Skeleton className="mx-auto mt-2 h-4 w-1/2" />
      <Skeleton className="mt-4 h-4 w-full" />
    </div>
  );
}
