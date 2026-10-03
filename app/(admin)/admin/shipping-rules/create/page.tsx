import { redirect } from "next/navigation";

export const metadata = { title: "قانون ارسال جدید" };

export default function Page() {
  redirect("/admin/shipping-rules");
}
