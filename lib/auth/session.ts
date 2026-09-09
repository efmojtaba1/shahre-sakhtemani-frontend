import { cookies } from "next/headers";
import {
  AUTH_TOKEN_COOKIE,
  AUTH_ROLE_COOKIE,
  AUTH_SIGNED_OUT_COOKIE,
  SKIP_AUTH_CONTEXT_COOKIE,
} from "./constants";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};

/**
 * ذخیره نشست در کوکی امن httpOnly (سمت سرور)
 */
export async function setAuthCookies(token: string, role?: string) {
  const store = await cookies();
  store.set(AUTH_TOKEN_COOKIE, token, COOKIE_OPTIONS);
  if (role) {
    store.set(AUTH_ROLE_COOKIE, role, COOKIE_OPTIONS);
  }
  store.delete(AUTH_SIGNED_OUT_COOKIE);
}

/**
 * پاک کردن کوکی‌های احراز هویت
 */
export async function clearAuthCookies() {
  const store = await cookies();
  const expired = { ...COOKIE_OPTIONS, maxAge: 0 };
  store.set(AUTH_TOKEN_COOKIE, "", expired);
  store.set(AUTH_ROLE_COOKIE, "", expired);
  store.delete(AUTH_TOKEN_COOKIE);
  store.delete(AUTH_ROLE_COOKIE);
  store.delete(SKIP_AUTH_CONTEXT_COOKIE);
}

/** علامت خروج در حالت توسعه با SKIP_AUTH */
export async function markAuthSignedOut() {
  const store = await cookies();
  store.set(AUTH_SIGNED_OUT_COOKIE, "1", COOKIE_OPTIONS);
}

/**
 * خواندن توکن از کوکی (سمت سرور)
 */
export async function getServerToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(AUTH_TOKEN_COOKIE)?.value;
}
