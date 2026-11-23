import { Suspense } from "react";
import { AdminShippingRoutesPanel } from "@/components/organisms/admin/AdminShippingRoutesPanel";

export const metadata = { title: "روش‌ها و مسیرهای ارسال" };

export default function Page() {
  return (
    <Suspense fallback={<p className="font-dana text-gray-500">در حال بارگذاری...</p>}>
      <AdminShippingRoutesPanel />
    </Suspense>
  );
}
