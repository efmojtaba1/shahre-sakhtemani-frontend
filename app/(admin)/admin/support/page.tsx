import { AdminSupportPanel } from "@/components/organisms/admin/support/AdminSupportPanel";

export const metadata = { title: "پشتیبانی" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return <AdminSupportPanel initialTab={tab} />;
}
