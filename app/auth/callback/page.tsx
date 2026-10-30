"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { setToken } from "@/lib/api/client";

/**
 * بازگشت از OAuth گوگل — بک‌اند به اینجا با ?token=... هدایت می‌کند
 * (GoogleAuthController → {FRONTEND_URL}/auth/callback?token=...)
 * توکن را در localStorage می‌گذارد و به صفحه اصلی می‌رود.
 */
function CallbackInner() {
  const router = useRouter();
  const params = useSearchParams();

  // خطای OAuth/پارامتر ناقص مستقیماً از پارامترهای URL مشتق می‌شود (بجای setState همگام در effect)
  const token = params.get("token");
  const oauthError = params.get("error");
  const error =
    oauthError || !token
      ? oauthError === "google_auth_failed"
        ? "ورود با گوگل ناموفق بود."
        : "پارامترهای ورود ناقص است."
      : null;

  useEffect(() => {
    if (oauthError || !token) return;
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
  }, [params, router, token, oauthError]);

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
