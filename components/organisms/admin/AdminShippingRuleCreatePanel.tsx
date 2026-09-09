"use client";

import { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useCreateShippingRule,
  useUpdateShippingRule,
} from "@/hooks/queries/use-admin-catalog-crud";
import type { MockShippingRule } from "@/data/mock-panel-data";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";

interface AdminShippingRuleCreatePanelProps {
  rulesCount: number;
  rule?: MockShippingRule;
  onBack: () => void;
  onCreated: () => void;
}

function ruleToForm(rule: MockShippingRule) {
  return {
    name: rule.name,
    min_weight_grams:
      rule.min_weight_grams != null ? String(rule.min_weight_grams) : "",
    max_weight_grams:
      rule.max_weight_grams != null ? String(rule.max_weight_grams) : "",
    min_qty: rule.min_qty != null ? String(rule.min_qty) : "1",
    max_qty: rule.max_qty != null ? String(rule.max_qty) : "",
    fee: rule.fee,
  };
}

const EMPTY_FORM = {
  name: "",
  min_weight_grams: "",
  max_weight_grams: "",
  min_qty: "1",
  max_qty: "",
  fee: 0,
};

export function AdminShippingRuleCreatePanel({
  rulesCount,
  rule,
  onBack,
  onCreated,
}: AdminShippingRuleCreatePanelProps) {
  const { t } = useLocale();
  const { unitVars } = useCurrency();
  const isEdit = rule != null;
  const create = useCreateShippingRule();
  const update = useUpdateShippingRule();
  const [form, setForm] = useState(() =>
    rule ? ruleToForm(rule) : EMPTY_FORM
  );
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError("");
    setSubmitError(null);
    if (!form.name.trim()) {
      setFieldError(t("admin.validation.nameRequired"));
      return;
    }
    const payload = {
      name: form.name.trim(),
      min_weight_grams: form.min_weight_grams
        ? Number(form.min_weight_grams)
        : null,
      max_weight_grams: form.max_weight_grams
        ? Number(form.max_weight_grams)
        : null,
      min_qty: form.min_qty ? Number(form.min_qty) : null,
      max_qty: form.max_qty ? Number(form.max_qty) : null,
      fee: form.fee,
    };
    try {
      if (isEdit && rule) {
        await update.mutateAsync({
          id: rule.id,
          ...payload,
          is_active: rule.is_active,
          sort_order: rule.sort_order,
        });
      } else {
        await create.mutateAsync({
          ...payload,
          is_active: true,
          sort_order: rulesCount + 1,
        });
      }
      onCreated();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : t("common.error")
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {isEdit
            ? t("admin.catalog.editShippingRuleTitle")
            : t("admin.catalog.createShippingRuleTitle")}
        </h1>
        <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS}>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {submitError && (
            <p className="shrink-0 text-sm font-dana text-red-500">{submitError}</p>
          )}
          <div className="flex min-h-0 flex-1 flex-col gap-4">
            <Input
              label={t("admin.name")}
              value={form.name}
              error={fieldError || undefined}
              inlineError
              onErrorDismiss={() => setFieldError("")}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                if (fieldError) setFieldError("");
              }}
            />
            <div className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-4">
              <Input
                label={t("admin.catalog.minWeight")}
                type="number"
                dir="ltr"
                value={form.min_weight_grams}
                onChange={(e) =>
                  setForm((p) => ({ ...p, min_weight_grams: e.target.value }))
                }
              />
              <Input
                label={t("admin.catalog.maxWeight")}
                type="number"
                dir="ltr"
                value={form.max_weight_grams}
                onChange={(e) =>
                  setForm((p) => ({ ...p, max_weight_grams: e.target.value }))
                }
              />
              <Input
                label={t("admin.catalog.minQty")}
                type="number"
                dir="ltr"
                value={form.min_qty}
                onChange={(e) =>
                  setForm((p) => ({ ...p, min_qty: e.target.value }))
                }
              />
              <Input
                label={t("admin.catalog.maxQty")}
                type="number"
                dir="ltr"
                value={form.max_qty}
                onChange={(e) =>
                  setForm((p) => ({ ...p, max_qty: e.target.value }))
                }
              />
            </div>
            <MoneyInput
              label={t("admin.catalog.shippingFee")}
              placeholder={t("admin.catalog.shippingFeePlaceholder", unitVars)}
              value={form.fee}
              onChange={(fee) => setForm((p) => ({ ...p, fee }))}
            />
          </div>
          <div className="mt-auto shrink-0">
            <button
              type="submit"
              disabled={create.isPending || update.isPending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {create.isPending || update.isPending
                ? t("common.saving")
                : isEdit
                  ? t("common.save")
                  : t("admin.catalog.addRule")}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
