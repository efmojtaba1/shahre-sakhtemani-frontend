import { PanelShell } from "@/components/panel/PanelKit";

/**
 * شِل پنل ادمین — سایدبار گروه‌بندی‌شده + ناو موبایل دور همه صفحات ادمین.
 * (وقتی صفحات به ارگانیسم‌های کافیشاپ سوییچ شدند، شِل به لایوت منتقل شد
 * تا سایدبار در همه مسیرها نمایش داده شود.)
 */
export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return <PanelShell title="پنل مدیریت">{children}</PanelShell>;
}
