import type { Metadata } from "next";
import { SupplierAccessGuard } from "@/components/panel/SupplierAccessGuard";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";

/** پنل تأمین‌کننده خصوصی است و نباید ایندکس شود */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function SupplierLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider initialLocale="fa" lockLocale>
      <CurrencyProvider>
        <AuthProvider>
          <SupplierAccessGuard>{children}</SupplierAccessGuard>
        </AuthProvider>
      </CurrencyProvider>
    </LocaleProvider>
  );
}
