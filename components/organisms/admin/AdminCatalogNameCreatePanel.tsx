"use client";

import { useState } from "react";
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

interface AdminCatalogNameCreatePanelProps {
  title: string;
  submitLabel: string;
  onBack: () => void;
  onCreated: () => void;
  onCreate: (name: string) => Promise<void>;
  isPending?: boolean;
}

export function AdminCatalogNameCreatePanel({
  title,
  submitLabel,
  onBack,
  onCreated,
  onCreate,
  isPending = false,
}: AdminCatalogNameCreatePanelProps) {
  const { t } = useLocale();
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError("");
    setSubmitError(null);
    if (!name.trim()) {
      setFieldError(t("admin.validation.nameRequired"));
      return;
    }
    try {
      await onCreate(name.trim());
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
              label={t("admin.name")}
              value={name}
              error={fieldError || undefined}
              inlineError
              onErrorDismiss={() => setFieldError("")}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldError) setFieldError("");
              }}
            />
          </div>
          <div className="mt-auto shrink-0">
            <button
              type="submit"
              disabled={isPending}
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
