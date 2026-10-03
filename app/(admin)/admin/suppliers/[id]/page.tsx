import { redirect } from "next/navigation";

export const metadata = { title: "جزئیات فروشنده" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  void params;
  redirect("/admin/suppliers");
}
