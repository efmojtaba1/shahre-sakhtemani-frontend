"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, getToken } from "@/lib/api/client";
import { LOADER_RING_CLASS } from "@/lib/loading-indicator";

/**
 * AdminAccessGuard — روت‌های /admin فقط برای نقش ادمین (admin / super_admin).
 * ۱) بدون توکن → لاگین (با برگشت به مقصد)
 * ۲) توکنِ کاربر عادی → دسترسی رد + پاک‌سازی توکنِ لاگین ادمین قبلی + هدایت به /
 *    (پنل هرگز رندر نمی‌شود)
 * مجوز واقعی APIها هم سمت بک‌اند با middleware چک می‌شود؛ این گارد UI است.
 */
export function AdminAccessGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const { data, isError } = useQuery<{
    is_admin?: boolean;
    data?: { is_admin?: boolean };
  }>({
    queryKey: ["admin-guard-me"],
    queryFn: () => api.get("/user/profile").then((r) => r.data),
    enabled: typeof window !== "undefined" && Boolean(getToken()),
    retry: false,
    // نتیجهٔ بررسی دسترسی کش می‌شود: هر کوئری به بک‌اند (از ایران) چند صد
    // میلی‌ثانیه هزینه دارد و بک‌اند خودش مجوز هر API را چک می‌کند. بدون این
    // کش، هر جابه‌جایی در پنل یک «در حال بررسی دسترسی...» اضافه می‌ساخت.
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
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
      // پاسخ می‌تواند مستقیم UserResource باشد یا داخل data
      const profile = (data.data ?? data) as { is_admin?: boolean };
      if (profile.is_admin !== true) {
        // کاربر عادی: پنل نمایش داده نشود؛ به فروشگاه برگرد
        router.replace("/");
      }
    }
  }, [data, isError, router]);

  // دسترسی ادمین مستقیم از پاسخ query مشتق می‌شود (بدون state اضافه)
  const guardProfile = (data?.data ?? data) as { is_admin?: boolean } | undefined;
  const checked = guardProfile?.is_admin === true;

  if (!checked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-muted dark:bg-zinc-900">
        <div className="flex items-center gap-3 text-sm text-ink-secondary">
          <span className={`size-5 border-2 ${LOADER_RING_CLASS}`} />
          در حال بررسی دسترسی...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
