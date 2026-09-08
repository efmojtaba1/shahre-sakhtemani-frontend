"use client";

import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, toApiError } from "@/lib/api/client";
import { formatPrice } from "@/lib/design-tokens";
import { PrimaryButton } from "@/components/auth/AuthKit";
import { cn } from "@/lib/utils";
import Link from "next/link";

/**
 * Public pay page per figma «pay-link» frame (734:12645):
 * /pay/[token] — debtor sees amount + payer info → gateway (zarinpal/zibal).
 */
export default function PayTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [gateway, setGateway] = useState<"zarinpal" | "zibal">("zarinpal");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["pay-link", token],
    queryFn: () => api.get(`/pay-links/${token}`).then((r) => r.data),
    retry: false,
  });

  const link = (data?.data ?? data) as
    | { amount: number; debtor_name: string; note?: string; status: string }
    | undefined;

  const pay = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = (await api.post(`/pay-links/${token}/pay`, { gateway })) as {
        redirect_url?: string;
      };
      if (res.redirect_url) window.location.href = res.redirect_url;
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface-muted p-4">
      <div className="w-full max-w-md rounded-[28px] bg-white p-8 shadow-[0_4px_24px_rgba(48,48,66,0.1)]">
        <div className="mb-8 text-center">
          <span className="font-display text-2xl text-title-indigo">شهر ساختمانی</span>
          <p className="mt-1 text-xs text-ink-muted">پرداخت امن از طریق درگاه بانکی</p>
        </div>

        {isLoading ? (
          <p className="py-10 text-center text-sm text-ink-muted">در حال بارگذاری لینک...</p>
        ) : isError || !link ? (
          <div className="space-y-4 text-center">
            <span className="text-5xl">⚠️</span>
            <p className="text-sm text-ink-secondary">لینک پرداخت نامعتبر یا منقضی است</p>
            <Link href="/" className="block text-sm font-bold text-brand">بازگشت به فروشگاه</Link>
          </div>
        ) : link.status === "paid" ? (
          <div className="space-y-4 text-center">
            <span className="text-5xl">✅</span>
            <p className="font-bold text-ink">این لینک قبلاً پرداخت شده است</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl bg-field p-5 text-center">
              <p className="text-xs text-ink-secondary">مبلغ قابل پرداخت</p>
              <p className="num mt-1 text-3xl font-bold text-brand">
                {formatPrice(link.amount)} <span className="text-sm font-medium">تومان</span>
              </p>
              {link.note && <p className="mt-2 text-xs text-ink-secondary">بابت: {link.note}</p>}
            </div>

            <p className="text-center text-sm text-ink-secondary">
              پرداخت‌کننده: <span className="font-bold text-ink">{link.debtor_name}</span>
            </p>

            <div className="flex rounded-2xl bg-field p-1">
              {([["zarinpal", "زرین‌پال"], ["zibal", "زیبال"]] as const).map(([g, label]) => (
                <button
                  key={g}
                  onClick={() => setGateway(g)}
                  className={cn(
                    "h-11 flex-1 rounded-xl text-sm font-bold transition-all",
                    gateway === g ? "bg-white text-brand shadow" : "text-ink-secondary",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {error && <p className="text-center text-sm text-danger">{error}</p>}
            <PrimaryButton onClick={pay} loading={busy} className="h-13 w-full">
              پرداخت
            </PrimaryButton>
          </div>
        )}
      </div>
    </div>
  );
}
