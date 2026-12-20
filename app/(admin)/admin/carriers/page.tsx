import { Suspense } from "react";
import { AdminShippingGatewayPanel } from "@/components/organisms/admin/AdminShippingGatewayPanel";

export const metadata = { title: "شرکت‌های حمل و مانیفست" };

export default function Page() {
  return (
    <Suspense fallback={<p className="font-dana text-gray-500">در حال بارگذاری...</p>}>
      <AdminShippingGatewayPanel />
    </Suspense>
  );
}
