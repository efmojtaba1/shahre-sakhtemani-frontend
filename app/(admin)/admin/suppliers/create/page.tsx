import { redirect } from "next/navigation";

export const metadata = { title: "فروشنده جدید" };

export default function Page() {
  redirect("/admin/suppliers");
}
