"use client";

import { StatCard } from "@/components/molecules/dashboard/StatCard";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { Icon } from "@/components/atoms/Icon";
import Link from "next/link";
import { useAdminDashboard } from "@/hooks/queries/use-admin-panel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatIntegerDigits, normalizeNumberSeparators } from "@/lib/i18n/format";
import { ADMIN_NAV_GROUPS } from "@/config/dashboard-nav";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";

/** کلاس hover مشترک آیتم‌های داشبورد — مطابق admin-action-btn--neutral */
const DASHBOARD_ITEM_HOVER =
  "hover:border-amber-600/50 dark:hover:border-orange-300/25 hover:text-brand-dark dark:hover:text-[rgb(253_186_116)]";

export function AdminDashboard() {
  const { t, locale } = useLocale();
  const { data: stats, isLoading, isError, refetch } = useAdminDashboard();
  const numLocale =
    locale === "fa" ? "fa-IR" : locale === "ar" ? "ar-SA" : "en-US";

  return (
    <PanelLoadState
      fill
      isLoading={isLoading}
      isError={isError}
      hasData={!!stats}
      onRetry={() => refetch()}
      errorMessageKey="admin.dashboardLoadError"
    >
      {stats && (
        <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} rounded-2xl border border-gray-100/80 dark:border-white/5 bg-white dark:bg-zinc-800 shadow-sm shadow-gray-200/50 dark:shadow-black/10`}>
          <div className="flex flex-col h-full p-3 md:p-4 justify-between gap-0">
            {/* کارت‌های آماری */}
            <section>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                <Link href="/admin/users">
                  <StatCard label={t("admin.dashboard.users")} value={normalizeNumberSeparators(stats.users.toLocaleString(numLocale))} icon="user" active />
                </Link>
                <Link href="/admin/products">
                  <StatCard label={t("admin.dashboard.productsTotal")} value={normalizeNumberSeparators(stats.products_total.toLocaleString(numLocale))} icon="cube" active />
                </Link>
                <Link href="/admin/orders">
                  <StatCard label={t("admin.dashboard.ordersToday")} value={normalizeNumberSeparators(stats.orders_today.toLocaleString(numLocale))} icon="shopping-bag" active />
                </Link>
                <Link href="/admin/financials/withdrawals">
                  <StatCard label={t("admin.dashboard.withdrawalsPending")} value={normalizeNumberSeparators(stats.withdrawals_pending.toLocaleString(numLocale))} icon="shopping-cart" active />
                </Link>
              </div>
            </section>

            {/* اقدامات سریع */}
            <section>
              <div className="grid grid-cols-2 gap-2">
                <Link href="/admin/orders" className={`group rounded-xl bg-white dark:bg-zinc-800 p-3 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon name="shopping-bag" className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-dana-demibold text-zinc-700 dark:text-white truncate group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t("admin.dashboard.allOrders")}</p>
                      <p className="text-xs font-dana text-gray-400 dark:text-gray-500 group-hover:text-brand-dark/70 dark:group-hover:text-[rgb(253_186_116/0.7)] transition-colors">{t("admin.dashboard.todayOrders", { count: formatIntegerDigits(stats.orders_today, locale) })}</p>
                    </div>
                  </div>
                </Link>
                <Link href="/admin/reviews" className={`group rounded-xl bg-white dark:bg-zinc-800 p-3 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon name="star" className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-dana-demibold text-zinc-700 dark:text-white truncate group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t("admin.dashboard.reviews")}</p>
                      <p className="text-xs font-dana text-gray-400 dark:text-gray-500 group-hover:text-brand-dark/70 dark:group-hover:text-[rgb(253_186_116/0.7)] transition-colors">{t("admin.dashboard.manageReviews")}</p>
                    </div>
                  </div>
                </Link>
              </div>
            </section>

            {/* دسترسی سریع */}
            <section>
              <div className="grid grid-cols-2 gap-2">
                {/* نیمه راست — ۴ آیتم */}
                <div className="grid grid-cols-2 gap-1.5">
                  <Link href="/admin/attributes" className={`group rounded-xl bg-white dark:bg-zinc-800 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 px-3 py-2 flex items-center gap-2 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                    <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon name="adjustments-horizontal" className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                    </div>
                    <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white truncate group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t("dashboard.nav.attributes")}</span>
                  </Link>
                  <Link href="/admin/categories" className={`group rounded-xl bg-white dark:bg-zinc-800 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 px-3 py-2 flex items-center gap-2 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                    <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon name="rectangle-stack" className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                    </div>
                    <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white truncate group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t("dashboard.nav.categories")}</span>
                  </Link>
                  <Link href="/admin/brands" className={`group rounded-xl bg-white dark:bg-zinc-800 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 px-3 py-2 flex items-center gap-2 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                    <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon name="star" className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                    </div>
                    <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white truncate group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t("dashboard.nav.brands")}</span>
                  </Link>
                  <Link href="/admin/tags" className={`group rounded-xl bg-white dark:bg-zinc-800 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 px-3 py-2 flex items-center gap-2 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                    <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon name="tag" className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                    </div>
                    <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white truncate group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t("dashboard.nav.tags")}</span>
                  </Link>
                </div>

                {/* نیمه چپ — ۲ آیتم عمودی */}
                <div className="grid grid-cols-2 gap-1.5">
                  <Link href="/admin/products/new" className={`group rounded-xl bg-white dark:bg-zinc-800 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 px-3 py-3 flex flex-col items-center justify-center gap-1.5 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                    <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon name="plus" className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                    </div>
                    <span className="text-xs font-dana-demibold text-zinc-700 dark:text-white text-center leading-tight group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t("dashboard.nav.productsNew")}</span>
                  </Link>
                  <Link href="/admin/product-pending" className={`group rounded-xl bg-white dark:bg-zinc-800 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 px-3 py-3 flex flex-col items-center justify-center gap-1.5 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                    <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon name="hourglass" className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                    </div>
                    <span className="text-xs font-dana-demibold text-zinc-700 dark:text-white text-center leading-tight group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t("dashboard.nav.productsPending")}</span>
                  </Link>
                </div>
              </div>
            </section>

            {/* تمام بخش‌ها */}
            <section>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {ADMIN_NAV_GROUPS.map((group) => {
                  const firstHref = group.items[0]?.href ?? "#";
                  return (
                    <Link key={group.id} href={firstHref} className={`group rounded-xl bg-white dark:bg-zinc-800 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 px-3 py-2 flex items-center gap-2 transition-all duration-150 ${DASHBOARD_ITEM_HOVER}`}>
                      <div className="w-8 h-8 rounded-lg bg-orange-300/20 dark:bg-orange-300/10 flex items-center justify-center shrink-0 transition-colors">
                        <Icon name={group.icon} className="w-4 h-4 text-orange-300 group-hover:text-brand-dark dark:group-hover:text-[rgb(253_186_116)]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-dana-demibold text-zinc-700 dark:text-white truncate group-hover:text-brand dark:group-hover:text-[rgb(253_186_116)] transition-colors">{t(group.labelKey)}</p>
                        <p className="text-xs font-dana text-gray-400 dark:text-gray-500 group-hover:text-brand-dark/70 dark:group-hover:text-[rgb(253_186_116/0.7)] transition-colors">{group.items.length} {t("admin.dashboard.links")}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </PanelLoadState>
  );
}
