import { toast } from "react-toastify";
import type { ToastContent } from "react-toastify";

/**
 * Helper برای نمایش اعلان‌های toast
 *
 * تمام اعلان‌های پروژه باید از این توابع استفاده کنند تا استایل و
 * رفتار یکسان باشد.
 */

export const appToast = {
  success(content: ToastContent) {
    return toast.success(content);
  },
  error(content: ToastContent) {
    return toast.error(content);
  },
  info(content: ToastContent) {
    return toast.info(content);
  },
  warning(content: ToastContent) {
    return toast.warning(content);
  },
};

export { toast };
