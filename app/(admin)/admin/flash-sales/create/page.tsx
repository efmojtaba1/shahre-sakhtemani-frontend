import { redirect } from "next/navigation";

export const metadata = { title: "فروش ویژه جدید" };

export default function Page() {
  redirect("/admin/flash-sales");
}
