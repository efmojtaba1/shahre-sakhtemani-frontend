"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AccountShell } from "@/features/account/AccountShell";
import { usePasskey } from "@/features/auth/passkey/usePasskey";
import { api, setToken } from "@/lib/api/client";

/**
 * حساب کاربری — موبایل دقیقاً طبق «پنل کاربر.png» فیگما:
 * هدر (آواتار+موبایل+بستن) + لیست ردیفی آیکون‌دار + خروج قرمز پایین.
 * دسکتاپ همان کارت‌های قبلی حفظ شده.
 */

const MENU: { href: string; label: string; icon: React.ReactNode }[] = [
  {
    href: "/account/edit-profile",
    label: "ویرایش پروفایل",
    icon: <UserIcon />,
  },
  {
    href: "/account/change-password",
    label: "تغییر رمز عبور",
    icon: <LockIcon />,
  },
  { href: "/account/wallet", label: "کیف پول", icon: <WalletIcon /> },
  { href: "/account/pay-link", label: "لینک پرداخت", icon: <LinkIcon /> },
  { href: "/account/orders", label: "سفارش‌های من", icon: <OrdersIcon /> },
  { href: "/account/addresses", label: "آدرس‌های من", icon: <PinIcon /> },
  { href: "/account/tickets", label: "تیکت‌ها", icon: <ChatIcon /> },
];

/** ردیف پنل — بسته به نقش: ادمین «پنل مدیریت» (/admin)، بقیه «پنل فروش» (/supplier) */
const ADMIN_PANEL_ROW = {
  href: "/admin",
  label: "پنل مدیریت",
  icon: <ShopIcon />,
};
const SELLER_PANEL_ROW = {
  href: "/supplier",
  label: "پنل فروش",
  icon: <ShopIcon />,
};

