"use client";

import { useState } from "react";
import { usePasskey } from "@/features/auth/passkey/usePasskey";
import { AccountShell } from "@/features/account/AccountShell";
import { api, toApiError } from "@/lib/api/client";

/**
 * ورود بیومتریک (Passkey) — فعال‌سازی کلید عبور برای این دستگاه.
 * بک‌اند: POST /passkeys/register/options (هویت الزامی) → مرورگر → POST /passkeys/register
 */
export default function BiometricLoginPage() {
  const passkey = usePasskey();
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const activate = async () => {
    setErr(null);
    try {
      // options endpoint هویت (phone یا email) می‌خواهد — از پروفایل لاگین‌شده می‌گیریم
      const profile = await api.get("/user/profile").then((r) => r.data);
      const body = (profile?.data ?? profile) as Record<string, unknown>;
      const phone = (body?.phone as string) || undefined;
      const email = (body?.email as string) || undefined;
      const name = ((body?.first_name ?? body?.name) as string) || undefined;

      if (!phone && !email) {
        throw new Error("شماره همراه یا ایمیل حساب یافت نشد.");
      }

      await passkey.register({ phone, email, name });
      setOk(true);
      passkey.refreshCredentials();
    } catch (e) {
      setErr(toApiError(e).message || passkey.error || "ثبت کلید عبور ناموفق بود");
    }
  };

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">ورود بیومتریک</h1>

      <div className="max-w-lg space-y-4">
        {passkey.supported === false && (
          <p className="rounded-xl bg-surface-muted p-4 text-sm text-ink-muted">
            دستگاه یا مرورگر شما از ورود بیومتریک (کلید عبور) پشتیبانی نمی‌کند.
          </p>
        )}

        {passkey.supported === true && passkey.hasCredentials === true && (
          <div className="rounded-2xl border border-success/30 bg-success/5 p-4">
            <p className="text-sm font-bold text-ink">🔑 کلید عبور روی این دستگاه فعال است</p>
            <p className="mt-1 text-xs leading-5 text-ink-secondary">
              می‌توانی از صفحهٔ ورود، گزینهٔ «ورود با کلید عبور» را استفاده کنی. برای دستگاه‌های
              جدید، همین صفحه را در آن دستگاه باز کن و کلید جداگانه بساز.
            </p>
          </div>
        )}

        {passkey.supported === true && passkey.hasCredentials === false && (
          <div className="rounded-2xl border border-brand/30 bg-brand/5 p-5">
            <p className="text-base font-bold text-ink">🔒 فعال‌سازی ورود بیومتریک</p>
            <p className="mt-2 text-sm leading-6 text-ink-secondary">
              با فعال‌سازی، ورودهای بعدی فقط با اثر انگشت، چهره یا PIN همین دستگاه انجام
              می‌شود — بدون نیاز به کد پیامکی.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs leading-5 text-ink-secondary">
              <li>• کلید فقط روی همین دستگاه و همین مرورگر معتبر است.</li>
              <li>• کلید هرگز به سرور ما ارسال نمی‌شود؛ فقط بخش عمومی‌اش ذخیره می‌شود.</li>
              <li>• برای حذف، از تنظیمات مرورگر/دستگاه اقدام کن.</li>
            </ul>
            <button
              onClick={activate}
              disabled={passkey.isRegistering}
              className="mt-4 h-11 w-full rounded-xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
            >
              {passkey.isRegistering ? "..." : ok ? "✓ فعال شد" : "فعال‌سازی ورود بیومتریک"}
            </button>
          </div>
        )}

        {err && (
          <p className="rounded-xl bg-danger/10 p-3 text-xs text-danger">{err}</p>
        )}
      </div>
    </AccountShell>
  );
}
