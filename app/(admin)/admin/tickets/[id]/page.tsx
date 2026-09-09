import { use } from "react";
import { AdminTicketDetailPanel } from "@/components/organisms/admin/AdminTicketDetailPanel";

export const metadata = { title: "جزئیات تیکت" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AdminTicketDetailPanel id={Number(id)} />;
}
