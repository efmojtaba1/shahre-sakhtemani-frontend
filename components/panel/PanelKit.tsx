import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Panel layout patterns adapted from Coffeshop-NextJs (DashboardLayout +
 * DataTable + StatCard) reskinned to Shahre Sakhtemani palette (navy/indigo).
 */

/* ── Panel shell: sidebar + content (like DashboardLayout) ── */
export function PanelShell({
  title,
  nav,
  homeHref,
  children,
}: {
  title: string;
  nav: { href: string; label: string; icon: string }[];
  homeHref: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-surface-muted">
      <header className="sticky top-0 z-40 bg-gradient-to-b from-header-from to-header-to text-white">
        <div className="md:mx-auto md:max-w-[1440px] flex items-center justify-between px-4 pb-3 pt-3 md:pb-4 md:pt-4">
          <span className="font-display text-lg md:text-2xl">{title}</span>
          <Link href={homeHref} className="text-xs text-white/90 hover:text-white md:text-sm">
            بازگشت به فروشگاه ←
          </Link>
        </div>
      </header>

      <div className="md:mx-auto md:max-w-[1440px] flex flex-col gap-4 px-4 py-4 lg:flex-row lg:gap-6">
        {/* sidebar — right (RTL) */}
        <aside className="shrink-0 lg:w-60">
          <nav className="hidden rounded-2xl bg-white py-2 shadow-[0_2px_10px_rgba(48,48,66,0.05)] lg:block">
            {nav.map((n) => (
              <Link
                key={n.label}
                href={n.href}
                className="flex items-center gap-3 px-5 py-3 text-sm text-ink-secondary transition-colors hover:bg-surface-muted"
              >
                <span>{n.icon}</span>
                {n.label}
              </Link>
            ))}
          </nav>
          {/* mobile rail */}
          <nav className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
            {nav.map((n) => (
              <Link
                key={n.label}
                href={n.href}
                className="shrink-0 rounded-full bg-white px-4 py-2 text-xs font-bold text-ink-secondary shadow-sm"
              >
                {n.icon} {n.label}
              </Link>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

/* ── StatCard (Coffeshop pattern, sakhtemani skin) ── */
export function StatCard({
  label,
  value,
  icon,
  href,
}: {
  label: string;
  value: string | number;
  icon?: string;
  href?: string;
}) {
  const inner = (
    <div className="rounded-2xl border border-border-subtle/50 bg-white px-4 py-3.5 shadow-sm transition-all hover:border-brand/40 hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm text-ink-secondary">{label}</p>
        </div>
        {icon && <span className="text-xl">{icon}</span>}
      </div>
      <p className="num mt-2 text-2xl font-bold text-brand">{value}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

/* ── DataTable (Coffeshop pattern) ── */
export interface PanelColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export function PanelTable<T extends { id: number | string }>({
  columns,
  data,
  emptyMessage = "موردی یافت نشد.",
}: {
  columns: PanelColumn<T>[];
  data: T[];
  emptyMessage?: string;
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white">
        <p className="py-12 text-center text-sm text-gray-500">{emptyMessage}</p>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white">
      <table className="w-full min-w-[36rem] border-collapse text-sm">
        <thead>
          <tr className="bg-surface-muted">
            {columns.map((c) => (
              <th
                key={c.key}
                className={cn(
                  "whitespace-nowrap px-5 py-3.5 text-right font-medium text-zinc-600",
                  c.className,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.id} className="border-t border-gray-100 transition-colors hover:bg-surface-muted/60">
              {columns.map((c) => (
                <td key={c.key} className={cn("px-5 py-3.5 align-middle text-ink", c.className)}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── StatusBadge (Coffeshop pattern) ── */
const BADGE_STYLES: Record<string, string> = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-accent-dark",
  danger: "bg-danger/10 text-danger",
  info: "bg-brand/10 text-brand",
  neutral: "bg-surface-muted text-ink-secondary",
};

export function StatusBadge({
  status,
  tone = "neutral",
}: {
  status: string;
  tone?: keyof typeof BADGE_STYLES;
}) {
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold", BADGE_STYLES[tone])}>
      {status}
    </span>
  );
}

/* ── Page card wrapper ── */
export function PanelCard({
  title,
  action,
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
      {(title || action) && (
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-sm font-bold text-ink">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-4 md:p-5">{children}</div>
    </section>
  );
}

/* ── PanelSearchBar (Coffeshop pattern) ── */
export function PanelSearchBar({
  value,
  onChange,
  placeholder = "جستجو...",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-56 rounded-xl border border-border-subtle bg-white px-4 pl-9 text-xs outline-none transition-colors focus:border-brand"
      />
      <svg
        className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
        width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
    </div>
  );
}

/* ── ExportActions (Coffeshop AdminListExportActions pattern) ── */
export function ExportActions({ onCsv, onPdf }: { onCsv?: () => void; onPdf?: () => void }) {
  if (!onCsv && !onPdf) return null;
  return (
    <div className="flex gap-1.5">
      {onCsv && (
        <button
          onClick={onCsv}
          title="خروجی CSV"
          className="flex size-9 items-center justify-center rounded-lg border border-border-subtle text-xs text-ink-secondary hover:bg-surface-muted"
        >
          CSV
        </button>
      )}
      {onPdf && (
        <button
          onClick={onPdf}
          title="خروجی PDF"
          className="flex size-9 items-center justify-center rounded-lg border border-border-subtle text-xs text-ink-secondary hover:bg-surface-muted"
        >
          PDF
        </button>
      )}
    </div>
  );
}
