import type { Metadata } from "next";
import { AdminAccessGuard } from "@/components/panel/AdminAccessGuard";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";

/** پنل مدیریت خصوصی است و نباید ایندکس شود */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * لایه پنل مدیریت — الگوی کافیشاپ: guard + providers (SvgSprite در ریشهٔ اپ است)
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider initialLocale="fa" lockLocale>
      <CurrencyProvider>
        <AuthProvider>
          <AdminAccessGuard>{children}</AdminAccessGuard>
        </AuthProvider>
      </CurrencyProvider>
    </LocaleProvider>
  );
}
