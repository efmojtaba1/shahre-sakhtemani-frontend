"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { userApi } from "@/lib/api/orders";
import { formatPrice } from "@/lib/design-tokens";
import { numberToPersianWords } from "@/lib/persian-words";
import { cn } from "@/lib/utils";
import { getToken } from "@/lib/api/client";

/** ثبت فرم مخفی و هدایت به درگاه — همان منطق checkout */
export function submitGatewayForm(res: { action: string; inputs?: Record<string, string>; method?: string }) {
  const form = document.createElement("form");
  form.method = (res.method || "POST").toUpperCase();
  form.action = res.action;
  for (const [k, v] of Object.entries(res.inputs ?? {})) {
    const inp = document.createElement("input");
    inp.type = "hidden";
    inp.name = k;
    inp.value = String(v);
    form.appendChild(inp);
  }
  document.body.appendChild(form);
  form.submit();
}

/**
 * مودال «افزایش موجودی کیف پول» — انتخاب درگاه + مبلغ → auto-submit فرم درگاه.
 * پاسخ بک‌اند: { action, inputs, method } (RedirectionForm Shetabit/Multipay).
 */
const QUICK_AMOUNTS = [500_000, 1_000_000, 5_000_000, 10_000_000, 50_000_000, 100_000_000];
const MIN_AMOUNT = 10_000; // مطابق validate بک‌اند (تومان)

const GATEWAYS = [
  { id: "zarinpal", label: "زرین‌پال", logo: "/images/footer/enamad.png", desc: "پرداخت امن از طریق درگاه زرین‌پال" },
  { id: "zibal", label: "زیبال", logo: "/images/footer/shamad.webp", desc: "پرداخت با درگاه زیبال، همه کارت‌های عضو شتاب" },
] as const;

export function WalletChargeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [amount, setAmount] = useState<number>(0);
  const [text, setText] = useState("");
  const [gateway, setGateway] = useState<string>("zarinpal");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** برگشت از درگاه با لغو/بک → حالت «در حال انتقال…» باید آزاد شود.
   * pageshow(persisted): بازگشت از bfcache (FTER most browsers)
   * unload هنگام فرستادن فرم درگاه: پرچم navigation می‌گذاریم؛ اگر بعدش
   * دوباره visible شدیم یعنی کاربر برگشته (لغو/بک) و busy باید آزاد شود. */
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) { setBusy(false); setError(""); }
    };
    const onUnload = () => { if (busy) sessionStorage.setItem("city-wallet-navigating", "1"); };
    const onVis = () => {
      if (document.visibilityState === "visible" && sessionStorage.getItem("city-wallet-navigating")) {
        sessionStorage.removeItem("city-wallet-navigating");
        setBusy(false);
        setError("");
      }
    };
    window.addEventListener("pageshow", onShow);
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [busy]);

  if (!open) return null;

  const sync = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, "").replace(/^0+(?=\d)/, "");
    setText(digits);
    setAmount(digits ? Math.min(Number(digits), 100_000_000) : 0);
  };

  const submit = async () => {
    setError("");
    if (!getToken()) {
      router.push("/login");
      return;
    }
    if (amount < MIN_AMOUNT) {
      setError(`حداقل مبلغ ${formatPrice(MIN_AMOUNT)} تومان است.`);
      return;
    }
    setBusy(true);
    try {
      const res = await userApi.walletCharge(amount, gateway);
      if (!res?.action) throw new Error("پاسخ درگاه نامعتبر است.");
      submitGatewayForm(res); // فرم مخفی auto-submit → هدایت به درگاه
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در اتصال به درگاه پرداخت.");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="افزایش موجودی کیف پول">
      {/* overlay */}
      <button aria-label="بستن" className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      <div className="no-scrollbar relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-3xl dark:bg-zinc-900">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink dark:text-zinc-100">افزایش موجودی</h2>
          <button onClick={onClose} aria-label="بستن" className="grid size-9 place-items-center rounded-full bg-surface-muted text-ink-secondary transition-colors hover:bg-surface-lavender dark:bg-zinc-800 dark:text-zinc-300">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        {/* quick chips */}
        <div className="mb-3">
          <p className="mb-2 text-sm text-ink-secondary dark:text-zinc-400">مبلغ سریع:</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sync(String(q))}
                className={cn(
                  "rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all",
                  amount === q
                    ? "bg-brand text-white shadow-sm"
                    : "bg-surface-muted text-ink-secondary ring-1 ring-border-subtle hover:bg-surface-lavender dark:bg-zinc-800 dark:text-zinc-300 dark:ring-white/10",
                )}
              >
                <span className="num">{formatPrice(q)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* amount input */}
        <label className="mb-5 block">
          <span className="mb-1.5 block text-sm text-ink-secondary dark:text-zinc-400">مبلغ (تومان)</span>
          <div className="relative">
            <input
              dir="ltr"
              inputMode="numeric"
              value={text ? formatPrice(Number(text)) : ""}
              onChange={(e) => sync(e.target.value)}
              placeholder={formatPrice(MIN_AMOUNT)}
              className="h-14 w-full rounded-2xl bg-field px-5 pl-16 text-left text-lg font-bold text-brand outline-none transition-colors focus:bg-field-focus dark:text-zinc-100"
            />
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-sm text-ink-muted dark:text-zinc-500">تومان</span>
          </div>
          {amount >= MIN_AMOUNT && (
            <p className="mt-1.5 min-h-5 text-right text-xs leading-5 text-ink-muted dark:text-zinc-500">
              {numberToPersianWords(amount) ? `معادل: ${numberToPersianWords(amount)} تومان` : ""}
            </p>
          )}
        </label>

        {/* gateways */}
        <p className="mb-2 text-sm text-ink-secondary dark:text-zinc-400">انتخاب درگاه پرداخت:</p>
        <div className="mb-5 space-y-2.5">
          {GATEWAYS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGateway(g.id)}
              className={cn(
                "flex w-full items-center justify-between rounded-2xl border-2 p-3.5 text-right transition-all",
                gateway === g.id
                  ? "border-brand bg-brand/5"
                  : "border-border-subtle hover:border-brand/40",
              )}
            >
              <span className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.logo} alt={g.label} className="size-10 shrink-0 rounded-lg object-contain" />
                <span>
                  <span className="block text-sm font-bold text-ink dark:text-zinc-100">{g.label}</span>
                  <span className="block text-xs text-ink-muted dark:text-zinc-500">{g.desc}</span>
                </span>
              </span>
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", gateway === g.id ? "border-brand" : "border-border-subtle")}>
                {gateway === g.id && <span className="size-2.5 rounded-full bg-brand" />}
              </span>
            </button>
          ))}
        </div>

        {error && <p className="mb-4 text-center text-sm text-danger">{error}</p>}

        <button
          onClick={submit}
          disabled={busy}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-success text-base font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {busy ? "در حال انتقال به درگاه…" : amount >= MIN_AMOUNT ? <>پرداخت <span className="num">{formatPrice(amount)}</span> تومان</> : "پرداخت"}
        </button>

        <p className="mt-3 text-center text-xs text-ink-muted dark:text-zinc-500">
          پس از پرداخت، موجودی کیف پول شما به‌روزرسانی می‌شود.
        </p>
      </div>
    </div>
  );
}

