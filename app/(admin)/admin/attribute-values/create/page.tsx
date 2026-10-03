import { redirect } from "next/navigation";

export const metadata = { title: "مقدار ویژگی جدید" };

export default function Page() {
  redirect("/admin/attributes");
}
