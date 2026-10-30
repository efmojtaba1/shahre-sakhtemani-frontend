"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/api/client";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";

/**
 * گارد پنل کاربری — کاربر لاگین‌نکرده → لاگین (با برگشت به همان مسیر بعد از ورود).
 * تا تکمیل بررسی توکن هیچ محتوایی رندر نمی‌شود (بدون فلش پنل).
 */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    if (getToken()) {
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
        <span className="size-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  return (
    <LocaleProvider>
      <CurrencyProvider>{children}</CurrencyProvider>
    </LocaleProvider>
  );
}
