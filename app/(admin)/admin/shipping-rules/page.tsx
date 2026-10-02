import { Suspense } from "react";
import { AdminShippingRulesPanel } from "@/components/organisms/admin/AdminShippingRulesPanel";

export const metadata = { title: "قوانین ارسال" };

export default function Page() {
  return (
    <Suspense>
      <AdminShippingRulesPanel />
    </Suspense>
  );
}
