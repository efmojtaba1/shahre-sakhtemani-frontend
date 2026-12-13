"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { markAuthed } from "@/lib/api/client";
import { resolveClientPostLoginPath } from "@/lib/auth/post-login-redirect-client";
import { getQueryClient } from "@/lib/query/client";

/**
 * بازگشت از OAuth گوگل.
 * بک‌اند کوکی httpOnly نشست را ست می‌کند و کاربر را به این صفحه می‌فرستد؛
 * توکنی در URL لازم نیست (پاک‌سازی legacy #token= برای نبودن در history).
 */
function CallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const oauthError = params.get("error");

  useEffect(() => {
    if (oauthError) return;
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    if (hash.startsWith("#token=")) {
      // لینک legacy: توکن را از نوار آدرس پاک کن تا در history مرورگر نماند
      window.history.replaceState(null, "", window.location.pathname);
    }
    markAuthed();
    getQueryClient().clear();
    const stored =
      typeof window !== "undefined"
        ? sessionStorage.getItem("login_redirect")
        : null;
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("login_redirect");
    }
    // اگر نام/نام‌خانوادگی ناقص باشد (مثلاً نام تک‌کلمه‌ای گوگل) اول فرم تکمیل
    void resolveClientPostLoginPath(stored).then((target) => router.replace(target));
  }, [oauthError, router]);

  const error = oauthError
    ? oauthError === "google_auth_failed"
      ? "ورود با گوگل ناموفق بود."
      : "درخواست ورود نامعتبر است."
    : null;

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
      {error ? (
        <>
          <p className="text-sm font-bold text-[var(--color-danger)]">{error}</p>
          <a href="/login" className="text-sm text-[var(--color-brand)] underline">
            بازگشت به ورود
          </a>
        </>
      ) : (
        <p className="text-sm text-[var(--color-ink-secondary)]">در حال ورود…</p>
      )}
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<p className="p-6 text-center text-sm">…</p>}>
      <CallbackInner />
    </Suspense>
  );
}
