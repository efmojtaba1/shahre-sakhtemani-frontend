"use client";

import type { ReactNode } from "react";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  DISCOUNT_CODE_LIST_FILTERS,
  type DiscountCodeListFilter,
} from "@/lib/admin-discount-code-search";

interface AdminDiscountCodeListFiltersProps {
  value: DiscountCodeListFilter;
  onChange: (value: DiscountCodeListFilter) => void;
}

export function AdminDiscountCodeListFilters({
  value,
  onChange,
}: AdminDiscountCodeListFiltersProps) {
  const { t } = useLocale();

  function listFilterLabel(filter: DiscountCodeListFilter): ReactNode {
    switch (filter) {
      case "all":
        return t("admin.discountCode.filterAll");
      case "percent":
        return t("admin.discountCode.typePercent");
      case "fixed":
        return t("admin.discountCode.typeFixed");
      case "active":
        return t("admin.active");
      case "inactive":
        return t("admin.inactive");
      case "expired":
        return t("status.expired");
    }
  }

  return (
    <AdminPanelSearchStatusFilters
      filters={DISCOUNT_CODE_LIST_FILTERS}
      value={value}
      onChange={onChange}
      getLabel={listFilterLabel}
      ariaLabel={t("admin.discountCode.listFilter")}
      variant="dropdown"
    />
  );
}
