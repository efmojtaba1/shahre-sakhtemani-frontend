import type { UserRole } from "./models";

/** پاسخ لاگین */
export interface AuthLoginResponse {
  token: string;
  user: AuthUser;
}

/** کاربر احراز هویت‌شده */
export interface AuthUser {
  id: number;
  name: string;
  email: string | null;
  mobile: string | null;
  role: UserRole;
  avatar: string | null;
}

/** بدنه درخواست OTP */
export interface OtpRequestBody {
  mobile?: string;
  email?: string;
}

/** بدنه تأیید OTP */
export interface OtpVerifyBody {
  mobile?: string;
  email?: string;
  code: string;
}
