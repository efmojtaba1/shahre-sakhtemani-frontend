"use client";

import { useLocale } from "@/components/providers/LocaleProvider";

interface PanelLoadStateProps {
  isLoading: boolean;
  isError: boolean;
  hasData: boolean;
  onRetry?: () => void;
  errorMessageKey?: string;
  emptyMessage?: React.ReactNode;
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
  children,
}: PanelLoadStateProps) {
  const { t } = useLocale();

  if (isLoading) {
    return <p className="font-dana text-gray-500">{t("common.loading")}</p>;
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
