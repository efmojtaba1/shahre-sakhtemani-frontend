"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { NavGroup, NavItem } from "@/config/dashboard-nav";
import {
  DashboardNavContent,
  type DashboardNavVariant,
} from "./DashboardNavContent";

const MOBILE_NAV_DRAWER_CLASS =
  "dashboard-mobile-drawer drawer-scroll fixed top-0 bottom-0 w-64 max-w-[85vw] overflow-y-auto z-[55] flex flex-col bg-white dark:bg-zinc-700 shadow-2xl transition-[right] duration-300";

interface DashboardMobileNavProps {
  titleKey: string;
  homeHref?: string;
  navItems?: NavItem[];
  standaloneNav?: NavItem[];
  navGroups?: NavGroup[];
  navVariant?: DashboardNavVariant;
}

/**
 * هدر و دراور منوی موبایل پنل‌های داشبورد
 */
export function DashboardMobileNav({
  titleKey,
  homeHref = "/",
  navItems,
  standaloneNav,
  navGroups,
  navVariant = "card",
}: DashboardMobileNavProps) {
  const pathname = usePathname();
  const { t } = useLocale();
  const [isOpen, setIsOpen] = useState(false);

  const closeNav = () => setIsOpen(false);
  const toggleNav = () => setIsOpen((open) => !open);

  // بستن دراور با تغییر مسیر — تنظیم state حین رندر به‌جای effect
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setIsOpen(false);
  }

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50 flex lg:hidden items-center justify-between h-16 w-full px-4 bg-white/95 dark:bg-zinc-700/95 backdrop-blur-md border-b border-gray-100/80 dark:border-white/10">
        <button
          type="button"
          className="cursor-pointer"
          aria-label="Menu"
          aria-expanded={isOpen}
          onClick={toggleNav}
        >
          <Icon
            name="bars-3"
            className="w-6 h-6 text-zinc-700 dark:text-white"
          />
        </button>

        <Link
          href={homeHref}
          className="flex items-center gap-2 cursor-pointer"
          onClick={closeNav}
        >
          <Icon name="app-logo" className="w-8 h-8 text-orange-300" />
          <span className="font-dana-demibold text-zinc-700 dark:text-white">
            {t(titleKey)}
          </span>
        </Link>

        <div className="w-6" aria-hidden />
      </div>

      <div
        role="presentation"
        className={`overlay${isOpen ? " overlay--visible" : ""}`}
        onClick={closeNav}
        aria-hidden={!isOpen}
      />

      <aside
        className={`${MOBILE_NAV_DRAWER_CLASS} ${
          isOpen ? "right-0" : "-right-64"
        }`}
        aria-hidden={!isOpen}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-white/10 shrink-0">
          <Link
            href={homeHref}
            className="flex items-center gap-2 text-orange-300 cursor-pointer"
            onClick={closeNav}
          >
            <Icon name="app-logo" className="w-8 h-8" />
            <span className="font-dana-demibold text-zinc-700 dark:text-white">
              {t(titleKey)}
            </span>
          </Link>
          <button
            type="button"
            className="cursor-pointer text-gray-400 hover:text-red-500"
            aria-label={t("common.close")}
            onClick={closeNav}
          >
            <Icon name="x-mark" className="w-6 h-6" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col p-4">
          <DashboardNavContent
            navItems={navItems}
            standaloneNav={standaloneNav}
            navGroups={navGroups}
            onNavigate={closeNav}
            navClassName="drawer-scroll dashboard-sidebar-nav min-h-0 flex-1 overflow-y-auto overflow-x-hidden space-y-1"
            logoutClassName="mt-4 shrink-0"
            variant={navVariant}
          />
        </div>
      </aside>
    </>
  );
}
