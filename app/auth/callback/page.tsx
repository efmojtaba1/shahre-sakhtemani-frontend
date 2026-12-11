"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { setToken } from "@/lib/api/client";

/**
 * بازگشت از OAuth گوگل.
 * توکن در fragment (#token=...) می‌آید تا در Referer، تاریخچه و لاگ سرور نیفتد؛
 * پارامتر query فقط برای سازگاری با نسخه قدیمی بک‌اند پذیرفته می‌شود.
 */
function CallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const oauthError = params.get("error");
  const queryToken = params.get("token");

  useEffect(() => {
    if (oauthError) return;
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const hashToken = hash.startsWith("#token=")
      ? decodeURIComponent(hash.slice("#token=".length))
      : null;
    const token = hashToken ?? queryToken;
    if (!token) {
      router.replace("/login");
      return;
    }
    if (hashToken) {
      // توکن را از نوار آدرس پاک کن تا در history مرورگر نماند
      window.history.replaceState(null, "", window.location.pathname);
    }
    setToken(token);
    const stored =
      typeof window !== "undefined"
        ? sessionStorage.getItem("login_redirect")
        : null;
    const target =
      stored && stored.startsWith("/") && !stored.startsWith("//")
        ? stored
        : "/";
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("login_redirect");
    }
    router.replace(target);
  }, [oauthError, queryToken, router]);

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
