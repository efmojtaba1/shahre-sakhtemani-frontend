"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, isAuthed } from "@/lib/api/client";
import { LOADER_RING_CLASS } from "@/lib/loading-indicator";

interface SupplierStatusResponse {
  is_supplier?: boolean;
  status_id?: number;
  label?: string;
  message?: string;
}

/** SupplierVerificationStatus::APPROVED */
const SUPPLIER_APPROVED = 1;

/**
 * SupplierAccessGuard — ورود به پنل تامین‌کننده فقط برای تامین‌کننده تاییدشده.
 * ۱) بدون توکن → لاگین با برگشت به مقصد
 * ۲) بدون پرونده تامین‌کننده یا در وضعیت PENDING/REJECTED/NEED_CORRECTION
 *    → صفحه درخواست همکاری
 * ۳) تاییدشده → نمایش پنل
 * صفحه /supplier/register عمومی است و گارد روی آن اعمال نمی‌شود.
 * مجوز واقعی هر API سمت بک‌اند با middleware is_supplier چک می‌شود.
 */
export function SupplierAccessGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isRegisterPage = pathname === "/supplier/register";

  const { data, isError, error } = useQuery<SupplierStatusResponse>({
    queryKey: ["supplier-guard-me"],
    queryFn: () => api.get("/user/supplier-request").then((r) => r.data),
    enabled: typeof window !== "undefined" && isAuthed() && !isRegisterPage,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (isRegisterPage) return;
    if (!isAuthed()) {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("login_redirect", window.location.pathname);
      }
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (isError) {
      // 401 = نشست منقضی/نامعتبر → ورود دوباره، نه فرم ثبت‌نام (آن برای کاربر بدون پرونده است).
      const status = (error as { response?: { status?: number } } | null)?.response?.status;
      if (status === 401) {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("login_redirect", window.location.pathname);
        }
        router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
        return;
      }
      router.replace("/supplier/register");
      return;
    }
    if (data && (data.is_supplier !== true || data.status_id !== SUPPLIER_APPROVED)) {
      router.replace("/supplier/register");
    }
  }, [data, error, isError, isRegisterPage, pathname, router]);

  // صفحه درخواست همکاری عمومی است؛ فرم برای مهمان هم نمایش داده می‌شود.
  if (isRegisterPage) return <>{children}</>;

  const allowed =
    data?.is_supplier === true && data.status_id === SUPPLIER_APPROVED;

  if (!allowed) {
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
