import { AdminPurchaseOrdersPanel } from "@/components/organisms/admin/AdminPurchaseOrdersPanel";

export const metadata = { title: "سفارشات خرید" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  // ?product=ID از لینک «ثبت فاکتور خرید» پنل محصولات می‌آید
  const { product } = await searchParams;
  const id = Number(product);
  return (
    <AdminPurchaseOrdersPanel
      initialProductId={Number.isInteger(id) && id > 0 ? id : undefined}
    />
  );
}
