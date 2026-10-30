"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import type { NavGroup, NavItem } from "@/config/dashboard-nav";

/** مرکز آیکون w-5 داخل دکمهٔ گروه با padding افقی px-3 — همان فاصله برای تورفتگی ساب‌منو */
const NAV_GROUP_SUBMENU_CLASS =
  "relative mt-1 space-y-0.5 ms-[calc(0.75rem+0.625rem-1px)] ps-2";

/** فقط وقتی مسیر دقیقاً یا زیرمجموعهٔ این لینک است — بدون تداخل با خواهر */
export function isDashboardNavActive(
  pathname: string,
  href: string,
  allHrefs: string[]
) {
  if (pathname === href) return true;
  if (!pathname.startsWith(`${href}/`)) return false;
  const hasMoreSpecific = allHrefs.some(
    (other) =>
      other !== href &&
      other.length > href.length &&
      (pathname === other || pathname.startsWith(`${other}/`))
  );
  return !hasMoreSpecific;
}

export type DashboardNavVariant = "card" | "linear";

function NavLink({
  item,
  active,
  nested = false,
  padClass = "py-1.5",
  onNavigate,
  variant = "card",
}: {
  item: NavItem;
  active: boolean;
  nested?: boolean;
  padClass?: string;
  onNavigate?: () => void;
  variant?: DashboardNavVariant;
}) {
  const { t } = useLocale();

  const linearClass = active
    ? "ring-2 ring-orange-300/45 text-orange-300"
    : "ring-1 ring-gray-200 text-zinc-600 hover:ring-orange-300/35 dark:ring-white/15 dark:text-gray-300";
  const cardClass = active
    ? "bg-orange-300/20 text-orange-300"
    : "text-zinc-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800";

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={`flex items-center gap-3 rounded-xl text-sm font-dana cursor-pointer transition-all ${
        nested ? `px-2 ${padClass}` : `px-3 ${padClass}`
      } ${variant === "linear" ? linearClass : cardClass}`}
    >
      <Icon name={item.icon} className="w-5 h-5 shrink-0" />
      <span className="min-w-0 flex-1 truncate whitespace-nowrap text-start">
        {t(item.labelKey)}
      </span>
    </Link>
  );
}

export interface DashboardNavContentProps {
  navItems?: NavItem[];
  standaloneNav?: NavItem[];
  navGroups?: NavGroup[];
  onNavigate?: () => void;
  navClassName?: string;
  logoutClassName?: string;
  variant?: DashboardNavVariant;
}

/**
 * لینک‌های ناوبری مشترک سایدبار و دراور موبایل داشبورد
 */
