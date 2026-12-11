"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useMemo, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { AdminLocaleTimeField } from "@/components/molecules/admin/AdminLocaleTimeField";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useCreateFlashSale,
  useUpdateFlashSale,
} from "@/hooks/queries/use-admin-flash-sales";
import {
  computeFlashSalePrice,
} from "@/lib/admin-flash-sale-display";
import {
  ensureDigitsForLocale,
  formatAmountDigits,
  formatIntegerDigits,
  normalizeAmountDigits,
} from "@/lib/i18n/format";
import {
  combineDiscountCodeDateTime,
  compareDiscountCodeRange,
  splitDiscountCodeDateTime,
} from "@/lib/discount-code-datetime";
import type {
  FlashSaleDiscountType,
  MockFlashSale,
} from "@/data/mock-panel-data";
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

const TYPE_OPTIONS: { id: FlashSaleDiscountType; nameKey: string }[] = [
  { id: "percent", nameKey: "admin.flashSale.typePercent" },
  { id: "fixed", nameKey: "admin.flashSale.typeFixed" },
];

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

  // نوع تخفیف: درصدی یا مبلغی
  const [discountType, setDiscountType] = useState<FlashSaleDiscountType>(
    () => {
      const fromSale = existingSale?.discount_type;
      if (fromSale === "percent" || fromSale === "fixed") return fromSale;
      // fallback: اگر فروش قدیمی ثبت شده ولی نوع نداشته، درصدی در نظر گرفته می‌شود
      return "percent";
    }
  );

  // درصد تخفیف (وقتی نوع = percent)
  const [discountPercent, setDiscountPercent] = useState(() =>
    existingSale ? String(existingSale.discount_percent ?? "") : ""
  );

  // مبلغ تخفیف (وقتی نوع = fixed) — به واحد پولی نمایش
  const [discountAmount, setDiscountAmount] = useState(() => {
    const raw = existingSale?.discount_amount;
    if (raw == null) return 0;
    return Math.round(convert(raw));
  });

  const [saleQuantity, setSaleQuantity] = useState(() =>
    existingSale ? String(existingSale.sale_quantity) : ""
  );

  const [startsAt, setStartsAt] = useState(() => {
    if (!existingSale) return "";
    return splitDiscountCodeDateTime(existingSale.starts_at).date;
  });
  const [startsAtTime, setStartsAtTime] = useState(() => {
    if (!existingSale) return "";
    return splitDiscountCodeDateTime(existingSale.starts_at).time;
  });
  const [endsAt, setEndsAt] = useState(() => {
    if (!existingSale) return "";
    return splitDiscountCodeDateTime(existingSale.ends_at).date;
  });
  const [endsAtTime, setEndsAtTime] = useState(() => {
    if (!existingSale) return "23:59";
    return splitDiscountCodeDateTime(existingSale.ends_at).time;
  });

  const [fieldErrors, setFieldErrors] = useState<{
    discount?: string;
    sale_quantity?: string;
    starts_at?: string;
    starts_at_time?: string;
    ends_at?: string;
    ends_at_time?: string;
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
  const invalidDiscount = t("admin.flashSale.invalidDiscount");
  const invalidFixedDiscount = t("admin.flashSale.invalidFixedDiscount");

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
      compareDiscountCodeRange(
        combineDiscountCodeDateTime(nextStartsAt, startsAtTime),
        combineDiscountCodeDateTime(nextEndsAt, endsAtTime)
      ) > 0
    ) {
      dateErrors.ends_at = endsBeforeStart;
    }
    return dateErrors;
  }

  // مقدار عددی تخفیف جاری (بر اساس نوع انتخاب‌شده)
  const currentDiscountValue = useMemo(() => {
    if (discountType === "fixed") {
      const amount = Math.round(discountAmount);
      return Number.isFinite(amount) && amount > 0 ? amount : 0;
    }
    const pct = Number(discountPercent);
    if (discountPercent.trim() === "" || Number.isNaN(pct)) return 0;
    return pct;
  }, [discountType, discountPercent, discountAmount]);

  const isDiscountValid = useMemo(() => {
    if (discountType === "fixed") {
      return Math.round(discountAmount) > 0;
    }
    const pct = Number(discountPercent);
    return (
      discountPercent.trim() !== "" &&
      !Number.isNaN(pct) &&
      pct >= 1 &&
      pct <= 99
    );
  }, [discountType, discountPercent, discountAmount]);

  const flashSalePriceAmount = useMemo(() => {
    if (!isDiscountValid) return null;
    return computeFlashSalePrice(
      displayUnitPrice,
      currentDiscountValue,
      discountType
    );
  }, [isDiscountValid, currentDiscountValue, displayUnitPrice, discountType]);

  const flashSalePriceLabel =
    flashSalePriceAmount == null
      ? "—"
      : formatAmountDigits(flashSalePriceAmount, locale);

  const originalPriceLabel = formatAmountDigits(displayUnitPrice, locale);
  const priceUnitSuffix = ` (${unitLabel})`;
  const discountLabel = `${t("admin.discount")} (${t(
    "admin.flashSale.typePercent"
  )})`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const errors: {
      discount?: string;
      sale_quantity?: string;
      starts_at?: string;
      starts_at_time?: string;
      ends_at?: string;
      ends_at_time?: string;
    } = {};

    if (discountType === "fixed") {
      if (Math.round(discountAmount) <= 0) {
        errors.discount = invalidFixedDiscount;
      }
    } else {
      const discount = Number(discountPercent);
      if (
        !discountPercent.trim() ||
        Number.isNaN(discount) ||
        discount < 1 ||
        discount > 99
      ) {
        errors.discount = invalidDiscount;
      }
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
      discount_type: discountType,
      discount_percent: discountType === "percent" ? Number(discountPercent) : 0,
      discount_amount:
        discountType === "fixed" ? Math.round(discountAmount) : 0,
      sale_quantity: qty,
      starts_at: combineDiscountCodeDateTime(startsAt, startsAtTime),
      ends_at: combineDiscountCodeDateTime(endsAt, endsAtTime),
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
      const status = (err as Error & { status?: number }).status;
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
      } else if (status === 401) {
        setSubmitError(t("admin.flashSale.sessionExpired"));
      } else if (status === 403) {
        setSubmitError(t("admin.flashSale.noPermission"));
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
            <div className="grid shrink-0 grid-cols-6 gap-2 lg:grid-cols-12">
              {/* ردیف اول: محصول، موجودی و قیمت اصلی */}
              <div className="col-span-6 min-w-0 lg:col-span-6">
                <Input label={t("admin.product")} value={product.name} readOnly />
              </div>
              <div className="col-span-3 min-w-0 lg:col-span-3">
                <Input
                  label={t("admin.stock")}
                  value={formatIntegerDigits(product.stock, locale)}
                  readOnly
                  dir="ltr"
                  contentCenter
                />
              </div>
              <div className="col-span-3 min-w-0 lg:col-span-3">
                <Input
                  label={`${t("admin.flashSale.originalPrice")}${priceUnitSuffix}`}
                  value={originalPriceLabel}
                  readOnly
                  dir="ltr"
                  contentCenter
                />
              </div>

              {/* ردیف دوم: نوع و مقدار تخفیف، تعداد و قیمت فروش ویژه */}
              {/* نوع تخفیف: درصدی / مبلغی */}
              <div className="col-span-3 min-w-0 lg:col-span-3">
                <SearchableSelect
                  label={t("admin.flashSale.discountType")}
                  searchable={false}
                  options={TYPE_OPTIONS.map((opt) => ({
                    id: opt.id,
                    name: t(opt.nameKey),
                  }))}
                  value={t(TYPE_OPTIONS.find((o) => o.id === discountType)?.nameKey ?? "admin.flashSale.typePercent")}
                  selectedId={discountType}
                  error={fieldErrors.discount}
                  inlineError
                  onErrorDismiss={() =>
                    setFieldErrors((p) => ({ ...p, discount: undefined }))
                  }
                  onChange={(_name, id) => {
                    if (id !== "percent" && id !== "fixed") return;
                    // درصدی → مبلغی: مبلغ تخفیف از همان درصد قبلی روی قیمت اصلی محاسبه و درج می‌شود
                    if (id === "fixed" && discountType === "percent") {
                      const pct = Number(discountPercent);
                      if (
                        discountPercent.trim() !== "" &&
                        Number.isFinite(pct) &&
                        pct >= 1 &&
                        pct <= 99 &&
                        displayUnitPrice > 0
                      ) {
                        setDiscountAmount(
                          Math.round((displayUnitPrice * pct) / 100)
                        );
                      }
                    }
                    // مبلغی → درصدی: درصد معادل از قیمت اصلی محاسبه می‌شود.
                    if (id === "percent" && discountType === "fixed") {
                      const amount = Math.round(discountAmount);
                      if (amount > 0 && displayUnitPrice > 0) {
                        setDiscountPercent(
                          String(
                            Math.min(
                              99,
                              Math.max(
                                1,
                                Math.round((amount / displayUnitPrice) * 100)
                              )
                            )
                          )
                        );
                      }
                    }
                    setDiscountType(id);
                    if (fieldErrors.discount) {
                      setFieldErrors((p) => ({ ...p, discount: undefined }));
                    }
                  }}
                />
              </div>

              {/* مقدار تخفیف — درصدی یا مبلغی */}
              {discountType === "fixed" ? (
                <div className="col-span-3 min-w-0 lg:col-span-3">
                  <MoneyInput
                    label={`${t("admin.flashSale.discountAmount")} (${unitLabel})`}
                    placeholder={t("admin.flashSale.discountAmountPlaceholder")}
                    showUnitAdornment={false}
                    compact
                    value={discountAmount}
                    onChange={(value) => {
                      setDiscountAmount(value);
                      if (fieldErrors.discount) {
                        setFieldErrors((p) => ({ ...p, discount: undefined }));
                      }
                    }}
                    dir="ltr"
                    min={0}
                    error={fieldErrors.discount}
                    inlineError
                    contentCenter
                    className="!text-center"
                    onErrorDismiss={() =>
                      setFieldErrors((p) => ({ ...p, discount: undefined }))
                    }
                  />
                </div>
              ) : (
                <div className="col-span-3 min-w-0 lg:col-span-3">
                  <Input
                    label={discountLabel}
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    placeholder={t("admin.flashSale.discountPercentPlaceholder")}
                    min={1}
                    max={99}
                    value={ensureDigitsForLocale(discountPercent, locale)}
                    error={fieldErrors.discount}
                    inlineError
                    inlineErrorOverlay={Boolean(
                      fieldErrors.discount && discountPercent.trim()
                    )}
                    contentCenter
                    className="!text-center"
                    onErrorDismiss={() =>
                      setFieldErrors((p) => ({ ...p, discount: undefined }))
                    }
                    onChange={(e) => {
                      // ارقام فارسی/عربی به لاتین نرمال می‌شود؛ state همیشه لاتین
                      const next = normalizeAmountDigits(e.target.value)
                        .replace(/\D/g, "")
                        .slice(0, 2);
                      setDiscountPercent(next);
                      if (fieldErrors.discount) {
                        setFieldErrors((p) => ({ ...p, discount: undefined }));
                      }
                    }}
                  />
                </div>
              )}

              <div className="col-span-3 min-w-0 max-lg:[&_label]:text-xs lg:col-span-3">
                <Input
                  label={t("admin.flashSale.saleQuantity")}
                  type="text"
                  dir="ltr"
                  inputMode="numeric"
                  min={1}
                  max={product.stock}
                  value={ensureDigitsForLocale(saleQuantity, locale)}
                  error={fieldErrors.sale_quantity}
                  inlineError
                  inlineErrorOverlay={Boolean(
                    fieldErrors.sale_quantity && saleQuantity.trim()
                  )}
                  quantitySpinners
                  contentCenter
                  className="!text-center"
                  onErrorDismiss={() => {
                    setStockExceededMessage(null);
                    setFieldErrors((p) => ({ ...p, sale_quantity: undefined }));
                  }}
                  onChange={(e) => {
                    setStockExceededMessage(null);
                    // ارقام فارسی/عربی به لاتین نرمال می‌شود؛ state همیشه لاتین
                    const next = normalizeAmountDigits(e.target.value).replace(
                      /\D/g,
                      ""
                    );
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

              {/* قیمت فروش ویژه — خودکار محاسبه می‌شود؛ موبایل: نیم ردیف کنار تعداد */}
              <div className="col-span-3 min-w-0 max-lg:[&_label]:text-xs lg:col-span-3">
                <Input
                  label={`${t("admin.flashSale.price")}${priceUnitSuffix}`}
                  value={flashSalePriceLabel}
                  readOnly
                  onFocus={(event) => event.currentTarget.blur()}
                  dir="ltr"
                  contentCenter
                />
              </div>
            </div>

            {/* تاریخ و ساعت شروع */}
            <div className="grid shrink-0 grid-cols-2 gap-2">
              <AdminLocaleDateField
                label={t("admin.flashSale.startsAt")}
                centerAboveOnMobile
                trailingIcon="calendar"
                compactValue
                value={startsAt}
                onChange={(next) => {
                  setStartsAt(next);
                  setFieldErrors((p) => {
                    const merged = { ...p };
                    if (next.trim()) delete merged.starts_at;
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
              <AdminLocaleTimeField
                label={t("admin.flashSale.startsAtTime")}
                contentCenter
                compactValue
                value={startsAtTime}
                error={fieldErrors.starts_at_time}
                inlineError
                onErrorDismiss={() =>
                  setFieldErrors((p) => ({ ...p, starts_at_time: undefined }))
                }
                onChange={(startsAtTime) => {
                  setStartsAtTime(startsAtTime);
                  if (fieldErrors.starts_at_time) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      starts_at_time: undefined,
                    }));
                  }
                }}
              />
            </div>

            {/* تاریخ و ساعت پایان */}
            <div className="grid shrink-0 grid-cols-2 gap-2">
              <AdminLocaleDateField
                label={t("admin.flashSale.endsAt")}
                centerAboveOnMobile
                trailingIcon="calendar"
                compactValue
                value={endsAt}
                onChange={(next) => {
                  setEndsAt(next);
                  setFieldErrors((p) => {
                    const merged = { ...p };
                    if (next.trim()) delete merged.ends_at;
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
              <AdminLocaleTimeField
                label={t("admin.flashSale.endsAtTime")}
                contentCenter
                compactValue
                value={endsAtTime}
                error={fieldErrors.ends_at_time}
                inlineError
                onErrorDismiss={() =>
                  setFieldErrors((p) => ({ ...p, ends_at_time: undefined }))
                }
                onChange={(endsAtTime) => {
                  setEndsAtTime(endsAtTime);
                  if (fieldErrors.ends_at_time) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      ends_at_time: undefined,
                    }));
                  }
                }}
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
                ? <AdminLoadingState variant="dots" className="min-h-6" />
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