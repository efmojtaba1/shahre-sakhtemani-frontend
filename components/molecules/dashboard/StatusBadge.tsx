"use client";

import { useLocale } from "@/components/providers/LocaleProvider";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  shipped: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300",
  delivered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  canceled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  on_hold: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  completed: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
  refunded: "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300",
  failed: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  preparing: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  packed: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300",
  in_transit: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  out_for_delivery: "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300",
  failed_delivery: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  returned: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  lost: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200",
  open: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  answered:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  customer_replied:
    "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300",
  closed: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  // هم‌رنگ بج active (فعال) در حالت شب هم باشد
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  // وضعیت‌های درخواست صادرات
  new: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  contacted:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  contracted:
    "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300",
  done: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  paid: "bg-emerald-100 text-emerald-800",
  active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  inactive:
    "bg-slate-100 text-slate-700 dark:bg-slate-500/30 dark:text-slate-300",
  out_of_stock:
    "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  expired:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  banned: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
  /** برچسب سفارشی — در غیر این صورت از status.{status} */
  label?: string;
}

export function StatusBadge({
  status,
  className = "",
  label: labelOverride,
}: StatusBadgeProps) {
  const { t } = useLocale();
  const label =
    labelOverride ??
    (t(`status.${status}`) !== `status.${status}` ? t(`status.${status}`) : status);

  return (
    <span
      className={`badge-center inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-dana-medium ${STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600"} ${className}`}
    >
      {label}
    </span>
  );
}
