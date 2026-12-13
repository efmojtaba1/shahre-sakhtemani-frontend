import { redirect } from "next/navigation";

export default function Page() {
  redirect("/admin/support?tab=contact");
}
