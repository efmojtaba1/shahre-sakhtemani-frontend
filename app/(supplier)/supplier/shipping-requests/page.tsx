"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PanelShell,
  PanelCard,
  PanelTable,
  StatusBadge,
  type PanelColumn,
} from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { supplierApi } from "@/lib/api/supplier";
import { toApiError } from "@/lib/api/client";
import type { ShippingRequest } from "@/lib/api/orders";
import { formatPrice } from "@/lib/design-tokens";

/** وضعیت‌های قابل اعلام/اصلاح کرایه — هم‌راستا با ShippingRequestStatus::canBeQuoted */
const QUOTABLE_STATUSES: ShippingRequest["status"][] = ["pending", "quoted", "expired"];

const STATUS_TONE: Record<
  ShippingRequest["status"],
  "success" | "warning" | "danger" | "info" | "neutral"
> = {
  pending: "warning",
  quoted: "info",
  accepted: "info",
  paid: "success",
  expired: "danger",
  canceled: "neutral",
};

const FILTERS: { value: "" | ShippingRequest["status"]; label: string }[] = [
  { value: "", label: "همه" },
  { value: "pending", label: "در انتظار استعلام" },
  { value: "quoted", label: "کرایه اعلام شد" },
  { value: "accepted", label: "پذیرفته‌شده" },
  { value: "paid", label: "پرداخت‌شده" },
  { value: "expired", label: "منقضی‌شده" },
  { value: "canceled", label: "لغوشده" },
];

const num = (n: number) => n.toLocaleString("en-US");

/**
 * Supplier — استعلام‌های کرایهٔ باربری.
 *
 * مرسوله‌های سنگین/حجیم بدون نرخ ثابت اینجا می‌آیند. فروشنده کرایه را اعلام
 * می‌کند؛ لینک پرداخت برای مشتری ساخته می‌شود و مبلغ مستقیم به کیف پول
 * فروشنده واریز می‌گردد. تا پرداخت کرایه، ارسال مرسوله متوقف می‌ماند.
 */
