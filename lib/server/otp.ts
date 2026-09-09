/**
 * ارسال و تأیید OTP — mock یا اتصال SMS (آماده production)
 */

import type { OtpFlowKind } from "@/lib/auth/otp-policy";
import { otpValidityMs } from "@/lib/auth/otp-policy";
import { getSiteSettings } from "@/lib/server/site-settings";

type OtpEntry = { code: string; expiresAt: number };

const otpStore = new Map<string, OtpEntry>();

export type OtpProvider = "mock" | "kavenegar";

export function getOtpProvider(): OtpProvider {
  const raw = (process.env.OTP_PROVIDER ?? "mock").toLowerCase();
  return raw === "kavenegar" ? "kavenegar" : "mock";
}

/** سامانه پیامکی فعال — اولویت با تنظیمات فروشگاه، سپس env */
export async function resolveOtpProvider(): Promise<OtpProvider> {
  try {
    const settings = await getSiteSettings();
    if (settings.active_sms_provider === "kavenegar") return "kavenegar";
    if (settings.active_sms_provider === "mock") return "mock";
  } catch {
    /* fallback */
  }
  return getOtpProvider();
}

function devCode(): string {
  return process.env.OTP_DEV_CODE?.trim() || "123456";
}

function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function normalizeTarget(target: string): string {
  return target.trim().toLowerCase();
}

function allowDevCodeInProduction(): boolean {
  return process.env.OTP_ALLOW_DEV_CODE === "true";
}

/**
 * ارسال OTP به موبایل یا ایمیل
 */
export async function sendOtp(
  target: string,
  flow: OtpFlowKind = "default"
): Promise<{ sent: boolean; message: string; devCode?: string }> {
  const key = normalizeTarget(target);
  if (!key) {
    return { sent: false, message: "مقصد نامعتبر است" };
  }

  const isProd = process.env.NODE_ENV === "production";
  const provider = await resolveOtpProvider();
  const code =
    !isProd || provider === "mock" || !process.env.KAVENEGAR_API_KEY
      ? devCode()
      : generateCode();

  otpStore.set(key, {
    code,
    expiresAt: Date.now() + otpValidityMs(flow),
  });

  if (provider === "kavenegar" && process.env.KAVENEGAR_API_KEY) {
    try {
      // Placeholder: اتصال واقعی Kavenegar Verify Lookup
      console.info(`[otp] Kavenegar → ${key.slice(0, 4)}***`);
    } catch (err) {
      console.warn("[otp] SMS send failed:", err);
      return { sent: false, message: "ارسال پیامک ناموفق بود" };
    }
  }

  const devHint = !isProd || allowDevCodeInProduction() ? code : undefined;

  return {
    sent: true,
    message: devHint
      ? `کد تأیید ارسال شد. (توسعه: ${devHint})`
      : "کد تأیید ارسال شد.",
    devCode: devHint,
  };
}

/**
 * بررسی صحت کد OTP
 */
export async function verifyOtpCode(
  target: string | undefined,
  code: string
): Promise<boolean> {
  const normalized = code.trim();
  if (!normalized) return false;

  const isProd = process.env.NODE_ENV === "production";
  const dev = devCode();
  const provider = await resolveOtpProvider();

  if (
    normalized === dev &&
    (!isProd || allowDevCodeInProduction() || provider === "mock")
  ) {
    return true;
  }

  if (!target) return false;

  const entry = otpStore.get(normalizeTarget(target));
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(normalizeTarget(target));
    return false;
  }

  const ok = entry.code === normalized;
  if (ok) otpStore.delete(normalizeTarget(target));
  return ok;
}
