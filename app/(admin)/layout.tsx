import { AdminAccessGuard } from "@/components/panel/AdminAccessGuard";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { SvgSprite } from "@/components/atoms/icons/SvgSprite";

/**
 * لایه پنل مدیریت — الگوی کافیشاپ: guard + providers + sprite آیکون‌ها
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider initialLocale="fa" lockLocale>
      <CurrencyProvider>
        <AuthProvider>
          <AdminAccessGuard>
            <SvgSprite />
            {children}
          </AdminAccessGuard>
        </AuthProvider>
      </CurrencyProvider>
    </LocaleProvider>
  );
}
