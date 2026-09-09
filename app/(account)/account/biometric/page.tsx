"use client";

import { useState } from "react";
import { usePasskey } from "@/features/auth/passkey/usePasskey";
import { AccountShell } from "@/features/account/AccountShell";
import { api, toApiError } from "@/lib/api/client";

/**
 * ورود بیومتریک (Passkey) — فعال‌سازی کلید عبور برای «این دستگاه».
 * توجه: /passkeys/my کلیدهای «حساب کاربری» را برمی‌گرداند (هر دستگاهی)؛
 * تشخیص «همین دستگاه» سمت سرور ممکن نیست — کلید در دستگاه ساخته و فقط کلید عمومی‌اش ذخیره می‌شود.
 * بنابراین دکمهٔ فعال‌سازی همیشه در دسترس است؛ excludeCredentials بک‌اند جلوی کلید تکراری را می‌گیرد.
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

  const alreadyHasSomeKey = passkey.hasCredentials === true;

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">ورود بیومتریک</h1>

      <div className="max-w-lg space-y-4">
        {passkey.supported === false && (
          <p className="rounded-xl bg-surface-muted p-4 text-sm text-ink-muted">
            دستگاه یا مرورگر شما از ورود بیومتریک (کلید عبور) پشتیبانی نمی‌کند.
          </p>
        )}

        {passkey.supported === true && alreadyHasSomeKey && (
          <div className="rounded-2xl border border-success/30 bg-success/5 p-4">
            <p className="text-sm font-bold text-ink">🔑 حساب شما کلید عبور ثبت‌شده دارد</p>
            <p className="mt-1 text-xs leading-5 text-ink-secondary">
              حداقل یک کلید عبور برای حساب شما ساخته شده (روی این یا دستگاه دیگری).
              کلیدها بین دستگاه‌ها فقط در صورت انتخاب ذخیره در اکانت گوگل/اپل همگام می‌شوند.
            </p>
          </div>
        )}

        {passkey.supported === true && (
          <div className="rounded-2xl border border-brand/30 bg-brand/5 p-5">
            <p className="text-base font-bold text-ink">
              {ok ? "✅ کلید عبور این دستگاه ساخته شد" : "🔓 ساخت کلید عبور برای این دستگاه"}
            </p>
            <p className="mt-2 text-sm leading-6 text-ink-secondary">
              {ok
                ? "حالا از صفحهٔ ورود، گزینهٔ «ورود با کلید عبور» روی همین دستگاه کار می‌کند."
                : "برای ورود سریع با اثر انگشت، چهره یا PIN روی همین دستگاه/مرورگر، یک کلید عبور جدید بساز. اگر قبلاً روی دستگاه دیگری کلید ساخته‌ای، این کلید مستقل است."}
            </p>
            <ul className="mt-3 space-y-1.5 text-xs leading-5 text-ink-secondary">
              <li>• هر دستگاه/مرورگر باید کلید مخصوص خودش را داشته باشد.</li>
              <li>• اگر موقع ذخیره گزینهٔ «حفظ در اکانت گوگل/اپل» را انتخاب کنی، کلید بین دستگاه‌هایت همگام می‌شود.</li>
              <li>• کلید هرگز کامل به سرور ما ارسال نمی‌شود؛ فقط بخش عمومی‌اش ذخیره می‌شود.</li>
            </ul>
            <button
              onClick={activate}
              disabled={passkey.isRegistering}
              className="mt-4 h-11 w-full rounded-xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
            >
              {passkey.isRegistering ? "..." : ok ? "ساخت کلید دیگر" : "فعال‌سازی برای این دستگاه"}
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
