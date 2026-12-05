import { notFound } from "next/navigation";
import { AdminUserDetailRoute } from "@/components/organisms/admin/AdminUserDetailRoute";

export const metadata = { title: "جزئیات کاربر" };

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) notFound();

  return <AdminUserDetailRoute userId={userId} />;
}
