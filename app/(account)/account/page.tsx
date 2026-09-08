"use client";

import Link from "next/link";
import { AccountShell } from "@/features/account/AccountShell";
import { usePasskey } from "@/features/auth/passkey/usePasskey";

/**
 * Account home per Figma «account»/«User-Detail»: profile summary cards
 * (orders, wallet, favorites shortcuts) + quick links + passkey devices teaser.
 */
export default function AccountPage() {
  const passkey = usePasskey();

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">حساب کاربری</h1>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { href: "/account/orders", icon: "📦", title: "سفارش‌ها", text: "پیگیری و مشاهده سفارش‌ها" },
          { href: "/account/wallet", icon: "💳", title: "کیف پول", text: "موجودی و تراکنش‌ها" },
          { href: "/account/favorites", icon: "💜", title: "علاقه‌مندی‌ها", text: "کالاهای نشان‌شده" },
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

      {/* quick links */}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {[
          ["/account/addresses", "📍", "آدرس‌های من"],
          ["/account/tickets", "💬", "تیکت‌های پشتیبانی"],
          ["/account/change-password", "🔑", "تغییر کلمه عبور"],
          ["/account/edit-profile", "✏️", "ویرایش اطلاعات"],
        ].map(([href, icon, label]) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-sm font-medium text-ink-secondary shadow-sm transition-colors hover:bg-surface-muted"
          >
            <span className="text-xl">{icon}</span>
            {label}
            <span className="mr-auto text-ink-faint">←</span>
          </Link>
        ))}
      </div>

      {/* passkey status */}
      <div className="mt-4 rounded-2xl bg-white p-5 shadow-sm">
        <p className="mb-1 text-sm font-bold text-ink">کلیدهای عبور (Passkey)</p>
        {passkey.supported === null ? (
          <p className="text-xs text-ink-muted">در حال بررسی دستگاه...</p>
        ) : passkey.supported ? (
          <p className="text-xs text-ink-secondary">
            دستگاه شما از کلید عبور پشتیبانی می‌کند — از بخش{" "}
            <Link href="/account/edit-profile" className="font-bold text-brand">
              ویرایش حساب
            </Link>{" "}
            فعالش کنید.
          </p>
        ) : (
          <p className="text-xs text-ink-muted">این دستگاه از Passkey پشتیبانی نمی‌کند.</p>
        )}
      </div>
    </AccountShell>
  );
}
