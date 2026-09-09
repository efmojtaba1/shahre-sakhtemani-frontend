import { localeToNumberFormat } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";
import {
  type OtpFlowKind,
  otpResendCooldownSec,
} from "@/lib/auth/otp-policy";

function storageKey(target: string, flow: OtpFlowKind) {
  return `auth:otp-resend:${flow}:${target}`;
}

export function readOtpResendCooldownEnd(
  target: string,
  flow: OtpFlowKind = "default"
): number | null {
  if (typeof window === "undefined" || !target.trim()) return null;
  try {
    const raw = sessionStorage.getItem(storageKey(target, flow));
    if (!raw) return null;
    const end = Number(raw);
    return Number.isFinite(end) ? end : null;
  } catch {
    return null;
  }
}

export function startOtpResendCooldown(
  target: string,
  flow: OtpFlowKind = "default"
): number {
  const cooldownSec = otpResendCooldownSec(flow);
  const end = Date.now() + cooldownSec * 1000;
  if (typeof window !== "undefined" && target.trim()) {
    try {
      sessionStorage.setItem(storageKey(target, flow), String(end));
    } catch {
      /* ignore quota */
    }
  }
  return end;
}

export function ensureOtpResendCooldown(
  target: string,
  flow: OtpFlowKind = "default"
): number {
  const existing = readOtpResendCooldownEnd(target, flow);
  if (existing != null && existing > Date.now()) return existing;
  return startOtpResendCooldown(target, flow);
}

export function otpResendSecondsLeft(
  target: string,
  flow: OtpFlowKind = "default"
): number {
  const end = readOtpResendCooldownEnd(target, flow);
  if (end == null) return 0;
  return Math.max(0, Math.ceil((end - Date.now()) / 1000));
}

export function formatOtpCountdown(seconds: number, locale: LocaleCode): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const numLocale = localeToNumberFormat(locale);
  const mm = minutes.toLocaleString(numLocale, { minimumIntegerDigits: 2 });
  const ss = secs.toLocaleString(numLocale, { minimumIntegerDigits: 2 });
  return `${mm}:${ss}`;
}
