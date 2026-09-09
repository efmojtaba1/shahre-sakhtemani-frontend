"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/api/client";

/**
 * گارد پنل کاربری — کاربر لاگین‌نکرده → لاگین (با برگشت به همان مسیر بعد از ورود).
 */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      const target =
        window.location.pathname + window.location.search;
      sessionStorage.setItem("login_redirect", target);
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    }
  }, [router]);

  return <>{children}</>;
}
