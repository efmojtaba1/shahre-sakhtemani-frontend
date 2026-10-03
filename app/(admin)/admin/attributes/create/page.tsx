import { redirect } from "next/navigation";

export const metadata = { title: "ویژگی جدید" };

export default function Page() {
  redirect("/admin/attributes");
}
