"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import Link from "next/link";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCatalogReadiness } from "@/hooks/queries/use-admin-catalog-crud";
const STEPS = [
  { key: "categories", href: "/admin/categories", countKey: "categories" as const },
  { key: "brands", href: "/admin/brands", countKey: "brands" as const },
  { key: "tags", href: "/admin/tags", countKey: "tags" as const },
  { key: "attributes", href: "/admin/attributes", countKey: "attributes" as const },
  {
    key: "attribute_values",
    href: "/admin/attributes",
    countKey: "attribute_values" as const,
  },
  {
    // تنها منبع معتبر هزینهٔ ارسال، «کارت تعرفهٔ مسافتی» روش‌هاست (shipping_tariffs).
    key: "shipping_rules",
    href: "/admin/shipping-routes",
    countKey: "shipping_tariffs" as const,
  },
] as const;

const PREREQUISITE_ROW_CLASS =
  "flex min-h-[42px] items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-dana text-zinc-700 transition-all hover:border-orange-300/50 hover:text-orange-300 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-200 dark:hover:text-orange-200 cursor-pointer";

const PREREQUISITE_ROW_COUNT_CLASS =
  "text-xs tabular-nums text-gray-500 dark:text-gray-400";

type AdminCatalogPrerequisitesProps = {
  /** Inside product form panel ring — no extra outer border/card */
  embedded?: boolean;
};

export function AdminCatalogPrerequisites({
  embedded = false,
}: AdminCatalogPrerequisitesProps) {
  const { t } = useLocale();
  const { data: readiness, isLoading } = useCatalogReadiness();

  if (!isLoading && readiness?.ready) {
    return null;
  }

  const inner = isLoading || !readiness ? (
    <p
      className="text-sm font-dana text-gray-600 dark:text-gray-400"
      role="status"
      aria-live="polite"
    >
      <AdminLoadingState />
    </p>
  ) : (
    <div className="space-y-4">
      <p className="font-dana-demibold text-amber-800 dark:text-amber-300">
        {t("admin.catalog.setupBeforeProduct")}
      </p>
      <ul className="space-y-2">
        {STEPS.map((step) => {
          const count = readiness[step.countKey];
          return (
            <li key={step.key}>
              <Link href={step.href} className={PREREQUISITE_ROW_CLASS}>
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-orange-300 dark:bg-orange-300/90"
                    aria-hidden
                  />
                  {t(`admin.catalog.step.${step.key}`)}
                </span>
                <span className={PREREQUISITE_ROW_COUNT_CLASS}>{count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  if (embedded) {
    return inner;
  }

  return (
    <div className="space-y-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
      {inner}
    </div>
  );
}
