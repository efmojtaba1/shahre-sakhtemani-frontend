"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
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

interface AdminPermissionCreatePanelProps {
  title: string;
  submitLabel: string;
  onBack: () => void;
  onCreated: () => void;
  onCreate: (input: {
    label: string;
    name: string;
    description?: string;
  }) => Promise<void>;
  isPending?: boolean;
  isDuplicateName?: (name: string) => boolean;
  /** مقادیر اولیه در حالت ویرایش */
  initial?: { label: string; name: string; description?: string };
}

const PERMISSION_NAME_PATTERN = /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]+)*$/;

export function AdminPermissionCreatePanel({
  title,
  submitLabel,
  onBack,
  onCreated,
  onCreate,
  isPending = false,
  isDuplicateName,
  initial,
}: AdminPermissionCreatePanelProps) {
  const { t } = useLocale();
  const [label, setLabel] = useState(initial?.label ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [labelError, setLabelError] = useState("");
  const [nameError, setNameError] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const trimmedLabel = label.trim();
  const trimmedName = name.trim().toLowerCase();
  const isInvalidName =
    trimmedName.length > 0 && !PERMISSION_NAME_PATTERN.test(trimmedName);
  const isDuplicate =
    trimmedName.length > 0 &&
    (isDuplicateName?.(trimmedName) ?? false);

  const canSubmit =
    trimmedLabel.length > 0 &&
    trimmedName.length > 0 &&
    !isInvalidName &&
    !isDuplicate;

  const nameFieldError = useMemo(() => {
    if (nameError) return nameError;
    if (isInvalidName) return t("admin.permissionNameInvalid");
    if (isDuplicate) return t("admin.permissionExists");
    return "";
  }, [nameError, isInvalidName, isDuplicate, t]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLabelError("");
    setNameError("");
    setSubmitError(null);

    if (!trimmedLabel) {
      setLabelError(t("admin.validation.nameRequired"));
    }
    if (!trimmedName) {
      setNameError(t("admin.permissionNameRequired"));
    }
    if (!trimmedLabel || !trimmedName || isInvalidName || isDuplicate) return;

    try {
      await onCreate({
        label: trimmedLabel,
        name: trimmedName,
        description: description.trim() || undefined,
      });
      onCreated();
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message.includes("PERMISSION_EXISTS")) {
        setNameError(t("admin.permissionExists"));
        return;
      }
      if (message.includes("INVALID_PERMISSION_NAME")) {
        setNameError(t("admin.permissionNameInvalid"));
        return;
      }
      setSubmitError(err instanceof Error ? err.message : t("common.error"));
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
          <div className="flex min-h-0 flex-1 flex-col gap-2.5">
            <Input
              label={t("admin.name")}
              value={label}
              error={labelError || undefined}
              inlineError
              onErrorDismiss={() => setLabelError("")}
              onChange={(e) => {
                setLabel(e.target.value);
                if (labelError) setLabelError("");
              }}
            />
            <Input
              label={t("admin.permissionName")}
              value={name}
              dir="ltr"
              placeholder={t("admin.permissionNamePlaceholder")}
              error={nameFieldError || undefined}
              inlineError
              onErrorDismiss={() => setNameError("")}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError("");
              }}
            />
            <Input
              label={t("admin.permissionDescription")}
              value={description}
              error={undefined}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="mt-auto shrink-0">
            <button
              type="submit"
              disabled={isPending || !canSubmit}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
