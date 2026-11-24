import { Suspense } from "react";
import { AdminShippingMethodCreatePanel } from "@/components/organisms/admin/AdminShippingMethodCreatePanel";

export const metadata = { title: "روش ارسال جدید" };

export default function Page() {
  return (
    <Suspense fallback={<p className="font-dana text-gray-500">در حال بارگذاری...</p>}>
      <AdminShippingMethodCreatePanel />
    </Suspense>
  );
}
