"use client";

import Link from "next/link";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { NavGroup, NavItem } from "@/config/dashboard-nav";
import {
  DashboardNavContent,
  type DashboardNavVariant,
} from "./DashboardNavContent";

interface DashboardSidebarProps {
  titleKey: string;
  homeHref?: string;
  navItems?: NavItem[];
  standaloneNav?: NavItem[];
  navGroups?: NavGroup[];
  navVariant?: DashboardNavVariant;
}

/**
 * سایدبار پنل‌های کاربری، تأمین‌کننده و ادمین — فقط دسکتاپ
 */
export function DashboardSidebar({
  titleKey,
  navItems,
  standaloneNav,
  navGroups,
  homeHref = "/",
  navVariant = "card",
}: DashboardSidebarProps) {
  const { t } = useLocale();
  const shellClass =
    navVariant === "linear"
      ? "rounded-2xl bg-transparent ring-1 ring-gray-200 dark:ring-white/15"
      : "rounded-2xl bg-white dark:bg-zinc-700 border border-gray-100 dark:border-white/10";

  return (
    <aside className="hidden lg:block w-full shrink-0 lg:w-64 lg:self-start">
      <div
        className={`dashboard-sidebar-shell sticky top-4 flex flex-col p-3 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:overflow-hidden ${shellClass}`}
      >
        <Link
          href={homeHref}
          className="mb-3 flex shrink-0 items-center gap-2 px-2 cursor-pointer"
        >
          <Icon name="app-logo" className="w-8 h-8 text-orange-300" />
          <span className="min-w-0 truncate whitespace-nowrap font-dana-demibold text-zinc-700 dark:text-white">
            {t(titleKey)}
          </span>
        </Link>

        <DashboardNavContent
          navItems={navItems}
          standaloneNav={standaloneNav}
          navGroups={navGroups}
          variant={navVariant}
        />
      </div>
    </aside>
  );
}
