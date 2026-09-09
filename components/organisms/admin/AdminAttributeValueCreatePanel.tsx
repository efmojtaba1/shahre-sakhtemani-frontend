"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";

interface AdminAttributeValueCreatePanelProps {
  title: string;
  submitLabel: string;
  onBack: () => void;
  onCreated: () => void;
  onCreate: (value: string) => Promise<void>;
  isPending?: boolean;
  isDuplicate?: (value: string) => boolean;
}

export function AdminAttributeValueCreatePanel({
  title,
  submitLabel,
  onBack,
  onCreated,
  onCreate,
  isPending = false,
  isDuplicate,
}: AdminAttributeValueCreatePanelProps) {
  const { t } = useLocale();
  const [value, setValue] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const trimmedValue = value.trim();
  const isExactDuplicate = useMemo(
    () => (isDuplicate ? isDuplicate(trimmedValue) : false),
    [isDuplicate, trimmedValue]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError("");
    setSubmitError(null);
    if (!trimmedValue) {
      setFieldError(t("admin.attributeValues.valueRequired"));
      return;
    }
    if (isExactDuplicate) {
      setFieldError(t("admin.attributeValues.duplicate"));
      return;
    }
    try {
      await onCreate(trimmedValue);
      onCreated();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : t("common.error")
      );
    }
  }

  const inputError =
    fieldError ||
    (isExactDuplicate ? t("admin.attributeValues.duplicate") : "");

  return (
    <form onSubmit={handleSubmit} noValidate className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {title}
        </h1>
        <button
          type="button"
          onClick={onBack}
          className={ADMIN_USER_SECONDARY_ACTION_CLASS}
        >
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS}>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {submitError && (
            <p className="shrink-0 text-sm font-dana text-red-500">{submitError}</p>
          )}
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <Input
              label={t("admin.attributeValues.value")}
              value={value}
              error={inputError || undefined}
              inlineError
              onErrorDismiss={() => setFieldError("")}
              onChange={(e) => {
                setValue(e.target.value);
                if (fieldError) setFieldError("");
              }}
            />
          </div>
          <div className="mt-auto shrink-0">
            <button
              type="submit"
              disabled={isPending || isExactDuplicate || !trimmedValue}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {isPending ? t("common.saving") : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