export default function SupplierShippingRequestsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<"" | ShippingRequest["status"]>("");
  const [page, setPage] = useState(1);
  const [quoting, setQuoting] = useState<ShippingRequest | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["supplier-shipping-requests", status, page],
    queryFn: () =>
      supplierApi.shippingRequests.list({
        status: status || undefined,
        page,
        per_page: 20,
      }),
  });

  const cancelRequest = useMutation({
    mutationFn: (id: number) => supplierApi.shippingRequests.cancel(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["supplier-shipping-requests"] });
      void qc.invalidateQueries({ queryKey: ["supplier-orders"] });
    },
  });

  const rows = data?.data ?? [];
  const lastPage = data?.meta?.last_page ?? 1;

  async function handleCancel(request: ShippingRequest) {
    if (!window.confirm("درخواست استعلام لغو شود؟ لینک پرداخت پرداخت‌نشده حذف می‌شود.")) return;
    setActionError("");
    setActionMessage("");
    try {
      await cancelRequest.mutateAsync(request.id);
      setActionMessage("درخواست استعلام لغو شد.");
    } catch (e) {
      setActionError(toApiError(e).message);
    }
  }

  const columns: PanelColumn<ShippingRequest>[] = [
    {
      key: "order",
      header: "سفارش",
      render: (r) => (
        <span className="num font-bold text-ink">
          {r.order_number ?? `#${r.order_id}`}
        </span>
      ),
    },
    {
      key: "shipment",
      header: "مرسوله",
      render: (r) => (
        <div className="space-y-0.5 text-xs">
          <p className="text-ink">
            {r.shipping_class_label ?? "باربری"}
            {r.billable_weight !== null && (
              <span className="num"> — {num(r.billable_weight)} کیلوگرم</span>
            )}
          </p>
          <p className="text-ink-muted">مرسوله #{r.shipment_id}</p>
        </div>
      ),
    },
    {
      key: "destination",
      header: "مقصد / گیرنده",
      render: (r) => (
        <div className="space-y-0.5 text-xs">
          <p className="text-ink">{r.destination || "—"}</p>
          {r.receiver && (
            <p className="text-ink-muted">
              {r.receiver.name ?? "—"}
              {r.receiver.phone ? ` — ${r.receiver.phone}` : ""}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "cost",
      header: "کرایه",
      render: (r) => (
        <div className="space-y-0.5 text-xs">
          {r.quoted_cost !== null ? (
            <p className="num font-bold text-ink">{formatPrice(r.quoted_cost)} تومان</p>
          ) : r.estimated_cost !== null ? (
            <p className="num text-ink-muted">برآورد: {formatPrice(r.estimated_cost)}</p>
          ) : (
            <p className="text-ink-muted">—</p>
          )}
          {r.shipping_company && <p className="text-ink-muted">{r.shipping_company}</p>}
          {r.pay_link && (
            <p className={r.pay_link.status === "paid" ? "text-success" : "text-warning"}>
              {r.pay_link.status === "paid" ? "لینک پرداخت: پرداخت‌شده" : "لینک پرداخت: در انتظار پرداخت"}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r) => (
        <StatusBadge status={r.status_label} tone={STATUS_TONE[r.status]} />
      ),
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r) => {
        const canQuote = QUOTABLE_STATUSES.includes(r.status);
        const canCancel = r.status !== "paid" && r.status !== "canceled";
        if (!canQuote && !canCancel) {
          return <span className="text-xs text-ink-muted">—</span>;
        }
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {canQuote && (
              <button
                type="button"
                onClick={() => {
                  setActionError("");
                  setQuoting(r);
                }}
                className="rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-dark"
              >
                {r.status === "pending" ? "اعلام کرایه" : "اصلاح کرایه"}
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() => void handleCancel(r)}
                disabled={cancelRequest.isPending}
                className="rounded-lg border border-danger/40 px-3 py-1.5 text-xs font-bold text-danger hover:bg-danger/5 disabled:opacity-60"
              >
                لغو
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <PanelShell title="استعلام‌های کرایه باربری" homeHref="/supplier">
      <PanelCard
        title="درخواست‌های استعلام کرایه"
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.value || "all"}
                type="button"
                onClick={() => {
                  setStatus(f.value);
                  setPage(1);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  status === f.value
                    ? "bg-brand text-white"
                    : "bg-field text-ink-secondary hover:bg-surface-lavender"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      >
        <p className="mb-3 rounded-xl bg-field px-3 py-2 text-xs leading-5 text-ink-secondary">
          برای مرسوله‌های سنگین/حجیم بدون نرخ ثابت، کرایه را اعلام کنید. پس از اعلام،
          لینک پرداخت برای مشتری ساخته می‌شود و مبلغ مستقیم به کیف پول شما واریز
          می‌گردد. تا پرداخت کرایه، مرسوله برای ارسال نگه داشته می‌شود.
        </p>

        {actionMessage && (
          <p className="mb-3 rounded-xl bg-success/10 px-3 py-2 text-xs text-success">
            {actionMessage}
          </p>
        )}
        {actionError && (
          <p className="mb-3 rounded-xl bg-danger/10 px-3 py-2 text-xs text-danger">
            {actionError}
          </p>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <div className="space-y-3">
            <EmptyState icon="⚠️" title="خطا در دریافت درخواست‌ها" description="اتصال به سرور برقرار نشد" />
            <button
              type="button"
              onClick={() => void refetch()}
              className="h-10 rounded-xl bg-field px-4 text-xs font-bold text-brand"
            >
              تلاش دوباره
            </button>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon="🚛"
            title="درخواست استعلامی ندارید"
            description="مرسوله‌های سنگین/حجیم بدون نرخ ثابت اینجا نمایش داده می‌شوند"
          />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="درخواستی یافت نشد" />
        )}

        {!isLoading && !isError && lastPage > 1 && (
          <div className="mt-4 flex items-center gap-3 text-sm">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-9 rounded-xl bg-field px-4 text-xs font-bold text-ink-secondary disabled:opacity-50"
            >
              قبلی
            </button>
            <span className="text-xs text-ink-muted">
              صفحه {num(page)} از {num(lastPage)}
            </span>
            <button
              type="button"
              disabled={page >= lastPage}
              onClick={() => setPage((p) => p + 1)}
              className="h-9 rounded-xl bg-field px-4 text-xs font-bold text-ink-secondary disabled:opacity-50"
            >
              بعدی
            </button>
          </div>
        )}
      </PanelCard>

      {quoting && (
        <SupplierQuoteModal
          request={quoting}
          onClose={() => setQuoting(null)}
          onQuoted={() => {
            setActionMessage("کرایه اعلام شد و لینک پرداخت برای مشتری ساخته شد.");
            setQuoting(null);
          }}
        />
      )}
    </PanelShell>
  );
}

/** مودال اعلام/اصلاح کرایهٔ باربری توسط فروشنده */
function SupplierQuoteModal({
  request,
  onClose,
  onQuoted,
}: {
  request: ShippingRequest;
  onClose: () => void;
  onQuoted: () => void;
}) {
  const [quotedCost, setQuotedCost] = useState(
    request.quoted_cost !== null ? String(Math.round(request.quoted_cost)) : "",
  );
  const [shippingCompany, setShippingCompany] = useState(request.shipping_company ?? "");
  const [note, setNote] = useState(request.note ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [onClose, saving]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cost = Number(quotedCost.replace(/[^\d]/g, ""));
    if (!cost || cost <= 0) {
      setError("مبلغ کرایه را وارد کنید.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await supplierApi.shippingRequests.quote(request.id, {
        quoted_cost: cost,
        shipping_company: shippingCompany.trim() || null,
        note: note.trim() || null,
      });
      onQuoted();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="اعلام کرایهٔ باربری"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
        aria-label="بستن"
        onClick={() => {
          if (!saving) onClose();
        }}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-zinc-800"
      >
        <div className="border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3 className="text-sm font-bold text-ink">اعلام کرایهٔ باربری</h3>
          <p className="mt-1 text-xs text-ink-muted">
            سفارش {request.order_number ?? `#${request.order_id}`}
            {request.shipping_class_label ? ` — ${request.shipping_class_label}` : ""}
            {request.billable_weight !== null ? ` — ${num(request.billable_weight)} کیلوگرم` : ""}
          </p>
        </div>

        <div className="dropdown-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
          <div className="rounded-xl bg-field px-3 py-2 text-xs text-ink-secondary">
            <p>مقصد: {request.destination || "—"}</p>
            {request.receiver?.address && <p className="mt-1">{request.receiver.address}</p>}
            {request.estimated_cost !== null && (
              <p className="num mt-1">برآورد اولیهٔ کرایه: {formatPrice(request.estimated_cost)} تومان</p>
            )}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-ink-secondary">مبلغ کرایه (تومان) *</span>
            <input
              value={quotedCost}
              onChange={(e) => setQuotedCost(e.target.value.replace(/[^\d]/g, ""))}
              inputMode="numeric"
              dir="ltr"
              placeholder="مثلاً 2500000"
              className="num h-11 rounded-xl bg-field px-4 text-sm outline-none dark:bg-zinc-800/95 dark:text-gray-200"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-ink-secondary">نام باربری (اختیاری)</span>
            <input
              value={shippingCompany}
              onChange={(e) => setShippingCompany(e.target.value)}
              maxLength={100}
              className="h-11 rounded-xl bg-field px-4 text-sm outline-none dark:bg-zinc-800/95 dark:text-gray-200"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-ink-secondary">توضیح برای مشتری (اختیاری)</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={2}
              className="w-full rounded-xl bg-field px-4 py-2 text-sm outline-none dark:bg-zinc-800/95 dark:text-gray-200"
            />
          </label>

          {error && <p className="text-xs font-bold text-danger">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl bg-field px-4 text-xs font-bold text-ink-secondary disabled:opacity-60"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-xl bg-brand px-5 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {saving ? "در حال ثبت..." : "ثبت کرایه و ساخت لینک پرداخت"}
          </button>
        </div>
      </form>
    </div>
  );
}
