/** باز کردن HTML در تب جدید — Blob URL برای جلوگیری از بلاک شدن توسط popup blocker */
export function openHtmlPreview(html: string): Window | null {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (!win) {
    URL.revokeObjectURL(url);
    return null;
  }
  win.addEventListener(
    "load",
    () => {
      URL.revokeObjectURL(url);
    },
    { once: true }
  );
  return win;
}
