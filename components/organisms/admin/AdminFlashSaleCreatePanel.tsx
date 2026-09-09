"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useCreateFlashSale,
  useUpdateFlashSale,
} from "@/hooks/queries/use-admin-flash-sales";
import { computeFlashSalePrice } from "@/lib/admin-flash-sale-display";
import { formatAmountDigits } from "@/lib/i18n/format";
import { compareIsoGregorian } from "@/lib/i18n/locale-date-picker";
import type { MockFlashSale } from "@/data/mock-panel-data";
import type { AdminProductRow } from "@/types/admin-product";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_DIVIDER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
} from "@/lib/admin-user-panel-layout";

interface AdminFlashSaleCreatePanelProps {
  product: AdminProductRow;
  existingSale?: MockFlashSale;
  onSaved: () => void;
}

export function AdminFlashSaleCreatePanel({
  product,
  existingSale,
  onSaved,
}: AdminFlashSaleCreatePanelProps) {
  const { t, locale } = useLocale();
  const { unitLabel, convert } = useCurrency();
  const isEdit = existingSale != null;
  const create = useCreateFlashSale();
  const update = useUpdateFlashSale();
  const isPending = create.isPending || update.isPending;

  const [discountPercent, setDiscountPercent] = useState(() =>
    existingSale ? String(existingSale.discount_percent) : ""
  );
  const [saleQuantity, setSaleQuantity] = useState(() =>
    existingSale ? String(existingSale.sale_quantity) : ""
  );
  const [startsAt, setStartsAt] = useState(() => existingSale?.starts_at ?? "");
  const [endsAt, setEndsAt] = useState(() => existingSale?.ends_at ?? "");
  const [fieldErrors, setFieldErrors] = useState<{
    discount?: string;
    sale_quantity?: string;
    starts_at?: string;
    ends_at?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [stockExceededMessage, setStockExceededMessage] = useState<string | null>(
    null
  );

  const displayUnitPrice = Math.round(convert(product.price));
  const saleQuantityExceedsStock = t("admin.flashSale.saleQuantityExceedsStock");
  const saleQuantityRequired = t("admin.flashSale.saleQuantityRequired");
  const startsAtRequired = t("admin.flashSale.startsAtRequired");
  const endsAtRequired = t("admin.flashSale.endsAtRequired");
  const endsBeforeStart = t("admin.flashSale.endsBeforeStart");

  function validateSaleQuantity(raw: string): string | undefined {
    if (!raw.trim()) return undefined;
    const qty = Number(raw);
    if (!Number.isNaN(qty) && qty > product.stock) {
      return saleQuantityExceedsStock;
    }
    if (Number.isNaN(qty) || !Number.isInteger(qty) || qty < 1) {
      return saleQuantityRequired;
    }
    return undefined;
  }

  function validateDateRange(
    nextStartsAt: string,
    nextEndsAt: string
  ): { starts_at?: string; ends_at?: string } {
    const dateErrors: { starts_at?: string; ends_at?: string } = {};
    if (!nextStartsAt.trim()) {
      dateErrors.starts_at = startsAtRequired;
    }
    if (!nextEndsAt.trim()) {
      dateErrors.ends_at = endsAtRequired;
    }
    if (
      nextStartsAt.trim() &&
      nextEndsAt.trim() &&
      compareIsoGregorian(nextStartsAt, nextEndsAt) > 0
    ) {
      dateErrors.ends_at = endsBeforeStart;
    }
    return dateErrors;
  }

  const flashSalePriceAmount = useMemo(() => {
    if (!discountPercent.trim()) return null;
    const discount = Number(discountPercent);
    if (Number.isNaN(discount) || discount < 1 || discount > 99) {
      return null;
    }
    return computeFlashSalePrice(displayUnitPrice, discount);
  }, [discountPercent, displayUnitPrice]);

  const flashSalePriceLabel =
    flashSalePriceAmount == null
      ? "—"
      : formatAmountDigits(flashSalePriceAmount, locale);

  const originalPriceLabel = formatAmountDigits(displayUnitPrice, locale);
  const priceUnitSuffix = ` (${unitLabel})`;
  const discountLabel = `${t("admin.discount")} (${t("admin.discountCode.percentShort")})`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const errors: {
      discount?: string;
      sale_quantity?: string;
      starts_at?: string;
      ends_at?: string;
    } = {};
    const discount = Number(discountPercent);
    if (
      !discountPercent.trim() ||
      Number.isNaN(discount) ||
      discount < 1 ||
      discount > 99
    ) {
      errors.discount = t("admin.flashSale.invalidDiscount");
    }

    const qty = Number(saleQuantity);
    const saleQtyError = validateSaleQuantity(saleQuantity);
    if (!saleQuantity.trim()) {
      errors.sale_quantity = saleQuantityRequired;
    } else if (saleQtyError) {
      errors.sale_quantity = saleQtyError;
    }

    Object.assign(errors, validateDateRange(startsAt, endsAt));
    if (stockExceededMessage) {
      errors.sale_quantity = stockExceededMessage;
    }
    if (errors.sale_quantity === saleQuantityExceedsStock) {
      setSaleQuantity("");
      setStockExceededMessage(saleQuantityExceedsStock);
      delete errors.sale_quantity;
    }
    setFieldErrors(errors);
    if (stockExceededMessage || Object.keys(errors).length > 0) return;

    const payload = {
      discount_percent: discount,
      sale_quantity: qty,
      starts_at: startsAt,
      ends_at: endsAt,
      is_active: true,
    };

    try {
      if (isEdit && existingSale) {
        await update.mutateAsync({ id: existingSale.id, ...payload });
      } else {
        await create.mutateAsync({
          product_name: product.name,
          ...payload,
        });
      }
      onSaved();
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message.includes("flash_sale_exists")) {
        setSubmitError(t("admin.flashSale.alreadyExists"));
      } else if (message.includes("invalid_flash_sale_dates")) {
        setFieldErrors({ ends_at: endsBeforeStart });
      } else if (message.includes("flash_sale_quantity_exceeds_stock")) {
        setSaleQuantity("");
        setStockExceededMessage(saleQuantityExceedsStock);
        setFieldErrors({});
      } else if (message.includes("invalid_flash_sale_quantity")) {
        setFieldErrors({ sale_quantity: saleQuantityRequired });
      } else {
        setSubmitError(t("common.error"));
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {submitError && (
            <p className="shrink-0 text-sm font-dana text-red-500">{submitError}</p>
          )}
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-3">
              <div className="col-span-2 min-w-0 lg:col-span-1">
                <Input label={t("admin.product")} value={product.name} readOnly />
              </div>
              <div className="min-w-0">
                <Input
                  label={`${t("admin.flashSale.originalPrice")}${priceUnitSuffix}`}
                  value={originalPriceLabel}
                  readOnly
                  dir="ltr"
                  contentCenter
                />
              </div>
              <div className="min-w-0">
                <Input
                  label={t("admin.stock")}
                  value={String(product.stock)}
                  readOnly
                  dir="ltr"
                  contentCenter
                />
              </div>
              <div className="min-w-0">
                <Input
                  label={t("admin.flashSale.saleQuantity")}
                  type="number"
                  dir="ltr"
                  inputMode="numeric"
                  min={1}
                  max={product.stock}
                  value={saleQuantity}
                  error={fieldErrors.sale_quantity}
                  inlineError
                  inlineErrorOverlay={Boolean(
                    fieldErrors.sale_quantity && saleQuantity.trim()
                  )}
                  quantitySpinners
                  contentCenter
                  onErrorDismiss={() => {
                    setStockExceededMessage(null);
                    setFieldErrors((p) => ({ ...p, sale_quantity: undefined }));
                  }}
                  onChange={(e) => {
                    setStockExceededMessage(null);
                    const next = e.target.value.replace(/\D/g, "");
                    if (next.trim()) {
                      const qty = Number(next);
                      if (!Number.isNaN(qty) && qty > product.stock) {
                        setSaleQuantity("");
                        setStockExceededMessage(saleQuantityExceedsStock);
                        setFieldErrors((p) => ({
                          ...p,
                          sale_quantity: undefined,
                        }));
                        return;
                      }
                    }
                    setSaleQuantity(next);
                    setFieldErrors((p) => ({
                      ...p,
                      sale_quantity: validateSaleQuantity(next),
                    }));
                  }}
                />
                {stockExceededMessage && (
                  <p
                    className="mt-1 text-xs font-dana text-red-500 dark:text-red-400"
                    role="alert"
                  >
                    {stockExceededMessage}
                  </p>
                )}
              </div>
              <div className="min-w-0">
                <Input
                  label={discountLabel}
                  type="number"
                  dir="ltr"
                  inputMode="numeric"
                  min={1}
                  max={99}
                  value={discountPercent}
                  error={fieldErrors.discount}
                  inlineError
                  inlineErrorOverlay={Boolean(
                    fieldErrors.discount && discountPercent.trim()
                  )}
                  contentCenter
                  onErrorDismiss={() =>
                    setFieldErrors((p) => ({ ...p, discount: undefined }))
                  }
                  onChange={(e) => {
                    const next = e.target.value.replace(/\D/g, "").slice(0, 2);
                    setDiscountPercent(next);
                    if (fieldErrors.discount) {
                      setFieldErrors((p) => ({ ...p, discount: undefined }));
                    }
                  }}
                />
              </div>
              <div className="col-span-2 min-w-0 lg:col-span-1">
                <Input
                  label={`${t("admin.flashSale.price")}${priceUnitSuffix}`}
                  value={flashSalePriceLabel}
                  readOnly
                  dir="ltr"
                  contentCenter
                />
              </div>
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-2">
              <AdminLocaleDateField
                label={t("admin.flashSale.startsAt")}
                trailingIcon="calendar"
                value={startsAt}
                onChange={(next) => {
                  setStartsAt(next);
                  setFieldErrors((p) => {
                    const merged = { ...p };
                    if (next.trim()) delete merged.starts_at;
                    if (next.trim() && endsAt.trim()) {
                      if (compareIsoGregorian(next, endsAt) > 0) {
                        merged.ends_at = endsBeforeStart;
                      } else if (merged.ends_at === endsBeforeStart) {
                        delete merged.ends_at;
                      }
                    }
                    return merged;
                  });
                }}
                maxDate={endsAt.trim() || undefined}
                error={fieldErrors.starts_at}
                inlineError
                contentCenter
                onErrorDismiss={() =>
                  setFieldErrors((p) => ({ ...p, starts_at: undefined }))
                }
              />
              <AdminLocaleDateField
                label={t("admin.ends")}
                trailingIcon="calendar-clock"
                value={endsAt}
                onChange={(next) => {
                  setEndsAt(next);
                  setFieldErrors((p) => {
                    const merged = { ...p };
                    if (next.trim()) delete merged.ends_at;
                    if (startsAt.trim() && next.trim()) {
                      if (compareIsoGregorian(startsAt, next) > 0) {
                        merged.ends_at = endsBeforeStart;
                      } else if (merged.ends_at === endsBeforeStart) {
                        delete merged.ends_at;
                      }
                    }
                    return merged;
                  });
                }}
                minDate={startsAt.trim() || undefined}
                error={fieldErrors.ends_at}
                inlineError
                contentCenter
                onErrorDismiss={() =>
                  setFieldErrors((p) => ({ ...p, ends_at: undefined }))
                }
              />
            </div>
          </div>
          <div
            className={`mt-auto w-full shrink-0 border-t pt-2 ${ADMIN_USER_DIVIDER_CLASS}`}
          >
            <button
              type="submit"
              disabled={isPending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {isPending
                ? t("common.saving")
                : isEdit
                  ? t("admin.flashSale.save")
                  : t("admin.flashSale.register")}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
