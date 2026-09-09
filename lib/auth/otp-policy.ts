/** نوع جریان OTP — تعیین مدت اعتبار کد و فاصله ارسال مجدد */
export type OtpFlowKind =
  | "login_mobile"
  | "password_reset"
  | "register"
  | "default";

/** مدت اعتبار کد OTP (ثانیه) */
export const OTP_VALIDITY_SEC: Record<OtpFlowKind, number> = {
  login_mobile: 2 * 60,
  password_reset: 5 * 60,
  register: 5 * 60,
  default: 5 * 60,
};

/** فاصله مجاز بین ارسال‌های OTP (ثانیه) */
export const OTP_RESEND_COOLDOWN_SEC: Record<OtpFlowKind, number> = {
  login_mobile: 2 * 60,
  password_reset: 5 * 60,
  register: 2 * 60,
  default: 2 * 60,
};

export function otpValidityMs(flow: OtpFlowKind = "default"): number {
  return OTP_VALIDITY_SEC[flow] * 1000;
}

export function otpResendCooldownSec(flow: OtpFlowKind = "default"): number {
  return OTP_RESEND_COOLDOWN_SEC[flow];
}
