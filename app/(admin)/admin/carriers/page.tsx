import { redirect } from "next/navigation";

export const metadata = { title: "شرکت‌های حمل و مانیفست" };

/**
 * این صفحه فعلاً بک‌اند ندارد: هر سه تبش (شرکت‌های حمل / مانیفست‌ها / حمل سنگین)
 * به اندپوینت‌های `/admin/carriers`، `/admin/manifests` و `/admin/freight-requests`
 * می‌زنند که در `routes/api` تعریف نشده‌اند و هر درخواست ۴۰۴ می‌شود؛ ضمناً چرخهٔ
 * «حمل سنگین» دقیقاً همان «استعلام کرایهٔ باربری» موجود (`ShippingRequest`) است.
 * برای اینکه لینک/بوکمارک قدیمی خطا نبیند، به مرجع واقعی حمل‌ونقل هدایت می‌شود.
 */
export default function Page(): never {
  redirect("/admin/shipping-routes");
}
