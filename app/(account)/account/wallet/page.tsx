"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { userApi } from "@/lib/api/orders";
import { WalletWithdrawModal } from "@/components/molecules/WalletWithdrawModal";
import { WalletChargeModal } from "@/components/molecules/WalletChargeModal";
import { formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { AccountShell } from "@/features/account/AccountShell";

/**
 * Wallet per Figma «wallet» + ایده صفحات: gradient balance card,
 * charge section, transactions table (نوع/تاریخ/مبلغ/توضیحات).
 */
interface WalletData {
  balance: number;
  blocked?: number;
  transactions: {
    id: number;
    type: "deposit" | "withdraw" | "purchase" | "credit" | "debit";
    amount: number;
    date: string;
    description?: string;
  }[];
}

const TYPE_LABEL: Record<string, string> = { deposit: "واریز", withdraw: "برداشت", purchase: "خرید", credit: "واریز", debit: "برداشت" };

interface WithdrawalRow {
  id: number;
  amount: number;
  status: string;
  bank_account_number?: string | null;
  admin_message?: string | null;
  transaction_reference?: string | null;
  created_at: string;
}

const WITHDRAWAL_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "در انتظار بررسی", className: "bg-warning/10 text-warning" },
  approved: { label: "تأیید شده", className: "bg-info/10 text-info" },
  paid: { label: "واریز شده", className: "bg-success/10 text-success" },
  rejected: { label: "رد شده", className: "bg-danger/10 text-danger" },
};

export default function WalletPage() {
  return (
    <Suspense fallback={null}>
      <WalletInner />
    </Suspense>
  );
}

function WalletInner() {
  const [chargeOpen, setChargeOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const params = useSearchParams();
  /** پیام بازگشت از درگاه: /account/wallet?payment=success|error&message=… */
  const paymentResult = params.get("payment");
  const paymentMessage = params.get("message");
  useEffect(() => {
    if (!paymentResult) return;
    const t = setTimeout(() => {
      // پاک‌سازی پارامترها تا با رفرش تکراری نشان داده نشود
      window.history.replaceState(null, "", "/account/wallet");
    }, 8000);
    return () => clearTimeout(t);
  }, [paymentResult]);

  const { data, isLoading, error } = useQuery<WalletData>({
    queryKey: ["wallet"],
    queryFn: async () => {
      const tx = await userApi.walletTransactions();
      // GET /user/wallet/transactions → { meta: { current_balance }, data: [...] } shape tolerant
      const d = tx as Record<string, unknown>;
      const meta = (d.meta ?? {}) as Record<string, unknown>;
      return {
        balance: Number(d.balance ?? meta.current_balance ?? 0),
        blocked: Number(d.blocked ?? 0),
        transactions: (d.data ?? d.transactions ?? []) as WalletData["transactions"],
      };
    },
    retry: false,
  });

  const { data: withdrawals = [] } = useQuery<WithdrawalRow[]>({
    queryKey: ["wallet-withdrawals"],
    queryFn: async () => {
      const res = await userApi.walletWithdrawals();
      return (res as { data?: WithdrawalRow[] })?.data ?? [];
    },
    retry: false,
  });

  const balance = data?.balance ?? 0;

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">کیف پول</h1>

      {/* balance card */}
      <div className="mb-4 rounded-2xl bg-gradient-to-l from-brand to-header-from p-6 text-white shadow-lg">
        <p className="mb-2 text-sm opacity-90">موجودی قابل برداشت</p>
        <div className="flex items-baseline gap-2" dir="ltr">
          <span className="num text-4xl font-bold">{formatPrice(balance)}</span>
          <span className="text-sm opacity-90">تومان</span>
        </div>
        {data?.blocked ? (
          <p className="mt-2 text-xs opacity-75">
            مسدودی: <span className="num">{formatPrice(data.blocked)}</span> تومان
          </p>
        ) : null}
      </div>

      {paymentResult && (
        <div className={cn(
          "mb-4 rounded-xl px-4 py-3 text-sm font-bold",
          paymentResult === "success" ? "bg-success/10 text-success" : "bg-danger/10 text-danger",
        )}>
          {paymentMessage ?? (paymentResult === "success" ? "پرداخت با موفقیت انجام شد." : "پرداخت ناموفق بود.")}
        </div>
      )}

      {/* charge actions */}
      <div className="mb-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setChargeOpen(true)}
          className="flex h-11 items-center gap-2 rounded-xl bg-success px-6 text-sm font-bold text-white transition-opacity hover:opacity-90"
        >
          <span className="text-lg">+</span>
          افزایش موجودی
        </button>
        <button
          type="button"
          onClick={() => setWithdrawOpen(true)}
          className="h-11 rounded-xl border border-border-subtle bg-white px-6 text-sm font-bold text-ink-secondary transition-colors hover:bg-surface-muted"
        >
          برداشت از کیف پول
        </button>
      </div>

      {/* transactions */}
      <div className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
        <div className="border-b border-border-subtle/70 px-5 py-4">
          <h2 className="text-sm font-bold text-ink">تاریخچه تراکنش‌ها</h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-ink-muted">در حال بارگذاری...</div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-ink-muted">
            برای مشاهده تراکنش‌ها وارد حساب شوید <span className="num">(API: /user/wallet)</span>
          </div>
        ) : data?.transactions?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-ink-secondary">
                <tr>
                  <th className="px-4 py-3 text-right font-medium">نوع</th>
                  <th className="px-4 py-3 text-right font-medium">تاریخ پرداخت</th>
                  <th className="px-4 py-3 text-right font-medium">مبلغ (تومان)</th>
                  <th className="px-4 py-3 text-right font-medium">توضیحات</th>
                </tr>
              </thead>
              <tbody>
                {data.transactions.map((t) => (
                  <tr key={t.id} className="border-t border-border-subtle/50">
                    <td className={`px-4 py-3 font-bold ${t.type === "deposit" || t.type === "credit" ? "text-success" : "text-danger"}`}>
                      {TYPE_LABEL[t.type]}
                    </td>
                    <td className="num px-4 py-3 text-ink-secondary">{(t as { date?: string; date_jalali?: string }).date ?? (t as { date_jalali?: string }).date_jalali ?? "—"}</td>
                    <td className="num px-4 py-3 font-bold text-ink">{formatPrice(t.amount)}</td>
                    <td className="px-4 py-3 text-ink-secondary">{t.description ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-ink-muted">تراکنشی ثبت نشده است</div>
        )}
      </div>

      {/* درخواست‌های برداشت */}
      {withdrawals.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          <div className="border-b border-border-subtle/70 px-5 py-4">
            <h2 className="text-sm font-bold text-ink">درخواست‌های برداشت</h2>
          </div>
          <ul className="divide-y divide-border-subtle/50">
            {withdrawals.map((w) => {
              const status = WITHDRAWAL_STATUS[w.status] ?? {
                label: w.status,
                className: "bg-surface-muted text-ink-muted",
              };
              return (
                <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="num font-bold text-ink">{formatPrice(w.amount)} تومان</p>
                    <p className="num mt-0.5 text-[11px] text-ink-muted">
                      {w.created_at}{w.transaction_reference ? ` · ${w.transaction_reference}` : ""}
                    </p>
                    {w.admin_message ? (
                      <p className="mt-1 text-[11px] text-ink-faint">{w.admin_message}</p>
                    ) : null}
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${status.className}`}>
                    {status.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <WalletChargeModal open={chargeOpen} onClose={() => setChargeOpen(false)} />
      <WalletWithdrawModal open={withdrawOpen} onClose={() => setWithdrawOpen(false)} balance={balance} />
    </AccountShell>
  );
}
