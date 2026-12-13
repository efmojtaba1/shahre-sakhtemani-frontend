"use client";

import { queryFetch } from "@/lib/query/fetcher";
import {
  resolvePostLoginPath,
  type PostLoginIdentity,
} from "@/lib/auth/post-login-redirect";

/**
 * تعیین مسیر پس از ورود موفق در کلاینت.
 *
 * برای مسیرهایی که پاسخ ورود کاربر را ندارند (مثل بازگشت گوگل) پروفایل را
 * از API می‌خواند و اگر ناقص بود به فرم تکمیل با حفظ مقصد اولیه می‌فرستد.
 */
export async function resolveClientPostLoginPath(
  requestedRedirect?: string | null
): Promise<string> {
  let identity: PostLoginIdentity | null = null;
  try {
    const res = await queryFetch<{ data?: PostLoginIdentity }>("/backend/user/profile");
    identity = res.data ?? null;
  } catch {
    // خطای خواندن پروفایل نباید مسیر ورود را بشکند؛ مقصد اولیه یا خانه
  }
  return resolvePostLoginPath(identity, { requestedRedirect });
}

export { isProfileIncomplete, sanitizeRedirect } from "@/lib/auth/post-login-redirect";
