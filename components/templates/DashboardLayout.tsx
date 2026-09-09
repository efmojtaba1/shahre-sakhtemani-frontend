"use client";

import { DashboardMobileNav } from "@/components/organisms/dashboard/DashboardMobileNav";
import { DashboardSidebar } from "@/components/organisms/dashboard/DashboardSidebar";
import { SvgSprite } from "@/components/atoms/icons/SvgSprite";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { NavGroup, NavItem } from "@/config/dashboard-nav";
import { getDashboardSidebarCollapsedHeightCss } from "@/lib/dashboard-sidebar-metrics";
import type { DashboardNavVariant } from "@/components/organisms/dashboard/DashboardNavContent";

interface DashboardLayoutProps {
  children: React.ReactNode;
  titleKey: string;
  homeHref?: string;
  pageTitleKey?: string;
  navItems?: NavItem[];
  standaloneNav?: NavItem[];
  navGroups?: NavGroup[];
  navVariant?: DashboardNavVariant;
}

/**
 * قالب مشترک پنل‌های داشبورد
 */
export function DashboardLayout({
  children,
  titleKey,
  homeHref = "/",
  pageTitleKey,
  navItems,
  standaloneNav,
  navGroups,
  navVariant = "card",
}: DashboardLayoutProps) {
  const { t } = useLocale();

  return (
    <div
      className="dashboard-shell min-h-screen bg-gray-100 dark:bg-zinc-800 font-dana"
      style={
        {
          "--dashboard-sidebar-collapsed-height":
            getDashboardSidebarCollapsedHeightCss(),
        } as React.CSSProperties
      }
    >
      <SvgSprite />
      <DashboardMobileNav
        titleKey={titleKey}
        homeHref={homeHref}
        navItems={navItems}
        standaloneNav={standaloneNav}
        navGroups={navGroups}
        navVariant={navVariant}
      />
      <div className="container max-lg:pt-[calc(4rem+1.5rem)] py-6 md:py-10">
        <div className="flex flex-col lg:flex-row lg:items-start gap-6 lg:gap-8">
          <DashboardSidebar
            titleKey={titleKey}
            navItems={navItems}
            standaloneNav={standaloneNav}
            navGroups={navGroups}
            homeHref={homeHref}
            navVariant={navVariant}
          />
          <main className="flex-1 min-w-0 lg:min-h-0">
            {pageTitleKey && (
              <h1 className="text-2xl font-morabba-medium text-zinc-700 dark:text-white mb-6">
                {t(pageTitleKey)}
              </h1>
            )}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
