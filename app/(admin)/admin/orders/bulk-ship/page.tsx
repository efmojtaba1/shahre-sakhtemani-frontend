import { redirect } from "next/navigation";

/**
 * ارسال گروهی در صفحهٔ «ارسال گروهی سفارش» (/admin/manifests) یکپارچه شده است؛
 * این مسیر قدیمی فقط برای بوکمارک‌ها و لینک‌های قبلی نگه داشته می‌شود.
 */
export default function Page() {
  redirect("/admin/manifests");
}
