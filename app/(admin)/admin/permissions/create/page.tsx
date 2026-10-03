import { redirect } from "next/navigation";

export const metadata = { title: "دسترسی جدید" };

export default function Page() {
  redirect("/admin/roles");
}
