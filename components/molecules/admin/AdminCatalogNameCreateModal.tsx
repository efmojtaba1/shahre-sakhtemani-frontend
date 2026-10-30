"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

const SUBMIT_CLASS =
  "inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl bg-orange-300 px-4 py-2 text-sm font-dana-medium text-zinc-800 transition-all hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-900";

const NAME_INPUT_ID = "admin-catalog-name-input";

interface AdminCatalogNameCreateModalProps {
  open: boolean;
  title: string;
  submitLabel: string;
  onClose: () => void;
  onCreated: () => void;
  onCreate: (name: string) => Promise<void>;
  isPending?: boolean;
}

export function AdminCatalogNameCreateModal({
  open,
  title,
  submitLabel,
  onClose,
  onCreated,
  onCreate,
  isPending = false,
}: AdminCatalogNameCreateModalProps) {
  const { t } = useLocale();
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const inputRef = useRef<HTMLDivElement>(null);

  // ریست هنگام باز شدن مجدد — الگوی تنظیم state در فاز رندر (جایگزین effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setName("");
      setFieldError("");
      setSubmitError(null);
    }
  }

  // Escape → بستن، قفل اسکرول بدنه
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [open, isPending, onClose]);

  // فوکوس خودکار روی فیلد
  useEffect(() => {
    if (!open || isPending) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.querySelector("input")?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, isPending]);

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
      setSubmitError(err instanceof Error ? err.message : t("common.error"));
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-catalog-name-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label={t("common.close")}
        disabled={isPending}
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3
            id="admin-catalog-name-title"
            className="font-dana-demibold text-sm text-zinc-700 dark:text-white"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.close")}</span>
          </button>
        </div>

        <div className="flex flex-col gap-4 px-4 py-4">
          {submitError && (
            <p className="shrink-0 text-sm font-dana text-red-500">
              {submitError}
            </p>
          )}
          <div ref={inputRef} className="flex flex-col">
            <Input
              id={NAME_INPUT_ID}
              label={t("admin.name")}
              value={name}
              error={fieldError || undefined}
              inlineError
              onErrorDismiss={() => setFieldError("")}
              disabled={isPending}
              // Enter باید فرم را ثبت کند، نه فوکوس را به دکمه بعدی ببرد
              enterAdvancesFocus={false}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldError) setFieldError("");
              }}
            />
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            disabled={isPending || !name.trim()}
            className={SUBMIT_CLASS}
          >
            {isPending ? t("common.saving") : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
