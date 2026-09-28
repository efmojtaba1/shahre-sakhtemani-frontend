import { Suspense } from "react";
import { AdminCategoriesPanelWithQuery } from "@/components/organisms/admin/AdminCategoriesPanel";

/**
 * useSearchParams در Next.js ۱۵ نیازمند Suspense است؛ در غیر این صورت
 * کل صفحه در زمان prerender خطای client-side می‌دهد.
 * wrapper فقط یک لایه نازک است که searchParams را می‌خواند.
 */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <AdminCategoriesPanelWithQuery />
    </Suspense>
  );
}
