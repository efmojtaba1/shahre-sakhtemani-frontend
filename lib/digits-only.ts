/** فقط رقم — برای کد پستی و فیلدهای عددی مشابه */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}