export function DashboardNavContent({
  navItems,
  standaloneNav,
  navGroups,
  onNavigate,
  navClassName = "dashboard-sidebar-nav min-h-0 flex-1 overflow-y-auto overflow-x-hidden lg:overscroll-contain space-y-1",
  logoutClassName,
  variant = "card",
}: DashboardNavContentProps) {
  const pathname = usePathname();
  const { t } = useLocale();
  const { logout } = useAuth();
  const router = useRouter();

  const allHrefs = useMemo(
    () => [
      ...(standaloneNav?.map((i) => i.href) ?? []),
      ...(navGroups?.flatMap((g) => g.items.map((i) => i.href)) ?? []),
      ...(navItems?.map((i) => i.href) ?? []),
    ],
    [standaloneNav, navGroups, navItems]
  );

  const activeGroupId = useMemo(() => {
    if (!navGroups) return null;
    for (const group of navGroups) {
      if (
        group.items.some((item) =>
          isDashboardNavActive(pathname, item.href, allHrefs)
        )
      ) {
        return group.id;
      }
    }
    return null;
  }, [navGroups, pathname, allHrefs]);

  // گروه فعال خودکار باز می‌ماند — همگام‌سازی در فاز رندر (جایگزین effect قبلی)
  const [openGroupId, setOpenGroupId] = useState<string | null>(activeGroupId);
  const [prevNavSync, setPrevNavSync] = useState({ pathname, activeGroupId });
  if (
    prevNavSync.pathname !== pathname ||
    prevNavSync.activeGroupId !== activeGroupId
  ) {
    setPrevNavSync({ pathname, activeGroupId });
    setOpenGroupId(activeGroupId);
  }
  const navRef = useRef<HTMLElement>(null);
  const groupRefs = useRef(new Map<string, HTMLDivElement>());

  /** گروه بازشده به بالای ناحیه اسکرول منو برود تا ساب‌منوها دیده شوند */
  useEffect(() => {
    if (!openGroupId) return;

    const scrollGroupIntoView = () => {
      const nav = navRef.current;
      const groupEl = groupRefs.current.get(openGroupId);
      if (!nav || !groupEl) return;

      const navTop = nav.getBoundingClientRect().top;
      const groupTop = groupEl.getBoundingClientRect().top;
      const nextTop = nav.scrollTop + (groupTop - navTop);

      nav.scrollTo({
        top: Math.max(0, nextTop),
        behavior: "smooth",
      });
    };

    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(scrollGroupIntoView);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [openGroupId]);

  const toggleGroup = (id: string) => {
    setOpenGroupId((prev) => (prev === id ? null : id));
  };

  const flatItems = navItems ?? [];
  const topItems = standaloneNav ?? [];
  const allGroupsCollapsed = Boolean(navGroups?.length) && openGroupId === null;
  const navCompactClass =
    variant === "linear"
      ? "flex flex-col gap-2"
      : allGroupsCollapsed
        ? "flex flex-col gap-px"
        : "space-y-1";
  const navItemPadClass = allGroupsCollapsed ? "py-1" : "py-1.5";
  const resolvedLogoutClassName = logoutClassName ?? (allGroupsCollapsed ? "mt-3" : "mt-6");

  return (
    <>
      <nav ref={navRef} className={`${navClassName} ${navCompactClass}`}>
        {topItems.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={isDashboardNavActive(pathname, item.href, allHrefs)}
            padClass={navItemPadClass}
            onNavigate={onNavigate}
            variant={variant}
          />
        ))}

        {navGroups?.map((group) => {
          const isOpen = openGroupId === group.id;
          const highlightGroupHeader =
            isOpen ||
            (activeGroupId === group.id && openGroupId === null);

          return (
            <div
              key={group.id}
              ref={(el) => {
                if (el) groupRefs.current.set(group.id, el);
                else groupRefs.current.delete(group.id);
              }}
              className={allGroupsCollapsed ? "" : "pt-1"}
            >
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 text-sm font-dana cursor-pointer transition-all ${navItemPadClass} ${
                  variant === "linear"
                    ? highlightGroupHeader
                      ? "ring-2 ring-orange-300/45 text-orange-300"
                      : "ring-1 ring-gray-200 text-zinc-600 hover:ring-orange-300/35 dark:ring-white/15 dark:text-gray-300"
                    : highlightGroupHeader
                      ? "text-orange-300"
                      : "text-zinc-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800"
                }`}
                aria-expanded={isOpen}
              >
                <Icon name={group.icon} className="w-5 h-5 shrink-0" />
                <span className="min-w-0 flex-1 truncate whitespace-nowrap text-start">
                  {t(group.labelKey)}
                </span>
                <Icon
                  name="chevron-down-mini"
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className={NAV_GROUP_SUBMENU_CLASS}>
                  <span
                    className="pointer-events-none absolute top-0 bottom-0 start-0 w-0.5 rounded-full bg-orange-300/20"
                    aria-hidden
                  />
                  {group.items.map((item) => (
                    <NavLink
                      key={item.href}
                      item={item}
                      nested
                      active={isDashboardNavActive(pathname, item.href, allHrefs)}
                      padClass={navItemPadClass}
                      onNavigate={onNavigate}
                      variant={variant}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {flatItems.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            active={isDashboardNavActive(pathname, item.href, allHrefs)}
            padClass={navItemPadClass}
            onNavigate={onNavigate}
            variant={variant}
          />
        ))}
      </nav>

      <button
        type="button"
        onClick={async () => {
          await logout();
          router.push("/"); // خروج از پنل کاربری → صفحه اصلی فروشگاه
        }}
        className={`flex shrink-0 items-center gap-2 px-3 py-1.5 text-sm font-dana cursor-pointer rounded-xl w-full ${resolvedLogoutClassName} ${
          variant === "linear"
            ? "text-red-500 ring-1 ring-gray-200 hover:ring-red-300/40 dark:ring-white/15"
            : "text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
        }`}
      >
        <Icon name="arrow-right-start-on-rectangle" className="w-5 h-5 shrink-0" />
        <span className="min-w-0 flex-1 truncate whitespace-nowrap text-start">
          {t("auth.logout")}
        </span>
      </button>
    </>
  );
}
