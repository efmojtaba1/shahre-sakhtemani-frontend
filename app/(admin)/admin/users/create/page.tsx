import { redirect } from "next/navigation";

export const metadata = { title: "کاربر جدید" };

export default function Page() {
  redirect("/admin/users");
}
