"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useMemo, useState, type ReactNode } from "react";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { AdminLocaleTimeField } from "@/components/molecules/admin/AdminLocaleTimeField";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useCreateDiscountCode,
  useUpdateDiscountCode,
} from "@/hooks/queries/use-admin-discount-codes";
import {
  combineDiscountCodeDateTime,
  compareDiscountCodeRange,
  splitDiscountCodeDateTime,
} from "@/lib/discount-code-datetime";
import type {
  DiscountCodeTypeDto,
  MockDiscountCode,
} from "@/data/mock-panel-data";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_DIVIDER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";

interface AdminDiscountCodeCreatePanelProps {
  existing?: MockDiscountCode;
  onBack: () => void;
  onSaved: () => void;
}

const TYPE_OPTIONS: { id: DiscountCodeTypeDto; nameKey: string }[] = [
  { id: "percent", nameKey: "admin.discountCode.typePercent" },
  { id: "fixed", nameKey: "admin.discountCode.typeFixed" },
];

function labelWithUnit(text: string, unit: string): ReactNode {
  return (
    <>
      {text}{" "}
      <span className="font-normal text-zinc-500 dark:text-gray-400">({unit})</span>
    </>
  );
}

function FieldLabel({ text, unit }: { text: string; unit?: string }): ReactNode {
  return unit ? labelWithUnit(text, unit) : text;
}

const MOBILE_MONEY_FIELD_CLASS =
  "max-lg:min-h-[42px] max-lg:px-2 max-lg:py-2.5 max-lg:text-xs max-lg:placeholder:text-[11px]";

const VALUE_ROW_FIELD_CLASS = "max-lg:min-h-[42px] max-lg:py-2.5";

function codeToForm(row: MockDiscountCode) {
  const starts = splitDiscountCodeDateTime(row.starts_at);
  const ends = splitDiscountCodeDateTime(row.ends_at);
  return {
    code: row.code,
    type: row.type,
    valuePercent: row.type === "percent" ? String(row.value) : "",
    valueFixed: row.type === "fixed" ? row.value : 0,
    minOrderAmount: row.min_order_amount,
    maxDiscountAmount: row.max_discount_amount ?? 0,
    startsAt: starts.date,
    startsAtTime: starts.time,
    endsAt: ends.date,
    endsAtTime: ends.time,
    isActive: row.is_active,
  };
}

