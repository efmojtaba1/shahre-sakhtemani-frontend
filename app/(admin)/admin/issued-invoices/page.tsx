import { AdminIssuedInvoicesPanel } from "@/components/organisms/admin/AdminIssuedInvoicesPanel";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  // ?tab=purchases از «لغو ویرایش فاکتور خرید» می‌آید تا تب خرید مستقیم باز شود
  const { tab } = await searchParams;
  return <AdminIssuedInvoicesPanel initialTab={tab === "purchases" ? "purchases" : "sales"} />;
}
