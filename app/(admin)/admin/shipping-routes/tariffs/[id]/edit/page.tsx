import { Suspense, use } from "react";
import { AdminShippingTariffEditPanel } from "@/components/organisms/admin/AdminShippingTariffCreatePanel";

export const metadata = { title: "ویرایش تعرفهٔ مسافتی" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<p className="font-dana text-gray-500">در حال بارگذاری...</p>}>
      <AdminShippingTariffEditPanel tariffId={Number(id)} />
    </Suspense>
  );
}
