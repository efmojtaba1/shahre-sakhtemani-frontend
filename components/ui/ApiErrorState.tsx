"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

/** 401-aware error state: unauthenticated → login CTA (demo: admin phone + OTP in server logs). */
export function ApiError401() {
  return (
    <EmptyState
      icon="🔐"
      title="دسترسی محدود"
      description="برای مشاهده این بخش ابتدا وارد حساب کاربری شوید. (دمو: موبایل ادمین 09172563994 — کد تایید در لاگ‌های سرور نمایش داده می‌شود.)"
      action={
        <Link
          href="/login"
          className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
        >
          ورود به حساب
        </Link>
      }
    />
  );
}
