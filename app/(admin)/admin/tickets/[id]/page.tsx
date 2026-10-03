import { redirect } from "next/navigation";

export const metadata = { title: "جزئیات تیکت" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  void params;
  redirect("/admin/tickets");
}
