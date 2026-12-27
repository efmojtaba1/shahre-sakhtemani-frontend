"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { userApi } from "@/lib/api/orders";
import { formatJalali, formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { AccountShell } from "@/features/account/AccountShell";

/**
 * ارسالی‌ها و طلب پیک/راننده.
 *
 * بک‌اند: /user/courier/{profile,summary,shipments} (routes/api/user.php).
 * حساب پیک موقع ثبت «سند تحویل» در پنل ادمین با همان شماره راننده ساخته
 * می‌شود؛ طلب هر مرسوله به کیف پول همین کاربر می‌رود و برداشت از /account/wallet
 * است (همان فرم درخواست برداشت، بدون فرم جدا).
 */

interface CourierProfile {
  roles: string[];
  is_courier: boolean;
}

interface CourierSummary {
  assigned: number;
  by_status: Record<string, number>;
  earned_total: number;
  wallet_balance: number;
  withdrawable_balance: number;
  pending_withdrawal: number;
}

interface CourierShipment {
  id: number;
  tracking_code: string | null;
  order_number: string | null;
  receiver_name: string | null;
  receiver_phone: string | null;
  city: string | null;
  shipping_method: string | null;
  status: string | null;
  status_label: string | null;
  shipping_cost: number;
  updated_at: string | null;
  delivered_at: string | null;
}

interface ShipmentsResponse {
  data: CourierShipment[];
  meta: { current_page: number; last_page: number; total: number };
}

interface CourierEarning {
  id: number;
  type: string | null;
  amount: number;
  status: "pending" | "released" | "reversed" | "reversal";
  description: string | null;
  manifest_number: string | null;
  shipment_id: number | null;
  payer: string | null;
  shortfall: number | null;
  created_at: string | null;
}

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-surface-muted text-ink-muted",
  preparing: "bg-info/10 text-info",
  packed: "bg-info/10 text-info",
  shipped: "bg-warning/10 text-warning",
  in_transit: "bg-brand/10 text-brand",
  out_for_delivery: "bg-brand/10 text-brand",
  delivered: "bg-success/10 text-success",
  failed_delivery: "bg-warning/10 text-warning",
  returned: "bg-danger/10 text-danger",
  lost: "bg-danger/10 text-danger",
  canceled: "bg-danger/10 text-danger",
};

const EARNING_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "در انتظار تحویل", className: "bg-warning/10 text-warning" },
  released: { label: "آزاد شده", className: "bg-success/10 text-success" },
  reversed: { label: "برگشتی", className: "bg-danger/10 text-danger" },
  reversal: { label: "برداشت برگشت", className: "bg-surface-muted text-ink-muted" },
};

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "", label: "همه" },
  { value: "shipped", label: "خارج شده از انبار" },
  { value: "in_transit", label: "در مسیر مقصد" },
  { value: "out_for_delivery", label: "در حال تحویل" },
  { value: "delivered", label: "تحویل شده" },
  { value: "failed_delivery", label: "عدم تحویل" },
];

