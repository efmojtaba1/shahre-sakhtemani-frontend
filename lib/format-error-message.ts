/** حذف نقطه پایانی پیام خطا */
export function formatErrorMessage(message: string): string {
  return message.replace(/[.。]+$/u, "").trim();
}
