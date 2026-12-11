"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { isAuthed } from "@/lib/api/client";
import { formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { numberToPersianWords } from "@/lib/persian-words";

const MIN_WITHDRAW = 100_000;

/**
 * مودال «برداشت از کیف پول» — مبلغ + اطلاعات کارت/شبا → درخواست برداشت (وضعیت pending تا واریز ادمین).
 */
export function WalletWithdrawModal({
  open,
  onClose,
  balance,
}: {
  open: boolean;
  onClose: () => void;
  balance: number;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const [amount, setAmount] = useState(0);
  const [text, setText] = useState("");
  const [card, setCard] = useState("");
  const [name, setName] = useState("");
  const [iban, setIban] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  // ریست فرم هنگام باز شدن مودال — adjust-state-during-render (بجای setState همگام در effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setAmount(0); setText(""); setCard(""); setName(""); setIban("");
      setError(""); setOk(""); setBusy(false);
    }
  }

  if (!open) return null;

  const syncAmount = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, "").replace(/^0+(?=\d)/, "");
    setText(digits);
    setAmount(digits ? Math.min(Number(digits), Math.max(0, Math.floor(balance))) : 0);
  };

  const submit = async () => {
    setError("");
    setOk("");
    if (!isAuthed()) { router.push("/login"); return; }
    if (amount < MIN_WITHDRAW) { setError(`حداقل مبلغ برداشت ${formatPrice(MIN_WITHDRAW)} تومان است.`); return; }
    if (amount > balance) { setError("مبلغ درخواستی بیشتر از موجودی کیف پول است."); return; }
    if (!/^6\d{15}$/.test(card)) { setError("شماره کارت ۱۶ رقمی و با ۶ شروع می‌شود."); return; }
    if (name.trim().length < 3) { setError("نام صاحب حساب را کامل وارد کنید."); return; }
    if (!/^IR[0-9]{24}$/.test(iban.replace(/\s/g, "").toUpperCase())) { setError("شماره شبا معتبر نیست (IR و ۲۴ رقم)."); return; }

    setBusy(true);
    try {
      const res = await api.post("/user/wallet/withdrawals", {
        amount,
        card_number: card,
        account_name: name.trim(),
        iban: iban.replace(/\s/g, "").toUpperCase(),
      });
      setOk(res.data?.message ?? "درخواست برداشت ثبت شد.");
      qc.invalidateQueries({ queryKey: ["wallet"] });
    } catch (e) {
      const msg = (e as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } })
        ?.response?.data;
      setError(msg?.message ?? Object.values(msg?.errors ?? {}).flat()[0] ?? "ثبت درخواست ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="برداشت از کیف پول">
      <button aria-label="بستن" className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      <div className="no-scrollbar relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-3xl dark:bg-zinc-900">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink dark:text-zinc-100">برداشت از کیف پول</h2>
          <button onClick={onClose} aria-label="بستن" className="grid size-9 place-items-center rounded-full bg-surface-muted text-ink-secondary transition-colors hover:bg-surface-lavender dark:bg-zinc-800 dark:text-zinc-300">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        {ok ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-success/10 text-2xl text-success">✓</div>
            <p className="text-sm font-bold text-success">{ok}</p>
            <p className="text-xs text-ink-muted dark:text-zinc-500">
              مبلغ <span className="num font-bold">{formatPrice(amount)}</span> تومان تا زمان واریز از موجودی شما کسر و در فهرست «تاریخچه تراکنش‌ها» ثبت شد.
            </p>
            <button onClick={onClose} className="h-11 w-full rounded-xl bg-brand text-sm font-bold text-white">باشه</button>
          </div>
        ) : (
          <>
            <p className="mb-3 text-xs text-ink-muted dark:text-zinc-500">
              موجودی قابل برداشت: <span className="num font-bold text-ink-secondary dark:text-zinc-300">{formatPrice(balance)}</span> تومان
            </p>

            <label className="mb-4 block">
              <span className="mb-1.5 block text-sm text-ink-secondary dark:text-zinc-400">مبلغ (تومان)</span>
              <div className="relative">
                <input dir="ltr" inputMode="numeric" value={text ? formatPrice(Number(text)) : ""} onChange={(e) => syncAmount(e.target.value)} placeholder={formatPrice(MIN_WITHDRAW)} className="h-14 w-full rounded-2xl bg-field px-5 pl-16 text-left text-lg font-bold text-brand outline-none transition-colors focus:bg-field-focus dark:text-zinc-100" />
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-sm text-ink-muted dark:text-zinc-500">تومان</span>
              </div>
              {amount >= MIN_WITHDRAW && (
                <p className="mt-1.5 min-h-5 text-right text-xs leading-5 text-ink-muted dark:text-zinc-500">
                  {numberToPersianWords(amount) ? `معادل: ${numberToPersianWords(amount)} تومان` : ""}
                </p>
              )}
            </label>

            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-sm text-ink-secondary dark:text-zinc-400">شماره کارت</span>
                <input dir="ltr" inputMode="numeric" maxLength={16} value={card} onChange={(e) => setCard(e.target.value.replace(/[^\d]/g, ""))} placeholder="6037xxxxxxx…" className="num h-11 w-full rounded-xl bg-field px-4 text-sm outline-none focus:bg-field-focus dark:text-zinc-100" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-ink-secondary dark:text-zinc-400">نام صاحب حساب</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="به نام صاحب کارت" className="h-11 w-full rounded-xl bg-field px-4 text-sm outline-none focus:bg-field-focus dark:text-zinc-100" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-ink-secondary dark:text-zinc-400">شماره شبا</span>
                <input dir="ltr" value={iban} onChange={(e) => setIban(e.target.value.toUpperCase().slice(0, 26))} placeholder="IR000000000000000000000000" className="num h-11 w-full rounded-xl bg-field px-4 text-sm outline-none focus:bg-field-focus dark:text-zinc-100" />
              </label>
            </div>

            <p className={cn("mt-3 text-center text-sm", error ? "text-danger" : "text-ink-muted dark:text-zinc-500")}>
              {error || (balance < MIN_WITHDRAW ? "موجودی شما کمتر از حداقل مبلغ برداشت است." : "برداشت پس از بررسی ادمین تا ۷۲ ساعت کاری واریز می‌شود.")}
            </p>

            <button onClick={submit} disabled={busy || balance < MIN_WITHDRAW} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-success text-base font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60">
              {busy ? "در حال ثبت…" : amount >= MIN_WITHDRAW ? <>ثبت درخواست <span className="num">{formatPrice(amount)}</span> تومان</> : "ثبت درخواست برداشت"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
