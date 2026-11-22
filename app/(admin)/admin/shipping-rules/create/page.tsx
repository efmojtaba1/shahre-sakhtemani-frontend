import { redirect } from "next/navigation";

/** مسیر ساخت قانون ارسال بازنشسته شد — به مسیرهای واقعی ارسال هدایت می‌شود. */
export const metadata = { title: "مسیر ارسال جدید" };

export default function Page() {
  redirect("/admin/shipping-routes");
}
