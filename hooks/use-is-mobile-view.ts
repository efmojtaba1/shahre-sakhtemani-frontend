import { useEffect, useState } from "react";

/**
 * تشخیص ویو موبایل (زیر lg = 1024px) — برای متن‌ها/پراپ‌هایی که با CSS
 * قابل تعویض نیستند (مثل placeholder فیلدها). تا قبل از mount مقدار false
 * (دسکتاپ) است و بعد از آن درست می‌شود.
 */
export function useIsMobileView(): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isMobile;
}
