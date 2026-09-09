import { AdminAccessGuard } from "@/components/panel/AdminAccessGuard";

/** همه روت‌های /admin محافظت‌شده — الگوی کافیشاپ AdminAccessGuard */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminAccessGuard>{children}</AdminAccessGuard>;
}
