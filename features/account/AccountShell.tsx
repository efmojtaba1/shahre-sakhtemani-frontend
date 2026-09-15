"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/AuthProvider";
import { useTheme } from "@/hooks/useTheme";

/**
 * Account panel shell per Figma account frames + ایده صفحات reference:
 * right sidebar (RTL) — wallet gradient card on top, menu items, خروج at bottom.
 * Mobile: horizontal scrollable tab bar under the header.
 */

const MENU: { href: string; label: string; icon: React.ReactNode }[] = [
  { href: "/account", label: "حساب کاربری", icon: <UserIcon /> },
  { href: "/account/edit-profile", label: "ویرایش حساب", icon: <EditIcon /> },
  { href: "/account/biometric", label: "ورود بیومتریک", icon: <FingerprintIcon /> },
  { href: "/account/change-password", label: "تغییر کلمه عبور", icon: <LockIcon /> },
  { href: "/account/wallet", label: "کیف پول", icon: <WalletIcon /> },
  { href: "/account/orders", label: "سفارش‌ها", icon: <OrdersIcon /> },
  { href: "/account/addresses", label: "آدرس‌ها", icon: <PinIcon /> },
  { href: "/account/favorites", label: "علاقه‌مندی‌ها", icon: <HeartIcon /> },
  { href: "/account/tickets", label: "تیکت‌ها", icon: <ChatIcon /> },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="account-panel min-h-dvh bg-surface-muted">
      {/* site header (same navy bar) */}
      <SiteBar />

      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 lg:flex-row">
        {/* ── sidebar (right) ── */}
        <aside className="shrink-0 lg:w-64">
          {/* desktop menu */}
          <nav className="hidden flex-col rounded-2xl bg-white py-2 shadow-[0_2px_10px_rgba(48,48,66,0.05)] dark:bg-zinc-800 lg:flex">
            {MENU.map((m) => (
              <SidebarItem key={m.href} {...m} active={pathname === m.href} />
            ))}
            <div className="mx-4 my-2 border-t border-border-subtle/60 dark:border-white/10" />
            <LogoutButton />
            <ThemeAndBackRow />
          </nav>

          {/* mobile tab rail */}
          <nav className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
            {MENU.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold",
                  pathname === m.href
                    ? "bg-brand text-white"
                    : "bg-white text-ink-secondary shadow-sm",
                )}
              >
                <span className="size-4 shrink-0">{m.icon}</span>
                {m.label}
              </Link>
            ))}
            <LogoutButton variant="chip" />
            <ThemeChip />
          </nav>
        </aside>

        {/* ── content ── */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

/** ردیف «تم دارک + بازگشت به فروشگاه» — دقیقاً مثل انتهای سایدبار پنل ادمین */
function ThemeAndBackRow() {
  const { dark, toggle } = useTheme();
  return (
    <div className="mt-auto flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle px-3 pb-1 pt-3 dark:border-white/10">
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
        بازگشت به فروشگاه
      </Link>
    </div>
  );
}

/** نسخه چیپ (نوار موبایل) */
function ThemeChip() {
  const { dark, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-ink-secondary shadow-sm dark:bg-zinc-800 dark:text-zinc-300"
    >
      <span aria-hidden>{dark ? "☀️" : "🌙"}</span>
      {dark ? "تم روشن" : "تم دارک"}
    </button>
  );
}

function SidebarItem({
  href,
  label,
  icon,
  active,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center justify-between px-5 py-3 text-sm transition-colors",
        active
          ? "bg-brand/10 font-bold text-brand"
          : "text-ink-secondary hover:bg-surface-muted",
      )}
    >
      <span className="size-5">{icon}</span>
      {label}
    </Link>
  );
}

/** خروج: فراخوانی /auth/logout + پاک‌کردن توکن/کش + ریدایرکت به صفحهٔ ورود */
function LogoutButton({ variant = "sidebar" }: { variant?: "sidebar" | "chip" }) {
  const router = useRouter();
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleLogout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await logout();
    } finally {
      router.push("/");
      router.refresh();
    }
  };

  if (variant === "chip") {
    return (
      <button
        onClick={handleLogout}
        disabled={busy}
        className="flex shrink-0 items-center gap-1.5 rounded-full bg-danger/10 px-4 py-2 text-xs font-bold text-danger disabled:opacity-60"
      >
        <PowerIcon />
        {busy ? "..." : "خروج"}
      </button>
    );
  }

  return (
    <button
      onClick={handleLogout}
      disabled={busy}
      className="flex w-full items-center gap-3 px-5 py-3 text-sm font-bold text-danger hover:bg-danger/5 disabled:opacity-60"
    >
      <PowerIcon />
      {busy ? "در حال خروج..." : "خروج از حساب کاربری"}
    </button>
  );
}

function SiteBar() {
  return (
    <header className="sticky top-0 z-40 bg-gradient-to-b from-header-from to-header-to text-white">
      <div className="md:mx-auto md:max-w-[1440px] px-4 pb-3 pt-3 md:pb-4 md:pt-4">
        <div className="flex items-center justify-between">
          <Link href="/account" className="font-display text-lg md:text-3xl">
            شهر ساختمانی
          </Link>
          <Link href="/" className="text-xs text-white/90 hover:text-white md:text-sm">
            بازگشت به فروشگاه ←
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ── inline icons ── */
function UserIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="8" r="4" /><path d="M4 20c.8-4 4-6 8-6s7.2 2 8 6" /></svg>;
}
function EditIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M17 3l4 4L8 20l-5 1 1-5L17 3z" /></svg>;
}
function LockIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></svg>;
}
function WalletIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M16 12h3M3 10h18" /></svg>;
}
function OrdersIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M6 7h12l1.2 12.2a1.8 1.8 0 01-1.8 1.8H6.6a1.8 1.8 0 01-1.8-1.8L6 7z" /><path d="M9 9V6a3 3 0 016 0v3" /></svg>;
}
function PinIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 21s7-6.1 7-11a7 7 0 10-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>;
}
function HeartIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 20.5s-7.5-4.7-9.3-9.4C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.6-1.8 4.7-9.3 9.4-9.3 9.4z" /></svg>;
}
function ChatIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M21 12a8 8 0 01-8 8H4l2-3a8 8 0 1115-5z" /></svg>;
}
function PowerIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 3v8" /><path d="M6.3 6.3a8 8 0 1011.4 0" /></svg>;
}
function FingerprintIcon() {
  return <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 11a4 4 0 014 4c0 2-.5 4-1.5 5.5" /><path d="M8.5 20.5C8 19 8 17.5 8 15a4 4 0 014-4" /><path d="M12 21c-.6-1.6-1-3.4-1-6" /><path d="M5 9a7 7 0 0114 0v2c0 2.6-.3 5.2-1 7.5" /><path d="M4 15c0-1 .1-2 .4-3" /><path d="M15.5 5.6A7 7 0 005.6 7" /></svg>;
}
