import { Suspense } from "react";
import { AdminCategoriesPanel } from "@/components/organisms/admin/AdminCategoriesPanel";

export default function Page() {
  // useSearchParams نیازمند Suspense است (در غیر این صورت Next.js کل صفحه را از رندر استاتیک خارج می‌کند)
  return (
    <Suspense fallback={null}>
      <AdminCategoriesPanel />
    </Suspense>
  );
}
