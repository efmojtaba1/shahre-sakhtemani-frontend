"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { messagingApi, type MessagingChannel, type MessagingPlatform } from "@/lib/api/messaging";
import { Icon } from "@/components/atoms/Icon";
import { platformMeta } from "@/lib/messenger-platforms";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { ScrollAreaScrollbarRail } from "@/components/atoms/ScrollAreaScrollbarRail";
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

/** آیکون پیام‌رسان — همان لوگوی رسمی پروژه (public/images/messengers) بدون قاب/بک‌گراند */
function PlatformIcon({
  platform,
  active = true,
  size = 32,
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
      className={`flex shrink-0 items-center justify-center ${
        active ? "" : "opacity-50 grayscale"
      }`}
      style={{ width: size, height: size }}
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
  // کانالی که در حال ویرایش است؛ null یعنی فرم در حالت افزودن است
  const [editing, setEditing] = useState<MessagingChannel | null>(null);

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(emptyForm);
  };

  const openEdit = (c: MessagingChannel) => {
    setEditing(c);
    // توکن از API برنمی‌گردد؛ خالی می‌ماند و اگر پر شود جایگزین می‌شود
    setForm({ name: c.name, platform: c.platform, bot_token: "" });
    setShowForm(true);
  };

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
      closeForm();
      appToast.success("کانال ساخته شد. حالا «ثبت وب‌هوک» را بزنید تا پیام‌ها به این پنل برسند.");
      invalidate();
    },
    onError: onErr,
  });

  const update = useMutation({
    mutationFn: () =>
      messagingApi.updateChannel(editing!.id, {
        name: form.name.trim(),
        // توکن خالی یعنی بدون تغییر
        ...(form.bot_token.trim() ? { bot_token: form.bot_token.trim() } : {}),
      }),
    onSuccess: () => {
      closeForm();
      appToast.success("کانال ویرایش شد.");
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
  const listRef = useRef<HTMLDivElement | null>(null);
  const listContentKey = `${
    isLoading
      ? "loading"
      : channels.map((c) => `${c.id}:${c.is_active ? 1 : 0}:${c.webhook_url ? 1 : 0}`).join("|")
  }`;

  /**
   * ارتفاع کارت‌ها دقیقاً همان الگوریتم snap ردیف‌های لیست
   * (AdminListWithScrollbarRail) است که در فرم برند، ویژگی و… استفاده می‌شود:
   * تعداد صحیح کارتی که در فیلد جا می‌شود شمرده می‌شود و ارتفاع موجود بدون
   * باقی‌مانده بین همان‌ها پخش می‌شود؛ در نتیجه لبهٔ پایینی آخرین کارت به اندازهٔ
   * پدینگ فیلد از بوردر پایین فاصله دارد و کارت بعدی نیمه‌بریده در لبه دیده
   * نمی‌شود. برخلاف جدول‌ها، وقتی همهٔ کارت‌ها جا می‌شوند کشیده نمی‌شوند؛ کارت
   * بلند است و پر کردن فضای خالی با کشیدنش بزرگ و بدقواره دیده می‌شود.
   */
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const apply = () => {
      const prev = el.style.getPropertyValue("--channel-card-height");
      // اندازه‌گیری ارتفاع طبیعی: ارتفاع اعمالی قبلی موقتاً برداشته می‌شود
      // (هم‌فریم است و پرش دیده نمی‌شود)
      el.style.removeProperty("--channel-card-height");
      const set = (next?: string) => {
        if (next) el.style.setProperty("--channel-card-height", next);
        // ریل اسکرول تغییر ارتفاع محتوا را نمی‌بیند؛ resize اعلام می‌کند تا هم‌گام شود
        if (prev !== (next ?? "")) window.dispatchEvent(new Event("resize"));
      };
      const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-channel-card]"));
      if (cards.length === 0) return set();
      const style = getComputedStyle(el);
      const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const gap = parseFloat(style.rowGap) || 0;
      // اندازه‌گیری کسری (getBoundingClientRect) نه گرد شده؛ با offsetHeight/clientHeight
      // خطای گِرد کردن باعث می‌شد کارت آخر یک پیکسل بیرون بزند و بریده شود.
      const bodyHeight = el.getBoundingClientRect().height - border - pad;
      const natural = Math.max(...cards.map((c) => c.getBoundingClientRect().height));
      if (bodyHeight <= 0 || natural <= 0) return set();

      const totalContentHeight = natural * cards.length + gap * (cards.length - 1);
      const needsScroll = totalContentHeight > bodyHeight + 0.5;
      const fullRowCount = Math.max(1, Math.floor((bodyHeight + gap) / (natural + gap)));
      let visibleRowCount = Math.min(cards.length, fullRowCount);

      // سقف ارتفاع کارت: ۵٪ ارتفاع طبیعی
      const MAX_CARD_RATIO = 0.05;
      // سقف بیرون‌زدگی قابل‌تحمل: ۱۵٪ ارتفاع یک کارت. اگر کارت بعدی حداکثر
      // این‌قدر بیرون بزند، به‌جای بریده‌شدنش همان بیرون‌زدگی بین همهٔ کارت‌ها
      // تقسیم می‌شود (هر کارت ذره‌ای کوتاه‌تر، داخل پدینگ گم می‌شود) تا تعداد
      // کارت‌های فرم کامل دیده شود.
      const MAX_OVERFLOW_RATIO = 0.15;
      if (visibleRowCount < cards.length) {
        const nextCount = visibleRowCount + 1;
        const needed = nextCount * natural + (nextCount - 1) * gap;
        const overflow = needed - bodyHeight;
        if (overflow > 0 && overflow <= natural * MAX_OVERFLOW_RATIO) {
          visibleRowCount = nextCount;
        }
      }

      // ماکزیمم ارتفاع کارت: حداکثر ۵٪ بیشتر از ارتفاع طبیعی
      const fill = (bodyHeight - gap * (visibleRowCount - 1)) / visibleRowCount;
      const snapped = Math.min(fill, natural * (1 + MAX_CARD_RATIO));

      // همهٔ کارت‌ها جا می‌شوند: ارتفاع طبیعی حفظ می‌شود (کشیدن کارت بلند بدقواره است)
      if (!needsScroll) return set();
      // floor نه round: ارتفاع اعمالی هرگز از فضای موجود بیشتر نشود
      set(`${Math.floor(snapped * 100) / 100}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
  }, [listContentKey]);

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
                {editing ? "ویرایش کانال" : "افزودن کانال"}
              </h3>
              <button
                type="button"
                onClick={closeForm}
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
                if (!form.name.trim()) return;
                if (editing) {
                  if (!update.isPending) update.mutate();
                  return;
                }
                if (!form.bot_token.trim() || create.isPending) return;
                create.mutate();
              }}
              className="grid min-h-0 flex-1 gap-3 overflow-y-auto px-5 py-4 sm:grid-cols-2"
            >
              <label className="flex flex-col gap-1.5 text-[11px] text-ink-muted">
                نام کانال
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="مثلاً ربات تلگرام فروشگاه"
                  className="h-10 rounded-xl bg-field px-3 text-sm text-ink outline-none"
                />
              </label>
              {/* پلتفرم پس از ساخت ثابت است (API ویرایش فقط نام/توکن را می‌پذیرد)؛
                  در حالت ویرایش به‌جای dropdown غیرفعالِ بازنشدنی، همان مقدار را
                  با استایل یکسان با بقیه فیلدها نشان می‌دهیم */}
              {editing ? (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] text-ink-muted">پیام‌رسان</span>
                  <div className="flex h-10 items-center gap-2 rounded-xl bg-field px-3 text-sm text-ink">
                    <PlatformIcon platform={form.platform} size={20} />
                    <span className="min-w-0 truncate">
                      {PLATFORMS.find((p) => p.value === form.platform)?.label ?? form.platform}
                    </span>
                    <span className="mr-auto shrink-0 text-[10px] text-ink-faint">قابل تغییر نیست</span>
                  </div>
                </div>
              ) : (
                <SearchableSelect
                  label="پیام‌رسان"
                  placeholder="انتخاب پیام‌رسان"
                  searchPlaceholder="جستجوی پیام‌رسان"
                  options={PLATFORMS.map((p) => ({
                    id: p.value,
                    name: p.label,
                    searchText: p.note,
                    icon: <PlatformIcon platform={p.value} size={20} />,
                  }))}
                  value={PLATFORMS.find((p) => p.value === form.platform)?.label ?? form.platform}
                  selectedId={form.platform}
                  onChange={(_name, id) => {
                    if (typeof id === "string") {
                      setForm((f) => ({ ...f, platform: id as MessagingPlatform }));
                    }
                  }}
                  allowCustom={false}
                  labelClassName="block text-[11px] text-ink-muted"
                  fieldClassName="w-full cursor-pointer rounded-xl bg-field px-3 text-sm text-ink outline-none h-10"
                />
              )}
              <label className="flex flex-col gap-1.5 text-[11px] text-ink-muted sm:col-span-2">
                {editing ? "توکن جدید ربات (خالی = بدون تغییر)" : "توکن ربات (BotFather / Bot API)"}
                <input
                  type="password"
                  value={form.bot_token}
                  onChange={(e) => setForm((f) => ({ ...f, bot_token: e.target.value }))}
                  placeholder={editing ? "برای تغییر توکن، مقدار جدید را وارد کنید" : "123456789:AA..."}
                  dir="ltr"
                  className="h-10 rounded-xl bg-field px-3 text-left text-sm text-ink outline-none"
                />
              </label>
              <div className="flex items-center gap-2 sm:col-span-2">
                <button
                  type="submit"
                  disabled={
                    !form.name.trim() ||
                    (editing ? update.isPending : create.isPending || !form.bot_token.trim())
                  }
                  className="h-10 rounded-xl bg-brand px-6 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-50"
                >
                  {editing ? (update.isPending ? "…" : "ذخیره تغییرات") : create.isPending ? "…" : "ذخیره کانال"}
                </button>
                <span className="text-[10px] text-ink-faint">توکن رمزنگاری‌شده ذخیره می‌شود و در پاسخ API برگردانده نمی‌شود.</span>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* فهرست کانال‌ها با ریل اسکرول حاشیه‌دار (مثل فیلد توضیحات محصول):
          اسکرول‌بار داخلی فقط زیر lg دیده می‌شود و در دسکتاپ ریل بیرونی کار اسکرول را می‌کند */}
      <ScrollAreaScrollbarRail
        contentKey={listContentKey}
        className="min-h-0 flex-1"
      >
        {(scrollRef) => (
      <div
        ref={(node) => {
          scrollRef.current = node;
          listRef.current = node;
        }}
        className="admin-inset-scrollbar flex min-h-[240px] flex-1 flex-col gap-2 overflow-y-auto rounded-2xl border border-border-subtle p-2 dark:border-white/10"
      >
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
          <div
            key={c.id}
            data-channel-card
            style={{ height: "var(--channel-card-height, auto)" }}
            className="flex shrink-0 flex-col justify-center rounded-2xl border border-border-subtle bg-white p-4 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-zinc-900"
          >
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1">
                {/* آیکون و نام در یک خط تا مرکزشان هم‌تراز باشد (قبلاً آیکون وسط بلوک دوخطی می‌نشست و نام بالاتر دیده می‌شد) */}
                <div className="flex items-center gap-2">
                  <PlatformIcon platform={c.platform} active={c.is_active} />
                  <p className="min-w-0 truncate text-sm font-bold text-ink dark:text-white">{c.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggle.mutate(c)}
                className="min-w-[3.5rem] rounded-lg bg-field px-2.5 py-1 text-center text-[10px] font-bold text-ink-muted hover:bg-gray-100 hover:text-ink disabled:opacity-50 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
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
                className="rounded-lg bg-field px-2.5 py-1 text-[10px] text-ink-muted hover:bg-gray-100 hover:text-ink disabled:opacity-50 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
              >
                تست اتصال
              </button>
              <button
                type="button"
                onClick={() => openEdit(c)}
                aria-label="ویرایش کانال"
                title="ویرایش کانال"
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-gray-100 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Icon name="pencil-square" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("کانال و همه مکالمه‌های آن حذف شود؟")) remove.mutate(c.id);
                }}
                aria-label="حذف کانال"
                title="حذف کانال"
                className="rounded-lg p-1.5 text-danger transition-colors hover:bg-red-50 dark:hover:bg-red-500/10"
              >
                <Icon name="trash" className="h-4 w-4" />
              </button>
            </div>

            {c.webhook_url && (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-field px-3 py-2 dark:bg-zinc-800">
                {/* آیکون کپی — همان آیکون دکمهٔ کپی بلوک کد در ادیتور مقاله */}
                <button
                  type="button"
                  onClick={() => copy(c.webhook_url as string)}
                  aria-label="کپی آدرس وب‌هوک"
                  title="کپی آدرس وب‌هوک"
                  className="shrink-0 text-brand transition-opacity hover:opacity-70"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </button>
                <code dir="ltr" className="min-w-0 flex-1 truncate text-left text-[10px] text-ink-secondary dark:text-zinc-300">
                  {c.webhook_url}
                </code>
              </div>
            )}
            {c.last_error && <p className="mt-2 text-[10px] text-danger">{c.last_error}</p>}
          </div>
        ))
      )}
        </div>
        )}
      </ScrollAreaScrollbarRail>
    </div>
  );
}
