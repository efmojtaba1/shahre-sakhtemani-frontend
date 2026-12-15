/** درگاه‌های پرداخت قابل انتخاب در تنظیمات فروشگاه */
export const PAYMENT_PROVIDER_OPTIONS = ["mock", "zarinpal"] as const;
export type PaymentProviderOption = (typeof PAYMENT_PROVIDER_OPTIONS)[number];

/** سامانه‌های پیامکی قابل انتخاب */
export const SMS_PROVIDER_OPTIONS = [
  "log",
  "kavenegar",
  "ippanel",
  "ghasedak",
  "smsir",
] as const;
export type SmsProviderOption = (typeof SMS_PROVIDER_OPTIONS)[number];

export function isPaymentProviderOption(
  value: string
): value is PaymentProviderOption {
  return (PAYMENT_PROVIDER_OPTIONS as readonly string[]).includes(value);
}

export function isSmsProviderOption(value: string): value is SmsProviderOption {
  return (SMS_PROVIDER_OPTIONS as readonly string[]).includes(value);
}