export default function AccountPage() {
  const passkey = usePasskey();
  const router = useRouter();
  const [phone, setPhone] = useState<string>("");
  const [wallet, setWallet] = useState<number | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    api
      .get("/user/profile")
      .then((r) => {
        const d = r.data?.data ?? r.data;
        setPhone(d?.phone ?? d?.mobile ?? "");
        setWallet(
          typeof d?.wallet?.balance === "number" ? d.wallet.balance : null,
        );
        setIsAdmin(d?.is_admin === true);
      })
      .catch(() => {});
  }, []);

  // ردیف پنل — ادمین: «پنل مدیریت» به /admin؛ سایر کاربران: «پنل فروش» به /supplier
  const panelRow = isAdmin ? ADMIN_PANEL_ROW : SELLER_PANEL_ROW;
  const menu = [...MENU, panelRow];

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* ignore */
    }
    setToken(null);
    router.push("/");
  };

  return (
    <AccountShell>
      {/* ── موبایل: طرح فیگما ── */}
      <div className="md:hidden">
        {/* هدر: بستن + موبایل + آواتار */}
        <div className="mb-2 flex items-center justify-between border-b border-border-subtle pb-4">
          <button
            onClick={() => router.push("/")}
            aria-label="بستن"
            className="flex size-9 items-center justify-center text-ink-secondary"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-ink" dir="ltr">
              {phone || "—"}
            </span>
            <span className="flex size-11 items-center justify-center rounded-full bg-surface-lavender">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#5A5A76"
                strokeWidth="1.7"
              >
                <circle cx="12" cy="8" r="3.4" />
                <path d="M5 19.5c1.2-3 3.9-4.5 7-4.5s5.8 1.5 7 4.5" />
              </svg>
            </span>
          </div>
        </div>

        {/* ورود بیومتریک — لینک به صفحه وضعیت (کلیک، دیالوگ اثر انگشت باز نمی‌کند) */}
        <Link
          href="/account/biometric"
          className="mt-3 flex w-full items-center gap-3 rounded-xl bg-surface-lavender px-3 py-3.5"
        >
          <span className="min-w-0 flex-1 truncate text-right text-[15px] font-bold text-brand">
            ورود بیومتریک
          </span>
          <span className="shrink-0 text-brand">
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <path d="M12 11c0 3.5-.5 6-2 8.5" />
              <path d="M8.5 10.5a3.5 3.5 0 0 1 7 1c0 2.8-.4 5.5-1.6 8" />
              <path d="M5.5 9a6.5 6.5 0 0 1 13 .8" />
              <path d="M4.5 13.5c.4 2 .3 4-.5 6" />
              <path d="M19.5 13c.3 1.6.4 3.2.2 5" />
            </svg>
          </span>
        </Link>

        {/* لیست منو — آیکون سمت چپِ هر ردیف (طبق فیگما) */}
        <nav className="divide-y divide-border-subtle/60">
          {menu.map((m, i) => (
            <Link
              key={m.label}
              href={m.href}
              className={`flex items-center gap-3 px-2 py-3.5 ${
                i === 0 ? "mt-3 rounded-xl bg-brand/10" : ""
              }`}
            >
              <span className="min-w-0 flex-1 truncate text-right text-[15px] text-ink">
                {m.label}
                {m.label === "کیف پول" && wallet !== null && (
                  <span className="ms-2 text-xs text-ink-secondary">
                    ( موجودی {wallet.toLocaleString("fa-IR")} تومان )
                  </span>
                )}
              </span>
              <span className="shrink-0 text-ink-secondary">{m.icon}</span>
            </Link>
          ))}
        </nav>

        {/* خروج */}
        <button
          onClick={logout}
          className="mt-4 flex w-full items-center justify-end gap-2 border-t border-border-subtle px-2 pt-5 text-[15px] text-danger"
        >
          خروج
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14l5-5-5-5m5 5H9" />
          </svg>
        </button>
      </div>

      {/* ── دسکتاپ: کارت‌های قبلی ── */}
      <div className="hidden md:block">
        <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">
          حساب کاربری
        </h1>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              href: "/account/orders",
              icon: "📦",
              title: "سفارش‌ها",
              text: "پیگیری و مشاهده سفارش‌ها",
            },
            {
              href: "/account/wallet",
              icon: "💳",
              title: "کیف پول",
              text: "موجودی و تراکنش‌ها",
            },
            {
              href: "/account/favorites",
              icon: "💜",
              title: "علاقه‌مندی‌ها",
              text: "کالاهای نشان‌شده",
            },
          ].map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="flex flex-col items-center gap-2 rounded-2xl bg-white p-6 text-center shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow hover:shadow-lg"
            >
              <span className="text-4xl">{c.icon}</span>
              <p className="font-bold text-ink">{c.title}</p>
              <p className="text-xs text-ink-secondary">{c.text}</p>
            </Link>
          ))}
        </div>

        {/* لینک‌ها — هماهنگ با موبایل (همان MENU) + ورود بیومتریک */}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Link
            href="/account/biometric"
            className="flex items-center gap-3 rounded-2xl bg-brand/10 px-5 py-4 text-sm font-bold text-brand shadow-sm transition-colors hover:bg-brand/15"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <path d="M12 11c0 3.5-.5 6-2 8.5" />
              <path d="M8.5 10.5a3.5 3.5 0 0 1 7 1c0 2.8-.4 5.5-1.6 8" />
              <path d="M5.5 9a6.5 6.5 0 0 1 13 .8" />
              <path d="M4.5 13.5c.4 2 .3 4-.5 6" />
              <path d="M19.5 13c.3 1.6.4 3.2.2 5" />
            </svg>
            ورود بیومتریک
          </Link>
          {menu.map((m) => (
            <Link
              key={m.label}
              href={m.href}
              className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-sm font-medium text-ink-secondary shadow-sm transition-colors hover:bg-surface-muted"
            >
              <span className="text-brand">{m.icon}</span>
              {m.label}
              <span className="mr-auto text-ink-faint">←</span>
            </Link>
          ))}
        </div>

        <div className="mt-4 rounded-2xl bg-white p-5 shadow-sm">
          <p className="mb-1 text-sm font-bold text-ink">
            کلیدهای عبور (Passkey)
          </p>
          {passkey.supported === null ? (
            <p className="text-xs text-ink-muted">در حال بررسی دستگاه...</p>
          ) : passkey.supported ? (
            <p className="text-xs text-ink-secondary">
              دستگاه شما از کلید عبور پشتیبانی می‌کند — از بخش{" "}
              <Link
                href="/account/edit-profile"
                className="font-bold text-brand"
              >
                ویرایش حساب
              </Link>{" "}
              فعالش کنید.
            </p>
          ) : (
            <p className="text-xs text-ink-muted">
              این دستگاه از Passkey پشتیبانی نمی‌کند.
            </p>
          )}
        </div>
      </div>
    </AccountShell>
  );
}

/* ── آیکون‌های خطی (Iconly-style) ── */
function UserIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 19.5c1.2-3 3.9-4.5 7-4.5s5.8 1.5 7 4.5" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <rect x="5" y="10" width="14" height="10" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
function WalletIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <rect x="3" y="6" width="18" height="13" rx="3" />
      <path d="M3 10h18M7 15h4" />
    </svg>
  );
}
function LinkIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.5 1.5" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5" />
    </svg>
  );
}
function OrdersIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 13h8M8 17h5" />
    </svg>
  );
}
function PinIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}
function HeartIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M12 20s-7.5-4.8-9.3-9A5 5 0 0 1 12 6.6 5 5 0 0 1 21.3 11c-1.8 4.2-9.3 9-9.3 9z" />
    </svg>
  );
}
function ShopIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M4 10l1-5h14l1 5M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9M4 10h16M10 20v-5h4v5" />
    </svg>
  );
}
function ChatIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M21 12a8 8 0 0 1-11.6 7.2L4 21l1.8-5.4A8 8 0 1 1 21 12z" />
    </svg>
  );
}
function MailIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3 8l9 6 9-6" />
    </svg>
  );
}
