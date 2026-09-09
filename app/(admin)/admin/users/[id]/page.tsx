import { use } from "react";
import { AdminUserDetailPanel } from "@/components/organisms/admin/AdminUserDetailPanel";

export const metadata = { title: "جزئیات کاربر" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AdminUserDetailPanel id={Number(id)} />;
}