export function AdminDiscountCodeCreatePanel({
  existing,
  onBack,
  onSaved,
}: AdminDiscountCodeCreatePanelProps) {
  const { t } = useLocale();
  const { unitLabel } = useCurrency();
  const isEdit = existing != null;
  const create = useCreateDiscountCode();
  const update = useUpdateDiscountCode();
  const isPending = create.isPending || update.isPending;

  const typeOptions = useMemo(
    () =>
      TYPE_OPTIONS.map((o) => ({
        id: o.id,
        name: t(o.nameKey),
      })),
    [t]
  );

  const [form, setForm] = useState(() =>
    existing
      ? codeToForm(existing)
      : {
          code: "",
          type: "percent" as DiscountCodeTypeDto,
          valuePercent: "",
          valueFixed: 0,
          minOrderAmount: 0,
          maxDiscountAmount: 0,
          startsAt: "",
          startsAtTime: "",
          endsAt: "",
          endsAtTime: "23:59",
          isActive: true,
        }
  );
  const [fieldErrors, setFieldErrors] = useState<{
    code?: string;
    type?: string;
    value?: string;
    starts_at?: string;
    ends_at?: string;
    starts_at_time?: string;
    ends_at_time?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const mobileMoneyPlaceholder = t("admin.discountCode.moneyPlaceholderMobile");

  const startsAtRequired = t("admin.flashSale.startsAtRequired");
  const endsAtRequired = t("admin.flashSale.endsAtRequired");
  const endsBeforeStart = t("admin.flashSale.endsBeforeStart");

  function validateDates(
    nextStarts: string,
    nextStartsTime: string,
    nextEnds: string,
    nextEndsTime: string
  ) {
    const errors: {
      starts_at?: string;
      ends_at?: string;
      starts_at_time?: string;
      ends_at_time?: string;
    } = {};
    if (!nextStarts.trim()) errors.starts_at = startsAtRequired;
    if (!nextEnds.trim()) errors.ends_at = endsAtRequired;
    if (!nextStartsTime.trim()) errors.starts_at_time = startsAtRequired;
    if (!nextEndsTime.trim()) errors.ends_at_time = endsAtRequired;
    if (
      nextStarts.trim() &&
      nextEnds.trim() &&
      nextStartsTime.trim() &&
      nextEndsTime.trim()
    ) {
      const startsIso = combineDiscountCodeDateTime(nextStarts, nextStartsTime);
      const endsIso = combineDiscountCodeDateTime(nextEnds, nextEndsTime);
      if (compareDiscountCodeRange(startsIso, endsIso) > 0) {
        errors.ends_at = endsBeforeStart;
      }
    }
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const errors: typeof fieldErrors = {};
    const code = form.code.trim().toUpperCase();
    if (!code) {
      errors.code = t("admin.discountCode.codeRequired");
    }

    let value = 0;
    if (form.type === "percent") {
      const pct = Number(form.valuePercent);
      if (
        !form.valuePercent.trim() ||
        Number.isNaN(pct) ||
        pct < 1 ||
        pct > 99
      ) {
        errors.value = t("admin.flashSale.invalidDiscount");
      } else {
        value = pct;
      }
    } else {
      const amount = Math.round(form.valueFixed);
      if (amount < 1) {
        errors.value = t("admin.discountCode.fixedAmountRequired");
      } else {
        value = amount;
      }
    }

    const dateErrors = validateDates(
      form.startsAt,
      form.startsAtTime,
      form.endsAt,
      form.endsAtTime
    );
    Object.assign(errors, dateErrors);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const maxDiscount =
      form.type === "fixed"
        ? value
        : form.maxDiscountAmount > 0
          ? Math.round(form.maxDiscountAmount)
          : null;
    const minOrder = Math.round(form.minOrderAmount);

    const payload = {
      code,
      type: form.type,
      value,
      min_order_amount: minOrder,
      max_discount_amount: maxDiscount,
      starts_at: combineDiscountCodeDateTime(form.startsAt, form.startsAtTime),
      ends_at: combineDiscountCodeDateTime(form.endsAt, form.endsAtTime),
      is_active: form.isActive,
    };

    try {
      if (isEdit && existing) {
        await update.mutateAsync({ id: existing.id, ...payload });
      } else {
        await create.mutateAsync(payload);
      }
      onSaved();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "discount_code_exists") {
        setFieldErrors({ code: t("admin.discountCode.codeExists") });
        return;
      }
      setSubmitError(err instanceof Error ? err.message : t("common.error"));
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {isEdit
            ? t("admin.discountCode.editTitle")
            : t("admin.discountCode.createTitle")}
        </h1>
        <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {submitError && (
            <p className="shrink-0 text-sm font-dana text-red-500">{submitError}</p>
          )}

          <div className="flex min-h-0 flex-1 flex-col max-lg:gap-3.5 lg:gap-4">
            <div className="grid shrink-0 grid-cols-2 gap-2">
              <div className="min-w-0">
                <Input
                  label={t("admin.discountCode.code")}
                  value={form.code}
                  dir="ltr"
                  contentCenter
                  error={fieldErrors.code}
                  inlineError
                  onErrorDismiss={() =>
                    setFieldErrors((p) => ({ ...p, code: undefined }))
                  }
                  onChange={(e) => {
                    setForm((p) => ({
                      ...p,
                      code: e.target.value,
                    }));
                    if (fieldErrors.code) {
                      setFieldErrors((p) => ({ ...p, code: undefined }));
                    }
                  }}
                />
              </div>
              <div className="min-w-0">
                <SearchableSelect
                  label={t("admin.discountCode.type")}
                  searchable={false}
                  options={typeOptions}
                  value={
                    typeOptions.find((o) => o.id === form.type)?.name ?? ""
                  }
                  selectedId={form.type}
                  error={fieldErrors.type}
                  inlineError
                  onErrorDismiss={() =>
                    setFieldErrors((p) => ({ ...p, type: undefined }))
                  }
                  onChange={(_name, id) => {
                    if (id == null) return;
                    setForm((p) => ({
                      ...p,
                      type: String(id) as DiscountCodeTypeDto,
                    }));
                  }}
                  required
                />
              </div>
            </div>

            <div
              className={`grid shrink-0 items-stretch gap-2 grid-cols-2 ${
                form.type === "percent" ? "lg:grid-cols-3" : ""
              }`}
            >
              <div className="flex min-h-0 min-w-0 flex-col">
                {form.type === "percent" ? (
                  <Input
                    label={t("admin.discountCode.percentValue")}
                    type="number"
                    dir="ltr"
                    inputMode="numeric"
                    compactNumbers
                    min={1}
                    max={99}
                    contentCenter
                    fillHeight
                    className={VALUE_ROW_FIELD_CLASS}
                    value={form.valuePercent}
                    error={fieldErrors.value}
                    inlineError
                    onErrorDismiss={() =>
                      setFieldErrors((p) => ({ ...p, value: undefined }))
                    }
                    onChange={(e) => {
                      const next = e.target.value.replace(/\D/g, "").slice(0, 2);
                      setForm((p) => ({ ...p, valuePercent: next }));
                      if (fieldErrors.value) {
                        setFieldErrors((p) => ({ ...p, value: undefined }));
                      }
                    }}
                    placeholder="%"
                  />
                ) : (
                  <MoneyInput
                    label={
                      <FieldLabel
                        text={t("admin.discountCode.fixedValue")}
                        unit={unitLabel}
                      />
                    }
                    showUnitAdornment={false}
                    contentCenter
                    fillHeight
                    compact
                    placeholderMobile={mobileMoneyPlaceholder}
                    inputClassName={MOBILE_MONEY_FIELD_CLASS}
                    value={form.valueFixed}
                    error={fieldErrors.value}
                    inlineError
                    onErrorDismiss={() =>
                      setFieldErrors((p) => ({ ...p, value: undefined }))
                    }
                    onChange={(valueFixed) => {
                      setForm((p) => ({ ...p, valueFixed }));
                      if (fieldErrors.value) {
                        setFieldErrors((p) => ({ ...p, value: undefined }));
                      }
                    }}
                  />
                )}
              </div>
              <div className="flex min-h-0 min-w-0 flex-col">
                <MoneyInput
                  label={
                    <FieldLabel
                      text={t("admin.discountCode.minOrderAmount")}
                      unit={unitLabel}
                    />
                  }
                  showUnitAdornment={false}
                  contentCenter
                  fillHeight
                  compact
                  placeholderMobile={mobileMoneyPlaceholder}
                  inputClassName={MOBILE_MONEY_FIELD_CLASS}
                  value={form.minOrderAmount}
                  onChange={(minOrderAmount) =>
                    setForm((p) => ({ ...p, minOrderAmount }))
                  }
                />
              </div>
              {form.type === "percent" && (
                <div className="hidden min-h-0 min-w-0 flex-col lg:flex">
                  <MoneyInput
                    label={
                      <FieldLabel
                        text={t("admin.discountCode.maxDiscountAmount")}
                        unit={unitLabel}
                      />
                    }
                    showUnitAdornment={false}
                    contentCenter
                    fillHeight
                    compact
                    placeholderMobile={mobileMoneyPlaceholder}
                    inputClassName={MOBILE_MONEY_FIELD_CLASS}
                    value={form.maxDiscountAmount}
                    onChange={(maxDiscountAmount) =>
                      setForm((p) => ({ ...p, maxDiscountAmount }))
                    }
                  />
                </div>
              )}
            </div>

            {form.type === "percent" && (
              <div className="grid shrink-0 gap-2 lg:hidden">
                <MoneyInput
                  label={
                    <FieldLabel
                      text={t("admin.discountCode.maxDiscountAmount")}
                      unit={unitLabel}
                    />
                  }
                  showUnitAdornment={false}
                  contentCenter
                  fillHeight
                  compact
                  placeholderMobile={mobileMoneyPlaceholder}
                  inputClassName={MOBILE_MONEY_FIELD_CLASS}
                  value={form.maxDiscountAmount}
                  onChange={(maxDiscountAmount) =>
                    setForm((p) => ({ ...p, maxDiscountAmount }))
                  }
                />
              </div>
            )}

            <div className="grid shrink-0 grid-cols-2 gap-2">
              <AdminLocaleDateField
                label={t("admin.flashSale.startsAt")}
                trailingIcon="calendar"
                compactValue
                value={form.startsAt}
                onChange={(next) => {
                  setForm((p) => ({ ...p, startsAt: next }));
                  setFieldErrors((prev) => {
                    const merged = { ...prev };
                    if (next.trim()) delete merged.starts_at;
                    return merged;
                  });
                }}
                maxDate={form.endsAt.trim() || undefined}
                error={fieldErrors.starts_at}
                inlineError
                contentCenter
                onErrorDismiss={() =>
                  setFieldErrors((p) => ({ ...p, starts_at: undefined }))
                }
              />
              <AdminLocaleTimeField
                label={t("admin.discountCode.startsAtTime")}
                contentCenter
                compactValue
                value={form.startsAtTime}
                error={fieldErrors.starts_at_time}
                inlineError
                onErrorDismiss={() =>
                  setFieldErrors((p) => ({ ...p, starts_at_time: undefined }))
                }
                onChange={(startsAtTime) => {
                  setForm((p) => ({ ...p, startsAtTime }));
                  if (fieldErrors.starts_at_time) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      starts_at_time: undefined,
                    }));
                  }
                }}
              />
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-2">
              <AdminLocaleDateField
                label={t("admin.ends")}
                trailingIcon="calendar-clock"
                compactValue
                value={form.endsAt}
                onChange={(next) => {
                  setForm((p) => ({ ...p, endsAt: next }));
                  setFieldErrors((prev) => {
                    const merged = { ...prev };
                    if (next.trim()) delete merged.ends_at;
                    return merged;
                  });
                }}
                minDate={form.startsAt.trim() || undefined}
                error={fieldErrors.ends_at}
                inlineError
                contentCenter
                onErrorDismiss={() =>
                  setFieldErrors((p) => ({ ...p, ends_at: undefined }))
                }
              />
              <AdminLocaleTimeField
                label={t("admin.discountCode.endsAtTime")}
                contentCenter
                compactValue
                value={form.endsAtTime}
                error={fieldErrors.ends_at_time}
                inlineError
                onErrorDismiss={() =>
                  setFieldErrors((p) => ({ ...p, ends_at_time: undefined }))
                }
                onChange={(endsAtTime) => {
                  setForm((p) => ({ ...p, endsAtTime }));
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
            className={`w-full shrink-0 border-t max-lg:mt-[22px] max-lg:pt-0 lg:mt-auto pt-2 lg:pt-3 ${ADMIN_USER_DIVIDER_CLASS}`}
          >
            <button
              type="submit"
              disabled={isPending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {isPending
                ? <AdminLoadingState variant="dots" className="min-h-6" />
                : isEdit
                  ? t("common.save")
                  : t("admin.discountCode.register")}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