export default function DeliveriesPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const { data: profile } = useQuery<CourierProfile>({
    queryKey: ["courier-profile"],
    queryFn: async () => (await userApi.courierProfile())?.data as CourierProfile,
    retry: false,
  });

  const { data: summary } = useQuery<CourierSummary>({
    queryKey: ["courier-summary"],
    queryFn: async () => (await userApi.courierSummary())?.data as CourierSummary,
    retry: false,
  });

  const { data: shipments, isLoading, error } = useQuery<ShipmentsResponse>({
    queryKey: ["courier-shipments", status, page],
    queryFn: async () => {
      const res = await userApi.courierShipments({
        status: status || undefined,
        page,
      });
      return {
        data: (res?.data ?? []) as CourierShipment[],
        meta: (res?.meta ?? { current_page: 1, last_page: 1, total: 0 }) as ShipmentsResponse["meta"],
      };
    },
    retry: false,
  });

  const { data: earnings = [] } = useQuery<CourierEarning[]>({
    queryKey: ["courier-earnings"],
    queryFn: async () => ((await userApi.courierEarnings())?.data ?? []) as CourierEarning[],
    retry: false,
  });

  const meta = shipments?.meta ?? { current_page: 1, last_page: 1, total: 0 };

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">ارسالی‌ها</h1>

      {profile && !profile.is_courier ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-ink-muted shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          این بخش برای پیک‌ها و رانندگان است. پس از ثبت سند تحویل با شماره شما،
          مرسولات و طلب‌تان اینجا نمایش داده می‌شود.
        </div>
      ) : (
        <>
          {/* خلاصه عملکرد و طلب */}
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard label="مرسولات سپرده‌شده" value={String(summary?.assigned ?? "—")} />
            <SummaryCard label="طلب ثبت‌شده" value={summary ? formatPrice(summary.earned_total) : "—"} unit="تومان" />
            <SummaryCard label="موجودی کیف پول" value={summary ? formatPrice(summary.wallet_balance) : "—"} unit="تومان" />
            <SummaryCard
              label="در انتظار برداشت"
              value={summary ? formatPrice(summary.pending_withdrawal) : "—"}
              unit="تومان"
            />
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Link
              href="/account/wallet"
              className="flex h-10 items-center rounded-xl bg-brand px-5 text-sm font-bold text-white transition-opacity hover:opacity-90"
            >
              مشاهده کیف پول و درخواست برداشت
            </Link>
            {summary ? (
              <span className="text-xs text-ink-muted">
                قابل برداشت: <span className="num font-bold text-ink">{formatPrice(summary.withdrawable_balance)}</span> تومان
              </span>
            ) : null}
          </div>

          {/* فیلتر وضعیت */}
          <div className="mb-3 flex flex-wrap gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => {
                  setStatus(f.value);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-bold transition-colors",
                  status === f.value
                    ? "bg-brand text-white"
                    : "bg-white text-ink-secondary shadow-sm hover:bg-surface-muted",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* مرسولات */}
          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
            <div className="flex items-center justify-between border-b border-border-subtle/70 px-5 py-4">
              <h2 className="text-sm font-bold text-ink">مرسولات من</h2>
              <span className="num text-xs text-ink-muted">{meta.total} مرسوله</span>
            </div>

            {isLoading ? (
              <div className="p-8 text-center text-sm text-ink-muted">در حال بارگذاری...</div>
            ) : error ? (
              <div className="p-8 text-center text-sm text-ink-muted">برای مشاهده مرسولات وارد حساب شوید</div>
            ) : shipments?.data.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[46rem] text-sm">
                    <thead className="bg-surface-muted text-ink-secondary">
                      <tr>
                        <th className="px-4 py-3 text-right font-medium">سفارش</th>
                        <th className="px-4 py-3 text-right font-medium">گیرنده</th>
                        <th className="px-4 py-3 text-right font-medium">مقصد</th>
                        <th className="px-4 py-3 text-right font-medium">روش ارسال</th>
                        <th className="px-4 py-3 text-center font-medium">وضعیت</th>
                        <th className="px-4 py-3 text-left font-medium">کرایه</th>
                        <th className="px-4 py-3 text-right font-medium">آخرین تغییر</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shipments.data.map((s) => (
                        <tr key={s.id} className="border-t border-border-subtle/50">
                          <td className="px-4 py-3">
                            <p className="num font-bold text-ink">{s.order_number ?? `#${s.id}`}</p>
                            {s.tracking_code ? (
                              <p className="num mt-0.5 text-[11px] text-ink-muted" dir="ltr">
                                {s.tracking_code}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-ink">{s.receiver_name ?? "—"}</p>
                            {s.receiver_phone ? (
                              <p className="num mt-0.5 text-[11px] text-ink-muted" dir="ltr">
                                {s.receiver_phone}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-ink-secondary">{s.city ?? "—"}</td>
                          <td className="px-4 py-3 text-ink-secondary">{s.shipping_method ?? "—"}</td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={cn(
                                "rounded-full px-3 py-1 text-[11px] font-bold",
                                STATUS_STYLE[s.status ?? ""] ?? "bg-surface-muted text-ink-muted",
                              )}
                            >
                              {s.status_label ?? s.status ?? "—"}
                            </span>
                          </td>
                          <td className="num px-4 py-3 text-left font-bold text-ink">
                            {formatPrice(s.shipping_cost)}
                          </td>
                          <td className="num px-4 py-3 text-ink-secondary">
                            {s.delivered_at
                              ? `تحویل: ${formatJalali(s.delivered_at)}`
                              : s.updated_at
                                ? formatJalali(s.updated_at)
                                : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {meta.last_page > 1 ? (
                  <div className="flex items-center justify-between border-t border-border-subtle/70 px-5 py-3 text-xs">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-border-subtle px-4 py-1.5 font-bold text-ink-secondary disabled:opacity-40"
                    >
                      قبلی
                    </button>
                    <span className="num text-ink-muted">
                      {meta.current_page} از {meta.last_page}
                    </span>
                    <button
                      type="button"
                      disabled={page >= meta.last_page}
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded-lg border border-border-subtle px-4 py-1.5 font-bold text-ink-secondary disabled:opacity-40"
                    >
                      بعدی
                    </button>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="p-8 text-center text-sm text-ink-muted">
                مرسوله‌ای به شما سپرده نشده است
              </div>
            )}
          </div>

          {/* صورت طلب: هر ردیف با وضعیت */}
          <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
            <div className="border-b border-border-subtle/70 px-5 py-4">
              <h2 className="text-sm font-bold text-ink">صورت طلب</h2>
            </div>
            {earnings.length ? (
              <ul className="divide-y divide-border-subtle/50">
                {earnings.map((row) => {
                  const status = EARNING_STATUS[row.status] ?? {
                    label: row.status,
                    className: "bg-surface-muted text-ink-muted",
                  };
                  return (
                    <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="text-ink">{row.description ?? "—"}</p>
                        <p className="num mt-0.5 text-[11px] text-ink-muted">
                          {row.manifest_number ? `سند ${row.manifest_number}` : "—"}
                          {row.created_at ? ` · ${formatJalali(row.created_at)}` : ""}
                          {row.shortfall ? ` · کسری ${formatPrice(row.shortfall)}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn("num font-bold", row.type === "debit" ? "text-danger" : "text-ink")}>
                          {formatPrice(row.amount)}
                        </span>
                        <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-bold", status.className)}>
                          {status.label}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="p-6 text-center text-sm text-ink-muted">طلبی ثبت نشده است</div>
            )}
          </div>
        </>
      )}
    </AccountShell>
  );
}

function SummaryCard({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
      <p className="mb-1 text-[11px] text-ink-muted">{label}</p>
      <p className="num text-lg font-bold text-ink">
        {value}
        {unit ? <span className="mr-1 text-[11px] font-normal text-ink-muted">{unit}</span> : null}
      </p>
    </div>
  );
}
