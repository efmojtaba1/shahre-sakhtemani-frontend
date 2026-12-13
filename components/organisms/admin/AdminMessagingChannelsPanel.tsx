"use client";

import { useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { messagingApi, type MessagingChannel, type MessagingPlatform } from "@/lib/api/messaging";
import { platformMeta } from "@/lib/messenger-platforms";
import { appToast } from "@/lib/toast";

/** پلتفرم‌های قابل اتصال و وضعیت هر آداپتور */
const PLATFORMS: { value: MessagingPlatform; label: string; note?: string }[] = [
  { value: "telegram", label: "تلگرام" },
  { value: "bale", label: "بله" },
  { value: "soroush", label: "سروش پلاس" },
  { value: "eitaa", label: "ایتا", note: "ارسال فقط" },
  { value: "instagram", label: "اینستاگرام", note: "وب‌هوک از پنل متا" },
  { value: "rubika", label: "روبیکا", note: "آداپتور در فاز بعد" },
  { value: "whatsapp", label: "واتساپ", note: "آداپتور در فاز بعد" },
];

const PLATFORM_LABEL: Record<string, string> = Object.fromEntries(
  PLATFORMS.map((p) => [p.value, p.label]),
);

/** آیکون گرد پیام‌رسان — همان لوگوی رسمی پروژه (public/images/messengers) با حالت غیرفعال */
function PlatformIcon({
  platform,
  active = true,
  size = 36,
}: {
  platform: string;
  active?: boolean;
  size?: number;
}) {
  const meta = platformMeta(platform);
  return (
    <span
      title={meta.label}
      aria-label={meta.label}
      className={`flex shrink-0 items-center justify-center rounded-full border border-border-subtle bg-white dark:border-white/10 dark:bg-zinc-800 ${
        active ? "" : "opacity-50 grayscale"
      }`}
      style={{ width: size, height: size, padding: Math.round(size * 0.16) }}
    >
      {meta.logo ? (
        <Image
          src={meta.logo}
          alt={meta.label}
          width={size}
          height={size}
          unoptimized
          className="h-full w-full object-contain"
        />
      ) : (
        <span aria-hidden className="font-bold text-ink" style={{ fontSize: Math.round(size * 0.4), lineHeight: 1 }}>
          {meta.glyph}
        </span>
      )}
    </span>
  );
}

const emptyForm = { name: "", platform: "telegram" as MessagingPlatform, bot_token: "" };

/** ادمین — کانال‌های پیام‌رسان صندوق ورودی (/admin/inbox → تب کانال‌ها) */
export function AdminMessagingChannelsPanel({
  showForm,
  setShowForm,
}: {
  showForm: boolean;
  setShowForm: (v: boolean) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyForm);

  const onErr = (e: unknown) =>
    appToast.error(e instanceof Error ? e.message : "خطای غیرمنتظره");

  const { data, isLoading, error } = useQuery({
    queryKey: ["messaging-channels"],
    queryFn: messagingApi.channels,
    refetchInterval: 60_000,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["messaging-channels"] });
  };

  const create = useMutation({
    mutationFn: () =>
      messagingApi.createChannel({
        name: form.name.trim(),
        platform: form.platform,
        bot_token: form.bot_token.trim(),
      }),
    onSuccess: () => {
      setForm(emptyForm);
      setShowForm(false);
      appToast.success("کانال ساخته شد. حالا «ثبت وب‌هوک» را بزنید تا پیام‌ها به این پنل برسند.");
      invalidate();
    },
    onError: onErr,
  });

  const toggle = useMutation({
    mutationFn: (c: MessagingChannel) => messagingApi.updateChannel(c.id, { is_active: !c.is_active }),
    onSuccess: invalidate,
    onError: onErr,
  });

  const register = useMutation({
    mutationFn: (id: number) => messagingApi.registerWebhook(id),
    onSuccess: () => appToast.success("وب‌هوک روی پلتفرم ثبت شد؛ پیام‌های جدید به صندوق ورودی می‌رسند."),
    onError: onErr,
  });

  const verify = useMutation({
    mutationFn: (id: number) => messagingApi.verifyChannel(id),
    onSuccess: (r) =>
      appToast.success(
        `اتصال برقرار است${r.data.username ? ` — ربات @${r.data.username}` : ""}.`,
      ),
    onError: onErr,
  });

  const remove = useMutation({
    mutationFn: (id: number) => messagingApi.deleteChannel(id),
    onSuccess: () => {
      appToast.success("کانال حذف شد.");
      invalidate();
    },
    onError: onErr,
  });

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      appToast.success("آدرس وب‌هوک کپی شد.");
    } catch {
      appToast.error("کپی نشد — آدرس را دستی انتخاب کنید.");
    }
  };

  const channels = data?.data ?? [];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          برای هر پیام‌رسان یک ربات بسازید، توکنش را اینجا ثبت کنید و وب‌هوک را روی پلتفرم فعال کنید.
        </p>
      </div>

      {showForm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px] print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="messaging-add-channel-title"
        >
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
              <h3
                id="messaging-add-channel-title"
                className="font-dana-demibold text-lg text-zinc-800 dark:text-white"
              >
                افزودن کانال
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
                aria-label="بستن"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.name.trim() || !form.bot_token.trim() || create.isPending) return;
                create.mutate();
              }}
              className="grid min-h-0 flex-1 gap-3 overflow-y-auto px-5 py-4 sm:grid-cols-2"
            >
              <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
                نام کانال
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="مثلاً ربات تلگرام فروشگاه"
                  className="h-10 rounded-xl bg-field px-3 text-sm text-ink outline-none"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
                پیام‌رسان
                <span className="relative block">
                  <select
                    value={form.platform}
                    onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value as MessagingPlatform }))}
                    className="h-10 w-full appearance-none rounded-xl bg-field pe-3 ps-11 text-sm text-ink outline-none"
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                        {p.note ? ` (${p.note})` : ""}
                      </option>
                    ))}
                  </select>
                  {/* آیکون پیام‌رسان انتخاب‌شده، داخل خود فیلد (گزینه‌های select مرورگر تصویر نمی‌پذیرند) */}
                  <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center">
                    <PlatformIcon platform={form.platform} size={24} />
                  </span>
                </span>
              </label>
              <label className="flex flex-col gap-1 text-[11px] text-ink-muted sm:col-span-2">
                توکن ربات (BotFather / Bot API)
                <input
                  type="password"
                  value={form.bot_token}
                  onChange={(e) => setForm((f) => ({ ...f, bot_token: e.target.value }))}
                  placeholder="123456789:AA..."
                  dir="ltr"
                  className="h-10 rounded-xl bg-field px-3 text-left text-sm text-ink outline-none"
                />
              </label>
              <div className="flex items-center gap-2 sm:col-span-2">
                <button
                  type="submit"
                  disabled={create.isPending || !form.name.trim() || !form.bot_token.trim()}
                  className="h-10 rounded-xl bg-brand px-6 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-50"
                >
                  {create.isPending ? "…" : "ذخیره کانال"}
                </button>
                <span className="text-[10px] text-ink-faint">توکن رمزنگاری‌شده ذخیره می‌شود و در پاسخ API برگردانده نمی‌شود.</span>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex min-h-[240px] flex-1 flex-col overflow-y-auto rounded-2xl border border-border-subtle p-2 dark:border-white/10">
        {isLoading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-surface-lavender/50" />
        ) : error ? (
          <p className="mx-1 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">
            {error instanceof Error ? error.message : "خطا در دریافت کانال‌ها"}
          </p>
        ) : channels.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <p className="text-center text-xs text-ink-muted">هنوز کانالی ثبت نشده است.</p>
          </div>
        ) : (
          channels.map((c) => (
          <div key={c.id} className="rounded-2xl bg-white dark:bg-zinc-900 p-4 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
            <div className="flex flex-wrap items-center gap-2">
              <PlatformIcon platform={c.platform} active={c.is_active} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{c.name}</p>
                <p className="truncate text-[10px] text-ink-muted" dir="ltr">
                  {PLATFORM_LABEL[c.platform] ?? c.platform} · {c.conversations_count ?? 0} conversation · {c.api_base ?? "—"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggle.mutate(c)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${c.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}
              >
                {c.is_active ? "فعال" : "غیرفعال"}
              </button>
              <button
                type="button"
                onClick={() => register.mutate(c.id)}
                disabled={register.isPending}
                className="rounded-lg bg-brand/10 px-2.5 py-1 text-[10px] font-bold text-brand hover:bg-brand/20 disabled:opacity-50"
              >
                ثبت وب‌هوک
              </button>
              <button
                type="button"
                onClick={() => verify.mutate(c.id)}
                disabled={verify.isPending}
                className="rounded-lg bg-field px-2.5 py-1 text-[10px] text-ink-muted hover:text-ink disabled:opacity-50"
              >
                تست اتصال
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("کانال و همه مکالمه‌های آن حذف شود؟")) remove.mutate(c.id);
                }}
                className="rounded-lg px-1.5 py-1 text-[10px] text-danger hover:underline"
              >
                حذف
              </button>
            </div>

            {c.webhook_url && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-field px-3 py-2">
                <code dir="ltr" className="min-w-0 flex-1 truncate text-left text-[10px] text-ink-secondary">
                  {c.webhook_url}
                </code>
                <button
                  type="button"
                  onClick={() => copy(c.webhook_url as string)}
                  className="shrink-0 text-[10px] font-bold text-brand hover:underline"
                >
                  کپی
                </button>
              </div>
            )}
            {c.last_error && <p className="mt-2 text-[10px] text-danger">{c.last_error}</p>}
          </div>
        ))
      )}
      </div>
    </div>
  );
}
