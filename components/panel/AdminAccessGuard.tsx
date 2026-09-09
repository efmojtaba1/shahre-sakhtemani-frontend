"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, getToken } from "@/lib/api/client";

/**
 * AdminAccessGuard — الگوی کافیشاپ: روت‌های /admin فقط برای نقش ادمین.
 * توکن در localStorage است؛ این گارد سمت کلاینت است و داده‌ها سمت بک‌اند هم محافظت می‌شوند.
 */
export function AdminAccessGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  const { data, isError } = useQuery({
    queryKey: ["admin-guard-me"],
    queryFn: () => api.get("/user/profile").then((r) => r.data),
    enabled: typeof window !== "undefined" && Boolean(getToken()),
    retry: false,
  });

  useEffect(() => {
    if (!getToken()) {
      // مقصد را یادداشت کن تا بعد از لاگین به همان‌جا برگردیم (شامل فلوی گوگل که
      // از بک‌اند ریدایرکت می‌شود و پارامتر query حفظ نمی‌شود)
      if (typeof window !== "undefined") {
        sessionStorage.setItem("login_redirect", window.location.pathname);
      }
      router.replace(
        `/login?redirect=${encodeURIComponent(window.location.pathname)}`,
      );
      return;
    }
    if (isError) {
      router.replace("/login");
      return;
    }
    if (data) {
      setChecked(true);
    }
  }, [data, isError, router]);

  if (!checked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-muted">
        <div className="flex items-center gap-3 text-sm text-ink-secondary">
          <span className="size-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          در حال بررسی دسترسی...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
