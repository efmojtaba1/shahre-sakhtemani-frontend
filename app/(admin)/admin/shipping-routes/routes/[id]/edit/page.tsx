import { Suspense, use } from "react";
import { AdminShippingRouteEditPanel } from "@/components/organisms/admin/AdminShippingRouteCreatePanel";

export const metadata = { title: "ویرایش مسیر ارسال" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<p className="font-dana text-gray-500">در حال بارگذاری...</p>}>
      <AdminShippingRouteEditPanel routeId={Number(id)} />
    </Suspense>
  );
}
