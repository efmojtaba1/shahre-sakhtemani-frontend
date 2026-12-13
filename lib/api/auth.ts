import { api } from "./client";

/**
 * Auth endpoints — MATCHES ShahreSakhtemani/routes/api.php exactly:
 *   POST /auth/login-mobile        (mobile == OTP flow)
 *   POST /auth/login-email
 *   POST /auth/register-email
 *   POST /auth/verify-otp
 *   POST /auth/forgot-password
 *   POST /auth/reset-password
 *   GET  /auth/google/redirect
 *   POST /auth/logout
 * Passkey routes live in Laravel_13 (to be ported).
 */

export interface AuthResult {
  token?: string;
  access_token?: string;
  user?: AppUser;
  message?: string;
  /** true = شماره تازه/تکمیل‌نشده — OTP ارسال شد، کاربر باید در صفحه ثبت‌نام نام و کد را کامل کند */
  is_new?: boolean;
}

export interface AppUser {
  id: number;
  name: string;
  family?: string;
  /** UserResource بک‌اند */
  first_name?: string | null;
  last_name?: string | null;
  /** false = نام و نام‌خانوادگی ناقص → فرم تکمیل پروفایل اجباری */
  profile_completed?: boolean;
  phone?: string;
  email?: string;
}

export const authApi = {
  /** ورود با موبایل → sends OTP (mobile login == OTP login) */
  loginWithMobile: (phone: string) =>
    api.post<AuthResult>("/auth/login-mobile", { phone }).then((r) => r.data),

  /** ورود با ایمیل و رمز */
  loginWithEmail: (data: { email: string; password: string }) =>
    api.post<AuthResult>("/auth/login-email", data).then((r) => r.data),

  /** بررسی وجود حساب با ایمیل — exists=false یعنی کاربر جدید → فرم ثبت‌نام */
  lookupEmail: (email: string) =>
    api.post<{ status: string; exists: boolean }>("/auth/lookup-email", { email }).then((r) => r.data),

  /** ثبت‌نام/بازیابی با ایمیل — بک‌اند قانون `confirmed` دارد: password_confirmation الزامی است؛ نام‌ها برای کاربر جدید */
  registerOrResetWithEmail: (data: { email: string; password?: string; password_confirmation?: string; first_name?: string; last_name?: string }) =>
    api.post<AuthResult>("/auth/register-email", data).then((r) => r.data),

  /** تایید کد یکبار مصرف — بک‌اند { token, code } می‌خواهد (token از login-mobile برمی‌گردد).
   *  در مسیر ثبت‌نام موبایل، نام و نام خانوادگی هم همین‌جا ذخیره می‌شوند. */
  verifyOtp: (data: { token: string; code: string; first_name?: string; last_name?: string }) =>
    api.post<AuthResult>("/auth/verify-otp", data).then((r) => r.data),

  forgotPassword: (email: string) =>
    api.post<{ message: string }>("/auth/forgot-password", { email }).then((r) => r.data),

  resetPassword: (data: { email: string; token: string; code: string; password: string; password_confirmation: string }) =>
    api.post<AuthResult>("/auth/reset-password", data).then((r) => r.data),

  googleRedirectUrl(): string {
    const base = api.defaults.baseURL ?? "/backend";
    return `${base}/auth/google/redirect`;
  },

  logout: () => api.post("/auth/logout"),

  // ── Passkey (Laravel_13 — تا انتقال به بک‌اند اصلی) ──
  passkeyRegisterOptions: (identity?: { phone?: string; email?: string; name?: string }) =>
    api.post("/passkeys/register/options", identity).then((r) => r.data),
  passkeyRegister: (data: { registration_id: string; credential: unknown; phone?: string; email?: string; name?: string }) =>
    api.post("/passkeys/register", data).then((r) => r.data),
  passkeyAuthenticateOptions: (identity?: { phone?: string; email?: string }) =>
    api.post("/passkeys/authenticate/options", identity).then((r) => r.data),
  passkeyAuthenticate: (data: { authentication_id: string; credential: unknown }) =>
    api.post("/passkeys/authenticate", data).then((r) => r.data),
};

/** extract token from any auth response shape */
export function extractToken(res: AuthResult): string | null {
  return res.token ?? res.access_token ?? null;
}
