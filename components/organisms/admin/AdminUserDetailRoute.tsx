"use client";

import { useRouter } from "next/navigation";
import { AdminUserDetailPanel } from "@/components/organisms/admin/AdminUserDetailPanel";
import { ADMIN_PANEL_FADE_OVERLAY_CLASS } from "@/lib/admin-panel-layout";

/**
 * میزبان فرم مشاهده کاربر در روت `[id]` — تا از فهرست‌های دیگر (مثل برداشت‌ها)
 * بتوان با لینک مستقیم به فرم مشاهده کاربر رفت.
 *
 * «بازگشت» به فرم قبلی برمی‌گردد (مثلاً فهرست برداشت‌ها)؛ اگر صفحه مستقیم باز
 * شده باشد و تاریخچه‌ای نباشد، به فهرست کاربران می‌رود.
 */
export function AdminUserDetailRoute({ userId }: { userId: number }) {
  const router = useRouter();

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/admin/users");
  }

  return (
    <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
      <AdminUserDetailPanel userId={userId} onBack={handleBack} />
    </div>
  );
}
