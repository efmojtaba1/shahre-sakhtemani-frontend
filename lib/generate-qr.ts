/**
 * تولید تصویر QR برای رشتهٔ داده‌شده (مثلاً بارکد سفارش/محصول).
 * برای اسکن با دوربین گوشی.
 */
export async function generateQrDataUrl(
  value: string,
  options?: { size?: number; margin?: number }
): Promise<string | null> {
  const text = value.trim();
  if (!text) return null;
  try {
    // qrcode سنگین است و فقط هنگام ساخت QR لازم می‌شود - chunk جدا.
    const QRCode = (await import("qrcode")).default;
    return await QRCode.toDataURL(text, {
      width: options?.size ?? 160,
      margin: options?.margin ?? 2,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    });
  } catch {
    return null;
  }
}
