import { redirect } from "next/navigation";

export const metadata = { title: "موقعیت جدید" };

export default function Page() {
  redirect("/admin/locations");
}
