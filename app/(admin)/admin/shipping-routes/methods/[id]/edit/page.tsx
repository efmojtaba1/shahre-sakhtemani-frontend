import { Suspense, use } from "react";
import { AdminShippingMethodEditPanel } from "@/components/organisms/admin/AdminShippingMethodCreatePanel";

export const metadata = { title: "ویرایش روش ارسال" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<p className="font-dana text-gray-500">در حال بارگذاری...</p>}>
      <AdminShippingMethodEditPanel methodId={Number(id)} />
    </Suspense>
  );
}
