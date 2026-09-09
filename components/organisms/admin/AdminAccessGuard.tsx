"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";

interface AdminAccessGuardProps {
  children: ReactNode;
}

/**
 * فقط کاربر با نقش admin به محتوای پنل مدیریت دسترسی دارد.
 * در غیر این صورت به صفحه ورود هدایت می‌شود.
 */
export function AdminAccessGuard({ children }: AdminAccessGuardProps) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const unauthorized = !loading && (!user || user.role !== "admin");
  const loginHref = `/auth/login?redirect=${encodeURIComponent(pathname)}`;

  useEffect(() => {
    if (unauthorized) {
      router.replace(loginHref);
    }
  }, [unauthorized, loginHref, router]);

  if (loading || unauthorized) {
    return null;
  }

  return <>{children}</>;
}
