import { Suspense } from "react";
import { AdminMessagingInboxPanel } from "@/components/organisms/admin/AdminMessagingInboxPanel";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AdminMessagingInboxPanel />
    </Suspense>
  );
}
