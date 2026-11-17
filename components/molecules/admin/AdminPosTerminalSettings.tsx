"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { toast } from "react-toastify";
import {
  loadPosTerminalConfig,
  savePosTerminalConfig,
  POS_TERMINAL_DEFAULT_TIMEOUT_MS,
  POS_TERMINAL_DEFAULT_URL,
  type PosTerminalConfig,
} from "@/lib/pos-terminal";

/**
 * دکمه/پاپ‌آور تنظیمات کارتخوان — آدرس سرویس واسط و مهلت پاسخ.
 * تنظیمات مختص همان دستگاه است (localStorage) چون سرویس واسط روی همان
 * سیستمی اجرا می‌شود که مرورگر POS باز است.
 */
export function AdminPosTerminalSettings() {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [url, setUrl] = useState(POS_TERMINAL_DEFAULT_URL);
  const [timeoutSeconds, setTimeoutSeconds] = useState(
    POS_TERMINAL_DEFAULT_TIMEOUT_MS / 1000
  );
  const rootRef = useRef<HTMLDivElement>(null);

  // مقادیر هر بار روی باز شدن پاپ‌آور از localStorage خوانده می‌شوند —
  // نه در effect مونت (setState همزمان در effect ممنوع است) و نه در رندر
  // (ناسازگاری hydration با سرور).
  function toggle() {
    if (!open) {
      const config = loadPosTerminalConfig();
      if (config) {
        setEnabled(config.enabled);
        setUrl(config.url);
        setTimeoutSeconds(Math.round(config.timeoutMs / 1000));
      }
    }
    setOpen((value) => !value);
  }

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function save() {
    const trimmedUrl = url.trim();
    if (enabled && !/^https?:\/\//i.test(trimmedUrl)) {
      toast.error(t("admin.posTerminalUrlInvalid"));
      return;
    }
    const seconds = Math.max(5, Math.round(Number(timeoutSeconds) || 60));
    const config: PosTerminalConfig = {
      enabled,
      url: trimmedUrl || POS_TERMINAL_DEFAULT_URL,
      timeoutMs: seconds * 1000,
    };
    savePosTerminalConfig(config);
    setTimeoutSeconds(seconds);
    setOpen(false);
    toast.success(t("admin.posTerminalSaved"));
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={t("admin.posTerminalSettingsTitle")}
        title={t("admin.posTerminalSettingsTitle")}
        onClick={toggle}
        className="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-orange-500 dark:hover:bg-white/10 dark:hover:text-orange-300"
      >
        <Icon name="cog-6-tooth" className="h-5 w-5" />
      </button>
      {open && (
        <div className="dropdown-scroll absolute inset-x-0 top-full z-[140] mt-1 w-64 rounded-xl border border-gray-200 bg-white p-3 shadow-xl dark:border-white/10 dark:bg-zinc-900 lg:bottom-full lg:top-auto lg:mb-1 lg:mt-0">
          <p className="mb-2 font-dana-demibold text-sm text-zinc-800 dark:text-white">
            {t("admin.posTerminalSettingsTitle")}
          </p>
          <label className="mb-2 flex cursor-pointer items-center gap-2 text-xs font-dana text-zinc-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
            {t("admin.posTerminalEnabled")}
          </label>
          <input
            dir="ltr"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder={POS_TERMINAL_DEFAULT_URL}
            className="mb-2 h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-zinc-700 outline-none transition-colors focus:border-orange-300 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
          />
          <label className="mb-1 block text-xs font-dana text-gray-500 dark:text-gray-400">
            {t("admin.posTerminalTimeout")}
          </label>
          <input
            dir="ltr"
            inputMode="numeric"
            value={timeoutSeconds}
            onChange={(event) =>
              setTimeoutSeconds(
                Number(event.target.value.replace(/\D/g, "")) || 0
              )
            }
            className="mb-3 h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-center text-xs tabular-nums text-zinc-700 outline-none transition-colors focus:border-orange-300 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
          />
          <button
            type="button"
            onClick={save}
            className="h-9 w-full cursor-pointer rounded-lg bg-orange-500 text-xs font-dana-demibold text-white transition-colors hover:bg-orange-600"
          >
            {t("common.save")}
          </button>
        </div>
      )}
    </div>
  );
}
