import { redirect } from "next/navigation";

/**
 * صفحهٔ «قوانین ارسال» بازنشسته شد.
 *
 * دلیل: جدول admin_shipping_rules هیچ‌جا خوانده نمی‌شد — ادمین تعرفه می‌ساخت و
 * مشتری قیمت دیگری می‌دید. تنها منبع معتبر هزینه، shipping_rules (مسیرهای ارسال)
 * است که ShippingService::quote اجرا می‌کند.
 */
export const metadata = { title: "مسیرهای ارسال" };

export default function Page() {
  redirect("/admin/shipping-routes");
}
