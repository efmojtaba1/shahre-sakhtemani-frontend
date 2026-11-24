import { Suspense } from "react";
import { AdminShippingRouteCreatePanel } from "@/components/organisms/admin/AdminShippingRouteCreatePanel";

export const metadata = { title: "مسیر ارسال جدید" };

export default function Page() {
  return (
    <Suspense fallback={<p className="font-dana text-gray-500">در حال بارگذاری...</p>}>
      <AdminShippingRouteCreatePanel />
    </Suspense>
  );
}
