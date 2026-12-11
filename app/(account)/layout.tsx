"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthed } from "@/lib/api/client";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";
import { LOADER_RING_CLASS } from "@/lib/loading-indicator";

/**
 * گارد پنل کاربری — کاربر لاگین‌نکرده → لاگین (با برگشت به همان مسیر بعد از ورود).
 * تا تکمیل بررسی توکن هیچ محتوایی رندر نمی‌شود (بدون فلش پنل).
 */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    // hint کوکی (توکن httpOnly است و JS نمی‌بیند)؛ گارد نهایی پاسخ سرور است
    if (isAuthed()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- توکن در localStorage است و فقط بعد از mount خواندنی می‌شود؛ خواندن در فاز رندر باعث hydration mismatch می‌شود
      setAuthed(true);
    } else {
      const target = window.location.pathname + window.location.search;
      sessionStorage.setItem("login_redirect", target);
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    }
  }, [router]);

  if (!authed) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <span className={`size-6 border-2 ${LOADER_RING_CLASS}`} />
      </div>
    );
  }

  return (
    <LocaleProvider>
      <CurrencyProvider>{children}</CurrencyProvider>
    </LocaleProvider>
  );
}
