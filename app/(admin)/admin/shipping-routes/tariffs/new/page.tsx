import { Suspense } from "react";
import { AdminShippingTariffCreatePanel } from "@/components/organisms/admin/AdminShippingTariffCreatePanel";

export const metadata = { title: "تعرفهٔ مسافتی جدید" };

export default function Page() {
  return (
    <Suspense fallback={<p className="font-dana text-gray-500">در حال بارگذاری...</p>}>
      <AdminShippingTariffCreatePanel />
    </Suspense>
  );
}
