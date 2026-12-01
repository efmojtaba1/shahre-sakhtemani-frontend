"use client";

import OrbitProgress from "react-loading-indicators/OrbitProgress";
import ThreeDot from "react-loading-indicators/ThreeDot";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";

interface PanelLoadStateProps {
  isLoading: boolean;
  isError: boolean;
  hasData: boolean;
  onRetry?: () => void;
  errorMessageKey?: string;
  emptyMessage?: React.ReactNode;
  /** ریشهٔ فرم/لیست است (نه بخش داخلی): لودینگ هم‌اندازهٔ ناحیهٔ پنل و وسط‌چین */
  fill?: boolean;
  children: React.ReactNode;
}

/**
 * حالت بارگذاری / خطا مشترک پنل‌های داشبورد
 */
export function PanelLoadState({
  isLoading,
  isError,
  hasData,
  onRetry,
  errorMessageKey = "common.error",
  emptyMessage,
  fill = false,
  children,
}: PanelLoadStateProps) {
  const { t } = useLocale();

  if (isLoading) {
    return fill ? <AdminPanelLoading /> : <AdminLoadingState variant="orbit" />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t(errorMessageKey)}</p>
        {onRetry && (
          <button
            type="button"
            onClick={() => onRetry()}
            className="text-sm font-dana text-orange-300 hover:underline"
          >
            {t("common.retry")}
          </button>
        )}
      </div>
    );
  }

  if (!hasData) {
    return (
      <p className="py-8 text-center text-sm font-dana text-gray-500">
        {emptyMessage ?? t("common.noData")}
      </p>
    );
  }

  return <>{children}</>;
}

// رنگ اکسنت طلایی پنل ادمین: در تم دارک #fcd34d (orange-300) و در تم لایت
// #d97706 (orange-600) تا روی بستر روشن هم دیده شود. رنگ قبلی #32cd32 دقیقاً
// رنگ پیشفرض پکیج بود و هیچ تغییری نشان نمیداد.

export type AdminLoadingVariant = "orbit" | "dots";

interface AdminLoadingStateProps {
  variant?: AdminLoadingVariant;
  /** متنLoading همانند سایر لودینگها قابلخاموششدن است */
  className?: string;
}

/**
 * لودینگ مرکزی پنلها و المانها: مدل دایره درحالچرخش (`orbit`) یا سه نقطه
 * (`dots`) از پکیج react-loading-indicators. متن خالی است تا با تم پروژه
 * و متنهای چندزبانه تداخل نکند.
 */
export function AdminLoadingState({
  variant = "orbit",
  className = "",
}: AdminLoadingStateProps) {
  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");
  const color = isDark ? "#fcd34d" : "#d97706";
  const shared = {
    color,
    size: "medium" as const,
    text: "",
    textColor: "",
  };
  return (
    <div
      className={`flex w-full items-center justify-center ${
        className || "min-h-[60vh] py-6"
      }`}
    >
      {variant === "orbit" ? (
        <OrbitProgress {...shared} />
      ) : (
        <ThreeDot {...shared} />
      )}
    </div>
  );
}

/**
 * لودینگ تمام‌ناحیه‌ای پنل ادمین (ریشهٔ فرم/لیست).
 *
 * چرا لازم است: از ریشهٔ پنل، والد لودینگ فقط `<main>` است که ارتفاع معین ندارد؛
 * پس min-h به‌تنهایی اسپینر را بالای ناحیه می‌نشاند. با گرفتن همان کلاس چیدمان
 * پنل (ارتفاع هم‌تراز سایدبار در دسکتاپ و ارتفاع ثابت در موبایل) و بزرگ‌شدن
 * خودِ لودینگ با `flex-1`، اسپینر دقیقاً وسط ناحیهٔ فرم می‌نشیند.
 */
export function AdminPanelLoading() {
  return (
    <div
      className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}
    >
      <AdminLoadingState className="flex-1" />
    </div>
  );
}
