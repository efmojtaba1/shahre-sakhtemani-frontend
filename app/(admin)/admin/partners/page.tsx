import { redirect } from "next/navigation";

/** فرم همکاران حذف شد — فیلتر نقش در لیست کاربران جایگزین آن است */
export default function Page() {
  redirect("/admin/users");
}
