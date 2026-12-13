"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ADMIN_NAV_GROUPS,
  ADMIN_STANDALONE_NAV,
  findActiveGroupId,
  isAdminNavActive,
  type NavItem,
} from "@/config/admin-nav";
import {
  SUPPLIER_NAV_GROUPS,
  SUPPLIER_STANDALONE_NAV,
  findActiveSupplierGroupId,
  isSupplierNavActive,
} from "@/config/supplier-nav";
import { CustomerSupportIcon } from "@/components/atoms/icons/CustomerSupportIcon";
import { useTheme } from "@/hooks/useTheme";
import { api, clearAuth } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/**
 * سایدبار پنل ادمین — الگوی Coffeshop DashboardSidebar/NavContent:
 * دارک/لایت · گروه‌های بازشو با اسکرول داخلی · ارتفاع ثابت sticky · گروه فعال خودکار باز.
 */
function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm cursor-pointer transition-all",
        active
          ? "bg-brand/15 font-bold text-brand dark:bg-brand/20 dark:text-white"
          : "text-ink-secondary hover:bg-surface-muted hover:text-ink dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white",
      )}
    >
      <span aria-hidden className="flex w-5 shrink-0 items-center justify-center">
        {item.iconId === "customer-support" ? (
          <CustomerSupportIcon className="h-5 w-5" />
        ) : (
          item.icon
        )}
      </span>
      {/* برچسب هرگز بریده نمی‌شود؛ اگر از عرض ستون بیشتر بود در دو خط کامل می‌آید */}
      <span className="min-w-0 flex-1 whitespace-normal break-words text-start leading-snug">
        {item.label}
      </span>
    </Link>
  );
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  // پنل تامین‌کننده همان شل ادمین است اما ناوبری دامنه‌دار خودش را دارد؛
  // هیچ لینک سراسری ادمین نباید در سایدبار فروشنده دیده شود.
  const isSupplierArea = pathname.startsWith("/supplier");
  const standaloneNav = isSupplierArea
    ? SUPPLIER_STANDALONE_NAV
    : ADMIN_STANDALONE_NAV;
  const navGroups = isSupplierArea ? SUPPLIER_NAV_GROUPS : ADMIN_NAV_GROUPS;
  const isNavActive = isSupplierArea ? isSupplierNavActive : isAdminNavActive;
  const activeGroupId = isSupplierArea
    ? findActiveSupplierGroupId(pathname)
    : findActiveGroupId(pathname);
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

  /** گروه باز به بالای ناحیه اسکرول بیاید تا زیرمنوها دیده شوند */
  useEffect(() => {
    if (!openGroupId) return;
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const nav = navRef.current;
        const el = groupRefs.current.get(openGroupId);
        if (!nav || !el) return;
        const navTop = nav.getBoundingClientRect().top;
        const elTop = el.getBoundingClientRect().top;
        nav.scrollTo({ top: Math.max(0, nav.scrollTop + (elTop - navTop)), behavior: "smooth" });
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [openGroupId]);

  return (
    <nav
      ref={navRef}
      className="admin-sidebar-nav min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden overscroll-contain"
    >
      {standaloneNav.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          active={isNavActive(pathname, item.href)}
          onNavigate={onNavigate}
        />
      ))}

      {navGroups.map((group) => {
        const isOpen = openGroupId === group.id;
        const isActiveGroup = activeGroupId === group.id;
        return (
          <div
            key={group.id}
            ref={(el) => {
              if (el) groupRefs.current.set(group.id, el);
              else groupRefs.current.delete(group.id);
            }}
          >
            <button
              type="button"
              onClick={() => setOpenGroupId(isOpen ? null : group.id)}
              aria-expanded={isOpen}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all",
                isActiveGroup || isOpen
                  ? "bg-brand/10 font-bold text-brand dark:bg-white/10 dark:text-white"
                  : "text-ink-secondary hover:bg-surface-muted hover:text-ink dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white",
              )}
            >
              <span aria-hidden className="w-5 shrink-0 text-center">{group.icon}</span>
              <span className="min-w-0 flex-1 whitespace-normal break-words text-start leading-snug">
                {group.label}
              </span>
              <svg
                className={cn("h-3.5 w-3.5 shrink-0 transition-transform", isOpen && "rotate-180")}
                viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {/* زیرمنو */}
            <div
              className={cn(
                "relative mr-[calc(1.375rem_-_1px)] space-y-0.5 border-r border-border-subtle pr-2 dark:border-white/10",
                isOpen ? "mt-1 block" : "hidden",
              )}
            >
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={isNavActive(pathname, item.href)}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

const SHELL =
  "rounded-2xl border border-border-subtle bg-white shadow-[0_2px_14px_rgba(0,0,0,0.06)] dark:border-white/10 dark:bg-zinc-900 dark:shadow-[0_2px_14px_rgba(0,0,0,0.35)]";

export function AdminSidebar({ title = "پنل مدیریت" }: { title?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const brandHref = pathname.startsWith("/supplier") ? "/supplier" : "/admin";
  const { dark, toggle } = useTheme();

  return (
    <aside className="hidden lg:block w-full shrink-0 lg:w-[268px] lg:self-start">
      <div
        className={cn(
          SHELL,
          "dashboard-sidebar-shell lg:sticky lg:top-10 flex h-[calc(100dvh-5rem)] max-h-[calc(100dvh-5rem)] flex-col p-3",
        )}
      >
        <Link
          href={brandHref}
          className="mb-3 flex shrink-0 items-center gap-2 px-2"
        >
          <span aria-hidden className="text-xl">🏗️</span>
          <span className="min-w-0 truncate whitespace-nowrap font-bold text-ink dark:text-white">{title}</span>
          <button
            type="button"
            onClick={async (e) => {
              e.preventDefault();
              e.stopPropagation();
              try { await api.post("/auth/logout"); } catch { /* ignore */ }
              clearAuth();
              router.push("/login");
            }}
            title="خروج از پنل"
            aria-label="خروج از پنل مدیریت"
            className="ms-auto inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger/15 text-danger transition-colors hover:bg-danger/25 dark:bg-red-500/15 dark:text-red-400 dark:hover:bg-red-500/25"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4m7 14l5-5-5-5m5 5H9" />
            </svg>
          </button>
        </Link>

        <NavContent />

        {/* theme switch + بازگشت به سایت — زیر جداکننده */}
        <div className="mt-auto flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle pt-3 dark:border-white/10">
          <button
            type="button"
            onClick={toggle}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
          >
            <span aria-hidden>{dark ? "☀️" : "🌙"}</span>
            {dark ? "تم روشن" : "تم دارک"}
          </button>
          <Link
            href="/"
            className="rounded-xl px-3 py-2 text-xs text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
          >
            بازگشت به سایت
          </Link>
        </div>
      </div>
    </aside>
  );
}

/** نسخه موبایل: هدر + دراور تمام‌صفحه با همان NavContent */
export function AdminMobileNav({ title = "پنل مدیریت" }: { title?: string }) {
  const [open, setOpen] = useState(false);
  const { dark, toggle } = useTheme();

  return (
    <div className="lg:hidden">
      <header className={cn(SHELL, "fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between px-4 py-3")}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="باز کردن منو"
          className="rounded-lg p-1.5 text-ink-secondary transition-colors hover:bg-surface-muted dark:text-zinc-300 dark:hover:bg-white/10"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <span className="font-bold text-ink dark:text-white">{title}</span>
        <button
          type="button"
          onClick={toggle}
          aria-label="تغییر تم"
          className="rounded-lg p-1.5 text-ink-secondary transition-colors hover:bg-surface-muted dark:text-zinc-300 dark:hover:bg-white/10"
        >
          {dark ? "☀️" : "🌙"}
        </button>
      </header>
      {/* جایگاه‌دار نوار فیکس — ارتفاع نوار (h-14) را در جریان سند نگه می‌دارد */}
      <div className="h-14" aria-hidden />

      {open && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal>
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className={cn(SHELL, "relative flex h-full w-72 flex-col p-3")}>
            <div className="mb-3 flex items-center justify-between px-2">
              <span className="font-bold text-ink dark:text-white">🏗️ {title}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن منو"
                className="rounded-lg p-1.5 text-ink-secondary transition-colors hover:bg-surface-muted dark:text-zinc-300 dark:hover:bg-white/10"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <NavContent onNavigate={() => setOpen(false)} />
            {/* theme switch + بازگشت به سایت — مثل فوتر سایدبار دسکتاپ */}
            <div className="mt-3 flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle pt-3 dark:border-white/10">
              <button
                type="button"
                onClick={toggle}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
              >
                <span aria-hidden>{dark ? "☀️" : "🌙"}</span>
                {dark ? "تم روشن" : "تم دارک"}
              </button>
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2 text-xs text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
              >
                بازگشت به سایت
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
