"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, toApiError } from "@/lib/api/client";
import { AccountShell } from "@/features/account/AccountShell";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";
import { formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

/**
 * لینک پرداخت per UX doc (line 94-96) + figma «pay-link»/«send-pay-link» frames:
 * مشتریان ثابت (فروشنده‌ها) لینک پرداخت برای بدهکاران خود می‌فرستند؛
 * واریزی در کارتابل شهر ساختمانی به نام طرف‌حساب ثبت می‌شود.
 */
interface PayLink {
  id: number;
  token: string;
  amount: number;
  debtor_name: string;
  debtor_phone: string;
  status: "pending" | "paid";
  created_at: string;
}

export default function PayLinkPage() {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data } = useQuery<{ data: PayLink[] }>({
    queryKey: ["pay-links"],
    queryFn: () => api.get("/user/pay-links").then((r) => r.data),
    retry: false,
  });

  const links: PayLink[] = data?.data ?? [];

  const create = async () => {
    if (!amount || !name.trim() || !isValidIranMobile(phone)) {
      setError("مبلغ، نام و شماره همراه معتبر الزامی است");
      return;
    }
    setError(null);
    try {
      await api.post("/user/pay-links", {
        amount: Number(amount.replace(/,/g, "")),
        debtor_name: name,
        debtor_phone: normalizeIranMobile(phone),
        note: note || undefined,
      });
      qc.invalidateQueries({ queryKey: ["pay-links"] });
      setCreating(false);
      setAmount(""); setName(""); setPhone(""); setNote("");
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  const copyLink = (l: PayLink) => {
    const url = `${location.origin}/pay/${l.token}`;
    navigator.clipboard.writeText(url);
    setCopied(l.id);
    setTimeout(() => setCopied(null), 1500);
  };

  const remove = async (l: PayLink) => {
    try {
      await api.delete(`/user/pay-links/${l.id}`);
      qc.invalidateQueries({ queryKey: ["pay-links"] });
      setDeleting(null);
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  const shareSms = (l: PayLink) => {
    const url = `${location.origin}/pay/${l.token}`;
    window.open(`sms:${l.debtor_phone}?body=${encodeURIComponent(`پرداخت به شهر ساختمانی\nمبلغ: ${formatPrice(l.amount)} تومان\n${l.debtor_name} عزیز، جهت تسویه روی لینک بزنید:\n${url}`)}`);
  };

  return (
    <AccountShell>
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={() => setCreating(true)}
          className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark"
        >
          + لینک پرداخت جدید
        </button>
        <h1 className="text-xl font-bold text-ink-secondary">لینک پرداخت</h1>
      </div>

      <p className="mb-4 rounded-2xl bg-brand/5 p-4 text-xs leading-6 text-ink-secondary">
        💡 برای مشتریان ثابتی که بدهی دارند، لینک پرداخت بسازید و با پیامک/واتساپ بفرستید.
        واریز مستقیماً به حساب شهر ساختمانی ثبت و در کارتابل به نام طرف‌حساب شما درج می‌شود —
        بدون نیاز به کارت‌به‌کارت.
      </p>

      {error && !creating && (
        <p className="mb-3 rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>
      )}

      {links.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink-muted shadow-sm">
          هنوز لینکی نساخته‌اید — با «لینک پرداخت جدید» شروع کنید
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <span className={cn(
                "badge-center rounded-full px-3 py-1 text-xs font-bold",
                l.status === "paid" ? "bg-success/10 text-success" : "bg-warning/15 text-accent-dark",
              )}>
                {l.status === "paid" ? "پرداخت شد ✓" : "در انتظار پرداخت"}
              </span>
              <div className="flex items-center gap-5 text-sm">
                <span className="num text-ink-secondary">{l.debtor_phone}</span>
                <span className="font-bold text-ink">{l.debtor_name}</span>
                <span className="num font-bold text-brand">{formatPrice(l.amount)} تومان</span>
              </div>
              <div className="flex gap-2 text-xs font-bold">
                <button onClick={() => shareSms(l)} className="rounded-lg bg-field px-3 py-2 text-brand">
                  ارسال پیامک
                </button>
                <button onClick={() => copyLink(l)} className="rounded-lg bg-field px-3 py-2 text-ink-secondary">
                  {copied === l.id ? "کپی شد ✓" : "کپی لینک"}
                </button>
                <button
                  onClick={() => (deleting === l.id ? remove(l) : setDeleting(l.id))}
                  className="rounded-lg bg-danger/10 px-3 py-2 text-danger"
                >
                  {deleting === l.id ? "مطمئنم، حذف" : "حذف"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* create modal */}
      {creating && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <div className="absolute inset-0 cursor-pointer bg-black/70 backdrop-blur-[1px]" onClick={() => setCreating(false)} />
          <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white p-6 md:rounded-[28px]">
            <h2 className="mb-5 text-center font-display text-2xl text-title-indigo">لینک پرداخت جدید</h2>
            <div className="space-y-3">
              <Field
                label="مبلغ (تومان)"
                dir="ltr"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "")).toLocaleString("en-US"))}
              />
              <Field label="نام پرداخت‌کننده" value={name} onChange={(e) => setName(e.target.value)} />
              <Field label="شماره همراه او" dir="ltr" inputMode="numeric" placeholder="09171234567" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Field label="بابت (اختیاری)" placeholder="فاکتور سیمان تیپ ۲ — پلاک ۱۲" value={note} onChange={(e) => setNote(e.target.value)} />
              {error && <p className="text-sm text-danger">{error}</p>}
              <div className="flex gap-3 pt-1">
                <button onClick={() => setCreating(false)} className="h-12 flex-1 rounded-2xl bg-field text-sm font-bold text-ink-secondary">
                  انصراف
                </button>
                <PrimaryButton onClick={create} className="h-12 flex-1">ساخت لینک</PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </AccountShell>
  );
}
