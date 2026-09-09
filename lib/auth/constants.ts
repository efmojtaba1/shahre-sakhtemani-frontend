/** نام کوکی نشست */
export const AUTH_TOKEN_COOKIE = "auth_token";

/** نام کوکی نقش کاربر */
export const AUTH_ROLE_COOKIE = "auth_role";

/** پس از خروج در حالت SKIP_AUTH — تا ورود مجدد، /api/auth/me کاربر برنگرداند */
export const AUTH_SIGNED_OUT_COOKIE = "auth_signed_out";

/** نقش دمو برای SKIP_AUTH — بر اساس مسیر پنل (ادمین / تأمین‌کننده) */
export const SKIP_AUTH_CONTEXT_COOKIE = "skip_auth_context";

/** مسیرهای عمومی بدون احراز هویت */
export const PUBLIC_PATHS = ["/", "/auth", "/contact", "/about", "/products"];
