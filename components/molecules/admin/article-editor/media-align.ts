/** ترازبندی مشترک عکس/ویدیو در ادیتور مقاله و خروجی HTML بلاگ */

/** حاشیهٔ خودکار سمت مقابل تا کادر به سمت دلخواه بچسبد */
const MEDIA_ALIGN_STYLES: Record<string, string> = {
  left: "margin-left: 0; margin-right: auto",
  center: "margin-left: auto; margin-right: auto",
  right: "margin-left: auto; margin-right: 0",
};

/** استایل CSS ترازبندی رسانه برای HTML خروجی */
export function mediaAlignStyle(align: unknown): string {
  return typeof align === "string" ? (MEDIA_ALIGN_STYLES[align] ?? "") : "";
}

/** خواندن ترازبندی از استایل ذخیره‌شده (هنگام باز کردن دوبارهٔ مقاله) */
export function parseMediaAlign(element: HTMLElement): string | null {
  const { marginLeft, marginRight } = element.style;
  if (marginLeft === "auto" && marginRight === "auto") return "center";
  if (marginLeft === "auto") return "right";
  if (marginRight === "auto") return "left";
  return null;
}

/** اعمال ترازبندی روی عنصر زنده�� ادیتور: هم حاشیهٔ کادر، هم تراز محتوای داخل آن */
export function applyMediaAlign(element: HTMLElement, align: unknown) {
  const value = typeof align === "string" && align in MEDIA_ALIGN_STYLES ? align : "";
  // سمت مقابل صریحاً ۰ می‌شود تا استایل CSS پیش‌فرض (margin-inline: auto) وسط‌چین نکند
  element.style.marginLeft = value === "center" || value === "right" ? "auto" : value === "left" ? "0" : "";
  element.style.marginRight = value === "center" || value === "left" ? "auto" : value === "right" ? "0" : "";
}
