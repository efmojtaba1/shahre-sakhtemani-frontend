import { AdminPurchaseOrdersPanel } from "@/components/organisms/admin/AdminPurchaseOrdersPanel";

export const metadata = { title: "سفارشات خرید" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; new?: string }>;
}) {
  // ?product=ID از لینک «ثبت فاکتور خرید» پنل محصولات می‌آید
  // ?new=1 از آیتم سایدبار «ثبت فاکتور خرید» می‌آید تا فرم مستقیم باز شود
  const { product, new: newParam } = await searchParams;
  const id = Number(product);
  return (
    <AdminPurchaseOrdersPanel
      initialProductId={Number.isInteger(id) && id > 0 ? id : undefined}
      initialFormOpen={newParam === "1"}
    />
  );
}
